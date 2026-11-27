const fs = require('fs');

// 1. Update authController.js
let authCtrl = fs.readFileSync('src/controllers/authController.js', 'utf8');

const targetStr = `    // Dev fallback if Atlas connection is waiting for IP whitelist
    const mongoose = require('mongoose');
    if (mongoose.connection.readyState !== 1) {
      const isSuper =
        email.toLowerCase().trim() === (process.env.SUPER_ADMIN_EMAIL || 'superadmin@dms.com').toLowerCase() &&
        password === (process.env.SUPER_ADMIN_PASSWORD || 'SuperAdmin@123');

      if (isSuper) {
        const mockSuperId = '660000000000000000000001';
        const token = generateAccessToken(mockSuperId, 'superadmin');
        return successResponse(res, 200, 'Login successful.', {
          token,
          user: {
            _id: mockSuperId,
            fullName: process.env.SUPER_ADMIN_FULLNAME || 'Super Administrator',
            email: process.env.SUPER_ADMIN_EMAIL || 'superadmin@dms.com',
            role: 'superadmin',
            status: 'active',
            lastLogin: new Date(),
          },
        });
      }
      return errorResponse(
        res,
        503,
        'Database connection pending. Please ensure your IP (106.215.119.61) is whitelisted in MongoDB Atlas Network Access.'
      );
    }`;

const replaceStr = `    // Dev fallback if Atlas connection is waiting for IP whitelist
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
    }`;

// normalize \r\n
authCtrl = authCtrl.replace(/\r\n/g, '\n');
const normTarget = targetStr.replace(/\r\n/g, '\n');
const normReplace = replaceStr.replace(/\r\n/g, '\n');

if (authCtrl.includes(normTarget)) {
  authCtrl = authCtrl.replace(normTarget, normReplace);
  fs.writeFileSync('src/controllers/authController.js', authCtrl, 'utf8');
  console.log('authController updated successfully!');
} else {
  console.log('Target not found in authController');
}

// 2. Update auth.js
let authMid = fs.readFileSync('src/middleware/auth.js', 'utf8').replace(/\r\n/g, '\n');
const midTarget = `    const mongoose = require('mongoose');
    if (mongoose.connection.readyState !== 1) {
      req.user = {
        _id: decoded.id,
        role: decoded.role || 'superadmin',
        status: 'active',
        fullName: 'Super Administrator',
        email: 'superadmin@dms.com',
      };
      return next();
    }`;

const midReplace = `    const mongoose = require('mongoose');
    if (mongoose.connection.readyState !== 1) {
      const mockRoles = {
        '660000000000000000000001': { role: 'superadmin', fullName: 'Super Administrator', email: 'superadmin@dms.com' },
        '660000000000000000000002': { role: 'admin', fullName: 'Alex Reynolds (Admin)', email: 'admin@dms.com' },
        '660000000000000000000003': { role: 'user', fullName: 'Sarah Jenkins (User)', email: 'user@dms.com' },
      };
      const found = mockRoles[decoded.id] || { role: decoded.role || 'superadmin', fullName: 'Super Administrator', email: 'superadmin@dms.com' };
      req.user = {
        _id: decoded.id,
        role: found.role,
        status: 'active',
        fullName: found.fullName,
        email: found.email,
      };
      return next();
    }`;

if (authMid.includes(midTarget)) {
  authMid = authMid.replace(midTarget, midReplace);
  fs.writeFileSync('src/middleware/auth.js', authMid, 'utf8');
  console.log('auth middleware updated successfully!');
} else {
  console.log('Target not found in auth middleware');
}

