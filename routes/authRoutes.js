import express from 'express';
import passport from 'passport';
import { signup, login, getMe, getMyTickets, forgotPassword, verifyCode, resetPassword, resendCode, updateProfile } from '../controller/authController.js';
import { signupSchema, loginSchema, forgotPasswordSchema, verifyCodeSchema, resetPasswordSchema } from '../validators/auth.validator.js';
import { validate } from '../middleware/validate.js';
import { uploadLimiter } from '../middleware/rateLimiters.js';
import { profileSchema } from '../validators/common.validator.js';
import { protect } from '../middleware/authMiddleware.js';
import { uploadAvatar } from '../config/cloudinary.js';
import generateToken from '../utils/generateToken.js';
import { isGoogleConfigured } from '../config/passport.js';

const router = express.Router();

router.post('/signup', validate(signupSchema), signup);
router.post('/login', validate(loginSchema), login);
router.get('/me', protect, getMe);
router.get('/my-tickets', protect, getMyTickets);
router.put('/profile', protect, uploadLimiter, uploadAvatar.single('avatar'), validate(profileSchema), updateProfile);

// Password reset routes
router.post('/forgot-password', validate(forgotPasswordSchema), forgotPassword);
router.post('/verify-code', validate(verifyCodeSchema), verifyCode);
router.post('/reset-password', validate(resetPasswordSchema), resetPassword);
router.post('/resend-code', validate(forgotPasswordSchema), resendCode);

// Google OAuth routes (503 when not configured, instead of crashing)
const requireGoogle = (req, res, next) => isGoogleConfigured() ? next()
  : res.status(503).json({ success: false, message: 'Google sign-in is not configured on this server.' });
router.get('/google', requireGoogle, passport.authenticate('google', {
  scope: ['profile', 'email']
}));

router.get('/google/callback', requireGoogle,
  passport.authenticate('google', {
    session: false,
    failureRedirect: `${process.env.FRONTEND_URL || 'http://localhost:5173'}/login?error=google_auth_failed`
  }),
  (req, res) => {
    // Generate JWT token
    const token = generateToken(req.user._id);

    // Redirect to frontend with token
    res.redirect(`${process.env.FRONTEND_URL || 'http://localhost:5173'}/auth/callback?token=${token}`);
  }
);

export default router;
