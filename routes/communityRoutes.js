import express from 'express';
import {
  getCommunities,
  getCommunity,
  createCommunity,
  updateCommunity,
  joinCommunity,
  leaveCommunity,
  createPost,
  getCommunityPosts,
  updatePost,
  deletePost,
  togglePostLike,
  addPostComment,
  deleteComment,
  getMyCommunities,
  getCommunitiesByCategory,
  manageModerator,
  getGroupChat,
  sendMessage,
  getChatMessages,
  editMessage,
  deleteMessage,
  addReaction,
  markMessagesAsRead,
} from '../controller/communityController.js';
import { protect, optionalAuth } from '../middleware/authMiddleware.js';
import { uploadCommunityImage } from '../config/cloudinary.js';
import { validate } from '../middleware/validate.js';
import { writeLimiter, uploadLimiter, chatLimiter } from '../middleware/rateLimiters.js';
import { communitySchema, communityUpdateSchema, contentBody, moderatorSchema, reactionSchema, markReadSchema, idParam } from '../validators/common.validator.js';

const router = express.Router();

// Protected routes - Must be before dynamic routes to avoid conflicts
router.get('/my/communities', protect, getMyCommunities);
router.get('/by-category/all', optionalAuth, getCommunitiesByCategory);

// Public routes with optional authentication
router.get('/', optionalAuth, getCommunities);
router.get('/:slug', optionalAuth, getCommunity);

// Protected routes - Community Management
router.post('/', protect, uploadLimiter, uploadCommunityImage.fields([
  { name: 'coverImage', maxCount: 1 },
  { name: 'avatar', maxCount: 1 }
]), validate(communitySchema), createCommunity);
router.put('/:id', protect, uploadLimiter, validate(idParam(), 'params'), uploadCommunityImage.fields([
  { name: 'coverImage', maxCount: 1 },
  { name: 'avatar', maxCount: 1 }
]), validate(communityUpdateSchema), updateCommunity);
router.post('/:id/join', protect, writeLimiter, validate(idParam(), 'params'), joinCommunity);
router.post('/:id/leave', protect, writeLimiter, validate(idParam(), 'params'), leaveCommunity);
router.post('/:id/moderators', protect, writeLimiter, validate(idParam(), 'params'), validate(moderatorSchema), manageModerator);

// Protected routes - Posts Management
router.get('/:id/posts', getCommunityPosts);
router.post('/:id/posts', protect, uploadLimiter, validate(idParam(), 'params'), uploadCommunityImage.single('image'), validate(contentBody(10000)), createPost);
router.put('/:communityId/posts/:postId', protect, uploadCommunityImage.single('image'), updatePost);
router.delete('/:communityId/posts/:postId', protect, deletePost);
router.post('/:communityId/posts/:postId/like', protect, togglePostLike);

// Protected routes - Comments Management
router.post('/:communityId/posts/:postId/comments', protect, writeLimiter, validate(contentBody(2000)), addPostComment);
router.delete('/:communityId/posts/:postId/comments/:commentId', protect, deleteComment);

// Protected routes - Group Chat
router.get('/:id/chat', protect, getGroupChat);
router.get('/:id/chat/messages', protect, getChatMessages);
router.post('/:id/chat/messages', protect, chatLimiter, validate(idParam(), 'params'), uploadCommunityImage.single('attachment'), sendMessage);
router.put('/:id/chat/messages/:messageId', protect, chatLimiter, validate(contentBody(5000)), editMessage);
router.delete('/:id/chat/messages/:messageId', protect, deleteMessage);
router.post('/:id/chat/messages/:messageId/reactions', protect, chatLimiter, validate(reactionSchema), addReaction);
router.post('/:id/chat/read', protect, chatLimiter, validate(markReadSchema), markMessagesAsRead);

export default router;
