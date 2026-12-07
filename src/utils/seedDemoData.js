'use strict';

require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const User = require('../models/User');
const Document = require('../models/Document');
const DocumentVersion = require('../models/DocumentVersion');
const DocumentCategory = require('../models/DocumentCategory');
const Notification = require('../models/Notification');
const AuditLog = require('../models/AuditLog');

const seedDemoData = async () => {
  console.log('🌱 Starting DMS Demo Data Seeder...\n');

  try {
    if (mongoose.connection.readyState !== 1) {
      await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 10000 });
    }
    console.log('✅ Connected to database.');

    // 1. Password Salt
    const salt = await bcrypt.genSalt(12);
    const demoPassword = await bcrypt.hash('Demo@123', salt);

    // 2. Ensure Super Admin
    let superAdmin = await User.findOne({ role: 'superadmin', isDeleted: false });
    if (!superAdmin) {
      superAdmin = await User.create({
        fullName: process.env.SUPER_ADMIN_FULLNAME || 'Super Administrator',
        email: (process.env.SUPER_ADMIN_EMAIL || 'superadmin@dms.com').toLowerCase(),
        passwordHash: await bcrypt.hash(process.env.SUPER_ADMIN_PASSWORD || 'SuperAdmin@123', salt),
        role: 'superadmin',
        status: 'active',
      });
      console.log('  👑 Created Super Admin: superadmin@dms.com / SuperAdmin@123');
    } else {
      console.log('  👑 Super Admin account ready: superadmin@dms.com');
    }

    // 3. Ensure Demo Admin
    let demoAdmin = await User.findOne({ email: 'admin@dms.com' });
    if (!demoAdmin) {
      demoAdmin = await User.create({
        fullName: 'Alex Reynolds (Admin)',
        email: 'admin@dms.com',
        passwordHash: demoPassword,
        role: 'admin',
        phone: '+1 555-0199',
        status: 'active',
      });
      console.log('  🛡️  Created Demo Admin: admin@dms.com / Demo@123');
    } else {
      console.log('  🛡️  Demo Admin account ready: admin@dms.com');
    }

    // 4. Ensure Demo User assigned to Demo Admin
    let demoUser = await User.findOne({ email: 'user@dms.com' });
    if (!demoUser) {
      demoUser = await User.create({
        fullName: 'Sarah Jenkins (User)',
        email: 'user@dms.com',
        passwordHash: demoPassword,
        role: 'user',
        adminId: demoAdmin._id,
        phone: '+1 555-0144',
        status: 'active',
      });
      console.log('  👤 Created Demo User: user@dms.com / Demo@123 (Assigned to Alex Reynolds)');
    } else {
      demoUser.adminId = demoAdmin._id;
      await demoUser.save();
      console.log('  👤 Demo User account ready: user@dms.com');
    }

    // 5. Ensure Categories
    let category = await DocumentCategory.findOne({ name: 'Invoices & Financial Receipts' });
    if (!category) {
      category = await DocumentCategory.create({
        name: 'Invoices & Financial Receipts',
        description: 'Vendor bills, expense receipts, and accounting invoices',
        allowedFileTypes: ['pdf', 'png', 'jpg', 'jpeg'],
        maxFileSizeMB: 15,
        isActive: true,
        schemaVersion: 1,
        createdBy: superAdmin._id,
        fields: [
          { fieldKey: 'invoiceNumber', label: 'Invoice / Bill Number', fieldType: 'text', isRequired: true, order: 1 },
          { fieldKey: 'vendorName', label: 'Vendor / Company Name', fieldType: 'text', isRequired: true, order: 2 },
          { fieldKey: 'totalAmount', label: 'Total Amount ($)', fieldType: 'number', isRequired: true, order: 3 },
          { fieldKey: 'invoiceDate', label: 'Invoice Date', fieldType: 'date', isRequired: true, order: 4 },
        ],
      });
      console.log('  📁 Seeded Category: Invoices & Financial Receipts');
    }

    // 6. Seed Sample Documents if none exist for user
    const existingDocs = await Document.countDocuments({ userId: demoUser._id });
    if (existingDocs === 0) {
      // Document 1: Approved Invoice
      const doc1 = await Document.create({
        title: 'Q3 Cloud Infrastructure Invoice #8849',
        description: 'Monthly cloud hosting and database server charges',
        categoryId: category._id,
        userId: demoUser._id,
        uploadedBy: demoUser._id,
        adminId: demoAdmin._id,
        status: 'approved',
        versionCount: 1,
        categorySchemaVersion: 1,
        formData: {
          invoiceNumber: 'INV-8849-AWS',
          vendorName: 'Amazon Web Services',
          totalAmount: 1420.50,
          invoiceDate: '2026-10-15',
        },
        reviewedBy: demoAdmin._id,
        reviewedAt: new Date(Date.now() - 86400000 * 5),
      });

      const v1 = await DocumentVersion.create({
        documentId: doc1._id,
        versionNumber: 1,
        fileName: 'demo_aws_invoice_v1.pdf',
        originalFileName: 'AWS_Hosting_Q3_Invoice.pdf',
        storageKey: 'demo_aws_invoice_v1.pdf',
        mimeType: 'application/pdf',
        fileSize: 45200,
        uploadedBy: demoUser._id,
        formData: doc1.formData,
        categorySchemaVersion: 1,
      });

      doc1.currentVersionId = v1._id;
      await doc1.save();

      // Document 2: Pending Approval Document
      const doc2 = await Document.create({
        title: 'Office Hardware Procurement Bill #2041',
        description: 'New workstation monitors and ergonomic peripherals',
        categoryId: category._id,
        userId: demoUser._id,
        uploadedBy: demoUser._id,
        adminId: demoAdmin._id,
        status: 'pending_approval',
        versionCount: 1,
        categorySchemaVersion: 1,
        formData: {
          invoiceNumber: 'DELL-2041-HW',
          vendorName: 'Dell Enterprise Supplies',
          totalAmount: 3290.00,
          invoiceDate: '2026-11-02',
        },
      });

      const v2 = await DocumentVersion.create({
        documentId: doc2._id,
        versionNumber: 1,
        fileName: 'demo_dell_bill_v1.pdf',
        originalFileName: 'Dell_Workstation_Procurement.pdf',
        storageKey: 'demo_dell_bill_v1.pdf',
        mimeType: 'application/pdf',
        fileSize: 68100,
        uploadedBy: demoUser._id,
        formData: doc2.formData,
        categorySchemaVersion: 1,
      });

      doc2.currentVersionId = v2._id;
      await doc2.save();

      // Notification to Admin about pending doc
      await Notification.create({
        recipientId: demoAdmin._id,
        title: 'New Document Submitted for Approval',
        message: `${demoUser.fullName} submitted "${doc2.title}" under ${category.name}.`,
        type: 'document_submitted',
        relatedId: doc2._id,
        relatedType: 'document',
      });

      console.log('  📄 Seeded Sample Documents & Versions:');
      console.log('     • Q3 Cloud Infrastructure Invoice (Approved)');
      console.log('     • Office Hardware Procurement Bill (Pending Approval)');
    }

    console.log('\n======================================================');
    console.log('✨ DEMO DATA READY FOR TESTING & EXPLORATION:');
    console.log('======================================================');
    console.log('1. Super Admin : superadmin@dms.com / SuperAdmin@123');
    console.log('2. Admin       : admin@dms.com      / Demo@123');
    console.log('3. User        : user@dms.com       / Demo@123');
    console.log('======================================================\n');

    process.exit(0);
  } catch (error) {
    console.error('❌ Seeder failed:', error);
    process.exit(1);
  }
};

seedDemoData();

