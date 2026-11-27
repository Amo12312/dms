import { useState, useEffect, useCallback } from 'react';
import {
  FolderOpen, Plus, Search, RefreshCw, Trash2, Edit3,
  Eye, FileText, CheckCircle, AlertCircle, Sparkles, Layers,
  Check, X
} from 'lucide-react';
import { categoriesAPI } from '../../api';
import { StatusBadge } from '../../components/common/Badge';
import Pagination from '../../components/common/Pagination';
import Modal from '../../components/common/Modal';
import Alert from '../../components/common/Alert';
import Spinner from '../../components/common/Spinner';
import CategoryBuilderModal from './CategoryBuilderModal';
import DynamicFormRenderer from '../../components/common/DynamicFormRenderer';

const CategoryManagement = () => {
  const [categories, setCategories] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [notification, setNotification] = useState({ type: '', message: '' });

  // Modal states
  const [builderModalOpen, setBuilderModalOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState(null); // null for create, object for edit
  const [builderLoading, setBuilderLoading] = useState(false);

  // Preview modal states
  const [previewModalOpen, setPreviewModalOpen] = useState(false);
  const [previewCategory, setPreviewCategory] = useState(null);
  const [previewFormData, setPreviewFormData] = useState({});

  // Delete modal states
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [categoryToDelete, setCategoryToDelete] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  // Seed loading
  const [seedLoading, setSeedLoading] = useState(false);

  // Fetch categories
  const fetchCategories = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await categoriesAPI.getCategories({
        search: search.trim() || undefined,
        isActive: statusFilter !== '' ? statusFilter : undefined,
        page,
        limit: 10,
      });
      setCategories(data.categories || []);
      setPagination(data.pagination);
    } catch (err) {
      setNotification({
        type: 'error',
        message: err.response?.data?.message || 'Failed to fetch categories.',
      });
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, page]);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  // Open Create
  const handleOpenCreate = () => {
    setSelectedCategory(null);
    setBuilderModalOpen(true);
  };

  // Open Edit
  const handleOpenEdit = (cat) => {
    setSelectedCategory(cat);
    setBuilderModalOpen(true);
  };

  // Save (Create or Update)
  const handleSaveCategory = async (payload) => {
    setBuilderLoading(true);
    try {
      if (selectedCategory) {
        // Update
        await categoriesAPI.updateCategory(selectedCategory._id, payload);
        setNotification({ type: 'success', message: 'Category and form schema updated.' });
      } else {
        // Create
        await categoriesAPI.createCategory(payload);
        setNotification({ type: 'success', message: 'New document category created successfully.' });
      }
      setBuilderModalOpen(false);
      fetchCategories();
    } catch (err) {
      setNotification({
        type: 'error',
        message: err.response?.data?.message || 'Failed to save category.',
      });
    } finally {
      setBuilderLoading(false);
    }
  };

  // Toggle Active Status
  const handleToggleStatus = async (cat, newActiveState) => {
    try {
      await categoriesAPI.toggleCategoryStatus(cat._id, newActiveState);
      setNotification({
        type: 'success',
        message: `Category "${cat.name}" is now ${newActiveState ? 'Active' : 'Inactive'}.`,
      });
      fetchCategories();
    } catch (err) {
      setNotification({
        type: 'error',
        message: err.response?.data?.message || 'Failed to change category status.',
      });
    }
  };

  // Open Preview Modal
  const handleOpenPreview = (cat) => {
    setPreviewCategory(cat);
    setPreviewFormData({});
    setPreviewModalOpen(true);
  };

  // Open Delete
  const handleOpenDelete = (cat) => {
    setCategoryToDelete(cat);
    setDeleteModalOpen(true);
  };

  // Confirm Delete
  const handleConfirmDelete = async () => {
    if (!categoryToDelete) return;
    setDeleteLoading(true);
    try {
      await categoriesAPI.deleteCategory(categoryToDelete._id);
      setDeleteModalOpen(false);
      setNotification({ type: 'success', message: 'Category deleted successfully.' });
      fetchCategories();
    } catch (err) {
      setNotification({
        type: 'error',
        message: err.response?.data?.message || 'Failed to delete category.',
      });
    } finally {
      setDeleteLoading(false);
    }
  };

  // Quick Seed Defaults
  const handleSeedDefaults = async () => {
    setSeedLoading(true);
    try {
      const { data } = await categoriesAPI.seedCategories();
      setNotification({
        type: 'success',
        message: data.message || 'Standard business document categories seeded successfully!',
      });
      fetchCategories();
    } catch (err) {
      setNotification({
        type: 'error',
        message: err.response?.data?.message || 'Failed to seed categories.',
      });
    } finally {
      setSeedLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2.5">
            <FolderOpen className="w-6 h-6 text-blue-600" />
            Document Category & Form Builder
          </h1>
          <p className="text-slate-500 text-sm mt-0.5">
            Design dynamic category fields, file extension restrictions, and schema versions.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={handleSeedDefaults}
            disabled={seedLoading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 bg-purple-50 text-purple-700 hover:bg-purple-100 border border-purple-200 text-xs font-semibold rounded-xl shadow-xs transition disabled:opacity-50"
            title="Pre-populate GST, PAN, Aadhaar, Business Registration, and Invoice categories"
          >
            {seedLoading ? (
              <Spinner size="sm" color="blue" />
            ) : (
              <Sparkles className="w-4 h-4 text-purple-600" />
            )}
            Seed Standard Categories
          </button>

          <button
            onClick={handleOpenCreate}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-xl shadow-xs transition"
          >
            <Plus className="w-4 h-4" />
            Create Category
          </button>
        </div>
      </div>

      {notification.message && (
        <Alert
          type={notification.type}
          message={notification.message}
          onClick={() => setNotification({ type: '', message: '' })}
        />
      )}

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search categories..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-xl text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
          />
        </div>

        <div className="flex items-center gap-2.5 w-full sm:w-auto">
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 border border-slate-200 rounded-xl text-sm text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
          >
            <option value="">All Statuses</option>
            <option value="true">Active Only</option>
            <option value="false">Inactive Only</option>
          </select>

          <button
            onClick={fetchCategories}
            title="Refresh"
            className="p-2 border border-slate-200 rounded-xl text-slate-600 hover:bg-slate-50 transition"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-blue-600' : ''}`} />
          </button>
        </div>
      </div>

      {/* Categories Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-600">
            <thead className="bg-slate-50/80 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase tracking-wider">
              <tr>
                <th className="px-6 py-3.5">Category Name</th>
                <th className="px-6 py-3.5">Dynamic Fields</th>
                <th className="px-6 py-3.5">Allowed Files</th>
                <th className="px-6 py-3.5">Max Size</th>
                <th className="px-6 py-3.5">Status</th>
                <th className="px-6 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading && categories.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-6 py-12 text-center text-slate-400">
                    <Spinner size="md" color="blue" />
                    <p className="mt-2 text-sm">Loading categories...</p>
                  </td>
                </tr>
              ) : categories.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-6 py-16 text-center text-slate-400">
                    <FolderOpen className="w-12 h-12 mx-auto text-slate-300 mb-2 opacity-50" />
                    <p className="font-semibold text-slate-700">No categories found</p>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Click "Seed Standard Categories" to generate standard business categories in 1 click!
                    </p>
                  </td>
                </tr>
              ) : (
                categories.map((cat) => (
                  <tr key={cat._id} className="hover:bg-slate-50/60 transition">
                    <td className="px-6 py-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="font-bold text-slate-800 text-sm">{cat.name}</p>
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-600 border border-slate-200">
                            v{cat.schemaVersion}
                          </span>
                        </div>
                        {cat.description && (
                          <p className="text-xs text-slate-400 mt-0.5 line-clamp-1">
                            {cat.description}
                          </p>
                        )}
                      </div>
                    </td>

                    <td className="px-6 py-4">
                      <div className="flex items-center gap-1.5">
                        <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-purple-50 text-purple-700 border border-purple-200">
                          {cat.fields?.length || 0} field{cat.fields?.length > 1 ? 's' : ''}
                        </span>
                        <div className="hidden lg:flex items-center gap-1 text-[11px] text-slate-400">
                          ({cat.fields?.map((f) => f.fieldType).slice(0, 3).join(', ')}
                          {cat.fields?.length > 3 ? '...' : ''})
                        </div>
                      </div>
                    </td>

                    <td className="px-6 py-4">
                      <div className="flex flex-wrap gap-1 max-w-xs">
                        {(cat.allowedFileTypes || []).map((ext) => (
                          <span
                            key={ext}
                            className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-600 uppercase border border-slate-200"
                          >
                            {ext}
                          </span>
                        ))}
                      </div>
                    </td>

                    <td className="px-6 py-4 text-xs font-semibold text-slate-700">
                      {cat.maxFileSizeMB} MB
                    </td>

                    <td className="px-6 py-4">
                      <button
                        type="button"
                        onClick={() => handleToggleStatus(cat, !cat.isActive)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border transition cursor-pointer ${
                          cat.isActive
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                            : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200'
                        }`}
                        title="Click to toggle status"
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${cat.isActive ? 'bg-emerald-500' : 'bg-slate-400'}`}
                        />
                        {cat.isActive ? 'Active' : 'Inactive'}
                      </button>
                    </td>

                    <td className="px-6 py-4 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          onClick={() => handleOpenPreview(cat)}
                          title="Preview Form"
                          className="p-1.5 text-slate-500 hover:text-purple-600 hover:bg-purple-50 rounded-lg transition"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleOpenEdit(cat)}
                          title="Edit Category & Fields"
                          className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleOpenDelete(cat)}
                          title="Delete Category"
                          className="p-1.5 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <Pagination pagination={pagination} onPageChange={(p) => setPage(p)} />
      </div>

      {/* ─── CATEGORY BUILDER MODAL (Create & Edit) ─── */}
      <CategoryBuilderModal
        isOpen={builderModalOpen}
        onClose={() => setBuilderModalOpen(false)}
        onSave={handleSaveCategory}
        category={selectedCategory}
        loading={builderLoading}
      />

      {/* ─── LIVE FORM PREVIEW MODAL ─── */}
      <Modal
        isOpen={previewModalOpen}
        onClose={() => setPreviewModalOpen(false)}
        title={previewCategory ? `Form Preview: ${previewCategory.name} (v${previewCategory.schemaVersion})` : 'Form Preview'}
        maxWidth="max-w-2xl"
      >
        {previewCategory && (
          <div className="space-y-4">
            <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs text-slate-600 flex items-center justify-between">
              <span>
                Allowed Files: <strong className="uppercase">{previewCategory.allowedFileTypes?.join(', ')}</strong>
              </span>
              <span>
                Max File Size: <strong>{previewCategory.maxFileSizeMB} MB</strong>
              </span>
            </div>

            <DynamicFormRenderer
              fields={previewCategory.fields}
              formData={previewFormData}
              onChange={(key, val) => setPreviewFormData((p) => ({ ...p, [key]: val }))}
            />

            <div className="pt-4 border-t border-slate-100 flex justify-end">
              <button
                type="button"
                onClick={() => setPreviewModalOpen(false)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg transition"
              >
                Close Preview
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* ─── DELETE CONFIRM MODAL ─── */}
      <Modal
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        title="Confirm Category Deletion"
      >
        <div className="text-center py-2 space-y-3">
          <div className="w-12 h-12 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto">
            <Trash2 className="w-6 h-6" />
          </div>
          <p className="text-slate-700 font-semibold text-sm">
            Are you sure you want to delete category{' '}
            <span className="font-bold text-slate-900">"{categoryToDelete?.name}"</span>?
          </p>
          <p className="text-slate-400 text-xs leading-relaxed">
            Existing document submissions will preserve their historical schema version snapshot.
            This category will no longer be available for future uploads.
          </p>
          <div className="flex gap-3 pt-3">
            <button
              onClick={() => setDeleteModalOpen(false)}
              className="flex-1 px-4 py-2 border border-slate-200 text-slate-600 rounded-lg text-xs font-medium hover:bg-slate-50 transition"
            >
              Cancel
            </button>
            <button
              onClick={handleConfirmDelete}
              disabled={deleteLoading}
              className="flex-1 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-semibold shadow-xs transition"
            >
              {deleteLoading ? 'Deleting...' : 'Confirm Delete'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default CategoryManagement;

