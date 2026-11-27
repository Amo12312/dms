'use strict';

const express = require('express');
const router = express.Router();
const rateLimit = require('express-rate-limit');

const {
  login,
  getMe,
  logout,
  forgotPassword,
  resetPassword,
  changePassword,
  updateProfile,
} = require('../controllers/authController');
const { authenticate } = require('../middleware/auth');

// Stricter rate limiter for sensitive auth operations (skipped in dev)
const isDev = process.env.NODE_ENV !== 'production';
const sensitiveAuthLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,  // 15 minutes
  max: isDev ? 5000 : 5,
  skip: () => isDev,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many attempts. Please wait 15 minutes before trying again.',
  },
});

// ──────────────────────────────────────
// Public Routes
// ──────────────────────────────────────

// POST /api/auth/login
router.post('/login', login);

// POST /api/auth/forgot-password  (rate-limited to 5/15min)
router.post('/forgot-password', sensitiveAuthLimiter, forgotPassword);

// POST /api/auth/reset-password   (rate-limited to 5/15min)
router.post('/reset-password', sensitiveAuthLimiter, resetPassword);

// ──────────────────────────────────────
// Protected Routes (require valid JWT)
// ──────────────────────────────────────

// GET /api/auth/me
router.get('/me', authenticate, getMe);

// POST /api/auth/logout
router.post('/logout', authenticate, logout);

// POST /api/auth/change-password
router.post('/change-password', authenticate, changePassword);

// PATCH /api/auth/profile
router.patch('/profile', authenticate, updateProfile);

module.exports = router;
