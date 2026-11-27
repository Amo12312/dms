import { AlertCircle, Calendar, Hash, Mail, Phone, Type, ChevronDown } from 'lucide-react';

/**
 * DynamicFormRenderer
 *
 * Renders dynamic form fields based on a DocumentCategory's configured schema.
 * Supports 8 field types:
 * - text
 * - number
 * - email
 * - phone
 * - date
 * - dropdown
 * - textarea
 * - checkbox
 *
 * Props:
 *  - fields: Array of field configurations from DocumentCategory
 *  - formData: Object containing current field values keyed by fieldKey
 *  - onChange: (fieldKey, value) => void
 *  - errors: Object containing error messages keyed by fieldKey
 *  - disabled: Boolean
 */
const DynamicFormRenderer = ({
  fields = [],
  formData = {},
  onChange = () => {},
  errors = {},
  disabled = false,
}) => {
  if (!fields || fields.length === 0) {
    return (
      <div className="p-6 text-center text-slate-400 bg-slate-50 rounded-xl border border-dashed border-slate-200">
        <p className="text-sm">This category does not have any custom fields configured.</p>
      </div>
    );
  }

  // Sort by order
  const sortedFields = [...fields].sort((a, b) => (a.order || 0) - (b.order || 0));

  const renderField = (field) => {
    const { fieldKey, label, fieldType, isRequired, placeholder, options } = field;
    const value = formData[fieldKey] !== undefined ? formData[fieldKey] : '';
    const error = errors[fieldKey];

    const baseInputStyles = `w-full px-3.5 py-2.5 rounded-xl border text-sm text-slate-800 transition focus:outline-none focus:ring-2 disabled:bg-slate-50 disabled:text-slate-400 ${
      error
        ? 'border-red-300 bg-red-50/40 focus:ring-red-400'
        : 'border-slate-200 bg-white focus:border-blue-500 focus:ring-blue-500/20'
    }`;

    switch (fieldType) {
      case 'textarea':
        return (
          <textarea
            id={fieldKey}
            value={value}
            onChange={(e) => onChange(fieldKey, e.target.value)}
            placeholder={placeholder || `Enter ${label.toLowerCase()}...`}
            rows={3}
            disabled={disabled}
            className={baseInputStyles}
          />
        );

      case 'dropdown':
        return (
          <div className="relative">
            <select
              id={fieldKey}
              value={value}
              onChange={(e) => onChange(fieldKey, e.target.value)}
              disabled={disabled}
              className={`${baseInputStyles} appearance-none pr-10 cursor-pointer`}
            >
              <option value="">{placeholder || `-- Select ${label} --`}</option>
              {(options || []).map((opt, i) => (
                <option key={i} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
            <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
        );

      case 'checkbox':
        return (
          <div className="flex items-center gap-3 pt-1">
            <input
              id={fieldKey}
              type="checkbox"
              checked={Boolean(value)}
              onChange={(e) => onChange(fieldKey, e.target.checked)}
              disabled={disabled}
              className="w-4 h-4 rounded-sm border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer disabled:opacity-50"
            />
            <label htmlFor={fieldKey} className="text-sm font-medium text-slate-700 cursor-pointer">
              {label}
              {isRequired && <span className="text-red-500 ml-1">*</span>}
            </label>
          </div>
        );

      case 'number':
        return (
          <div className="relative">
            <input
              id={fieldKey}
              type="number"
              step="any"
              value={value}
              onChange={(e) => onChange(fieldKey, e.target.value)}
              placeholder={placeholder || '0.00'}
              disabled={disabled}
              className={`${baseInputStyles} pl-9`}
            />
            <Hash className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
        );

      case 'date':
        return (
          <div className="relative">
            <input
              id={fieldKey}
              type="date"
              value={value}
              onChange={(e) => onChange(fieldKey, e.target.value)}
              disabled={disabled}
              className={`${baseInputStyles} pl-9`}
            />
            <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
        );

      case 'email':
        return (
          <div className="relative">
            <input
              id={fieldKey}
              type="email"
              value={value}
              onChange={(e) => onChange(fieldKey, e.target.value)}
              placeholder={placeholder || 'name@example.com'}
              disabled={disabled}
              className={`${baseInputStyles} pl-9`}
            />
            <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
        );

      case 'phone':
        return (
          <div className="relative">
            <input
              id={fieldKey}
              type="tel"
              value={value}
              onChange={(e) => onChange(fieldKey, e.target.value)}
              placeholder={placeholder || '+91 98765 43210'}
              disabled={disabled}
              className={`${baseInputStyles} pl-9`}
            />
            <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
        );

      case 'text':
      default:
        return (
          <div className="relative">
            <input
              id={fieldKey}
              type="text"
              value={value}
              onChange={(e) => onChange(fieldKey, e.target.value)}
              placeholder={placeholder || `Enter ${label.toLowerCase()}...`}
              disabled={disabled}
              className={baseInputStyles}
            />
          </div>
        );
    }
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {sortedFields.map((field) => {
        const isFullWidth = field.fieldType === 'textarea' || field.fieldType === 'checkbox';

        return (
          <div
            key={field.fieldKey || field._id}
            className={`space-y-1.5 ${isFullWidth ? 'md:col-span-2' : ''}`}
          >
            {field.fieldType !== 'checkbox' && (
              <label
                htmlFor={field.fieldKey}
                className="block text-xs font-semibold text-slate-700 tracking-wide"
              >
                {field.label}
                {field.isRequired && <span className="text-red-500 ml-1 font-bold">*</span>}
              </label>
            )}

            {renderField(field)}

            {errors[field.fieldKey] && (
              <p className="text-xs text-red-600 flex items-center gap-1 mt-1">
                <AlertCircle className="w-3 h-3 flex-shrink-0" />
                {errors[field.fieldKey]}
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
};

export default DynamicFormRenderer;

