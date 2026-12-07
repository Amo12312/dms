import api, { API_BASE_URL } from './axios';

// ─── Auth API ───────────────────────────────────────────────────
export const authAPI = {
  login: (data) => api.post('/auth/login', data),
  getMe: () => api.get('/auth/me'),
  logout: () => api.post('/auth/logout'),
  forgotPassword: (data) => api.post('/auth/forgot-password', data),
  resetPassword: (data) => api.post('/auth/reset-password', data),
  changePassword: (data) => api.post('/auth/change-password', data),
  updateProfile: (data) => api.patch('/auth/profile', data),
};

// ─── Users API (Phase 3 & 4) ────────────────────────────────────
export const usersAPI = {
  getUsers:          (params) => api.get('/users', { params }),
  getUserById:       (id)     => api.get(`/users/${id}`),
  createUser:        (data)   => api.post('/users', data),
  updateUser:        (id, data) => api.patch(`/users/${id}`, data),
  toggleStatus:      (id, status) => api.patch(`/users/${id}/status`, { status }),
  deleteUser:        (id)     => api.delete(`/users/${id}`),
  getUserStats:      ()       => api.get('/users/stats/summary'),
  getAdminsList:     ()       => api.get('/users/admins/list'),
  getAdminsWorkload: ()       => api.get('/users/admins/workload'),
  bulkAssignUsers:   (data)   => api.patch('/users/bulk-assign', data),
};

// ─── Notifications API (Phase 4 & 8) ────────────────────────────
export const notificationsAPI = {
  getNotifications: (params) => api.get('/notifications', { params }),
  markAsRead:       (id)     => api.patch(`/notifications/${id}/read`),
  markAllAsRead:    ()       => api.patch('/notifications/read-all'),
};

// ─── Documents API (Phase 6 & 7) ─────────────────────────────────
export const documentsAPI = {
  getDocuments:     (params) => api.get('/documents', { params }),
  getDocumentById:  (id)     => api.get(`/documents/${id}`),
  uploadDocument:   (formData) => api.post('/documents', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
  publicUpload:     (formData) => api.post('/documents/public-upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
  uploadNewVersion: (id, formData) => api.post(`/documents/${id}/versions`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
  getDocumentStats: () => api.get('/documents/stats/summary'),
  deleteDocument:   (id) => api.delete(`/documents/${id}`),
  approveDocument:  (id, data = {}) => api.patch(`/documents/${id}/approve`, data),
  rejectDocument:   (id, data) => api.patch(`/documents/${id}/reject`, data),
  getApprovalQueue: (params) => api.get('/documents/pending/queue', { params }),
  downloadFileUrl:  (id, versionId) =>
    versionId ? `${API_BASE_URL}/documents/${id}/versions/${versionId}/file` : `${API_BASE_URL}/documents/${id}/file`,
  getPreviewBlobUrl: async (id, versionId) => {
    const url = versionId ? `/documents/${id}/versions/${versionId}/preview` : `/documents/${id}/preview`;
    const response = await api.get(url, { responseType: 'blob' });
    const mimeType = response.headers['content-type'] || 'application/pdf';
    const blob = new Blob([response.data], { type: mimeType });
    return {
      url: window.URL.createObjectURL(blob),
      mimeType,
    };
  },
  downloadFile: async (id, versionId, fileName = 'download') => {
    const url = versionId ? `/documents/${id}/versions/${versionId}/file` : `/documents/${id}/file`;
    const response = await api.get(url, { responseType: 'blob' });
    const blob = new Blob([response.data], {
      type: response.headers['content-type'] || 'application/octet-stream',
    });
    const blobUrl = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = blobUrl;
    link.setAttribute('download', fileName);
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => window.URL.revokeObjectURL(blobUrl), 1000);
  },
};

// ─── Categories API (Phase 5) ───────────────────────────────────
export const categoriesAPI = {
  getPublicCategories:  ()           => api.get('/categories/public'),
  getCategories:        (params)     => api.get('/categories', { params }),
  getCategoryById:      (id)         => api.get(`/categories/${id}`),
  createCategory:       (data)       => api.post('/categories', data),
  updateCategory:       (id, data)   => api.patch(`/categories/${id}`, data),
  toggleCategoryStatus: (id, isActive) => api.patch(`/categories/${id}/status`, { isActive }),
  deleteCategory:       (id)         => api.delete(`/categories/${id}`),
  seedCategories:       ()           => api.post('/categories/seed'),
};

const triggerBlobDownload = (data, defaultName, mimeType) => {
  const blob = new Blob([data], { type: mimeType || 'application/octet-stream' });
  const blobUrl = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = blobUrl;
  link.setAttribute('download', defaultName);
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => window.URL.revokeObjectURL(blobUrl), 1000);
};

// ─── Reports API (Phase 9) ──────────────────────────────────────
export const reportsAPI = {
  downloadDocumentsExcel: async (params = {}) => {
    const res = await api.get('/reports/documents/excel', { params, responseType: 'blob' });
    triggerBlobDownload(res.data, `DMS_Documents_Report_${Date.now()}.xlsx`, res.headers['content-type']);
  },
  downloadDocumentsPdf: async (params = {}) => {
    const res = await api.get('/reports/documents/pdf', { params, responseType: 'blob' });
    triggerBlobDownload(res.data, `DMS_Documents_Report_${Date.now()}.pdf`, 'application/pdf');
  },
  downloadWorkloadExcel: async () => {
    const res = await api.get('/reports/workload/excel', { responseType: 'blob' });
    triggerBlobDownload(res.data, `Admin_Workload_Report_${Date.now()}.xlsx`, res.headers['content-type']);
  },
  downloadWorkloadPdf: async () => {
    const res = await api.get('/reports/workload/pdf', { responseType: 'blob' });
    triggerBlobDownload(res.data, `Admin_Workload_Report_${Date.now()}.pdf`, 'application/pdf');
  },
  downloadAuditExcel: async () => {
    const res = await api.get('/reports/audit/excel', { responseType: 'blob' });
    triggerBlobDownload(res.data, `Audit_Trail_Report_${Date.now()}.xlsx`, res.headers['content-type']);
  },
};

// ─── Audit API (Phase 9) ────────────────────────────────────────
export const auditAPI = {
  getAuditLogs: (params) => api.get('/audit-logs', { params }),
};

// ─── System API (Phase 10) ───────────────────────────────────────
export const systemAPI = {
  getSystemSettings: () => api.get('/system/settings'),
  cleanupOrphanedFiles: () => api.post('/system/cleanup-orphaned-files'),
};
