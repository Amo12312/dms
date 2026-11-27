import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Users, UserPlus, Search, RefreshCw, Trash2, Edit3,
  CheckCircle, AlertCircle, Eye, Phone, Mail, Shield, UserCheck
} from 'lucide-react';
import { usersAPI } from '../../api';
import { StatusBadge } from '../../components/common/Badge';
import Pagination from '../../components/common/Pagination';
import Modal from '../../components/common/Modal';
import FormInput from '../../components/common/FormInput';
import PasswordInput from '../../components/common/PasswordInput';
import Alert from '../../components/common/Alert';
import Spinner from '../../components/common/Spinner';

const UserManagement = () => {
  const [users, setUsers] = useState([]);
  const [adminsList, setAdminsList] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [adminFilter, setAdminFilter] = useState('');
  const [page, setPage] = useState(1);
  const [notification, setNotification] = useState({ type: '', message: '' });

  // Modal states
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [detailsModalOpen, setDetailsModalOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);

  // Form states
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    password: '',
    phone: '',
    adminId: '',
  });
  const [formErrors, setFormErrors] = useState({});
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState('');

  // Fetch all active admins for dropdowns
  const fetchAdminsList = async () => {
    try {
      const { data } = await usersAPI.getAdminsList();
      setAdminsList(data.admins || []);
    } catch (err) {
      console.error('Failed to fetch admins list:', err);
    }
  };

  // Fetch users
  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await usersAPI.getUsers({
        role: 'user',
        search: search.trim() || undefined,
        status: statusFilter || undefined,
        adminId: adminFilter || undefined,
        page,
        limit: 10,
      });
      setUsers(data.users || []);
      setPagination(data.pagination);
    } catch (err) {
      setNotification({
        type: 'error',
        message: err.response?.data?.message || 'Failed to fetch users.',
      });
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, adminFilter, page]);

  useEffect(() => {
    fetchAdminsList();
  }, []);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handleSearchChange = (e) => {
    setSearch(e.target.value);
    setPage(1);
  };

  const handleStatusFilterChange = (e) => {
    setStatusFilter(e.target.value);
    setPage(1);
  };

  const handleAdminFilterChange = (e) => {
    setAdminFilter(e.target.value);
    setPage(1);
  };

  // Open Create Modal
  const handleOpenCreateModal = () => {
    setFormData({ fullName: '', email: '', password: '', phone: '', adminId: '' });
    setFormErrors({});
    setFormError('');
    setCreateModalOpen(true);
  };

  // Submit Create User
  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!formData.fullName.trim()) errs.fullName = 'Full name is required.';
    if (!formData.email.trim()) errs.email = 'Email address is required.';
    if (!formData.password) {
      errs.password = 'Password is required.';
    } else if (formData.password.length < 8) {
      errs.password = 'Password must be at least 8 characters.';
    } else if (!/[A-Z]/.test(formData.password)) {
      errs.password = 'Password must contain at least one uppercase letter (A-Z).';
    } else if (!/[0-9]/.test(formData.password)) {
      errs.password = 'Password must contain at least one number (0-9).';
    } else if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(formData.password)) {
      errs.password = 'Password must contain at least one special character (!@#$%^&*).';
    }

    if (Object.keys(errs).length > 0) {
      setFormErrors(errs);
      return;
    }

    setFormLoading(true);
    setFormError('');
    try {
      await usersAPI.createUser({
        fullName: formData.fullName.trim(),
        email: formData.email.trim().toLowerCase(),
        password: formData.password,
        phone: formData.phone.trim() || null,
        adminId: formData.adminId || null,
        role: 'user',
      });
      setCreateModalOpen(false);
      setNotification({ type: 'success', message: 'User account created successfully.' });
      fetchUsers();
    } catch (err) {
      setFormError(err.response?.data?.message || 'Failed to create user.');
    } finally {
      setFormLoading(false);
    }
  };

  // Quick Reassign Admin
  const handleQuickReassignAdmin = async (userId, newAdminId) => {
    try {
      await usersAPI.updateUser(userId, { adminId: newAdminId || null });
      setNotification({ type: 'success', message: 'Admin assignment updated.' });
      fetchUsers();
    } catch (err) {
      setNotification({
        type: 'error',
        message: err.response?.data?.message || 'Failed to reassign admin.',
      });
    }
  };

  // Toggle Status
  const handleStatusToggle = async (user, newStatus) => {
    try {
      await usersAPI.toggleStatus(user._id, newStatus);
      setNotification({ type: 'success', message: `User status updated to ${newStatus}.` });
      fetchUsers();
    } catch (err) {
      setNotification({
        type: 'error',
        message: err.response?.data?.message || 'Failed to update user status.',
      });
    }
  };

  // Open Edit Modal
  const handleOpenEdit = (user) => {
    setSelectedUser(user);
    setFormData({
      fullName: user.fullName || '',
      email: user.email || '',
      phone: user.phone || '',
      adminId: user.adminId?._id || '',
    });
    setFormErrors({});
    setFormError('');
    setEditModalOpen(true);
  };

  // Submit Edit
  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!formData.fullName.trim()) {
      setFormErrors({ fullName: 'Full name is required.' });
      return;
    }
    setFormLoading(true);
    setFormError('');
    try {
      await usersAPI.updateUser(selectedUser._id, {
        fullName: formData.fullName.trim(),
        phone: formData.phone.trim() || null,
        adminId: formData.adminId || null,
      });
      setEditModalOpen(false);
      setNotification({ type: 'success', message: 'User details updated successfully.' });
      fetchUsers();
    } catch (err) {
      setFormError(err.response?.data?.message || 'Failed to update user.');
    } finally {
      setFormLoading(false);
    }
  };

  // Open Details Modal
  const handleViewDetails = (user) => {
    setSelectedUser(user);
    setDetailsModalOpen(true);
  };

  // Open Delete Modal
  const handleOpenDelete = (user) => {
    setSelectedUser(user);
    setDeleteModalOpen(true);
  };

  // Confirm Delete
  const handleConfirmDelete = async () => {
    if (!selectedUser) return;
    try {
      await usersAPI.deleteUser(selectedUser._id);
      setDeleteModalOpen(false);
      setNotification({ type: 'success', message: 'User account deleted successfully.' });
      fetchUsers();
    } catch (err) {
      setNotification({
        type: 'error',
        message: err.response?.data?.message || 'Failed to delete user.',
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2.5">
            <Users className="w-6 h-6 text-blue-600" />
            User Management
          </h1>
          <p className="text-slate-500 text-sm mt-0.5">
            Manage end-users, assign them to administrators, and control account status.
          </p>
        </div>

        <button
          onClick={handleOpenCreateModal}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-xl shadow-sm transition"
        >
          <UserPlus className="w-4 h-4" />
          Create User
        </button>
      </div>

      {/* Global Alert Notification */}
      {notification.message && (
        <Alert
          type={notification.type}
          message={notification.message}
          className="cursor-pointer"
          onClick={() => setNotification({ type: '', message: '' })}
        />
      )}

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs flex flex-col md:flex-row gap-3 items-center justify-between">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by name, email, phone..."
            value={search}
            onChange={handleSearchChange}
            className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-lg text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
          {/* Admin Filter */}
          <select
            value={adminFilter}
            onChange={handleAdminFilterChange}
            className="px-3 py-2 border border-slate-200 rounded-lg text-sm text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">All Assigned Admins</option>
            {adminsList.map((a) => (
              <option key={a._id} value={a._id}>
                Admin: {a.fullName}
              </option>
            ))}
          </select>

          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={handleStatusFilterChange}
            className="px-3 py-2 border border-slate-200 rounded-lg text-sm text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">All Statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="suspended">Suspended</option>
          </select>

          <button
            onClick={fetchUsers}
            title="Refresh"
            className="p-2 border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50 transition"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-blue-600' : ''}`} />
          </button>
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-600">
            <thead className="bg-slate-50/80 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase tracking-wider">
              <tr>
                <th className="px-6 py-3.5">User Details</th>
                <th className="px-6 py-3.5">Assigned Admin</th>
                <th className="px-6 py-3.5">Contact</th>
                <th className="px-6 py-3.5">Status</th>
                <th className="px-6 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading && users.length === 0 ? (
                <tr>
                  <td colSpan="5" className="px-6 py-12 text-center text-slate-400">
                    <Spinner size="md" color="blue" />
                    <p className="mt-2 text-sm">Loading users...</p>
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan="5" className="px-6 py-12 text-center text-slate-400">
                    <Users className="w-10 h-10 mx-auto text-slate-300 mb-2" />
                    <p className="font-medium text-slate-600">No users found</p>
                    <p className="text-xs mt-0.5">Try adjusting your filters or create a new user account.</p>
                  </td>
                </tr>
              ) : (
                users.map((u) => (
                  <tr key={u._id} className="hover:bg-slate-50/60 transition">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-blue-100 text-blue-700 font-bold flex items-center justify-center text-sm flex-shrink-0">
                          {u.fullName?.[0]?.toUpperCase() || 'U'}
                        </div>
                        <div>
                          <Link
                            to={`/superadmin/users/${u._id}`}
                            className="font-bold text-slate-900 hover:text-blue-600 transition block"
                          >
                            {u.fullName}
                          </Link>
                          <p className="text-xs text-slate-400 flex items-center gap-1">
                            <Mail className="w-3 h-3" /> {u.email}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-6 py-4">
                      <div className="flex items-center gap-1.5">
                        <Shield className="w-3.5 h-3.5 text-purple-600 flex-shrink-0" />
                        <select
                          value={u.adminId?._id || ''}
                          onChange={(e) => handleQuickReassignAdmin(u._id, e.target.value)}
                          className="text-xs font-medium border border-slate-200 rounded-md px-2 py-1 bg-white text-slate-700 focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer max-w-[160px]"
                        >
                          <option value="">Unassigned</option>
                          {adminsList.map((a) => (
                            <option key={a._id} value={a._id}>
                              {a.fullName}
                            </option>
                          ))}
                        </select>
                      </div>
                    </td>

                    <td className="px-6 py-4 text-xs text-slate-500">
                      {u.phone ? (
                        <span className="flex items-center gap-1.5 text-slate-700">
                          <Phone className="w-3.5 h-3.5 text-slate-400" />
                          {u.phone}
                        </span>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>

                    <td className="px-6 py-4">
                      <select
                        value={u.status}
                        onChange={(e) => handleStatusToggle(u, e.target.value)}
                        className="text-xs font-medium border border-slate-200 rounded-md px-2 py-1 bg-white focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer"
                      >
                        <option value="active">Active</option>
                        <option value="inactive">Inactive</option>
                        <option value="suspended">Suspended</option>
                      </select>
                    </td>

                    <td className="px-6 py-4 text-right">
                      <div className="inline-flex items-center gap-1">
                        <Link
                          to={`/superadmin/users/${u._id}`}
                          title="Open User Profile & Documents"
                          className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition"
                        >
                          <Eye className="w-4 h-4" />
                        </Link>
                        <button
                          onClick={() => handleOpenEdit(u)}
                          title="Edit User"
                          className="p-1.5 text-slate-500 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleOpenDelete(u)}
                          title="Delete User"
                          className="p-1.5 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <Pagination pagination={pagination} onPageChange={(p) => setPage(p)} />
      </div>

      {/* ─── CREATE USER MODAL ─── */}
      <Modal
        isOpen={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        title="Create New User Account"
      >
        <Alert type="error" message={formError} className="mb-4" />

        <form onSubmit={handleCreateSubmit} className="space-y-4">
          <FormInput
            id="userFullName"
            label="Full Name"
            name="fullName"
            placeholder="e.g. Alice Smith"
            value={formData.fullName}
            onChange={(e) => setFormData((p) => ({ ...p, fullName: e.target.value }))}
            error={formErrors.fullName}
            disabled={formLoading}
            required
          />

          <FormInput
            id="userEmail"
            label="Email Address"
            type="email"
            name="email"
            placeholder="user@example.com"
            value={formData.email}
            onChange={(e) => setFormData((p) => ({ ...p, email: e.target.value }))}
            error={formErrors.email}
            disabled={formLoading}
            required
          />

          <PasswordInput
            id="userPassword"
            label="Initial Password"
            name="password"
            value={formData.password}
            onChange={(e) => setFormData((p) => ({ ...p, password: e.target.value }))}
            error={formErrors.password}
            disabled={formLoading}
            showStrength
            required
            placeholder="Min 8 chars with uppercase, number, symbol"
          />

          <FormInput
            id="userPhone"
            label="Phone Number (Optional)"
            type="tel"
            name="phone"
            placeholder="+91 98765 43210"
            value={formData.phone}
            onChange={(e) => setFormData((p) => ({ ...p, phone: e.target.value }))}
            disabled={formLoading}
          />

          <div>
            <label htmlFor="userAdmin" className="block text-sm font-medium text-slate-700 mb-1.5">
              Assign to Administrator (Optional)
            </label>
            <select
              id="userAdmin"
              value={formData.adminId}
              onChange={(e) => setFormData((p) => ({ ...p, adminId: e.target.value }))}
              disabled={formLoading}
              className="w-full px-4 py-2.5 border border-slate-300 rounded-lg text-sm text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Leave Unassigned (Assign Later)</option>
              {adminsList.map((a) => (
                <option key={a._id} value={a._id}>
                  {a.fullName} ({a.email})
                </option>
              ))}
            </select>
          </div>

          <div className="flex gap-3 pt-3">
            <button
              type="button"
              onClick={() => setCreateModalOpen(false)}
              disabled={formLoading}
              className="flex-1 px-4 py-2.5 border border-slate-200 text-slate-600 rounded-xl text-sm font-medium hover:bg-slate-50 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={formLoading}
              className="flex-1 flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-semibold py-2.5 shadow-sm transition disabled:opacity-50"
            >
              {formLoading ? (
                <>
                  <Spinner size="sm" color="white" /> Creating...
                </>
              ) : (
                'Create Account'
              )}
            </button>
          </div>
        </form>
      </Modal>

      {/* ─── EDIT USER MODAL ─── */}
      <Modal
        isOpen={editModalOpen}
        onClose={() => setEditModalOpen(false)}
        title="Edit User Details"
      >
        <Alert type="error" message={formError} className="mb-4" />

        <form onSubmit={handleEditSubmit} className="space-y-4">
          <FormInput
            id="editFullName"
            label="Full Name"
            name="fullName"
            value={formData.fullName}
            onChange={(e) => setFormData((p) => ({ ...p, fullName: e.target.value }))}
            error={formErrors.fullName}
            disabled={formLoading}
            required
          />

          <FormInput
            id="editPhone"
            label="Phone Number"
            type="tel"
            name="phone"
            value={formData.phone}
            onChange={(e) => setFormData((p) => ({ ...p, phone: e.target.value }))}
            disabled={formLoading}
          />

          <div>
            <label htmlFor="editAdmin" className="block text-sm font-medium text-slate-700 mb-1.5">
              Assigned Administrator
            </label>
            <select
              id="editAdmin"
              value={formData.adminId}
              onChange={(e) => setFormData((p) => ({ ...p, adminId: e.target.value }))}
              disabled={formLoading}
              className="w-full px-4 py-2.5 border border-slate-300 rounded-lg text-sm text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Unassigned</option>
              {adminsList.map((a) => (
                <option key={a._id} value={a._id}>
                  {a.fullName} ({a.email})
                </option>
              ))}
            </select>
          </div>

          <div className="flex gap-3 pt-3">
            <button
              type="button"
              onClick={() => setEditModalOpen(false)}
              disabled={formLoading}
              className="flex-1 px-4 py-2.5 border border-slate-200 text-slate-600 rounded-xl text-sm font-medium hover:bg-slate-50 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={formLoading}
              className="flex-1 flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-semibold py-2.5 shadow-sm transition disabled:opacity-50"
            >
              {formLoading ? (
                <>
                  <Spinner size="sm" color="white" /> Saving...
                </>
              ) : (
                'Save Changes'
              )}
            </button>
          </div>
        </form>
      </Modal>

      {/* ─── DETAILS MODAL ─── */}
      <Modal
        isOpen={detailsModalOpen}
        onClose={() => setDetailsModalOpen(false)}
        title="User Account Details"
      >
        {selectedUser && (
          <div className="space-y-4 text-sm">
            <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
              <div className="w-12 h-12 rounded-full bg-blue-100 text-blue-700 font-bold flex items-center justify-center text-lg">
                {selectedUser.fullName?.[0]?.toUpperCase()}
              </div>
              <div>
                <h4 className="font-bold text-slate-800 text-base">{selectedUser.fullName}</h4>
                <p className="text-slate-500 text-xs">{selectedUser.email}</p>
                <div className="mt-1.5 flex gap-2">
                  <StatusBadge status={selectedUser.status} />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs text-slate-600 pt-2">
              <div>
                <p className="text-slate-400 font-medium">Assigned Admin</p>
                <p className="text-slate-700 font-semibold mt-0.5">
                  {selectedUser.adminId?.fullName ? (
                    <span className="flex items-center gap-1 text-purple-700">
                      <Shield className="w-3.5 h-3.5" />
                      {selectedUser.adminId.fullName}
                    </span>
                  ) : (
                    'None (Unassigned)'
                  )}
                </p>
              </div>

              <div>
                <p className="text-slate-400 font-medium">Phone Number</p>
                <p className="text-slate-700 mt-0.5">{selectedUser.phone || 'Not provided'}</p>
              </div>

              <div>
                <p className="text-slate-400 font-medium">Joined On</p>
                <p className="text-slate-700 mt-0.5">
                  {new Date(selectedUser.createdAt).toLocaleDateString()}
                </p>
              </div>

              <div>
                <p className="text-slate-400 font-medium">Last Login</p>
                <p className="text-slate-700 mt-0.5">
                  {selectedUser.lastLogin
                    ? new Date(selectedUser.lastLogin).toLocaleString()
                    : 'Never'}
                </p>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 flex justify-end">
              <button
                onClick={() => setDetailsModalOpen(false)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold transition"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* ─── DELETE MODAL ─── */}
      <Modal
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        title="Confirm Delete"
      >
        <div className="text-center py-2 space-y-3">
          <div className="w-12 h-12 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto">
            <Trash2 className="w-6 h-6" />
          </div>
          <p className="text-slate-700 font-medium text-sm">
            Are you sure you want to delete user account{' '}
            <span className="font-bold text-slate-900">{selectedUser?.fullName}</span>?
          </p>
          <p className="text-slate-400 text-xs">This account will be soft-deleted.</p>
          <div className="flex gap-3 pt-3">
            <button
              onClick={() => setDeleteModalOpen(false)}
              className="flex-1 px-4 py-2 border border-slate-200 text-slate-600 rounded-lg text-xs font-medium hover:bg-slate-50 transition"
            >
              Cancel
            </button>
            <button
              onClick={handleConfirmDelete}
              className="flex-1 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-semibold shadow-xs transition"
            >
              Confirm Delete
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default UserManagement;
