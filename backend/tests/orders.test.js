import { afterEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import app from '../src/app.js';
import {
  Address,
  Cart,
  InventoryMovement,
  Notification,
  Order,
  Payment,
  Product,
  SiteSettings,
  StockReservation,
  User,
} from '../src/models/index.js';
import {
  calculateCheckoutQuote,
  placeOrderFromCart,
  releaseExpiredStockReservations,
} from '../src/services/order.service.js';
import { signAccessToken } from '../src/utils/tokens.js';
import * as razorpay from '../src/services/razorpay.service.js';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('Checkout Quote, Stock Reservations, Idempotency & Expiration', () => {
  it('calculates server-side checkout quote in integer paise', async () => {
    const userId = new mongoose.Types.ObjectId();
    const prodId = new mongoose.Types.ObjectId();

    vi.spyOn(Cart, 'findOne').mockResolvedValue({
      user: userId,
      items: [{ product: prodId, variantSku: 'TG-BAG-01', quantity: 1, unitPricePaise: 250000 }],
      appliedCouponCode: null,
    });
    vi.spyOn(Product, 'findOne').mockReturnValue({
      lean: vi.fn().mockResolvedValue({
        _id: prodId,
        name: 'Ivory Tote',
        slug: 'ivory-tote',
        status: 'published',
        variants: [
          {
            sku: 'TG-BAG-01',
            color: 'Ivory',
            size: 'Large',
            regularPricePaise: 300000,
            sellingPricePaise: 250000,
            stock: 10,
            reservedStock: 0,
            isActive: true,
          },
        ],
      }),
    });
    vi.spyOn(SiteSettings, 'findOne').mockReturnValue({
      lean: vi.fn().mockResolvedValue({
        freeShippingThresholdPaise: 199900,
        defaultShippingFeePaise: 9900,
        taxRateBps: 1800,
      }),
    });

    const quote = await calculateCheckoutQuote({ userId, pincode: '500033' });
    expect(quote.summary.subtotalPaise).toBe(250000);
    expect(quote.summary.taxTotalPaise).toBeGreaterThan(0);
    expect(quote.summary.grandTotalPaise).toBe(250000);
    expect(quote.delivery.serviceable).toBe(true);
  });

  it('creates unpaid UPI order as pending_payment with StockReservation (never confirmed)', async () => {
    vi.spyOn(razorpay, 'createRazorpayOrder').mockResolvedValue({ id: 'order_fixture' });
    const userId = new mongoose.Types.ObjectId();
    const prodId = new mongoose.Types.ObjectId();
    const addrId = new mongoose.Types.ObjectId();

    const cartDoc = {
      user: userId,
      items: [{ product: prodId, variantSku: 'TG-BAG-01', quantity: 2, unitPricePaise: 250000 }],
      appliedCouponCode: null,
      save: vi.fn().mockResolvedValue(true),
    };

    vi.spyOn(Order, 'findOne').mockReturnValue({ lean: vi.fn().mockResolvedValue(null) });
    vi.spyOn(Cart, 'findOne').mockResolvedValue(cartDoc);
    vi.spyOn(Product, 'findOne').mockReturnValue({
      lean: vi.fn().mockResolvedValue({
        _id: prodId,
        name: 'Ivory Tote',
        slug: 'ivory-tote',
        status: 'published',
        images: [{ url: 'https://example.com/tote.jpg' }],
        variants: [
          {
            sku: 'TG-BAG-01',
            color: 'Ivory',
            size: 'Large',
            regularPricePaise: 300000,
            sellingPricePaise: 250000,
            stock: 10,
            reservedStock: 0,
            isActive: true,
          },
        ],
      }),
    });
    vi.spyOn(SiteSettings, 'findOne').mockReturnValue({
      lean: vi.fn().mockResolvedValue({
        freeShippingThresholdPaise: 199900,
        defaultShippingFeePaise: 9900,
        taxRateBps: 1800,
      }),
    });
    vi.spyOn(Address, 'findOne').mockReturnValue({
      lean: vi.fn().mockResolvedValue({
        _id: addrId,
        fullName: 'Ananya',
        phone: '9876543210',
        line1: '10 Jubilee Hills',
        city: 'Hyderabad',
        state: 'Telangana',
        pincode: '500033',
      }),
    });
    vi.spyOn(mongoose, 'startSession').mockRejectedValue(
      new Error('Transaction numbers are only allowed on a replica set')
    );
    vi.spyOn(Product, 'findOneAndUpdate').mockResolvedValue({
      _id: prodId,
      variants: [{ sku: 'TG-BAG-01', stock: 10, reservedStock: 2 }],
    });
    vi.spyOn(Order, 'create').mockImplementation(async (docs) =>
      docs.map((d) => ({ _id: new mongoose.Types.ObjectId(), ...d }))
    );
    const resvSpy = vi.spyOn(StockReservation, 'create').mockResolvedValue([{}]);
    vi.spyOn(Payment, 'create').mockImplementation(async (docs) =>
      docs.map((d) => ({ _id: new mongoose.Types.ObjectId(), ...d }))
    );
    vi.spyOn(Notification, 'create').mockResolvedValue({});

    const result = await placeOrderFromCart({
      user: { _id: userId, name: 'Ananya' },
      addressId: addrId.toString(),
      paymentMethod: 'upi',
      idempotencyKey: 'idem-key-123456',
    });

    expect(result.order.status).toBe('pending_payment');
    expect(result.order.paymentStatus).toBe('created');
    expect(resvSpy).toHaveBeenCalledTimes(1);
    expect(result.idempotentReplay).toBe(false);
  });

  it('replays existing order on duplicate idempotencyKey without creating a new order', async () => {
    const userId = new mongoose.Types.ObjectId();
    const existingOrderId = new mongoose.Types.ObjectId();

    vi.spyOn(Order, 'findOne').mockReturnValue({
      lean: vi.fn().mockResolvedValue({
        _id: existingOrderId,
        orderNumber: 'TG-20261224-ABCD',
        status: 'pending_payment',
      }),
    });
    vi.spyOn(Payment, 'findOne').mockReturnValue({
      lean: vi.fn().mockResolvedValue({
        razorpayOrderId: 'order_test_123',
        amountPaise: 250000,
      }),
    });
    const cartSpy = vi.spyOn(Cart, 'findOne');

    const result = await placeOrderFromCart({
      user: { _id: userId, name: 'Ananya' },
      addressId: 'addr1',
      idempotencyKey: 'idem-key-123456',
    });

    expect(result.idempotentReplay).toBe(true);
    expect(result.order.orderNumber).toBe('TG-20261224-ABCD');
    expect(cartSpy).not.toHaveBeenCalled();
  });

  it('releases expired stock reservations and marks unpaid orders as cancelled', async () => {
    const orderId = new mongoose.Types.ObjectId();
    const prodId = new mongoose.Types.ObjectId();
    const saveMock = vi.fn().mockResolvedValue(true);

    vi.spyOn(StockReservation, 'find').mockResolvedValue([
      {
        _id: new mongoose.Types.ObjectId(),
        product: prodId,
        variantSku: 'TG-BAG-01',
        quantity: 2,
        order: orderId,
        status: 'active',
        save: saveMock,
      },
    ]);
    const prodSpy = vi.spyOn(Product, 'updateOne').mockResolvedValue({ modifiedCount: 1 });
    const orderSpy = vi.spyOn(Order, 'updateOne').mockResolvedValue({ modifiedCount: 1 });
    const paySpy = vi.spyOn(Payment, 'updateOne').mockResolvedValue({ modifiedCount: 1 });

    const released = await releaseExpiredStockReservations();
    expect(released).toBe(1);
    expect(prodSpy).toHaveBeenCalledTimes(1);
    expect(orderSpy).toHaveBeenCalledTimes(1);
    expect(paySpy).toHaveBeenCalledTimes(1);
    expect(saveMock).toHaveBeenCalledTimes(1);
  });

  it('enforces admin RBAC on /api/v1/admin/orders', async () => {
    const customer = { _id: new mongoose.Types.ObjectId(), email: 'c@b.com', role: 'customer', isActive: true };
    const token = signAccessToken(customer);
    vi.spyOn(User, 'findById').mockResolvedValueOnce(customer);

    const res = await request(app)
      .get('/api/v1/admin/orders')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(403);
  });
});
