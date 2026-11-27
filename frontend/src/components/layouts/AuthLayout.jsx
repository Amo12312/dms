import { FileText } from 'lucide-react';

/**
 * Shared wrapper for all auth pages (Login, Forgot Password, Reset, etc.)
 * Provides the centered card layout with DMS branding.
 */
const AuthLayout = ({ title, subtitle, children, maxWidth = 'max-w-md' }) => (
  <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 font-sans">
    <div className={`w-full ${maxWidth}`}>
      {/* Brand */}
      <div className="text-center mb-6">
        <div className="inline-flex items-center justify-center w-12 h-12 bg-slate-900 rounded-xl mb-3">
          <FileText className="w-6 h-6 text-white" />
        </div>
        <h1 className="text-2xl font-semibold text-slate-900">DMS Portal</h1>
        <p className="text-slate-500 mt-1 text-sm">Document Management System</p>
      </div>

      {/* Card */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-7">
        {(title || subtitle) && (
          <div className="mb-5">
            {title && <h2 className="text-lg font-semibold text-slate-800">{title}</h2>}
            {subtitle && <p className="text-sm text-slate-500 mt-1">{subtitle}</p>}
          </div>
        )}
        {children}
      </div>

      <p className="text-center text-xs text-slate-400 mt-6">
        &copy; {new Date().getFullYear()} DMS — Document Management System
      </p>
    </div>
  </div>
);

export default AuthLayout;

