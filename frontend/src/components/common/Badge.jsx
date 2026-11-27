/**
 * Reusable Status and Role badge component.
 */
export const StatusBadge = ({ status }) => {
  const styles = {
    active:    'bg-emerald-50 text-emerald-700 border-emerald-200',
    inactive:  'bg-slate-100 text-slate-700 border-slate-200',
    suspended: 'bg-red-50 text-red-700 border-red-200',
  };

  const dots = {
    active:    'bg-emerald-500',
    inactive:  'bg-slate-400',
    suspended: 'bg-red-500',
  };

  const currentStyle = styles[status] || styles.inactive;
  const currentDot = dots[status] || dots.inactive;

  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border capitalize ${currentStyle}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${currentDot}`} />
      {status || 'Unknown'}
    </span>
  );
};

export const RoleBadge = ({ role }) => {
  const styles = {
    user:       'bg-blue-50 text-blue-700 border-blue-200',
    admin:      'bg-purple-50 text-purple-700 border-purple-200',
    superadmin: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  };

  const labels = {
    user: 'User',
    admin: 'Admin',
    superadmin: 'Super Admin',
  };

  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold border ${styles[role] || 'bg-slate-50 text-slate-700 border-slate-200'}`}>
      {labels[role] || role}
    </span>
  );
};

