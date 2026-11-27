import { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { LogIn } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import AuthLayout from '../../components/layouts/AuthLayout';
import FormInput from '../../components/common/FormInput';
import Alert from '../../components/common/Alert';
import Spinner from '../../components/common/Spinner';

const LoginPage = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [form, setForm] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const from = location.state?.from?.pathname;
  const getRedirect = (role) => {
    if (from && !from.startsWith('/login')) return from;
    return { user: '/user/dashboard', admin: '/admin/dashboard', superadmin: '/superadmin/dashboard' }[role] || '/';
  };

  const handleChange = (e) => {
    setForm((p) => ({ ...p, [e.target.name]: e.target.value }));
    if (error) setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.email || !form.password) { setError('Please enter your email and password.'); return; }
    setLoading(true);
    setError('');
    try {
      const user = await login(form.email.trim(), form.password);
      navigate(getRedirect(user.role), { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout title="Sign in to your account">
      <Alert type="error" message={error} className="mb-5" />

      <form onSubmit={handleSubmit} className="space-y-5">
        <FormInput
          id="email" name="email" type="email" label="Email Address"
          value={form.email} onChange={handleChange}
          placeholder="you@example.com" autoComplete="email"
          disabled={loading} required
        />

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label htmlFor="password" className="text-sm font-medium text-slate-700">
              Password <span className="text-red-500">*</span>
            </label>
            <Link
              to="/forgot-password"
              className="text-xs text-blue-600 hover:text-blue-800 font-medium transition"
            >
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <input
              id="password" name="password"
              type={showPassword ? 'text' : 'password'}
              value={form.password} onChange={handleChange}
              placeholder="Enter your password" autoComplete="current-password"
              disabled={loading}
              className="w-full px-4 py-2.5 pr-11 border border-slate-300 rounded-lg text-sm text-slate-800
                placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500
                focus:border-transparent transition disabled:bg-slate-50"
            />
            <button
              type="button" tabIndex={-1}
              onClick={() => setShowPassword((p) => !p)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition text-xs"
            >
              {showPassword ? 'Hide' : 'Show'}
            </button>
          </div>
        </div>

        <button
          type="submit" disabled={loading}
          className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700
            disabled:bg-blue-400 text-white font-semibold py-2.5 px-4 rounded-lg text-sm transition shadow-sm"
        >
          {loading ? <><Spinner size="sm" color="white" /> Signing in...</> : <><LogIn className="w-4 h-4" /> Sign In</>}
        </button>
      </form>

      {/* Public No-Login Upload Link */}
      <div className="mt-6 pt-5 border-t border-slate-100 text-center">
        <p className="text-xs text-slate-500 mb-2">Are you an external client or user submitting a document?</p>
        <Link
          to="/upload"
          className="inline-flex items-center text-xs font-semibold text-blue-600 hover:text-blue-800 bg-blue-50 hover:bg-blue-100 px-3 py-2 rounded-lg transition"
        >
          📄 Direct Document Upload (No Login Required) →
        </Link>
      </div>
    </AuthLayout>
  );
};

export default LoginPage;
