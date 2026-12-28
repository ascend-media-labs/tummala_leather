import ApiError from '../utils/ApiError.js';
import ApiResponse from '../utils/ApiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';
import { Notification } from '../models/index.js';

export const listMyNotifications = asyncHandler(async (req, res) => {
  const notifications = await Notification.find({
    user: req.user._id,
    audience: 'customer',
  })
    .sort({ createdAt: -1 })
    .limit(50)
    .lean();

  const unreadCount = notifications.filter((n) => !n.isRead).length;
  return res
    .status(200)
    .json(new ApiResponse(200, { notifications, unreadCount }, 'Notifications fetched'));
});

export const markNotificationRead = asyncHandler(async (req, res) => {
  const notification = await Notification.findOneAndUpdate(
    { _id: req.params.id, user: req.user._id, audience: 'customer' },
    { $set: { isRead: true, readAt: new Date() } },
    { new: true }
  );

  if (!notification) {
    throw new ApiError(404, 'Notification not found');
  }

  return res.status(200).json(new ApiResponse(200, { notification }, 'Marked as read'));
});

export const markAllNotificationsRead = asyncHandler(async (req, res) => {
  await Notification.updateMany(
    { user: req.user._id, audience: 'customer', isRead: false },
    { $set: { isRead: true, readAt: new Date() } }
  );

  return res.status(200).json(new ApiResponse(200, null, 'All notifications marked as read'));
});
