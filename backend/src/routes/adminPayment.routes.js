import { Router } from 'express';
import {
  listAdminPayments,
  reconcilePendingPayments,
} from '../controllers/payment.controller.js';

const router = Router();

router.get('/', listAdminPayments);
router.post('/reconcile', reconcilePendingPayments);

export default router;
