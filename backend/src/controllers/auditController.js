'use strict';

const AuditLog = require('../models/AuditLog');
const { successResponse, errorResponse, paginate } = require('../utils/helpers');

/**
 * GET /api/audit-logs
 * Super Admin only: Retrieve audit logs with filtering and pagination.
 */
const getAuditLogs = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 20));
    const skip = (page - 1) * limit;

    const { action, actorRole, startDate, endDate, search } = req.query;

    const query = {};

    if (action && action.trim()) {
      query.action = action.trim();
    }

    if (actorRole && ['user', 'admin', 'superadmin', 'system'].includes(actorRole)) {
      query.actorRole = actorRole;
    }

    if (startDate || endDate) {
      query.timestamp = {};
      if (startDate) query.timestamp.$gte = new Date(startDate);
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        query.timestamp.$lte = end;
      }
    }

    if (search && search.trim()) {
      const reg = new RegExp(search.trim(), 'i');
      query.$or = [{ action: reg }, { ipAddress: reg }, { targetType: reg }];
    }

    const [auditLogs, total, distinctActions] = await Promise.all([
      AuditLog.find(query)
        .populate('actorId', 'fullName email role')
        .sort({ timestamp: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      AuditLog.countDocuments(query),
      AuditLog.distinct('action'),
    ]);

    return successResponse(res, 200, 'Audit logs retrieved.', {
      auditLogs,
      pagination: paginate(page, limit, total),
      availableActions: distinctActions,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAuditLogs,
};

