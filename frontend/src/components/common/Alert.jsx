import { AlertCircle, CheckCircle, Info, XCircle } from 'lucide-react';

const variants = {
  error: {
    container: 'bg-red-50 border-red-200 text-red-700',
    icon: <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />,
  },
  success: {
    container: 'bg-green-50 border-green-200 text-green-700',
    icon: <CheckCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />,
  },
  info: {
    container: 'bg-blue-50 border-blue-200 text-blue-700',
    icon: <Info className="w-4 h-4 flex-shrink-0 mt-0.5" />,
  },
  warning: {
    container: 'bg-yellow-50 border-yellow-200 text-yellow-700',
    icon: <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />,
  },
};

/**
 * Reusable alert banner component.
 * Usage: <Alert type="error" message="Something went wrong" />
 */
const Alert = ({ type = 'error', message, className = '' }) => {
  if (!message) return null;
  const { container, icon } = variants[type] || variants.error;

  return (
    <div className={`flex items-start gap-3 border rounded-lg px-4 py-3 text-sm ${container} ${className}`}>
      {icon}
      <span>{message}</span>
    </div>
  );
};

export default Alert;

