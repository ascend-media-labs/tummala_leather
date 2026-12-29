import { it, expect } from 'vitest';
import { heroSchema } from '../src/validators/hero3d.js';
import { DEFAULT_HERO_3D as defaults } from '../src/constants/hero3dDefaults.js';
it('accepts defaults, a disabled scene and a signed model URL', () => {
  expect(heroSchema.parse(defaults)).toEqual(defaults);
  expect(heroSchema.parse({ ...defaults, enabled: false, items: [] }).items).toEqual([]);
  expect(
    heroSchema.safeParse({
      ...defaults,
      items: [{ ...defaults.items[0], modelUrl: 'https://example.com/item.glb?sig=x' }],
    }).success
  ).toBe(true);
});
it.each([
  { ctaLink: '//other.example' },
  { ctaLink: 'javascript:alert(1)' },
  { modelUrl: '/test.html' },
  { imageUrl: '/\\bad.example' },
])('rejects invalid references %o', (patch) => {
  expect(
    heroSchema.safeParse({ ...defaults, items: [{ ...defaults.items[0], ...patch }] }).success
  ).toBe(false);
});
