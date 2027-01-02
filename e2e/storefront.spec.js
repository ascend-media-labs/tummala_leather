import { test, expect } from '@playwright/test';

const SAMPLE_PRODUCTS = [
  {
    _id: 'prod_1',
    name: 'Pastel Blush Leather Tote',
    slug: 'pastel-blush-leather-tote',
    shortDescription: 'Handcrafted full-grain blush leather tote.',
    description: 'Handcrafted in India with full-grain leather and brass hardware.',
    leatherMaterial: 'Full-Grain Leather',
    careInstructions: 'Wipe with dry soft cloth.',
    isFeatured: true,
    isBestseller: true,
    category: { _id: 'cat_1', name: 'Tote Bags', slug: 'tote-bags' },
    images: [{ url: '', alt: 'Pastel Blush Leather Tote' }],
    variants: [
      {
        sku: 'PBLT-ROSE-M',
        color: 'Dusty Rose',
        size: 'Medium',
        regularPricePaise: 599900,
        sellingPricePaise: 499900,
        stock: 8,
        reservedStock: 0,
        isActive: true,
      },
    ],
  },
];

async function mockApiRoutes(page) {
  await page.route('https://fonts.googleapis.com/**', (route) =>
    route.fulfill({ status: 200, contentType: 'text/css', body: '' })
  );
  await page.route('https://fonts.gstatic.com/**', (route) =>
    route.fulfill({ status: 200, contentType: 'font/woff2', body: '' })
  );
  await page.route('**/api/v1/**', async (route) => {
    const url = route.request().url();
    if (url.includes('/storefront/home')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: {
            dbConnected: true,
            categories: [{ _id: 'cat_1', name: 'Tote Bags', slug: 'tote-bags' }],
            featuredProducts: SAMPLE_PRODUCTS,
            newArrivals: SAMPLE_PRODUCTS,
            bestsellers: SAMPLE_PRODUCTS,
            banners: { hero: [], collection: [], promo_strip: [] },
            reviews: [],
            settings: {
              brandName: 'Tummala Group',
              announcementBar: { text: 'HANDCRAFTED LEATHER • PAN-INDIA SHIPPING', link: '/shop', isActive: true },
            },
          },
        }),
      });
    }
    if (url.includes('/storefront/cms')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: {
            brandName: 'Tummala Group',
            legalPolicies: {
              privacyPolicy: 'Sample Privacy Policy',
              termsOfService: 'Sample Terms',
              shippingPolicy: 'Sample Shipping Policy',
              returnPolicy: 'Sample Return Policy',
              cancellationPolicy: 'Sample Cancellation Policy',
              cookiePolicy: 'Sample Cookie Policy',
            },
            legalPolicyVersions: [],
            faqs: [{ question: 'How is leather cared for?', answer: 'Keep dry and condition periodically.', category: 'Care' }],
          },
        }),
      });
    }
    if (url.includes('/catalog/products/pastel-blush-leather-tote')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: { product: SAMPLE_PRODUCTS[0], reviews: [], relatedProducts: [] },
        }),
      });
    }
    if (url.includes('/catalog/products')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: {
            products: SAMPLE_PRODUCTS,
            pagination: { page: 1, limit: 12, total: 1, totalPages: 1 },
          },
        }),
      });
    }
    if (url.includes('/catalog/categories')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: { categories: [{ _id: 'cat_1', name: 'Tote Bags', slug: 'tote-bags' }] },
        }),
      });
    }
    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ success: true, data: {} }),
    });
  });
}

test.describe('Phase 20: Storefront, Legal, Admin Login & Responsiveness', () => {
  test('renders homepage, cookie banner, shop, product detail, legal pages and admin login without console errors', async ({ page }) => {
    const consoleErrors = [];
    const pageErrors = [];

    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => {
      pageErrors.push(err.message);
    });

    await mockApiRoutes(page);

    // 1. Homepage & Cookie Consent
    await page.goto('/');
    await expect(page.locator('h1')).toBeVisible();
    await expect(page.getByRole('dialog', { name: 'Cookie preferences' })).toBeVisible();
    await page.getByRole('button', { name: 'Essential Only' }).click();
    await expect(page.getByRole('dialog', { name: 'Cookie preferences' })).toBeHidden();

    // 2. Shop Page
    await page.goto('/shop');
    await expect(
      page.getByRole('link', { name: 'Pastel Blush Leather Tote', exact: true })
    ).toBeVisible();

    // 3. Product Detail Page & Guest Buy Now
    await page.goto('/product/pastel-blush-leather-tote');
    await expect(page.getByRole('heading', { name: 'Pastel Blush Leather Tote' })).toBeVisible();
    await page.getByRole('button', { name: /^Buy Now$/i }).first().click();
    await expect(page).toHaveURL(/\/cart$/);

    // 4. Legal & FAQ Pages
    await page.goto('/faqs');
    await expect(page.getByRole('heading', { name: 'Frequently Asked Questions' })).toBeVisible();
    await page.goto('/privacy-policy');
    await expect(page.getByRole('heading', { name: 'Privacy Policy' })).toBeVisible();
    await page.goto('/privacy-center');
    await expect(page.getByRole('heading', { name: 'Privacy & Consent Center' })).toBeVisible();

    // 5. Admin Login Page
    await page.goto('/admin/login');
    await expect(page.getByRole('heading', { name: 'Admin Sign In' })).toBeVisible();

    expect(pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });
});
