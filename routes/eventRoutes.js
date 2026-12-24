import express from 'express';
import {
  getEvents,
  getFeaturedEvents,
  getTrendingEvents,
  getEventsByCategory,
  getCategoryCounts,
  getEvent,
  createEvent,
  updateEvent,
  deleteEvent,
  bookEvent,
  getMyEvents,
  getOrganizerStats,
  getOrganizerBookings,
  getAllEventsAdmin,
  getAllEventBookings,
  approveEvent,
  rejectEvent,
  getAdminStats,
  getAllUsers,
  updateUserRole,
} from '../controller/eventController.js';
import { createEventSchema, updateEventSchema } from '../validators/event.validator.js';
import { validate } from '../middleware/validate.js';
import { writeLimiter, uploadLimiter } from '../middleware/rateLimiters.js';
import { idParam, roleSchema } from '../validators/common.validator.js';
import { protect, authorize } from '../middleware/authMiddleware.js';
import { uploadEventImage } from '../config/cloudinary.js';

const router = express.Router();

// Use Cloudinary storage for image uploads
const upload = uploadEventImage;

// Public routes
router.get('/', getEvents);
router.get('/featured', getFeaturedEvents);
router.get('/trending', getTrendingEvents);
router.get('/categories/counts', getCategoryCounts);
router.get('/category/:category', getEventsByCategory);

// Organizer routes (must be before /:id)
router.get('/my-events', protect, authorize('organizer', 'admin'), getMyEvents);
router.get('/organizer/stats', protect, authorize('organizer', 'admin'), getOrganizerStats);
router.get('/organizer/bookings', protect, authorize('organizer', 'admin'), getOrganizerBookings);

// Admin routes (must be before /:id)
router.get('/admin/all', protect, authorize('admin'), getAllEventsAdmin);
router.get('/admin/bookings', protect, authorize('admin'), getAllEventBookings);
router.get('/admin/stats', protect, authorize('admin'), getAdminStats);
router.get('/admin/users', protect, authorize('admin'), getAllUsers);
router.put('/admin/users/:id/role', protect, authorize('admin'), validate(idParam(), 'params'), validate(roleSchema), updateUserRole);

// Single event route
router.get('/:id', getEvent);

// Multer error handling wrapper
const handleUpload = (req, res, next) => {
  upload.single('image')(req, res, (err) => {
    if (err) {
      console.error('Upload error:', err?.name || 'Error');
      return res.status(err.status || 400).json({
        success: false,
        message: err.status ? err.message : 'Image upload failed. Please use a JPEG, PNG, WebP or GIF under 5MB.',
      });
    }
    next();
  });
};

// Protected routes
router.post('/', protect, authorize('organizer', 'admin'), uploadLimiter, handleUpload, validate(createEventSchema), createEvent);
router.put('/:id', protect, uploadLimiter, validate(idParam(), 'params'), upload.single('image'), validate(updateEventSchema), updateEvent);
router.delete('/:id', protect, validate(idParam(), 'params'), deleteEvent);
router.post('/:id/book', protect, writeLimiter, validate(idParam(), 'params'), bookEvent);

// Admin event actions
router.put('/:id/approve', protect, authorize('admin'), validate(idParam(), 'params'), approveEvent);
router.put('/:id/reject', protect, authorize('admin'), validate(idParam(), 'params'), rejectEvent);

export default router;
