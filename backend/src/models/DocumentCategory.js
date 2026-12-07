'use strict';

const mongoose = require('mongoose');

// Schema for individual form fields within a category
const fieldSchema = new mongoose.Schema(
  {
    fieldKey: {
      type: String,
      required: true,
      trim: true,
    },
    label: {
      type: String,
      required: true,
      trim: true,
    },
    fieldType: {
      type: String,
      enum: ['text', 'number', 'email', 'phone', 'date', 'dropdown', 'textarea', 'checkbox'],
      required: true,
    },
    isRequired: {
      type: Boolean,
      default: false,
    },
    placeholder: {
      type: String,
      default: '',
    },
    options: {
      // For dropdown fields
      type: [String],
      default: [],
    },
    order: {
      type: Number,
      default: 0,
    },
  },
  { _id: true }
);

const documentCategorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Category name is required'],
      trim: true,
      unique: true,
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    fields: {
      type: [fieldSchema],
      default: [],
    },
    allowedFileTypes: {
      type: [String],
      default: ['pdf', 'jpg', 'jpeg', 'png', 'doc', 'docx'],
    },
    maxFileSizeMB: {
      type: Number,
      default: 10,
      min: 1,
      max: 100,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    schemaVersion: {
      type: Number,
      default: 1,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    isDeleted: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
  }
);

documentCategorySchema.index({ name: 1 });
documentCategorySchema.index({ isActive: 1 });
documentCategorySchema.index({ isDeleted: 1 });

const DocumentCategory = mongoose.model('DocumentCategory', documentCategorySchema);

module.exports = DocumentCategory;

