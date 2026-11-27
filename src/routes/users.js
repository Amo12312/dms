'use strict';

const express = require('express');
const router = express.Router();
const {
  createUser,
  getUsers,
  getUserStats,
  getAdminsList,
  getUserById,
  updateUser,
  toggleStatus,
  deleteUser,
  bulkAssignUsers,
  getAdminsWorkload,
} = require('../controllers/userController');
const { authenticate, authorize } = require('../middleware/auth');

// All user routes require authentication
router.use(authenticate);

// ─── Stats & Dropdown Lists ─────────────────────────────────────
router.get('/stats/summary', authorize('superadmin', 'admin'), getUserStats);
router.get('/admins/list', authorize('superadmin'), getAdminsList);
router.get('/admins/workload', authorize('superadmin'), getAdminsWorkload);

// ─── Bulk Operations ───────────────────────────────────────────
router.patch('/bulk-assign', authorize('superadmin'), bulkAssignUsers);

// ─── User Collection Endpoints ─────────────────────────────────
// Super Admin can list all users/admins; Admin can list assigned users
router.get('/', authorize('superadmin', 'admin'), getUsers);

// Only Super Admin can create accounts
router.post('/', authorize('superadmin'), createUser);

// ─── Specific User Endpoints ────────────────────────────────────
router.get('/:id', authorize('superadmin', 'admin', 'user'), getUserById);
router.patch('/:id', authorize('superadmin', 'admin'), updateUser);
router.patch('/:id/status', authorize('superadmin'), toggleStatus);
router.delete('/:id', authorize('superadmin'), deleteUser);

module.exports = router;

