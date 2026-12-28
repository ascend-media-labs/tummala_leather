import { afterEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import app from '../src/app.js';
import * as dbConfig from '../src/config/db.js';
import {
  Address,
  Cart,
  Coupon,
  InventoryMovement,
  Notification,
  Order,
  Payment,
  Product,
  SiteSettings,
  StockReservation,
  User,
} from '../src/models/index.js';
import { placeOrderFromCart } from '../src/services/order.service.js';
import { signAccessToken } from '../src/utils/tokens.js';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('Phase 20: Critical Edge Cases', () => {
  it('prevents overselling when two simultaneous checkouts compete for the last stock unit', async () => {
    const user1 = { _id: new mongoose.Types.ObjectId(), name: 'Buyer 1' };
    const user2 = { _id: new mongoose.Types.ObjectId(), name: 'Buyer 2' };
    const prodId = new mongoose.Types.ObjectId();
    const addrId = new mongoose.Types.ObjectId();

    vi.spyOn(mongoose, 'startSession').mockRejectedValue(
      new Error('Transaction numbers are only allowed on a replica set')
    );
    vi.spyOn(Order, 'findOne').mockReturnValue({
      lean: vi.fn().mockResolvedValue(null),
    });
    vi.spyOn(Address, 'findOne').mockReturnValue({
      lean: vi.fn().mockResolvedValue({
        _id: addrId,
        fullName: 'Buyer',
        phone: '9876543210',
        line1: '12 Jubilee Hills',
        city: 'Hyderabad',
        state: 'Telangana',
        pincode: '500033',
      }),
    });
    vi.spyOn(Cart, 'findOne').mockResolvedValue({
      user: user1._id,
      items: [{ product: prodId, variantSku: 'LAST-1', quantity: 1, unitPricePaise: 250000 }],
      appliedCouponCode: null,
      save: vi.fn().mockResolvedValue(true),
    });
    vi.spyOn(Product, 'findOne').mockReturnValue({
      lean: vi.fn().mockResolvedValue({
        _id: prodId,
        name: 'Limited Atelier Clutch',
        slug: 'limited-atelier-clutch',
        status: 'published',
        variants: [
          {
            sku: 'LAST-1',
            color: 'Rose',
            size: 'One Size',
            regularPricePaise: 300000,
            sellingPricePaise: 250000,
            stock: 1,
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

    // Simulate atomic reservation: only 1st concurrent call acquires the last unit
    let remaining = 1;
    vi.spyOn(Product, 'findOneAndUpdate').mockImplementation(async () => {
      if (remaining > 0) {
        remaining -= 1;
        return { _id: prodId, variants: [{ sku: 'LAST-1', stock: 1, reservedStock: 1 }] };
      }
      return null;
    });

    vi.spyOn(Order, 'create').mockImplementation(async (docs) =>
      docs.map((d) => ({ _id: new mongoose.Types.ObjectId(), ...d }))
    );
    vi.spyOn(StockReservation, 'create').mockResolvedValue([{}]);
    vi.spyOn(InventoryMovement, 'create').mockResolvedValue([{}]);
    vi.spyOn(Payment, 'create').mockImplementation(async (docs) =>
      docs.map((d) => ({ _id: new mongoose.Types.ObjectId(), ...d }))
    );
    vi.spyOn(Notification, 'create').mockResolvedValue({});

    const [r1, r2] = await Promise.allSettled([
      placeOrderFromCart({ user: user1, addressId: addrId.toString(), paymentMethod: 'cod', idempotencyKey: 'k1-unique-key' }),
      placeOrderFromCart({ user: user2, addressId: addrId.toString(), paymentMethod: 'cod', idempotencyKey: 'k2-unique-key' }),
    ]);

    const fulfilled = [r1, r2].filter((r) => r.status === 'fulfilled');
    const rejected = [r1, r2].filter((r) => r.status === 'rejected');

    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);
  });

  it('blocks unauthorized customer resource access (IDOR) on another user order', async () => {
    const customer = {
      _id: new mongoose.Types.ObjectId(),
      email: 'intruder@example.com',
      role: 'customer',
      isActive: true,
    };
    const token = signAccessToken(customer);

    vi.spyOn(User, 'findById').mockResolvedValueOnce(customer);
    vi.spyOn(Order, 'findOne').mockReturnValue({
      lean: vi.fn().mockResolvedValue(null),
    });

    const res = await request(app)
      .get(`/api/v1/orders/${new mongoose.Types.ObjectId()}`)
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(404);
  });

  it('rejects expired or unknown coupons on cart application', async () => {
    const customer = {
      _id: new mongoose.Types.ObjectId(),
      email: 'shopper@example.com',
      role: 'customer',
      isActive: true,
    };
    const prodId = new mongoose.Types.ObjectId();
    const token = signAccessToken(customer);

    vi.spyOn(dbConfig, 'isDbReady').mockReturnValue(true);
    vi.spyOn(User, 'findById').mockResolvedValueOnce(customer);
    vi.spyOn(Cart, 'findOne').mockResolvedValue({
      user: customer._id,
      items: [{ product: prodId, variantSku: 'SKU-1', quantity: 1 }],
    });
    vi.spyOn(Product, 'findOne').mockReturnValue({
      lean: vi.fn().mockResolvedValue({
        _id: prodId,
        name: 'Classic Belt',
        slug: 'classic-belt',
        status: 'published',
        variants: [
          {
            sku: 'SKU-1',
            regularPricePaise: 199900,
            sellingPricePaise: 149900,
            stock: 5,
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
      }),
    });
    vi.spyOn(Coupon, 'findOne').mockReturnValue({
      lean: vi.fn().mockResolvedValue(null),
    });

    const res = await request(app)
      .post('/api/v1/cart/coupon')
      .set('Authorization', `Bearer ${token}`)
      .send({ code: 'EXPIRED99' });

    expect([400, 404]).toContain(res.status);
  });
});
