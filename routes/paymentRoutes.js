import express from 'express';
import {
  initiateEventPayment,
  verifyEventPayment,
  completePendingEventPayment,
  initiateOrderPayment,
  verifyOrderPayment,
  completePendingOrderPayment,
  initiateVenuePayment,
  verifyVenuePayment,
  completePendingVenuePayment,
  verifyKhaltiPaymentCallback,
  getMyPayments,
  getAllPayments,
} from '../controller/payment.controller.js';
import { protect, authorize } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validate.js';
import { paymentLimiter } from '../middleware/rateLimiters.js';
import { eventPaymentSchema, orderPaymentSchema, paymentMethodSchema, khaltiVerifySchema, idParam } from '../validators/common.validator.js';


const router = express.Router();

// Event payment routes
router.post('/event/:eventId/initiate', protect, paymentLimiter, validate(idParam('eventId'), 'params'), validate(eventPaymentSchema), initiateEventPayment); // Initiate event payment (eSewa/Khalti)
router.post('/event/verify', paymentLimiter, verifyEventPayment); // Verify event payment (callback)
router.post('/event/complete-pending', protect, paymentLimiter, completePendingEventPayment); // Complete pending event payment

// Order payment routes (for products)
router.post('/order/initiate', protect, paymentLimiter, validate(orderPaymentSchema), initiateOrderPayment); // Initiate product order payment
router.post('/order/verify', paymentLimiter, verifyOrderPayment); // Verify product order payment
router.post('/order/complete-pending', protect, paymentLimiter, completePendingOrderPayment); // Complete pending order payment

// Venue payment routes
router.post('/venue/:bookingId/initiate', protect, paymentLimiter, validate(idParam('bookingId'), 'params'), validate(paymentMethodSchema), initiateVenuePayment); // Initiate venue booking payment
router.post('/venue/verify', paymentLimiter, verifyVenuePayment); // Verify venue booking payment
router.post('/venue/complete-pending', protect, paymentLimiter, completePendingVenuePayment); // Complete pending venue payment

// Khalti payment verification (generic for all types)
router.post('/khalti/verify', paymentLimiter, validate(khaltiVerifySchema), verifyKhaltiPaymentCallback);

// User payment history
router.get('/my', protect, getMyPayments);

// Admin: get all payments
router.get('/admin/all', protect, authorize('admin'), getAllPayments);

export default router;