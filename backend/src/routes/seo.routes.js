import { Router } from 'express';
import { getRobotsTxt, getSitemapXml } from '../controllers/seo.controller.js';

const router = Router();

router.get('/sitemap.xml', getSitemapXml);
router.get('/robots.txt', getRobotsTxt);

export default router;
