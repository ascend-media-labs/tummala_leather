import { Router } from 'express';
import {
  assignAwbToShipment,
  cancelAdminShipment,
  createShipmentForOrder,
  generateLabelForShipment,
  listAdminShipments,
  reconcileAdminShipments,
  schedulePickupForShipment,
} from '../controllers/shipment.controller.js';

const router = Router();

router.get('/', listAdminShipments);
router.post('/reconcile', reconcileAdminShipments);
router.post('/orders/:orderId', createShipmentForOrder);
router.post('/:id/awb', assignAwbToShipment);
router.post('/:id/label', generateLabelForShipment);
router.post('/:id/pickup', schedulePickupForShipment);
router.post('/:id/cancel', cancelAdminShipment);

export default router;
