'use strict';

const mongoose = require('mongoose');

const documentSchema = new mongoose.Schema(
  {
    // The user who owns this document
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    // Who actually uploaded the document (could be admin or superadmin on behalf of user)
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    // Admin assigned to the owning user at time of upload
    adminId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    categoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'DocumentCategory',
      required: true,
    },
    categorySchemaVersion: {
      type: Number,
      required: true,
    },
    title: {
      type: String,
      required: [true, 'Document title is required'],
      trim: true,
      maxlength: [200, 'Title cannot exceed 200 characters'],
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    formData: {
      // Current form data (latest version)
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    currentVersionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'DocumentVersion',
      default: null,
    },
    versionCount: {
      type: Number,
      default: 1,
    },
    status: {
      type: String,
      enum: ['draft', 'submitted', 'pending_approval', 'approved', 'rejected', 'resubmitted'],
      default: 'draft',
    },
    // Who reviewed (approved/rejected)
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    reviewedAt: {
      type: Date,
      default: null,
    },
    rejectionReason: {
      type: String,
      default: null,
    },
    // Soft deletion
    isDeleted: {
      type: Boolean,
      default: false,
    },
    deletedAt: {
      type: Date,
      default: null,
    },
    deletedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
  }
);

// Indexes for common query patterns
documentSchema.index({ userId: 1 });
documentSchema.index({ uploadedBy: 1 });
documentSchema.index({ adminId: 1 });
documentSchema.index({ categoryId: 1 });
documentSchema.index({ status: 1 });
documentSchema.index({ isDeleted: 1 });
documentSchema.index({ userId: 1, status: 1 });
documentSchema.index({ adminId: 1, status: 1 });

const Document = mongoose.model('Document', documentSchema);

module.exports = Document;

