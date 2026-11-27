import { useState, useEffect } from 'react';
import { Routes, Route, Navigate, Link } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  UserCheck,
  UserPlus,
  FileText,
  FolderOpen,
  BarChart2,
  ClipboardList,
  Settings,
  Shield,
  User,
  CheckCircle,
  Clock,
  ArrowRight,
  Bell,
  Eye,
  CheckCircle2,
  ShieldAlert,
  Layers,
  Upload,
} from 'lucide-react';
import DashboardLayout from '../../components/layouts/DashboardLayout';
import ProfilePage from '../auth/ProfilePage';
import ChangePasswordPage from '../auth/ChangePasswordPage';
import AdminManagement from './AdminManagement';
import UserManagement from './UserManagement';
import UserDetailsPage from '../common/UserDetailsPage';
import AssignUsers from './AssignUsers';
import CategoryManagement from './CategoryManagement';
import ApprovalQueue from './ApprovalQueue';
import MyDocuments from '../user/MyDocuments';
import UploadDocument from '../user/UploadDocument';
import NotificationsPage from '../common/NotificationsPage';
import ReportsPage from '../common/ReportsPage';
import AuditLogsPage from './AuditLogsPage';
import SettingsPage from './SettingsPage';
import DocumentDetailsModal from '../common/DocumentDetailsModal';
import ReviewActionModal from '../common/ReviewActionModal';
import { DocumentStatusBadge } from '../../components/common/DocumentStatusBadge';
import { usersAPI, documentsAPI } from '../../api';
import { useAuth } from '../../context/AuthContext';

const navItems = [
  { label: 'Dashboard',      to: '/superadmin/dashboard',     icon: LayoutDashboard },
  { label: 'Admins',         to: '/superadmin/admins',        icon: Shield },
  { label: 'Users',          to: '/superadmin/users',         icon: Users },
  { label: 'Assign Users',   to: '/superadmin/assign',        icon: UserPlus },
  { label: 'Documents',      to: '/superadmin/documents',     icon: FileText },
  { label: 'Categories',     to: '/superadmin/categories',    icon: FolderOpen },
  { label: 'Approval Queue', to: '/superadmin/approvals',     icon: UserCheck },
  { label: 'Notifications',  to: '/superadmin/notifications', icon: Bell },
  { label: 'Reports',        to: '/superadmin/reports',       icon: BarChart2 },
  { label: 'Audit Logs',     to: '/superadmin/audit',         icon: ClipboardList },
  { label: 'Settings',       to: '/superadmin/settings',      icon: Settings },
  { label: 'Profile',        to: '/superadmin/profile',       icon: User },
];

const Overview = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState({
    totalAdmins: 0,
    totalUsers: 0,
    activeUsers: 0,
    inactiveUsers: 0,
  });
  const [docStats, setDocStats] = useState({
    total: 0,
    pending: 0,
    approved: 0,
    rejected: 0,
  });
  const [workload, setWorkload] = useState([]);
  const [pendingQueue, setPendingQueue] = useState([]);
  const [loading, setLoading] = useState(true);

  // Modals
  const [inspectDocId, setInspectDocId] = useState(null);
  const [reviewTarget, setReviewTarget] = useState(null);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const [userStatsRes, docStatsRes, workloadRes, queueRes] = await Promise.allSettled([
        usersAPI.getUserStats(),
        documentsAPI.getDocumentStats(),
        usersAPI.getAdminsWorkload(),
        documentsAPI.getApprovalQueue({ limit: 4 }),
      ]);

      if (userStatsRes.status === 'fulfilled' && userStatsRes.value?.data?.stats) {
        setStats(userStatsRes.value.data.stats);
      }
      if (docStatsRes.status === 'fulfilled' && docStatsRes.value?.data?.stats) {
        setDocStats(docStatsRes.value.data.stats);
      }
      if (workloadRes.status === 'fulfilled' && workloadRes.value?.data?.workload) {
        setWorkload(workloadRes.value.data.workload);
      }
      if (queueRes.status === 'fulfilled' && queueRes.value?.data?.documents) {
        setPendingQueue(queueRes.value.data.documents);
      }
    } catch (err) {
      console.error('Failed to load superadmin overview:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const cards = [
    {
      label: 'Total Admins',
      value: stats.totalAdmins,
      color: 'border-purple-500',
      bg: 'bg-purple-50 text-purple-700',
      icon: Shield,
      link: '/superadmin/admins',
    },
    {
      label: 'Total Users',
      value: stats.totalUsers,
      color: 'border-blue-500',
      bg: 'bg-blue-50 text-blue-700',
      icon: Users,
      link: '/superadmin/users',
    },
    {
      label: 'Pending Approvals',
      value: docStats.pending,
      color: 'border-amber-500',
      bg: 'bg-amber-50 text-amber-700',
      icon: Clock,
      link: '/superadmin/approvals',
    },
    {
      label: 'Total Documents',
      value: docStats.total,
      color: 'border-emerald-500',
      bg: 'bg-emerald-50 text-emerald-700',
      icon: FileText,
      link: '/superadmin/documents',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Welcome Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Super Administrator Dashboard</h1>
          <p className="text-slate-500 text-sm mt-0.5">
            System overview, organizational workload distribution, and document review queues.
          </p>
        </div>
        <Link
          to="/superadmin/upload"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs md:text-sm font-semibold shadow-xs transition self-start sm:self-auto"
        >
          <Upload className="w-4 h-4" />
          Direct Document Upload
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

      {/* Two-Column Layout: Workload Distribution & Pending Queue */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left Column: Admin Workload Distribution */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
            <div>
              <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                <BarChart2 className="w-4 h-4 text-purple-600" />
                Admin Workload Allocation
              </h2>
              <p className="text-[11px] text-slate-400">User assignment distribution across active administrators</p>
            </div>
            <Link
              to="/superadmin/assign"
              className="text-xs font-semibold text-purple-600 hover:text-purple-800 transition inline-flex items-center gap-1"
            >
              Rebalance
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="p-5 space-y-4 flex-1">
            {loading ? (
              <div className="p-8 text-center text-xs text-slate-400">Loading workload statistics...</div>
            ) : workload.length === 0 ? (
              <div className="p-8 text-center space-y-1">
                <Users className="w-8 h-8 text-slate-300 mx-auto" />
                <p className="text-xs font-semibold text-slate-700">No Administrators Configured</p>
                <p className="text-[11px] text-slate-400">Create administrator accounts to begin user allocation.</p>
              </div>
            ) : (
              workload.map((admin) => (
                <div key={admin._id} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-800">{admin.fullName}</span>
                    <span className="text-slate-500">
                      <strong>{admin.assignedUsersCount}</strong> users ({admin.workloadPercentage}%)
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                    <div
                      className="bg-purple-600 h-2 rounded-full transition-all duration-500"
                      style={{ width: `${Math.min(100, admin.workloadPercentage)}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[10px] text-slate-400 pt-0.5">
                    <span>{admin.activeUsersCount} Active</span>
                    <span>{admin.inactiveUsersCount} Inactive/Suspended</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right Column: Pending Approvals & Delegations */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
            <div>
              <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                <Clock className="w-4 h-4 text-amber-500" />
                Pending Approval Queue
              </h2>
              <p className="text-[11px] text-slate-400">Items awaiting reviewer approval or escalation</p>
            </div>
            <Link
              to="/superadmin/approvals"
              className="text-xs font-semibold text-emerald-600 hover:text-emerald-800 transition inline-flex items-center gap-1"
            >
              Full Queue ({docStats.pending})
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="divide-y divide-slate-100 flex-1">
            {loading ? (
              <div className="p-8 text-center text-xs text-slate-400">Loading pending items...</div>
            ) : pendingQueue.length === 0 ? (
              <div className="p-8 text-center space-y-1.5">
                <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto" />
                <p className="text-xs font-semibold text-slate-700">All Approvals Clear</p>
                <p className="text-[11px] text-slate-400">No submissions currently pending review in the system.</p>
              </div>
            ) : (
              pendingQueue.map((doc) => {
                const isAdminUpload = doc.uploadedBy?.role === 'admin';

                return (
                  <div key={doc._id} className="p-4 hover:bg-slate-50/70 transition flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="font-semibold text-slate-800 text-xs truncate">{doc.title}</p>
                        <DocumentStatusBadge status={doc.status} />
                        {isAdminUpload && (
                          <span className="text-[10px] font-bold text-purple-700 bg-purple-100 px-1.5 py-0.5 rounded">
                            Admin Upload
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                        Owner: {doc.userId?.fullName} • {doc.categoryId?.name || 'General'} • v{doc.versionCount || 1}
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
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Quick Management Actions Grid */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
        <h2 className="text-sm font-bold text-slate-800 mb-4 uppercase tracking-wider text-xs">
          System Administration Quick Actions
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Link
            to="/superadmin/admins"
            className="flex items-center gap-3.5 p-4 rounded-xl border border-slate-100 bg-slate-50/70 hover:bg-purple-50/50 hover:border-purple-200 transition"
          >
            <div className="w-10 h-10 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center flex-shrink-0 shadow-2xs">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <p className="font-semibold text-slate-800 text-xs">Manage Admins</p>
              <p className="text-[11px] text-slate-500">Create & configure admins</p>
            </div>
          </Link>

          <Link
            to="/superadmin/users"
            className="flex items-center gap-3.5 p-4 rounded-xl border border-slate-100 bg-slate-50/70 hover:bg-blue-50/50 hover:border-blue-200 transition"
          >
            <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center flex-shrink-0 shadow-2xs">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <p className="font-semibold text-slate-800 text-xs">Manage Users</p>
              <p className="text-[11px] text-slate-500">Create & monitor accounts</p>
            </div>
          </Link>

          <Link
            to="/superadmin/assign"
            className="flex items-center gap-3.5 p-4 rounded-xl border border-slate-100 bg-slate-50/70 hover:bg-purple-50/50 hover:border-purple-200 transition"
          >
            <div className="w-10 h-10 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center flex-shrink-0 shadow-2xs">
              <UserPlus className="w-5 h-5" />
            </div>
            <div>
              <p className="font-semibold text-slate-800 text-xs">Assign Users</p>
              <p className="text-[11px] text-slate-500">Balance admin workload</p>
            </div>
          </Link>

          <Link
            to="/superadmin/categories"
            className="flex items-center gap-3.5 p-4 rounded-xl border border-slate-100 bg-slate-50/70 hover:bg-emerald-50/50 hover:border-emerald-200 transition"
          >
            <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center flex-shrink-0 shadow-2xs">
              <FolderOpen className="w-5 h-5" />
            </div>
            <div>
              <p className="font-semibold text-slate-800 text-xs">Form Builder</p>
              <p className="text-[11px] text-slate-500">Dynamic category schemas</p>
            </div>
          </Link>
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

const SuperAdminDashboard = () => (
  <DashboardLayout navItems={navItems}>
    <Routes>
      <Route index element={<Overview />} />
      <Route path="dashboard" element={<Overview />} />
      <Route path="admins" element={<AdminManagement />} />
      <Route path="users" element={<UserManagement />} />
      <Route path="users/:id" element={<UserDetailsPage role="superadmin" />} />
      <Route path="assign" element={<AssignUsers />} />
      <Route path="documents" element={<MyDocuments titlePrefix="All System Documents" />} />
      <Route path="upload" element={<UploadDocument />} />
      <Route path="categories" element={<CategoryManagement />} />
      <Route path="approvals" element={<ApprovalQueue />} />
      <Route path="notifications" element={<NotificationsPage />} />
      <Route path="reports" element={<ReportsPage />} />
      <Route path="audit" element={<AuditLogsPage />} />
      <Route path="settings" element={<SettingsPage />} />
      <Route path="profile" element={<ProfilePage />} />
      <Route path="change-password" element={<ChangePasswordPage />} />
      <Route path="*" element={<Navigate to="dashboard" replace />} />
    </Routes>
  </DashboardLayout>
);

export default SuperAdminDashboard;
