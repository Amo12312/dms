import { useState, useEffect, useCallback } from 'react';
import {
  UserPlus, Shield, Users, Search, RefreshCw, CheckCircle,
  AlertCircle, ArrowRight, UserCheck, UserX, BarChart2, Check,
  ChevronRight, Filter
} from 'lucide-react';
import { usersAPI } from '../../api';
import { StatusBadge } from '../../components/common/Badge';
import Pagination from '../../components/common/Pagination';
import Alert from '../../components/common/Alert';
import Spinner from '../../components/common/Spinner';

const AssignUsers = () => {
  const [workload, setWorkload] = useState([]);
  const [totalUsers, setTotalUsers] = useState(0);
  const [unassignedCount, setUnassignedCount] = useState(0);
  const [users, setUsers] = useState([]);
  const [adminsList, setAdminsList] = useState([]);
  const [pagination, setPagination] = useState(null);

  // Filters & selection
  const [selectedAdminFilter, setSelectedAdminFilter] = useState('ALL'); // 'ALL' | 'UNASSIGNED' | adminId
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [selectedUserIds, setSelectedUserIds] = useState([]);
  const [targetAdminId, setTargetAdminId] = useState('');

  // Loading states
  const [loadingWorkload, setLoadingWorkload] = useState(true);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [bulkLoading, setBulkLoading] = useState(false);
  const [notification, setNotification] = useState({ type: '', message: '' });

  // 1. Fetch Admin Workload
  const fetchWorkload = async () => {
    setLoadingWorkload(true);
    try {
      const { data } = await usersAPI.getAdminsWorkload();
      setWorkload(data.workload || []);
      setTotalUsers(data.totalUsers || 0);
      setUnassignedCount(data.unassignedUsersCount || 0);
    } catch (err) {
      console.error('Failed to load workload:', err);
    } finally {
      setLoadingWorkload(false);
    }
  };

  // 2. Fetch Active Admins for Dropdown
  const fetchAdminsList = async () => {
    try {
      const { data } = await usersAPI.getAdminsList();
      setAdminsList(data.admins || []);
    } catch (err) {
      console.error('Failed to load admins list:', err);
    }
  };

  // 3. Fetch Users based on selection
  const fetchUsers = useCallback(async () => {
    setLoadingUsers(true);
    try {
      const params = {
        role: 'user',
        page,
        limit: 10,
        search: search.trim() || undefined,
      };

      if (selectedAdminFilter === 'UNASSIGNED') {
        params.unassigned = true;
      } else if (selectedAdminFilter !== 'ALL') {
        params.adminId = selectedAdminFilter;
      }

      const { data } = await usersAPI.getUsers(params);
      setUsers(data.users || []);
      setPagination(data.pagination);
    } catch (err) {
      setNotification({
        type: 'error',
        message: err.response?.data?.message || 'Failed to fetch users.',
      });
    } finally {
      setLoadingUsers(false);
    }
  }, [selectedAdminFilter, search, page]);

  useEffect(() => {
    fetchWorkload();
    fetchAdminsList();
  }, []);

  useEffect(() => {
    fetchUsers();
    setSelectedUserIds([]); // Clear selection when filter changes
  }, [fetchUsers]);

  // Handle Multi-select
  const handleToggleSelectAll = () => {
    if (selectedUserIds.length === users.length) {
      setSelectedUserIds([]);
    } else {
      setSelectedUserIds(users.map((u) => u._id));
    }
  };

  const handleToggleSelectUser = (id) => {
    setSelectedUserIds((prev) =>
      prev.includes(id) ? prev.filter((userId) => userId !== id) : [...prev, id]
    );
  };

  // Apply Bulk Assignment
  const handleBulkAssign = async () => {
    if (selectedUserIds.length === 0) return;

    setBulkLoading(true);
    try {
      const { data } = await usersAPI.bulkAssignUsers({
        userIds: selectedUserIds,
        adminId: targetAdminId || null,
      });

      setNotification({
        type: 'success',
        message: data.message || `Successfully assigned ${selectedUserIds.length} users.`,
      });

      setSelectedUserIds([]);
      setTargetAdminId('');
      fetchWorkload();
      fetchUsers();
    } catch (err) {
      setNotification({
        type: 'error',
        message: err.response?.data?.message || 'Failed to execute assignment.',
      });
    } finally {
      setBulkLoading(false);
    }
  };

  // Inline Quick Reassign for Single User
  const handleSingleReassign = async (userId, newAdminId) => {
    try {
      await usersAPI.bulkAssignUsers({
        userIds: [userId],
        adminId: newAdminId || null,
      });
      setNotification({ type: 'success', message: 'User assignment updated.' });
      fetchWorkload();
      fetchUsers();
    } catch (err) {
      setNotification({
        type: 'error',
        message: err.response?.data?.message || 'Failed to update assignment.',
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2.5">
          <UserPlus className="w-6 h-6 text-purple-600" />
          Admin-Wise User Assignment
        </h1>
        <p className="text-slate-500 text-sm mt-0.5">
          Distribute and reallocate users among administrators to balance workloads and enforce data isolation.
        </p>
      </div>

      {notification.message && (
        <Alert
          type={notification.type}
          message={notification.message}
          onClick={() => setNotification({ type: '', message: '' })}
        />
      )}

      {/* Unassigned Users Banner if any */}
      {unassignedCount > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center flex-shrink-0">
              <UserX className="w-5 h-5" />
            </div>
            <div>
              <p className="font-bold text-amber-900 text-sm">
                {unassignedCount} user{unassignedCount > 1 ? 's are' : ' is'} currently unassigned
              </p>
              <p className="text-xs text-amber-700 mt-0.5">
                Unassigned users do not have a dedicated administrator to review or approve their documents.
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              setSelectedAdminFilter('UNASSIGNED');
              setPage(1);
            }}
            className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-semibold shadow-xs transition self-start sm:self-auto flex-shrink-0"
          >
            Review Unassigned Users
          </button>
        </div>
      )}

      {/* ─── ADMIN WORKLOAD CARDS ─── */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-base font-bold text-slate-800 flex items-center gap-2">
            <BarChart2 className="w-4 h-4 text-purple-600" />
            Administrator Workload Distribution
          </h2>
          <span className="text-xs text-slate-500">
            Click on an administrator card to filter users
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* "All Users" Filter Card */}
          <div
            onClick={() => {
              setSelectedAdminFilter('ALL');
              setPage(1);
            }}
            className={`p-4 rounded-2xl border transition cursor-pointer shadow-xs ${
              selectedAdminFilter === 'ALL'
                ? 'bg-purple-50/70 border-purple-400 ring-2 ring-purple-500/20'
                : 'bg-white border-slate-200 hover:border-slate-300'
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                All Users
              </span>
              <Users className="w-4 h-4 text-slate-400" />
            </div>
            <p className="text-2xl font-bold text-slate-800">{totalUsers}</p>
            <p className="text-xs text-slate-500 mt-1">Full system user base</p>
          </div>

          {/* "Unassigned" Filter Card */}
          <div
            onClick={() => {
              setSelectedAdminFilter('UNASSIGNED');
              setPage(1);
            }}
            className={`p-4 rounded-2xl border transition cursor-pointer shadow-xs ${
              selectedAdminFilter === 'UNASSIGNED'
                ? 'bg-amber-50/70 border-amber-400 ring-2 ring-amber-500/20'
                : 'bg-white border-slate-200 hover:border-slate-300'
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-amber-700 uppercase tracking-wider">
                Unassigned
              </span>
              <UserX className="w-4 h-4 text-amber-500" />
            </div>
            <p className="text-2xl font-bold text-amber-900">{unassignedCount}</p>
            <p className="text-xs text-amber-600 mt-1">Require assignment</p>
          </div>

          {/* Individual Admin Cards */}
          {workload.map((admin) => {
            const isSelected = selectedAdminFilter === admin._id;
            return (
              <div
                key={admin._id}
                onClick={() => {
                  setSelectedAdminFilter(admin._id);
                  setPage(1);
                }}
                className={`p-4 rounded-2xl border transition cursor-pointer shadow-xs flex flex-col justify-between ${
                  isSelected
                    ? 'bg-purple-50/80 border-purple-500 ring-2 ring-purple-500/20'
                    : 'bg-white border-slate-200 hover:border-purple-200'
                }`}
              >
                <div>
                  <div className="flex items-center gap-2.5 mb-2">
                    <div className="w-7 h-7 rounded-full bg-purple-100 text-purple-700 font-bold flex items-center justify-center text-xs flex-shrink-0">
                      {admin.fullName?.[0]?.toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-800 text-sm truncate">{admin.fullName}</p>
                      <p className="text-[11px] text-slate-400 truncate">{admin.email}</p>
                    </div>
                  </div>

                  <div className="flex items-baseline justify-between mt-3">
                    <span className="text-xs text-slate-500">Assigned:</span>
                    <span className="text-xl font-bold text-purple-700">
                      {admin.assignedUsersCount}{' '}
                      <span className="text-xs font-normal text-slate-400">users</span>
                    </span>
                  </div>

                  {/* Progress bar of total users */}
                  <div className="w-full bg-slate-100 h-1.5 rounded-full mt-2 overflow-hidden">
                    <div
                      className="bg-purple-600 h-1.5 rounded-full transition-all duration-300"
                      style={{ width: `${Math.min(100, admin.workloadPercentage)}%` }}
                    />
                  </div>
                </div>

                <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                  <span>{admin.activeUsersCount} active</span>
                  <span className="text-purple-600 font-semibold">{admin.workloadPercentage}% load</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ─── BULK ASSIGNMENT ACTION BAR (Shows when users are selected) ─── */}
      {selectedUserIds.length > 0 && (
        <div className="bg-purple-900 text-white p-4 rounded-2xl shadow-lg flex flex-col sm:flex-row items-center justify-between gap-4 animate-in fade-in slide-in-from-bottom-2 duration-150">
          <div className="flex items-center gap-3">
            <span className="w-7 h-7 rounded-full bg-purple-700 text-white font-bold text-xs flex items-center justify-center">
              {selectedUserIds.length}
            </span>
            <span className="text-sm font-semibold">
              {selectedUserIds.length} user{selectedUserIds.length > 1 ? 's' : ''} selected
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
            <select
              value={targetAdminId}
              onChange={(e) => setTargetAdminId(e.target.value)}
              className="px-3 py-2 bg-purple-800 text-white text-xs font-medium rounded-xl border border-purple-700 focus:outline-none focus:ring-2 focus:ring-white"
            >
              <option value="">Select Target Action / Admin</option>
              <option value="">✕ Unassign (Remove Admin)</option>
              <optgroup label="Assign to Administrator">
                {adminsList.map((a) => (
                  <option key={a._id} value={a._id}>
                    Assign to: {a.fullName}
                  </option>
                ))}
              </optgroup>
            </select>

            <button
              onClick={handleBulkAssign}
              disabled={bulkLoading}
              className="px-4 py-2 bg-white text-purple-900 hover:bg-purple-50 text-xs font-bold rounded-xl shadow-xs transition flex items-center gap-1.5 disabled:opacity-50"
            >
              {bulkLoading ? (
                <>
                  <Spinner size="sm" color="blue" /> Applying...
                </>
              ) : (
                <>
                  <Check className="w-4 h-4" /> Apply Assignment
                </>
              )}
            </button>

            <button
              onClick={() => setSelectedUserIds([])}
              className="px-3 py-2 text-xs text-purple-200 hover:text-white transition"
            >
              Clear
            </button>
          </div>
        </div>
      )}

      {/* ─── USERS ASSIGNMENT TABLE ─── */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        {/* Table Search & Filter Toolbar */}
        <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row gap-3 items-center justify-between bg-slate-50/50">
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search users..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-xl text-sm text-slate-800 bg-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500 transition"
            />
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs text-slate-500 font-medium">
              Filter:{' '}
              <strong className="text-slate-800">
                {selectedAdminFilter === 'ALL'
                  ? 'All Users'
                  : selectedAdminFilter === 'UNASSIGNED'
                  ? 'Unassigned Users'
                  : workload.find((a) => a._id === selectedAdminFilter)?.fullName || 'Admin'}
              </strong>
            </span>

            <button
              onClick={fetchUsers}
              title="Refresh users"
              className="p-2 border border-slate-200 rounded-xl text-slate-600 hover:bg-slate-50 transition"
            >
              <RefreshCw className={`w-4 h-4 ${loadingUsers ? 'animate-spin text-purple-600' : ''}`} />
            </button>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-600">
            <thead className="bg-slate-50/80 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3.5 w-10 text-center">
                  <input
                    type="checkbox"
                    checked={users.length > 0 && selectedUserIds.length === users.length}
                    onChange={handleToggleSelectAll}
                    className="rounded-sm border-slate-300 text-purple-600 focus:ring-purple-500 cursor-pointer"
                  />
                </th>
                <th className="px-6 py-3.5">User</th>
                <th className="px-6 py-3.5">Current Assigned Admin</th>
                <th className="px-6 py-3.5">Status</th>
                <th className="px-6 py-3.5 text-right">Quick Reassign</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loadingUsers && users.length === 0 ? (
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
                    <p className="font-semibold text-slate-700">No users found</p>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {selectedAdminFilter === 'UNASSIGNED'
                        ? 'Great news! All users have an assigned administrator.'
                        : 'No users match this filter.'}
                    </p>
                  </td>
                </tr>
              ) : (
                users.map((u) => {
                  const isChecked = selectedUserIds.includes(u._id);
                  return (
                    <tr
                      key={u._id}
                      className={`hover:bg-slate-50/70 transition ${isChecked ? 'bg-purple-50/30' : ''}`}
                    >
                      <td className="px-4 py-4 text-center">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => handleToggleSelectUser(u._id)}
                          className="rounded-sm border-slate-300 text-purple-600 focus:ring-purple-500 cursor-pointer"
                        />
                      </td>

                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 font-bold flex items-center justify-center text-xs flex-shrink-0">
                            {u.fullName?.[0]?.toUpperCase() || 'U'}
                          </div>
                          <div>
                            <p className="font-semibold text-slate-800 text-sm">{u.fullName}</p>
                            <p className="text-xs text-slate-400">{u.email}</p>
                          </div>
                        </div>
                      </td>

                      <td className="px-6 py-4">
                        {u.adminId ? (
                          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-purple-50 border border-purple-200 text-purple-700 text-xs font-semibold">
                            <Shield className="w-3.5 h-3.5" />
                            {u.adminId.fullName}
                          </div>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-700 text-xs font-semibold">
                            <UserX className="w-3.5 h-3.5" />
                            Unassigned
                          </span>
                        )}
                      </td>

                      <td className="px-6 py-4">
                        <StatusBadge status={u.status} />
                      </td>

                      <td className="px-6 py-4 text-right">
                        <select
                          value={u.adminId?._id || ''}
                          onChange={(e) => handleSingleReassign(u._id, e.target.value)}
                          className="text-xs font-semibold border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-purple-500 cursor-pointer"
                        >
                          <option value="">Unassigned</option>
                          {adminsList.map((a) => (
                            <option key={a._id} value={a._id}>
                              Assign: {a.fullName}
                            </option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <Pagination pagination={pagination} onPageChange={(p) => setPage(p)} />
      </div>
    </div>
  );
};

export default AssignUsers;

