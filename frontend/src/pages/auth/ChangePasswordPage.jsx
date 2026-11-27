import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck, ArrowLeft, CheckCircle } from 'lucide-react';
import { authAPI } from '../../api';
import PasswordInput from '../../components/common/PasswordInput';
import Alert from '../../components/common/Alert';
import Spinner from '../../components/common/Spinner';

const ChangePasswordPage = () => {
  const navigate = useNavigate();
  const [form, setForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [errors, setErrors] = useState({});
  const [globalError, setGlobalError] = useState('');
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  const validate = () => {
    const e = {};
    if (!form.currentPassword) e.currentPassword = 'Current password is required.';
    if (!form.newPassword) e.newPassword = 'New password is required.';
    if (!form.confirmPassword) e.confirmPassword = 'Please confirm your new password.';
    if (form.newPassword && form.confirmPassword && form.newPassword !== form.confirmPassword) {
      e.confirmPassword = 'Passwords do not match.';
    }
    if (form.currentPassword && form.newPassword && form.currentPassword === form.newPassword) {
      e.newPassword = 'New password must be different from your current password.';
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleChange = (e) => {
    setForm((p) => ({ ...p, [e.target.name]: e.target.value }));
    setErrors((p) => ({ ...p, [e.target.name]: '' }));
    setGlobalError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);
    try {
      await authAPI.changePassword({
        currentPassword: form.currentPassword,
        newPassword: form.newPassword,
        confirmPassword: form.confirmPassword,
      });
      setSuccess(true);
      setForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      setGlobalError(err.response?.data?.message || 'Failed to change password. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-lg">
      <div className="flex items-center gap-3 mb-6">
        <button
          onClick={() => navigate(-1)}
          className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-slate-700 transition"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div>
          <h2 className="text-lg font-semibold text-slate-800">Change Password</h2>
          <p className="text-xs text-slate-500">Update your account password</p>
        </div>
      </div>

      {success && (
        <div className="flex items-start gap-3 bg-green-50 border border-green-200 text-green-700 rounded-lg px-4 py-3 mb-5 text-sm">
          <CheckCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
          <span>Password changed successfully! You may need to log in again on other devices.</span>
        </div>
      )}

      <Alert type="error" message={globalError} className="mb-5" />

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
        <form onSubmit={handleSubmit} className="space-y-5">
          <PasswordInput
            id="currentPassword" name="currentPassword" label="Current Password"
            value={form.currentPassword} onChange={handleChange}
            disabled={loading} error={errors.currentPassword}
            required placeholder="Enter your current password"
          />

          <div className="border-t border-slate-100 pt-5">
            <PasswordInput
              id="newPassword" name="newPassword" label="New Password"
              value={form.newPassword} onChange={handleChange}
              disabled={loading} error={errors.newPassword}
              showStrength required placeholder="Enter new password"
            />
          </div>

          <PasswordInput
            id="confirmPassword" name="confirmPassword" label="Confirm New Password"
            value={form.confirmPassword} onChange={handleChange}
            disabled={loading} error={errors.confirmPassword}
            required placeholder="Re-enter new password"
          />

          {/* Password requirements hint */}
          <div className="bg-slate-50 rounded-lg p-3 text-xs text-slate-500 space-y-1">
            <p className="font-medium text-slate-600 mb-1">Password requirements:</p>
            {[
              'Minimum 8 characters',
              'At least one uppercase letter (A–Z)',
              'At least one number (0–9)',
              'At least one special character (!@#$%^&*)',
            ].map((req) => (
              <p key={req} className="flex items-center gap-1.5">
                <span className="w-1 h-1 rounded-full bg-slate-400 inline-block" /> {req}
              </p>
            ))}
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={() => { setForm({ currentPassword: '', newPassword: '', confirmPassword: '' }); setErrors({}); setGlobalError(''); }}
              disabled={loading}
              className="flex-1 px-4 py-2.5 border border-slate-300 text-slate-600 rounded-lg text-sm font-medium hover:bg-slate-50 transition"
            >
              Clear
            </button>
            <button
              type="submit" disabled={loading}
              className="flex-1 flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700
                disabled:bg-blue-400 text-white font-semibold py-2.5 px-4 rounded-lg text-sm transition"
            >
              {loading
                ? <><Spinner size="sm" color="white" /> Updating...</>
                : <><ShieldCheck className="w-4 h-4" /> Change Password</>
              }
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ChangePasswordPage;

