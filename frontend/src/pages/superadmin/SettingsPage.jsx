import { useState, useEffect } from 'react';
import {
  Settings,
  Server,
  Shield,
  HardDrive,
  Database,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Trash2,
  Cpu,
  Lock,
  Globe,
  FolderOpen,
} from 'lucide-react';
import { systemAPI, categoriesAPI } from '../../api';

const SettingsPage = () => {
  const [system, setSystem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [actionMessage, setActionMessage] = useState({ type: '', text: '' });

  const fetchSettings = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await systemAPI.getSystemSettings();
      setSystem(res.data?.system || null);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to retrieve system configuration.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const handleCleanupFiles = async () => {
    if (!window.confirm('Scan storage and permanently delete physical files not associated with any active document?')) {
      return;
    }
    setActionLoading(true);
    setActionMessage({ type: '', text: '' });
    try {
      const res = await systemAPI.cleanupOrphanedFiles();
      setActionMessage({
        type: 'success',
        text: res.data?.message || 'Storage cleanup completed successfully.',
      });
      fetchSettings();
    } catch (err) {
      setActionMessage({
        type: 'error',
        text: err.response?.data?.message || 'Storage cleanup failed.',
      });
    } finally {
      setActionLoading(false);
    }
  };

  const handleSeedCategories = async () => {
    setActionLoading(true);
    setActionMessage({ type: '', text: '' });
    try {
      const res = await categoriesAPI.seedCategories();
      setActionMessage({
        type: 'success',
        text: res.data?.message || 'Default business categories verified and seeded.',
      });
      fetchSettings();
    } catch (err) {
      setActionMessage({
        type: 'error',
        text: err.response?.data?.message || 'Seeding failed.',
      });
    } finally {
      setActionLoading(false);
    }
  };

  const formatUptime = (seconds) => {
    if (!seconds) return '—';
    const d = Math.floor(seconds / (3600 * 24));
    const h = Math.floor((seconds % (3600 * 24)) / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    return `${d}d ${h}h ${m}m`;
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2.5">
            <Settings className="w-6 h-6 text-slate-700" />
            System Settings & Environment
          </h1>
          <p className="text-slate-500 text-sm mt-0.5">
            Runtime configurations, security policies, storage maintenance, and database health.
          </p>
        </div>

        <button
          onClick={fetchSettings}
          disabled={loading}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold shadow-2xs transition self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh Status
        </button>
      </div>

      {actionMessage.text && (
        <div
          className={`p-4 rounded-xl text-xs flex items-center justify-between ${
            actionMessage.type === 'error'
              ? 'bg-red-50 text-red-700 border border-red-200'
              : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
          }`}
        >
          <div className="flex items-center gap-2">
            {actionMessage.type === 'error' ? (
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
            )}
            <span>{actionMessage.text}</span>
          </div>
          <button
            onClick={() => setActionMessage({ type: '', text: '' })}
            className="font-bold hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading && !system ? (
        <div className="p-16 text-center text-slate-400 space-y-3">
          <div className="w-8 h-8 border-3 border-slate-600 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs">Inspecting system runtime specifications...</p>
        </div>
      ) : system ? (
        <div className="space-y-6">
          {/* Section 1: Runtime & Health Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Database Card */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Database</span>
                <Database className="w-4 h-4 text-emerald-500" />
              </div>
              <div>
                <p className="text-lg font-bold text-slate-800 flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block animate-pulse" />
                  {system.database.status}
                </p>
                <p className="text-xs text-slate-500 mt-1 font-mono">{system.database.host}</p>
                <p className="text-[11px] text-slate-400">Database Name: {system.database.name}</p>
              </div>
            </div>

            {/* Runtime & Platform */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Node & Runtime</span>
                <Cpu className="w-4 h-4 text-blue-500" />
              </div>
              <div>
                <p className="text-lg font-bold text-slate-800">Node {system.nodeVersion}</p>
                <p className="text-xs text-slate-500 mt-1">Platform: {system.platform} ({system.environment})</p>
                <p className="text-[11px] text-slate-400">Process Uptime: {formatUptime(system.uptimeSeconds)}</p>
              </div>
            </div>

            {/* Storage Usage */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Local Storage</span>
                <HardDrive className="w-4 h-4 text-purple-500" />
              </div>
              <div>
                <p className="text-lg font-bold text-slate-800">{system.storage.totalStorageFormatted}</p>
                <p className="text-xs text-slate-500 mt-1">{system.storage.physicalFilesCount} Physical Document Files</p>
                <p className="text-[11px] text-slate-400 font-mono truncate" title={system.storage.uploadDirectory}>
                  {system.storage.uploadDirectory}
                </p>
              </div>
            </div>
          </div>

          {/* Section 2: Security & Policy Specifications */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/60">
              <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                <Lock className="w-4 h-4 text-slate-600" />
                Active Security Architecture & Controls
              </h2>
              <span className="text-xs font-bold text-emerald-700 bg-emerald-100/70 px-2.5 py-0.5 rounded-md">
                Enforced Server-Side
              </span>
            </div>

            <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
              <div className="space-y-3">
                <div className="flex justify-between border-b border-slate-100 pb-2">
                  <span className="text-slate-500 font-medium">Authentication Token:</span>
                  <span className="font-mono font-semibold text-slate-800">JWT (HMAC-SHA256)</span>
                </div>
                <div className="flex justify-between border-b border-slate-100 pb-2">
                  <span className="text-slate-500 font-medium">Session Expiry:</span>
                  <span className="font-semibold text-slate-800">{system.security.jwtExpiry}</span>
                </div>
                <div className="flex justify-between border-b border-slate-100 pb-2">
                  <span className="text-slate-500 font-medium">Password Hashing:</span>
                  <span className="font-semibold text-slate-800">bcrypt (12 salt rounds)</span>
                </div>
                <div className="flex justify-between border-b border-slate-100 pb-2">
                  <span className="text-slate-500 font-medium">Admin Data Isolation:</span>
                  <span className="font-semibold text-emerald-700">Strict Scoping by adminId</span>
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex justify-between border-b border-slate-100 pb-2">
                  <span className="text-slate-500 font-medium">Global Rate Limiting:</span>
                  <span className="font-semibold text-slate-800">
                    {system.security.rateLimitMax} reqs / {system.security.rateLimitWindowMs / 60000} mins
                  </span>
                </div>
                <div className="flex justify-between border-b border-slate-100 pb-2">
                  <span className="text-slate-500 font-medium">Login Brute-Force Gate:</span>
                  <span className="font-semibold text-slate-800">20 attempts / 15 mins</span>
                </div>
                <div className="flex justify-between border-b border-slate-100 pb-2">
                  <span className="text-slate-500 font-medium">CORS Authorized Origin:</span>
                  <span className="font-mono text-slate-800">{system.security.corsOrigin}</span>
                </div>
                <div className="flex justify-between border-b border-slate-100 pb-2">
                  <span className="text-slate-500 font-medium">HTTP Security Headers:</span>
                  <span className="font-semibold text-slate-800">Helmet (HSTS, CSP, X-Frame)</span>
                </div>
              </div>
            </div>
          </div>

          {/* Section 3: System Maintenance Action Panel */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
            <div>
              <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                <HardDrive className="w-4 h-4 text-purple-600" />
                Maintenance & System Tools
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Execute administrative system operations and clean up unreferenced file artifacts.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              <div className="p-4 rounded-xl border border-slate-100 bg-slate-50/60 flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold text-slate-800">Orphaned Storage Cleanup</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Deletes physical files on disk that lack active database version records.
                  </p>
                </div>
                <button
                  onClick={handleCleanupFiles}
                  disabled={actionLoading}
                  className="px-3.5 py-2 text-xs font-bold text-red-700 bg-red-50 hover:bg-red-100/80 border border-red-200 rounded-xl transition flex-shrink-0 ml-3"
                >
                  Run Cleanup
                </button>
              </div>

              <div className="p-4 rounded-xl border border-slate-100 bg-slate-50/60 flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold text-slate-800">Default Category Seeder</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Ensures all 4 default enterprise document categories and schema versions exist.
                  </p>
                </div>
                <button
                  onClick={handleSeedCategories}
                  disabled={actionLoading}
                  className="px-3.5 py-2 text-xs font-bold text-blue-700 bg-blue-50 hover:bg-blue-100/80 border border-blue-200 rounded-xl transition flex-shrink-0 ml-3"
                >
                  Verify Categories
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
};

export default SettingsPage;

