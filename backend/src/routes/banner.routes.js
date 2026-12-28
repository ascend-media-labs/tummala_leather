import { Router } from 'express';
import {
  createBanner,
  deleteBanner,
  listBanners,
  toggleBannerStatus,
  updateBanner,
} from '../controllers/banner.controller.js';
import { validate } from '../middleware/validate.js';
import { bannerCreateSchema, bannerUpdateSchema } from '../validators/storefront.validator.js';

const router = Router();

router.get('/', listBanners);
router.post('/', validate(bannerCreateSchema), createBanner);
router.patch('/:id', validate(bannerUpdateSchema), updateBanner);
router.patch('/:id/toggle', toggleBannerStatus);
router.delete('/:id', deleteBanner);

export default router;
