import { Router } from 'express';
import {
  listMyPrivacyRequests,
  submitPrivacyRequest,
  updateMyConsentPreferences,
} from '../controllers/privacy.controller.js';
import { authenticate, optionalAuthenticate } from '../middleware/auth.js';

const router = Router();

router.post('/requests', optionalAuthenticate, submitPrivacyRequest);
router.get('/requests/me', authenticate, listMyPrivacyRequests);
router.patch('/consent', authenticate, updateMyConsentPreferences);

export default router;
