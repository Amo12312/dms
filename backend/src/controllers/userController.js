'use strict';

const mongoose = require('mongoose');
const User = require('../models/User');
const Notification = require('../models/Notification');
const { successResponse, errorResponse, paginate } = require('../utils/helpers');
const { createAuditLog, getIpAddress } = require('../utils/auditLogger');
const { validatePassword } = require('../utils/passwordValidator');

/**
 * POST /api/users
 * Super Admin only: Create a new User or Admin account.
 */
const createUser = async (req, res, next) => {
  try {
    const { fullName, email, password, role, phone, adminId, status } = req.body;

    // Validation
    if (!fullName || !email || !password || !role) {
      return errorResponse(res, 400, 'Full name, email, password, and role are required.');
    }

    if (!['user', 'admin'].includes(role)) {
      return errorResponse(res, 400, 'Role must be either "user" or "admin".');
    }

    // Password validation
    const passCheck = validatePassword(password);
    if (!passCheck.valid) {
      return errorResponse(res, 400, passCheck.message);
    }

    // Check duplicate email
    const existing = await User.findOne({
      email: email.toLowerCase().trim(),
      isDeleted: false,
    });
    if (existing) {
      return errorResponse(res, 409, 'A user with this email address already exists.');
    }

    // If assigning to an Admin, verify admin exists
    let assignedAdminId = null;
    if (role === 'user' && adminId) {
      if (!mongoose.Types.ObjectId.isValid(adminId)) {
        return errorResponse(res, 400, 'Invalid Admin ID.');
      }
      const adminExists = await User.findOne({
        _id: adminId,
        role: 'admin',
        isDeleted: false,
      });
      if (!adminExists) {
        return errorResponse(res, 404, 'Assigned Admin not found or is not an active Admin.');
      }
      assignedAdminId = adminExists._id;
    }

    // Hash password
    const passwordHash = await User.hashPassword(password);

    // Create user
    const newUser = await User.create({
      fullName: fullName.trim(),
      email: email.toLowerCase().trim(),
      passwordHash,
      role,
      phone: phone ? phone.trim() : null,
      adminId: assignedAdminId,
      status: status || 'active',
      createdBy: req.user._id,
    });

    // Audit log
    await createAuditLog({
      actorId: req.user._id,
      actorRole: req.user.role,
      action: role === 'admin' ? 'ADMIN_CREATED' : 'USER_CREATED',
      targetType: 'user',
      targetId: newUser._id,
      details: { email: newUser.email, role: newUser.role, adminId: assignedAdminId },
      ipAddress: getIpAddress(req),
      userAgent: req.headers['user-agent'],
    });

    const populatedUser = await User.findById(newUser._id).populate('adminId', 'fullName email');

    return successResponse(res, 201, `${role === 'admin' ? 'Admin' : 'User'} created successfully.`, {
      user: populatedUser,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/users
 * List users with search, filtering, and pagination.
 * Super Admin: Views all users/admins, can filter by role, admin, status.
 * Admin: Views only their assigned users (isolated).
 */
const getUsers = async (req, res, next) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      const mockUsers = [
        {
          _id: '660000000000000000000002',
          fullName: 'Vikram Patil',
          email: 'vikram.patil@example.com',
          phone: '+91 98230 12345',
          role: 'user',
          status: 'active',
          createdAt: new Date(),
        },
        {
          _id: '660000000000000000000005',
          fullName: 'Ananya Roy',
          email: 'ananya.roy@example.com',
          phone: '+91 98333 44556',
          role: 'user',
          status: 'active',
          createdAt: new Date(),
        },
        {
          _id: '660000000000000000000003',
          fullName: 'Rajesh Verma',
          email: 'rajesh.admin@dms.com',
          phone: '+91 98111 22334',
          role: 'admin',
          status: 'active',
          createdAt: new Date(),
        },
        {
          _id: '660000000000000000000004',
          fullName: 'Priya Sharma',
          email: 'priya.admin@dms.com',
          phone: '+91 98222 33445',
          role: 'admin',
          status: 'active',
          createdAt: new Date(),
        },
      ];
      const filtered = req.query.role ? mockUsers.filter((u) => u.role === req.query.role) : mockUsers;
      return successResponse(res, 200, 'Users retrieved.', {
        users: filtered,
        pagination: { total: filtered.length, page: 1, limit: 10, totalPages: 1 },
      });
    }

    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 10));
    const skip = (page - 1) * limit;

    const { role, status, adminId, search, unassigned } = req.query;

    const query = { isDeleted: false };

    // Role-based scoping
    if (req.user.role === 'admin') {
      // Data Isolation: Admin can only access assigned users
      query.role = 'user';
      query.adminId = req.user._id;
    } else if (req.user.role === 'superadmin') {
      if (role && ['user', 'admin', 'superadmin'].includes(role)) {
        query.role = role;
      }
      if (unassigned === 'true' || unassigned === true) {
        query.adminId = null;
        query.role = 'user';
      } else if (adminId && mongoose.Types.ObjectId.isValid(adminId)) {
        query.adminId = adminId;
      }
    } else {
      return errorResponse(res, 403, 'Access denied.');
    }

    // Status filter
    if (status && ['active', 'inactive', 'suspended'].includes(status)) {
      query.status = status;
    }

    // Search by fullName, email, or phone
    if (search && search.trim()) {
      const searchRegex = new RegExp(search.trim(), 'i');
      query.$or = [
        { fullName: searchRegex },
        { email: searchRegex },
        { phone: searchRegex },
      ];
    }

    const [users, total] = await Promise.all([
      User.find(query)
        .populate('adminId', 'fullName email')
        .populate('createdBy', 'fullName email')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      User.countDocuments(query),
    ]);

    return successResponse(res, 200, 'Users retrieved successfully.', {
      users,
      pagination: paginate(page, limit, total),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/users/stats/summary
 * Dashboard statistics for users and admins.
 */
const getUserStats = async (req, res, next) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      if (req.user.role === 'superadmin') {
        return successResponse(res, 200, 'Stats retrieved.', {
          stats: { totalAdmins: 2, totalUsers: 5, activeUsers: 5, inactiveUsers: 0 },
        });
      }
      return successResponse(res, 200, 'Stats retrieved.', {
        stats: { totalAssignedUsers: 3, activeAssignedUsers: 3 },
      });
    }

    if (req.user.role === 'superadmin') {
      const [totalAdmins, totalUsers, activeUsers, inactiveUsers] = await Promise.all([
        User.countDocuments({ role: 'admin', isDeleted: false }),
        User.countDocuments({ role: 'user', isDeleted: false }),
        User.countDocuments({ role: 'user', status: 'active', isDeleted: false }),
        User.countDocuments({ role: 'user', status: { $ne: 'active' }, isDeleted: false }),
      ]);

      return successResponse(res, 200, 'Stats retrieved.', {
        stats: { totalAdmins, totalUsers, activeUsers, inactiveUsers },
      });
    }

    if (req.user.role === 'admin') {
      const [totalAssignedUsers, activeAssignedUsers] = await Promise.all([
        User.countDocuments({ role: 'user', adminId: req.user._id, isDeleted: false }),
        User.countDocuments({ role: 'user', adminId: req.user._id, status: 'active', isDeleted: false }),
      ]);

      return successResponse(res, 200, 'Stats retrieved.', {
        stats: { totalAssignedUsers, activeAssignedUsers },
      });
    }

    return errorResponse(res, 403, 'Access denied.');
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/users/admins/list
 * Super Admin helper: returns simple list of all active Admins for dropdowns.
 */
const getAdminsList = async (req, res, next) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      const mockAdmins = [
        { _id: '660000000000000000000002', fullName: 'Alex Reynolds (Admin)', email: 'admin@dms.com', phone: '+1 555-0199' },
        { _id: '660000000000000000000004', fullName: 'Rajesh Verma', email: 'rajesh.admin@dms.com', phone: '+91 98200 11223' },
      ];
      return successResponse(res, 200, 'Admins list retrieved.', { admins: mockAdmins });
    }
    const admins = await User.find({
      role: 'admin',
      status: 'active',
      isDeleted: false,
    })
      .select('fullName email phone')
      .sort({ fullName: 1 });

    return successResponse(res, 200, 'Admins list retrieved.', { admins });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/users/:id
 * Retrieve details of a single user.
 */
const getUserById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (mongoose.connection.readyState !== 1) {
      const localStore = require('../utils/localStore');
      const targetUser = localStore.getUserById(id);
      return successResponse(res, 200, 'User retrieved successfully.', { user: targetUser });
    }
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return errorResponse(res, 400, 'Invalid User ID.');
    }

    const targetUser = await User.findOne({ _id: id, isDeleted: false })
      .populate('adminId', 'fullName email phone')
      .populate('createdBy', 'fullName email');

    if (!targetUser) {
      return errorResponse(res, 404, 'User not found.');
    }

    // Role-based check
    if (req.user.role === 'admin') {
      if (targetUser.role !== 'user' || String(targetUser.adminId?._id) !== String(req.user._id)) {
        return errorResponse(res, 403, 'Access denied. You can only view your assigned users.');
      }
    } else if (req.user.role === 'user') {
      if (String(targetUser._id) !== String(req.user._id)) {
        return errorResponse(res, 403, 'Access denied.');
      }
    }

    // If target is an admin, get count of assigned users
    let assignedUsersCount = 0;
    if (targetUser.role === 'admin') {
      assignedUsersCount = await User.countDocuments({
        adminId: targetUser._id,
        isDeleted: false,
      });
    }

    return successResponse(res, 200, 'User retrieved.', {
      user: targetUser,
      assignedUsersCount,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/users/:id
 * Update user details.
 */
const updateUser = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return errorResponse(res, 400, 'Invalid User ID.');
    }

    const targetUser = await User.findOne({ _id: id, isDeleted: false });
    if (!targetUser) {
      return errorResponse(res, 404, 'User not found.');
    }

    // Permission checks
    if (req.user.role === 'admin') {
      if (targetUser.role !== 'user' || String(targetUser.adminId) !== String(req.user._id)) {
        return errorResponse(res, 403, 'You can only update your assigned users.');
      }
    }

    const { fullName, phone, adminId, status } = req.body;
    const updates = {};

    if (fullName !== undefined) {
      if (typeof fullName !== 'string' || fullName.trim().length < 2) {
        return errorResponse(res, 400, 'Full name must be at least 2 characters.');
      }
      updates.fullName = fullName.trim();
    }

    if (phone !== undefined) {
      updates.phone = phone ? phone.trim() : null;
    }

    // Only Super Admin can change Admin assignment or Status
    if (req.user.role === 'superadmin') {
      if (adminId !== undefined && targetUser.role === 'user') {
        if (adminId === null || adminId === '') {
          updates.adminId = null;
        } else {
          if (!mongoose.Types.ObjectId.isValid(adminId)) {
            return errorResponse(res, 400, 'Invalid Admin ID.');
          }
          const adminExists = await User.findOne({ _id: adminId, role: 'admin', isDeleted: false });
          if (!adminExists) {
            return errorResponse(res, 404, 'Selected Admin not found.');
          }
          updates.adminId = adminExists._id;
        }
      }

      if (status !== undefined) {
        if (!['active', 'inactive', 'suspended'].includes(status)) {
          return errorResponse(res, 400, 'Invalid status.');
        }
        // Cannot deactivate own Super Admin account
        if (String(targetUser._id) === String(req.user._id) && status !== 'active') {
          return errorResponse(res, 400, 'You cannot deactivate your own Super Admin account.');
        }
        updates.status = status;
      }
    }

    const updatedUser = await User.findByIdAndUpdate(
      id,
      { $set: updates },
      { new: true, runValidators: true }
    ).populate('adminId', 'fullName email');

    // Audit log
    await createAuditLog({
      actorId: req.user._id,
      actorRole: req.user.role,
      action: 'USER_UPDATED',
      targetType: 'user',
      targetId: updatedUser._id,
      details: { updatedFields: Object.keys(updates) },
      ipAddress: getIpAddress(req),
      userAgent: req.headers['user-agent'],
    });

    return successResponse(res, 200, 'User updated successfully.', { user: updatedUser });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/users/:id/status
 * Super Admin only: Quick status change (active/inactive/suspended).
 */
const toggleStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!['active', 'inactive', 'suspended'].includes(status)) {
      return errorResponse(res, 400, 'Status must be active, inactive, or suspended.');
    }

    if (String(id) === String(req.user._id)) {
      return errorResponse(res, 400, 'You cannot change your own status.');
    }

    const user = await User.findOneAndUpdate(
      { _id: id, isDeleted: false },
      { $set: { status } },
      { new: true }
    ).populate('adminId', 'fullName email');

    if (!user) return errorResponse(res, 404, 'User not found.');

    await createAuditLog({
      actorId: req.user._id,
      actorRole: req.user.role,
      action: 'USER_STATUS_CHANGED',
      targetType: 'user',
      targetId: user._id,
      details: { newStatus: status },
      ipAddress: getIpAddress(req),
      userAgent: req.headers['user-agent'],
    });

    return successResponse(res, 200, `Account marked as ${status}.`, { user });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/users/:id
 * Super Admin only: Soft delete a user or admin.
 */
const deleteUser = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (String(id) === String(req.user._id)) {
      return errorResponse(res, 400, 'You cannot delete your own account.');
    }

    const targetUser = await User.findOne({ _id: id, isDeleted: false });
    if (!targetUser) {
      return errorResponse(res, 404, 'User not found.');
    }

    // If deleting an admin, unassign their users
    if (targetUser.role === 'admin') {
      await User.updateMany({ adminId: targetUser._id }, { $set: { adminId: null } });
    }

    targetUser.isDeleted = true;
    targetUser.deletedAt = new Date();
    await targetUser.save({ validateBeforeSave: false });

    await createAuditLog({
      actorId: req.user._id,
      actorRole: req.user.role,
      action: 'USER_DELETED',
      targetType: 'user',
      targetId: targetUser._id,
      details: { role: targetUser.role, email: targetUser.email },
      ipAddress: getIpAddress(req),
      userAgent: req.headers['user-agent'],
    });

    return successResponse(res, 200, `${targetUser.role === 'admin' ? 'Admin' : 'User'} deleted successfully.`);
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/users/bulk-assign
 * Super Admin only: Bulk assign or reassign users to an admin (or unassign them).
 */
const bulkAssignUsers = async (req, res, next) => {
  try {
    const { userIds, adminId } = req.body;

    if (!Array.isArray(userIds) || userIds.length === 0) {
      return errorResponse(res, 400, 'Please provide an array of user IDs.');
    }

    const validUserIds = userIds.filter((id) => mongoose.Types.ObjectId.isValid(id));
    if (validUserIds.length === 0) {
      return errorResponse(res, 400, 'No valid user IDs provided.');
    }

    let targetAdmin = null;
    if (adminId) {
      if (!mongoose.Types.ObjectId.isValid(adminId)) {
        return errorResponse(res, 400, 'Invalid Admin ID.');
      }
      targetAdmin = await User.findOne({
        _id: adminId,
        role: 'admin',
        isDeleted: false,
        status: 'active',
      });
      if (!targetAdmin) {
        return errorResponse(res, 404, 'Active Admin not found.');
      }
    }

    const newAdminId = targetAdmin ? targetAdmin._id : null;

    // Find users to update
    const usersToUpdate = await User.find({
      _id: { $in: validUserIds },
      role: 'user',
      isDeleted: false,
    });

    if (usersToUpdate.length === 0) {
      return errorResponse(res, 404, 'No matching users found to update.');
    }

    // Execute update
    const updateResult = await User.updateMany(
      { _id: { $in: usersToUpdate.map((u) => u._id) } },
      { $set: { adminId: newAdminId } }
    );

    // Notifications
    const notifications = [];
    if (targetAdmin) {
      notifications.push({
        recipientId: targetAdmin._id,
        title: 'Users Assigned to You',
        message: `${usersToUpdate.length} user(s) were assigned to your management account by the Super Administrator.`,
        type: 'user_assigned',
        relatedType: 'user',
      });
    }

    for (const u of usersToUpdate) {
      notifications.push({
        recipientId: u._id,
        title: targetAdmin ? 'Administrator Assigned' : 'Administrator Unassigned',
        message: targetAdmin
          ? `You have been assigned to Administrator ${targetAdmin.fullName} (${targetAdmin.email}).`
          : 'You have been unassigned from your previous administrator.',
        type: 'user_assigned',
        relatedType: 'user',
        relatedId: targetAdmin ? targetAdmin._id : null,
      });
    }

    if (notifications.length > 0) {
      await Notification.insertMany(notifications).catch((err) =>
        console.error('Failed to create assignment notifications:', err.message)
      );
    }

    // Audit Log
    await createAuditLog({
      actorId: req.user._id,
      actorRole: req.user.role,
      action: targetAdmin ? 'BULK_USERS_ASSIGNED' : 'BULK_USERS_UNASSIGNED',
      targetType: 'user',
      details: {
        affectedUserCount: updateResult.modifiedCount,
        assignedAdminId: newAdminId,
        assignedAdminName: targetAdmin ? targetAdmin.fullName : 'None',
        userIds: usersToUpdate.map((u) => u._id),
      },
      ipAddress: getIpAddress(req),
      userAgent: req.headers['user-agent'],
    });

    return successResponse(
      res,
      200,
      `Successfully ${targetAdmin ? 'assigned' : 'unassigned'} ${updateResult.modifiedCount} user(s).`,
      { modifiedCount: updateResult.modifiedCount }
    );
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/users/admins/workload
 * Super Admin only: Admin workload distribution and user assignment counts.
 */
const getAdminsWorkload = async (req, res, next) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return successResponse(res, 200, 'Workload data retrieved.', {
        workload: [
          {
            _id: '660000000000000000000003',
            fullName: 'Rajesh Verma',
            email: 'rajesh.admin@dms.com',
            phone: '+91 98111 22334',
            status: 'active',
            assignedUsersCount: 3,
            activeUsersCount: 3,
            inactiveUsersCount: 0,
            workloadPercentage: 60,
          },
          {
            _id: '660000000000000000000004',
            fullName: 'Priya Sharma',
            email: 'priya.admin@dms.com',
            phone: '+91 98222 33445',
            status: 'active',
            assignedUsersCount: 2,
            activeUsersCount: 2,
            inactiveUsersCount: 0,
            workloadPercentage: 40,
          },
        ],
        totalUsers: 5,
        unassignedUsersCount: 0,
      });
    }

    const admins = await User.find({
      role: 'admin',
      isDeleted: false,
    })
      .select('fullName email phone status createdAt lastLogin')
      .sort({ fullName: 1 })
      .lean();

    const totalUsers = await User.countDocuments({ role: 'user', isDeleted: false });
    const unassignedUsersCount = await User.countDocuments({
      role: 'user',
      adminId: null,
      isDeleted: false,
    });

    const workload = await Promise.all(
      admins.map(async (admin) => {
        const [assignedCount, activeCount, inactiveCount] = await Promise.all([
          User.countDocuments({ role: 'user', adminId: admin._id, isDeleted: false }),
          User.countDocuments({ role: 'user', adminId: admin._id, status: 'active', isDeleted: false }),
          User.countDocuments({
            role: 'user',
            adminId: admin._id,
            status: { $ne: 'active' },
            isDeleted: false,
          }),
        ]);

        const percentage = totalUsers > 0 ? Math.round((assignedCount / totalUsers) * 100) : 0;

        return {
          ...admin,
          assignedUsersCount: assignedCount,
          activeUsersCount: activeCount,
          inactiveUsersCount: inactiveCount,
          workloadPercentage: percentage,
        };
      })
    );

    return successResponse(res, 200, 'Workload data retrieved.', {
      workload,
      totalUsers,
      unassignedUsersCount,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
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
};

