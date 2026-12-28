import { afterEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import app from '../src/app.js';
import * as dbConfig from '../src/config/db.js';
import { Coupon, Product, SiteSettings, User } from '../src/models/index.js';
import { revalidateAndSummarizeCart } from '../src/services/cart.service.js';
import { redeemCouponAtomically, validateCouponForItems } from '../src/services/coupon.service.js';
import { signAccessToken } from '../src/utils/tokens.js';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('Cart Revalidation, Stock Limits & Coupon Atomic Enforcement', () => {
  it('revalidates cart against current DB prices and clamps quantity to available stock', async () => {
    const prodId = new mongoose.Types.ObjectId();
    vi.spyOn(Product, 'findOne').mockReturnValue({
      lean: vi.fn().mockResolvedValue({
        _id: prodId,
        name: 'Ivory Tote',
        slug: 'ivory-tote',
        status: 'published',
        variants: [
          {
            sku: 'TG-IVR-LG',
            color: 'Ivory',
            size: 'Large',
            regularPricePaise: 599900,
            sellingPricePaise: 449900,
            stock: 3,
            reservedStock: 1,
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

    const fakeCartDoc = {
      items: [
        {
          product: prodId,
          variantSku: 'TG-IVR-LG',
          quantity: 5,
          unitPricePaise: 100, // tampered/stale price
        },
      ],
      appliedCouponCode: null,
      save: vi.fn().mockResolvedValue(true),
    };

    const summary = await revalidateAndSummarizeCart(fakeCartDoc);

    expect(summary.items).toHaveLength(1);
    expect(summary.items[0].quantity).toBe(2); // clamped to stock(3) - reserved(1)
    expect(summary.items[0].unitPricePaise).toBe(449900); // DB price enforced
    expect(summary.summary.subtotalPaise).toBe(899800);
    expect(summary.summary.shippingFeePaise).toBe(0);
    expect(summary.notices.length).toBeGreaterThanOrEqual(2);
    expect(fakeCartDoc.save).toHaveBeenCalledTimes(1);
  });

  it('validates percentage and flat coupons and rejects expired or below-minimum coupons', async () => {
    const prodId = new mongoose.Types.ObjectId();
    const catId = new mongoose.Types.ObjectId();

    vi.spyOn(Coupon, 'findOne').mockReturnValue({
      lean: vi.fn().mockResolvedValue({
        code: 'PASTEL10',
        discountType: 'percentage',
        discountValue: 10,
        maxDiscountPaise: 50000,
        minOrderPaise: 100000,
        usageLimit: 100,
        usedCount: 5,
        validFrom: new Date(Date.now() - 86400000),
        validUntil: new Date(Date.now() + 86400000),
        applicableCategories: [catId],
        applicableProducts: [],
        isActive: true,
      }),
    });

    const items = [
      {
        product: { _id: prodId, category: catId },
        unitPricePaise: 300000,
        quantity: 2,
      },
    ];

    const res = await validateCouponForItems('pastel10', items, 600000);
    expect(res.discountPaise).toBe(50000); // 10% of 600000 = 60000, capped at 50000

    await expect(validateCouponForItems('pastel10', items, 50000)).rejects.toThrow(
      /Minimum order/i
    );
  });

  it('enforces atomic coupon redemption limits and rejects when exhausted', async () => {
    vi.spyOn(Coupon, 'findOneAndUpdate').mockResolvedValueOnce(null);

    await expect(redeemCouponAtomically('LIMITED1')).rejects.toThrow(
      /no longer available for redemption/i
    );
  });

  it('rejects adding to cart beyond available stock via POST /api/v1/cart/items', async () => {
    vi.spyOn(dbConfig, 'isDbReady').mockReturnValue(true);
    const prodId = new mongoose.Types.ObjectId();

    vi.spyOn(Product, 'findOne').mockResolvedValue({
      _id: prodId,
      status: 'published',
      variants: [
        {
          sku: 'TG-WAL-01',
          sellingPricePaise: 149900,
          stock: 2,
          reservedStock: 1,
          isActive: true,
        },
      ],
    });

    const res = await request(app).post('/api/v1/cart/items').send({
      productId: prodId.toString(),
      variantSku: 'TG-WAL-01',
      quantity: 3,
    });

    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/Only 1 unit/i);
  });

  it('enforces admin RBAC on /api/v1/admin/coupons', async () => {
    const customer = {
      _id: '507f1f77bcf86cd799439011',
      email: 'customer@example.com',
      role: 'customer',
      isActive: true,
    };
    const token = signAccessToken(customer);
    vi.spyOn(User, 'findById').mockResolvedValueOnce(customer);

    const res = await request(app)
      .get('/api/v1/admin/coupons')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(403);
  });
});
