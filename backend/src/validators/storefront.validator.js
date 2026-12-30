import { z } from 'zod';

const bannerImageUrl = z
  .string()
  .trim()
  .refine((value) => {
    if (/[\s\\"'<>]/.test(value)) return false;
    if (/^\/(?!\/).+/.test(value)) return true;
    return /^https:\/\/[^/]+/i.test(value) && z.string().url().safeParse(value).success;
  }, 'Use a valid HTTPS image URL or a local image path');

export const bannerCreateSchema = z.object({
  title: z.string().trim().min(2, 'Title is required').max(140),
  subtitle: z.string().trim().max(300).optional(),
  image: z.object({
    url: bannerImageUrl,
    publicId: z.string().trim().optional(),
    mobileUrl: bannerImageUrl.optional().or(z.literal('')),
  }),
  ctaLabel: z.string().trim().max(50).optional(),
  ctaLink: z
    .string()
    .trim()
    .refine(
      (value) =>
        !value ||
        (!/[\s\\]/.test(value) && (/^\/(?!\/)/.test(value) || /^https:\/\/[^/]+/i.test(value))),
      'Use a store path or HTTPS link'
    )
    .optional(),
  placement: z.enum(['hero', 'collection', 'promo_strip']).default('hero'),
  sortOrder: z.coerce.number().int().default(0),
  startsAt: z.coerce.date().optional(),
  endsAt: z.coerce.date().optional(),
  isActive: z.boolean().default(true),
});

export const bannerUpdateSchema = bannerCreateSchema.partial();

export const newsletterSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address').toLowerCase(),
  source: z.string().trim().max(40).optional(),
});

export const contactEmail = z.string().trim().email().max(254);
export const contactSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Enter your name.')
    .max(100)
    .regex(/^[^\r\n]+$/),
  email: contactEmail,
  phone: z
    .string()
    .trim()
    .max(20)
    .regex(/^\+?[0-9 ()-]+$/)
    .refine(
      (value) => /^[0-9]{7,15}$/.test(value.replace(/\D/g, '')),
      'Enter a valid phone number.'
    )
    .optional()
    .or(z.literal('')),
  subject: z
    .string()
    .trim()
    .min(1, 'Enter a subject.')
    .max(120)
    .regex(/^[^\r\n]+$/),
  message: z.string().trim().min(1, 'Enter your message.').max(2000),
});
