import { useState } from 'react';
import { User, Mail, Phone, Shield, Clock, Save, CheckCircle } from 'lucide-react';
import { authAPI } from '../../api';
import { useAuth } from '../../context/AuthContext';
import FormInput from '../../components/common/FormInput';
import Alert from '../../components/common/Alert';
import Spinner from '../../components/common/Spinner';

const roleBadge = {
  user:       'bg-blue-50 text-blue-700 border-blue-200',
  admin:      'bg-purple-50 text-purple-700 border-purple-200',
  superadmin: 'bg-emerald-50 text-emerald-700 border-emerald-200',
};

const roleLabel = { user: 'User', admin: 'Admin', superadmin: 'Super Admin' };

const ProfilePage = () => {
  const { user, updateUser } = useAuth();

  const [form, setForm] = useState({ fullName: user?.fullName || '', phone: user?.phone || '' });
  const [errors, setErrors] = useState({});
  const [globalError, setGlobalError] = useState('');
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);
  const [dirty, setDirty] = useState(false);

  const handleChange = (e) => {
    setForm((p) => ({ ...p, [e.target.name]: e.target.value }));
    setErrors((p) => ({ ...p, [e.target.name]: '' }));
    setGlobalError('');
    setSuccess(false);
    setDirty(true);
  };

  const validate = () => {
    const e = {};
    if (!form.fullName.trim()) e.fullName = 'Full name is required.';
    else if (form.fullName.trim().length < 2) e.fullName = 'Full name must be at least 2 characters.';
    else if (form.fullName.trim().length > 100) e.fullName = 'Full name cannot exceed 100 characters.';

    if (form.phone && !/^[+]?[\d\s\-().]{7,20}$/.test(form.phone)) {
      e.phone = 'Please enter a valid phone number.';
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);
    setGlobalError('');
    try {
      const { data } = await authAPI.updateProfile({
        fullName: form.fullName.trim(),
        phone: form.phone.trim() || null,
      });
      updateUser(data.user);
      setSuccess(true);
      setDirty(false);
    } catch (err) {
      setGlobalError(err.response?.data?.message || 'Failed to update profile. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setForm({ fullName: user?.fullName || '', phone: user?.phone || '' });
    setErrors({});
    setGlobalError('');
    setSuccess(false);
    setDirty(false);
  };

  return (
    <div className="max-w-2xl">
      <div className="mb-6">
        <h2 className="text-lg font-semibold text-slate-800">My Profile</h2>
        <p className="text-xs text-slate-500">View and update your personal information</p>
      </div>

      {/* Profile header card */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 mb-5">
        <div className="flex items-start gap-5">
          {/* Avatar */}
          <div className="w-16 h-16 rounded-full bg-blue-600 flex items-center justify-center text-white text-2xl font-bold flex-shrink-0">
            {(user?.fullName?.[0] || 'U').toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="text-lg font-semibold text-slate-800 truncate">{user?.fullName}</h3>
            <p className="text-sm text-slate-500 truncate">{user?.email}</p>
            <div className="flex flex-wrap gap-2 mt-2">
              <span className={`inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-full border ${roleBadge[user?.role] || roleBadge.user}`}>
                <Shield className="w-3 h-3" /> {roleLabel[user?.role] || user?.role}
              </span>
              <span className={`inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-full border
                ${user?.status === 'active' ? 'bg-green-50 text-green-700 border-green-200' : 'bg-red-50 text-red-700 border-red-200'}`}>
                {user?.status === 'active' ? '● Active' : '● Inactive'}
              </span>
            </div>
          </div>
        </div>

        {/* Read-only info */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-6 pt-5 border-t border-slate-100">
          <div className="flex items-center gap-3 text-sm text-slate-600">
            <Mail className="w-4 h-4 text-slate-400 flex-shrink-0" />
            <span className="truncate">{user?.email}</span>
          </div>
          {user?.adminId && (
            <div className="flex items-center gap-3 text-sm text-slate-600">
              <User className="w-4 h-4 text-slate-400 flex-shrink-0" />
              <span className="truncate">Admin: {user?.adminId?.fullName || '—'}</span>
            </div>
          )}
          {user?.lastLogin && (
            <div className="flex items-center gap-3 text-sm text-slate-500">
              <Clock className="w-4 h-4 text-slate-400 flex-shrink-0" />
              <span>Last login: {new Date(user.lastLogin).toLocaleString()}</span>
            </div>
          )}
        </div>
      </div>

      {/* Edit form */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
        <h3 className="text-sm font-semibold text-slate-700 mb-4">Edit Information</h3>

        {success && (
          <div className="flex items-start gap-3 bg-green-50 border border-green-200 text-green-700 rounded-lg px-4 py-3 mb-5 text-sm">
            <CheckCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
            <span>Profile updated successfully.</span>
          </div>
        )}
        <Alert type="error" message={globalError} className="mb-5" />

        <form onSubmit={handleSubmit} className="space-y-5">
          <FormInput
            id="fullName" name="fullName" type="text" label="Full Name"
            value={form.fullName} onChange={handleChange}
            placeholder="Your full name" disabled={loading}
            error={errors.fullName} required
          />

          <FormInput
            id="phone" name="phone" type="tel" label="Phone Number"
            value={form.phone} onChange={handleChange}
            placeholder="+91 99999 99999 (optional)" disabled={loading}
            error={errors.phone}
          />

          {/* Read-only fields */}
          <div className="space-y-3 pt-2 border-t border-slate-100">
            <p className="text-xs text-slate-500 font-medium uppercase tracking-wide">Read-only fields</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                { label: 'Email', value: user?.email },
                { label: 'Role', value: roleLabel[user?.role] || user?.role },
                { label: 'Account Status', value: user?.status },
              ].map((f) => (
                <div key={f.label}>
                  <p className="text-xs text-slate-400 mb-1">{f.label}</p>
                  <p className="text-sm text-slate-600 bg-slate-50 px-3 py-2 rounded-lg border border-slate-200 capitalize">
                    {f.value || '—'}
                  </p>
                </div>
              ))}
            </div>
            <p className="text-xs text-slate-400">
              To change your email or role, contact your administrator.
            </p>
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="button" onClick={handleReset} disabled={loading || !dirty}
              className="flex-1 px-4 py-2.5 border border-slate-300 text-slate-600 rounded-lg text-sm
                font-medium hover:bg-slate-50 transition disabled:opacity-50"
            >
              Discard Changes
            </button>
            <button
              type="submit" disabled={loading || !dirty}
              className="flex-1 flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700
                disabled:bg-blue-400 text-white font-semibold py-2.5 px-4 rounded-lg text-sm transition"
            >
              {loading
                ? <><Spinner size="sm" color="white" /> Saving...</>
                : <><Save className="w-4 h-4" /> Save Changes</>
              }
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ProfilePage;

