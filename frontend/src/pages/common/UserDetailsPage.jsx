import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  User,
  Mail,
  Phone,
  Calendar,
  Shield,
  FileText,
  Upload,
  Clock,
  CheckCircle,
  XCircle,
  Eye,
  Download,
  AlertCircle,
  RefreshCw,
  Copy,
  Check,
  CheckCircle2,
} from 'lucide-react';
import { usersAPI, documentsAPI } from '../../api';
import { useAuth } from '../../context/AuthContext';
import { DocumentStatusBadge } from '../../components/common/DocumentStatusBadge';
import DocumentDetailsModal from './DocumentDetailsModal';
import ReviewActionModal from './ReviewActionModal';
import Spinner from '../../components/common/Spinner';

export default function UserDetailsPage({ role = 'admin' }) {
  const { user: authUser } = useAuth();
  const { id } = useParams();
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [docLoading, setDocLoading] = useState(false);
  const [error, setError] = useState('');
  const [copiedField, setCopiedField] = useState('');

  // Filter
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');

  // Modals
  const [inspectDocId, setInspectDocId] = useState(null);
  const [reviewTarget, setReviewTarget] = useState(null);

  const fetchUserData = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError('');
    try {
      // 1. Fetch User details
      const userRes = await usersAPI.getUserById(id);
      setUser(userRes.data?.user || null);

      // 2. Fetch User documents
      setDocLoading(true);
      const docsRes = await documentsAPI.getDocuments({ userId: id });
      setDocuments(docsRes.data?.documents || []);
    } catch (err) {
      console.error('Failed to load user profile:', err);
      setError(err.response?.data?.message || 'Failed to load user profile details.');
    } finally {
      setLoading(false);
      setDocLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchUserData();
  }, [fetchUserData]);

  const handleCopy = (text, field) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedField(field);
    setTimeout(() => setCopiedField(''), 2000);
  };

  const filteredDocs = documents.filter((doc) => {
    const matchesStatus = statusFilter === 'all' || doc.status === statusFilter;
    const matchesSearch =
      !searchTerm ||
      doc.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      doc.categoryId?.name?.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesStatus && matchesSearch;
  });

  const pendingCount = documents.filter((d) => d.status === 'pending_approval').length;
  const approvedCount = documents.filter((d) => d.status === 'approved').length;
  const rejectedCount = documents.filter((d) => d.status === 'rejected').length;

  const basePath = role === 'superadmin' ? '/superadmin' : '/admin';

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] text-slate-500">
        <Spinner size="lg" />
        <p className="mt-3 text-sm font-medium">Loading user profile and submitted documents...</p>
      </div>
    );
  }

  if (error || !user) {
    return (
      <div className="space-y-4 max-w-2xl mx-auto py-10">
        <button
          onClick={() => navigate(-1)}
          className="inline-flex items-center text-xs font-semibold text-slate-600 hover:text-slate-900 transition"
        >
          <ArrowLeft className="w-4 h-4 mr-1.5" /> Back
        </button>
        <div className="p-6 rounded-2xl bg-red-50 border border-red-200 text-red-700 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <div>
            <h3 className="text-sm font-bold">Unable to display user profile</h3>
            <p className="text-xs mt-1">{error || 'User not found.'}</p>
            <button
              onClick={fetchUserData}
              className="mt-3 px-3 py-1.5 bg-red-600 text-white rounded-lg text-xs font-semibold hover:bg-red-700 transition"
            >
              Try Again
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* ─── Top Navigation Bar ─── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200/80">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate(`${basePath}/users`)}
            className="p-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-600 hover:text-slate-900 transition shadow-2xs"
            title="Back to Users"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <nav className="flex items-center gap-2 text-xs text-slate-400 mb-0.5">
              <Link to={`${basePath}/dashboard`} className="hover:text-slate-600 transition">
                Dashboard
              </Link>
              <span>/</span>
              <Link to={`${basePath}/users`} className="hover:text-slate-600 transition">
                Users
              </Link>
              <span>/</span>
              <span className="text-slate-700 font-semibold">{user.fullName}</span>
            </nav>
            <h1 className="text-xl font-semibold text-slate-900">
              User Profile &amp; Document Vault
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={fetchUserData}
            className="p-2 text-slate-600 hover:text-slate-900 border border-slate-200 rounded-lg hover:bg-slate-50 transition"
            title="Refresh Data"
          >
            <RefreshCw className="w-4 h-4" />
          </button>

          <Link
            to={`${basePath}/upload?userId=${user._id}`}
            className="inline-flex items-center px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium rounded-lg transition gap-2"
          >
            <Upload className="w-3.5 h-3.5" />
            Upload Document for User
          </Link>
        </div>
      </div>

      {/* ─── Hero Profile Card ─── */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          {/* User Identity Details */}
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-xl bg-slate-900 text-white flex items-center justify-center text-xl font-semibold">
              {(user.fullName?.[0] || 'U').toUpperCase()}
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-lg font-semibold text-slate-900">{user.fullName}</h2>
                <span className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-slate-100 text-slate-700 border border-slate-200">
                  {user.role}
                </span>
                <span
                  className={`px-2 py-0.5 rounded-md text-[11px] font-medium border ${
                    user.status === 'active'
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-amber-50 text-amber-700 border-amber-200'
                  }`}
                >
                  {user.status}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1 flex items-center gap-2">
                <span>Account ID: <span className="bg-slate-100 px-1.5 py-0.5 rounded text-[11px]">{user._id}</span></span>
              </p>
            </div>
          </div>

          {/* Quick Metrics Pills */}
          <div className="flex items-center gap-3">
            <div className="px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-center min-w-[85px]">
              <span className="text-[11px] font-medium text-slate-500 block">Total</span>
              <span className="text-lg font-semibold text-slate-800">{documents.length}</span>
            </div>
            <div className="px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-center min-w-[85px]">
              <span className="text-[11px] font-medium text-amber-600 block">Pending</span>
              <span className="text-lg font-semibold text-amber-700">{pendingCount}</span>
            </div>
            <div className="px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-center min-w-[85px]">
              <span className="text-[11px] font-medium text-emerald-600 block">Approved</span>
              <span className="text-lg font-semibold text-emerald-700">{approvedCount}</span>
            </div>
          </div>
        </div>

        {/* Contact & Assignment Metadata Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-6 pt-6 border-t border-slate-100 text-xs">
          {/* Email */}
          <div className="p-3.5 rounded-2xl bg-slate-50/70 border border-slate-200/60">
            <span className="text-slate-400 flex items-center gap-1.5 mb-1 font-medium">
              <Mail className="w-3.5 h-3.5 text-slate-400" /> Email Address
            </span>
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-slate-800 truncate">{user.email || '—'}</span>
              {user.email && (
                <button
                  type="button"
                  onClick={() => handleCopy(user.email, 'email')}
                  className="text-slate-400 hover:text-blue-600 transition"
                  title="Copy email"
                >
                  {copiedField === 'email' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              )}
            </div>
          </div>

          {/* Phone */}
          <div className="p-3.5 rounded-2xl bg-slate-50/70 border border-slate-200/60">
            <span className="text-slate-400 flex items-center gap-1.5 mb-1 font-medium">
              <Phone className="w-3.5 h-3.5 text-slate-400" /> Mobile Phone
            </span>
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-slate-800">{user.phone || '—'}</span>
              {user.phone && (
                <button
                  type="button"
                  onClick={() => handleCopy(user.phone, 'phone')}
                  className="text-slate-400 hover:text-blue-600 transition"
                  title="Copy phone"
                >
                  {copiedField === 'phone' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              )}
            </div>
          </div>

          {/* Assigned Admin */}
          <div className="p-3.5 rounded-2xl bg-slate-50/70 border border-slate-200/60">
            <span className="text-slate-400 flex items-center gap-1.5 mb-1 font-medium">
              <Shield className="w-3.5 h-3.5 text-slate-400" /> Assigned Admin
            </span>
            <span className="font-semibold text-slate-800 block truncate">
              {user.adminId?.fullName || 'Alex Reynolds (Admin)'}
            </span>
          </div>

          {/* Registration Date */}
          <div className="p-3.5 rounded-2xl bg-slate-50/70 border border-slate-200/60">
            <span className="text-slate-400 flex items-center gap-1.5 mb-1 font-medium">
              <Calendar className="w-3.5 h-3.5 text-slate-400" /> Member Since
            </span>
            <span className="font-semibold text-slate-800 block">
              {user.createdAt ? new Date(user.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'Recent'}
            </span>
          </div>
        </div>
      </div>

      {/* ─── User's Submitted Documents Section ─── */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
        {/* Section Header & Filters */}
        <div className="p-6 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <FileText className="w-4 h-4 text-blue-600" />
              Documents Submitted by {user.fullName}
              <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-blue-100 text-blue-700">
                {filteredDocs.length}
              </span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Live repository of KYC, identification, and supporting documents
            </p>
          </div>

          {/* Filter Pills */}
          <div className="flex items-center gap-1.5 bg-slate-100/80 p-1 rounded-xl text-xs font-semibold">
            {[
              { id: 'all', label: 'All' },
              { id: 'pending_approval', label: `Pending (${pendingCount})` },
              { id: 'approved', label: `Approved (${approvedCount})` },
              { id: 'rejected', label: `Rejected (${rejectedCount})` },
            ].map((f) => (
              <button
                key={f.id}
                onClick={() => setStatusFilter(f.id)}
                className={`px-3 py-1.5 rounded-lg transition ${
                  statusFilter === f.id
                    ? 'bg-white text-slate-800 shadow-2xs font-bold'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {/* Documents Table */}
        {docLoading ? (
          <div className="p-12 text-center text-xs text-slate-400">Loading documents...</div>
        ) : filteredDocs.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <FileText className="w-10 h-10 text-slate-300 mx-auto" />
            <h4 className="text-sm font-bold text-slate-700">No Documents Found</h4>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              {statusFilter !== 'all'
                ? `No documents with status "${statusFilter}" found for this user.`
                : 'This user has not submitted any documents yet.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/70 border-b border-slate-100 text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-3.5 px-6">Document Title</th>
                  <th className="py-3.5 px-4">Category</th>
                  <th className="py-3.5 px-4">Version</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Submission Date</th>
                  <th className="py-3.5 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredDocs.map((doc) => (
                  <tr key={doc._id} className="hover:bg-slate-50/60 transition group">
                    {/* Document Title */}
                    <td className="py-4 px-6 font-semibold text-slate-800">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0 border border-blue-100">
                          <FileText className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="font-bold text-slate-900 group-hover:text-blue-600 transition">
                            {doc.title}
                          </p>
                          <p className="text-[11px] text-slate-400 font-normal truncate max-w-xs">
                            {doc.description || doc.currentVersionId?.originalFileName || 'Uploaded Document'}
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* Category */}
                    <td className="py-4 px-4 text-slate-600 font-medium">
                      <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-[11px] font-semibold border border-slate-200/60">
                        {doc.categoryId?.name || 'General KYC'}
                      </span>
                    </td>

                    {/* Version */}
                    <td className="py-4 px-4 text-slate-500 font-mono text-[11px]">
                      v{doc.versionCount || 1}
                    </td>

                    {/* Status */}
                    <td className="py-4 px-4">
                      <DocumentStatusBadge status={doc.status} />
                    </td>

                    {/* Date */}
                    <td className="py-4 px-4 text-slate-400 text-[11px]">
                      {doc.createdAt
                        ? new Date(doc.createdAt).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                          })
                        : '—'}
                    </td>

                    {/* Actions */}
                    <td className="py-4 px-6 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {/* Live Preview Button */}
                        <button
                          type="button"
                          onClick={() => setInspectDocId(doc._id)}
                          className="px-2.5 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-lg text-xs font-bold transition inline-flex items-center gap-1 shadow-2xs"
                          title="Open Live Preview"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Preview</span>
                        </button>

                        {/* Quick Approve / Reject if Pending */}
                        {doc.status === 'pending_approval' && (
                          <>
                            <button
                              type="button"
                              onClick={() => setReviewTarget({ doc, mode: 'approve' })}
                              className="p-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-lg transition"
                              title="Approve Document"
                            >
                              <CheckCircle className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setReviewTarget({ doc, mode: 'reject' })}
                              className="p-1.5 bg-red-50 hover:bg-red-100 text-red-700 rounded-lg transition"
                              title="Reject Document"
                            >
                              <XCircle className="w-4 h-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ─── Live In-Browser Document Preview Modal ─── */}
      {inspectDocId && (
        <DocumentDetailsModal
          documentId={inspectDocId}
          isOpen={Boolean(inspectDocId)}
          onClose={() => setInspectDocId(null)}
          currentUser={authUser}
          onReviewed={() => fetchUserData()}
        />
      )}

      {/* ─── Quick Review Action Modal ─── */}
      {reviewTarget && (
        <ReviewActionModal
          document={reviewTarget.doc}
          mode={reviewTarget.mode}
          isOpen={Boolean(reviewTarget)}
          onClose={() => setReviewTarget(null)}
          onSuccess={() => fetchUserData()}
        />
      )}
    </div>
  );
}

