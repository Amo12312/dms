'use strict';

const express = require('express');
const router = express.Router();
const {
  exportDocumentsExcel,
  exportDocumentsPdf,
  exportWorkloadExcel,
  exportWorkloadPdf,
  exportAuditExcel,
} = require('../controllers/reportController');
const { authenticate, authorize } = require('../middleware/auth');

router.use(authenticate);

// ─── Documents Reports (Admin & Super Admin) ─────────────────────
router.get('/documents/excel', authorize('admin', 'superadmin'), exportDocumentsExcel);
router.get('/documents/pdf', authorize('admin', 'superadmin'), exportDocumentsPdf);

// ─── Super Admin Only Reports ────────────────────────────────────
router.get('/workload/excel', authorize('superadmin'), exportWorkloadExcel);
router.get('/workload/pdf', authorize('superadmin'), exportWorkloadPdf);
router.get('/audit/excel', authorize('superadmin'), exportAuditExcel);

module.exports = router;

