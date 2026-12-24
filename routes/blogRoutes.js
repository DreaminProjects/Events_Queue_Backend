import express from 'express';
import {
  getBlogs,
  getBlog,
  createBlog,
  updateBlog,
  deleteBlog,
  toggleLike,
  addComment,
  getMyBlogs,
} from '../controller/blogController.js';
import { protect } from '../middleware/authMiddleware.js';
import { uploadBlogImage } from '../config/cloudinary.js';
import { validate } from '../middleware/validate.js';
import { writeLimiter, uploadLimiter } from '../middleware/rateLimiters.js';
import { blogSchema, blogUpdateSchema, contentBody, idParam } from '../validators/common.validator.js';

const router = express.Router();

// Protected specific routes first: '/my/blogs' must not be captured by '/:slug'
router.get('/my/blogs', protect, getMyBlogs);

// Public routes
router.get('/', getBlogs);
router.get('/:slug', getBlog);

router.post('/', protect, uploadLimiter, uploadBlogImage.single('coverImage'), validate(blogSchema), createBlog);
router.put('/:id', protect, uploadLimiter, validate(idParam(), 'params'), uploadBlogImage.single('coverImage'), validate(blogUpdateSchema), updateBlog);
router.delete('/:id', protect, validate(idParam(), 'params'), deleteBlog);
router.post('/:id/like', protect, writeLimiter, validate(idParam(), 'params'), toggleLike);
router.post('/:id/comments', protect, writeLimiter, validate(idParam(), 'params'), validate(contentBody(2000)), addComment);

export default router;
