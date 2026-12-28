import { Router } from 'express';
import {
  cancelMyOrder,
  checkout,
  getCheckoutQuote,
  getMyOrder,
  getOrderInvoice,
  listMyOrders,
  trackOrderPublic,
  verifyOrderPayment,
} from '../controllers/order.controller.js';
import { initiateOrderPayment } from '../controllers/payment.controller.js';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  checkoutSchema,
  quoteSchema,
  verifyPaymentSchema,
} from '../validators/order.validator.js';

const router = Router();

router.get('/track', trackOrderPublic);

router.use(authenticate);
router.post('/quote', validate(quoteSchema), getCheckoutQuote);
router.post('/checkout', validate(checkoutSchema), checkout);
router.post('/:id/initiate-payment', initiateOrderPayment);
router.post('/:id/verify-payment', validate(verifyPaymentSchema), verifyOrderPayment);
router.get('/', listMyOrders);
router.get('/:id', getMyOrder);
router.get('/:id/invoice', getOrderInvoice);
router.post('/:id/cancel', cancelMyOrder);

export default router;
