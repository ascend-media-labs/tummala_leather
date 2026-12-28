import crypto from 'node:crypto';
import axios from 'axios';
import ApiError from '../utils/ApiError.js';

const SHIPROCKET_BASE_URL = 'https://apiv2.shiprocket.in/v1/external';

let cachedToken = null;
let tokenExpiresAt = 0;

function hasShiprocketCredentials() {
  return Boolean(process.env.SHIPROCKET_EMAIL && process.env.SHIPROCKET_PASSWORD);
}

export function clearShiprocketTokenCache() {
  cachedToken = null;
  tokenExpiresAt = 0;
}

export async function getShiprocketToken(forceRefresh = false) {
  if (!hasShiprocketCredentials()) {
    return null;
  }

  if (!forceRefresh && cachedToken && Date.now() < tokenExpiresAt) {
    return cachedToken;
  }

  try {
    const res = await axios.post(
      `${SHIPROCKET_BASE_URL}/auth/login`,
      {
        email: process.env.SHIPROCKET_EMAIL,
        password: process.env.SHIPROCKET_PASSWORD,
      },
      { timeout: 10000 }
    );

    cachedToken = res.data?.token;
    // Shiprocket tokens last 10 days; cache for 9 days
    tokenExpiresAt = Date.now() + 9 * 24 * 60 * 60 * 1000;
    return cachedToken;
  } catch (err) {
    clearShiprocketTokenCache();
    throw new ApiError(
      502,
      `Shiprocket authentication failed: ${err.response?.data?.message || err.message}`
    );
  }
}

async function shiprocketRequest(method, path, data = null, retryOn401 = true) {
  const token = await getShiprocketToken();
  if (!token) {
    return null;
  }

  try {
    const res = await axios({
      method,
      url: `${SHIPROCKET_BASE_URL}${path}`,
      data,
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      timeout: 12000,
    });
    return res.data;
  } catch (err) {
    if (err.response?.status === 401 && retryOn401) {
      await getShiprocketToken(true);
      return shiprocketRequest(method, path, data, false);
    }
    throw new ApiError(
      502,
      `Shiprocket API error: ${err.response?.data?.message || err.message}`
    );
  }
}

export async function checkPincodeServiceability({
  pickupPincode = '500033',
  deliveryPincode,
  weightKg = 0.5,
  cod = false,
}) {
  if (!/^[1-9][0-9]{5}$/.test(deliveryPincode)) {
    throw new ApiError(400, 'Please enter a valid 6-digit Indian pincode');
  }

  if (!hasShiprocketCredentials()) {
    return {
      serviceable: true,
      mode: 'sandbox_simulated',
      pickupPincode,
      deliveryPincode,
      estimatedDaysMin: 3,
      estimatedDaysMax: 6,
      shippingFeePaise: 9900,
      couriers: [
        { courierId: 1, name: 'Sandbox Surface Express', etd: '3-6 days', ratePaise: 9900 },
      ],
    };
  }

  const query = new URLSearchParams({
    pickup_postcode: pickupPincode,
    delivery_postcode: deliveryPincode,
    weight: String(Math.max(0.1, weightKg)),
    cod: cod ? '1' : '0',
  });

  const data = await shiprocketRequest('get', `/courier/serviceability/?${query.toString()}`);
  const couriers = data?.data?.available_courier_companies || [];

  if (couriers.length === 0) {
    return {
      serviceable: false,
      mode: 'shiprocket_live',
      pickupPincode,
      deliveryPincode,
      couriers: [],
    };
  }

  const sorted = [...couriers].sort((a, b) => (a.rate || 0) - (b.rate || 0));
  const best = sorted[0];

  return {
    serviceable: true,
    mode: 'shiprocket_live',
    pickupPincode,
    deliveryPincode,
    estimatedDaysMin: Number(best.estimated_delivery_days) || 3,
    estimatedDaysMax: (Number(best.estimated_delivery_days) || 3) + 2,
    shippingFeePaise: Math.round((Number(best.rate) || 99) * 100),
    couriers: sorted.slice(0, 5).map((c) => ({
      courierId: c.courier_company_id,
      name: c.courier_name,
      etd: c.etd,
      ratePaise: Math.round((Number(c.rate) || 0) * 100),
    })),
  };
}

export async function createShiprocketShipment({ order, pickupLocation = 'Primary', pkg }) {
  if (!hasShiprocketCredentials()) {
    return {
      mode: 'sandbox_simulated',
      shiprocketOrderId: `SR_ORD_${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
      shipmentId: `SR_SHP_${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
    };
  }

  const payload = {
    order_id: order.orderNumber,
    order_date: new Date(order.createdAt).toISOString().slice(0, 16).replace('T', ' '),
    pickup_location: pickupLocation,
    billing_customer_name: order.shippingAddress.fullName,
    billing_last_name: '',
    billing_address: order.shippingAddress.line1,
    billing_address_2: order.shippingAddress.line2 || '',
    billing_city: order.shippingAddress.city,
    billing_pincode: order.shippingAddress.pincode,
    billing_state: order.shippingAddress.state,
    billing_country: 'India',
    billing_email: order.user?.email || 'customer@tummalagroup.com',
    billing_phone: order.shippingAddress.phone,
    shipping_is_billing: true,
    order_items: order.items.map((item) => ({
      name: item.productName,
      sku: item.variantSku,
      units: item.quantity,
      selling_price: Math.round(item.unitPricePaise / 100),
    })),
    payment_method: order.paymentStatus === 'captured' ? 'Prepaid' : 'COD',
    sub_total: Math.round(order.pricing.grandTotalPaise / 100),
    length: Math.max(1, pkg.dimensionsCm.length || 25),
    breadth: Math.max(1, pkg.dimensionsCm.width || 20),
    height: Math.max(1, pkg.dimensionsCm.height || 10),
    weight: Math.max(0.1, (pkg.weightGrams || 500) / 1000),
  };

  const data = await shiprocketRequest('post', '/orders/create/adhoc', payload);
  return {
    mode: 'shiprocket_api',
    shiprocketOrderId: String(data.order_id),
    shipmentId: String(data.shipment_id),
  };
}

export async function assignShiprocketAwb({ shipmentId, courierId }) {
  if (!hasShiprocketCredentials()) {
    return {
      awbCode: `AWB${crypto.randomBytes(5).toString('hex').toUpperCase()}`,
      courierName: 'Sandbox Express',
    };
  }

  const data = await shiprocketRequest('post', '/courier/assign/awb', {
    shipment_id: shipmentId,
    ...(courierId ? { courier_id: courierId } : {}),
  });

  const awbData = data?.response?.data || {};
  return {
    awbCode: awbData.awb_code,
    courierName: awbData.courier_name || 'Shiprocket Courier',
  };
}

export async function generateShiprocketLabel(shipmentId) {
  if (!hasShiprocketCredentials()) {
    return { labelUrl: `https://sandbox.shiprocket.test/label/${shipmentId}.pdf` };
  }

  const data = await shiprocketRequest('post', '/courier/generate/label', {
    shipment_id: [shipmentId],
  });
  return { labelUrl: data?.label_url || '' };
}

export async function scheduleShiprocketPickup(shipmentId) {
  if (!hasShiprocketCredentials()) {
    return { pickupScheduled: true, pickupToken: `PKP_${Date.now()}` };
  }

  const data = await shiprocketRequest('post', '/courier/generate/pickup', {
    shipment_id: [shipmentId],
  });
  return { pickupScheduled: true, raw: data };
}

export async function trackShiprocketAwb(awbCode) {
  if (!hasShiprocketCredentials()) {
    return {
      status: 'in_transit',
      activities: [
        {
          status: 'in_transit',
          location: 'Hyderabad Hub',
          description: 'Sandbox tracking event',
          timestamp: new Date(),
        },
      ],
    };
  }

  const data = await shiprocketRequest('get', `/courier/track/awb/${encodeURIComponent(awbCode)}`);
  const track = data?.tracking_data || {};
  const activities = (track.shipment_track_activities || []).map((a) => ({
    status: a['sr-status-label'] || a.activity || 'update',
    location: a.location || '',
    description: a.activity || '',
    timestamp: a.date ? new Date(a.date) : new Date(),
  }));

  return {
    status: track.shipment_status || 'in_transit',
    activities,
  };
}

export async function cancelShiprocketOrder(shiprocketOrderId) {
  if (!hasShiprocketCredentials()) {
    return { cancelled: true };
  }

  await shiprocketRequest('post', '/orders/cancel', { ids: [Number(shiprocketOrderId)] });
  return { cancelled: true };
}

export async function createShiprocketReversePickup({ order, returnRequest }) {
  if (!hasShiprocketCredentials()) {
    return {
      reverseOrderId: `SR_RET_${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
      shipmentId: `SR_RSHP_${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
    };
  }

  const payload = {
    order_id: returnRequest.returnNumber,
    order_date: new Date().toISOString().slice(0, 16).replace('T', ' '),
    pickup_customer_name: order.shippingAddress.fullName,
    pickup_address: order.shippingAddress.line1,
    pickup_city: order.shippingAddress.city,
    pickup_state: order.shippingAddress.state,
    pickup_country: 'India',
    pickup_pincode: order.shippingAddress.pincode,
    pickup_phone: order.shippingAddress.phone,
    shipping_customer_name: 'Tummala Group Warehouse',
    shipping_address: 'Primary Atelier Warehouse',
    shipping_city: 'Hyderabad',
    shipping_state: 'Telangana',
    shipping_country: 'India',
    shipping_pincode: '500033',
    order_items: (returnRequest.items || []).map((i) => ({
      name: i.variantSku,
      sku: i.variantSku,
      units: i.quantity,
      selling_price: Math.round(i.unitPricePaise / 100),
    })),
    payment_method: 'Prepaid',
    sub_total: Math.round(order.pricing.grandTotalPaise / 100),
    length: 25,
    breadth: 20,
    height: 10,
    weight: 0.5,
  };

  const data = await shiprocketRequest('post', '/orders/create/return', payload);
  return {
    reverseOrderId: String(data?.order_id || ''),
    shipmentId: String(data?.shipment_id || ''),
  };
}

export function verifyShiprocketWebhookToken(headerToken) {
  const expected = process.env.SHIPROCKET_WEBHOOK_TOKEN;
  if (!expected || !headerToken) return false;
  const bufA = Buffer.from(expected);
  const bufB = Buffer.from(String(headerToken));
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}
