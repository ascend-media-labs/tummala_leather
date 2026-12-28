import ApiError from '../utils/ApiError.js';
import ApiResponse from '../utils/ApiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';
import { AuditLog, Banner } from '../models/index.js';

export const listBanners = asyncHandler(async (req, res) => {
  const { placement } = req.query;
  const filter = placement ? { placement } : {};
  const banners = await Banner.find(filter).sort({ placement: 1, sortOrder: 1, createdAt: -1 }).lean();

  return res.status(200).json(new ApiResponse(200, { banners }, 'Banners fetched'));
});

export const createBanner = asyncHandler(async (req, res) => {
  const banner = await Banner.create(req.body);

  await AuditLog.create({
    actor: req.user._id,
    actorRole: req.user.role,
    action: 'BANNER_CREATED',
    entityType: 'Banner',
    entityId: banner._id.toString(),
    after: banner.toObject(),
    ipAddress: req.ip,
    requestId: req.id,
  });

  return res.status(201).json(new ApiResponse(201, { banner }, 'Banner created'));
});

export const updateBanner = asyncHandler(async (req, res) => {
  const banner = await Banner.findById(req.params.id);
  if (!banner) {
    throw new ApiError(404, 'Banner not found');
  }

  const before = banner.toObject();
  Object.assign(banner, req.body);
  await banner.save();

  await AuditLog.create({
    actor: req.user._id,
    actorRole: req.user.role,
    action: 'BANNER_UPDATED',
    entityType: 'Banner',
    entityId: banner._id.toString(),
    before,
    after: banner.toObject(),
    ipAddress: req.ip,
    requestId: req.id,
  });

  return res.status(200).json(new ApiResponse(200, { banner }, 'Banner updated'));
});

export const toggleBannerStatus = asyncHandler(async (req, res) => {
  const banner = await Banner.findById(req.params.id);
  if (!banner) {
    throw new ApiError(404, 'Banner not found');
  }

  banner.isActive = !banner.isActive;
  await banner.save();

  return res.status(200).json(new ApiResponse(200, { banner }, 'Banner status updated'));
});

export const deleteBanner = asyncHandler(async (req, res) => {
  const banner = await Banner.findByIdAndDelete(req.params.id);
  if (!banner) {
    throw new ApiError(404, 'Banner not found');
  }

  await AuditLog.create({
    actor: req.user._id,
    actorRole: req.user.role,
    action: 'BANNER_DELETED',
    entityType: 'Banner',
    entityId: req.params.id,
    before: banner.toObject(),
    ipAddress: req.ip,
    requestId: req.id,
  });

  return res.status(200).json(new ApiResponse(200, null, 'Banner deleted'));
});
