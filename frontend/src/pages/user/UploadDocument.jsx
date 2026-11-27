import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  UploadCloud,
  FileText,
  AlertCircle,
  CheckCircle2,
  FolderPlus,
  Info,
  UserCheck,
  Send,
  Save,
  ArrowLeft,
} from 'lucide-react';
import { categoriesAPI, documentsAPI, usersAPI } from '../../api';
import { useAuth } from '../../context/AuthContext';
import DynamicFormRenderer from '../../components/common/DynamicFormRenderer';

const UploadDocument = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();

  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [targetUsers, setTargetUsers] = useState([]);
  const [selectedUserId, setSelectedUserId] = useState('');

  // Form State
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [file, setFile] = useState(null);
  const [formData, setFormData] = useState({});
  const [formErrors, setFormErrors] = useState({});

  // UI state
  const [loading, setLoading] = useState(false);
  const [loadingCategories, setLoadingCategories] = useState(true);
  const [pageError, setPageError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [dragOver, setDragOver] = useState(false);

  // Load Categories & Users (if admin/superadmin)
  useEffect(() => {
    const initData = async () => {
      try {
        setLoadingCategories(true);
        const catRes = await categoriesAPI.getCategories({ all: 'true' });
        const activeCats = (catRes.data?.categories || []).filter((c) => c.isActive);
        setCategories(activeCats);

        // If user is Admin or Super Admin, fetch users for delegation
        if (user?.role === 'admin' || user?.role === 'superadmin') {
          const userRes = await usersAPI.getUsers({ limit: 100, role: 'user' });
          setTargetUsers(userRes.data?.users || []);
        }
      } catch (err) {
        setPageError('Failed to load initial upload settings.');
      } finally {
        setLoadingCategories(false);
      }
    };

    initData();
  }, [user]);

  // Handle Category Change
  const handleCategoryChange = (e) => {
    const catId = e.target.value;
    const cat = categories.find((c) => c._id === catId);
    setSelectedCategory(cat || null);
    setFormData({});
    setFormErrors({});
    // Revalidate file if one was selected
    if (file && cat) {
      const ext = file.name.split('.').pop().toLowerCase();
      const allowed = (cat.allowedFileTypes || []).map((t) => t.toLowerCase());
      if (allowed.length > 0 && !allowed.includes(ext)) {
        setFile(null);
        setPageError(`File cleared: .${ext} is not allowed for category "${cat.name}".`);
      }
    }
  };

  const handleFieldChange = (key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
    if (formErrors[key]) {
      setFormErrors((prev) => {
        const copy = { ...prev };
        delete copy[key];
        return copy;
      });
    }
  };

  const validateFile = (candidate) => {
    if (!candidate) return 'Please choose a file.';

    if (selectedCategory) {
      const ext = candidate.name.split('.').pop().toLowerCase();
      const allowed = (selectedCategory.allowedFileTypes || []).map((t) => t.toLowerCase());
      if (allowed.length > 0 && !allowed.includes(ext)) {
        return `File type ".${ext}" is not allowed. Allowed types: ${allowed.join(', ')}`;
      }

      const maxBytes = (selectedCategory.maxFileSizeMB || 10) * 1024 * 1024;
      if (candidate.size > maxBytes) {
        return `File size (${(candidate.size / 1024 / 1024).toFixed(1)} MB) exceeds category limit of ${selectedCategory.maxFileSizeMB || 10} MB.`;
      }
    }

    return null;
  };

  const onFileInputChange = (e) => {
    const selected = e.target.files?.[0];
    if (selected) {
      const err = validateFile(selected);
      if (err) {
        setPageError(err);
        setFile(null);
      } else {
        setPageError('');
        setFile(selected);
      }
    }
  };

  const onDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const dropped = e.dataTransfer.files?.[0];
    if (dropped) {
      const err = validateFile(dropped);
      if (err) {
        setPageError(err);
        setFile(null);
      } else {
        setPageError('');
        setFile(dropped);
      }
    }
  };

  const handleSubmit = async (submitImmediately) => {
    setPageError('');
    setSuccessMsg('');

    // Pre-flight checks
    if (!title.trim()) {
      setPageError('Document title is required.');
      return;
    }

    if (!selectedCategory) {
      setPageError('Please select a document category.');
      return;
    }

    if (!file) {
      setPageError('Please select a file to upload.');
      return;
    }

    if ((user?.role === 'admin' || user?.role === 'superadmin') && !selectedUserId) {
      setPageError('Please select the user on whose behalf you are uploading.');
      return;
    }

    // Dynamic field validation if submitting immediately
    if (submitImmediately && selectedCategory.fields) {
      const clientErrors = {};
      selectedCategory.fields.forEach((field) => {
        if (field.isRequired) {
          const val = formData[field.fieldKey];
          if (val === undefined || val === null || val === '') {
            clientErrors[field.fieldKey] = `${field.label} is required.`;
          }
        }
      });

      if (Object.keys(clientErrors).length > 0) {
        setFormErrors(clientErrors);
        setPageError('Please complete all required category fields before submitting.');
        return;
      }
    }

    setLoading(true);

    try {
      const payload = new FormData();
      payload.append('title', title.trim());
      if (description.trim()) payload.append('description', description.trim());
      payload.append('categoryId', selectedCategory._id);
      payload.append('file', file);
      payload.append('formData', JSON.stringify(formData));
      payload.append('submitImmediately', submitImmediately ? 'true' : 'false');

      if ((user?.role === 'admin' || user?.role === 'superadmin') && selectedUserId) {
        payload.append('userId', selectedUserId);
      }

      const res = await documentsAPI.uploadDocument(payload);

      setSuccessMsg(
        submitImmediately
          ? 'Document submitted for approval successfully!'
          : 'Document saved as draft successfully!'
      );

      setTimeout(() => {
        const basePath = user?.role === 'superadmin' ? '/superadmin' : user?.role === 'admin' ? '/admin' : '/user';
        navigate(`${basePath}/documents`);
      }, 1200);
    } catch (err) {
      const resData = err.response?.data;
      setPageError(resData?.message || 'Failed to upload document.');
      if (resData?.errors) {
        setFormErrors(resData.errors);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Upload New Document</h1>
          <p className="text-slate-500 text-sm mt-0.5">
            Select a document category, fill required metadata, and upload your file.
          </p>
        </div>
      </div>

      {pageError && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm flex items-center gap-2">
          <AlertCircle className="w-5 h-5 flex-shrink-0" />
          <span>{pageError}</span>
        </div>
      )}

      {successMsg && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-sm flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 md:p-8 space-y-6">
        {/* Step 1: Category Selection */}
        <div>
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-2">
            Document Category <span className="text-red-500">*</span>
          </label>
          {loadingCategories ? (
            <div className="h-10 bg-slate-100 rounded-xl animate-pulse" />
          ) : (
            <select
              value={selectedCategory?._id || ''}
              onChange={handleCategoryChange}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 cursor-pointer"
            >
              <option value="">-- Choose Category --</option>
              {categories.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name} {c.description ? `(${c.description})` : ''}
                </option>
              ))}
            </select>
          )}

          {selectedCategory && (
            <div className="mt-3 p-3 bg-blue-50/60 rounded-xl border border-blue-100 text-xs text-blue-900 flex flex-wrap items-center gap-3">
              <span className="font-semibold">Category Rules:</span>
              <span className="bg-blue-100/70 px-2 py-0.5 rounded-md font-mono text-blue-800">
                Types: {selectedCategory.allowedFileTypes?.join(', ').toUpperCase() || 'ANY'}
              </span>
              <span className="bg-blue-100/70 px-2 py-0.5 rounded-md text-blue-800">
                Max Size: {selectedCategory.maxFileSizeMB || 10} MB
              </span>
              <span className="text-slate-500">
                Schema Version: v{selectedCategory.schemaVersion || 1}
              </span>
            </div>
          )}
        </div>

        {/* Step 2 (Optional for Admin / Super Admin): User Delegation */}
        {(user?.role === 'admin' || user?.role === 'superadmin') && (
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-2">
              Upload on Behalf of User <span className="text-red-500">*</span>
            </label>
            <select
              value={selectedUserId}
              onChange={(e) => setSelectedUserId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 cursor-pointer"
            >
              <option value="">-- Select Target User --</option>
              {targetUsers.map((u) => (
                <option key={u._id} value={u._id}>
                  {u.fullName} ({u.email})
                </option>
              ))}
            </select>
            <p className="text-xs text-slate-400 mt-1">
              {user.role === 'admin'
                ? 'Note: Documents uploaded by Admin on behalf of users will require Super Admin approval.'
                : 'As Super Admin, you can upload documents directly to any user account.'}
            </p>
          </div>
        )}

        {/* Step 3: Document Title & Description */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2">
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-2">
              Document Title <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Annual Financial Audit Report 2026"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-2">
              Description <span className="text-slate-400 font-normal">(Optional)</span>
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Provide context or summary about this document..."
              rows={2}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
            />
          </div>
        </div>

        {/* Step 4: Category Custom Dynamic Fields */}
        {selectedCategory && (
          <div className="border-t border-slate-100 pt-5 space-y-3">
            <div>
              <h2 className="text-sm font-bold text-slate-800">
                {selectedCategory.name} Custom Form Fields
              </h2>
              <p className="text-xs text-slate-500">
                Required for submission. Can be left partially filled if saving as draft.
              </p>
            </div>
            <div className="p-5 bg-slate-50/70 rounded-xl border border-slate-200">
              <DynamicFormRenderer
                fields={selectedCategory.fields || []}
                formData={formData}
                onChange={handleFieldChange}
                errors={formErrors}
              />
            </div>
          </div>
        )}

        {/* Step 5: File Upload Dropzone */}
        <div className="border-t border-slate-100 pt-5">
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-2">
            Document File <span className="text-red-500">*</span>
          </label>
          <div
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={onDrop}
            className={`border-2 border-dashed rounded-2xl p-8 text-center transition ${
              dragOver
                ? 'border-blue-500 bg-blue-50/50'
                : file
                ? 'border-emerald-400 bg-emerald-50/20'
                : 'border-slate-300 bg-slate-50 hover:bg-slate-100/60'
            }`}
          >
            {file ? (
              <div className="flex items-center justify-between p-4 bg-white border border-emerald-200 rounded-xl shadow-xs max-w-lg mx-auto">
                <div className="flex items-center gap-3 truncate text-left">
                  <div className="w-10 h-10 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center flex-shrink-0">
                    <CheckCircle2 className="w-5 h-5" />
                  </div>
                  <div className="truncate">
                    <p className="text-sm font-semibold text-slate-800 truncate">{file.name}</p>
                    <p className="text-xs text-slate-400">
                      {(file.size / 1024 / 1024).toFixed(2)} MB • Ready for upload
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setFile(null)}
                  className="text-xs text-red-600 hover:text-red-800 font-semibold px-2.5 py-1.5 rounded-lg hover:bg-red-50 transition"
                >
                  Remove
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto">
                  <UploadCloud className="w-6 h-6" />
                </div>
                <div className="text-sm text-slate-600">
                  <label className="text-blue-600 font-semibold cursor-pointer hover:underline">
                    Browse files
                    <input
                      type="file"
                      className="hidden"
                      onChange={onFileInputChange}
                      accept={
                        selectedCategory?.allowedFileTypes?.length > 0
                          ? selectedCategory.allowedFileTypes.map((t) => `.${t}`).join(',')
                          : undefined
                      }
                    />
                  </label>{' '}
                  or drag and drop your file here
                </div>
                <p className="text-xs text-slate-400">
                  {selectedCategory
                    ? `Supported: ${selectedCategory.allowedFileTypes?.join(', ').toUpperCase()} (Up to ${selectedCategory.maxFileSizeMB || 10} MB)`
                    : 'Select a category first to verify accepted formats and file size limits.'}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="border-t border-slate-100 pt-6 flex flex-col sm:flex-row items-center justify-end gap-3">
          <button
            type="button"
            onClick={() => handleSubmit(false)}
            disabled={loading}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 bg-white hover:bg-slate-50 transition shadow-2xs disabled:opacity-50"
          >
            <Save className="w-4 h-4 text-slate-500" />
            Save as Draft
          </button>

          <button
            type="button"
            onClick={() => handleSubmit(true)}
            disabled={loading}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-sm font-semibold text-white shadow-sm transition disabled:opacity-50"
          >
            {loading ? (
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
            {loading ? 'Processing...' : 'Submit for Approval'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default UploadDocument;

