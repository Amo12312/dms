'use strict';

const mongoose = require('mongoose');
const Notification = require('../models/Notification');
const { successResponse, errorResponse } = require('../utils/helpers');

/**
 * GET /api/notifications
 * Fetch notifications for the authenticated user.
 */
const getNotifications = async (req, res, next) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      const localStore = require('../utils/localStore');
      const notifications = localStore.getNotifications();
      return successResponse(res, 200, 'Notifications retrieved.', {
        notifications,
        unreadCount: notifications.filter((n) => !n.isRead).length,
      });
    }

    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit) || 20));

    const [notifications, unreadCount] = await Promise.all([
      Notification.find({ recipientId: req.user._id })
        .sort({ createdAt: -1 })
        .limit(limit),
      Notification.countDocuments({ recipientId: req.user._id, isRead: false }),
    ]);

    return successResponse(res, 200, 'Notifications retrieved.', {
      notifications,
      unreadCount,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/notifications/:id/read
 * Mark a single notification as read.
 */
const markAsRead = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (mongoose.connection.readyState !== 1) {
      return successResponse(res, 200, 'Notification marked as read.', {
        notification: { _id: id, isRead: true, readAt: new Date() },
      });
    }
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return errorResponse(res, 400, 'Invalid notification ID.');
    }

    const notification = await Notification.findOneAndUpdate(
      { _id: id, recipientId: req.user._id },
      { $set: { isRead: true, readAt: new Date() } },
      { new: true }
    );

    if (!notification) {
      return errorResponse(res, 404, 'Notification not found.');
    }

    return successResponse(res, 200, 'Notification marked as read.', { notification });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/notifications/read-all
 * Mark all notifications for the authenticated user as read.
 */
const markAllAsRead = async (req, res, next) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return successResponse(res, 200, 'All notifications marked as read.');
    }
    await Notification.updateMany(
      { recipientId: req.user._id, isRead: false },
      { $set: { isRead: true, readAt: new Date() } }
    );

    return successResponse(res, 200, 'All notifications marked as read.');
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getNotifications,
  markAsRead,
  markAllAsRead,
};

