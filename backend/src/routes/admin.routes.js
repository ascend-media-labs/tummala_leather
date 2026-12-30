import { Router, raw } from 'express';
import { uploadShowroomImage } from '../controllers/showroomImage.controller.js';
import { authenticate, authorizeRoles } from '../middleware/auth.js';
import { ADMIN_ROLES } from '../constants/enums.js';
import ApiResponse from '../utils/ApiResponse.js';
import bannerRoutes from './banner.routes.js';
import couponRoutes from './coupon.routes.js';
import adminOrderRoutes from './adminOrder.routes.js';
import adminPaymentRoutes from './adminPayment.routes.js';
import adminShipmentRoutes from './adminShipment.routes.js';
import adminConsoleRoutes from './adminConsole.routes.js';

const router = Router();

router.use(authenticate, authorizeRoles(...ADMIN_ROLES));

router.post('/showroom-images',
  raw({ type: ['image/jpeg', 'image/png', 'image/webp'], limit: '5mb' }),
  uploadShowroomImage
);

router.get('/ping', (req, res) => {
  res.status(200).json(
    new ApiResponse(
      200,
      {
        userId: req.user._id.toString(),
        role: req.user.role,
      },
      'Admin access verified'
    )
  );
});

router.use('/banners', bannerRoutes);
router.use('/coupons', couponRoutes);
router.use('/orders', adminOrderRoutes);
router.use('/payments', adminPaymentRoutes);
router.use('/shipments', adminShipmentRoutes);
router.use('/', adminConsoleRoutes);

export default router;
