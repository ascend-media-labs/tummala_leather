import ApiError from '../utils/ApiError.js';
import ApiResponse from '../utils/ApiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';
import { Address } from '../models/index.js';

export const listAddresses = asyncHandler(async (req, res) => {
  const addresses = await Address.find({ user: req.user._id })
    .sort({ isDefault: -1, createdAt: -1 })
    .lean();

  return res.status(200).json(new ApiResponse(200, { addresses }, 'Addresses fetched'));
});

export const createAddress = asyncHandler(async (req, res) => {
  if (req.body.isDefault) {
    await Address.updateMany({ user: req.user._id }, { $set: { isDefault: false } });
  }

  const address = await Address.create({
    ...req.body,
    user: req.user._id,
    country: 'India',
  });

  return res.status(201).json(new ApiResponse(201, { address }, 'Address saved'));
});

export const updateAddress = asyncHandler(async (req, res) => {
  if (req.body.isDefault) {
    await Address.updateMany({ user: req.user._id }, { $set: { isDefault: false } });
  }

  const address = await Address.findOneAndUpdate(
    { _id: req.params.id, user: req.user._id },
    { $set: req.body },
    { new: true, runValidators: true }
  );

  if (!address) {
    throw new ApiError(404, 'Address not found');
  }

  return res.status(200).json(new ApiResponse(200, { address }, 'Address updated'));
});

export const setDefaultAddress = asyncHandler(async (req, res) => {
  await Address.updateMany({ user: req.user._id }, { $set: { isDefault: false } });

  const address = await Address.findOneAndUpdate(
    { _id: req.params.id, user: req.user._id },
    { $set: { isDefault: true } },
    { new: true }
  );

  if (!address) {
    throw new ApiError(404, 'Address not found');
  }

  return res.status(200).json(new ApiResponse(200, { address }, 'Default address updated'));
});

export const deleteAddress = asyncHandler(async (req, res) => {
  const deleted = await Address.findOneAndDelete({
    _id: req.params.id,
    user: req.user._id,
  });

  if (!deleted) {
    throw new ApiError(404, 'Address not found');
  }

  return res.status(200).json(new ApiResponse(200, null, 'Address removed'));
});
