'use strict';

const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const Document = require('../models/Document');
const DocumentVersion = require('../models/DocumentVersion');
const { uploadDir } = require('../middleware/upload');
const { successResponse, errorResponse } = require('../utils/helpers');
const { createAuditLog, getIpAddress } = require('../utils/auditLogger');

/**
 * GET /api/system/settings
 * Super Admin only: System environment, database, storage specs, and security configurations.
 */
const getSystemSettings = async (req, res, next) => {
  try {
    const isDbConnected = mongoose.connection.readyState === 1;

    // Calculate physical upload storage metrics
    let totalStorageBytes = 0;
    let totalPhysicalFiles = 0;

    if (fs.existsSync(uploadDir)) {
      const files = fs.readdirSync(uploadDir);
      totalPhysicalFiles = files.length;
      for (const file of files) {
        try {
          const stats = fs.statSync(path.join(uploadDir, file));
          totalStorageBytes += stats.size;
        } catch (e) {}
      }
    }

    const [totalUsers, totalDocs, totalVersions, totalCategories] = await Promise.all([
      mongoose.model('User').countDocuments({ isDeleted: false }),
      Document.countDocuments({ isDeleted: false }),
      DocumentVersion.countDocuments({}),
      mongoose.model('DocumentCategory').countDocuments({ isDeleted: false }),
    ]);

    const systemInfo = {
      environment: process.env.NODE_ENV || 'development',
      nodeVersion: process.version,
      platform: process.platform,
      uptimeSeconds: Math.floor(process.uptime()),
      database: {
        status: isDbConnected ? 'Connected' : 'Disconnected',
        host: mongoose.connection.host || 'Atlas Cluster',
        name: mongoose.connection.name || 'dms',
      },
      storage: {
        uploadDirectory: uploadDir,
        physicalFilesCount: totalPhysicalFiles,
        totalStorageBytes,
        totalStorageFormatted: `${(totalStorageBytes / (1024 * 1024)).toFixed(2)} MB`,
      },
      security: {
        jwtExpiry: process.env.JWT_EXPIRES_IN || '7d',
        rateLimitWindowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 900000,
        rateLimitMax: parseInt(process.env.RATE_LIMIT_MAX) || 100,
        corsOrigin: process.env.FRONTEND_URL || 'http://localhost:5173',
      },
      records: {
        totalUsers,
        totalDocs,
        totalVersions,
        totalCategories,
      },
    };

    return successResponse(res, 200, 'System settings retrieved.', { system: systemInfo });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/system/cleanup-orphaned-files
 * Super Admin only: Scans physical upload directory and removes files not referenced in database.
 */
const cleanupOrphanedFiles = async (req, res, next) => {
  try {
    if (!fs.existsSync(uploadDir)) {
      return successResponse(res, 200, 'Upload storage directory is clean.', { deletedCount: 0 });
    }

    const physicalFiles = fs.readdirSync(uploadDir);
    const activeVersions = await DocumentVersion.find({}).select('storageKey').lean();
    const activeKeys = new Set(activeVersions.map((v) => v.storageKey));

    let deletedCount = 0;
    let bytesReclaimed = 0;

    for (const fileName of physicalFiles) {
      if (!activeKeys.has(fileName)) {
        const filePath = path.join(uploadDir, fileName);
        try {
          const stats = fs.statSync(filePath);
          bytesReclaimed += stats.size;
          fs.unlinkSync(filePath);
          deletedCount++;
        } catch (e) {}
      }
    }

    await createAuditLog({
      actorId: req.user._id,
      actorRole: req.user.role,
      action: 'SYSTEM_STORAGE_CLEANUP',
      targetType: 'system',
      details: { deletedCount, bytesReclaimed },
      ipAddress: getIpAddress(req),
      userAgent: req.headers['user-agent'],
    });

    return successResponse(res, 200, `Storage cleanup complete. Removed ${deletedCount} unreferenced file(s).`, {
      deletedCount,
      bytesReclaimedFormatted: `${(bytesReclaimed / (1024 * 1024)).toFixed(2)} MB`,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getSystemSettings,
  cleanupOrphanedFiles,
};

