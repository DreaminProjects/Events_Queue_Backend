import express from 'express';
import {
  getProducts,
  getFeaturedProducts,
  getProductCategories,
  getProduct,
  createProduct,
  updateProduct,
  deleteProduct,
  getAllProductsAdmin,
  toggleProductStatus,
  toggleFeatured,
} from '../controller/productController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';
import { uploadProductImage } from '../config/cloudinary.js';
import { validate } from '../middleware/validate.js';
import { uploadLimiter } from '../middleware/rateLimiters.js';
import { idParam } from '../validators/common.validator.js';

const router = express.Router();

// Public routes
router.get('/', getProducts);
router.get('/featured', getFeaturedProducts);
router.get('/categories', getProductCategories);
// Admin specific route before '/:id' or it is captured as a product id
router.get('/admin/all', protect, authorize('admin'), getAllProductsAdmin);
router.get('/:id', validate(idParam(), 'params'), getProduct);
router.post('/', protect, authorize('admin'), uploadLimiter, uploadProductImage.single('image'), createProduct);
router.put('/:id', protect, authorize('admin'), uploadLimiter, validate(idParam(), 'params'), uploadProductImage.single('image'), updateProduct);
router.delete('/:id', protect, authorize('admin'), validate(idParam(), 'params'), deleteProduct);
router.put('/:id/toggle-status', protect, authorize('admin'), validate(idParam(), 'params'), toggleProductStatus);
router.put('/:id/toggle-featured', protect, authorize('admin'), validate(idParam(), 'params'), toggleFeatured);

export default router;
