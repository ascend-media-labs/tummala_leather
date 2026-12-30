import { Router } from 'express';
import {
  addAdminOrderNote,
  bulkUpdateAdminOrderStatus,
  createAssistedSocialOrder,
  getAdminOrderInvoice,
  getAdminOrderLabel,
  listAdminOrders,
  sendAdminOrderNotification,
  updateAdminOrderStatus,
  updateAdminOrderTracking,
} from '../controllers/order.controller.js';
import { validate } from '../middleware/validate.js';
import { updateOrderStatusSchema } from '../validators/order.validator.js';

const router = Router();

router.get('/', listAdminOrders);
router.post('/assisted', createAssistedSocialOrder);
router.post('/bulk-status', bulkUpdateAdminOrderStatus);
router.patch('/:id/status', validate(updateOrderStatusSchema), updateAdminOrderStatus);
router.patch('/:id/tracking', updateAdminOrderTracking);
router.post('/:id/notes', addAdminOrderNote);
router.post('/:id/notify', sendAdminOrderNotification);
router.get('/:id/invoice', getAdminOrderInvoice);
router.get('/:id/label', getAdminOrderLabel);

export default router;
