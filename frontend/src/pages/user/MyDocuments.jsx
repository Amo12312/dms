import { useState, useEffect, useCallback } from 'react';
import {
  FileText,
  Search,
  Filter,
  Download,
  Eye,
  FileUp,
  Trash2,
  AlertCircle,
  Plus,
  RefreshCw,
  Clock,
  Layers,
  ChevronLeft,
  ChevronRight,
  User,
  Shield,
  Tag,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { documentsAPI, categoriesAPI } from '../../api';
import { useAuth } from '../../context/AuthContext';
import { DocumentStatusBadge } from '../../components/common/DocumentStatusBadge';
import DocumentDetailsModal from '../common/DocumentDetailsModal';
import NewVersionModal from '../common/NewVersionModal';

const formatFileSize = (bytes) => {
  if (!bytes || bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${(bytes / Math.pow(k, i)).toFixed(1)} ${sizes[i]}`;
};

const formatDate = (dateString) => {
  if (!dateString) return '—';
  return new Date(dateString).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

const MyDocuments = ({ forcedStatus = null, titlePrefix = 'My Documents' }) => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [documents, setDocuments] = useState([]);
  const [categories, setCategories] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, totalPages: 1, total: 0 });

  // Filters
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedStatus, setSelectedStatus] = useState(forcedStatus || '');

  // UI state
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [downloadingId, setDownloadingId] = useState(null);

  // Modals
  const [detailsDocId, setDetailsDocId] = useState(null);
  const [versionTargetDoc, setVersionTargetDoc] = useState(null);

  // Load Categories for filter dropdown
  useEffect(() => {
    const fetchCats = async () => {
      try {
        const res = await categoriesAPI.getCategories({ all: 'true' });
        setCategories(res.data?.categories || []);
      } catch (e) {}
    };
    fetchCats();
  }, []);

  // Fetch Documents
  const fetchDocuments = useCallback(async (page = 1) => {
    setLoading(true);
    setError('');
    try {
      const params = {
        page,
        limit: pagination.limit,
      };

      if (search.trim()) params.search = search.trim();
      if (selectedCategory) params.category = selectedCategory;

      const activeStatus = forcedStatus || selectedStatus;
      if (activeStatus && activeStatus !== 'all') {
        params.status = activeStatus;
      }

      const res = await documentsAPI.getDocuments(params);
      setDocuments(res.data?.documents || []);
      if (res.data?.pagination) {
        setPagination(res.data.pagination);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load documents.');
    } finally {
      setLoading(false);
    }
  }, [forcedStatus, selectedStatus, selectedCategory, search, pagination.limit]);

  useEffect(() => {
    fetchDocuments(1);
  }, [forcedStatus, selectedStatus, selectedCategory]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchDocuments(1);
  };

  const handleDownload = async (doc) => {
    try {
      setDownloadingId(doc._id);
      const vId = doc.currentVersionId?._id || doc.currentVersionId;
      const fileName = doc.currentVersionId?.originalFileName || `${doc.title}.pdf`;
      await documentsAPI.downloadFile(doc._id, vId, fileName);
    } catch (err) {
      alert(err.response?.data?.message || 'File download failed.');
    } finally {
      setDownloadingId(null);
    }
  };

  const handleDelete = async (docId) => {
    if (!window.confirm('Are you sure you want to delete this document?')) return;
    try {
      await documentsAPI.deleteDocument(docId);
      fetchDocuments(pagination.page);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete document.');
    }
  };

  const canUploadVersion = (doc) => {
    if (!doc || !user) return false;
    if (user.role === 'superadmin') return true;
    if (user.role === 'admin') {
      return String(doc.adminId?._id || doc.adminId) === String(user._id || user.id);
    }
    return String(doc.userId?._id || doc.userId) === String(user._id || user.id);
  };

  const uploadPath =
    user?.role === 'superadmin' ? '/superadmin/upload' : user?.role === 'admin' ? '/admin/upload' : '/user/upload';

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">
            {forcedStatus ? `${forcedStatus.replace('_', ' ').toUpperCase()} Documents` : titlePrefix}
          </h1>
          <p className="text-slate-500 text-sm mt-0.5">
            {user?.role === 'superadmin'
              ? 'Global registry of all user documents across the organization.'
              : user?.role === 'admin'
              ? 'Documents submitted by your assigned users.'
              : 'Manage your uploaded files, track approval progress, and resubmit revisions.'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => fetchDocuments(pagination.page)}
            disabled={loading}
            className="p-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 transition shadow-2xs"
            title="Refresh list"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>

          <Link
            to={uploadPath}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-sm font-semibold text-white shadow-xs transition"
          >
            <Plus className="w-4 h-4" />
            Upload Document
          </Link>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3">
        <form onSubmit={handleSearchSubmit} className="flex flex-col md:flex-row items-center gap-3">
          {/* Search Input */}
          <div className="relative flex-1 w-full">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by title, description or filename..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
            />
          </div>

          {/* Category Filter */}
          <div className="w-full md:w-56">
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 cursor-pointer"
            >
              <option value="">All Categories</option>
              {categories.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          {/* Status Filter (if not forced by route) */}
          {!forcedStatus && (
            <div className="w-full md:w-48">
              <select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 cursor-pointer"
              >
                <option value="">All Statuses</option>
                <option value="draft">Draft</option>
                <option value="submitted">Submitted</option>
                <option value="pending_approval">Pending Approval</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
                <option value="resubmitted">Resubmitted</option>
              </select>
            </div>
          )}

          <button
            type="submit"
            className="w-full md:w-auto px-4 py-2.5 bg-slate-800 hover:bg-slate-900 text-white text-sm font-medium rounded-xl transition shadow-2xs"
          >
            Filter
          </button>
        </form>
      </div>

      {/* Error Alert */}
      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm flex items-center gap-2">
          <AlertCircle className="w-5 h-5 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Documents Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-slate-400 space-y-3">
            <div className="w-8 h-8 border-3 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-sm">Retrieving documents...</p>
          </div>
        ) : documents.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <div className="w-12 h-12 rounded-xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
              <FileText className="w-6 h-6" />
            </div>
            <p className="font-semibold text-slate-700">No documents found</p>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              {search || selectedCategory || selectedStatus
                ? 'Try adjusting your search query or filter options to locate documents.'
                : 'Get started by uploading your first document for review and verification.'}
            </p>
            <Link
              to={uploadPath}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 transition mt-2"
            >
              <Plus className="w-3.5 h-3.5" />
              Upload Now
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  <th className="py-3 px-4">Document Title</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Version</th>
                  <th className="py-3 px-4">Status</th>
                  {(user?.role === 'admin' || user?.role === 'superadmin') && (
                    <th className="py-3 px-4">Owner / Admin</th>
                  )}
                  <th className="py-3 px-4">Updated</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {documents.map((doc) => (
                  <tr key={doc._id} className="hover:bg-slate-50/60 transition group">
                    <td className="py-3 px-4">
                      <div className="flex items-start gap-3">
                        <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center flex-shrink-0 mt-0.5">
                          <FileText className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-800 line-clamp-1">{doc.title}</p>
                          <p className="text-xs text-slate-400 truncate max-w-xs mt-0.5">
                            {doc.currentVersionId?.originalFileName || 'No file attached'}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className="inline-flex items-center text-xs font-medium text-slate-700 bg-slate-100 px-2.5 py-1 rounded-md">
                        <Tag className="w-3 h-3 mr-1 text-slate-400" />
                        {doc.categoryId?.name || 'General'}
                      </span>
                    </td>

                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-md bg-purple-50 text-purple-700 border border-purple-200">
                        <Layers className="w-3 h-3" />
                        v{doc.versionCount || 1}
                      </span>
                    </td>

                    <td className="py-3 px-4 whitespace-nowrap">
                      <DocumentStatusBadge status={doc.status} />
                    </td>

                    {(user?.role === 'admin' || user?.role === 'superadmin') && (
                      <td className="py-3 px-4 whitespace-nowrap">
                        <p className="text-xs font-medium text-slate-800">
                          {doc.userId?.fullName || '—'}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          {doc.adminId ? `Admin: ${doc.adminId.fullName}` : 'Unassigned'}
                        </p>
                      </td>
                    )}

                    <td className="py-3 px-4 whitespace-nowrap text-xs text-slate-500">
                      {formatDate(doc.updatedAt || doc.createdAt)}
                    </td>

                    <td className="py-3 px-4 whitespace-nowrap text-right">
                      <div className="flex items-center justify-end gap-1">
                        {/* View Details */}
                        <button
                          onClick={() => setDetailsDocId(doc._id)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 transition"
                          title="View Details & Versions"
                        >
                          <Eye className="w-4 h-4" />
                        </button>

                        {/* Download File */}
                        {doc.currentVersionId && (
                          <button
                            onClick={() => handleDownload(doc)}
                            disabled={downloadingId === doc._id}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 transition disabled:opacity-50"
                            title="Download Current File"
                          >
                            <Download className="w-4 h-4" />
                          </button>
                        )}

                        {/* Upload New Version */}
                        {canUploadVersion(doc) && (
                          <button
                            onClick={() => setVersionTargetDoc(doc)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-purple-600 hover:bg-purple-50 transition"
                            title={doc.status === 'rejected' ? 'Resubmit Revision' : 'Upload New Version'}
                          >
                            <FileUp className="w-4 h-4" />
                          </button>
                        )}

                        {/* Delete Draft */}
                        {(doc.status === 'draft' || user?.role === 'superadmin') && (
                          <button
                            onClick={() => handleDelete(doc._id)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition"
                            title="Delete Document"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Footer */}
        {pagination.totalPages > 1 && (
          <div className="px-6 py-3.5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>
              Showing Page {pagination.page} of {pagination.totalPages} ({pagination.total} total)
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => fetchDocuments(pagination.page - 1)}
                disabled={pagination.page <= 1}
                className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-40 transition"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={() => fetchDocuments(pagination.page + 1)}
                disabled={pagination.page >= pagination.totalPages}
                className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-40 transition"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Document Details Modal */}
      {detailsDocId && (
        <DocumentDetailsModal
          documentId={detailsDocId}
          isOpen={Boolean(detailsDocId)}
          onClose={() => setDetailsDocId(null)}
          currentUser={user}
          onUploadNewVersion={(d) => setVersionTargetDoc(d)}
          onReviewed={() => fetchDocuments(pagination.page)}
        />
      )}

      {/* New Version / Revision Modal */}
      {versionTargetDoc && (
        <NewVersionModal
          document={versionTargetDoc}
          isOpen={Boolean(versionTargetDoc)}
          onClose={() => setVersionTargetDoc(null)}
          onSuccess={() => {
            fetchDocuments(pagination.page);
          }}
        />
      )}
    </div>
  );
};

export default MyDocuments;

