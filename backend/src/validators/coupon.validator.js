import { z } from 'zod';

const discountTypes = ['percentage', 'flat', 'free_shipping', 'bxgy'];

export const couponCreateSchema = z
  .object({
    code: z
      .string()
      .trim()
      .min(3, 'Coupon code must be at least 3 characters')
      .max(30)
      .transform((val) => val.toUpperCase()),
    description: z.string().trim().max(250).optional(),
    discountType: z.enum(discountTypes),
    discountValue: z.coerce.number().int().nonnegative('Discount value must be non-negative').default(0),
    buyQuantity: z.coerce.number().int().positive().optional().default(2),
    getQuantity: z.coerce.number().int().positive().optional().default(1),
    maxDiscountPaise: z.coerce.number().int().nonnegative().nullable().optional(),
    minOrderPaise: z.coerce.number().int().nonnegative().default(0),
    usageLimit: z.coerce.number().int().positive().nullable().optional(),
    perUserLimit: z.coerce.number().int().positive().default(1),
    firstOrderOnly: z.boolean().optional().default(false),
    isAutomatic: z.boolean().optional().default(false),
    isArchived: z.boolean().optional().default(false),
    validFrom: z.coerce.date(),
    validUntil: z.coerce.date(),
    applicableCategories: z.array(z.string()).optional().default([]),
    applicableProducts: z.array(z.string()).optional().default([]),
    applicableUsers: z.array(z.string()).optional().default([]),
    applicableEmails: z.array(z.string()).optional().default([]),
    isActive: z.boolean().default(true),
  })
  .refine(
    (d) => !(d.discountType === 'percentage' && (d.discountValue <= 0 || d.discountValue > 100)),
    {
      message: 'Percentage discount must be between 1 and 100',
      path: ['discountValue'],
    }
  )
  .refine((d) => !(d.discountType === 'flat' && d.discountValue <= 0), {
    message: 'Flat discount value must be positive',
    path: ['discountValue'],
  })
  .refine((d) => d.validUntil > d.validFrom, {
    message: 'Expiry date must be after start date',
    path: ['validUntil'],
  });

export const couponUpdateSchema = z.object({
  description: z.string().trim().max(250).optional(),
  discountType: z.enum(discountTypes).optional(),
  discountValue: z.coerce.number().int().nonnegative().optional(),
  buyQuantity: z.coerce.number().int().positive().optional(),
  getQuantity: z.coerce.number().int().positive().optional(),
  maxDiscountPaise: z.coerce.number().int().nonnegative().nullable().optional(),
  minOrderPaise: z.coerce.number().int().nonnegative().optional(),
  usageLimit: z.coerce.number().int().positive().nullable().optional(),
  perUserLimit: z.coerce.number().int().positive().optional(),
  firstOrderOnly: z.boolean().optional(),
  isAutomatic: z.boolean().optional(),
  isArchived: z.boolean().optional(),
  validFrom: z.coerce.date().optional(),
  validUntil: z.coerce.date().optional(),
  applicableCategories: z.array(z.string()).optional(),
  applicableProducts: z.array(z.string()).optional(),
  applicableUsers: z.array(z.string()).optional(),
  applicableEmails: z.array(z.string()).optional(),
  isActive: z.boolean().optional(),
});
