import { Router } from 'express';
import {
  createAddress,
  deleteAddress,
  listAddresses,
  setDefaultAddress,
  updateAddress,
} from '../controllers/address.controller.js';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { addressCreateSchema } from '../validators/order.validator.js';

const router = Router();

router.use(authenticate);
router.get('/', listAddresses);
router.post('/', validate(addressCreateSchema), createAddress);
router.patch('/:id', validate(addressCreateSchema.partial()), updateAddress);
router.patch('/:id/default', setDefaultAddress);
router.delete('/:id', deleteAddress);

export default router;
