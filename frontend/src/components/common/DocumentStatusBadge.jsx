import { Clock, CheckCircle, XCircle, RotateCcw, FileEdit, Send } from 'lucide-react';

/**
 * Standardized status badge for document workflow stages.
 */
export const DocumentStatusBadge = ({ status }) => {
  const configs = {
    draft: {
      label: 'Draft',
      bg: 'bg-slate-100 text-slate-700 border-slate-200',
      icon: FileEdit,
      dot: 'bg-slate-400',
    },
    submitted: {
      label: 'Submitted',
      bg: 'bg-blue-50 text-blue-700 border-blue-200',
      icon: Send,
      dot: 'bg-blue-500',
    },
    pending_approval: {
      label: 'Pending Approval',
      bg: 'bg-amber-50 text-amber-700 border-amber-200',
      icon: Clock,
      dot: 'bg-amber-500',
    },
    approved: {
      label: 'Approved',
      bg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      icon: CheckCircle,
      dot: 'bg-emerald-500',
    },
    rejected: {
      label: 'Rejected',
      bg: 'bg-red-50 text-red-700 border-red-200',
      icon: XCircle,
      dot: 'bg-red-500',
    },
    resubmitted: {
      label: 'Resubmitted',
      bg: 'bg-purple-50 text-purple-700 border-purple-200',
      icon: RotateCcw,
      dot: 'bg-purple-500',
    },
  };

  const current = configs[status] || {
    label: status || 'Unknown',
    bg: 'bg-slate-100 text-slate-700 border-slate-200',
    icon: Clock,
    dot: 'bg-slate-400',
  };

  const Icon = current.icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${current.bg}`}
    >
      <Icon className="w-3.5 h-3.5 flex-shrink-0" />
      <span>{current.label}</span>
    </span>
  );
};

export default DocumentStatusBadge;

