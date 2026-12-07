'use strict';

const path = require('path');
const fs = require('fs');
const os = require('os');
const crypto = require('crypto');
const multer = require('multer');

// On Vercel serverless, only os.tmpdir() (/tmp) is writable
const uploadDir = process.env.VERCEL
  ? path.join(os.tmpdir(), 'dms-uploads', 'documents')
  : path.join(__dirname, '..', '..', 'uploads', 'documents');

if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Storage engine configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    // Generate secure randomized filename to prevent collision and directory traversal
    const ext = path.extname(file.originalname).toLowerCase();
    const sanitizedBase = path
      .basename(file.originalname, ext)
      .replace(/[^a-zA-Z0-9_-]/g, '_')
      .slice(0, 50);
    const uniqueName = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}-${sanitizedBase}${ext}`;
    cb(null, uniqueName);
  },
});

// 50MB absolute ceiling for multer stream (category-specific limits applied in controller)
const upload = multer({
  storage,
  limits: {
    fileSize: 50 * 1024 * 1024, // 50 MB
  },
});

module.exports = { upload, uploadDir };

