import { Router } from 'express';
import {
  addAdminCustomerNote,
  adjustInventoryStock,
  bulkAdjustInventoryStock,
  bulkImportAdminProducts,
  bulkUpdateAdminProducts,
  createAdminCategory,
  createAdminProduct,
  createAdminRefund,
  createAdminSizeChart,
  deleteAdminCategory,
  deleteAdminProduct,
  deleteAdminReview,
  deleteAdminSizeChart,
  duplicateAdminProduct,
  getAdminAnalyticsOverview,
  getAdminCustomerDetails,
  getAdminSalesReports,
  getAdminSettings,
  listAdminAuditLogs,
  listAdminCategories,
  listAdminCustomers,
  listAdminInventory,
  listAdminNewsletterSubscribers,
  listAdminNotifications,
  listAdminPrivacyRequests,
  listAdminProducts,
  listAdminRefunds,
  listAdminReturns,
  listAdminReviews,
  listAdminSizeCharts,
  listInventoryMovements,
  markAdminNotificationRead,
  markAdminNotificationsRead,
  moderateAdminReview,
  reconcileAdminRefunds,
  reorderAdminCategories,
  updateAdminCategory,
  updateAdminCustomerStatus,
  updateAdminProduct,
  updateAdminPrivacyRequest,
  updateAdminReturnStatus,
  updateAdminSettings,
  updateAdminSizeChart,
} from '../controllers/adminConsole.controller.js';

const router = Router();

router.get('/analytics/overview', getAdminAnalyticsOverview);
router.get('/reports', getAdminSalesReports);

router.get('/products', listAdminProducts);
router.post('/products', createAdminProduct);
router.post('/products/bulk-update', bulkUpdateAdminProducts);
router.post('/products/bulk-import', bulkImportAdminProducts);
router.post('/products/:id/duplicate', duplicateAdminProduct);
router.patch('/products/:id', updateAdminProduct);
router.delete('/products/:id', deleteAdminProduct);

router.get('/categories', listAdminCategories);
router.post('/categories', createAdminCategory);
router.post('/categories/reorder', reorderAdminCategories);
router.patch('/categories/:id', updateAdminCategory);
router.delete('/categories/:id', deleteAdminCategory);

router.get('/size-charts', listAdminSizeCharts);
router.post('/size-charts', createAdminSizeChart);
router.patch('/size-charts/:id', updateAdminSizeChart);
router.delete('/size-charts/:id', deleteAdminSizeChart);

router.get('/inventory', listAdminInventory);
router.get('/inventory/movements', listInventoryMovements);
router.post('/inventory/adjust', adjustInventoryStock);
router.post('/inventory/bulk-adjust', bulkAdjustInventoryStock);

router.get('/customers', listAdminCustomers);
router.get('/customers/:id', getAdminCustomerDetails);
router.patch('/customers/:id/status', updateAdminCustomerStatus);
router.post('/customers/:id/notes', addAdminCustomerNote);

router.get('/returns', listAdminReturns);
router.patch('/returns/:id/status', updateAdminReturnStatus);

router.get('/refunds', listAdminRefunds);
router.post('/refunds', createAdminRefund);
router.post('/refunds/reconcile', reconcileAdminRefunds);

router.get('/reviews', listAdminReviews);
router.patch('/reviews/:id', moderateAdminReview);
router.delete('/reviews/:id', deleteAdminReview);

router.get('/settings', getAdminSettings);
router.patch('/settings', updateAdminSettings);
router.get('/newsletter', listAdminNewsletterSubscribers);
router.get('/privacy-requests', listAdminPrivacyRequests);
router.patch('/privacy-requests/:id', updateAdminPrivacyRequest);

router.get('/audit-logs', listAdminAuditLogs);

router.get('/notifications', listAdminNotifications);
router.patch('/notifications/read-all', markAdminNotificationsRead);
router.patch('/notifications/:id/read', markAdminNotificationRead);

export default router;
