import { Router } from 'express';
import {
  checkPincodeServiceability,
  getProductBySlug,
  listCategories,
  listProducts,
  listSizeCharts,
} from '../controllers/catalog.controller.js';

const router = Router();

router.get('/categories', listCategories);
router.get('/size-charts', listSizeCharts);
router.get('/products', listProducts);
router.get('/products/:slug', getProductBySlug);
router.get('/pincode/:pincode', checkPincodeServiceability);

export default router;
