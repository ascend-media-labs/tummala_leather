import { Router } from 'express';
import {
  createAssistedSocialOrder,
  listAdminOrders,
  updateAdminOrderStatus,
} from '../controllers/order.controller.js';
import { validate } from '../middleware/validate.js';
import { updateOrderStatusSchema } from '../validators/order.validator.js';

const router = Router();

router.get('/', listAdminOrders);
router.post('/assisted', createAssistedSocialOrder);
router.patch('/:id/status', validate(updateOrderStatusSchema), updateAdminOrderStatus);

export default router;
