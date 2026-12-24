import express from 'express';
import {
  getMyOrders,
  getOrder,
  trackOrder,
  cancelOrder,
  getAllOrders,
  updateOrderStatus,
  getOrderStats,
} from '../controller/orderController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validate.js';
import { writeLimiter } from '../middleware/rateLimiters.js';
import { orderStatusSchema, idParam } from '../validators/common.validator.js';

const router = express.Router();

// User routes - specific routes FIRST
router.get('/my', protect, getMyOrders);
router.get('/track/:orderNumber', trackOrder);
router.put('/:id/cancel', protect, writeLimiter, validate(idParam(), 'params'), cancelOrder);

// Admin routes
router.get('/admin/all', protect, authorize('admin'), getAllOrders);
router.get('/admin/stats', protect, authorize('admin'), getOrderStats);
router.put('/:id/status', protect, authorize('admin'), validate(idParam(), 'params'), validate(orderStatusSchema), updateOrderStatus);

// Generic routes - MUST come LAST
router.get('/:id', protect, validate(idParam(), 'params'), getOrder);

export default router;
