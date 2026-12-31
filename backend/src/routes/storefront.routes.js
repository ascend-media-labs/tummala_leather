import rateLimit from 'express-rate-limit';
import { getShowroomImage } from '../controllers/showroomImage.controller.js';
import { Router } from 'express';
import {
  getHomepageData,
  getPublicCmsContent,
  subscribeNewsletter,
  sendContactMessage,
} from '../controllers/storefront.controller.js';
import { listPublicCoupons } from '../controllers/coupon.controller.js';
import { validate } from '../middleware/validate.js';
import { contactSchema, newsletterSchema } from '../validators/storefront.validator.js';

const router = Router();

router.get('/showroom-images/:id', getShowroomImage);
router.get('/home', getHomepageData);
router.get('/cms', getPublicCmsContent);
router.get('/coupons', listPublicCoupons);
router.post('/newsletter', validate(newsletterSchema), subscribeNewsletter);

router.post(
  '/contact',
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 5,
    standardHeaders: true,
    legacyHeaders: false,
    skipFailedRequests: false,
  }),
  validate(contactSchema),
  sendContactMessage
);

export default router;
