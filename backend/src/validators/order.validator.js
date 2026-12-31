import { z } from 'zod';
import { ORDER_STATUSES, PAYMENT_METHODS, SALES_CHANNELS } from '../constants/enums.js';

export const addressCreateSchema = z.object({
  label: z.enum(['Home', 'Work', 'Other']).default('Home'),
  fullName: z.string().trim().min(2, 'Full name is required').max(100),
  phone: z.string().trim().regex(/^[6-9]\d{9}$/, 'Valid 10-digit Indian mobile number required'),
  line1: z.string().trim().min(2, 'Address line 1 must be at least 2 characters').max(200),
  line2: z.string().trim().max(200).optional().or(z.literal('')),
  landmark: z.string().trim().max(120).optional().or(z.literal('')),
  city: z.string().trim().min(2, 'City is required'),
  state: z.string().trim().min(2, 'State is required'),
  pincode: z.string().trim().regex(/^[1-9][0-9]{5}$/, 'Valid 6-digit Indian pincode required'),
  isDefault: z.boolean().default(false),
});

export const quoteSchema = z.object({
  pincode: z
    .string()
    .trim()
    .regex(/^[1-9][0-9]{5}$/, 'Valid 6-digit Indian pincode required')
    .optional(),
  state: z.string().trim().max(120).optional(),
});

export const checkoutSchema = z.object({
  addressId: z.string().optional(),
  shippingAddress: addressCreateSchema.omit({ label: true, isDefault: true }).optional(),
  paymentMethod: z.enum(PAYMENT_METHODS).default('upi'),
  channel: z.enum(SALES_CHANNELS).default('website'),
  idempotencyKey: z.string().trim().min(8).max(128).optional(),
  notes: z.string().trim().max(500).optional(),
});

export const verifyPaymentSchema = z.object({
  razorpayOrderId: z.string().trim().min(1),
  razorpayPaymentId: z.string().trim().min(1),
  razorpaySignature: z.string().trim().min(1),
});

export const updateOrderStatusSchema = z.object({
  status: z.enum(ORDER_STATUSES),
  note: z.string().trim().max(300).optional(),
});
