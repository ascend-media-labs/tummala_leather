import { Router } from 'express';
import healthRoutes from './health.routes.js';
import authRoutes from './auth.routes.js';
import adminRoutes from './admin.routes.js';
import storefrontRoutes from './storefront.routes.js';
import catalogRoutes from './catalog.routes.js';
import { cartRouter, wishlistRouter } from './cartWishlist.routes.js';
import addressRoutes from './address.routes.js';
import orderRoutes from './order.routes.js';
import webhookRoutes from './webhook.routes.js';
import { notificationRouter, returnRouter } from './account.routes.js';
import reviewRoutes from './review.routes.js';
import privacyRoutes from './privacy.routes.js';

const router = Router();

router.use('/', healthRoutes);
router.use('/auth', authRoutes);
router.use('/admin', adminRoutes);
router.use('/storefront', storefrontRoutes);
router.use('/catalog', catalogRoutes);
router.use('/cart', cartRouter);
router.use('/wishlist', wishlistRouter);
router.use('/addresses', addressRoutes);
router.use('/orders', orderRoutes);
router.use('/notifications', notificationRouter);
router.use('/returns', returnRouter);
router.use('/reviews', reviewRoutes);
router.use('/privacy', privacyRoutes);
router.use('/webhooks', webhookRoutes);

export default router;
