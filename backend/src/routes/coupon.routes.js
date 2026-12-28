import { Router } from 'express';
import {
  createCoupon,
  deleteCoupon,
  listCoupons,
  toggleCouponStatus,
  updateCoupon,
} from '../controllers/coupon.controller.js';
import { validate } from '../middleware/validate.js';
import { couponCreateSchema, couponUpdateSchema } from '../validators/coupon.validator.js';

const router = Router();

router.get('/', listCoupons);
router.post('/', validate(couponCreateSchema), createCoupon);
router.patch('/:id', validate(couponUpdateSchema), updateCoupon);
router.patch('/:id/toggle', toggleCouponStatus);
router.delete('/:id', deleteCoupon);

export default router;
