import { afterEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import app from '../src/app.js';
import * as dbConfig from '../src/config/db.js';
import { Category, Product, Review } from '../src/models/index.js';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('Catalog, Search, Filters, Pagination & Pincode APIs', () => {
  it('GET /api/v1/catalog/products returns empty paginated payload when DB is disconnected', async () => {
    const res = await request(app).get('/api/v1/catalog/products?page=2&limit=6');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.pagination.page).toBe(2);
    expect(res.body.data.pagination.limit).toBe(6);
    expect(res.body.data.products).toEqual([]);
  });

  it('GET /api/v1/catalog/products filters by category, search, color, size, and paginates when DB is connected', async () => {
    vi.spyOn(dbConfig, 'isDbReady').mockReturnValue(true);
    const catId = new mongoose.Types.ObjectId();

    vi.spyOn(Category, 'findOne').mockReturnValue({
      lean: vi.fn().mockResolvedValue({ _id: catId, slug: 'leather-bags', name: 'Leather Bags' }),
    });

    const mockProducts = [
      {
        _id: new mongoose.Types.ObjectId(),
        name: 'Ivory Tote',
        slug: 'ivory-tote',
        variants: [{ sku: 'TG-1', color: 'Ivory', size: 'Large', sellingPricePaise: 499900 }],
      },
    ];

    vi.spyOn(Product, 'find')
      .mockReturnValueOnce({
        populate: () => ({
          sort: () => ({
            skip: () => ({
              limit: () => ({
                lean: vi.fn().mockResolvedValue(mockProducts),
              }),
            }),
          }),
        }),
      })
      .mockReturnValueOnce({
        select: () => ({
          lean: vi.fn().mockResolvedValue(mockProducts),
        }),
      });

    vi.spyOn(Product, 'countDocuments').mockResolvedValue(1);

    const res = await request(app).get(
      '/api/v1/catalog/products?category=leather-bags&q=Ivory&color=Ivory&size=Large&page=1&limit=12'
    );

    expect(res.status).toBe(200);
    expect(res.body.data.products).toHaveLength(1);
    expect(res.body.data.pagination.total).toBe(1);
    expect(res.body.data.facets.colors).toContain('Ivory');
    expect(res.body.data.facets.sizes).toContain('Large');
  });

  it('GET /api/v1/catalog/products/:slug returns 404 when product does not exist', async () => {
    vi.spyOn(dbConfig, 'isDbReady').mockReturnValue(true);
    vi.spyOn(Product, 'findOne').mockReturnValue({
      populate: () => ({
        populate: () => ({
          populate: () => ({
            lean: vi.fn().mockResolvedValue(null),
          }),
        }),
      }),
    });

    const res = await request(app).get('/api/v1/catalog/products/non-existent');
    expect(res.status).toBe(404);
  });

  it('GET /api/v1/catalog/products/:slug returns product, reviews, and relatedProducts', async () => {
    vi.spyOn(dbConfig, 'isDbReady').mockReturnValue(true);
    const prodId = new mongoose.Types.ObjectId();
    const catId = new mongoose.Types.ObjectId();

    vi.spyOn(Product, 'findOne').mockReturnValue({
      populate: () => ({
        populate: () => ({
          populate: () => ({
            lean: vi.fn().mockResolvedValue({
              _id: prodId,
              name: 'Ivory Tote',
              slug: 'ivory-tote',
              category: { _id: catId, name: 'Bags', slug: 'leather-bags' },
              variants: [],
            }),
          }),
        }),
      }),
    });

    vi.spyOn(Review, 'find').mockReturnValue({
      populate: () => ({
        sort: () => ({
          limit: () => ({
            lean: vi.fn().mockResolvedValue([]),
          }),
        }),
      }),
    });

    vi.spyOn(Product, 'find').mockReturnValue({
      sort: () => ({
        limit: () => ({
          lean: vi.fn().mockResolvedValue([]),
        }),
      }),
    });

    const res = await request(app).get('/api/v1/catalog/products/ivory-tote');
    expect(res.status).toBe(200);
    expect(res.body.data.product.slug).toBe('ivory-tote');
    expect(Array.isArray(res.body.data.reviews)).toBe(true);
    expect(Array.isArray(res.body.data.relatedProducts)).toBe(true);
  });

  it('GET /api/v1/catalog/pincode/:pincode validates Indian 6-digit pincode', async () => {
    const invalid = await request(app).get('/api/v1/catalog/pincode/0123');
    expect(invalid.status).toBe(400);

    const valid = await request(app).get('/api/v1/catalog/pincode/500033');
    expect(valid.status).toBe(200);
    expect(valid.body.data.serviceable).toBe(true);
  });
});
