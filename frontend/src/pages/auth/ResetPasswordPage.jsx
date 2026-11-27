import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { KeyRound, ArrowLeft, CheckCircle, AlertCircle } from 'lucide-react';
import { authAPI } from '../../api';
import AuthLayout from '../../components/layouts/AuthLayout';
import PasswordInput from '../../components/common/PasswordInput';
import Alert from '../../components/common/Alert';
import Spinner from '../../components/common/Spinner';

const ResetPasswordPage = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get('token');

  const [form, setForm] = useState({ password: '', confirmPassword: '' });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [globalError, setGlobalError] = useState('');
  const [success, setSuccess] = useState(false);

  // Redirect to login if no token in URL
  useEffect(() => {
    if (!token) navigate('/login', { replace: true });
  }, [token, navigate]);

  const validate = () => {
    const e = {};
    if (!form.password) e.password = 'New password is required.';
    if (!form.confirmPassword) e.confirmPassword = 'Please confirm your password.';
    if (form.password && form.confirmPassword && form.password !== form.confirmPassword) {
      e.confirmPassword = 'Passwords do not match.';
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
    setGlobalError('');
    try {
      await authAPI.resetPassword({ token, password: form.password, confirmPassword: form.confirmPassword });
      setSuccess(true);
      setTimeout(() => navigate('/login', { replace: true }), 3000);
    } catch (err) {
      setGlobalError(err.response?.data?.message || 'Failed to reset password. The link may have expired.');
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <AuthLayout title="Password Reset Successful">
        <div className="text-center py-4">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-green-100 rounded-full mb-4">
            <CheckCircle className="w-8 h-8 text-green-600" />
          </div>
          <p className="text-slate-600 text-sm leading-relaxed mb-6">
            Your password has been reset successfully.
            You will be redirected to the login page in a moment.
          </p>
          <Link
            to="/login"
            className="inline-flex items-center gap-2 text-sm text-blue-600 hover:text-blue-800 font-medium"
          >
            <ArrowLeft className="w-4 h-4" /> Go to Login
          </Link>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Set a new password"
      subtitle="Your new password must be at least 8 characters with uppercase, number, and special character."
    >
      <Alert type="error" message={globalError} className="mb-5" />

      <form onSubmit={handleSubmit} className="space-y-5">
        <PasswordInput
          id="password" name="password" label="New Password"
          value={form.password} onChange={handleChange}
          disabled={loading} error={errors.password}
          showStrength required placeholder="Enter new password"
        />

        <PasswordInput
          id="confirmPassword" name="confirmPassword" label="Confirm New Password"
          value={form.confirmPassword} onChange={handleChange}
          disabled={loading} error={errors.confirmPassword}
          required placeholder="Re-enter new password"
        />

        <button
          type="submit" disabled={loading}
          className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700
            disabled:bg-blue-400 text-white font-semibold py-2.5 px-4 rounded-lg text-sm transition shadow-sm"
        >
          {loading
            ? <><Spinner size="sm" color="white" /> Resetting password...</>
            : <><KeyRound className="w-4 h-4" /> Reset Password</>
          }
        </button>

        <div className="text-center">
          <Link to="/login" className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-700 transition">
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Login
          </Link>
        </div>
      </form>
    </AuthLayout>
  );
};

export default ResetPasswordPage;

