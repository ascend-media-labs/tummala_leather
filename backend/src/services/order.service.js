import crypto from 'node:crypto';
import ApiError from '../utils/ApiError.js';
import { getNextSequenceId } from '../utils/sequenceId.js';
import { isDbReady, withTransaction } from '../config/db.js';
import {
  Address,
  Cart,
  DeliveryCharge,
  InventoryMovement,
  Notification,
  Order,
  Payment,
  Product,
  SiteSettings,
  StockReservation,
} from '../models/index.js';
import { matchDeliveryChargeByState, revalidateAndSummarizeCart } from './cart.service.js';
import { redeemCouponAtomically } from './coupon.service.js';
import { createRazorpayTestOrder } from './razorpay.service.js';

const RESERVATION_TTL_MINUTES = 15;

async function generateOrderNumber() {
  return getNextSequenceId({ model: Order, field: 'orderNumber', prefix: 'TG-ORD' });
}

async function runWithOptionalTransaction(work) {
  if (isDbReady()) {
    return withTransaction(async (conn) => work(conn));
  }
  return work(null);
}

export async function calculateCheckoutQuote({ userId, pincode, state }) {
  const cart = await Cart.findOne({ user: userId });
  if (!cart || cart.items.length === 0) {
    throw new ApiError(400, 'Your shopping bag is empty');
  }

  const cartState = await revalidateAndSummarizeCart(cart, { state });
  if (cartState.items.length === 0) {
    throw new ApiError(400, 'No available items in your bag');
  }

  let estimatedDaysMin = 3;
  let estimatedDaysMax = 6;
  const stateInput = String(state || '').trim();
  if (stateInput) {
    try {
      const allCharges = await DeliveryCharge.find({ isActive: true }).lean();
      const matched = matchDeliveryChargeByState(allCharges, stateInput);
      if (matched) {
        estimatedDaysMin = Number(matched.estimatedDaysMin ?? 3);
        estimatedDaysMax = Number(matched.estimatedDaysMax ?? 6);
      }
    } catch {
      // ignore
    }
  }

  const settings = await SiteSettings.findOne({ key: 'default' }).lean();
  const taxRateBps = settings?.taxRateBps ?? 1800;
  const shipCfg = settings?.shippingConfig || {};

  const items = cartState.items.map((item) => {
    const lineTotalPaise = item.unitPricePaise * item.quantity;
    const taxAmountPaise = Math.round((lineTotalPaise * taxRateBps) / (10000 + taxRateBps));
    return {
      productId: item.product._id.toString(),
      productName: item.product.name,
      variantSku: item.variantSku,
      color: item.color,
      size: item.size,
      quantity: item.quantity,
      unitPricePaise: item.unitPricePaise,
      taxAmountPaise,
      lineTotalPaise,
    };
  });

  const taxTotalPaise = items.reduce((sum, i) => sum + i.taxAmountPaise, 0);

  return {
    items,
    appliedCouponCode: cartState.appliedCouponCode,
    notices: cartState.notices,
    delivery: pincode
      ? {
          pincode,
          serviceable: true,
          estimatedDaysMin,
          estimatedDaysMax,
        }
      : null,
    summary: {
      ...cartState.summary,
      taxTotalPaise,
    },
    cod: {
      enabled: shipCfg.codEnabled !== false,
      advancePercent: Math.min(100, Math.max(0, Number(shipCfg.codAdvancePercent ?? 20))),
      minOrderPaise: Number(shipCfg.codMinOrderPaise || 0),
      maxOrderPaise: Number(shipCfg.codMaxOrderPaise || 0),
      feePaise: Number(shipCfg.codFeePaise || 0),
      excludedPincodes: shipCfg.codExcludedPincodes || [],
    },
  };
}

export async function placeOrderFromCart({
  user,
  addressId,
  shippingAddressInput,
  paymentMethod = 'upi',
  channel = 'website',
  idempotencyKey = null,
  notes = '',
  io = null,
}) {
  if (idempotencyKey) {
    const existingOrder = await Order.findOne({ user: user._id, idempotencyKey }).lean();
    if (existingOrder) {
      const existingPayment = await Payment.findOne({ order: existingOrder._id }).lean();
      return {
        order: existingOrder,
        payment: existingPayment,
        gatewayOrder: existingPayment?.razorpayOrderId
          ? { id: existingPayment.razorpayOrderId, amount: existingPayment.amountPaise }
          : null,
        idempotentReplay: true,
      };
    }
  }

  const cart = await Cart.findOne({ user: user._id });
  if (!cart || cart.items.length === 0) {
    throw new ApiError(400, 'Your shopping bag is empty');
  }

  let addressSnapshot;
  if (addressId) {
    const saved = await Address.findOne({ _id: addressId, user: user._id }).lean();
    if (!saved) {
      throw new ApiError(404, 'Selected shipping address not found');
    }
    addressSnapshot = {
      fullName: saved.fullName,
      phone: saved.phone,
      line1: saved.line1,
      line2: saved.line2 || '',
      landmark: saved.landmark || '',
      city: saved.city,
      state: saved.state,
      pincode: saved.pincode,
      country: saved.country || 'India',
    };
  } else if (shippingAddressInput) {
    addressSnapshot = { ...shippingAddressInput, country: 'India' };
  } else {
    throw new ApiError(400, 'Shipping address is required');
  }

  const cartState = await revalidateAndSummarizeCart(cart, { state: addressSnapshot.state });
  if (cartState.items.length === 0) {
    throw new ApiError(400, 'No available items in your bag to checkout');
  }

  const isCod = paymentMethod === 'cod';
  const settings = await SiteSettings.findOne({ key: 'default' }).lean();
  const shipCfg = settings?.shippingConfig || {};

  const mode = shipCfg.serviceablePincodesMode || 'all';
  const deliveryPin = String(addressSnapshot.pincode || '').trim();
  if (
    (mode === 'blacklist' && (shipCfg.blockedPincodes || []).includes(deliveryPin)) ||
    (mode === 'whitelist' &&
      (shipCfg.allowedPincodes || []).length > 0 &&
      !(shipCfg.allowedPincodes || []).includes(deliveryPin))
  ) {
    throw new ApiError(400, `Delivery is not available to pincode ${deliveryPin}`);
  }

  if (isCod) {
    if (shipCfg.codEnabled === false) {
      throw new ApiError(400, 'Cash on Delivery is currently disabled');
    }
    if ((shipCfg.codExcludedPincodes || []).includes(deliveryPin)) {
      throw new ApiError(400, `Cash on Delivery is not available for pincode ${deliveryPin}`);
    }
    const orderTotal = cartState.summary?.grandTotalPaise || 0;
    if (shipCfg.codMinOrderPaise && orderTotal < shipCfg.codMinOrderPaise) {
      throw new ApiError(
        400,
        `Minimum order of ₹${Math.ceil(shipCfg.codMinOrderPaise / 100)} required for COD`
      );
    }
    if (shipCfg.codMaxOrderPaise && orderTotal > shipCfg.codMaxOrderPaise) {
      throw new ApiError(
        400,
        `Cash on Delivery is only available up to ₹${Math.floor(shipCfg.codMaxOrderPaise / 100)}`
      );
    }
  }

  const taxRateBps = settings?.taxRateBps ?? 1800;

  const orderItems = cartState.items.map((item) => {
    const lineTotalPaise = item.unitPricePaise * item.quantity;
    const taxAmountPaise = Math.round((lineTotalPaise * taxRateBps) / (10000 + taxRateBps));
    return {
      product: item.product._id,
      productName: item.product.name,
      productSlug: item.product.slug,
      variantSku: item.variantSku,
      color: item.color,
      size: item.size,
      imageUrl: item.product.images?.[0]?.url || '',
      quantity: item.quantity,
      regularPricePaise: item.regularPricePaise,
      unitPricePaise: item.unitPricePaise,
      taxRateBps,
      taxAmountPaise,
      lineTotalPaise,
    };
  });

  const taxTotalPaise = orderItems.reduce((sum, i) => sum + i.taxAmountPaise, 0);
  const orderNumber = await generateOrderNumber();

  const codFeePaise = isCod ? Math.max(0, Number(shipCfg.codFeePaise || 0)) : 0;
  const grandTotalPaise = (cartState.summary.grandTotalPaise || 0) + codFeePaise;
  const codAdvancePercent = isCod
    ? Math.min(100, Math.max(0, Number(shipCfg.codAdvancePercent ?? 20)))
    : 0;
  const codAdvancePaise =
    isCod && codAdvancePercent > 0 ? Math.round((grandTotalPaise * codAdvancePercent) / 100) : 0;
  const codBalancePaise = isCod ? Math.max(0, grandTotalPaise - codAdvancePaise) : 0;
  const requiresOnlinePayment = !isCod || codAdvancePaise > 0;

  let gatewayOrder = null;
  if (requiresOnlinePayment) {
    gatewayOrder = await createRazorpayTestOrder({
      amountPaise: isCod ? codAdvancePaise : grandTotalPaise,
      receipt: orderNumber,
    });
  }

  const { order, payment } = await runWithOptionalTransaction(async (session) => {
    const sessionOpts = session ? { session } : {};

    const updatedProductsMap = new Map();
    for (const item of cartState.items) {
      const updateOp = !requiresOnlinePayment
        ? { $inc: { 'variants.$.stock': -item.quantity } }
        : { $inc: { 'variants.$.reservedStock': item.quantity } };

      const updatedProduct = await Product.findOneAndUpdate(
        {
          _id: item.product._id,
          status: 'published',
          variants: {
            $elemMatch: {
              sku: item.variantSku,
              isActive: true,
              $expr: {
                $gte: [{ $subtract: ['$stock', '$reservedStock'] }, item.quantity],
              },
            },
          },
        },
        updateOp,
        { new: true, ...sessionOpts }
      );

      if (!updatedProduct) {
        throw new ApiError(
          409,
          `Insufficient stock for "${item.product.name}" (${item.variantSku})`
        );
      }
      updatedProductsMap.set(`${item.product._id}:${item.variantSku}`, updatedProduct);
    }

    if (cartState.appliedCouponCode) {
      await redeemCouponAtomically(cartState.appliedCouponCode);
    }

    const [createdOrder] = await Order.create(
      [
        {
          orderNumber,
          ...(idempotencyKey ? { idempotencyKey } : {}),
          user: user._id,
          channel,
          items: orderItems,
          shippingAddress: addressSnapshot,
          pricing: {
            subtotalPaise: cartState.summary.subtotalPaise,
            discountPaise: cartState.summary.discountPaise,
            couponCode: cartState.appliedCouponCode,
            shippingFeePaise: cartState.summary.shippingFeePaise,
            codFeePaise,
            taxTotalPaise,
            grandTotalPaise,
            ...(isCod
              ? {
                  codAdvancePercent,
                  codAdvancePaise,
                  codBalancePaise,
                }
              : {}),
          },
          status: requiresOnlinePayment ? 'pending_payment' : 'confirmed',
          paymentStatus: 'created',
          shipmentStatus: 'pending',
          refundStatus: 'none',
          timeline: [
            {
              createdAt: new Date(),
              status: requiresOnlinePayment ? 'pending_payment' : 'confirmed',
              note: !requiresOnlinePayment
                ? 'Order confirmed (Cash on Delivery)'
                : isCod
                  ? `Stock reserved for 15 minutes awaiting ${codAdvancePercent}% COD advance payment`
                  : 'Stock reserved for 15 minutes awaiting payment',
              updatedBy: user._id,
            },
          ],
          notes,
        },
      ],
      sessionOpts
    );

    if (requiresOnlinePayment) {
      const expiresAt = new Date(Date.now() + RESERVATION_TTL_MINUTES * 60 * 1000);
      for (const item of cartState.items) {
        await StockReservation.create(
          [
            {
              product: item.product._id,
              variantSku: item.variantSku,
              quantity: item.quantity,
              user: user._id,
              order: createdOrder._id,
              status: 'active',
              expiresAt,
            },
          ],
          sessionOpts
        );
      }
    } else {
      for (const item of cartState.items) {
        const up = updatedProductsMap.get(`${item.product._id}:${item.variantSku}`);
        const v = up?.variants?.find((x) => x.sku === item.variantSku);
        const newStock = v ? Number(v.stock || 0) : 0;
        const previousStock = newStock + item.quantity;
        await InventoryMovement.create(
          [
            {
              product: item.product._id,
              variantSku: item.variantSku,
              type: 'sale',
              delta: -item.quantity,
              quantityDelta: -item.quantity,
              previousStock,
              newStock,
              referenceType: 'Order',
              referenceId: createdOrder._id,
              reason: `COD Order ${orderNumber}`,
              performedBy: user._id,
            },
          ],
          sessionOpts
        );
      }
    }

    const [createdPayment] = await Payment.create(
      [
        {
          order: createdOrder._id,
          user: user._id,
          gateway: requiresOnlinePayment ? 'razorpay' : 'cod',
          method: paymentMethod,
          amountPaise: isCod && codAdvancePaise > 0 ? codAdvancePaise : grandTotalPaise,
          currency: 'INR',
          status: 'created',
          ...(gatewayOrder?.id ? { razorpayOrderId: gatewayOrder.id } : {}),
        },
      ],
      sessionOpts
    );

    cart.items = [];
    cart.appliedCouponCode = null;
    await cart.save(sessionOpts);

    return { order: createdOrder, payment: createdPayment };
  });

  await Notification.create({
    audience: 'admin',
    type: 'ORDER_PLACED',
    title: `New Order ${orderNumber}`,
    message: `${user.name} placed an order of ₹${Math.round(order.pricing.grandTotalPaise / 100)}`,
    link: '/admin/orders',
    metadata: { orderId: order._id.toString(), orderNumber },
  });

  if (io) {
    io.to('admin-room').emit('order:created', {
      orderId: order._id.toString(),
      orderNumber,
      status: order.status,
    });
  }

  return { order, payment, gatewayOrder, idempotentReplay: false };
}

export async function commitOrderPaymentReservations({ orderId, userId }) {
  const reservations = await StockReservation.find({
    order: orderId,
    status: 'active',
  });

  if (reservations.length > 0) {
    for (const resv of reservations) {
      const updatedProduct = await Product.findOneAndUpdate(
        { _id: resv.product, 'variants.sku': resv.variantSku },
        {
          $inc: {
            'variants.$.stock': -resv.quantity,
            'variants.$.reservedStock': -resv.quantity,
          },
        },
        { new: true }
      );

      const variant = updatedProduct?.variants.find((v) => v.sku === resv.variantSku);
      if (variant) {
        await InventoryMovement.create({
          product: resv.product,
          variantSku: resv.variantSku,
          type: 'sale',
          delta: -resv.quantity,
          quantityDelta: -resv.quantity,
          previousStock: variant.stock + resv.quantity,
          newStock: variant.stock,
          referenceType: 'Order',
          referenceId: orderId,
          reason: 'Payment captured & stock reservation committed',
          performedBy: userId,
        });

        const availableAfter = Math.max(0, (variant.stock || 0) - (variant.reservedStock || 0));
        if (availableAfter <= (variant.lowStockThreshold ?? 5)) {
          await Notification.create({
            audience: 'admin',
            type: 'LOW_STOCK_ALERT',
            title: `Low Stock Alert: ${variant.sku}`,
            message: `${updatedProduct.name} (${variant.sku}) has ${availableAfter} unit(s) remaining.`,
            link: '/admin/inventory?stock=low',
          }).catch(() => {});
        }
      }

      resv.status = 'committed';
      await resv.save();
    }
    await Order.updateOne({ _id: orderId }, { $set: { stockCommitted: true } }).catch(() => {});
    return;
  }

  // Fallback: if no active reservation records exist (e.g. expired or direct confirmation),
  // still deduct stock once from order.items so inventory always stays accurate.
  const order = await Order.findById(orderId);
  if (!order || order.stockCommitted) return;

  for (const item of order.items || []) {
    const updatedProduct = await Product.findOneAndUpdate(
      { _id: item.product, 'variants.sku': item.variantSku },
      { $inc: { 'variants.$.stock': -item.quantity } },
      { new: true }
    );
    const variant = updatedProduct?.variants?.find((v) => v.sku === item.variantSku);
    if (variant) {
      await InventoryMovement.create({
        product: item.product,
        variantSku: item.variantSku,
        type: 'sale',
        delta: -item.quantity,
        quantityDelta: -item.quantity,
        previousStock: variant.stock + item.quantity,
        newStock: variant.stock,
        referenceType: 'Order',
        referenceId: orderId,
        reason: `Order ${order.orderNumber} payment confirmed`,
        performedBy: userId,
      });
    }
  }
  await Order.updateOne({ _id: orderId }, { $set: { stockCommitted: true } }).catch(() => {});
}

export async function releaseExpiredStockReservations() {
  const now = new Date();
  const expiredList = await StockReservation.find({
    status: 'active',
    expiresAt: { $lte: now },
  });

  let releasedCount = 0;
  for (const resv of expiredList) {
    await Product.updateOne(
      {
        _id: resv.product,
        variants: {
          $elemMatch: {
            sku: resv.variantSku,
            reservedStock: { $gte: resv.quantity },
          },
        },
      },
      { $inc: { 'variants.$.reservedStock': -resv.quantity } }
    );

    resv.status = 'expired';
    await resv.save();
    releasedCount += 1;

    if (resv.order) {
      await Order.updateOne(
        { _id: resv.order, status: 'pending_payment' },
        {
          $set: { status: 'cancelled', paymentStatus: 'failed' },
          $push: {
            timeline: {
              status: 'cancelled',
              note: 'Payment window expired; stock reservation released',
              timestamp: now,
            },
          },
        }
      );
      await Payment.updateOne(
        { order: resv.order, status: 'created' },
        { $set: { status: 'failed', failureReason: 'Reservation expired' } }
      );
    }
  }

  return releasedCount;
}
