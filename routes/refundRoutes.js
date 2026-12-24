import express from 'express';
import {
  requestRefund,
  getMyRefunds,
  getAllRefunds,
  approveRefund,
  rejectRefund,
  processRefund,
  getRefundStats
} from '../controller/refundController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validate.js';
import { writeLimiter } from '../middleware/rateLimiters.js';
import { refundRequestSchema, idParam } from '../validators/common.validator.js';

const router = express.Router();

// User routes
router.post('/request', protect, writeLimiter, validate(refundRequestSchema), requestRefund);
router.get('/my', protect, getMyRefunds);

// Admin routes
router.get('/admin/all', protect, authorize('admin'), getAllRefunds);
router.get('/admin/stats', protect, authorize('admin'), getRefundStats);
router.put('/:id/approve', protect, authorize('admin'), validate(idParam(), 'params'), approveRefund);
router.put('/:id/reject', protect, authorize('admin'), validate(idParam(), 'params'), rejectRefund);
router.put('/:id/process', protect, authorize('admin'), validate(idParam(), 'params'), processRefund);

export default router;
