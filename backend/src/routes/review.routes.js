import { Router } from 'express';
import { createProductReview, listMyReviews } from '../controllers/review.controller.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

router.use(authenticate);
router.get('/my', listMyReviews);
router.post('/', createProductReview);

export default router;
