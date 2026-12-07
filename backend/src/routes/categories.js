'use strict';

const express = require('express');
const router = express.Router();
const {
  createCategory,
  getCategories,
  getCategoryById,
  updateCategory,
  toggleCategoryStatus,
  deleteCategory,
  seedCategories,
  getPublicCategories,
} = require('../controllers/categoryController');
const { authenticate, authorize } = require('../middleware/auth');

// ─── Public Unauthenticated Route (for Direct Upload Portal) ────
router.get('/public', getPublicCategories);

router.use(authenticate);

// ─── Public within app (All authenticated users: User, Admin, SuperAdmin)
router.get('/', getCategories);
router.get('/:id', getCategoryById);

// ─── Super Admin only routes ────────────────────────────────────
router.post('/', authorize('superadmin'), createCategory);
router.post('/seed', authorize('superadmin'), seedCategories);
router.patch('/:id', authorize('superadmin'), updateCategory);
router.patch('/:id/status', authorize('superadmin'), toggleCategoryStatus);
router.delete('/:id', authorize('superadmin'), deleteCategory);

module.exports = router;

