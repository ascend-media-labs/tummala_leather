import { z } from 'zod';

export const couponCreateSchema = z
  .object({
    code: z
      .string()
      .trim()
      .min(3, 'Coupon code must be at least 3 characters')
      .max(30)
      .transform((val) => val.toUpperCase()),
    description: z.string().trim().max(250).optional(),
    discountType: z.enum(['percentage', 'flat']),
    discountValue: z.coerce.number().int().positive('Discount value must be positive'),
    maxDiscountPaise: z.coerce.number().int().nonnegative().nullable().optional(),
    minOrderPaise: z.coerce.number().int().nonnegative().default(0),
    usageLimit: z.coerce.number().int().positive().nullable().optional(),
    perUserLimit: z.coerce.number().int().positive().default(1),
    validFrom: z.coerce.date(),
    validUntil: z.coerce.date(),
    applicableCategories: z.array(z.string()).optional().default([]),
    applicableProducts: z.array(z.string()).optional().default([]),
    isActive: z.boolean().default(true),
  })
  .refine((d) => !(d.discountType === 'percentage' && d.discountValue > 100), {
    message: 'Percentage discount cannot exceed 100%',
    path: ['discountValue'],
  })
  .refine((d) => d.validUntil > d.validFrom, {
    message: 'Expiry date must be after start date',
    path: ['validUntil'],
  });

export const couponUpdateSchema = z.object({
  description: z.string().trim().max(250).optional(),
  discountType: z.enum(['percentage', 'flat']).optional(),
  discountValue: z.coerce.number().int().positive().optional(),
  maxDiscountPaise: z.coerce.number().int().nonnegative().nullable().optional(),
  minOrderPaise: z.coerce.number().int().nonnegative().optional(),
  usageLimit: z.coerce.number().int().positive().nullable().optional(),
  perUserLimit: z.coerce.number().int().positive().optional(),
  validFrom: z.coerce.date().optional(),
  validUntil: z.coerce.date().optional(),
  applicableCategories: z.array(z.string()).optional(),
  applicableProducts: z.array(z.string()).optional(),
  isActive: z.boolean().optional(),
});
