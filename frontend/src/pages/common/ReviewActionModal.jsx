import { useState, useEffect } from 'react';
import {
  X,
  CheckCircle2,
  XCircle,
  AlertCircle,
  FileText,
  User,
  Tag,
  MessageSquare,
} from 'lucide-react';
import { documentsAPI } from '../../api';

/**
 * ReviewActionModal
 * Handles formal approval or rejection with mandatory feedback for documents.
 *
 * Props:
 *  - document: Document object to review
 *  - mode: 'approve' | 'reject'
 *  - isOpen: boolean
 *  - onClose: () => void
 *  - onSuccess: (updatedDoc) => void
 */
const ReviewActionModal = ({
  document: doc,
  mode = 'approve',
  isOpen,
  onClose,
  onSuccess,
}) => {
  const [rejectionReason, setRejectionReason] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setRejectionReason('');
      setNotes('');
      setError('');
    }
  }, [isOpen, doc, mode]);

  if (!isOpen || !doc) return null;

  const isReject = mode === 'reject';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (isReject && (!rejectionReason.trim() || rejectionReason.trim().length < 3)) {
      setError('Please provide a specific rejection reason (minimum 3 characters) so the user can revise their document.');
      return;
    }

    setLoading(true);

    try {
      let res;
      if (isReject) {
        res = await documentsAPI.rejectDocument(doc._id, {
          rejectionReason: rejectionReason.trim(),
        });
      } else {
        res = await documentsAPI.approveDocument(doc._id, {
          notes: notes.trim() || undefined,
        });
      }

      onSuccess?.(res.data?.document || doc);
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || `Failed to ${mode} document.`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div
          className={`flex items-center justify-between px-6 py-4 border-b ${
            isReject ? 'bg-red-50/80 border-red-100' : 'bg-emerald-50/80 border-emerald-100'
          }`}
        >
          <div className="flex items-center gap-3">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                isReject ? 'bg-red-100 text-red-600' : 'bg-emerald-100 text-emerald-600'
              }`}
            >
              {isReject ? <XCircle className="w-5 h-5" /> : <CheckCircle2 className="w-5 h-5" />}
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-800">
                {isReject ? 'Reject Document Submission' : 'Approve Document Submission'}
              </h2>
              <p className="text-xs text-slate-500">
                Action will be logged in the immutable system audit trail.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3.5 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Document Summary Card */}
          <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/80 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Document:</span>
              <span className="font-semibold text-slate-800 line-clamp-1">{doc.title}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Submitter:</span>
              <span className="font-medium text-slate-700">
                {doc.userId?.fullName || 'User'} ({doc.userId?.email || '—'})
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Category / Version:</span>
              <span className="font-medium text-slate-700">
                {doc.categoryId?.name || 'General'} • v{doc.versionCount || 1}
              </span>
            </div>
          </div>

          {/* Rejection Feedback (Mandatory) */}
          {isReject ? (
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide">
                Rejection Reason & Required Changes <span className="text-red-500">*</span>
              </label>
              <textarea
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="Explain clearly why this document is being rejected (e.g., signature missing, blurry scan, expired validity)..."
                rows={4}
                required
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-red-400 focus:border-red-400 placeholder:text-slate-400"
              />
              <p className="text-[11px] text-slate-400">
                This message will be sent directly to the document owner with a request to resubmit.
              </p>
            </div>
          ) : (
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide">
                Approval Remarks <span className="text-slate-400 font-normal">(Optional)</span>
              </label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Optional notes or remarks regarding this approval..."
                rows={3}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-400 focus:border-emerald-400 placeholder:text-slate-400"
              />
              <p className="text-[11px] text-slate-400">
                The submitter will receive an instant in-app notification confirming approval.
              </p>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className={`px-5 py-2 text-xs font-bold text-white rounded-xl shadow-xs transition flex items-center gap-2 ${
                isReject
                  ? 'bg-red-600 hover:bg-red-700 disabled:opacity-50'
                  : 'bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50'
              }`}
            >
              {loading && (
                <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              )}
              {loading
                ? 'Processing...'
                : isReject
                ? 'Confirm Rejection'
                : 'Confirm Approval'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ReviewActionModal;

