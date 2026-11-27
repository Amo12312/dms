/**
 * Reusable form input with label, error, and optional right element.
 */
const FormInput = ({
  id,
  label,
  error,
  rightElement,
  className = '',
  ...inputProps
}) => (
  <div className={className}>
    {label && (
      <label htmlFor={id} className="block text-sm font-medium text-slate-700 mb-1.5">
        {label}
        {inputProps.required && <span className="text-red-500 ml-1">*</span>}
      </label>
    )}
    <div className="relative">
      <input
        id={id}
        className={`w-full px-4 py-2.5 border rounded-lg text-sm text-slate-800 placeholder-slate-400
          focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition
          disabled:bg-slate-50 disabled:text-slate-500
          ${rightElement ? 'pr-11' : ''}
          ${error ? 'border-red-400 bg-red-50 focus:ring-red-400' : 'border-slate-300'}`}
        {...inputProps}
      />
      {rightElement && (
        <div className="absolute right-3 top-1/2 -translate-y-1/2">{rightElement}</div>
      )}
    </div>
    {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
  </div>
);

export default FormInput;

