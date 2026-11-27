import { useState, useEffect } from 'react';
import { Routes, Route, Navigate, Link } from 'react-router-dom';
import {
  LayoutDashboard,
  FileText,
  Upload,
  Clock,
  CheckCircle,
  XCircle,
  User,
  Bell,
  ArrowRight,
  Eye,
  Plus,
  Layers,
  Tag,
  Download,
} from 'lucide-react';
import DashboardLayout from '../../components/layouts/DashboardLayout';
import ProfilePage from '../auth/ProfilePage';
import ChangePasswordPage from '../auth/ChangePasswordPage';
import NotificationsPage from '../common/NotificationsPage';
import UploadDocument from './UploadDocument';
import MyDocuments from './MyDocuments';
import { documentsAPI } from '../../api';
import { DocumentStatusBadge } from '../../components/common/DocumentStatusBadge';
import DocumentDetailsModal from '../common/DocumentDetailsModal';
import { useAuth } from '../../context/AuthContext';

const navItems = [
  { label: 'Dashboard',       to: '/user/dashboard',     icon: LayoutDashboard },
  { label: 'Upload Document', to: '/user/upload',        icon: Upload },
  { label: 'My Documents',    to: '/user/documents',     icon: FileText },
  { label: 'Pending',         to: '/user/pending',       icon: Clock },
  { label: 'Approved',        to: '/user/approved',      icon: CheckCircle },
  { label: 'Rejected',        to: '/user/rejected',      icon: XCircle },
  { label: 'Notifications',   to: '/user/notifications', icon: Bell },
  { label: 'Profile',         to: '/user/profile',       icon: User },
];

const formatDate = (dateString) => {
  if (!dateString) return '—';
  return new Date(dateString).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

const Overview = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    approved: 0,
    rejected: 0,
    drafts: 0,
  });
  const [recentDocs, setRecentDocs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [inspectDocId, setInspectDocId] = useState(null);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [statsRes, docsRes] = await Promise.allSettled([
        documentsAPI.getDocumentStats(),
        documentsAPI.getDocuments({ limit: 5 }),
      ]);

      if (statsRes.status === 'fulfilled' && statsRes.value?.data?.stats) {
        setStats(statsRes.value.data.stats);
      }
      if (docsRes.status === 'fulfilled' && docsRes.value?.data?.documents) {
        setRecentDocs(docsRes.value.data.documents);
      }
    } catch (err) {
      console.error('Failed to load user overview:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const cards = [
    {
      label: 'My Documents',
      value: stats.total,
      color: 'border-blue-500',
      bg: 'bg-blue-50 text-blue-700',
      icon: FileText,
      link: '/user/documents',
    },
    {
      label: 'Pending Approvals',
      value: stats.pending,
      color: 'border-amber-500',
      bg: 'bg-amber-50 text-amber-700',
      icon: Clock,
      link: '/user/pending',
    },
    {
      label: 'Approved Documents',
      value: stats.approved,
      color: 'border-emerald-500',
      bg: 'bg-emerald-50 text-emerald-700',
      icon: CheckCircle,
      link: '/user/approved',
    },
    {
      label: 'Action Needed (Rejected)',
      value: stats.rejected,
      color: 'border-red-500',
      bg: 'bg-red-50 text-red-700',
      icon: XCircle,
      link: '/user/rejected',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">User Dashboard</h1>
          <p className="text-slate-500 text-sm mt-0.5">
            Welcome back, <span className="font-semibold text-slate-700">{user?.fullName}</span>! Here is your document overview.
          </p>
        </div>

        <Link
          to="/user/upload"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs md:text-sm font-semibold shadow-xs transition self-start sm:self-auto"
        >
          <Upload className="w-4 h-4" />
          Upload New Document
        </Link>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map(({ label, value, color, bg, icon: Icon, link }) => (
          <Link
            key={label}
            to={link}
            className={`bg-white rounded-2xl border-l-4 ${color} p-5 shadow-xs border border-slate-200/80 hover:shadow-md transition group`}
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                {label}
              </span>
              <div className={`w-8 h-8 rounded-xl ${bg} flex items-center justify-center`}>
                <Icon className="w-4 h-4" />
              </div>
            </div>
            <div className="flex items-baseline justify-between">
              <p className="text-3xl font-bold text-slate-800">
                {loading ? '...' : value}
              </p>
              <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-slate-600 transition -translate-x-1 group-hover:translate-x-0" />
            </div>
          </Link>
        ))}
      </div>

      {/* Recent Document Submissions Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-800">Recent Document Submissions</h2>
            <p className="text-xs text-slate-500">Your latest uploaded files and approval states</p>
          </div>
          <Link
            to="/user/documents"
            className="text-xs font-semibold text-blue-600 hover:text-blue-800 transition inline-flex items-center gap-1"
          >
            View All
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {loading ? (
          <div className="p-8 text-center text-slate-400 text-xs">Loading recent submissions...</div>
        ) : recentDocs.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <FileText className="w-10 h-10 text-slate-300 mx-auto" />
            <p className="text-sm font-semibold text-slate-700">No documents uploaded yet</p>
            <p className="text-xs text-slate-400">Get started by submitting your first document.</p>
            <Link
              to="/user/upload"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 transition mt-2"
            >
              <Plus className="w-3.5 h-3.5" />
              Upload Now
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/60 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  <th className="py-3 px-4">Title</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Version</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {recentDocs.map((doc) => (
                  <tr key={doc._id} className="hover:bg-slate-50/60 transition">
                    <td className="py-3 px-4">
                      <p className="font-semibold text-slate-800 line-clamp-1">{doc.title}</p>
                      <p className="text-[11px] text-slate-400 truncate max-w-xs">
                        {doc.currentVersionId?.originalFileName || 'No file'}
                      </p>
                    </td>

                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className="inline-flex items-center text-xs font-medium text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md">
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

                    <td className="py-3 px-4 whitespace-nowrap text-slate-500">
                      {formatDate(doc.updatedAt || doc.createdAt)}
                    </td>

                    <td className="py-3 px-4 whitespace-nowrap text-right">
                      <button
                        onClick={() => setInspectDocId(doc._id)}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 transition"
                        title="View Document Details"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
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
        />
      )}
    </div>
  );
};

const UserDashboard = () => (
  <DashboardLayout navItems={navItems}>
    <Routes>
      <Route index element={<Overview />} />
      <Route path="dashboard" element={<Overview />} />
      <Route path="upload" element={<UploadDocument />} />
      <Route path="documents" element={<MyDocuments titlePrefix="My Documents" />} />
      <Route path="pending" element={<MyDocuments forcedStatus="pending_approval" titlePrefix="Pending Approvals" />} />
      <Route path="approved" element={<MyDocuments forcedStatus="approved" titlePrefix="Approved Documents" />} />
      <Route path="rejected" element={<MyDocuments forcedStatus="rejected" titlePrefix="Rejected Documents" />} />
      <Route path="notifications" element={<NotificationsPage />} />
      <Route path="profile" element={<ProfilePage />} />
      <Route path="change-password" element={<ChangePasswordPage />} />
      <Route path="*" element={<Navigate to="dashboard" replace />} />
    </Routes>
  </DashboardLayout>
);

export default UserDashboard;
