import { useState, useEffect } from 'react';
import {
  BarChart2,
  FileSpreadsheet,
  FileText,
  Download,
  Calendar,
  Filter,
  Users,
  Shield,
  Layers,
  CheckCircle2,
  Clock,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import { categoriesAPI, reportsAPI, documentsAPI } from '../../api';
import { useAuth } from '../../context/AuthContext';

const ReportsPage = () => {
  const { user } = useAuth();
  const isSuperAdmin = user?.role === 'superadmin';

  // Filters for Document Reports
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Download loading states
  const [downloadingDocXls, setDownloadingDocXls] = useState(false);
  const [downloadingDocPdf, setDownloadingDocPdf] = useState(false);
  const [downloadingWorkloadXls, setDownloadingWorkloadXls] = useState(false);
  const [downloadingWorkloadPdf, setDownloadingWorkloadPdf] = useState(false);
  const [downloadingAuditXls, setDownloadingAuditXls] = useState(false);

  // Status message
  const [message, setMessage] = useState({ type: '', text: '' });

  useEffect(() => {
    const fetchCats = async () => {
      try {
        const res = await categoriesAPI.getCategories({ all: 'true' });
        setCategories(res.data?.categories || []);
      } catch (e) {}
    };
    fetchCats();
  }, []);

  const handleDownloadDocsExcel = async () => {
    setDownloadingDocXls(true);
    setMessage({ type: '', text: '' });
    try {
      await reportsAPI.downloadDocumentsExcel({
        status: selectedStatus || undefined,
        categoryId: selectedCategory || undefined,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
      });
      setMessage({ type: 'success', text: 'Document Excel report generated and downloaded successfully!' });
    } catch (err) {
      setMessage({ type: 'error', text: 'Failed to generate Excel report. Please try again.' });
    } finally {
      setDownloadingDocXls(false);
    }
  };

  const handleDownloadDocsPdf = async () => {
    setDownloadingDocPdf(true);
    setMessage({ type: '', text: '' });
    try {
      await reportsAPI.downloadDocumentsPdf({
        status: selectedStatus || undefined,
        categoryId: selectedCategory || undefined,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
      });
      setMessage({ type: 'success', text: 'Document PDF compliance report generated and downloaded successfully!' });
    } catch (err) {
      setMessage({ type: 'error', text: 'Failed to generate PDF report. Please try again.' });
    } finally {
      setDownloadingDocPdf(false);
    }
  };

  const handleDownloadWorkloadExcel = async () => {
    setDownloadingWorkloadXls(true);
    setMessage({ type: '', text: '' });
    try {
      await reportsAPI.downloadWorkloadExcel();
      setMessage({ type: 'success', text: 'Admin workload Excel report downloaded successfully!' });
    } catch (err) {
      setMessage({ type: 'error', text: 'Failed to generate workload Excel report.' });
    } finally {
      setDownloadingWorkloadXls(false);
    }
  };

  const handleDownloadWorkloadPdf = async () => {
    setDownloadingWorkloadPdf(true);
    setMessage({ type: '', text: '' });
    try {
      await reportsAPI.downloadWorkloadPdf();
      setMessage({ type: 'success', text: 'Admin workload PDF report downloaded successfully!' });
    } catch (err) {
      setMessage({ type: 'error', text: 'Failed to generate workload PDF report.' });
    } finally {
      setDownloadingWorkloadPdf(false);
    }
  };

  const handleDownloadAuditExcel = async () => {
    setDownloadingAuditXls(true);
    setMessage({ type: '', text: '' });
    try {
      await reportsAPI.downloadAuditExcel();
      setMessage({ type: 'success', text: 'Audit trail Excel report downloaded successfully!' });
    } catch (err) {
      setMessage({ type: 'error', text: 'Failed to generate audit Excel report.' });
    } finally {
      setDownloadingAuditXls(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2.5">
          <BarChart2 className="w-6 h-6 text-purple-600" />
          Reports & Compliance Analytics
        </h1>
        <p className="text-slate-500 text-sm mt-0.5">
          Generate formal audit reports and download formatted spreadsheets (Excel .xlsx) or printable documents (PDF .pdf).
        </p>
      </div>

      {message.text && (
        <div
          className={`p-4 rounded-xl text-xs flex items-center justify-between ${
            message.type === 'error'
              ? 'bg-red-50 text-red-700 border border-red-200'
              : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
          }`}
        >
          <div className="flex items-center gap-2">
            {message.type === 'error' ? (
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
            )}
            <span>{message.text}</span>
          </div>
          <button
            onClick={() => setMessage({ type: '', text: '' })}
            className="text-xs font-bold hover:underline ml-4"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Report 1: Documents Summary Report */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 md:p-8 shadow-xs space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-5">
          <div className="flex items-start gap-3.5">
            <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center flex-shrink-0 shadow-2xs">
              <FileText className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-800">
                Documents Status & Compliance Report
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {isSuperAdmin
                  ? 'System-wide roster of all uploaded documents, categories, versions, and reviewer audit trails.'
                  : 'Roster of documents submitted by your assigned users, with status and category details.'}
              </p>
            </div>
          </div>
        </div>

        {/* Filter Controls */}
        <div className="space-y-4">
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide">
            Filter Report Parameters
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {/* Status Filter */}
            <div>
              <span className="block text-[11px] font-medium text-slate-500 mb-1">Status</span>
              <select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              >
                <option value="">All Statuses</option>
                <option value="approved">Approved</option>
                <option value="pending_approval">Pending Approval</option>
                <option value="rejected">Rejected</option>
                <option value="resubmitted">Resubmitted</option>
                <option value="draft">Draft</option>
              </select>
            </div>

            {/* Category Filter */}
            <div>
              <span className="block text-[11px] font-medium text-slate-500 mb-1">Category</span>
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              >
                <option value="">All Categories</option>
                {categories.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Start Date */}
            <div>
              <span className="block text-[11px] font-medium text-slate-500 mb-1">Start Date</span>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>

            {/* End Date */}
            <div>
              <span className="block text-[11px] font-medium text-slate-500 mb-1">End Date</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>
          </div>
        </div>

        {/* Export Buttons */}
        <div className="flex flex-col sm:flex-row items-center gap-3 pt-2">
          <button
            onClick={handleDownloadDocsExcel}
            disabled={downloadingDocXls}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition disabled:opacity-50"
          >
            {downloadingDocXls ? (
              <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <FileSpreadsheet className="w-4 h-4" />
            )}
            {downloadingDocXls ? 'Generating Excel...' : 'Export to Excel (.xlsx)'}
          </button>

          <button
            onClick={handleDownloadDocsPdf}
            disabled={downloadingDocPdf}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold shadow-xs transition disabled:opacity-50"
          >
            {downloadingDocPdf ? (
              <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <FileText className="w-4 h-4" />
            )}
            {downloadingDocPdf ? 'Generating PDF...' : 'Export to PDF (.pdf)'}
          </button>
        </div>
      </div>

      {/* Super Admin Specialized Reports */}
      {isSuperAdmin && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Report 2: Admin Workload Report */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs flex flex-col justify-between space-y-5">
            <div className="space-y-3">
              <div className="w-12 h-12 rounded-xl bg-purple-50 text-purple-700 flex items-center justify-center shadow-2xs">
                <Users className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-800">
                  Admin Workload & User Allocation Report
                </h3>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                  Comprehensive audit of administrator capacity, user assignments, active vs suspended users, and allocation share percentages.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-2">
              <button
                onClick={handleDownloadWorkloadExcel}
                disabled={downloadingWorkloadXls}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold shadow-xs transition disabled:opacity-50"
              >
                {downloadingWorkloadXls ? (
                  <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                )}
                {downloadingWorkloadXls ? 'Exporting...' : 'Excel (.xlsx)'}
              </button>

              <button
                onClick={handleDownloadWorkloadPdf}
                disabled={downloadingWorkloadPdf}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold shadow-xs transition disabled:opacity-50"
              >
                {downloadingWorkloadPdf ? (
                  <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <FileText className="w-3.5 h-3.5" />
                )}
                {downloadingWorkloadPdf ? 'Exporting...' : 'PDF (.pdf)'}
              </button>
            </div>
          </div>

          {/* Report 3: Audit Trail Report */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs flex flex-col justify-between space-y-5">
            <div className="space-y-3">
              <div className="w-12 h-12 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center shadow-2xs">
                <Shield className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-800">
                  System Audit Trail & Security Logs
                </h3>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                  Export up to 2,000 immutable activity logs with actor identities, IP addresses, timestamps, actions performed, and target details.
                </p>
              </div>
            </div>

            <div className="pt-2">
              <button
                onClick={handleDownloadAuditExcel}
                disabled={downloadingAuditXls}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold shadow-xs transition disabled:opacity-50"
              >
                {downloadingAuditXls ? (
                  <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
                )}
                {downloadingAuditXls ? 'Exporting Audit Trail...' : 'Export Audit Trail to Excel (.xlsx)'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ReportsPage;

