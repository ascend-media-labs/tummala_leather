import { z } from 'zod';
import PrivacyRequest from '../models/PrivacyRequest.js';
import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import ApiResponse from '../utils/ApiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';

const createPrivacyRequestSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email(),
  requestType: z.enum(['access', 'correction', 'deletion', 'consent_withdrawal', 'grievance']),
  details: z.string().trim().min(10).max(2000),
});

const updateConsentSchema = z.object({
  marketingConsent: z
    .object({
      email: z.boolean().optional(),
      whatsapp: z.boolean().optional(),
    })
    .optional(),
  cookieConsent: z
    .object({
      analytics: z.boolean().optional(),
      marketing: z.boolean().optional(),
    })
    .optional(),
});

export const submitPrivacyRequest = asyncHandler(async (req, res) => {
  const parsed = createPrivacyRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    throw new ApiError(400, 'Invalid privacy request payload', parsed.error.flatten().fieldErrors);
  }

  const record = await PrivacyRequest.create({
    ...parsed.data,
    user: req.user?._id,
  });

  return res
    .status(201)
    .json(new ApiResponse(201, { request: record }, 'Privacy request submitted'));
});

export const listMyPrivacyRequests = asyncHandler(async (req, res) => {
  const requests = await PrivacyRequest.find({
    $or: [{ user: req.user._id }, { email: req.user.email }],
  })
    .sort({ createdAt: -1 })
    .lean();

  return res
    .status(200)
    .json(new ApiResponse(200, { requests }, 'Privacy requests fetched'));
});

export const updateMyConsentPreferences = asyncHandler(async (req, res) => {
  const parsed = updateConsentSchema.safeParse(req.body);
  if (!parsed.success) {
    throw new ApiError(400, 'Invalid consent preferences', parsed.error.flatten().fieldErrors);
  }

  const update = {};
  const now = new Date();

  if (parsed.data.marketingConsent) {
    update.marketingConsent = {
      email: Boolean(parsed.data.marketingConsent.email),
      whatsapp: Boolean(parsed.data.marketingConsent.whatsapp),
      updatedAt: now,
    };
  }

  if (parsed.data.cookieConsent) {
    update.cookieConsent = {
      analytics: Boolean(parsed.data.cookieConsent.analytics),
      marketing: Boolean(parsed.data.cookieConsent.marketing),
      updatedAt: now,
    };
  }

  const user = await User.findByIdAndUpdate(
    req.user._id,
    { $set: update },
    { new: true, runValidators: true }
  ).select('marketingConsent cookieConsent');

  return res
    .status(200)
    .json(new ApiResponse(200, { consent: user }, 'Consent preferences updated'));
});
