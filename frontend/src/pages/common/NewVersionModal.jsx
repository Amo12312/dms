import { useState, useEffect } from 'react';
import { X, UploadCloud, AlertCircle, FileText, CheckCircle2 } from 'lucide-react';
import { documentsAPI } from '../../api';
import DynamicFormRenderer from '../../components/common/DynamicFormRenderer';

const NewVersionModal = ({ document: doc, isOpen, onClose, onSuccess }) => {
  const [file, setFile] = useState(null);
  const [formData, setFormData] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [dragOver, setDragOver] = useState(false);

  useEffect(() => {
    if (doc) {
      setFile(null);
      setError('');
      setFormData(doc.formData || {});
    }
  }, [doc, isOpen]);

  if (!isOpen || !doc) return null;

  const category = doc.categoryId || {};
  const allowedTypes = category.allowedFileTypes || [];
  const maxSizeBytes = (category.maxFileSizeMB || 10) * 1024 * 1024;

  const handleFieldChange = (key, val) => {
    setFormData((prev) => ({ ...prev, [key]: val }));
  };

  const validateFile = (selectedFile) => {
    if (!selectedFile) return 'Please choose a file.';

    const ext = selectedFile.name.split('.').pop().toLowerCase();
    if (allowedTypes.length > 0 && !allowedTypes.includes(ext)) {
      return `File type ".${ext}" is not allowed. Permitted types: ${allowedTypes.join(', ')}`;
    }

    if (selectedFile.size > maxSizeBytes) {
      return `File size (${(selectedFile.size / 1024 / 1024).toFixed(1)} MB) exceeds limit of ${category.maxFileSizeMB || 10} MB.`;
    }

    return null;
  };

  const onFileChange = (e) => {
    const selected = e.target.files?.[0];
    if (selected) {
      const err = validateFile(selected);
      if (err) {
        setError(err);
        setFile(null);
      } else {
        setError('');
        setFile(selected);
      }
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const dropped = e.dataTransfer.files?.[0];
    if (dropped) {
      const err = validateFile(dropped);
      if (err) {
        setError(err);
        setFile(null);
      } else {
        setError('');
        setFile(dropped);
      }
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file) {
      setError('Please select a revised file to upload.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('formData', JSON.stringify(formData));

      const res = await documentsAPI.uploadNewVersion(doc._id, fd);
      onSuccess?.(res.data);
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to upload new version.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/70">
          <div>
            <h2 className="text-lg font-bold text-slate-800">
              Upload Revised Document (v{(doc.versionCount || 1) + 1})
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Revising: <span className="font-semibold text-slate-700">{doc.title}</span>
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="overflow-y-auto p-6 space-y-5 flex-1">
          {error && (
            <div className="p-3.5 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {doc.status === 'rejected' && (
            <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-xl text-amber-800 text-xs">
              <p className="font-semibold mb-0.5">Resubmission Notice:</p>
              <p>Uploading a revised file will transition this document status to <strong>Resubmitted</strong> and re-queue it for admin review.</p>
            </div>
          )}

          {/* File Dropzone */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-2">
              Select Revised File <span className="text-red-500">*</span>
            </label>
            <div
              onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={handleDrop}
              className={`border-2 border-dashed rounded-xl p-6 text-center transition ${
                dragOver
                  ? 'border-blue-500 bg-blue-50/50'
                  : file
                  ? 'border-emerald-400 bg-emerald-50/20'
                  : 'border-slate-300 bg-slate-50 hover:bg-slate-100/60'
              }`}
            >
              {file ? (
                <div className="flex items-center justify-between p-3 bg-white border border-emerald-200 rounded-lg shadow-2xs">
                  <div className="flex items-center gap-3 truncate">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
                    <div className="text-left truncate">
                      <p className="text-sm font-semibold text-slate-800 truncate">{file.name}</p>
                      <p className="text-xs text-slate-400">
                        {(file.size / 1024 / 1024).toFixed(2)} MB
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setFile(null)}
                    className="text-xs text-red-600 hover:text-red-800 font-medium px-2 py-1 rounded hover:bg-red-50 transition ml-2"
                  >
                    Change
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  <UploadCloud className="w-10 h-10 text-slate-400 mx-auto" />
                  <div className="text-sm text-slate-600">
                    <label className="text-blue-600 font-semibold cursor-pointer hover:underline">
                      Click to choose file
                      <input
                        type="file"
                        className="hidden"
                        onChange={onFileChange}
                        accept={allowedTypes.length > 0 ? allowedTypes.map((t) => `.${t}`).join(',') : undefined}
                      />
                    </label>{' '}
                    or drag and drop here
                  </div>
                  <p className="text-xs text-slate-400">
                    Allowed types: {allowedTypes.join(', ').toUpperCase() || 'ALL'} • Max size: {category.maxFileSizeMB || 10} MB
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Dynamic Category Form Section */}
          {category.fields && category.fields.length > 0 && (
            <div className="space-y-3 pt-2">
              <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wide">
                Update Metadata / Custom Fields
              </h3>
              <div className="bg-slate-50/80 p-4 rounded-xl border border-slate-200">
                <DynamicFormRenderer
                  fields={category.fields}
                  formData={formData}
                  onChange={handleFieldChange}
                />
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-xl transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || !file}
              className="px-5 py-2 text-sm font-semibold text-white bg-blue-600 rounded-xl hover:bg-blue-700 transition disabled:opacity-50 shadow-xs flex items-center gap-2"
            >
              {loading && <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />}
              {loading ? 'Uploading...' : `Upload v${(doc.versionCount || 1) + 1}`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default NewVersionModal;

