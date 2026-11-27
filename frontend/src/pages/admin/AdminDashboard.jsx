import { useState, useEffect } from 'react';
import { Routes, Route, Navigate, Link } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  FileText,
  Clock,
  CheckCircle,
  XCircle,
  BarChart2,
  User,
  ArrowRight,
  Upload,
  Bell,
  Eye,
  CheckCircle2,
  Layers,
  Tag,
  ShieldCheck,
} from 'lucide-react';
import DashboardLayout from '../../components/layouts/DashboardLayout';
import ProfilePage from '../auth/ProfilePage';
import ChangePasswordPage from '../auth/ChangePasswordPage';
import AssignedUsers from './AssignedUsers';
import UserDetailsPage from '../common/UserDetailsPage';
import PendingApprovals from './PendingApprovals';
import MyDocuments from '../user/MyDocuments';
import UploadDocument from '../user/UploadDocument';
import NotificationsPage from '../common/NotificationsPage';
import ReportsPage from '../common/ReportsPage';
import DocumentDetailsModal from '../common/DocumentDetailsModal';
import ReviewActionModal from '../common/ReviewActionModal';
import { DocumentStatusBadge } from '../../components/common/DocumentStatusBadge';
import { usersAPI, documentsAPI } from '../../api';
import { useAuth } from '../../context/AuthContext';

const navItems = [
  { label: 'Dashboard',        to: '/admin/dashboard',     icon: LayoutDashboard },
  { label: 'Assigned Users',   to: '/admin/users',         icon: Users },
  { label: 'All Documents',    to: '/admin/documents',     icon: FileText },
  { label: 'Upload Document',  to: '/admin/upload',        icon: Upload },
  { label: 'Pending Approvals',to: '/admin/pending',       icon: Clock },
  { label: 'Approved',         to: '/admin/approved',      icon: CheckCircle },
  { label: 'Rejected',         to: '/admin/rejected',      icon: XCircle },
  { label: 'Notifications',    to: '/admin/notifications', icon: Bell },
  { label: 'Reports',          to: '/admin/reports',       icon: BarChart2 },
  { label: 'Profile',          to: '/admin/profile',       icon: User },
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
    totalAssignedUsers: 0,
    activeAssignedUsers: 0,
  });
  const [docStats, setDocStats] = useState({
    total: 0,
    pending: 0,
    approved: 0,
    rejected: 0,
  });
  const [pendingQueue, setPendingQueue] = useState([]);
  const [recentUsers, setRecentUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  // Modals
  const [inspectDocId, setInspectDocId] = useState(null);
  const [reviewTarget, setReviewTarget] = useState(null);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const [userStatsRes, docStatsRes, queueRes, usersListRes] = await Promise.allSettled([
        usersAPI.getUserStats(),
        documentsAPI.getDocumentStats(),
        documentsAPI.getApprovalQueue({ limit: 4 }),
        usersAPI.getUsers({ limit: 4 }),
      ]);

      if (userStatsRes.status === 'fulfilled' && userStatsRes.value?.data?.stats) {
        setStats(userStatsRes.value.data.stats);
      }
      if (docStatsRes.status === 'fulfilled' && docStatsRes.value?.data?.stats) {
        setDocStats(docStatsRes.value.data.stats);
      }
      if (queueRes.status === 'fulfilled' && queueRes.value?.data?.documents) {
        setPendingQueue(queueRes.value.data.documents);
      }
      if (usersListRes.status === 'fulfilled' && usersListRes.value?.data?.users) {
        setRecentUsers(usersListRes.value.data.users);
      }
    } catch (err) {
      console.error('Failed to load admin overview:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  return (
    <div className="space-y-6">
      {/* Welcome Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Admin Dashboard</h1>
          <p className="text-slate-500 text-sm mt-0.5">
            Welcome back, <span className="font-semibold text-slate-700">{user?.fullName}</span>. Overview of assigned users and pending approvals.
          </p>
        </div>
        <Link
          to="/admin/upload"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs md:text-sm font-semibold shadow-xs transition self-start sm:self-auto"
        >
          <Upload className="w-4 h-4" />
          Upload on User Behalf
        </Link>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: 'Assigned Users',
            value: stats.totalAssignedUsers,
            color: 'border-purple-500',
            bg: 'bg-purple-50 text-purple-700',
            icon: Users,
            link: '/admin/users',
          },
          {
            label: 'Pending Approvals',
            value: docStats.pending,
            color: 'border-amber-500',
            bg: 'bg-amber-50 text-amber-700',
            icon: Clock,
            link: '/admin/pending',
          },
          {
            label: 'Approved Documents',
            value: docStats.approved,
            color: 'border-emerald-500',
            bg: 'bg-emerald-50 text-emerald-700',
            icon: CheckCircle,
            link: '/admin/approved',
          },
          {
            label: 'Total Submissions',
            value: docStats.total,
            color: 'border-blue-500',
            bg: 'bg-blue-50 text-blue-700',
            icon: FileText,
            link: '/admin/documents',
          },
        ].map(({ label, value, color, bg, icon: Icon, link }) => (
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
              <p className="text-3xl font-bold text-slate-800">{loading ? '...' : value}</p>
              <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-slate-600 transition -translate-x-1 group-hover:translate-x-0" />
            </div>
          </Link>
        ))}
      </div>

      {/* Two Column Layout: Pending Approvals & Assigned Users */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left Column: Submissions Awaiting Approval */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
            <div>
              <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                <Clock className="w-4 h-4 text-amber-500" />
                Submissions Awaiting Approval
              </h2>
              <p className="text-[11px] text-slate-400">Direct review queue for assigned users</p>
            </div>
            <Link
              to="/admin/pending"
              className="text-xs font-semibold text-purple-600 hover:text-purple-800 transition inline-flex items-center gap-1"
            >
              View Queue ({docStats.pending})
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="divide-y divide-slate-100 flex-1">
            {loading ? (
              <div className="p-8 text-center text-xs text-slate-400">Loading pending reviews...</div>
            ) : pendingQueue.length === 0 ? (
              <div className="p-8 text-center space-y-1.5">
                <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto" />
                <p className="text-xs font-semibold text-slate-700">Approval Queue is Clear</p>
                <p className="text-[11px] text-slate-400">All submissions from assigned users have been reviewed.</p>
              </div>
            ) : (
              pendingQueue.map((doc) => (
                <div key={doc._id} className="p-4 hover:bg-slate-50/70 transition flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-semibold text-slate-800 text-xs truncate">{doc.title}</p>
                      <DocumentStatusBadge status={doc.status} />
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                      {doc.userId?.fullName} • {doc.categoryId?.name || 'General'} • v{doc.versionCount || 1}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    <button
                      onClick={() => setInspectDocId(doc._id)}
                      className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 transition"
                      title="Inspect Details"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setReviewTarget({ doc, mode: 'reject' })}
                      className="px-2.5 py-1 text-[11px] font-bold text-red-700 bg-red-50 hover:bg-red-100 rounded-lg transition"
                    >
                      Reject
                    </button>
                    <button
                      onClick={() => setReviewTarget({ doc, mode: 'approve' })}
                      className="px-2.5 py-1 text-[11px] font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition"
                    >
                      Approve
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right Column: Assigned Users Directory */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
            <div>
              <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                <Users className="w-4 h-4 text-purple-600" />
                Assigned Users Overview
              </h2>
              <p className="text-[11px] text-slate-400">Users allocated to your administration</p>
            </div>
            <Link
              to="/admin/users"
              className="text-xs font-semibold text-purple-600 hover:text-purple-800 transition inline-flex items-center gap-1"
            >
              All Users ({stats.totalAssignedUsers})
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="divide-y divide-slate-100 flex-1">
            {loading ? (
              <div className="p-8 text-center text-xs text-slate-400">Loading assigned users...</div>
            ) : recentUsers.length === 0 ? (
              <div className="p-8 text-center space-y-1.5">
                <Users className="w-8 h-8 text-slate-300 mx-auto" />
                <p className="text-xs font-semibold text-slate-700">No Users Assigned Yet</p>
                <p className="text-[11px] text-slate-400">Super Administrator can allocate users to your account.</p>
              </div>
            ) : (
              recentUsers.map((u) => (
                <Link
                  key={u._id}
                  to={`/admin/users/${u._id}`}
                  className="p-4 hover:bg-purple-50/50 transition flex items-center justify-between gap-3 group"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center text-xs font-bold flex-shrink-0 group-hover:scale-105 transition">
                      {(u.fullName?.[0] || 'U').toUpperCase()}
                    </div>
                    <div className="truncate">
                      <p className="font-semibold text-slate-800 text-xs truncate group-hover:text-purple-700 transition">
                        {u.fullName}
                      </p>
                      <p className="text-[11px] text-slate-400 truncate">{u.email}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                        u.status === 'active'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {u.status || 'Active'}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-purple-600 group-hover:translate-x-0.5 transition" />
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Document Details Modal */}
      {inspectDocId && (
        <DocumentDetailsModal
          documentId={inspectDocId}
          isOpen={Boolean(inspectDocId)}
          onClose={() => setInspectDocId(null)}
          currentUser={user}
          onReviewed={() => fetchDashboardData()}
        />
      )}

      {/* Review Action Modal */}
      {reviewTarget && (
        <ReviewActionModal
          document={reviewTarget.doc}
          mode={reviewTarget.mode}
          isOpen={Boolean(reviewTarget)}
          onClose={() => setReviewTarget(null)}
          onSuccess={() => fetchDashboardData()}
        />
      )}
    </div>
  );
};

const ComingSoon = ({ label }) => (
  <div className="flex flex-col items-center justify-center h-64 text-slate-400 bg-white rounded-xl border border-slate-200">
    <FileText className="w-12 h-12 mb-3 opacity-30 text-slate-400" />
    <p className="font-semibold text-slate-700">{label}</p>
    <p className="text-xs mt-1 text-slate-400">Scheduled for implementation in Phase 9</p>
  </div>
);

const AdminDashboard = () => (
  <DashboardLayout navItems={navItems}>
    <Routes>
      <Route index element={<Overview />} />
      <Route path="dashboard" element={<Overview />} />
      <Route path="users" element={<AssignedUsers />} />
      <Route path="users/:id" element={<UserDetailsPage role="admin" />} />
      <Route path="documents" element={<MyDocuments titlePrefix="Assigned Users' Documents" />} />
      <Route path="upload" element={<UploadDocument />} />
      <Route path="pending" element={<PendingApprovals />} />
      <Route path="approved" element={<MyDocuments forcedStatus="approved" titlePrefix="Approved Documents" />} />
      <Route path="rejected" element={<MyDocuments forcedStatus="rejected" titlePrefix="Rejected Documents" />} />
      <Route path="notifications" element={<NotificationsPage />} />
      <Route path="reports" element={<ReportsPage />} />
      <Route path="profile" element={<ProfilePage />} />
      <Route path="change-password" element={<ChangePasswordPage />} />
      <Route path="*" element={<Navigate to="dashboard" replace />} />
    </Routes>
  </DashboardLayout>
);

export default AdminDashboard;
