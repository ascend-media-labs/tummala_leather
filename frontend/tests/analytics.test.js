import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  saveCookieConsent,
  trackAddToCart,
  trackBeginCheckout,
  trackPurchase,
  trackViewItem,
} from '../src/utils/analytics.js';

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
    clear: () => store.clear(),
  };
}

describe('Phase 18: Consent-aware GA4 analytics', () => {
  let gtagSpy;

  beforeEach(() => {
    gtagSpy = vi.fn();
    globalThis.window = {
      localStorage: createMemoryStorage(),
      sessionStorage: createMemoryStorage(),
      gtag: gtagSpy,
      dataLayer: [],
    };
  });

  it('does not track events when analytics consent has not been granted', () => {
    const product = { _id: 'p1', name: 'Leather Tote' };
    const variant = { sku: 'SKU-1', sellingPricePaise: 299900 };

    expect(trackViewItem(product, variant)).toBe(false);
    expect(trackAddToCart(product, variant, 1)).toBe(false);
    expect(gtagSpy).not.toHaveBeenCalled();
  });

  it('tracks ecommerce events without PII and deduplicates purchases by transaction_id', () => {
    saveCookieConsent({ analytics: true, marketing: false });

    const product = { _id: 'p1', name: 'Leather Tote', category: { name: 'Totes' } };
    const variant = { sku: 'SKU-1', color: 'Tan', size: 'M', sellingPricePaise: 299900 };

    expect(trackViewItem(product, variant)).toBe(true);
    expect(trackAddToCart(product, variant, 2)).toBe(true);
    expect(trackBeginCheckout([{ ...variant, name: product.name, quantity: 2 }], 599800)).toBe(
      true
    );

    const order = {
      orderNumber: 'TG-2026-0001',
      pricing: { grandTotalPaise: 599800, taxPaise: 91500, shippingPaise: 0 },
      items: [{ sku: 'SKU-1', productName: 'Leather Tote', unitPricePaise: 299900, quantity: 2 }],
      customerSnapshot: { email: 'secret@example.com', phone: '9876543210' },
    };

    expect(trackPurchase(order)).toBe(true);
    // Duplicate purchase call with same transaction_id must be ignored
    expect(trackPurchase(order)).toBe(false);

    const purchaseCalls = gtagSpy.mock.calls.filter(([, name]) => name === 'purchase');
    expect(purchaseCalls).toHaveLength(1);
    expect(JSON.stringify(purchaseCalls[0][2])).not.toContain('secret@example.com');
    expect(JSON.stringify(purchaseCalls[0][2])).not.toContain('9876543210');
  });
});
