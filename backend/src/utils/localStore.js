'use strict';

const fs = require('fs');
const path = require('path');

const uploadDir = path.join(__dirname, '..', '..', 'uploads', 'documents');
const storeFilePath = path.join(__dirname, '..', '..', 'uploads', 'local_store.json');

// Ensure upload directory exists
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Initial seed data including the user's uploaded catalogue
const defaultDocuments = [
  {
    _id: '6aec7b68bb8b329caebdc0c1',
    title: 'Corporate Gifting Catalogue 2026 - MB Ashtekar',
    description: 'Corporate gifting catalogue submitted for verification and review.',
    status: 'pending_approval',
    versionCount: 1,
    userId: {
      _id: '660000000000000000000099',
      fullName: 'Client Submitter (Online)',
      email: 'client@ashtekar.com',
      phone: '+91 98220 12345',
    },
    uploadedBy: {
      _id: '660000000000000000000099',
      fullName: 'Client Submitter (Online)',
      email: 'client@ashtekar.com',
      role: 'user',
    },
    categoryId: {
      _id: 'cat_preset_1',
      name: 'Corporate Catalogues & KYC',
      allowedFileTypes: ['pdf', 'png', 'jpg'],
      maxFileSizeMB: 25,
    },
    currentVersionId: {
      _id: 'ver_001',
      fileName: '1794382062734-219b1f99-MB_Ashtekar_Corporate_Gifting_Catalogue_pdf-2026__.pdf',
      originalFileName: 'MB_Ashtekar_Corporate_Gifting_Catalogue_pdf-2026__.pdf',
      fileSize: 13301164,
      mimeType: 'application/pdf',
      uploadedAt: new Date('2026-11-11T12:57:42.000Z'),
    },
    versions: [
      {
        _id: 'ver_001',
        versionNumber: 1,
        fileName: '1794382062734-219b1f99-MB_Ashtekar_Corporate_Gifting_Catalogue_pdf-2026__.pdf',
        originalFileName: 'MB_Ashtekar_Corporate_Gifting_Catalogue_pdf-2026__.pdf',
        fileSize: 13301164,
        mimeType: 'application/pdf',
        uploadedAt: new Date('2026-11-11T12:57:42.000Z'),
      },
    ],
    formData: {
      notes: 'Uploaded via Public Document Portal',
      aadhaarNumber: 'XXXX XXXX 8912',
    },
    createdAt: new Date('2026-11-11T12:57:42.000Z'),
    updatedAt: new Date('2026-11-11T12:57:42.000Z'),
  },
  {
    _id: '6aec7b68bb8b329caebdc0c3',
    title: 'Aadhaar Card - Vikram Patil',
    description: 'Government issued identity proof for KYC verification.',
    status: 'pending_approval',
    versionCount: 1,
    userId: {
      _id: '660000000000000000000002',
      fullName: 'Vikram Patil',
      email: 'vikram.patil@example.com',
      phone: '+91 98765 43210',
    },
    uploadedBy: {
      _id: '660000000000000000000002',
      fullName: 'Vikram Patil',
      email: 'vikram.patil@example.com',
      role: 'user',
    },
    categoryId: {
      _id: 'cat_preset_4',
      name: 'Aadhaar Documents',
      allowedFileTypes: ['pdf', 'png', 'jpg'],
      maxFileSizeMB: 10,
    },
    currentVersionId: {
      _id: '6aec7b68bb8b329caebdc0c4',
      fileName: '1793882984643-20420fc0-sample_aadhaar.pdf',
      originalFileName: 'sample_aadhaar.pdf',
      fileSize: 28000,
      mimeType: 'application/pdf',
      uploadedAt: new Date(),
    },
    versions: [
      {
        _id: '6aec7b68bb8b329caebdc0c4',
        versionNumber: 1,
        fileName: '1793882984643-20420fc0-sample_aadhaar.pdf',
        originalFileName: 'sample_aadhaar.pdf',
        fileSize: 28000,
        mimeType: 'application/pdf',
        uploadedAt: new Date(),
      },
    ],
    formData: {
      aadhaarNumber: '4829 1029 8812',
    },
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  {
    _id: '6aec7b69bb8b329caebdc0c5',
    title: 'PAN Card - Vikram Patil',
    description: 'Income Tax department PAN verification card.',
    status: 'pending_approval',
    versionCount: 1,
    userId: {
      _id: '660000000000000000000002',
      fullName: 'Vikram Patil',
      email: 'vikram.patil@example.com',
      phone: '+91 98765 43210',
    },
    uploadedBy: {
      _id: '660000000000000000000002',
      fullName: 'Vikram Patil',
      email: 'vikram.patil@example.com',
      role: 'user',
    },
    categoryId: {
      _id: 'cat_preset_3',
      name: 'PAN Documents',
      allowedFileTypes: ['pdf', 'png', 'jpg'],
      maxFileSizeMB: 10,
    },
    currentVersionId: {
      _id: '6aec7b69bb8b329caebdc0c6',
      fileName: '1793882984645-b636fce6-sample_pan.pdf',
      originalFileName: 'sample_pan.pdf',
      fileSize: 24000,
      mimeType: 'application/pdf',
      uploadedAt: new Date(),
    },
    versions: [
      {
        _id: '6aec7b69bb8b329caebdc0c6',
        versionNumber: 1,
        fileName: '1793882984645-b636fce6-sample_pan.pdf',
        originalFileName: 'sample_pan.pdf',
        fileSize: 24000,
        mimeType: 'application/pdf',
        uploadedAt: new Date(),
      },
    ],
    formData: {
      panNumber: 'ABCDE1234F',
    },
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  {
    _id: '6aec7b69bb8b329caebdc0c7',
    title: 'Vendor Service Agreement 2026',
    description: 'Legal service level agreement for annual software maintenance.',
    status: 'approved',
    versionCount: 1,
    userId: {
      _id: '660000000000000000000005',
      fullName: 'Ananya Roy',
      email: 'ananya.roy@example.com',
      phone: '+91 91234 56789',
    },
    uploadedBy: {
      _id: '660000000000000000000005',
      fullName: 'Ananya Roy',
      email: 'ananya.roy@example.com',
      role: 'user',
    },
    categoryId: {
      _id: 'cat_preset_6',
      name: 'Agreements & Contracts',
      allowedFileTypes: ['pdf', 'docx'],
      maxFileSizeMB: 20,
    },
    currentVersionId: {
      _id: '6aec7b69bb8b329caebdc0c8',
      fileName: '1793880667596-c6f724f0-test_doc.pdf',
      originalFileName: 'vendor_agreement.pdf',
      fileSize: 154000,
      mimeType: 'application/pdf',
      uploadedAt: new Date(),
    },
    versions: [
      {
        _id: '6aec7b69bb8b329caebdc0c8',
        versionNumber: 1,
        fileName: '1793880667596-c6f724f0-test_doc.pdf',
        originalFileName: 'vendor_agreement.pdf',
        fileSize: 154000,
        mimeType: 'application/pdf',
        uploadedAt: new Date(),
      },
    ],
    reviewedBy: {
      fullName: 'Super Administrator',
      role: 'superadmin',
    },
    reviewedAt: new Date(),
    createdAt: new Date(),
    updatedAt: new Date(),
  },
];

const readStore = () => {
  try {
    if (fs.existsSync(storeFilePath)) {
      const data = JSON.parse(fs.readFileSync(storeFilePath, 'utf8'));
      if (Array.isArray(data.documents) && data.documents.length > 0) {
        return data;
      }
    }
  } catch (err) {
    console.error('Failed to read local store file, reinitializing:', err.message);
  }

  const initialStore = {
    documents: defaultDocuments,
    notifications: [
      {
        _id: 'notif_001',
        title: 'New Public Submission: Corporate Gifting Catalogue',
        message: 'A client submitted Corporate Gifting Catalogue 2026 - MB Ashtekar for review.',
        type: 'document_submitted',
        isRead: false,
        createdAt: new Date('2026-11-11T12:57:42.000Z'),
      },
      {
        _id: 'notif_002',
        title: 'New Public Submission: Aadhaar Card',
        message: 'Vikram Patil submitted an Aadhaar Card for verification.',
        type: 'document_submitted',
        isRead: false,
        createdAt: new Date(),
      },
    ],
  };

  try {
    fs.writeFileSync(storeFilePath, JSON.stringify(initialStore, null, 2), 'utf8');
  } catch (err) {
    console.error('Failed to write initial store:', err.message);
  }

  return initialStore;
};

const writeStore = (data) => {
  try {
    fs.writeFileSync(storeFilePath, JSON.stringify(data, null, 2), 'utf8');
  } catch (err) {
    console.error('Failed to save store:', err.message);
  }
};

const localStore = {
  getDocuments(query = {}) {
    const store = readStore();
    let docs = [...store.documents];

    if (query.status && query.status !== 'all') {
      docs = docs.filter((d) => d.status === query.status);
    }
    if (query.userId) {
      docs = docs.filter((d) => String(d.userId?._id || d.userId) === String(query.userId));
    }
    if (query.search) {
      const s = query.search.toLowerCase();
      docs = docs.filter(
        (d) =>
          d.title.toLowerCase().includes(s) ||
          d.userId?.fullName?.toLowerCase().includes(s) ||
          d.userId?.email?.toLowerCase().includes(s)
      );
    }

    return docs;
  },

  getDocumentById(id) {
    const store = readStore();
    return store.documents.find((d) => String(d._id) === String(id)) || null;
  },

  getUserById(id) {
    const store = readStore();
    const mockUsers = [
      {
        _id: '660000000000000000000002',
        fullName: 'Vikram Patil',
        email: 'vikram.patil@example.com',
        phone: '+91 98765 43210',
        role: 'user',
        status: 'active',
        adminId: { _id: '660000000000000000000002', fullName: 'Alex Reynolds (Admin)', email: 'admin@dms.com' },
        createdAt: new Date('2026-10-10'),
      },
      {
        _id: '660000000000000000000003',
        fullName: 'Sarah Jenkins (User)',
        email: 'user@dms.com',
        phone: '+1 555-0144',
        role: 'user',
        status: 'active',
        adminId: { _id: '660000000000000000000002', fullName: 'Alex Reynolds (Admin)', email: 'admin@dms.com' },
        createdAt: new Date('2026-10-12'),
      },
      {
        _id: '660000000000000000000005',
        fullName: 'Ananya Roy',
        email: 'ananya.roy@example.com',
        phone: '+91 91234 56789',
        role: 'user',
        status: 'active',
        adminId: { _id: '660000000000000000000002', fullName: 'Alex Reynolds (Admin)', email: 'admin@dms.com' },
        createdAt: new Date('2026-10-15'),
      },
      {
        _id: '660000000000000000000099',
        fullName: 'Client Submitter (Online)',
        email: 'client@ashtekar.com',
        phone: '+91 98220 12345',
        role: 'user',
        status: 'active',
        adminId: { _id: '660000000000000000000002', fullName: 'Alex Reynolds (Admin)', email: 'admin@dms.com' },
        createdAt: new Date('2026-11-11'),
      },
    ];

    const docWithUser = (store.documents || []).find((d) => String(d.userId?._id) === String(id));
    if (docWithUser && docWithUser.userId) {
      return {
        _id: id,
        fullName: docWithUser.userId.fullName || 'Client Submitter',
        email: docWithUser.userId.email || 'client@submitter.com',
        phone: docWithUser.userId.phone || '+91 98765 43210',
        role: 'user',
        status: 'active',
        adminId: { _id: '660000000000000000000002', fullName: 'Alex Reynolds (Admin)', email: 'admin@dms.com' },
        createdAt: docWithUser.createdAt || new Date(),
      };
    }

    return mockUsers.find((u) => String(u._id) === String(id)) || {
      _id: id,
      fullName: 'Registered Client User',
      email: 'client@dms.local',
      phone: '+91 98765 43210',
      role: 'user',
      status: 'active',
      adminId: { _id: '660000000000000000000002', fullName: 'Alex Reynolds (Admin)', email: 'admin@dms.com' },
      createdAt: new Date(),
    };
  },

  addDocument(doc) {
    const store = readStore();
    store.documents.unshift(doc);

    // Also add notification
    store.notifications.unshift({
      _id: 'notif_' + Date.now(),
      title: 'New Submission: ' + doc.title,
      message: `${doc.userId?.fullName || 'Client'} submitted "${doc.title}" for review.`,
      type: 'document_submitted',
      isRead: false,
      createdAt: new Date(),
    });

    writeStore(store);
    return doc;
  },

  updateStatus(id, status, reviewNote, reviewer) {
    const store = readStore();
    const doc = store.documents.find((d) => String(d._id) === String(id));
    if (doc) {
      doc.status = status;
      doc.reviewNote = reviewNote || (status === 'approved' ? 'Approved by Admin' : 'Rejected');
      doc.reviewedBy = reviewer || { fullName: 'Admin', role: 'admin' };
      doc.reviewedAt = new Date();
      doc.updatedAt = new Date();
      writeStore(store);
      return doc;
    }
    return null;
  },

  getStats() {
    const docs = this.getDocuments();
    return {
      totalDocuments: docs.length,
      pendingApproval: docs.filter((d) => d.status === 'pending_approval').length,
      approved: docs.filter((d) => d.status === 'approved').length,
      rejected: docs.filter((d) => d.status === 'rejected').length,
      draft: docs.filter((d) => d.status === 'draft').length,
    };
  },

  getApprovalQueue() {
    const docs = this.getDocuments();
    return docs.filter((d) => d.status === 'pending_approval');
  },

  getNotifications() {
    const store = readStore();
    return store.notifications || [];
  },
};

module.exports = localStore;

