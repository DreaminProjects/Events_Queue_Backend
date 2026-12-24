import express from 'express';
import {
  getVenues,
  getFeaturedVenues,
  getVenueTypes,
  getVenue,
  createVenue,
  updateVenue,
  deleteVenue,
  getAllVenuesAdmin,
  approveVenue,
  toggleVenueStatus,
  toggleVenueFeatured,
  checkAvailability,
  bookVenue,
  getMyVenueBookings,
  getVenueBooking,
  getAllVenueBookingsAdmin,
} from '../controller/venueController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';
import { uploadVenueImage } from '../config/cloudinary.js';
import { validate } from '../middleware/validate.js';
import { uploadLimiter, writeLimiter } from '../middleware/rateLimiters.js';
import { idParam } from '../validators/common.validator.js';

const router = express.Router();

// Public routes
router.get('/', getVenues);
router.get('/featured', getFeaturedVenues);
router.get('/types', getVenueTypes);

// User routes - MUST come before /:id routes
router.get('/bookings/my', protect, getMyVenueBookings);
router.get('/bookings/:id', protect, getVenueBooking);
router.post('/:id/book', protect, writeLimiter, validate(idParam(), 'params'), bookVenue);

// Admin specific routes before '/:id' or they are captured as a venue id
router.get('/admin/all', protect, authorize('admin'), getAllVenuesAdmin);
router.get('/admin/bookings', protect, authorize('admin'), getAllVenueBookingsAdmin);

router.get('/:id', validate(idParam(), 'params'), getVenue);
router.get('/:id/availability', validate(idParam(), 'params'), checkAvailability);

router.post('/', protect, authorize('admin'), uploadLimiter, uploadVenueImage.single('image'), createVenue);
router.put('/:id', protect, authorize('admin'), uploadLimiter, validate(idParam(), 'params'), uploadVenueImage.single('image'), updateVenue);
router.delete('/:id', protect, authorize('admin'), validate(idParam(), 'params'), deleteVenue);
router.put('/:id/approve', protect, authorize('admin'), validate(idParam(), 'params'), approveVenue);
router.put('/:id/toggle-status', protect, authorize('admin'), validate(idParam(), 'params'), toggleVenueStatus);
router.put('/:id/toggle-featured', protect, authorize('admin'), validate(idParam(), 'params'), toggleVenueFeatured);


export default router;
