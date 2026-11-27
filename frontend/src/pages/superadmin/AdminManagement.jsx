import { useState, useEffect, useCallback } from 'react';
import {
  Shield, UserPlus, Search, RefreshCw, Trash2, Edit3,
  CheckCircle, AlertCircle, Eye, Phone, Mail, Calendar, Users
} from 'lucide-react';
import { usersAPI } from '../../api';
import { StatusBadge } from '../../components/common/Badge';
import Pagination from '../../components/common/Pagination';
import Modal from '../../components/common/Modal';
import FormInput from '../../components/common/FormInput';
import PasswordInput from '../../components/common/PasswordInput';
import Alert from '../../components/common/Alert';
import Spinner from '../../components/common/Spinner';

const AdminManagement = () => {
  const [admins, setAdmins] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [notification, setNotification] = useState({ type: '', message: '' });

  // Modal states
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [detailsModalOpen, setDetailsModalOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [selectedAdmin, setSelectedAdmin] = useState(null);

  // Form states
  const [formData, setFormData] = useState({ fullName: '', email: '', password: '', phone: '' });
  const [formErrors, setFormErrors] = useState({});
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState('');

  // Fetch admins
  const fetchAdmins = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await usersAPI.getUsers({
        role: 'admin',
        search: search.trim() || undefined,
        status: statusFilter || undefined,
        page,
        limit: 10,
      });
      setAdmins(data.users || []);
      setPagination(data.pagination);
    } catch (err) {
      setNotification({
        type: 'error',
        message: err.response?.data?.message || 'Failed to fetch admin accounts.',
      });
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, page]);

  useEffect(() => {
    fetchAdmins();
  }, [fetchAdmins]);

  // Handle Search Input with debounce
  const handleSearchChange = (e) => {
    setSearch(e.target.value);
    setPage(1);
  };

  const handleStatusFilterChange = (e) => {
    setStatusFilter(e.target.value);
    setPage(1);
  };

  // Open Create Modal
  const handleOpenCreateModal = () => {
    setFormData({ fullName: '', email: '', password: '', phone: '' });
    setFormErrors({});
    setFormError('');
    setCreateModalOpen(true);
  };

  // Submit Create Admin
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
        role: 'admin',
      });
      setCreateModalOpen(false);
      setNotification({ type: 'success', message: 'Admin account created successfully.' });
      fetchAdmins();
    } catch (err) {
      setFormError(err.response?.data?.message || 'Failed to create admin.');
    } finally {
      setFormLoading(false);
    }
  };

  // Toggle Status
  const handleStatusToggle = async (admin, newStatus) => {
    try {
      await usersAPI.toggleStatus(admin._id, newStatus);
      setNotification({ type: 'success', message: `Admin status updated to ${newStatus}.` });
      fetchAdmins();
    } catch (err) {
      setNotification({
        type: 'error',
        message: err.response?.data?.message || 'Failed to update admin status.',
      });
    }
  };

  // Open Details Modal
  const handleViewDetails = async (admin) => {
    setSelectedAdmin(admin);
    setDetailsModalOpen(true);
    try {
      const { data } = await usersAPI.getUserById(admin._id);
      setSelectedAdmin(data.user);
    } catch (err) {
      console.error(err);
    }
  };

  // Open Delete Modal
  const handleOpenDelete = (admin) => {
    setSelectedAdmin(admin);
    setDeleteModalOpen(true);
  };

  // Confirm Delete
  const handleConfirmDelete = async () => {
    if (!selectedAdmin) return;
    try {
      await usersAPI.deleteUser(selectedAdmin._id);
      setDeleteModalOpen(false);
      setNotification({ type: 'success', message: 'Admin account deleted successfully.' });
      fetchAdmins();
    } catch (err) {
      setNotification({
        type: 'error',
        message: err.response?.data?.message || 'Failed to delete admin.',
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2.5">
            <Shield className="w-6 h-6 text-purple-600" />
            Admin Management
          </h1>
          <p className="text-slate-500 text-sm mt-0.5">
            Create, view, manage, and monitor system administrators.
          </p>
        </div>

        <button
          onClick={handleOpenCreateModal}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-purple-600 hover:bg-purple-700 text-white text-sm font-semibold rounded-xl shadow-sm transition"
        >
          <UserPlus className="w-4 h-4" />
          Create Admin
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
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by name, email, phone..."
            value={search}
            onChange={handleSearchChange}
            className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-lg text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500 transition"
          />
        </div>

        <div className="flex items-center gap-2.5 w-full sm:w-auto">
          <select
            value={statusFilter}
            onChange={handleStatusFilterChange}
            className="px-3 py-2 border border-slate-200 rounded-lg text-sm text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-purple-500"
          >
            <option value="">All Statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="suspended">Suspended</option>
          </select>

          <button
            onClick={fetchAdmins}
            title="Refresh"
            className="p-2 border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50 transition"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-purple-600' : ''}`} />
          </button>
        </div>
      </div>

      {/* Admins Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-600">
            <thead className="bg-slate-50/80 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase tracking-wider">
              <tr>
                <th className="px-6 py-3.5">Admin Name</th>
                <th className="px-6 py-3.5">Contact</th>
                <th className="px-6 py-3.5">Status</th>
                <th className="px-6 py-3.5">Created Date</th>
                <th className="px-6 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading && admins.length === 0 ? (
                <tr>
                  <td colSpan="5" className="px-6 py-12 text-center text-slate-400">
                    <Spinner size="md" color="blue" />
                    <p className="mt-2 text-sm">Loading administrators...</p>
                  </td>
                </tr>
              ) : admins.length === 0 ? (
                <tr>
                  <td colSpan="5" className="px-6 py-12 text-center text-slate-400">
                    <Shield className="w-10 h-10 mx-auto text-slate-300 mb-2" />
                    <p className="font-medium text-slate-600">No administrators found</p>
                    <p className="text-xs mt-0.5">Try adjusting your search or add a new admin account.</p>
                  </td>
                </tr>
              ) : (
                admins.map((admin) => (
                  <tr key={admin._id} className="hover:bg-slate-50/60 transition">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-purple-100 text-purple-700 font-bold flex items-center justify-center text-sm flex-shrink-0">
                          {admin.fullName?.[0]?.toUpperCase() || 'A'}
                        </div>
                        <div>
                          <p className="font-semibold text-slate-800">{admin.fullName}</p>
                          <p className="text-xs text-slate-400 flex items-center gap-1">
                            <Mail className="w-3 h-3" /> {admin.email}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-6 py-4 text-xs text-slate-500">
                      {admin.phone ? (
                        <span className="flex items-center gap-1.5 text-slate-700">
                          <Phone className="w-3.5 h-3.5 text-slate-400" />
                          {admin.phone}
                        </span>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>

                    <td className="px-6 py-4">
                      <select
                        value={admin.status}
                        onChange={(e) => handleStatusToggle(admin, e.target.value)}
                        className="text-xs font-medium border border-slate-200 rounded-md px-2 py-1 bg-white focus:outline-none focus:ring-1 focus:ring-purple-500 cursor-pointer"
                      >
                        <option value="active">Active</option>
                        <option value="inactive">Inactive</option>
                        <option value="suspended">Suspended</option>
                      </select>
                    </td>

                    <td className="px-6 py-4 text-xs text-slate-500">
                      {new Date(admin.createdAt).toLocaleDateString()}
                    </td>

                    <td className="px-6 py-4 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          onClick={() => handleViewDetails(admin)}
                          title="View Details"
                          className="p-1.5 text-slate-500 hover:text-purple-600 hover:bg-purple-50 rounded-lg transition"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleOpenDelete(admin)}
                          title="Delete Admin"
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

      {/* ─── CREATE ADMIN MODAL ─── */}
      <Modal
        isOpen={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        title="Create New Administrator"
      >
        <Alert type="error" message={formError} className="mb-4" />

        <form onSubmit={handleCreateSubmit} className="space-y-4">
          <FormInput
            id="fullName"
            label="Full Name"
            name="fullName"
            placeholder="e.g. John Doe"
            value={formData.fullName}
            onChange={(e) => setFormData((p) => ({ ...p, fullName: e.target.value }))}
            error={formErrors.fullName}
            disabled={formLoading}
            required
          />

          <FormInput
            id="email"
            label="Email Address"
            type="email"
            name="email"
            placeholder="admin@example.com"
            value={formData.email}
            onChange={(e) => setFormData((p) => ({ ...p, email: e.target.value }))}
            error={formErrors.email}
            disabled={formLoading}
            required
          />

          <PasswordInput
            id="password"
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
            id="phone"
            label="Phone Number (Optional)"
            type="tel"
            name="phone"
            placeholder="+91 98765 43210"
            value={formData.phone}
            onChange={(e) => setFormData((p) => ({ ...p, phone: e.target.value }))}
            disabled={formLoading}
          />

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
              className="flex-1 flex items-center justify-center gap-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-sm font-semibold py-2.5 shadow-sm transition disabled:opacity-50"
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

      {/* ─── DETAILS MODAL ─── */}
      <Modal
        isOpen={detailsModalOpen}
        onClose={() => setDetailsModalOpen(false)}
        title="Administrator Details"
      >
        {selectedAdmin && (
          <div className="space-y-4 text-sm">
            <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
              <div className="w-12 h-12 rounded-full bg-purple-100 text-purple-700 font-bold flex items-center justify-center text-lg">
                {selectedAdmin.fullName?.[0]?.toUpperCase()}
              </div>
              <div>
                <h4 className="font-bold text-slate-800 text-base">{selectedAdmin.fullName}</h4>
                <p className="text-slate-500 text-xs">{selectedAdmin.email}</p>
                <div className="mt-1.5 flex gap-2">
                  <StatusBadge status={selectedAdmin.status} />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs text-slate-600 pt-2">
              <div>
                <p className="text-slate-400 font-medium">Phone</p>
                <p className="text-slate-700 mt-0.5">{selectedAdmin.phone || 'Not provided'}</p>
              </div>
              <div>
                <p className="text-slate-400 font-medium">Role</p>
                <p className="text-slate-700 capitalize mt-0.5">{selectedAdmin.role}</p>
              </div>
              <div>
                <p className="text-slate-400 font-medium">Joined On</p>
                <p className="text-slate-700 mt-0.5">
                  {new Date(selectedAdmin.createdAt).toLocaleDateString()}
                </p>
              </div>
              <div>
                <p className="text-slate-400 font-medium">Last Login</p>
                <p className="text-slate-700 mt-0.5">
                  {selectedAdmin.lastLogin
                    ? new Date(selectedAdmin.lastLogin).toLocaleString()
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

      {/* ─── DELETE CONFIRM MODAL ─── */}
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
            Are you sure you want to delete administrator account{' '}
            <span className="font-bold text-slate-900">{selectedAdmin?.fullName}</span>?
          </p>
          <p className="text-slate-400 text-xs leading-relaxed">
            This account will be soft-deleted. Any users currently assigned to this Admin will have
            their assignment unlinked.
          </p>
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

export default AdminManagement;

