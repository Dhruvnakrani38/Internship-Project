import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard,
  Users,
  FileSpreadsheet,
  FileCode,
  FileCheck2,
  FileText,
  Receipt,
  FileSignature,
  History,
  TrendingUp,
  LogOut,
  Sparkles
} from 'lucide-react';

const Sidebar = () => {
  const { user, logout } = useAuth();

  if (!user) return null;

  const role = user.role;

  // Defines navigation links based on user roles
  const links = [
    {
      to: '/dashboard',
      label: 'Dashboard',
      icon: LayoutDashboard,
      roles: ['admin', 'procurement_officer', 'manager', 'vendor']
    },
    {
      to: '/vendors',
      label: 'Vendors',
      icon: Users,
      roles: ['admin', 'procurement_officer']
    },
    {
      to: '/contracts',
      label: 'Contracts',
      icon: FileSignature,
      roles: ['admin', 'procurement_officer', 'vendor']
    },
    {
      to: '/rfqs',
      label: 'RFQ Directory',
      icon: FileSpreadsheet,
      roles: ['admin', 'procurement_officer', 'manager', 'vendor']
    },
    {
      to: '/quotations',
      label: 'Bids / Quotes',
      icon: FileCode,
      roles: ['vendor'] // vendors see their bids; officers see bids inside RFQ compare screen
    },
    {
      to: '/approvals',
      label: 'Approvals',
      icon: FileCheck2,
      roles: ['admin', 'manager', 'procurement_officer']
    },
    {
      to: '/purchase-orders',
      label: 'Purchase Orders',
      icon: FileText,
      roles: ['admin', 'procurement_officer', 'manager', 'vendor']
    },
    {
      to: '/invoices',
      label: 'Invoices',
      icon: Receipt,
      roles: ['admin', 'procurement_officer', 'vendor']
    },
    {
      to: '/reports',
      label: 'AI Analytics',
      icon: TrendingUp,
      roles: ['admin', 'procurement_officer', 'manager']
    },
    {
      to: '/logs',
      label: 'Audit Logs',
      icon: History,
      roles: ['admin', 'procurement_officer']
    }
  ];

  const visibleLinks = links.filter(link => link.roles.includes(role));

  const formatRoleName = (r) => {
    return r.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
  };

  return (
    <div className="w-64 h-screen glass-sidebar flex flex-col justify-between p-6 fixed left-0 top-0 text-slate-800 dark:text-slate-200 z-20">
      <div>
        {/* Brand Header */}
        <div className="flex items-center gap-3 mb-8 px-2">
          <div className="h-9 w-9 rounded-xl bg-gradient-to-tr from-indigo-500 to-violet-600 flex items-center justify-center text-white shadow-md shadow-indigo-500/35">
            <Sparkles size={18} />
          </div>
          <div>
            <h1 className="font-display font-bold text-lg leading-none bg-gradient-to-r from-indigo-600 to-violet-600 dark:from-indigo-400 dark:to-violet-400 bg-clip-text text-transparent">
              VendorBridge
            </h1>
            <span className="text-[10px] text-slate-400 dark:text-slate-600 uppercase tracking-widest font-bold">
              AI ERP Layer
            </span>
          </div>
        </div>

        {/* Navigation List */}
        <nav className="space-y-1">
          {visibleLinks.map((link) => {
            const Icon = link.icon;
            return (
              <NavLink
                key={link.to}
                to={link.to}
                className={({ isActive }) => `
                  flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all group
                  ${isActive 
                    ? 'bg-indigo-600/10 text-indigo-600 dark:bg-indigo-400/10 dark:text-indigo-400 font-bold border-l-4 border-indigo-600 dark:border-indigo-400' 
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100/50 dark:hover:bg-slate-800/35 hover:text-slate-900 dark:hover:text-white'
                  }
                `}
              >
                <Icon size={18} className="transition-transform group-hover:scale-110" />
                <span>{link.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>

      {/* User Info Foot */}
      <div className="pt-6 border-t border-slate-200/50 dark:border-slate-800/40">
        <div className="flex items-center gap-3 mb-4 px-2">
          <div className="h-10 w-10 rounded-full bg-slate-200 dark:bg-slate-800 flex items-center justify-center font-bold text-indigo-600 dark:text-indigo-400">
            {user.name.charAt(0)}
          </div>
          <div className="min-w-0">
            <h4 className="text-sm font-semibold truncate">{user.name}</h4>
            <span className="text-[11px] text-indigo-600 dark:text-indigo-400 font-medium">
              {formatRoleName(role)}
            </span>
          </div>
        </div>

        <button
          onClick={logout}
          className="w-full flex items-center gap-3 px-4 py-3 text-sm font-medium text-rose-500 hover:bg-rose-500/5 dark:hover:bg-rose-500/10 rounded-xl transition-all"
        >
          <LogOut size={18} />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );
};

export default Sidebar;
