'use strict';

const jwt = require('jsonwebtoken');
const User = require('../models/User');

/**
 * Middleware: Authenticate JWT token
 */
const authenticate = async (req, res, next) => {
  try {
    let token;

    // Accept token from Authorization header (Bearer) or cookie
    if (
      req.headers.authorization &&
      req.headers.authorization.startsWith('Bearer ')
    ) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Access denied. No token provided.',
      });
    }

    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const mongoose = require('mongoose');
    if (mongoose.connection.readyState !== 1) {
      if (process.env.NODE_ENV === 'production') {
        return res.status(503).json({
          success: false,
          message: 'Database connection unavailable. Please try again later.',
        });
      }

      const mockRoles = {
        '660000000000000000000001': { role: 'superadmin', fullName: 'Super Administrator', email: 'superadmin@dms.com' },
        '660000000000000000000002': { role: 'admin', fullName: 'Alex Reynolds (Admin)', email: 'admin@dms.com' },
        '660000000000000000000003': { role: 'user', fullName: 'Sarah Jenkins (User)', email: 'user@dms.com' },
      };
      const found = mockRoles[decoded.id] || { role: decoded.role || 'user', fullName: 'Local Dev User', email: 'user@dms.com' };
      req.user = {
        _id: decoded.id,
        role: found.role,
        status: 'active',
        fullName: found.fullName,
        email: found.email,
      };
      return next();
    }

    // Attach user to request (re-fetch to get latest status)
    const user = await User.findById(decoded.id).select('+status +role +isDeleted');

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Token is valid but user no longer exists.',
      });
    }

    if (user.isDeleted) {
      return res.status(401).json({
        success: false,
        message: 'This account has been deleted.',
      });
    }

    if (user.status !== 'active') {
      return res.status(403).json({
        success: false,
        message: 'Your account is inactive or suspended. Contact administrator.',
      });
    }

    req.user = user;
    next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({ success: false, message: 'Invalid token.' });
    }
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ success: false, message: 'Token has expired. Please login again.' });
    }
    next(error);
  }
};

/**
 * Middleware factory: Authorize by role(s)
 * Usage: authorize('admin', 'superadmin')
 */
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Not authenticated.' });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Access denied. Required role(s): ${roles.join(', ')}. Your role: ${req.user.role}`,
      });
    }

    next();
  };
};

module.exports = { authenticate, authorize };

