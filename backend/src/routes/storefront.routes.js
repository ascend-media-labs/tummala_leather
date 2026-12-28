import { Router } from 'express';
import {
  getHomepageData,
  getPublicCmsContent,
  subscribeNewsletter,
} from '../controllers/storefront.controller.js';
import { validate } from '../middleware/validate.js';
import { newsletterSchema } from '../validators/storefront.validator.js';

const router = Router();

router.get('/home', getHomepageData);
router.get('/cms', getPublicCmsContent);
router.post('/newsletter', validate(newsletterSchema), subscribeNewsletter);

export default router;
