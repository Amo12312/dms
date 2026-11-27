import { useState, useEffect } from 'react';
import {
  X,
  FileText,
  Download,
  Clock,
  User,
  Shield,
  Calendar,
  Layers,
  AlertCircle,
  FileUp,
  Tag,
  CheckCircle2,
  XCircle,
  HardDrive,
  Info,
  Eye,
  EyeOff,
  ExternalLink,
} from 'lucide-react';
import { documentsAPI } from '../../api';
import { DocumentStatusBadge } from '../../components/common/DocumentStatusBadge';
import ReviewActionModal from './ReviewActionModal';
import Spinner from '../../components/common/Spinner';

const formatFileSize = (bytes) => {
  if (!bytes || bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${(bytes / Math.pow(k, i)).toFixed(1)} ${sizes[i]}`;
};

const formatDate = (dateString) => {
  if (!dateString) return '—';
  return new Date(dateString).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const DocumentDetailsModal = ({
  documentId,
  isOpen,
  onClose,
  onUploadNewVersion,
  onReviewed,
  currentUser,
}) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [downloadingId, setDownloadingId] = useState(null);
  const [reviewAction, setReviewAction] = useState(null); // { mode: 'approve' | 'reject' }

  // Preview state
  const [showPreview, setShowPreview] = useState(true);
  const [previewData, setPreviewData] = useState(null); // { url, mimeType }
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState('');

  const loadPreview = async (docId, versionId) => {
    if (!docId) return;
    try {
      setPreviewLoading(true);
      setPreviewError('');
      const { url, mimeType } = await documentsAPI.getPreviewBlobUrl(docId, versionId);
      setPreviewData({ url, mimeType });
    } catch (err) {
      console.warn('Preview error:', err);
      setPreviewError('Unable to render inline preview. Please use the Download button.');
    } finally {
      setPreviewLoading(false);
    }
  };

  const fetchDetails = async () => {
    if (!documentId) return;
    setLoading(true);
    setError('');
    try {
      const res = await documentsAPI.getDocumentById(documentId);
      setData(res.data);
      if (res.data?.document?._id) {
        loadPreview(res.data.document._id, res.data.document.currentVersionId?._id);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load document details.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isOpen || !documentId) {
      if (previewData?.url) {
        window.URL.revokeObjectURL(previewData.url);
      }
      setData(null);
      setPreviewData(null);
      return;
    }
    fetchDetails();
  }, [isOpen, documentId]);

  if (!isOpen) return null;

  const doc = data?.document;
  const versions = data?.versions || [];

  const handleDownload = async (docId, versionId, fileName) => {
    try {
      setDownloadingId(versionId || 'current');
      await documentsAPI.downloadFile(docId, versionId, fileName);
    } catch (err) {
      alert(err.response?.data?.message || 'Download failed. Please try again.');
    } finally {
      setDownloadingId(null);
    }
  };

  // Determine if current user can upload new version
  const canUploadVersion = () => {
    if (!doc || !currentUser) return false;
    if (currentUser.role === 'superadmin') return true;
    if (currentUser.role === 'admin') {
      return String(doc.adminId?._id || doc.adminId) === String(currentUser._id || currentUser.id);
    }
    return String(doc.userId?._id || doc.userId) === String(currentUser._id || currentUser.id);
  };

  // Determine review authorization
  const isReviewable = ['submitted', 'pending_approval', 'resubmitted'].includes(doc?.status);
  const isUploader =
    String(doc?.uploadedBy?._id || doc?.uploadedBy) ===
    String(currentUser?._id || currentUser?.id);

  const canReview =
    isReviewable &&
    (currentUser?.role === 'superadmin' ||
      (currentUser?.role === 'admin' &&
        String(doc?.adminId?._id || doc?.adminId) ===
          String(currentUser?._id || currentUser?.id) &&
        !isUploader));

  const adminSelfUpload =
    isReviewable && currentUser?.role === 'admin' && isUploader;

  return (
    <>
      <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200">
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/70">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center">
                <FileText className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-slate-800 line-clamp-1">
                  {doc ? doc.title : 'Document Details'}
                </h2>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="text-xs text-slate-500">ID: {documentId}</span>
                  {doc?.categoryId?.name && (
                    <>
                      <span className="text-slate-300">•</span>
                      <span className="inline-flex items-center text-xs font-medium text-slate-600 bg-slate-200/70 px-2 py-0.5 rounded-md">
                        <Tag className="w-3 h-3 mr-1" />
                        {doc.categoryId.name}
                      </span>
                    </>
                  )}
                </div>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Content Body */}
          <div className="overflow-y-auto p-6 space-y-6 flex-1">
            {loading && (
              <div className="flex flex-col items-center justify-center py-16 text-slate-400">
                <div className="w-8 h-8 border-3 border-blue-600 border-t-transparent rounded-full animate-spin mb-3" />
                <p className="text-sm">Loading document specifications...</p>
              </div>
            )}

            {error && (
              <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                {error}
              </div>
            )}

            {doc && !loading && (
              <>
                {/* Status and Action Ribbon */}
                <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200/80">
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                      Workflow Status:
                    </span>
                    <DocumentStatusBadge status={doc.status} />
                    <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-blue-100 text-blue-700">
                      Version v{doc.versionCount || 1}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {/* Review actions if authorized */}
                    {canReview && (
                      <div className="flex items-center gap-1.5 mr-2">
                        <button
                          onClick={() => setReviewAction({ mode: 'approve' })}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-emerald-600 rounded-lg shadow-2xs hover:bg-emerald-700 transition"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Approve
                        </button>
                        <button
                          onClick={() => setReviewAction({ mode: 'reject' })}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-red-600 rounded-lg shadow-2xs hover:bg-red-700 transition"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          Reject
                        </button>
                      </div>
                    )}

                    {adminSelfUpload && (
                      <span className="text-xs font-medium text-amber-700 bg-amber-100/70 border border-amber-200 px-2.5 py-1 rounded-lg">
                        Admin Upload — Awaiting Super Admin Review
                      </span>
                    )}

                    {doc.currentVersionId && (
                      <button
                        onClick={() =>
                          handleDownload(
                            doc._id,
                            doc.currentVersionId?._id || doc.currentVersionId,
                            doc.currentVersionId?.originalFileName || `${doc.title}.pdf`
                          )
                        }
                        disabled={downloadingId === 'current'}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg shadow-2xs hover:bg-slate-100 transition disabled:opacity-50"
                      >
                        <Download className="w-3.5 h-3.5" />
                        {downloadingId === 'current' ? 'Downloading...' : 'Download File'}
                      </button>
                    )}

                    {canUploadVersion() && onUploadNewVersion && (
                      <button
                        onClick={() => {
                          onClose();
                          onUploadNewVersion(doc);
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 rounded-lg shadow-2xs hover:bg-blue-700 transition"
                      >
                        <FileUp className="w-3.5 h-3.5" />
                        Upload New Version
                      </button>
                    )}
                  </div>
                </div>

                {/* Rejection Notice Banner if Rejected */}
                {doc.status === 'rejected' && (
                  <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-red-800 space-y-1">
                    <div className="flex items-center gap-2 font-semibold text-sm text-red-700">
                      <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0" />
                      Document Requires Revision (Rejected)
                    </div>
                    <p className="text-sm pl-6 text-red-700">
                      <strong>Reason:</strong> {doc.rejectionReason || 'No reason provided by reviewer.'}
                    </p>
                    {doc.reviewedBy && (
                      <p className="text-xs pl-6 text-red-500">
                        Reviewed by {doc.reviewedBy.fullName || 'Admin'} on {formatDate(doc.reviewedAt)}
                      </p>
                    )}
                  </div>
                )}

                {/* Approval Notice Banner if Approved */}
                {doc.status === 'approved' && doc.reviewedBy && (
                  <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                      <span>
                        Verified and approved by <strong>{doc.reviewedBy.fullName}</strong> ({doc.reviewedBy.role}) on{' '}
                        {formatDate(doc.reviewedAt)}.
                      </span>
                    </div>
                  </div>
                )}

                {/* ─── Live Document Preview Window ─── */}
                <div className="rounded-xl border border-slate-200 overflow-hidden bg-slate-50">
                  <div className="px-4 py-2.5 bg-slate-100/90 border-b border-slate-200 flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-800 flex items-center gap-2">
                      <Eye className="w-4 h-4 text-slate-600" />
                      Live Document Preview
                    </span>
                    <div className="flex items-center gap-3">
                      {previewData?.url && (
                        <a
                          href={previewData.url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-blue-600 hover:text-blue-800 font-semibold inline-flex items-center gap-1 transition"
                        >
                          <ExternalLink className="w-3.5 h-3.5" /> Fullscreen View
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => setShowPreview((p) => !p)}
                        className="text-slate-600 hover:text-slate-900 font-medium inline-flex items-center gap-1"
                      >
                        {showPreview ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        {showPreview ? 'Hide Preview' : 'Show Preview'}
                      </button>
                    </div>
                  </div>

                  {showPreview && (
                    <div className="p-3 bg-white min-h-[320px] flex items-center justify-center">
                      {previewLoading ? (
                        <div className="text-center py-12 text-slate-400">
                          <Spinner size="md" className="mx-auto mb-2 text-blue-600" />
                          <p className="text-xs font-medium">Loading document preview...</p>
                        </div>
                      ) : previewError ? (
                        <div className="text-center py-8 text-slate-500 text-xs">
                          <p>{previewError}</p>
                        </div>
                      ) : previewData?.mimeType?.includes('pdf') ? (
                        <iframe
                          src={previewData.url}
                          title="Document PDF Preview"
                          className="w-full h-[520px] rounded-lg border border-slate-200 shadow-inner"
                        />
                      ) : previewData?.mimeType?.includes('image') ? (
                        <div className="w-full flex justify-center bg-slate-900/5 p-3 rounded-lg">
                          <img
                            src={previewData.url}
                            alt="Document Preview"
                            className="max-h-[520px] max-w-full object-contain rounded-lg shadow-sm"
                          />
                        </div>
                      ) : (
                        <div className="text-center py-10 space-y-2">
                          <FileText className="w-10 h-10 text-slate-400 mx-auto" />
                          <p className="text-xs text-slate-700 font-semibold">Preview not available for this file type.</p>
                          <p className="text-[11px] text-slate-400">Please use the "Download File" button above to view.</p>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Primary Document Meta Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Left Card: Document & Owner Info */}
                  <div className="p-4 rounded-xl border border-slate-200 space-y-3 bg-white">
                    <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wide flex items-center gap-1.5">
                      <User className="w-3.5 h-3.5 text-slate-400" /> Ownership & Participants
                    </h3>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between border-b border-slate-100 pb-1.5">
                        <span className="text-slate-500">Document Owner:</span>
                        <span className="font-medium text-slate-800">
                          {doc.userId?.fullName} ({doc.userId?.email})
                        </span>
                      </div>
                      <div className="flex justify-between border-b border-slate-100 pb-1.5">
                        <span className="text-slate-500">Uploaded By:</span>
                        <span className="font-medium text-slate-800">
                          {doc.uploadedBy?.fullName}{' '}
                          <span className="text-xs text-slate-400">({doc.uploadedBy?.role})</span>
                        </span>
                      </div>
                      <div className="flex justify-between border-b border-slate-100 pb-1.5">
                        <span className="text-slate-500">Assigned Admin:</span>
                        <span className="font-medium text-slate-800">
                          {doc.adminId ? doc.adminId.fullName : <span className="text-slate-400">Unassigned</span>}
                        </span>
                      </div>
                      {doc.description && (
                        <div className="pt-1">
                          <span className="text-slate-500 block text-xs">Description:</span>
                          <p className="text-slate-700 text-sm mt-0.5">{doc.description}</p>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Right Card: Current File Attributes */}
                  <div className="p-4 rounded-xl border border-slate-200 space-y-3 bg-white">
                    <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wide flex items-center gap-1.5">
                      <HardDrive className="w-3.5 h-3.5 text-slate-400" /> Active File Specs
                    </h3>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between border-b border-slate-100 pb-1.5">
                        <span className="text-slate-500">Original File:</span>
                        <span className="font-medium text-slate-800 truncate max-w-[220px]">
                          {doc.currentVersionId?.originalFileName || '—'}
                        </span>
                      </div>
                      <div className="flex justify-between border-b border-slate-100 pb-1.5">
                        <span className="text-slate-500">File Size:</span>
                        <span className="font-medium text-slate-800">
                          {formatFileSize(doc.currentVersionId?.fileSize)}
                        </span>
                      </div>
                      <div className="flex justify-between border-b border-slate-100 pb-1.5">
                        <span className="text-slate-500">MIME Type:</span>
                        <span className="font-medium text-slate-800 text-xs">
                          {doc.currentVersionId?.mimeType || 'application/octet-stream'}
                        </span>
                      </div>
                      <div className="flex justify-between border-b border-slate-100 pb-1.5">
                        <span className="text-slate-500">Last Modified:</span>
                        <span className="font-medium text-slate-800">
                          {formatDate(doc.updatedAt || doc.createdAt)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Dynamic Category Form Values */}
                <div className="rounded-xl border border-slate-200 overflow-hidden">
                  <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                    <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wide flex items-center gap-2">
                      <Info className="w-3.5 h-3.5 text-blue-600" /> Category Custom Form Data
                    </h3>
                    <span className="text-xs text-slate-500">
                      Schema v{doc.categorySchemaVersion || 1}
                    </span>
                  </div>
                  <div className="p-4">
                    {doc.categoryId?.fields && doc.categoryId.fields.length > 0 ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                        {doc.categoryId.fields.map((field) => {
                          const val = doc.formData ? doc.formData[field.fieldKey] : undefined;
                          let displayVal = '—';
                          if (val !== undefined && val !== null && val !== '') {
                            if (typeof val === 'boolean') {
                              displayVal = val ? 'Yes' : 'No';
                            } else {
                              displayVal = String(val);
                            }
                          }

                          return (
                            <div key={field.fieldKey} className="bg-slate-50/70 p-3 rounded-lg border border-slate-100">
                              <span className="text-xs text-slate-500 block font-medium">
                                {field.label}
                              </span>
                              <span className="text-sm font-semibold text-slate-800 mt-1 block break-words">
                                {displayVal}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <p className="text-sm text-slate-400 italic">No custom category fields configured.</p>
                    )}
                  </div>
                </div>

                {/* Version History Timeline */}
                <div className="rounded-xl border border-slate-200 overflow-hidden">
                  <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                    <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wide flex items-center gap-2">
                      <Layers className="w-3.5 h-3.5 text-purple-600" /> Version History ({versions.length})
                    </h3>
                    <span className="text-xs text-slate-500">Immutable revision audit trail</span>
                  </div>
                  <div className="divide-y divide-slate-100">
                    {versions.length === 0 ? (
                      <p className="p-4 text-sm text-slate-400 italic">No version records available.</p>
                    ) : (
                      versions.map((ver) => {
                        const isCurrent =
                          String(ver._id) ===
                          String(doc.currentVersionId?._id || doc.currentVersionId);

                        return (
                          <div
                            key={ver._id}
                            className={`p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                              isCurrent ? 'bg-blue-50/30' : 'hover:bg-slate-50/50'
                            } transition`}
                          >
                            <div className="flex items-start gap-3">
                              <span
                                className={`px-2.5 py-1 rounded-md text-xs font-bold ${
                                  isCurrent
                                    ? 'bg-blue-600 text-white'
                                    : 'bg-slate-200 text-slate-700'
                                }`}
                              >
                                v{ver.versionNumber}
                              </span>
                              <div>
                                <div className="flex items-center gap-2">
                                  <p className="text-sm font-medium text-slate-800">
                                    {ver.originalFileName}
                                  </p>
                                  {isCurrent && (
                                    <span className="text-[10px] font-semibold bg-emerald-100 text-emerald-700 px-1.5 py-0.5 rounded">
                                      Current
                                    </span>
                                  )}
                                </div>
                                <p className="text-xs text-slate-500 mt-0.5">
                                  {formatFileSize(ver.fileSize)} • Uploaded on {formatDate(ver.uploadedAt || ver.createdAt)}
                                  {ver.uploadedBy && ` by ${ver.uploadedBy.fullName || 'User'}`}
                                </p>
                              </div>
                            </div>

                            <div>
                              <button
                                onClick={() => handleDownload(doc._id, ver._id, ver.originalFileName)}
                                disabled={downloadingId === ver._id}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 transition shadow-2xs disabled:opacity-50"
                              >
                                <Download className="w-3.5 h-3.5" />
                                {downloadingId === ver._id ? 'Downloading...' : 'Download'}
                              </button>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Footer */}
          <div className="px-6 py-3.5 border-t border-slate-100 bg-slate-50 flex justify-end">
            <button
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-200/60 rounded-xl transition"
            >
              Close
            </button>
          </div>
        </div>
      </div>

      {/* Review Action Modal */}
      {reviewAction && doc && (
        <ReviewActionModal
          document={doc}
          mode={reviewAction.mode}
          isOpen={Boolean(reviewAction)}
          onClose={() => setReviewAction(null)}
          onSuccess={(updatedDoc) => {
            setReviewAction(null);
            fetchDetails();
            onReviewed?.(updatedDoc);
          }}
        />
      )}
    </>
  );
};

export default DocumentDetailsModal;
