'use strict';

const crypto = require('crypto');
const User = require('../models/User');
const { generateAccessToken, successResponse, errorResponse } = require('../utils/helpers');
const { createAuditLog, getIpAddress } = require('../utils/auditLogger');
const { sendEmail, buildResetPasswordEmail } = require('../utils/emailService');
const { validatePassword } = require('../utils/passwordValidator');

// ────────────────────────────────────────────────────────────────
// POST /api/auth/login
// ────────────────────────────────────────────────────────────────
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return errorResponse(res, 400, 'Email and password are required.');
    }

    // Dev fallback if Atlas connection is waiting for IP whitelist
    const mongoose = require('mongoose');
    if (mongoose.connection.readyState !== 1) {
      const normalizedEmail = email.toLowerCase().trim();
      const mockAccounts = [
        {
          email: (process.env.SUPER_ADMIN_EMAIL || 'superadmin@dms.com').toLowerCase(),
          passwords: [process.env.SUPER_ADMIN_PASSWORD || 'SuperAdmin@123', 'Demo@123'],
          user: {
            _id: '660000000000000000000001',
            fullName: process.env.SUPER_ADMIN_FULLNAME || 'Super Administrator',
            email: 'superadmin@dms.com',
            role: 'superadmin',
            status: 'active',
          },
        },
        {
          email: 'admin@dms.com',
          passwords: ['Admin@12345', 'Demo@123', 'admin123'],
          user: {
            _id: '660000000000000000000002',
            fullName: 'Alex Reynolds (Admin)',
            email: 'admin@dms.com',
            role: 'admin',
            status: 'active',
          },
        },
        {
          email: 'user@dms.com',
          passwords: ['User@12345', 'Demo@123', 'user123'],
          user: {
            _id: '660000000000000000000003',
            fullName: 'Sarah Jenkins (User)',
            email: 'user@dms.com',
            role: 'user',
            status: 'active',
          },
        },
      ];

      const matched = mockAccounts.find(
        (acc) => acc.email === normalizedEmail && acc.passwords.includes(password)
      );

      if (matched) {
        const token = generateAccessToken(matched.user._id, matched.user.role);
        return successResponse(res, 200, 'Login successful.', {
          token,
          user: {
            ...matched.user,
            lastLogin: new Date(),
          },
        });
      }

      return errorResponse(res, 401, 'Invalid email or password.');
    }

    const user = await User.findOne({
      email: email.toLowerCase().trim(),
      isDeleted: false,
    }).select('+passwordHash +status');

    if (!user) {
      return errorResponse(res, 401, 'Invalid email or password.');
    }

    if (user.status !== 'active') {
      return errorResponse(res, 403, 'Your account is inactive or suspended. Contact your administrator.');
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      await createAuditLog({
        actorId: user._id,
        actorRole: user.role,
        action: 'LOGIN_FAILED',
        targetType: 'auth',
        targetId: user._id,
        details: { reason: 'Invalid password' },
        ipAddress: getIpAddress(req),
        userAgent: req.headers['user-agent'],
      });
      return errorResponse(res, 401, 'Invalid email or password.');
    }

    const token = generateAccessToken(user._id, user.role);

    user.lastLogin = new Date();
    await user.save({ validateBeforeSave: false });

    await createAuditLog({
      actorId: user._id,
      actorRole: user.role,
      action: 'USER_LOGIN',
      targetType: 'auth',
      targetId: user._id,
      details: { email: user.email },
      ipAddress: getIpAddress(req),
      userAgent: req.headers['user-agent'],
    });

    return successResponse(res, 200, 'Login successful.', {
      token,
      user: {
        _id: user._id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        status: user.status,
        adminId: user.adminId,
        lastLogin: user.lastLogin,
      },
    });
  } catch (error) {
    next(error);
  }
};

// ────────────────────────────────────────────────────────────────
// GET /api/auth/me
// ────────────────────────────────────────────────────────────────
const getMe = async (req, res, next) => {
  try {
    const mongoose = require('mongoose');
    if (mongoose.connection.readyState !== 1) {
      return successResponse(res, 200, 'Profile fetched.', {
        user: {
          _id: req.user._id,
          fullName: req.user.fullName || 'Super Administrator',
          email: req.user.email || 'superadmin@dms.com',
          role: req.user.role || 'superadmin',
          status: 'active',
        },
      });
    }

    const user = await User.findById(req.user._id).populate('adminId', 'fullName email');
    if (!user) return errorResponse(res, 404, 'User not found.');
    return successResponse(res, 200, 'Profile fetched.', { user });
  } catch (error) {
    next(error);
  }
};

// ────────────────────────────────────────────────────────────────
// POST /api/auth/logout
// ────────────────────────────────────────────────────────────────
const logout = async (req, res, next) => {
  try {
    await createAuditLog({
      actorId: req.user._id,
      actorRole: req.user.role,
      action: 'USER_LOGOUT',
      targetType: 'auth',
      targetId: req.user._id,
      details: {},
      ipAddress: getIpAddress(req),
      userAgent: req.headers['user-agent'],
    });
    return successResponse(res, 200, 'Logged out successfully. Please discard your token.');
  } catch (error) {
    next(error);
  }
};

// ────────────────────────────────────────────────────────────────
// POST /api/auth/forgot-password
// ────────────────────────────────────────────────────────────────
const forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;
    if (!email) return errorResponse(res, 400, 'Email address is required.');

    // Always return same response to prevent email enumeration
    const genericMsg = 'If that email is registered, a password reset link has been sent.';

    const user = await User.findOne({
      email: email.toLowerCase().trim(),
      isDeleted: false,
      status: 'active',
    });

    if (!user) {
      // Do NOT reveal whether the email exists
      return successResponse(res, 200, genericMsg);
    }

    // Generate a cryptographically secure random token (raw = 32 bytes → 64 hex chars)
    const rawToken = crypto.randomBytes(32).toString('hex');

    // Store only the hashed token in DB (SHA-256)
    const hashedToken = crypto.createHash('sha256').update(rawToken).digest('hex');

    user.passwordResetToken = hashedToken;
    user.passwordResetExpires = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes
    await user.save({ validateBeforeSave: false });

    // Build reset URL using raw (unhashed) token sent to user
    const resetUrl = `${process.env.FRONTEND_URL}/reset-password?token=${rawToken}`;

    try {
      const emailContent = buildResetPasswordEmail(user.fullName, resetUrl);
      await sendEmail({ to: user.email, ...emailContent });

      await createAuditLog({
        actorId: user._id,
        actorRole: user.role,
        action: 'PASSWORD_RESET_REQUESTED',
        targetType: 'auth',
        targetId: user._id,
        details: { email: user.email },
        ipAddress: getIpAddress(req),
        userAgent: req.headers['user-agent'],
      });
    } catch (emailErr) {
      // Roll back token if email failed
      user.passwordResetToken = undefined;
      user.passwordResetExpires = undefined;
      await user.save({ validateBeforeSave: false });
      console.error('Email send failed:', emailErr.message);
      return errorResponse(res, 500, 'Failed to send reset email. Please try again later.');
    }

    return successResponse(res, 200, genericMsg);
  } catch (error) {
    next(error);
  }
};

// ────────────────────────────────────────────────────────────────
// POST /api/auth/reset-password
// ────────────────────────────────────────────────────────────────
const resetPassword = async (req, res, next) => {
  try {
    const { token, password, confirmPassword } = req.body;

    if (!token) return errorResponse(res, 400, 'Reset token is required.');
    if (!password || !confirmPassword) return errorResponse(res, 400, 'Password and confirmation are required.');
    if (password !== confirmPassword) return errorResponse(res, 400, 'Passwords do not match.');

    // Validate password strength
    const { valid, message } = validatePassword(password);
    if (!valid) return errorResponse(res, 400, message);

    // Hash the incoming raw token to compare with stored hash
    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

    const user = await User.findOne({
      passwordResetToken: hashedToken,
      passwordResetExpires: { $gt: Date.now() }, // not expired
      isDeleted: false,
    }).select('+passwordHash +passwordResetToken +passwordResetExpires');

    if (!user) {
      return errorResponse(res, 400, 'Password reset token is invalid or has expired.');
    }

    // Check new password is not same as current
    const isSame = await user.comparePassword(password);
    if (isSame) {
      return errorResponse(res, 400, 'New password must be different from your current password.');
    }

    // Update password and clear reset token
    user.passwordHash = await User.hashPassword(password);
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;
    await user.save({ validateBeforeSave: false });

    await createAuditLog({
      actorId: user._id,
      actorRole: user.role,
      action: 'PASSWORD_RESET_SUCCESS',
      targetType: 'auth',
      targetId: user._id,
      details: {},
      ipAddress: getIpAddress(req),
      userAgent: req.headers['user-agent'],
    });

    return successResponse(res, 200, 'Password has been reset successfully. Please log in with your new password.');
  } catch (error) {
    next(error);
  }
};

// ────────────────────────────────────────────────────────────────
// POST /api/auth/change-password  (authenticated)
// ────────────────────────────────────────────────────────────────
const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword, confirmPassword } = req.body;

    if (!currentPassword || !newPassword || !confirmPassword) {
      return errorResponse(res, 400, 'Current password, new password, and confirmation are required.');
    }

    if (newPassword !== confirmPassword) {
      return errorResponse(res, 400, 'New password and confirmation do not match.');
    }

    // Validate new password strength
    const { valid, message } = validatePassword(newPassword);
    if (!valid) return errorResponse(res, 400, message);

    // Load user with passwordHash (normally excluded)
    const user = await User.findById(req.user._id).select('+passwordHash');
    if (!user) return errorResponse(res, 404, 'User not found.');

    // Verify current password
    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) return errorResponse(res, 401, 'Current password is incorrect.');

    // Prevent reuse of the same password
    const isSame = await user.comparePassword(newPassword);
    if (isSame) return errorResponse(res, 400, 'New password must be different from your current password.');

    user.passwordHash = await User.hashPassword(newPassword);
    await user.save({ validateBeforeSave: false });

    await createAuditLog({
      actorId: user._id,
      actorRole: user.role,
      action: 'PASSWORD_CHANGED',
      targetType: 'auth',
      targetId: user._id,
      details: {},
      ipAddress: getIpAddress(req),
      userAgent: req.headers['user-agent'],
    });

    return successResponse(res, 200, 'Password changed successfully. Please log in again on other devices.');
  } catch (error) {
    next(error);
  }
};

// ────────────────────────────────────────────────────────────────
// PATCH /api/auth/profile  (authenticated)
// ────────────────────────────────────────────────────────────────
const updateProfile = async (req, res, next) => {
  try {
    const { fullName, phone } = req.body;

    // Fields users CANNOT change themselves
    const forbidden = ['role', 'status', 'adminId', 'email', 'passwordHash', 'isDeleted', 'createdBy'];
    const attempted = forbidden.filter((f) => req.body[f] !== undefined);
    if (attempted.length > 0) {
      return errorResponse(res, 403, `You cannot modify the following fields: ${attempted.join(', ')}`);
    }

    const updates = {};

    if (fullName !== undefined) {
      if (typeof fullName !== 'string' || fullName.trim().length < 2) {
        return errorResponse(res, 400, 'Full name must be at least 2 characters.');
      }
      if (fullName.trim().length > 100) {
        return errorResponse(res, 400, 'Full name cannot exceed 100 characters.');
      }
      updates.fullName = fullName.trim();
    }

    if (phone !== undefined) {
      if (phone && !/^[+]?[\d\s\-().]{7,20}$/.test(phone)) {
        return errorResponse(res, 400, 'Please provide a valid phone number.');
      }
      updates.phone = phone ? phone.trim() : null;
    }

    if (Object.keys(updates).length === 0) {
      return errorResponse(res, 400, 'No valid fields provided for update.');
    }

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { $set: updates },
      { new: true, runValidators: true }
    ).populate('adminId', 'fullName email');

    if (!user) return errorResponse(res, 404, 'User not found.');

    await createAuditLog({
      actorId: req.user._id,
      actorRole: req.user.role,
      action: 'PROFILE_UPDATED',
      targetType: 'user',
      targetId: req.user._id,
      details: { updatedFields: Object.keys(updates) },
      ipAddress: getIpAddress(req),
      userAgent: req.headers['user-agent'],
    });

    // Update AuthContext in frontend needs fresh user data
    const updatedUser = {
      _id: user._id,
      fullName: user.fullName,
      email: user.email,
      role: user.role,
      status: user.status,
      phone: user.phone,
      adminId: user.adminId,
      lastLogin: user.lastLogin,
    };

    return successResponse(res, 200, 'Profile updated successfully.', { user: updatedUser });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  login,
  getMe,
  logout,
  forgotPassword,
  resetPassword,
  changePassword,
  updateProfile,
};
