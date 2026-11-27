'use strict';

const AuditLog = require('../models/AuditLog');

/**
 * Create an audit log entry.
 * Non-blocking - errors are caught and logged to console, not re-thrown.
 */
const createAuditLog = async ({
  actorId,
  actorRole,
  action,
  targetType,
  targetId = null,
  details = {},
  ipAddress = null,
  userAgent = null,
}) => {
  try {
    await AuditLog.create({
      actorId,
      actorRole,
      action,
      targetType,
      targetId,
      details,
      ipAddress,
      userAgent,
    });
  } catch (err) {
    console.error('⚠️  Failed to write audit log:', err.message);
  }
};

/**
 * Extract IP address from request
 */
const getIpAddress = (req) => {
  return (
    req.headers['x-forwarded-for']?.split(',')[0]?.trim() ||
    req.socket?.remoteAddress ||
    null
  );
};

module.exports = { createAuditLog, getIpAddress };

