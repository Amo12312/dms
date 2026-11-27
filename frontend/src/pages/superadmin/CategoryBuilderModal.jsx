import { useState, useEffect } from 'react';
import {
  Plus, Trash2, ArrowUp, ArrowDown, Settings2, FileText,
  Eye, Check, AlertCircle, HelpCircle, Layers
} from 'lucide-react';
import Modal from '../../components/common/Modal';
import FormInput from '../../components/common/FormInput';
import Alert from '../../components/common/Alert';
import Spinner from '../../components/common/Spinner';
import DynamicFormRenderer from '../../components/common/DynamicFormRenderer';

const FIELD_TYPES = [
  { value: 'text',     label: 'Text (Single Line)' },
  { value: 'number',   label: 'Number (Numeric)' },
  { value: 'email',    label: 'Email Address' },
  { value: 'phone',    label: 'Phone Number' },
  { value: 'date',     label: 'Date' },
  { value: 'dropdown', label: 'Dropdown (Select)' },
  { value: 'textarea', label: 'Textarea (Multi-line)' },
  { value: 'checkbox', label: 'Checkbox (Toggle)' },
];

const AVAILABLE_EXTENSIONS = ['pdf', 'jpg', 'jpeg', 'png', 'doc', 'docx', 'xls', 'xlsx'];

/**
 * CategoryBuilderModal
 * Modal allowing Super Admin to configure category metadata, file rules, and dynamic fields.
 */
const CategoryBuilderModal = ({
  isOpen,
  onClose,
  onSave,
  category = null, // null for create, object for edit
  loading = false,
}) => {
  const [activeTab, setActiveTab] = useState('fields'); // 'fields' | 'preview'
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [allowedFileTypes, setAllowedFileTypes] = useState(['pdf', 'jpg', 'jpeg', 'png']);
  const [maxFileSizeMB, setMaxFileSizeMB] = useState(10);
  const [isActive, setIsActive] = useState(true);
  const [fields, setFields] = useState([]);
  const [error, setError] = useState('');

  // Live preview test state
  const [previewFormData, setPreviewFormData] = useState({});
  const [previewErrors, setPreviewErrors] = useState({});

  useEffect(() => {
    if (category) {
      setName(category.name || '');
      setDescription(category.description || '');
      setAllowedFileTypes(category.allowedFileTypes || ['pdf', 'jpg', 'jpeg', 'png']);
      setMaxFileSizeMB(category.maxFileSizeMB || 10);
      setIsActive(category.isActive !== undefined ? category.isActive : true);
      setFields(
        Array.isArray(category.fields)
          ? category.fields.map((f, i) => ({
              ...f,
              id: f._id || String(Date.now() + i),
              options: f.options || [],
            }))
          : []
      );
    } else {
      // Default initial state for new category
      setName('');
      setDescription('');
      setAllowedFileTypes(['pdf', 'jpg', 'jpeg', 'png']);
      setMaxFileSizeMB(10);
      setIsActive(true);
      setFields([
        {
          id: String(Date.now()),
          label: 'Document Identifier / Number',
          fieldKey: 'document_number',
          fieldType: 'text',
          isRequired: true,
          placeholder: 'e.g. DOC-12345',
          options: [],
          order: 1,
        },
      ]);
    }
    setError('');
    setActiveTab('fields');
    setPreviewFormData({});
    setPreviewErrors({});
  }, [category, isOpen]);

  // Toggle file extension
  const handleToggleExtension = (ext) => {
    setAllowedFileTypes((prev) =>
      prev.includes(ext) ? prev.filter((e) => e !== ext) : [...prev, ext]
    );
  };

  // Add field
  const handleAddField = () => {
    const newField = {
      id: String(Date.now() + Math.random()),
      label: `Field ${fields.length + 1}`,
      fieldKey: `field_${fields.length + 1}`,
      fieldType: 'text',
      isRequired: false,
      placeholder: '',
      options: ['Option 1', 'Option 2'],
      order: fields.length + 1,
    };
    setFields((prev) => [...prev, newField]);
  };

  // Remove field
  const handleRemoveField = (index) => {
    setFields((prev) => prev.filter((_, i) => i !== index));
  };

  // Update field property
  const handleFieldChange = (index, key, val) => {
    setFields((prev) => {
      const copy = [...prev];
      copy[index] = { ...copy[index], [key]: val };
      return copy;
    });
  };

  // Move field order
  const handleMoveField = (index, direction) => {
    const target = direction === 'up' ? index - 1 : index + 1;
    if (target < 0 || target >= fields.length) return;
    setFields((prev) => {
      const copy = [...prev];
      const temp = copy[index];
      copy[index] = copy[target];
      copy[target] = temp;
      return copy.map((f, i) => ({ ...f, order: i + 1 }));
    });
  };

  // Handle options string change for dropdowns (comma-separated)
  const handleDropdownOptionsChange = (index, str) => {
    const opts = str.split(',').map((s) => s.trim()).filter(Boolean);
    handleFieldChange(index, 'options', opts);
  };

  // Save validation
  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Category name is required.');
      return;
    }

    if (allowedFileTypes.length === 0) {
      setError('Please select at least one allowed file type.');
      return;
    }

    // Validate fields
    for (let i = 0; i < fields.length; i++) {
      const f = fields[i];
      if (!f.label.trim()) {
        setError(`Field #${i + 1} is missing a label.`);
        return;
      }
      if (f.fieldType === 'dropdown' && (!f.options || f.options.length === 0)) {
        setError(`Dropdown field "${f.label}" must have at least one option.`);
        return;
      }
    }

    setError('');
    onSave({
      name: name.trim(),
      description: description.trim(),
      allowedFileTypes,
      maxFileSizeMB: Number(maxFileSizeMB),
      isActive,
      fields: fields.map((f, i) => ({
        label: f.label.trim(),
        fieldKey: f.fieldKey || undefined,
        fieldType: f.fieldType,
        isRequired: Boolean(f.isRequired),
        placeholder: f.placeholder ? f.placeholder.trim() : '',
        options: f.fieldType === 'dropdown' ? f.options : [],
        order: i + 1,
      })),
    });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={category ? `Edit Category: ${category.name}` : 'Create Document Category & Form'}
      maxWidth="max-w-3xl"
    >
      <div className="space-y-5">
        {/* Navigation Tabs */}
        <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
          <button
            type="button"
            onClick={() => setActiveTab('fields')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${
              activeTab === 'fields'
                ? 'bg-blue-50 text-blue-700'
                : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
            }`}
          >
            <Settings2 className="w-4 h-4" /> Form Configuration
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('preview')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${
              activeTab === 'preview'
                ? 'bg-purple-50 text-purple-700'
                : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
            }`}
          >
            <Eye className="w-4 h-4" /> Live Form Preview ({fields.length} fields)
          </button>
        </div>

        {error && <Alert type="error" message={error} />}

        {activeTab === 'fields' ? (
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Category Meta */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormInput
                id="catName"
                label="Category Name"
                placeholder="e.g. GST Documents"
                value={name}
                onChange={(e) => setName(e.target.value)}
                disabled={loading}
                required
              />

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Max File Upload Size
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min="1"
                    max="100"
                    value={maxFileSizeMB}
                    onChange={(e) => setMaxFileSizeMB(e.target.value)}
                    disabled={loading}
                    className="w-full px-4 py-2.5 border border-slate-300 rounded-lg text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <span className="text-xs font-semibold text-slate-500 flex-shrink-0">MB</span>
                </div>
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Description (Optional)
                </label>
                <input
                  type="text"
                  placeholder="Short description explaining what documents belong here..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  disabled={loading}
                  className="w-full px-4 py-2.5 border border-slate-300 rounded-lg text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Allowed File Types */}
              <div className="md:col-span-2 space-y-2">
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider">
                  Allowed File Extensions
                </label>
                <div className="flex flex-wrap gap-2">
                  {AVAILABLE_EXTENSIONS.map((ext) => {
                    const isAllowed = allowedFileTypes.includes(ext);
                    return (
                      <button
                        type="button"
                        key={ext}
                        onClick={() => handleToggleExtension(ext)}
                        className={`px-3 py-1 rounded-lg text-xs font-semibold border transition uppercase ${
                          isAllowed
                            ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                            : 'bg-slate-50 text-slate-500 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {ext}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Status Toggle */}
              <div className="flex items-center gap-3 pt-2">
                <input
                  id="catActive"
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="w-4 h-4 rounded-sm border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                />
                <label htmlFor="catActive" className="text-sm font-medium text-slate-700 cursor-pointer">
                  Category is Active (Visible to users)
                </label>
              </div>
            </div>

            {/* ─── DYNAMIC FIELDS BUILDER ─── */}
            <div className="pt-4 border-t border-slate-100 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                    <Layers className="w-4 h-4 text-purple-600" />
                    Dynamic Form Fields
                  </h4>
                  <p className="text-xs text-slate-500">
                    Fields that users must fill out when uploading this document.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleAddField}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-purple-50 text-purple-700 hover:bg-purple-100 border border-purple-200 rounded-lg text-xs font-semibold transition"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Field
                </button>
              </div>

              {fields.length === 0 ? (
                <div className="p-8 text-center bg-slate-50 rounded-xl border border-dashed border-slate-200">
                  <p className="text-xs text-slate-500">No fields added yet.</p>
                  <button
                    type="button"
                    onClick={handleAddField}
                    className="mt-2 text-xs font-semibold text-purple-600 hover:underline"
                  >
                    + Add your first field
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {fields.map((field, idx) => (
                    <div
                      key={field.id || idx}
                      className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-xs font-bold text-slate-400">#{idx + 1}</span>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleMoveField(idx, 'up')}
                            disabled={idx === 0}
                            title="Move Up"
                            className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleMoveField(idx, 'down')}
                            disabled={idx === fields.length - 1}
                            title="Move Down"
                            className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveField(idx)}
                            title="Delete Field"
                            className="p-1 text-slate-400 hover:text-red-600 transition ml-1"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                            Field Label *
                          </label>
                          <input
                            type="text"
                            value={field.label}
                            onChange={(e) => handleFieldChange(idx, 'label', e.target.value)}
                            placeholder="e.g. GST Number"
                            className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-xs bg-white focus:outline-none focus:ring-1 focus:ring-purple-500"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                            Field Type
                          </label>
                          <select
                            value={field.fieldType}
                            onChange={(e) => handleFieldChange(idx, 'fieldType', e.target.value)}
                            className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-xs bg-white focus:outline-none focus:ring-1 focus:ring-purple-500 cursor-pointer"
                          >
                            {FIELD_TYPES.map((t) => (
                              <option key={t.value} value={t.value}>
                                {t.label}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                            Placeholder / Hint
                          </label>
                          <input
                            type="text"
                            value={field.placeholder || ''}
                            onChange={(e) => handleFieldChange(idx, 'placeholder', e.target.value)}
                            placeholder="Hint text..."
                            className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-xs bg-white focus:outline-none focus:ring-1 focus:ring-purple-500"
                          />
                        </div>
                      </div>

                      {/* Dropdown Options manager if type is dropdown */}
                      {field.fieldType === 'dropdown' && (
                        <div className="pt-2 border-t border-slate-200/60">
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                            Dropdown Options (Comma-separated)
                          </label>
                          <input
                            type="text"
                            value={(field.options || []).join(', ')}
                            onChange={(e) => handleDropdownOptionsChange(idx, e.target.value)}
                            placeholder="Option 1, Option 2, Option 3..."
                            className="w-full px-3 py-1.5 border border-purple-200 rounded-lg text-xs bg-white focus:outline-none focus:ring-1 focus:ring-purple-500"
                          />
                          <p className="text-[10px] text-slate-400 mt-0.5">
                            Separate multiple options with commas (e.g. Active, Pending, Resolved)
                          </p>
                        </div>
                      )}

                      {/* Mandatory Checkbox */}
                      <div className="flex items-center gap-2 pt-1">
                        <input
                          id={`req_${idx}`}
                          type="checkbox"
                          checked={field.isRequired}
                          onChange={(e) => handleFieldChange(idx, 'isRequired', e.target.checked)}
                          className="w-3.5 h-3.5 rounded-sm border-slate-300 text-purple-600 focus:ring-purple-500 cursor-pointer"
                        />
                        <label
                          htmlFor={`req_${idx}`}
                          className="text-xs font-medium text-slate-700 cursor-pointer"
                        >
                          Mandatory field (Required to submit)
                        </label>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Modal Actions */}
            <div className="flex gap-3 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={onClose}
                disabled={loading}
                className="flex-1 px-4 py-2.5 border border-slate-200 text-slate-600 rounded-xl text-sm font-medium hover:bg-slate-50 transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="flex-1 flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-semibold py-2.5 shadow-sm transition disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <Spinner size="sm" color="white" /> Saving...
                  </>
                ) : (
                  'Save Category & Schema'
                )}
              </button>
            </div>
          </form>
        ) : (
          /* ─── LIVE PREVIEW TAB ─── */
          <div className="space-y-6">
            <div className="bg-purple-50 border border-purple-200 rounded-xl p-4">
              <p className="text-xs font-semibold text-purple-900">
                Interactive Form Preview:
              </p>
              <p className="text-xs text-purple-700 mt-0.5">
                This is exactly how users will see and interact with this form when uploading documents under this category.
              </p>
            </div>

            <div className="p-6 rounded-2xl border border-slate-200 bg-white shadow-xs space-y-4">
              <div className="border-b border-slate-100 pb-3">
                <h3 className="text-base font-bold text-slate-800">{name || 'Category Name'}</h3>
                {description && <p className="text-xs text-slate-500 mt-0.5">{description}</p>}
                <div className="flex gap-2 mt-2">
                  <span className="text-[11px] font-medium text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">
                    Max size: {maxFileSizeMB} MB
                  </span>
                  <span className="text-[11px] font-medium text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md uppercase">
                    Files: {allowedFileTypes.join(', ')}
                  </span>
                </div>
              </div>

              <DynamicFormRenderer
                fields={fields}
                formData={previewFormData}
                onChange={(key, val) => setPreviewFormData((p) => ({ ...p, [key]: val }))}
                errors={previewErrors}
              />
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setActiveTab('fields')}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg transition"
              >
                ← Back to Editing Fields
              </button>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
};

export default CategoryBuilderModal;

