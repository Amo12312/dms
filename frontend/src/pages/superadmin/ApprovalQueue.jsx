import { useState, useEffect, useCallback } from 'react';
import {
  Clock,
  Search,
  Filter,
  CheckCircle2,
  XCircle,
  Eye,
  Download,
  AlertCircle,
  RefreshCw,
  FileText,
  User,
  Shield,
  Tag,
  Layers,
  ChevronLeft,
  ChevronRight,
  ShieldAlert,
} from 'lucide-react';
import { documentsAPI, categoriesAPI } from '../../api';
import { useAuth } from '../../context/AuthContext';
import { DocumentStatusBadge } from '../../components/common/DocumentStatusBadge';
import DocumentDetailsModal from '../common/DocumentDetailsModal';
import ReviewActionModal from '../common/ReviewActionModal';

const formatDate = (dateString) => {
  if (!dateString) return '—';
  return new Date(dateString).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const ApprovalQueue = () => {
  const { user } = useAuth();
  const [documents, setDocuments] = useState([]);
  const [categories, setCategories] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, totalPages: 1, total: 0 });

  // Filters & Tabs
  const [activeTab, setActiveTab] = useState('all'); // 'all' | 'admin_uploads'
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');

  // UI state
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [downloadingId, setDownloadingId] = useState(null);

  // Modals state
  const [inspectDocId, setInspectDocId] = useState(null);
  const [reviewTarget, setReviewTarget] = useState(null); // { doc, mode: 'approve' | 'reject' }

  // Fetch categories
  useEffect(() => {
    const fetchCats = async () => {
      try {
        const res = await categoriesAPI.getCategories({ all: 'true' });
        setCategories(res.data?.categories || []);
      } catch (e) {}
    };
    fetchCats();
  }, []);

  // Fetch approval queue
  const fetchQueue = useCallback(async (page = 1) => {
    setLoading(true);
    setError('');
    try {
      const params = {
        page,
        limit: pagination.limit,
      };
      if (activeTab === 'admin_uploads') {
        params.queueType = 'admin_uploads';
      }
      if (search.trim()) params.search = search.trim();
      if (selectedCategory) params.category = selectedCategory;

      const res = await documentsAPI.getApprovalQueue(params);
      setDocuments(res.data?.documents || []);
      if (res.data?.pagination) {
        setPagination(res.data.pagination);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load approval queue.');
    } finally {
      setLoading(false);
    }
  }, [activeTab, search, selectedCategory, pagination.limit]);

  useEffect(() => {
    fetchQueue(1);
  }, [activeTab, selectedCategory]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchQueue(1);
  };

  const handleDownload = async (doc) => {
    try {
      setDownloadingId(doc._id);
      const vId = doc.currentVersionId?._id || doc.currentVersionId;
      const fileName = doc.currentVersionId?.originalFileName || `${doc.title}.pdf`;
      await documentsAPI.downloadFile(doc._id, vId, fileName);
    } catch (err) {
      alert(err.response?.data?.message || 'Download failed.');
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-slate-800">Global Approval Queue</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-200">
              {pagination.total} pending
            </span>
          </div>
          <p className="text-slate-500 text-sm mt-0.5">
            Super Administrator approval center. Review user submissions and admin-delegated uploads.
          </p>
        </div>

        <button
          onClick={() => fetchQueue(pagination.page)}
          disabled={loading}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold shadow-2xs transition self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-px">
        <button
          onClick={() => setActiveTab('all')}
          className={`px-4 py-2.5 text-xs font-bold transition rounded-t-xl border-b-2 -mb-px flex items-center gap-2 ${
            activeTab === 'all'
              ? 'border-blue-600 text-blue-600 bg-blue-50/50'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Clock className="w-3.5 h-3.5" />
          All Pending Submissions
        </button>

        <button
          onClick={() => setActiveTab('admin_uploads')}
          className={`px-4 py-2.5 text-xs font-bold transition rounded-t-xl border-b-2 -mb-px flex items-center gap-2 ${
            activeTab === 'admin_uploads'
              ? 'border-purple-600 text-purple-600 bg-purple-50/50'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <ShieldAlert className="w-3.5 h-3.5" />
          Admin Delegations (Super Admin Action Required)
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
        <form onSubmit={handleSearchSubmit} className="flex flex-col md:flex-row items-center gap-3">
          <div className="relative flex-1 w-full">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search submissions by title or description..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
            />
          </div>

          <div className="w-full md:w-64">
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

          <button
            type="submit"
            className="w-full md:w-auto px-5 py-2.5 bg-slate-800 hover:bg-slate-900 text-white text-sm font-medium rounded-xl transition shadow-2xs"
          >
            Filter
          </button>
        </form>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm flex items-center gap-2">
          <AlertCircle className="w-5 h-5 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Queue Content */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-16 text-center text-slate-400 space-y-3">
            <div className="w-8 h-8 border-3 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-sm">Loading approval queue...</p>
          </div>
        ) : documents.length === 0 ? (
          <div className="p-16 text-center space-y-3">
            <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <p className="font-bold text-slate-800 text-base">Queue is Clear</p>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              {activeTab === 'admin_uploads'
                ? 'There are currently no admin-delegated uploads awaiting Super Admin approval.'
                : 'There are currently no pending document submissions.'}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {documents.map((doc) => {
              const isAdminUpload = doc.uploadedBy?.role === 'admin';

              return (
                <div
                  key={doc._id}
                  className="p-5 md:p-6 hover:bg-slate-50/70 transition flex flex-col lg:flex-row lg:items-center justify-between gap-5"
                >
                  {/* Left Section */}
                  <div className="space-y-2 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h3 className="font-bold text-slate-900 text-base line-clamp-1">{doc.title}</h3>
                      <DocumentStatusBadge status={doc.status} />
                      <span className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-md bg-purple-50 text-purple-700 border border-purple-200">
                        <Layers className="w-3 h-3" />
                        v{doc.versionCount || 1}
                      </span>
                      <span className="inline-flex items-center text-xs font-medium text-slate-600 bg-slate-100 px-2.5 py-0.5 rounded-md">
                        <Tag className="w-3 h-3 mr-1 text-slate-400" />
                        {doc.categoryId?.name || 'General'}
                      </span>
                      {isAdminUpload && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-purple-700 bg-purple-100/70 border border-purple-200 px-2 py-0.5 rounded-md">
                          <ShieldAlert className="w-3 h-3" />
                          Admin Delegated Upload
                        </span>
                      )}
                    </div>

                    {doc.description && (
                      <p className="text-xs text-slate-600 line-clamp-2">{doc.description}</p>
                    )}

                    <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 pt-1">
                      <span className="flex items-center gap-1.5 font-medium text-slate-700">
                        <User className="w-3.5 h-3.5 text-slate-400" />
                        Owner: {doc.userId?.fullName} ({doc.userId?.email})
                      </span>
                      <span>•</span>
                      <span className="flex items-center gap-1.5 text-slate-600">
                        <Shield className="w-3.5 h-3.5 text-slate-400" />
                        Uploaded by: {doc.uploadedBy?.fullName} ({doc.uploadedBy?.role})
                      </span>
                      <span>•</span>
                      <span className="flex items-center gap-1 text-slate-400">
                        <Clock className="w-3.5 h-3.5" />
                        Submitted: {formatDate(doc.updatedAt || doc.createdAt)}
                      </span>
                    </div>
                  </div>

                  {/* Right Section: Action Buttons */}
                  <div className="flex items-center gap-2 self-end lg:self-center flex-shrink-0">
                    <button
                      onClick={() => setInspectDocId(doc._id)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-xl hover:bg-slate-50 transition shadow-2xs"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      Inspect
                    </button>

                    {doc.currentVersionId && (
                      <button
                        onClick={() => handleDownload(doc)}
                        disabled={downloadingId === doc._id}
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-xl hover:bg-slate-50 transition shadow-2xs disabled:opacity-50"
                        title="Download Attached File"
                      >
                        <Download className="w-3.5 h-3.5" />
                        {downloadingId === doc._id ? 'Downloading...' : 'Download'}
                      </button>
                    )}

                    <button
                      onClick={() => setReviewTarget({ doc, mode: 'reject' })}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-red-700 bg-red-50 hover:bg-red-100/80 border border-red-200 rounded-xl transition shadow-2xs"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      Reject
                    </button>

                    <button
                      onClick={() => setReviewTarget({ doc, mode: 'approve' })}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl transition shadow-2xs"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Approve
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Pagination */}
        {pagination.totalPages > 1 && (
          <div className="px-6 py-3.5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500 bg-slate-50/50">
            <span>
              Page {pagination.page} of {pagination.totalPages} ({pagination.total} total items)
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => fetchQueue(pagination.page - 1)}
                disabled={pagination.page <= 1}
                className="p-1.5 rounded-lg border border-slate-200 hover:bg-white disabled:opacity-40 transition"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={() => fetchQueue(pagination.page + 1)}
                disabled={pagination.page >= pagination.totalPages}
                className="p-1.5 rounded-lg border border-slate-200 hover:bg-white disabled:opacity-40 transition"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Document Details Modal */}
      {inspectDocId && (
        <DocumentDetailsModal
          documentId={inspectDocId}
          isOpen={Boolean(inspectDocId)}
          onClose={() => setInspectDocId(null)}
          currentUser={user}
          onReviewed={() => {
            fetchQueue(pagination.page);
          }}
        />
      )}

      {/* Review Action Modal */}
      {reviewTarget && (
        <ReviewActionModal
          document={reviewTarget.doc}
          mode={reviewTarget.mode}
          isOpen={Boolean(reviewTarget)}
          onClose={() => setReviewTarget(null)}
          onSuccess={() => {
            fetchQueue(pagination.page);
          }}
        />
      )}
    </div>
  );
};

export default ApprovalQueue;

