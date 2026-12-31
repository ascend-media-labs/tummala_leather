import { z } from 'zod';

const indianPhoneRegex = /^[6-9]\d{9}$/;
const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const emailField = z
  .string()
  .trim()
  .min(1, 'Email address is required')
  .email('Please enter a valid email address')
  .regex(emailRegex, 'Please enter a valid email address (e.g. name@domain.com)');

const requiredPhoneField = z
  .string()
  .trim()
  .min(1, 'Mobile number is required')
  .regex(indianPhoneRegex, 'Enter a valid 10-digit Indian mobile number starting with 6-9');

export const loginFormSchema = z.object({
  email: emailField,
  password: z.string().min(1, 'Password is required'),
  mfaCode: z
    .string()
    .trim()
    .regex(/^\d{6}$/, 'Enter a 6-digit authenticator code')
    .optional()
    .or(z.literal('')),
});

export const registerFormSchema = z
  .object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100),
    email: emailField,
    phone: requiredPhoneField,
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .max(72, 'Password cannot exceed 72 characters'),
    confirmPassword: z.string().min(1, 'Please confirm your password'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export const forgotPasswordFormSchema = z.object({
  email: emailField,
});

export const resetPasswordFormSchema = z
  .object({
    token: z.string().trim().min(10, 'Valid reset token is required'),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .max(72, 'Password cannot exceed 72 characters'),
    confirmPassword: z.string().min(1, 'Please confirm your password'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export const profileFormSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100),
  phone: requiredPhoneField,
});

export const changePasswordFormSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: z
      .string()
      .min(8, 'New password must be at least 8 characters')
      .max(72, 'Password cannot exceed 72 characters'),
    confirmPassword: z.string().min(1, 'Please confirm your new password'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });
