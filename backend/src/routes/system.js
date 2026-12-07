'use strict';

const express = require('express');
const router = express.Router();
const { getSystemSettings, cleanupOrphanedFiles } = require('../controllers/systemController');
const { authenticate, authorize } = require('../middleware/auth');

router.use(authenticate);
router.use(authorize('superadmin'));

router.get('/settings', getSystemSettings);
router.post('/cleanup-orphaned-files', cleanupOrphanedFiles);

module.exports = router;

