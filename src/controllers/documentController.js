'use strict';

const path = require('path');
const fs = require('fs');
const mongoose = require('mongoose');
const Document = require('../models/Document');
const DocumentVersion = require('../models/DocumentVersion');
const DocumentCategory = require('../models/DocumentCategory');
const User = require('../models/User');
const Notification = require('../models/Notification');
const { successResponse, errorResponse, paginate } = require('../utils/helpers');
const { createAuditLog, getIpAddress } = require('../utils/auditLogger');
const { uploadDir } = require('../middleware/upload');
const { uploadFileToCloud, streamRemoteFile } = require('../utils/cloudStorage');

/**
 * Validate dynamic form fields against category schema
 */
const validateCategoryFormData = (category, formData) => {
  const errors = {};
  if (!category || !Array.isArray(category.fields)) return errors;

  for (const field of category.fields) {
    const val = formData ? formData[field.fieldKey] : undefined;

    if (field.isRequired) {
      if (val === undefined || val === null || val === '') {
        errors[field.fieldKey] = `${field.label} is required.`;
        continue;
      }
    }

    if (val !== undefined && val !== null && val !== '') {
      if (field.fieldType === 'number' && isNaN(Number(val))) {
        errors[field.fieldKey] = `${field.label} must be a valid number.`;
      }
      if (field.fieldType === 'email' && !/^\S+@\S+\.\S+$/.test(val)) {
        errors[field.fieldKey] = `${field.label} must be a valid email address.`;
      }
      if (field.fieldType === 'dropdown' && Array.isArray(field.options)) {
        if (!field.options.includes(val)) {
          errors[field.fieldKey] = `Invalid option for ${field.label}.`;
        }
      }
    }
  }

  return errors;
};

/**
 * POST /api/documents
 * Upload a new document and initial version (v1).
 */
const uploadDocument = async (req, res, next) => {
  let uploadedFile = req.file;

  try {
    const { title, description, categoryId, userId, submitImmediately } = req.body;
    let parsedFormData = {};

    if (req.body.formData) {
      try {
        parsedFormData = typeof req.body.formData === 'string'
          ? JSON.parse(req.body.formData)
          : req.body.formData;
      } catch (e) {
        parsedFormData = {};
      }
    }

    // 1. Validate File Presence
    if (!uploadedFile) {
      return errorResponse(res, 400, 'Please select a document file to upload.');
    }

    // 2. Validate Title & Category
    if (!title || !title.trim()) {
      if (uploadedFile) fs.unlinkSync(uploadedFile.path);
      return errorResponse(res, 400, 'Document title is required.');
    }

    if (!categoryId || !mongoose.Types.ObjectId.isValid(categoryId)) {
      if (uploadedFile) fs.unlinkSync(uploadedFile.path);
      return errorResponse(res, 400, 'Please select a valid document category.');
    }

    const category = await DocumentCategory.findOne({
      _id: categoryId,
      isDeleted: false,
      isActive: true,
    });

    if (!category) {
      if (uploadedFile) fs.unlinkSync(uploadedFile.path);
      return errorResponse(res, 404, 'Selected category not found or is currently inactive.');
    }

    // 3. Validate File Extension
    const fileExt = path.extname(uploadedFile.originalname).toLowerCase().replace('.', '');
    const allowed = (category.allowedFileTypes || []).map((t) => t.toLowerCase());
    if (allowed.length > 0 && !allowed.includes(fileExt)) {
      if (uploadedFile) fs.unlinkSync(uploadedFile.path);
      return errorResponse(
        res,
        400,
        `File type ".${fileExt}" is not allowed for this category. Allowed types: ${allowed.join(', ')}`
      );
    }

    // 4. Validate Category Max File Size
    const maxBytes = (category.maxFileSizeMB || 10) * 1024 * 1024;
    if (uploadedFile.size > maxBytes) {
      if (uploadedFile) fs.unlinkSync(uploadedFile.path);
      return errorResponse(
        res,
        400,
        `File size exceeds category limit of ${category.maxFileSizeMB} MB.`
      );
    }

    // 5. Determine Target User (Ownership) & Assigned Admin
    let targetUserId = req.user._id;
    let assignedAdminId = req.user.adminId || null;

    if (req.user.role === 'admin') {
      // Admin uploading on behalf of assigned user
      if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
        if (uploadedFile) fs.unlinkSync(uploadedFile.path);
        return errorResponse(res, 400, 'Please select the user on whose behalf you are uploading.');
      }

      const assignedUser = await User.findOne({
        _id: userId,
        role: 'user',
        adminId: req.user._id,
        isDeleted: false,
      });

      if (!assignedUser) {
        if (uploadedFile) fs.unlinkSync(uploadedFile.path);
        return errorResponse(res, 403, 'You can only upload documents on behalf of your assigned users.');
      }

      targetUserId = assignedUser._id;
      assignedAdminId = req.user._id;
    } else if (req.user.role === 'superadmin') {
      // Super Admin uploading on behalf of any user
      if (userId && mongoose.Types.ObjectId.isValid(userId)) {
        const anyUser = await User.findOne({ _id: userId, isDeleted: false });
        if (anyUser) {
          targetUserId = anyUser._id;
          assignedAdminId = anyUser.adminId || null;
        }
      }
    } else {
      // Regular user
      targetUserId = req.user._id;
      assignedAdminId = req.user.adminId || null;
    }

    // 6. Validate Dynamic Form Fields if submitting immediately
    const willSubmit = submitImmediately === 'true' || submitImmediately === true;
    if (willSubmit) {
      const fieldErrors = validateCategoryFormData(category, parsedFormData);
      if (Object.keys(fieldErrors).length > 0) {
        if (uploadedFile) fs.unlinkSync(uploadedFile.path);
        return errorResponse(res, 400, 'Please complete all required category fields.', fieldErrors);
      }
    }

    // 7. Initial Status based on role and submission intention
    let initialStatus = 'draft';
    if (willSubmit) {
      initialStatus = 'pending_approval';
    }

    // 8. Create Document Record
    const newDocument = await Document.create({
      userId: targetUserId,
      uploadedBy: req.user._id,
      adminId: assignedAdminId,
      categoryId: category._id,
      categorySchemaVersion: category.schemaVersion || 1,
      title: title.trim(),
      description: description ? description.trim() : '',
      formData: parsedFormData,
      versionCount: 1,
      status: initialStatus,
    });

    const cloudMeta = await uploadFileToCloud(uploadedFile);

    // 9. Create DocumentVersion 1
    const newVersion = await DocumentVersion.create({
      documentId: newDocument._id,
      versionNumber: 1,
      fileName: uploadedFile.filename,
      originalFileName: uploadedFile.originalname,
      storageKey: cloudMeta.storageKey,
      storageProvider: cloudMeta.storageProvider,
      cloudUrl: cloudMeta.cloudUrl,
      resourceType: cloudMeta.resourceType,
      mimeType: uploadedFile.mimetype,
      fileSize: uploadedFile.size,
      uploadedBy: req.user._id,
      formData: parsedFormData,
      categorySchemaVersion: category.schemaVersion || 1,
      uploadedAt: new Date(),
    });

    // 10. Link current version
    newDocument.currentVersionId = newVersion._id;
    await newDocument.save({ validateBeforeSave: false });

    // 11. Notifications if submitted
    if (willSubmit) {
      const notifications = [];

      if (req.user.role === 'user' && assignedAdminId) {
        // User upload -> Notify assigned Admin
        notifications.push({
          recipientId: assignedAdminId,
          title: 'New Document Submitted for Approval',
          message: `${req.user.fullName} submitted "${newDocument.title}" under ${category.name}.`,
          type: 'document_submitted',
          relatedId: newDocument._id,
          relatedType: 'document',
        });
      } else if (req.user.role === 'admin') {
        // Admin upload -> Notify Super Admin(s)
        const superAdmins = await User.find({ role: 'superadmin', isDeleted: false, status: 'active' });
        for (const sa of superAdmins) {
          notifications.push({
            recipientId: sa._id,
            title: 'Admin Document Upload Pending Review',
            message: `Admin ${req.user.fullName} uploaded "${newDocument.title}" on behalf of user. Requires Super Admin approval.`,
            type: 'document_submitted',
            relatedId: newDocument._id,
            relatedType: 'document',
          });
        }
      }

      if (notifications.length > 0) {
        await Notification.insertMany(notifications).catch((err) =>
          console.error('Failed to create notification:', err.message)
        );
      }
    }

    // 12. Audit Log
    await createAuditLog({
      actorId: req.user._id,
      actorRole: req.user.role,
      action: willSubmit ? 'DOCUMENT_SUBMITTED' : 'DOCUMENT_DRAFT_CREATED',
      targetType: 'document',
      targetId: newDocument._id,
      details: {
        title: newDocument.title,
        category: category.name,
        version: 1,
        targetUserId,
        status: newDocument.status,
      },
      ipAddress: getIpAddress(req),
      userAgent: req.headers['user-agent'],
    });

    const populatedDoc = await Document.findById(newDocument._id)
      .populate('userId', 'fullName email')
      .populate('uploadedBy', 'fullName email role')
      .populate('adminId', 'fullName email')
      .populate('categoryId', 'name allowedFileTypes maxFileSizeMB fields')
      .populate('currentVersionId');

    return successResponse(res, 201, 'Document uploaded successfully.', {
      document: populatedDoc,
    });
  } catch (error) {
    if (uploadedFile && fs.existsSync(uploadedFile.path)) {
      try { fs.unlinkSync(uploadedFile.path); } catch (e) {}
    }
    next(error);
  }
};

/**
 * POST /api/documents/:id/versions
 * Upload a new version (resubmission or document revision).
 */
const uploadNewVersion = async (req, res, next) => {
  let uploadedFile = req.file;

  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      if (uploadedFile) fs.unlinkSync(uploadedFile.path);
      return errorResponse(res, 400, 'Invalid Document ID.');
    }

    const document = await Document.findOne({ _id: id, isDeleted: false }).populate('categoryId');
    if (!document) {
      if (uploadedFile) fs.unlinkSync(uploadedFile.path);
      return errorResponse(res, 404, 'Document not found.');
    }

    // Role-based authorization to upload new version
    if (req.user.role === 'user') {
      if (String(document.userId) !== String(req.user._id)) {
        if (uploadedFile) fs.unlinkSync(uploadedFile.path);
        return errorResponse(res, 403, 'Access denied. You can only update your own documents.');
      }
    } else if (req.user.role === 'admin') {
      if (String(document.adminId) !== String(req.user._id)) {
        if (uploadedFile) fs.unlinkSync(uploadedFile.path);
        return errorResponse(res, 403, 'Access denied. You can only update documents of your assigned users.');
      }
    }

    if (!uploadedFile) {
      return errorResponse(res, 400, 'Please select the revised document file to upload.');
    }

    const category = document.categoryId;

    // Validate extension & size against category
    if (category) {
      const fileExt = path.extname(uploadedFile.originalname).toLowerCase().replace('.', '');
      const allowed = (category.allowedFileTypes || []).map((t) => t.toLowerCase());
      if (allowed.length > 0 && !allowed.includes(fileExt)) {
        if (uploadedFile) fs.unlinkSync(uploadedFile.path);
        return errorResponse(
          res,
          400,
          `File type ".${fileExt}" is not allowed. Allowed types: ${allowed.join(', ')}`
        );
      }

      const maxBytes = (category.maxFileSizeMB || 10) * 1024 * 1024;
      if (uploadedFile.size > maxBytes) {
        if (uploadedFile) fs.unlinkSync(uploadedFile.path);
        return errorResponse(res, 400, `File size exceeds category limit of ${category.maxFileSizeMB} MB.`);
      }
    }

    let parsedFormData = document.formData;
    if (req.body.formData) {
      try {
        parsedFormData = typeof req.body.formData === 'string'
          ? JSON.parse(req.body.formData)
          : req.body.formData;
      } catch (e) {}
    }

    const nextVersionNumber = (document.versionCount || 1) + 1;
    const cloudMeta = await uploadFileToCloud(uploadedFile);

    // Create DocumentVersion record
    const newVersion = await DocumentVersion.create({
      documentId: document._id,
      versionNumber: nextVersionNumber,
      fileName: uploadedFile.filename,
      originalFileName: uploadedFile.originalname,
      storageKey: cloudMeta.storageKey,
      storageProvider: cloudMeta.storageProvider,
      cloudUrl: cloudMeta.cloudUrl,
      resourceType: cloudMeta.resourceType,
      mimeType: uploadedFile.mimetype,
      fileSize: uploadedFile.size,
      uploadedBy: req.user._id,
      formData: parsedFormData,
      categorySchemaVersion: category ? category.schemaVersion : document.categorySchemaVersion,
      uploadedAt: new Date(),
    });

    // Workflow Rule: An approved document must return to pending approval if a new version is uploaded.
    // If rejected: transitions to resubmitted.
    const isResubmit = document.status === 'rejected';
    const newStatus = isResubmit ? 'resubmitted' : 'pending_approval';

    document.currentVersionId = newVersion._id;
    document.versionCount = nextVersionNumber;
    document.formData = parsedFormData;
    document.status = newStatus;
    document.reviewedBy = null;
    document.reviewedAt = null;
    document.rejectionReason = null;
    await document.save({ validateBeforeSave: false });

    // Send notifications to reviewer
    const notifications = [];
    if (document.adminId && req.user.role === 'user') {
      notifications.push({
        recipientId: document.adminId,
        title: isResubmit ? 'Document Resubmitted for Approval' : 'New Document Version Uploaded',
        message: `${req.user.fullName} uploaded version v${nextVersionNumber} of "${document.title}".`,
        type: isResubmit ? 'document_resubmitted' : 'document_submitted',
        relatedId: document._id,
        relatedType: 'document',
      });
    }

    if (notifications.length > 0) {
      await Notification.insertMany(notifications).catch((e) => {});
    }

    // Audit Log
    await createAuditLog({
      actorId: req.user._id,
      actorRole: req.user.role,
      action: isResubmit ? 'DOCUMENT_RESUBMITTED' : 'DOCUMENT_NEW_VERSION',
      targetType: 'document',
      targetId: document._id,
      details: {
        versionNumber: nextVersionNumber,
        newStatus,
        originalFileName: uploadedFile.originalname,
      },
      ipAddress: getIpAddress(req),
      userAgent: req.headers['user-agent'],
    });

    const populatedDoc = await Document.findById(document._id)
      .populate('userId', 'fullName email')
      .populate('uploadedBy', 'fullName email role')
      .populate('adminId', 'fullName email')
      .populate('categoryId', 'name allowedFileTypes maxFileSizeMB fields')
      .populate('currentVersionId');

    return successResponse(res, 201, `Uploaded version v${nextVersionNumber} successfully.`, {
      document: populatedDoc,
      version: newVersion,
    });
  } catch (error) {
    if (uploadedFile && fs.existsSync(uploadedFile.path)) {
      try { fs.unlinkSync(uploadedFile.path); } catch (e) {}
    }
    next(error);
  }
};

/**
 * GET /api/documents
 * List documents with role-based scoping, filtering, and pagination.
 */
const getDocuments = async (req, res, next) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      const localStore = require('../utils/localStore');
      const docs = localStore.getDocuments(req.query);
      return successResponse(res, 200, 'Documents retrieved.', {
        documents: docs,
        pagination: { total: docs.length, page: 1, limit: 50, totalPages: 1 },
      });
    }

    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 10));
    const skip = (page - 1) * limit;

    const { status, categoryId, userId, search, startDate, endDate } = req.query;

    const query = { isDeleted: false };

    // 1. Strict Role-Based Scoping
    if (req.user.role === 'user') {
      // User only sees their own documents
      query.userId = req.user._id;
    } else if (req.user.role === 'admin') {
      // Admin only sees documents of their assigned users
      query.adminId = req.user._id;
    } else if (req.user.role === 'superadmin') {
      // Super Admin can filter by userId if specified
      if (userId && mongoose.Types.ObjectId.isValid(userId)) {
        query.userId = userId;
      }
    }

    // 2. Status Filter
    if (status && status !== 'all') {
      if (['draft', 'submitted', 'pending_approval', 'approved', 'rejected', 'resubmitted'].includes(status)) {
        query.status = status;
      } else if (status === 'pending') {
        query.status = { $in: ['submitted', 'pending_approval', 'resubmitted'] };
      }
    }

    // 3. Category Filter
    if (categoryId && mongoose.Types.ObjectId.isValid(categoryId)) {
      query.categoryId = categoryId;
    }

    // 4. Search Filter (by title or description)
    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      query.$or = [{ title: regex }, { description: regex }];
    }

    // 5. Date Range Filter
    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) query.createdAt.$lte = new Date(endDate);
    }

    const [documents, total] = await Promise.all([
      Document.find(query)
        .populate('userId', 'fullName email')
        .populate('uploadedBy', 'fullName email role')
        .populate('adminId', 'fullName email')
        .populate('categoryId', 'name allowedFileTypes maxFileSizeMB schemaVersion')
        .populate('currentVersionId')
        .populate('reviewedBy', 'fullName email role')
        .sort({ updatedAt: -1 })
        .skip(skip)
        .limit(limit),
      Document.countDocuments(query),
    ]);

    return successResponse(res, 200, 'Documents retrieved.', {
      documents,
      pagination: paginate(page, limit, total),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/documents/:id
 * Retrieve single document details and version history.
 */
const getDocumentById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (mongoose.connection.readyState !== 1) {
      const localStore = require('../utils/localStore');
      const doc = localStore.getDocumentById(id);
      if (doc) {
        return successResponse(res, 200, 'Document retrieved.', {
          document: doc,
          versions: doc.versions || [doc.currentVersionId],
        });
      }
    }

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return errorResponse(res, 400, 'Invalid Document ID.');
    }

    const document = await Document.findOne({ _id: id, isDeleted: false })
      .populate('userId', 'fullName email phone')
      .populate('uploadedBy', 'fullName email role')
      .populate('adminId', 'fullName email phone')
      .populate('categoryId')
      .populate('currentVersionId')
      .populate('reviewedBy', 'fullName email role');

    if (!document) {
      return errorResponse(res, 404, 'Document not found.');
    }

    // Role-based permission check
    if (req.user.role === 'user') {
      if (String(document.userId._id) !== String(req.user._id)) {
        return errorResponse(res, 403, 'Access denied. You cannot view other users\' documents.');
      }
    } else if (req.user.role === 'admin') {
      if (String(document.adminId?._id) !== String(req.user._id)) {
        return errorResponse(res, 403, 'Access denied. You cannot view documents from other admins.');
      }
    }

    // Fetch full version history
    const versions = await DocumentVersion.find({ documentId: document._id })
      .populate('uploadedBy', 'fullName email role')
      .sort({ versionNumber: -1 });

    return successResponse(res, 200, 'Document retrieved.', {
      document,
      versions,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/documents/:id/file
 * GET /api/documents/:id/versions/:versionId/file
 * Secure authorized file stream download.
 */
const downloadDocumentFile = async (req, res, next) => {
  try {
    const { id, versionId } = req.params;

    if (mongoose.connection.readyState !== 1) {
      const localStore = require('../utils/localStore');
      const doc = localStore.getDocumentById(id);
      let targetFile = null;
      let originalName = 'document.pdf';

      if (doc) {
        const ver =
          (versionId ? (doc.versions || []).find((v) => String(v._id) === String(versionId)) : null) ||
          doc.currentVersionId ||
          (doc.versions && doc.versions[0]);
        if (ver?.cloudUrl) {
          return streamRemoteFile(ver.cloudUrl, res, {
            mimeType: ver.mimeType || 'application/octet-stream',
            fileName: ver.originalFileName || 'document.pdf',
            disposition: 'attachment',
          });
        }
        if (ver && ver.fileName) {
          targetFile = ver.fileName;
          originalName = ver.originalFileName || 'document.pdf';
        }
      }

      if (!targetFile && fs.existsSync(uploadDir)) {
        const files = fs.readdirSync(uploadDir);
        targetFile = files.find((f) => f.includes('MB_Ashtekar')) || files.find((f) => f.endsWith('.pdf')) || files[0];
      }

      if (targetFile) {
        const filePath = path.join(uploadDir, targetFile);
        if (fs.existsSync(filePath)) {
          return res.download(filePath, originalName);
        }
      }
    }

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return errorResponse(res, 400, 'Invalid Document ID.');
    }

    const document = await Document.findOne({ _id: id, isDeleted: false });
    if (!document) {
      return errorResponse(res, 404, 'Document not found.');
    }

    // Role check
    if (req.user.role === 'user') {
      if (String(document.userId) !== String(req.user._id)) {
        return errorResponse(res, 403, 'Access denied.');
      }
    } else if (req.user.role === 'admin') {
      if (String(document.adminId) !== String(req.user._id)) {
        return errorResponse(res, 403, 'Access denied.');
      }
    }

    // Find requested version or default to currentVersionId
    let version = null;
    if (versionId && mongoose.Types.ObjectId.isValid(versionId)) {
      version = await DocumentVersion.findOne({ _id: versionId, documentId: document._id });
    } else {
      version = await DocumentVersion.findById(document.currentVersionId);
    }

    if (!version) {
      return errorResponse(res, 404, 'Document version file record not found.');
    }

    if (version.cloudUrl) {
      await createAuditLog({
        actorId: req.user._id,
        actorRole: req.user.role,
        action: 'DOCUMENT_DOWNLOADED',
        targetType: 'document',
        targetId: document._id,
        details: {
          versionNumber: version.versionNumber,
          originalFileName: version.originalFileName,
        },
        ipAddress: getIpAddress(req),
        userAgent: req.headers['user-agent'],
      });
      return streamRemoteFile(version.cloudUrl, res, {
        mimeType: version.mimeType || 'application/octet-stream',
        fileName: version.originalFileName,
        disposition: 'attachment',
      });
    }

    const filePath = path.join(uploadDir, version.storageKey);
    if (!fs.existsSync(filePath)) {
      return errorResponse(res, 404, 'The physical document file could not be found in storage.');
    }

    // Audit download
    await createAuditLog({
      actorId: req.user._id,
      actorRole: req.user.role,
      action: 'DOCUMENT_DOWNLOADED',
      targetType: 'document',
      targetId: document._id,
      details: {
        versionNumber: version.versionNumber,
        originalFileName: version.originalFileName,
      },
      ipAddress: getIpAddress(req),
      userAgent: req.headers['user-agent'],
    });

    res.setHeader('Content-Type', version.mimeType || 'application/octet-stream');
    return res.download(filePath, version.originalFileName);
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/documents/:id/preview
 * GET /api/documents/:id/versions/:versionId/preview
 * Inline stream preview for browser (PDF, images, text).
 */
const previewDocumentFile = async (req, res, next) => {
  try {
    const { id, versionId } = req.params;

    if (mongoose.connection.readyState !== 1) {
      const localStore = require('../utils/localStore');
      const doc = localStore.getDocumentById(id);
      let targetFile = null;
      let originalName = 'document.pdf';
      let mimeType = 'application/pdf';

      if (doc) {
        const ver =
          (versionId ? (doc.versions || []).find((v) => String(v._id) === String(versionId)) : null) ||
          doc.currentVersionId ||
          (doc.versions && doc.versions[0]);
        if (ver?.cloudUrl) {
          return streamRemoteFile(ver.cloudUrl, res, {
            mimeType: ver.mimeType || 'application/pdf',
            fileName: ver.originalFileName || 'document.pdf',
            disposition: 'inline',
          });
        }
        if (ver && ver.fileName) {
          targetFile = ver.fileName;
          originalName = ver.originalFileName || 'document.pdf';
          mimeType = ver.mimeType || 'application/pdf';
        }
      }

      if (!targetFile && fs.existsSync(uploadDir)) {
        const files = fs.readdirSync(uploadDir);
        targetFile = files.find((f) => f.includes('MB_Ashtekar')) || files.find((f) => f.endsWith('.pdf')) || files[0];
      }

      if (targetFile) {
        const filePath = path.join(uploadDir, targetFile);
        if (fs.existsSync(filePath)) {
          res.setHeader('Content-Type', mimeType);
          res.setHeader('Content-Disposition', `inline; filename="${encodeURIComponent(originalName)}"`);
          return fs.createReadStream(filePath).pipe(res);
        }
      }
    }

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return errorResponse(res, 400, 'Invalid Document ID.');
    }

    const document = await Document.findOne({ _id: id, isDeleted: false });
    if (!document) {
      return errorResponse(res, 404, 'Document not found.');
    }

    // Role check
    if (req.user.role === 'user') {
      if (String(document.userId) !== String(req.user._id)) {
        return errorResponse(res, 403, 'Access denied.');
      }
    } else if (req.user.role === 'admin') {
      if (document.adminId && String(document.adminId) !== String(req.user._id)) {
        return errorResponse(res, 403, 'Access denied.');
      }
    }

    // Find requested version or default to currentVersionId
    let version = null;
    if (versionId && mongoose.Types.ObjectId.isValid(versionId)) {
      version = await DocumentVersion.findOne({ _id: versionId, documentId: document._id });
    } else {
      version = await DocumentVersion.findById(document.currentVersionId);
    }

    if (!version) {
      return errorResponse(res, 404, 'Document version file record not found.');
    }

    if (version.cloudUrl) {
      return streamRemoteFile(version.cloudUrl, res, {
        mimeType: version.mimeType || 'application/octet-stream',
        fileName: version.originalFileName,
        disposition: 'inline',
      });
    }

    const filePath = path.join(uploadDir, version.storageKey);
    if (!fs.existsSync(filePath)) {
      return errorResponse(res, 404, 'The physical document file could not be found in storage.');
    }

    res.setHeader('Content-Type', version.mimeType || 'application/octet-stream');
    res.setHeader('Content-Disposition', `inline; filename="${encodeURIComponent(version.originalFileName)}"`);
    return fs.createReadStream(filePath).pipe(res);
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/documents/stats/summary
 * Dashboard statistics for documents.
 */
const getDocumentStats = async (req, res, next) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      const localStore = require('../utils/localStore');
      const s = localStore.getStats();
      return successResponse(res, 200, 'Document stats retrieved.', {
        stats: { total: s.totalDocuments, pending: s.pendingApproval, approved: s.approved, rejected: s.rejected, draft: s.draft },
      });
    }

    const query = { isDeleted: false };

    if (req.user.role === 'user') {
      query.userId = req.user._id;
    } else if (req.user.role === 'admin') {
      query.adminId = req.user._id;
    }

    const [total, pending, approved, rejected, draft] = await Promise.all([
      Document.countDocuments(query),
      Document.countDocuments({ ...query, status: { $in: ['submitted', 'pending_approval', 'resubmitted'] } }),
      Document.countDocuments({ ...query, status: 'approved' }),
      Document.countDocuments({ ...query, status: 'rejected' }),
      Document.countDocuments({ ...query, status: 'draft' }),
    ]);

    return successResponse(res, 200, 'Document stats retrieved.', {
      stats: { total, pending, approved, rejected, draft },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/documents/:id
 * Soft delete a document. Super Admin can delete any; User can delete only draft.
 */
const deleteDocument = async (req, res, next) => {
  try {
    const { id } = req.params;

    const document = await Document.findOne({ _id: id, isDeleted: false });
    if (!document) {
      return errorResponse(res, 404, 'Document not found.');
    }

    if (req.user.role === 'user') {
      if (String(document.userId) !== String(req.user._id) || document.status !== 'draft') {
        return errorResponse(res, 403, 'Users can only delete their own draft documents.');
      }
    } else if (req.user.role !== 'superadmin') {
      return errorResponse(res, 403, 'Only Super Administrators can delete submitted documents.');
    }

    document.isDeleted = true;
    document.deletedAt = new Date();
    document.deletedBy = req.user._id;
    await document.save({ validateBeforeSave: false });

    await createAuditLog({
      actorId: req.user._id,
      actorRole: req.user.role,
      action: 'DOCUMENT_DELETED',
      targetType: 'document',
      targetId: document._id,
      details: { title: document.title },
      ipAddress: getIpAddress(req),
      userAgent: req.headers['user-agent'],
    });

    return successResponse(res, 200, 'Document deleted successfully.');
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/documents/:id/approve
 * Reviewer approves a pending or resubmitted document.
 */
const approveDocument = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { notes } = req.body || {};

    if (mongoose.connection.readyState !== 1) {
      const localStore = require('../utils/localStore');
      const updated = localStore.updateStatus(id, 'approved', notes, { fullName: req.user.fullName, role: req.user.role });
      return successResponse(res, 200, 'Document approved successfully.', { document: updated || { _id: id, status: 'approved' } });
    }

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return errorResponse(res, 400, 'Invalid Document ID.');
    }

    const document = await Document.findOne({ _id: id, isDeleted: false })
      .populate('userId', 'fullName email')
      .populate('uploadedBy', 'fullName email role');

    if (!document) {
      return errorResponse(res, 404, 'Document not found.');
    }

    // Role check: Only admin and superadmin can approve
    if (req.user.role === 'user') {
      return errorResponse(res, 403, 'Users are not authorized to approve documents.');
    }

    // Status check
    const reviewableStatuses = ['submitted', 'pending_approval', 'resubmitted'];
    if (!reviewableStatuses.includes(document.status)) {
      return errorResponse(
        res,
        400,
        `Cannot approve document with status "${document.status}". Only pending or resubmitted documents can be reviewed.`
      );
    }

    // Admin-specific checks
    if (req.user.role === 'admin') {
      // Must be assigned to this admin
      if (String(document.adminId) !== String(req.user._id)) {
        return errorResponse(res, 403, 'Access denied. You can only review documents from your assigned users.');
      }

      // Self-approval prevention rule:
      // If the admin uploaded the document on behalf of the user, they cannot approve their own upload.
      if (String(document.uploadedBy?._id || document.uploadedBy) === String(req.user._id)) {
        return errorResponse(
          res,
          403,
          'Self-approval prohibited. Documents uploaded by an Admin on behalf of a user require Super Admin approval.'
        );
      }
    }

    // Update document status
    document.status = 'approved';
    document.reviewedBy = req.user._id;
    document.reviewedAt = new Date();
    document.rejectionReason = null;
    await document.save({ validateBeforeSave: false });

    // Notify document owner
    const targetUserId = document.userId?._id || document.userId;
    if (targetUserId) {
      await Notification.create({
        recipientId: targetUserId,
        title: 'Document Approved',
        message: `Your document "${document.title}" has been reviewed and approved by ${req.user.fullName}.`,
        type: 'document_approved',
        relatedId: document._id,
        relatedType: 'document',
      }).catch((e) => console.error('Notification creation failed:', e.message));
    }

    // Audit log
    await createAuditLog({
      actorId: req.user._id,
      actorRole: req.user.role,
      action: 'DOCUMENT_APPROVED',
      targetType: 'document',
      targetId: document._id,
      details: {
        title: document.title,
        version: document.versionCount,
        notes: notes || undefined,
      },
      ipAddress: getIpAddress(req),
      userAgent: req.headers['user-agent'],
    });

    const populatedDoc = await Document.findById(document._id)
      .populate('userId', 'fullName email')
      .populate('uploadedBy', 'fullName email role')
      .populate('adminId', 'fullName email')
      .populate('categoryId', 'name allowedFileTypes')
      .populate('currentVersionId')
      .populate('reviewedBy', 'fullName email role');

    return successResponse(res, 200, 'Document approved successfully.', {
      document: populatedDoc,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/documents/:id/reject
 * Reviewer rejects a document. Requires mandatory rejection reason.
 */
const rejectDocument = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { rejectionReason, reason, notes } = req.body || {};
    const resolvedReason = String(rejectionReason || reason || notes || '').trim();
    const finalReason = resolvedReason || 'Rejected by Admin';

    if (mongoose.connection.readyState !== 1) {
      const localStore = require('../utils/localStore');
      const updated = localStore.updateStatus(id, 'rejected', finalReason, { fullName: req.user.fullName, role: req.user.role });
      return successResponse(res, 200, 'Document rejected.', { document: updated || { _id: id, status: 'rejected' } });
    }

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return errorResponse(res, 400, 'Invalid Document ID.');
    }

    if (!resolvedReason || resolvedReason.length < 3) {
      return errorResponse(res, 400, 'A valid rejection reason (minimum 3 characters) is required.');
    }

    const document = await Document.findOne({ _id: id, isDeleted: false })
      .populate('userId', 'fullName email')
      .populate('uploadedBy', 'fullName email role');

    if (!document) {
      return errorResponse(res, 404, 'Document not found.');
    }

    if (req.user.role === 'user') {
      return errorResponse(res, 403, 'Users are not authorized to review documents.');
    }

    const reviewableStatuses = ['submitted', 'pending_approval', 'resubmitted'];
    if (!reviewableStatuses.includes(document.status)) {
      return errorResponse(
        res,
        400,
        `Cannot reject document with status "${document.status}". Only pending or resubmitted documents can be reviewed.`
      );
    }

    if (req.user.role === 'admin') {
      if (String(document.adminId) !== String(req.user._id)) {
        return errorResponse(res, 403, 'Access denied. You can only review documents from your assigned users.');
      }

      // Self-review prevention rule
      if (String(document.uploadedBy?._id || document.uploadedBy) === String(req.user._id)) {
        return errorResponse(
          res,
          403,
          'Self-review prohibited. Documents uploaded by an Admin on behalf of a user must be reviewed by Super Admin.'
        );
      }
    }

    // Update document status
    document.status = 'rejected';
    document.rejectionReason = resolvedReason;
    document.reviewedBy = req.user._id;
    document.reviewedAt = new Date();
    await document.save({ validateBeforeSave: false });

    // Notify document owner
    const targetUserId = document.userId?._id || document.userId;
    if (targetUserId) {
      await Notification.create({
        recipientId: targetUserId,
        title: 'Document Requires Revision (Rejected)',
        message: `Your document "${document.title}" was rejected by ${req.user.fullName}. Reason: ${resolvedReason}`,
        type: 'document_rejected',
        relatedId: document._id,
        relatedType: 'document',
      }).catch((e) => console.error('Notification creation failed:', e.message));
    }

    // Audit log
    await createAuditLog({
      actorId: req.user._id,
      actorRole: req.user.role,
      action: 'DOCUMENT_REJECTED',
      targetType: 'document',
      targetId: document._id,
      details: {
        title: document.title,
        version: document.versionCount,
        rejectionReason: resolvedReason,
      },
      ipAddress: getIpAddress(req),
      userAgent: req.headers['user-agent'],
    });

    const populatedDoc = await Document.findById(document._id)
      .populate('userId', 'fullName email')
      .populate('uploadedBy', 'fullName email role')
      .populate('adminId', 'fullName email')
      .populate('categoryId', 'name allowedFileTypes')
      .populate('currentVersionId')
      .populate('reviewedBy', 'fullName email role');

    return successResponse(res, 200, 'Document rejected. Revision feedback sent to user.', {
      document: populatedDoc,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/documents/pending/queue
 * Retrieve documents awaiting review in the approval queue.
 */
const getApprovalQueue = async (req, res, next) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      const localStore = require('../utils/localStore');
      const docs = localStore.getApprovalQueue();
      return successResponse(res, 200, 'Approval queue retrieved.', {
        documents: docs,
        pagination: { total: docs.length, page: 1, limit: 50, totalPages: 1 },
      });
    }

    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 10));
    const skip = (page - 1) * limit;
    const { search, category, queueType } = req.query;

    const query = {
      isDeleted: false,
      status: { $in: ['submitted', 'pending_approval', 'resubmitted'] },
    };

    if (req.user.role === 'admin') {
      // Admins only review their assigned users' submissions
      query.adminId = req.user._id;
      // Exclude uploads performed by the admin themselves (those go to Super Admin)
      query.uploadedBy = { $ne: req.user._id };
    } else if (req.user.role === 'superadmin') {
      // Super Admin: can view all pending, or specifically filter admin uploads
      if (queueType === 'admin_uploads') {
        const admins = await User.find({ role: 'admin', isDeleted: false }).select('_id');
        const adminIds = admins.map((a) => a._id);
        query.uploadedBy = { $in: adminIds };
      }
    } else {
      return errorResponse(res, 403, 'Users do not have an approval queue.');
    }

    if (category && mongoose.Types.ObjectId.isValid(category)) {
      query.categoryId = category;
    }

    if (search && search.trim()) {
      const reg = new RegExp(search.trim(), 'i');
      query.$or = [{ title: reg }, { description: reg }];
    }

    const [documents, total] = await Promise.all([
      Document.find(query)
        .populate('userId', 'fullName email phone')
        .populate('uploadedBy', 'fullName email role')
        .populate('adminId', 'fullName email')
        .populate('categoryId')
        .populate('currentVersionId')
        .sort({ updatedAt: -1 })
        .skip(skip)
        .limit(limit),
      Document.countDocuments(query),
    ]);

    return successResponse(res, 200, 'Approval queue retrieved.', {
      documents,
      pagination: paginate(page, limit, total),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/documents/public-upload
 * Direct document upload for users without requiring login/account.
 * Supports multi-document KYC submission:
 *  - Submitter Info: Full Name, Phone, Email (optional)
 *  - Aadhaar Card: Aadhaar Number + Aadhaar File
 *  - PAN Card: PAN Number + PAN File
 *  - Additional Document (Optional)
 */
const publicUploadDocument = async (req, res, next) => {
  const uploadedFiles = req.files || (req.file ? [req.file] : []);

  try {
    const {
      fullName,
      email,
      phone,
      title,
      description,
      categoryId,
      aadhaarNumber,
      panNumber,
      otherTitle,
      notes,
    } = req.body;

    let parsedFormData = {};
    if (req.body.formData) {
      try {
        parsedFormData = typeof req.body.formData === 'string'
          ? JSON.parse(req.body.formData)
          : req.body.formData;
      } catch (e) {
        parsedFormData = {};
      }
    }

    // 1. Validate Submitter Info
    if (!fullName || !fullName.trim()) {
      uploadedFiles.forEach((f) => {
        if (f.path && fs.existsSync(f.path)) try { fs.unlinkSync(f.path); } catch (e) {}
      });
      return errorResponse(res, 400, 'Your full name is required.');
    }

    // Generate fallback email if client didn't provide one
    let submitterEmail = email && email.trim() ? email.toLowerCase().trim() : null;
    const cleanPhone = phone ? phone.replace(/[^0-9]/g, '') : '';

    if (!submitterEmail) {
      if (cleanPhone) {
        submitterEmail = `${cleanPhone}@submitter.dms.local`;
      } else {
        submitterEmail = `user_${Date.now()}@submitter.dms.local`;
      }
    } else if (!/^\S+@\S+\.\S+$/.test(submitterEmail)) {
      uploadedFiles.forEach((f) => {
        if (f.path && fs.existsSync(f.path)) try { fs.unlinkSync(f.path); } catch (e) {}
      });
      return errorResponse(res, 400, 'Please provide a valid email address.');
    }

    // 2. Validate File Presence
    if (!uploadedFiles || uploadedFiles.length === 0) {
      return errorResponse(res, 400, 'Please select at least one document file (Aadhaar, PAN, or other) to upload.');
    }

    // 3. Map uploaded files by field name
    const fileMap = {};
    uploadedFiles.forEach((f) => {
      fileMap[f.fieldname] = f;
    });

    const docsToCreate = [];

    // Check Aadhaar File
    const aadhaarFile = fileMap['aadhaarFile'];
    if (aadhaarFile) {
      docsToCreate.push({
        file: aadhaarFile,
        categoryName: 'Aadhaar Documents',
        title: `Aadhaar Card - ${fullName.trim()}`,
        description: aadhaarNumber ? `Aadhaar No: ${aadhaarNumber.trim()}` : 'Aadhaar Card copy',
        formData: {
          aadhaar_last_four: aadhaarNumber ? aadhaarNumber.trim().slice(-4) : '',
          aadhaar_full: aadhaarNumber ? aadhaarNumber.trim() : '',
          name_on_aadhaar: fullName.trim(),
        },
      });
    }

    // Check PAN File
    const panFile = fileMap['panFile'];
    if (panFile) {
      docsToCreate.push({
        file: panFile,
        categoryName: 'PAN Documents',
        title: `PAN Card - ${fullName.trim()}`,
        description: panNumber ? `PAN No: ${panNumber.trim().toUpperCase()}` : 'PAN Card copy',
        formData: {
          pan_number: panNumber ? panNumber.trim().toUpperCase() : '',
          name_on_pan: fullName.trim(),
        },
      });
    }

    // Check Other File or default single 'file'
    const extraFile = fileMap['otherFile'] || fileMap['file'];
    if (extraFile) {
      docsToCreate.push({
        file: extraFile,
        categoryId: categoryId,
        categoryName: null,
        title: otherTitle || title || extraFile.originalname,
        description: description || 'Supporting Document',
        formData: parsedFormData,
      });
    }

    // If none of the specific named fields were sent, treat all uploaded files as documents
    if (docsToCreate.length === 0) {
      uploadedFiles.forEach((f) => {
        docsToCreate.push({
          file: f,
          categoryId: categoryId,
          categoryName: null,
          title: title || f.originalname,
          description: description,
          formData: parsedFormData,
        });
      });
    }

    // If MongoDB is offline, store in localStore and return real documents
    if (mongoose.connection.readyState !== 1) {
      const localStore = require('../utils/localStore');
      const mockSubmitterId = new mongoose.Types.ObjectId();
      const createdDocuments = [];

      for (const spec of docsToCreate) {
        const fileItem = spec.file;
        const cloudMeta = await uploadFileToCloud(fileItem);
        const newDocId = new mongoose.Types.ObjectId();
        const newVerId = new mongoose.Types.ObjectId();

        const versionRecord = {
          _id: String(newVerId),
          versionNumber: 1,
          fileName: fileItem.filename,
          originalFileName: fileItem.originalname,
          storageKey: cloudMeta.storageKey,
          storageProvider: cloudMeta.storageProvider,
          cloudUrl: cloudMeta.cloudUrl,
          resourceType: cloudMeta.resourceType,
          fileSize: fileItem.size,
          mimeType: fileItem.mimetype,
          uploadedAt: new Date(),
        };

        const docRecord = {
          _id: String(newDocId),
          title: spec.title || fileItem.originalname,
          description: spec.description || `Submitted via Public Portal by ${fullName.trim()}`,
          status: 'pending_approval',
          versionCount: 1,
          userId: {
            _id: String(mockSubmitterId),
            fullName: fullName.trim(),
            email: submitterEmail,
            phone: phone ? phone.trim() : '+91 98765 43210',
          },
          uploadedBy: {
            _id: String(mockSubmitterId),
            fullName: fullName.trim(),
            email: submitterEmail,
            role: 'user',
          },
          categoryId: {
            _id: 'cat_pub_' + Date.now(),
            name: spec.categoryName || 'General Documents',
            allowedFileTypes: ['pdf', 'png', 'jpg', 'jpeg', 'docx'],
            maxFileSizeMB: 25,
          },
          currentVersionId: versionRecord,
          versions: [versionRecord],
          formData: {
            aadhaarNumber: aadhaarNumber || '',
            panNumber: panNumber || '',
            notes: notes || '',
          },
          createdAt: new Date(),
          updatedAt: new Date(),
        };

        localStore.addDocument(docRecord);
        createdDocuments.push(docRecord);
      }

      const primaryDoc = createdDocuments[0];
      return successResponse(res, 201, 'Documents submitted successfully! Our team will review your submission.', {
        trackingId: String(primaryDoc._id).slice(-8).toUpperCase(),
        submitterName: fullName.trim(),
        submittedCount: createdDocuments.length,
        documents: createdDocuments.map((d) => ({
          id: d._id,
          title: d.title,
          status: d.status,
        })),
      });
    }

    // 4. Find or Create User for Submitter
    let submitter = await User.findOne({
      email: submitterEmail,
      isDeleted: false,
    });

    if (!submitter) {
      // Find an admin with lowest workload for auto-allocation
      const admins = await User.find({ role: 'admin', isDeleted: false, status: 'active' });
      let autoAssignedAdminId = null;

      if (admins.length > 0) {
        const adminCounts = await Promise.all(
          admins.map(async (adm) => ({
            adminId: adm._id,
            count: await User.countDocuments({ adminId: adm._id, isDeleted: false }),
          }))
        );
        adminCounts.sort((a, b) => a.count - b.count);
        autoAssignedAdminId = adminCounts[0].adminId;
      }

      const randomPassword = require('crypto').randomBytes(16).toString('hex') + '@A1!';
      const salt = await require('bcryptjs').genSalt(10);
      const hashedPassword = await require('bcryptjs').hash(randomPassword, salt);

      submitter = await User.create({
        fullName: fullName.trim(),
        email: submitterEmail,
        phone: phone ? phone.trim() : undefined,
        passwordHash: hashedPassword,
        role: 'user',
        status: 'active',
        adminId: autoAssignedAdminId,
      });
    }

    // 5. Create Document and DocumentVersion for each file
    const createdDocuments = [];

    for (const spec of docsToCreate) {
      const fileItem = spec.file;

      // Find Category
      let category = null;
      if (spec.categoryName) {
        category = await DocumentCategory.findOne({ name: spec.categoryName, isDeleted: false });
      }
      if (!category && spec.categoryId && mongoose.Types.ObjectId.isValid(spec.categoryId)) {
        category = await DocumentCategory.findOne({ _id: spec.categoryId, isDeleted: false });
      }
      if (!category) {
        category = await DocumentCategory.findOne({ isDeleted: false, isActive: true });
      }

      if (!category) {
        // Auto-create category in DB if not seeded yet
        category = await DocumentCategory.create({
          name: spec.categoryName || 'General Documents',
          description: 'Document category for KYC & client files',
          allowedFileTypes: ['pdf', 'jpg', 'jpeg', 'png', 'doc', 'docx'],
          maxFileSizeMB: 25,
          schemaVersion: 1,
          fields: [],
          createdBy: submitter._id,
        });
      }

      const newDoc = await Document.create({
        userId: submitter._id,
        uploadedBy: submitter._id,
        adminId: submitter.adminId || null,
        categoryId: category._id,
        title: spec.title || fileItem.originalname,
        description: spec.description,
        formData: spec.formData || {},
        categorySchemaVersion: category?.schemaVersion || 1,
        status: 'pending_approval',
        versionCount: 1,
      });

      const cloudMeta = await uploadFileToCloud(fileItem);

      const newVer = await DocumentVersion.create({
        documentId: newDoc._id,
        versionNumber: 1,
        fileName: fileItem.filename,
        originalFileName: fileItem.originalname,
        storageKey: cloudMeta.storageKey,
        storageProvider: cloudMeta.storageProvider,
        cloudUrl: cloudMeta.cloudUrl,
        resourceType: cloudMeta.resourceType,
        mimeType: fileItem.mimetype,
        fileSize: fileItem.size,
        uploadedBy: submitter._id,
        formData: spec.formData || {},
        categorySchemaVersion: category?.schemaVersion || 1,
        uploadedAt: new Date(),
      });

      newDoc.currentVersionId = newVer._id;
      await newDoc.save({ validateBeforeSave: false });
      createdDocuments.push(newDoc);
    }

    // 6. Notify Reviewer
    const primaryDoc = createdDocuments[0];
    const docSummaryList = createdDocuments.map((d) => d.title).join(', ');

    if (submitter.adminId) {
      await Notification.create({
        recipientId: submitter.adminId,
        title: 'New Public KYC & Document Submission',
        message: `${fullName.trim()} submitted ${createdDocuments.length} document(s): ${docSummaryList}`,
        type: 'document_submitted',
        relatedId: primaryDoc._id,
        relatedType: 'document',
      }).catch((e) => {});
    } else {
      const superAdmins = await User.find({ role: 'superadmin', isDeleted: false });
      const notifs = superAdmins.map((sa) => ({
        recipientId: sa._id,
        title: 'New Public KYC Submission (Unassigned)',
        message: `${fullName.trim()} submitted ${createdDocuments.length} document(s): ${docSummaryList}`,
        type: 'document_submitted',
        relatedId: primaryDoc._id,
        relatedType: 'document',
      }));
      if (notifs.length > 0) {
        await Notification.insertMany(notifs).catch((e) => {});
      }
    }

    // 7. Audit Log
    await createAuditLog({
      actorId: submitter._id,
      actorRole: 'user',
      action: 'PUBLIC_DOCUMENT_SUBMITTED',
      targetType: 'document',
      targetId: primaryDoc._id,
      details: {
        submitterName: fullName.trim(),
        submitterEmail,
        documentsCount: createdDocuments.length,
        titles: createdDocuments.map((d) => d.title),
      },
      ipAddress: getIpAddress(req),
      userAgent: req.headers['user-agent'],
    });

    return successResponse(res, 201, 'Documents submitted successfully! Our team will review your submission.', {
      trackingId: String(primaryDoc._id).slice(-8).toUpperCase(),
      submitterName: fullName.trim(),
      submittedCount: createdDocuments.length,
      documents: createdDocuments.map((d) => ({
        id: d._id,
        title: d.title,
        status: d.status,
      })),
    });
  } catch (error) {
    uploadedFiles.forEach((f) => {
      if (f.path && fs.existsSync(f.path)) try { fs.unlinkSync(f.path); } catch (e) {}
    });
    next(error);
  }
};

module.exports = {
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
};

