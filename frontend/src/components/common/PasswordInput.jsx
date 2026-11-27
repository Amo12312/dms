import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import usePasswordStrength from '../../hooks/usePasswordStrength';

/**
 * Password input with show/hide toggle and optional strength indicator.
 *
 * Props:
 *  - id, label, name, value, onChange, disabled, error, required
 *  - showStrength {boolean}  — show strength bar below input
 *  - placeholder
 */
const PasswordInput = ({
  id,
  label,
  name,
  value = '',
  onChange,
  disabled,
  error,
  required,
  showStrength = false,
  placeholder = 'Enter password',
}) => {
  const [show, setShow] = useState(false);
  const { score, label: strengthLabel, color } = usePasswordStrength(showStrength ? value : '');

  return (
    <div>
      {label && (
        <label htmlFor={id} className="block text-sm font-medium text-slate-700 mb-1.5">
          {label}
          {required && <span className="text-red-500 ml-1">*</span>}
        </label>
      )}

      <div className="relative">
        <input
          id={id}
          name={name}
          type={show ? 'text' : 'password'}
          value={value}
          onChange={onChange}
          disabled={disabled}
          placeholder={placeholder}
          autoComplete={name === 'currentPassword' ? 'current-password' : 'new-password'}
          className={`w-full px-4 py-2.5 pr-11 border rounded-lg text-sm text-slate-800 placeholder-slate-400
            focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition
            disabled:bg-slate-50 disabled:text-slate-500
            ${error ? 'border-red-400 bg-red-50 focus:ring-red-400' : 'border-slate-300'}`}
        />
        <button
          type="button"
          tabIndex={-1}
          onClick={() => setShow((s) => !s)}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition"
        >
          {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </button>
      </div>

      {/* Strength bar */}
      {showStrength && value && (
        <div className="mt-2">
          <div className="flex gap-1 h-1.5">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className={`flex-1 rounded-full transition-all duration-300 ${
                  i <= score ? color : 'bg-slate-200'
                }`}
              />
            ))}
          </div>
          <p className={`text-xs mt-1 ${score <= 1 ? 'text-red-500' : score === 2 ? 'text-yellow-600' : score === 3 ? 'text-blue-500' : 'text-green-600'}`}>
            {strengthLabel}
          </p>
        </div>
      )}

      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
};

export default PasswordInput;

