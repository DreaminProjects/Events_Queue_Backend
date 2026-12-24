import express from 'express';
import {
  getProductReviews,
  createReview,
  updateReview,
  deleteReview,
  getMyReviews,
  markReviewHelpful,
} from '../controller/reviewController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validate.js';
import { writeLimiter } from '../middleware/rateLimiters.js';
import { reviewSchema, idParam } from '../validators/common.validator.js';

const router = express.Router();

// Public routes
router.get('/product/:productId', getProductReviews);

// Private routes
router.get('/my', protect, getMyReviews);
router.post('/product/:productId', protect, writeLimiter, validate(idParam('productId'), 'params'), validate(reviewSchema), createReview);
router.put('/:id', protect, writeLimiter, validate(idParam(), 'params'), validate(reviewSchema.partial()), updateReview);
router.delete('/:id', protect, validate(idParam(), 'params'), deleteReview);
router.put('/:id/helpful', protect, markReviewHelpful);

export default router;
