import { bannerUpdateSchema } from '../src/validators/storefront.validator.js';
import { describe, expect, it } from 'vitest';
import { prepareStorefrontUpdate } from '../src/utils/storefrontContent.js';

describe('Storefront editing', () => {
  it('publishes a section, keeps unrelated overrides and restores an empty section', () => {
    const existing = {
      storefrontContent: { Login: { welcomeBack: 'Hello' }, Home: { showNewsletter: false } },
    };
    const patch = {
      storefrontContent: { Login: {}, AuthLayout: { imageWorkshop: '/images/bag.jpg' } },
    };
    prepareStorefrontUpdate(patch, existing);
    expect(patch.storefrontContent).toEqual({
      Home: { showNewsletter: false },
      AuthLayout: { imageWorkshop: '/images/bag.jpg' },
    });
    expect(existing.storefrontContent.Login.welcomeBack).toBe('Hello');
  });
  it.each([
    { routeShop: '//example.com' },
    { routeShop: 'https://example.com' },
    { imageMain: 'javascript:alert(1)' },
    { imageMain: 'bad path' },
    { colorText: 'invalid' },
    { welcomeBack: { text: 'test' } },
  ])('rejects invalid edits %j', (fields) => {
    expect(() => prepareStorefrontUpdate({ storefrontContent: { Home: fields } })).toThrow();
  });
  it('allows storefront banner destinations and rejects invalid links', () => {
    expect(bannerUpdateSchema.safeParse({ ctaLink: '/shop?featured=true' }).success).toBe(true);
    expect(bannerUpdateSchema.safeParse({ ctaLink: '//invalid.example' }).success).toBe(false);
  });
  it('validates FAQs and posts', () => {
    expect(() => prepareStorefrontUpdate({ faqs: [{ question: 'Test' }] })).toThrow();
    expect(() =>
      prepareStorefrontUpdate({
        instagramShowcase: [
          {
            imageUrl: 'https://example.com/bag.jpg',
            caption: 'Bag',
            postUrl: 'https://instagram.com/',
          },
        ],
      })
    ).not.toThrow();
  });
});
