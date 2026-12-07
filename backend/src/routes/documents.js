'use strict';

const express = require('express');
const router = express.Router();
const {
  uploadDocument,
  uploadNewVersion,
  getDocuments,
  getDocumentById,
  downloadDocumentFile,
  getDocumentStats,
  deleteDocument,
  approveDocument,
  rejectDocument,
  getApprovalQueue,
  publicUploadDocument,
  previewDocumentFile,
} = require('../controllers/documentController');
const { authenticate, authorize } = require('../middleware/auth');
const { upload } = require('../middleware/upload');

// ─── Public Direct Upload (No Login Required) ─────────────────────
// Clients upload documents (Aadhaar, PAN, etc.) without credentials.
// They cannot view/list files.
router.post('/public-upload', upload.any(), publicUploadDocument);

router.use(authenticate);

// ─── Stats & Queues (Must precede /:id) ──────────────────────────
router.get('/stats/summary', getDocumentStats);
router.get('/pending/queue', authorize('admin', 'superadmin'), getApprovalQueue);

// ─── Document Collections ───────────────────────────────────────
router.get('/', getDocuments);
router.post('/', upload.single('file'), uploadDocument);

// ─── Specific Document Operations ──────────────────────────────
router.get('/:id', getDocumentById);
router.post('/:id/versions', upload.single('file'), uploadNewVersion);
router.delete('/:id', deleteDocument);

// ─── Document Review & Approvals (Phase 7) ─────────────────────
router.patch('/:id/approve', authorize('admin', 'superadmin'), approveDocument);
router.patch('/:id/reject', authorize('admin', 'superadmin'), rejectDocument);

// ─── Authorized File Stream Preview & Downloads ────────────────
router.get('/:id/preview', previewDocumentFile);
router.get('/:id/versions/:versionId/preview', previewDocumentFile);
router.get('/:id/file', downloadDocumentFile);
router.get('/:id/versions/:versionId/file', downloadDocumentFile);

module.exports = router;

