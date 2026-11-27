import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Send, ArrowLeft, MailCheck } from 'lucide-react';
import { authAPI } from '../../api';
import AuthLayout from '../../components/layouts/AuthLayout';
import FormInput from '../../components/common/FormInput';
import Alert from '../../components/common/Alert';
import Spinner from '../../components/common/Spinner';

const ForgotPasswordPage = () => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim()) { setError('Please enter your email address.'); return; }
    if (!/\S+@\S+\.\S+/.test(email)) { setError('Please enter a valid email address.'); return; }

    setLoading(true);
    setError('');
    try {
      await authAPI.forgotPassword({ email: email.trim().toLowerCase() });
      setSubmitted(true);
    } catch (err) {
      setError(err.response?.data?.message || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Success state
  if (submitted) {
    return (
      <AuthLayout
        title="Check your inbox"
        subtitle="A reset link has been sent if that email is registered."
      >
        <div className="text-center py-4">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-green-100 rounded-full mb-4">
            <MailCheck className="w-8 h-8 text-green-600" />
          </div>
          <p className="text-slate-600 text-sm leading-relaxed mb-6">
            If <strong>{email}</strong> is registered in our system, you will receive a password
            reset link shortly. The link expires in <strong>15 minutes</strong>.
          </p>
          <p className="text-xs text-slate-400 mb-6">
            Didn't receive the email? Check your spam folder, or{' '}
            <button
              onClick={() => setSubmitted(false)}
              className="text-blue-600 hover:underline font-medium"
            >
              try again
            </button>.
          </p>
          <Link
            to="/login"
            className="inline-flex items-center gap-2 text-sm text-blue-600 hover:text-blue-800 font-medium transition"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Login
          </Link>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Forgot your password?"
      subtitle="Enter your registered email and we'll send you a reset link."
    >
      <Alert type="error" message={error} className="mb-5" />

      <form onSubmit={handleSubmit} className="space-y-5">
        <FormInput
          id="email" name="email" type="email" label="Email Address"
          value={email} onChange={(e) => { setEmail(e.target.value); setError(''); }}
          placeholder="you@example.com" autoComplete="email"
          disabled={loading} required
        />

        <button
          type="submit" disabled={loading}
          className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700
            disabled:bg-blue-400 text-white font-semibold py-2.5 px-4 rounded-lg text-sm transition shadow-sm"
        >
          {loading
            ? <><Spinner size="sm" color="white" /> Sending link...</>
            : <><Send className="w-4 h-4" /> Send Reset Link</>
          }
        </button>

        <div className="text-center">
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-700 transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Login
          </Link>
        </div>
      </form>
    </AuthLayout>
  );
};

export default ForgotPasswordPage;

