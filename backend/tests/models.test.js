import { describe, expect, it, vi } from 'vitest';
import mongoose from 'mongoose';
import * as db from '../src/config/db.js';
import * as models from '../src/models/index.js';

const oid = () => new mongoose.Types.ObjectId();

describe('Mongoose Models & Schema Validations (22 Models)', () => {
  it('exports all 22 required models', () => {
    const expected = [
      'User',
      'RefreshSession',
      'Address',
      'Category',
      'Product',
      'SizeChart',
      'InventoryMovement',
      'StockReservation',
      'Cart',
      'Wishlist',
      'Order',
      'Payment',
      'Shipment',
      'Coupon',
      'Review',
      'ReturnRequest',
      'Refund',
      'Notification',
      'Banner',
      'SiteSettings',
      'AuditLog',
      'WebhookEvent',
    ];

    for (const name of expected) {
      expect(models[name]).toBeDefined();
      expect(models[name].modelName).toBe(name);
    }
  });

  it('validates Product integer paise, variant price/stock invariants, and unique variant SKUs', async () => {
    const validProduct = new models.Product({
      name: 'Ivory Tote',
      slug: 'ivory-tote',
      category: oid(),
      description: 'Handcrafted leather tote',
      leatherMaterial: 'Full-grain cowhide',
      status: 'published',
      variants: [
        {
          sku: 'TG-IVR-01',
          color: 'Ivory',
          colorHex: '#FAF7F2',
          size: 'Large',
          regularPricePaise: 599900,
          sellingPricePaise: 499900,
          stock: 10,
          reservedStock: 2,
        },
      ],
    });
    await expect(validProduct.validate()).resolves.toBeUndefined();

    const decimalPriceProduct = new models.Product({
      name: 'Bad Price Tote',
      slug: 'bad-price-tote',
      category: oid(),
      description: 'Test',
      leatherMaterial: 'Leather',
      variants: [
        {
          sku: 'TG-BAD-01',
          color: 'Tan',
          size: 'M',
          regularPricePaise: 499900.5,
          sellingPricePaise: 399900,
          stock: 5,
        },
      ],
    });
    await expect(decimalPriceProduct.validate()).rejects.toThrow(/integer in paise/i);

    const sellingExceedsRegular = new models.Product({
      name: 'Overpriced Tote',
      slug: 'overpriced-tote',
      category: oid(),
      description: 'Test',
      leatherMaterial: 'Leather',
      variants: [
        {
          sku: 'TG-OVR-01',
          color: 'Tan',
          size: 'M',
          regularPricePaise: 100000,
          sellingPricePaise: 150000,
          stock: 5,
        },
      ],
    });
    await expect(sellingExceedsRegular.validate()).rejects.toThrow(/cannot exceed regular price/i);

    const duplicateSkuProduct = new models.Product({
      name: 'Dup SKU Tote',
      slug: 'dup-sku-tote',
      category: oid(),
      description: 'Test',
      leatherMaterial: 'Leather',
      variants: [
        {
          sku: 'TG-DUP-01',
          color: 'Tan',
          size: 'M',
          regularPricePaise: 200000,
          sellingPricePaise: 150000,
          stock: 5,
        },
        {
          sku: 'TG-DUP-01',
          color: 'Ivory',
          size: 'L',
          regularPricePaise: 200000,
          sellingPricePaise: 150000,
          stock: 5,
        },
      ],
    });
    await expect(duplicateSkuProduct.validate()).rejects.toThrow(/Duplicate variant SKU/i);
  });

  it('validates Order immutable snapshots and state enums', async () => {
    const order = new models.Order({
      orderNumber: 'TG-2026-0001',
      user: oid(),
      channel: 'instagram',
      items: [
        {
          product: oid(),
          productName: 'Ivory Tote',
          productSlug: 'ivory-tote',
          variantSku: 'TG-IVR-01',
          color: 'Ivory',
          size: 'Large',
          quantity: 1,
          regularPricePaise: 599900,
          unitPricePaise: 499900,
          taxRateBps: 1800,
          taxAmountPaise: 76256,
          lineTotalPaise: 499900,
        },
      ],
      shippingAddress: {
        fullName: 'Aarav Tummala',
        phone: '9876543210',
        line1: '12 Jubilee Hills',
        city: 'Hyderabad',
        state: 'Telangana',
        pincode: '500033',
      },
      pricing: {
        subtotalPaise: 499900,
        discountPaise: 0,
        shippingFeePaise: 0,
        taxTotalPaise: 76256,
        grandTotalPaise: 499900,
      },
      status: 'confirmed',
      paymentStatus: 'captured',
      shipmentStatus: 'pending',
    });

    await expect(order.validate()).resolves.toBeUndefined();

    order.status = 'invalid_status';
    await expect(order.validate()).rejects.toThrow();
  });

  it('validates Address Indian pincode and Coupon date/percentage rules', async () => {
    const badAddress = new models.Address({
      user: oid(),
      fullName: 'Test User',
      phone: '9876543210',
      line1: 'MG Road',
      city: 'Bengaluru',
      state: 'Karnataka',
      pincode: '01234',
    });
    await expect(badAddress.validate()).rejects.toThrow(/pincode/i);

    const badCoupon = new models.Coupon({
      code: 'BAD150',
      discountType: 'percentage',
      discountValue: 150,
      validFrom: new Date('2026-01-01'),
      validUntil: new Date('2026-02-01'),
    });
    await expect(badCoupon.validate()).rejects.toThrow(/cannot exceed 100/i);
  });

  it('preserves User hiddenFields (passwordHash, mfaSecret) when saving a doc loaded without +select', async () => {
    const storedRow = {
      id: 'user-hidden-test-1',
      data: JSON.stringify({
        name: 'Sravani',
        email: 'sravani@example.com',
        role: 'customer',
        isActive: true,
        passwordHash: '$2a$10$preservedHashValue1234567890',
        mfaSecret: 'SECRET_MFA_KEY',
      }),
      created_at: new Date('2027-01-01T00:00:00Z'),
      updated_at: new Date('2027-01-01T00:00:00Z'),
    };

    const queryMock = vi.fn(async (sql, params) => {
      if (sql.startsWith('SELECT * FROM `users`')) {
        return [[storedRow]];
      }
      if (sql.startsWith('SELECT data FROM `users`')) {
        return [[{ data: storedRow.data }]];
      }
      if (sql.startsWith('INSERT INTO `users`')) {
        const dataIndex = params.length - 3;
        storedRow.data = params[dataIndex];
        return [{ affectedRows: 1 }];
      }
      return [[]];
    });

    const getPoolSpy = vi.spyOn(db, 'getPool').mockReturnValue({ query: queryMock });
    try {
      const user = await models.User.findById('user-hidden-test-1');
      expect(user).toBeTruthy();
      expect(user.passwordHash).toBeUndefined();
      expect(user.mfaSecret).toBeUndefined();

      user.name = 'Sravani Updated';
      await user.save();

      const savedData = JSON.parse(storedRow.data);
      expect(savedData.name).toBe('Sravani Updated');
      expect(savedData.passwordHash).toBe('$2a$10$preservedHashValue1234567890');
      expect(savedData.mfaSecret).toBe('SECRET_MFA_KEY');
    } finally {
      getPoolSpy.mockRestore();
    }
  });
});
