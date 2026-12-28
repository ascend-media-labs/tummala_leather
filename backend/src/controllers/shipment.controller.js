import ApiError from '../utils/ApiError.js';
import ApiResponse from '../utils/ApiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';
import {
  AuditLog,
  Order,
  Payment,
  Product,
  Shipment,
  SiteSettings,
} from '../models/index.js';
import {
  assignShiprocketAwb,
  cancelShiprocketOrder,
  createShiprocketShipment,
  generateShiprocketLabel,
  scheduleShiprocketPickup,
  trackShiprocketAwb,
} from '../services/shiprocket.service.js';

async function computePackageMetrics(order) {
  let totalWeightGrams = 0;
  let maxLength = 25;
  let maxWidth = 20;
  let totalHeight = 0;

  for (const item of order.items || []) {
    const product = await Product.findById(item.product)
      .select('weightGrams dimensionsCm variants')
      .lean();
    const variant = product?.variants?.find((v) => v.sku === item.variantSku);

    const unitWeight = variant?.weightGrams || product?.weightGrams || 400;
    totalWeightGrams += unitWeight * item.quantity;

    const dims = variant?.dimensionsCm?.length
      ? variant.dimensionsCm
      : product?.dimensionsCm || {};
    maxLength = Math.max(maxLength, dims.length || 25);
    maxWidth = Math.max(maxWidth, dims.width || 20);
    totalHeight += (dims.height || 8) * item.quantity;
  }

  return {
    weightGrams: Math.max(100, totalWeightGrams),
    dimensionsCm: {
      length: maxLength,
      width: maxWidth,
      height: Math.max(5, Math.min(60, totalHeight || 10)),
    },
  };
}

export const listAdminShipments = asyncHandler(async (req, res) => {
  const { status } = req.query;
  const filter = status ? { status } : {};

  const shipments = await Shipment.find(filter)
    .populate('order', 'orderNumber status paymentStatus shippingAddress')
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();

  return res.status(200).json(new ApiResponse(200, { shipments }, 'Shipments fetched'));
});

export const createShipmentForOrder = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.orderId).populate('user', 'email name');
  if (!order) {
    throw new ApiError(404, 'Order not found');
  }

  // Prevent duplicate shipments during API retries
  const existing = await Shipment.findOne({ order: order._id });
  if (existing && existing.status !== 'cancelled') {
    return res
      .status(200)
      .json(new ApiResponse(200, { shipment: existing, idempotent: true }, 'Shipment already exists'));
  }

  // Allow shipment creation only for eligible confirmed orders
  const eligibleStatuses = ['confirmed', 'processing', 'packed'];
  if (!eligibleStatuses.includes(order.status)) {
    throw new ApiError(
      400,
      `Order in "${order.status}" status is not eligible for shipment creation`
    );
  }

  const payment = await Payment.findOne({ order: order._id }).lean();
  const isPaidOrCod = order.paymentStatus === 'captured' || payment?.gateway === 'cod';
  if (!isPaidOrCod) {
    throw new ApiError(400, 'Cannot create shipment for an unpaid online order');
  }

  const settings = await SiteSettings.findOne({ key: 'default' }).lean();
  const pickupLocation = settings?.pickupLocation || 'Primary';
  const pkg = await computePackageMetrics(order);

  const srResult = await createShiprocketShipment({ order, pickupLocation, pkg });

  const shipment = await Shipment.create({
    order: order._id,
    provider: 'shiprocket',
    shiprocketOrderId: srResult.shiprocketOrderId,
    shipmentId: srResult.shipmentId,
    status: 'pending',
    weightGrams: pkg.weightGrams,
    dimensionsCm: pkg.dimensionsCm,
    trackingEvents: [
      {
        status: 'pending',
        location: pickupLocation,
        description: `Shipment created (${srResult.mode})`,
        timestamp: new Date(),
      },
    ],
  });

  await AuditLog.create({
    actor: req.user._id,
    actorRole: req.user.role,
    action: 'SHIPMENT_CREATED',
    entityType: 'Shipment',
    entityId: shipment._id.toString(),
    after: { orderNumber: order.orderNumber, shipmentId: shipment.shipmentId },
    ipAddress: req.ip,
    requestId: req.id,
  });

  return res.status(201).json(new ApiResponse(201, { shipment }, 'Shipment created'));
});

export const assignAwbToShipment = asyncHandler(async (req, res) => {
  const shipment = await Shipment.findById(req.params.id);
  if (!shipment) throw new ApiError(404, 'Shipment not found');
  if (shipment.awbCode) {
    return res
      .status(200)
      .json(new ApiResponse(200, { shipment, idempotent: true }, 'AWB already assigned'));
  }

  const awbRes = await assignShiprocketAwb({
    shipmentId: shipment.shipmentId,
    courierId: req.body?.courierId,
  });

  shipment.awbCode = awbRes.awbCode;
  shipment.courierName = awbRes.courierName;
  shipment.trackingUrl = `https://shiprocket.co/tracking/${awbRes.awbCode}`;
  shipment.status = 'label_generated';
  shipment.trackingEvents.push({
    status: 'label_generated',
    description: `AWB ${awbRes.awbCode} assigned (${awbRes.courierName})`,
    timestamp: new Date(),
  });
  await shipment.save();

  await Order.updateOne(
    { _id: shipment.order },
    { $set: { shipmentStatus: 'label_generated' } }
  );

  return res.status(200).json(new ApiResponse(200, { shipment }, 'AWB assigned'));
});

export const generateLabelForShipment = asyncHandler(async (req, res) => {
  const shipment = await Shipment.findById(req.params.id);
  if (!shipment) throw new ApiError(404, 'Shipment not found');

  const { labelUrl } = await generateShiprocketLabel(shipment.shipmentId);
  return res.status(200).json(new ApiResponse(200, { labelUrl }, 'Shipping label generated'));
});

export const schedulePickupForShipment = asyncHandler(async (req, res) => {
  const shipment = await Shipment.findById(req.params.id);
  if (!shipment) throw new ApiError(404, 'Shipment not found');

  await scheduleShiprocketPickup(shipment.shipmentId);
  shipment.status = 'pickup_scheduled';
  shipment.trackingEvents.push({
    status: 'pickup_scheduled',
    description: 'Courier pickup scheduled',
    timestamp: new Date(),
  });
  await shipment.save();

  await Order.updateOne(
    { _id: shipment.order },
    { $set: { shipmentStatus: 'pickup_scheduled' } }
  );

  return res.status(200).json(new ApiResponse(200, { shipment }, 'Pickup scheduled'));
});

export const cancelAdminShipment = asyncHandler(async (req, res) => {
  const shipment = await Shipment.findById(req.params.id);
  if (!shipment) throw new ApiError(404, 'Shipment not found');

  if (['delivered', 'cancelled'].includes(shipment.status)) {
    throw new ApiError(400, `Cannot cancel shipment in "${shipment.status}" status`);
  }

  if (shipment.shiprocketOrderId) {
    await cancelShiprocketOrder(shipment.shiprocketOrderId);
  }

  shipment.status = 'cancelled';
  shipment.trackingEvents.push({
    status: 'cancelled',
    description: 'Shipment cancelled by admin',
    timestamp: new Date(),
  });
  await shipment.save();

  await Order.updateOne({ _id: shipment.order }, { $set: { shipmentStatus: 'cancelled' } });

  return res.status(200).json(new ApiResponse(200, { shipment }, 'Shipment cancelled'));
});

export const reconcileAdminShipments = asyncHandler(async (_req, res) => {
  const activeShipments = await Shipment.find({
    awbCode: { $exists: true, $ne: null },
    status: { $in: ['label_generated', 'pickup_scheduled', 'in_transit', 'out_for_delivery'] },
  }).limit(25);

  let updatedCount = 0;
  for (const shp of activeShipments) {
    const track = await trackShiprocketAwb(shp.awbCode);
    if (track.activities?.length) {
      shp.trackingEvents = track.activities;
      await shp.save();
      updatedCount += 1;
    }
  }

  return res
    .status(200)
    .json(
      new ApiResponse(200, { checked: activeShipments.length, updatedCount }, 'Shipments reconciled')
    );
});
