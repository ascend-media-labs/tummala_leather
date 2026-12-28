import { Router } from 'express';
import {
  handleRazorpayWebhook,
  handleShiprocketWebhook,
} from '../controllers/webhook.controller.js';

const router = Router();

router.post('/razorpay', handleRazorpayWebhook);
router.post('/shiprocket', handleShiprocketWebhook);

export default router;
