import { z } from 'zod';
import { DEFAULT_HERO_3D } from '../constants/hero3dDefaults.js';

const link = z
  .string()
  .trim()
  .max(2048)
  .refine((value) => {
    if (!value) return true;
    if (/[\s\\]/.test(value)) return false;
    try {
      const parsed = new URL(value, 'https://store.invalid');
      return (
        (/^\/(?!\/)/.test(value) || /^https:\/\//i.test(value)) &&
        !parsed.username &&
        !parsed.password
      );
    } catch {
      return false;
    }
  }, 'Use a site path or HTTPS URL');
const item = z.object({
  categorySlug: z
    .string()
    .trim()
    .max(120)
    .regex(/^[a-z0-9_-]+$/i),
  categoryName: z.string().trim().min(1).max(80),
  headline: z.string().trim().max(120).optional(),
  tagline: z.string().trim().max(240).optional(),
  ctaLabel: z.string().trim().max(60).optional(),
  ctaLink: link.optional(),
  modelUrl: link
    .refine((value) => !value || /\.(glb|gltf)([?#]|$)/i.test(value), 'Expected GLB or GLTF')
    .optional(),
  imageUrl: link.optional(),
  openImageUrl: link.optional(),
  leatherColor: z
    .string()
    .regex(/^#[a-f0-9]{6}$/i)
    .optional(),
  shapePreset: z.enum(DEFAULT_HERO_3D.items.map((i) => i.shapePreset)).default('handbag'),
  sortOrder: z.number().int().nonnegative(),
  isActive: z.boolean().default(true),
});
export const heroSchema = z.object({
  enabled: z.boolean(),
  rotationSpeed: z.number().min(0).max(2),
  transitionDurationMs: z.number().int().min(2500).max(15000),
  swapDurationMs: z.number().int().min(300).max(2200).default(1250),
  items: z
    .array(item)
    .max(12)
    .refine(
      (items) => new Set(items.map((i) => i.categorySlug)).size === items.length,
      'Use a unique slug for each category'
    ),
});
