import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { FileText, LogOut, Menu, X, ChevronRight } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import NotificationDropdown from '../common/NotificationDropdown';

const roleTheme = {
  user: {
    label: 'User',
    bg: 'bg-slate-900',
    activeNav: 'bg-slate-100 text-slate-900 font-medium',
    pill: 'bg-slate-100 text-slate-700 border-slate-200',
  },
  admin: {
    label: 'Admin',
    bg: 'bg-slate-900',
    activeNav: 'bg-slate-100 text-slate-900 font-medium',
    pill: 'bg-slate-100 text-slate-700 border-slate-200',
  },
  superadmin: {
    label: 'Super Admin',
    bg: 'bg-slate-900',
    activeNav: 'bg-slate-100 text-slate-900 font-medium',
    pill: 'bg-slate-100 text-slate-700 border-slate-200',
  },
};

/**
 * DashboardLayout — shared sidebar + topbar layout for all three roles.
 */
const DashboardLayout = ({ navItems = [], children }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const theme = roleTheme[user?.role] || roleTheme.user;

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const NavItems = () => (
    <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
      {navItems.map(({ label, to, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          onClick={() => setSidebarOpen(false)}
          className={({ isActive }) =>
            `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs md:text-sm transition-all
             ${isActive
              ? theme.activeNav
              : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900 font-medium'
            }`
          }
        >
          {Icon && <Icon className="w-4 h-4 flex-shrink-0" />}
          <span className="truncate">{label}</span>
        </NavLink>
      ))}
    </nav>
  );

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-white">
      {/* Brand Header */}
      <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-slate-900 rounded-lg flex items-center justify-center">
            <FileText className="w-4 h-4 text-white" />
          </div>
          <div>
            <p className="text-slate-900 font-semibold text-sm leading-none">DMS</p>
            <p className="text-slate-500 text-[11px] mt-1">{theme.label} Portal</p>
          </div>
        </div>

        {/* Mobile Close Button */}
        <button
          onClick={() => setSidebarOpen(false)}
          className="md:hidden p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* User Info Bar */}
      <div className="px-4 py-3 border-b border-slate-100">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-slate-200 rounded-lg flex items-center justify-center text-slate-700 text-xs font-semibold flex-shrink-0">
            {(user?.fullName?.[0] || 'U').toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-slate-800 truncate">{user?.fullName}</p>
            <p className="text-[11px] text-slate-400 truncate">{user?.email}</p>
          </div>
        </div>
      </div>

      {/* Navigation List */}
      <NavItems />

      {/* Logout */}
      <div className="px-3 pb-4 border-t border-slate-100 pt-3 bg-white">
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs md:text-sm font-semibold
            text-red-600 hover:bg-red-50 hover:text-red-700 transition"
        >
          <LogOut className="w-4 h-4" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden font-sans">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:flex-col w-64 bg-white border-r border-slate-200/90 flex-shrink-0 shadow-xs">
        <SidebarContent />
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden animate-in fade-in duration-200">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs transition-opacity"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-50 flex flex-col w-72 max-w-[85vw] bg-white shadow-2xl h-full">
            <SidebarContent />
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top bar */}
        <header className="bg-white border-b border-slate-200/80 px-4 md:px-6 py-3 flex items-center justify-between flex-shrink-0 z-10 shadow-2xs">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="md:hidden p-2 rounded-xl text-slate-600 hover:bg-slate-100 transition"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="hidden md:inline-flex items-center text-xs font-semibold text-slate-400">
              Workspace / {theme.label}
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-4">
            <NotificationDropdown />
            <div className="h-6 w-px bg-slate-200 hidden sm:block" />
            <div className="flex items-center gap-2">
              <span className={`hidden sm:inline-block px-2.5 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider border ${theme.pill}`}>
                {theme.label}
              </span>
              <span className="text-xs sm:text-sm font-semibold text-slate-700 max-w-[140px] truncate">
                {user?.fullName}
              </span>
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;
