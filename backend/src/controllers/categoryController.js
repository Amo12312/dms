'use strict';

const mongoose = require('mongoose');
const DocumentCategory = require('../models/DocumentCategory');
const Document = require('../models/Document');
const { successResponse, errorResponse, paginate } = require('../utils/helpers');
const { createAuditLog, getIpAddress } = require('../utils/auditLogger');

/**
 * Helper to slugify a field label into a valid fieldKey
 */
const slugifyKey = (label) => {
  return label
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
};

/**
 * Standard default categories for seeding
 */
const DEFAULT_CATEGORIES = [
  {
    name: 'Business Registration',
    description: 'Company incorporation certificate, MOA, AOA, and trade licenses.',
    allowedFileTypes: ['pdf', 'jpg', 'jpeg', 'png'],
    maxFileSizeMB: 15,
    fields: [
      { fieldKey: 'registration_number', label: 'Registration / CIN Number', fieldType: 'text', isRequired: true, placeholder: 'e.g. U74999MH2021PTC123456', order: 1 },
      { fieldKey: 'entity_type', label: 'Entity Type', fieldType: 'dropdown', isRequired: true, options: ['Private Limited', 'Public Limited', 'LLP', 'Partnership', 'Proprietorship', 'Trust / NGO'], order: 2 },
      { fieldKey: 'incorporation_date', label: 'Date of Incorporation', fieldType: 'date', isRequired: true, order: 3 },
      { fieldKey: 'registered_state', label: 'Registered State', fieldType: 'text', isRequired: true, placeholder: 'e.g. Maharashtra', order: 4 },
      { fieldKey: 'registered_address', label: 'Registered Address', fieldType: 'textarea', isRequired: false, placeholder: 'Full registered office address', order: 5 },
    ],
  },
  {
    name: 'GST Documents',
    description: 'GST registration certificate, filing acknowledgements, and returns.',
    allowedFileTypes: ['pdf', 'jpg', 'jpeg', 'png'],
    maxFileSizeMB: 10,
    fields: [
      { fieldKey: 'gstin', label: 'GSTIN (GST Number)', fieldType: 'text', isRequired: true, placeholder: '15-digit GSTIN (e.g. 27AAAAA0000A1Z5)', order: 1 },
      { fieldKey: 'trade_name', label: 'Trade Name', fieldType: 'text', isRequired: true, placeholder: 'As registered in GST portal', order: 2 },
      { fieldKey: 'return_type', label: 'Document Type', fieldType: 'dropdown', isRequired: true, options: ['Registration Certificate (REG-06)', 'GSTR-1 Return', 'GSTR-3B Return', 'Annual Return (GSTR-9)', 'Other'], order: 3 },
      { fieldKey: 'financial_year', label: 'Financial Year', fieldType: 'dropdown', isRequired: true, options: ['2026-2027', '2025-2026', '2024-2025', '2023-2024'], order: 4 },
      { fieldKey: 'composition_scheme', label: 'Composition Scheme Registered', fieldType: 'checkbox', isRequired: false, order: 5 },
    ],
  },
  {
    name: 'PAN Documents',
    description: 'Permanent Account Number verification card and documents.',
    allowedFileTypes: ['pdf', 'jpg', 'jpeg', 'png'],
    maxFileSizeMB: 5,
    fields: [
      { fieldKey: 'pan_number', label: 'PAN Card Number', fieldType: 'text', isRequired: true, placeholder: '10-character PAN (e.g. ABCDE1234F)', order: 1 },
      { fieldKey: 'name_on_pan', label: 'Full Name on PAN Card', fieldType: 'text', isRequired: true, placeholder: 'Exact legal name', order: 2 },
      { fieldKey: 'date_of_birth', label: 'Date of Birth / Incorporation', fieldType: 'date', isRequired: true, order: 3 },
      { fieldKey: 'father_name', label: "Father's Name (if individual)", fieldType: 'text', isRequired: false, placeholder: 'As mentioned on card', order: 4 },
    ],
  },
  {
    name: 'Aadhaar Documents',
    description: 'Identity proof via Aadhaar card or letter.',
    allowedFileTypes: ['pdf', 'jpg', 'jpeg', 'png'],
    maxFileSizeMB: 5,
    fields: [
      { fieldKey: 'aadhaar_last_four', label: 'Aadhaar Number (Last 4 Digits)', fieldType: 'text', isRequired: true, placeholder: 'e.g. 1234', order: 1 },
      { fieldKey: 'name_on_aadhaar', label: 'Full Name on Aadhaar', fieldType: 'text', isRequired: true, placeholder: 'Exact name as printed', order: 2 },
      { fieldKey: 'gender', label: 'Gender', fieldType: 'dropdown', isRequired: true, options: ['Male', 'Female', 'Other'], order: 3 },
      { fieldKey: 'date_of_birth', label: 'Date of Birth', fieldType: 'date', isRequired: true, order: 4 },
    ],
  },
  {
    name: 'Invoices & Billing',
    description: 'Vendor invoices, purchase orders, sales bills, and payment vouchers.',
    allowedFileTypes: ['pdf', 'jpg', 'jpeg', 'png', 'doc', 'docx'],
    maxFileSizeMB: 20,
    fields: [
      { fieldKey: 'invoice_number', label: 'Invoice Number', fieldType: 'text', isRequired: true, placeholder: 'e.g. INV-2026-001', order: 1 },
      { fieldKey: 'invoice_date', label: 'Invoice Date', fieldType: 'date', isRequired: true, order: 2 },
      { fieldKey: 'vendor_name', label: 'Vendor / Issuer Name', fieldType: 'text', isRequired: true, placeholder: 'Company or person name', order: 3 },
      { fieldKey: 'total_amount', label: 'Total Amount', fieldType: 'number', isRequired: true, placeholder: '0.00', order: 4 },
      { fieldKey: 'currency', label: 'Currency', fieldType: 'dropdown', isRequired: true, options: ['INR (₹)', 'USD ($)', 'EUR (€)', 'GBP (£)'], order: 5 },
      { fieldKey: 'notes', label: 'Additional Remarks', fieldType: 'textarea', isRequired: false, placeholder: 'Any billing notes or reference numbers', order: 6 },
    ],
  },
  {
    name: 'Agreements & Contracts',
    description: 'Service level agreements, NDAs, lease deeds, and employment contracts.',
    allowedFileTypes: ['pdf', 'doc', 'docx'],
    maxFileSizeMB: 25,
    fields: [
      { fieldKey: 'agreement_title', label: 'Agreement Title', fieldType: 'text', isRequired: true, placeholder: 'e.g. Non-Disclosure Agreement', order: 1 },
      { fieldKey: 'first_party', label: 'First Party (Party A)', fieldType: 'text', isRequired: true, placeholder: 'Legal entity or individual name', order: 2 },
      { fieldKey: 'second_party', label: 'Second Party (Party B)', fieldType: 'text', isRequired: true, placeholder: 'Legal entity or individual name', order: 3 },
      { fieldKey: 'effective_date', label: 'Effective Date', fieldType: 'date', isRequired: true, order: 4 },
      { fieldKey: 'expiry_date', label: 'Expiry / Renewal Date', fieldType: 'date', isRequired: false, order: 5 },
      { fieldKey: 'confidentiality_clause', label: 'Contains Confidentiality / NDA Clause', fieldType: 'checkbox', isRequired: false, order: 6 },
    ],
  },
];

/**
 * POST /api/categories
 * Super Admin only: Create a new document category with dynamic fields.
 */
const createCategory = async (req, res, next) => {
  try {
    const { name, description, fields, allowedFileTypes, maxFileSizeMB, isActive } = req.body;

    if (!name || typeof name !== 'string' || !name.trim()) {
      return errorResponse(res, 400, 'Category name is required.');
    }

    // Check duplicate
    const existing = await DocumentCategory.findOne({
      name: name.trim(),
      isDeleted: false,
    });
    if (existing) {
      return errorResponse(res, 409, 'A category with this name already exists.');
    }

    // Process & sanitize fields
    const formattedFields = [];
    if (Array.isArray(fields)) {
      for (let i = 0; i < fields.length; i++) {
        const f = fields[i];
        if (!f.label || typeof f.label !== 'string' || !f.label.trim()) {
          return errorResponse(res, 400, `Field at position ${i + 1} requires a valid label.`);
        }

        const validTypes = ['text', 'number', 'email', 'phone', 'date', 'dropdown', 'textarea', 'checkbox'];
        if (!validTypes.includes(f.fieldType)) {
          return errorResponse(res, 400, `Field "${f.label}" has invalid fieldType: ${f.fieldType}`);
        }

        if (f.fieldType === 'dropdown' && (!Array.isArray(f.options) || f.options.length === 0)) {
          return errorResponse(res, 400, `Dropdown field "${f.label}" must have at least one option.`);
        }

        formattedFields.push({
          fieldKey: f.fieldKey && f.fieldKey.trim() ? slugifyKey(f.fieldKey) : slugifyKey(f.label),
          label: f.label.trim(),
          fieldType: f.fieldType,
          isRequired: Boolean(f.isRequired),
          placeholder: f.placeholder ? f.placeholder.trim() : '',
          options: f.fieldType === 'dropdown' ? f.options.map((opt) => String(opt).trim()).filter(Boolean) : [],
          order: typeof f.order === 'number' ? f.order : i + 1,
        });
      }
    }

    const newCategory = await DocumentCategory.create({
      name: name.trim(),
      description: description ? description.trim() : '',
      fields: formattedFields,
      allowedFileTypes: Array.isArray(allowedFileTypes) && allowedFileTypes.length > 0
        ? allowedFileTypes.map((t) => t.toLowerCase().replace('.', '').trim())
        : ['pdf', 'jpg', 'jpeg', 'png', 'doc', 'docx'],
      maxFileSizeMB: typeof maxFileSizeMB === 'number' && maxFileSizeMB > 0 ? maxFileSizeMB : 10,
      isActive: isActive !== undefined ? Boolean(isActive) : true,
      schemaVersion: 1,
      createdBy: req.user._id,
    });

    await createAuditLog({
      actorId: req.user._id,
      actorRole: req.user.role,
      action: 'CATEGORY_CREATED',
      targetType: 'category',
      targetId: newCategory._id,
      details: { name: newCategory.name, fieldsCount: formattedFields.length },
      ipAddress: getIpAddress(req),
      userAgent: req.headers['user-agent'],
    });

    return successResponse(res, 201, 'Category created successfully.', { category: newCategory });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/categories
 * List categories.
 * Users & Admins: Only get active categories.
 * Super Admin: Can view all, filter by status, search.
 */
const getCategories = async (req, res, next) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      const mockCats = DEFAULT_CATEGORIES.map((c, i) => ({
        _id: 'cat_preset_' + (i + 1),
        name: c.name,
        description: c.description,
        allowedFileTypes: c.allowedFileTypes,
        maxFileSizeMB: c.maxFileSizeMB,
        fields: c.fields,
        isActive: true,
      }));
      return successResponse(res, 200, 'Categories retrieved.', {
        categories: mockCats,
        pagination: { total: mockCats.length, page: 1, limit: 50, totalPages: 1 },
      });
    }

    const { search, isActive, all, page, limit } = req.query;

    const query = { isDeleted: false };

    // Users and Admins only see active categories
    if (req.user.role !== 'superadmin') {
      query.isActive = true;
    } else if (isActive !== undefined && isActive !== '') {
      query.isActive = isActive === 'true';
    }

    if (search && search.trim()) {
      query.name = new RegExp(search.trim(), 'i');
    }

    // Return unpaginated if all=true (for dropdowns)
    if (all === 'true') {
      const categories = await DocumentCategory.find(query)
        .sort({ name: 1 })
        .populate('createdBy', 'fullName email');
      return successResponse(res, 200, 'Categories retrieved.', { categories });
    }

    const curPage = Math.max(1, parseInt(page) || 1);
    const perPage = Math.min(100, Math.max(1, parseInt(limit) || 10));
    const skip = (curPage - 1) * perPage;

    const [categories, total] = await Promise.all([
      DocumentCategory.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(perPage)
        .populate('createdBy', 'fullName email'),
      DocumentCategory.countDocuments(query),
    ]);

    return successResponse(res, 200, 'Categories retrieved.', {
      categories,
      pagination: paginate(curPage, perPage, total),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/categories/:id
 * Retrieve a specific category and its dynamic fields schema.
 */
const getCategoryById = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return errorResponse(res, 400, 'Invalid category ID.');
    }

    const category = await DocumentCategory.findOne({ _id: id, isDeleted: false }).populate(
      'createdBy',
      'fullName email'
    );

    if (!category) {
      return errorResponse(res, 404, 'Category not found.');
    }

    if (req.user.role !== 'superadmin' && !category.isActive) {
      return errorResponse(res, 403, 'This category is currently inactive.');
    }

    return successResponse(res, 200, 'Category retrieved.', { category });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/categories/:id
 * Super Admin only: Update category metadata and dynamic fields.
 * If fields are modified, increments schemaVersion automatically.
 */
const updateCategory = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return errorResponse(res, 400, 'Invalid category ID.');
    }

    const category = await DocumentCategory.findOne({ _id: id, isDeleted: false });
    if (!category) {
      return errorResponse(res, 404, 'Category not found.');
    }

    const { name, description, fields, allowedFileTypes, maxFileSizeMB, isActive } = req.body;
    const updates = {};

    if (name && name.trim()) {
      if (name.trim() !== category.name) {
        const duplicate = await DocumentCategory.findOne({
          name: name.trim(),
          _id: { $ne: id },
          isDeleted: false,
        });
        if (duplicate) {
          return errorResponse(res, 409, 'Another category with this name already exists.');
        }
        updates.name = name.trim();
      }
    }

    if (description !== undefined) {
      updates.description = description.trim();
    }

    if (allowedFileTypes && Array.isArray(allowedFileTypes)) {
      updates.allowedFileTypes = allowedFileTypes.map((t) => t.toLowerCase().replace('.', '').trim());
    }

    if (typeof maxFileSizeMB === 'number' && maxFileSizeMB > 0) {
      updates.maxFileSizeMB = maxFileSizeMB;
    }

    if (isActive !== undefined) {
      updates.isActive = Boolean(isActive);
    }

    // Dynamic fields change -> increment schemaVersion
    let fieldsChanged = false;
    if (Array.isArray(fields)) {
      const formattedFields = [];
      for (let i = 0; i < fields.length; i++) {
        const f = fields[i];
        if (!f.label || !f.label.trim()) {
          return errorResponse(res, 400, `Field at position ${i + 1} requires a valid label.`);
        }
        formattedFields.push({
          fieldKey: f.fieldKey && f.fieldKey.trim() ? slugifyKey(f.fieldKey) : slugifyKey(f.label),
          label: f.label.trim(),
          fieldType: f.fieldType,
          isRequired: Boolean(f.isRequired),
          placeholder: f.placeholder ? f.placeholder.trim() : '',
          options: f.fieldType === 'dropdown' ? (f.options || []).map((o) => String(o).trim()).filter(Boolean) : [],
          order: typeof f.order === 'number' ? f.order : i + 1,
        });
      }

      updates.fields = formattedFields;
      updates.$inc = { schemaVersion: 1 };
      fieldsChanged = true;
    }

    const updatedCategory = await DocumentCategory.findByIdAndUpdate(
      id,
      updates,
      { new: true, runValidators: true }
    );

    await createAuditLog({
      actorId: req.user._id,
      actorRole: req.user.role,
      action: 'CATEGORY_UPDATED',
      targetType: 'category',
      targetId: updatedCategory._id,
      details: {
        fieldsChanged,
        newSchemaVersion: updatedCategory.schemaVersion,
      },
      ipAddress: getIpAddress(req),
      userAgent: req.headers['user-agent'],
    });

    return successResponse(res, 200, 'Category updated successfully.', { category: updatedCategory });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/categories/:id/status
 * Super Admin only: Activate or deactivate a category.
 */
const toggleCategoryStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { isActive } = req.body;

    if (isActive === undefined) {
      return errorResponse(res, 400, 'isActive flag is required.');
    }

    const category = await DocumentCategory.findOneAndUpdate(
      { _id: id, isDeleted: false },
      { $set: { isActive: Boolean(isActive) } },
      { new: true }
    );

    if (!category) {
      return errorResponse(res, 404, 'Category not found.');
    }

    await createAuditLog({
      actorId: req.user._id,
      actorRole: req.user.role,
      action: 'CATEGORY_STATUS_TOGGLED',
      targetType: 'category',
      targetId: category._id,
      details: { isActive: category.isActive },
      ipAddress: getIpAddress(req),
      userAgent: req.headers['user-agent'],
    });

    return successResponse(
      res,
      200,
      `Category ${category.isActive ? 'activated' : 'deactivated'} successfully.`,
      { category }
    );
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/categories/:id
 * Super Admin only: Soft delete a category.
 */
const deleteCategory = async (req, res, next) => {
  try {
    const { id } = req.params;

    const category = await DocumentCategory.findOne({ _id: id, isDeleted: false });
    if (!category) {
      return errorResponse(res, 404, 'Category not found.');
    }

    // Check if documents currently reference this category
    const linkedDocuments = await Document.countDocuments({
      categoryId: category._id,
      isDeleted: false,
    });

    category.isDeleted = true;
    category.isActive = false;
    await category.save({ validateBeforeSave: false });

    await createAuditLog({
      actorId: req.user._id,
      actorRole: req.user.role,
      action: 'CATEGORY_DELETED',
      targetType: 'category',
      targetId: category._id,
      details: { name: category.name, linkedDocumentsCount: linkedDocuments },
      ipAddress: getIpAddress(req),
      userAgent: req.headers['user-agent'],
    });

    return successResponse(res, 200, 'Category deleted successfully.', {
      linkedDocumentsCount: linkedDocuments,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/categories/seed
 * Super Admin only: Seed default document categories.
 */
const seedCategories = async (req, res, next) => {
  try {
    const created = [];
    for (const cat of DEFAULT_CATEGORIES) {
      const exists = await DocumentCategory.findOne({ name: cat.name, isDeleted: false });
      if (!exists) {
        const item = await DocumentCategory.create({
          ...cat,
          createdBy: req.user._id,
          schemaVersion: 1,
        });
        created.push(item);
      }
    }

    return successResponse(
      res,
      201,
      `Seeded ${created.length} default categories successfully.`,
      { createdCount: created.length, categories: created }
    );
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/categories/public
 * Returns active categories with dynamic schemas for public upload without login.
 */
const getPublicCategories = async (req, res, next) => {
  try {
    // If DB is connected, fetch from database
    if (mongoose.connection.readyState === 1) {
      const categories = await DocumentCategory.find({ isActive: true, isDeleted: false })
        .select('name description allowedFileTypes maxFileSizeMB schemaVersion fields')
        .sort({ name: 1 })
        .lean();

      if (categories && categories.length > 0) {
        return successResponse(res, 200, 'Public categories retrieved.', { categories });
      }
    }

    // Graceful fallback to default categories if DB is offline/unseeded
    const fallbackCategories = DEFAULT_CATEGORIES.map((cat, idx) => ({
      _id: `cat_preset_${idx + 1}`,
      name: cat.name,
      description: cat.description,
      allowedFileTypes: cat.allowedFileTypes,
      maxFileSizeMB: cat.maxFileSizeMB,
      schemaVersion: 1,
      fields: cat.fields,
    }));

    return successResponse(res, 200, 'Public categories retrieved.', { categories: fallbackCategories });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createCategory,
  getCategories,
  getCategoryById,
  updateCategory,
  toggleCategoryStatus,
  deleteCategory,
  seedCategories,
  getPublicCategories,
};

