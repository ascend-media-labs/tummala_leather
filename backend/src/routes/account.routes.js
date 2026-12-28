import { Router } from 'express';
import {
  listMyNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../controllers/notification.controller.js';
import {
  createReturnRequest,
  listMyReturns,
} from '../controllers/return.controller.js';
import { authenticate } from '../middleware/auth.js';

export const notificationRouter = Router();
notificationRouter.use(authenticate);
notificationRouter.get('/', listMyNotifications);
notificationRouter.patch('/read-all', markAllNotificationsRead);
notificationRouter.patch('/:id/read', markNotificationRead);

export const returnRouter = Router();
returnRouter.use(authenticate);
returnRouter.get('/', listMyReturns);
returnRouter.post('/', createReturnRequest);
