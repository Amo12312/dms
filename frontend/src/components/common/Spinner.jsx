/**
 * Reusable spinner / loading indicator.
 * Usage: <Spinner size="sm" /> or <Spinner size="lg" color="white" />
 */
const Spinner = ({ size = 'md', color = 'blue' }) => {
  const sizes = { sm: 'w-4 h-4 border-2', md: 'w-6 h-6 border-2', lg: 'w-8 h-8 border-4' };
  const colors = {
    blue: 'border-blue-600 border-t-transparent',
    white: 'border-white border-t-transparent',
    slate: 'border-slate-400 border-t-transparent',
  };

  return (
    <span
      className={`inline-block rounded-full animate-spin ${sizes[size]} ${colors[color]}`}
      role="status"
      aria-label="Loading"
    />
  );
};

export default Spinner;

