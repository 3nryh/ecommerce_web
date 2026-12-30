import { Link, Outlet, useLocation } from '@tanstack/react-router';
import { useMe } from '../../hooks/useMe';
import { Spinner } from '../../components/ui/Spinner';
import { AlertTriangle, Mail, ShoppingCart, Star, User, Video } from 'lucide-react';

const NAV = [
  { path: '/admin/overview', label: 'Overview', icon: Star },
  { path: '/admin/products', label: 'Products', icon: ShoppingCart },
  { path: '/admin/orders', label: 'Orders', icon: Video },
  { path: '/admin/messages', label: 'Messages', icon: Mail },
  { path: '/admin/errors', label: 'Error Log', icon: AlertTriangle },
  { path: '/admin/members', label: 'Members', icon: User },
];

export function AdminLayout() {
  const location = useLocation();
  const { data: me, isPending } = useMe();

  if (isPending) {
    return (
      <div className="bg-[#0b1320] min-h-screen flex items-center justify-center">
        <Spinner />
      </div>
    );
  }

  if (!me || me.role !== 'admin') {
    window.location.href = '/login?redirect=' + encodeURIComponent(location.pathname);
    return null;
  }

  return (
    <div className="bg-[#0b1320] min-h-screen flex flex-col">
      <header className="border-b border-white/10 w-full">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4 py-6 border-b border-white/10">
            <div className="flex flex-col gap-1">
              <p className="text-xs font-bold uppercase tracking-widest text-[#b4860b]">ADMIN CONTROL PANEL</p>
              <h1 className="text-2xl font-black text-white tracking-tight">HBstudio Store Command</h1>
            </div>
            <div className="flex items-center gap-3">
              <p className="text-sm text-slate-300">{new Date().toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}</p>
            </div>
          </div>
          <nav className="flex items-center gap-2 overflow-x-auto pb-2 no-scrollbar">
            {NAV.map((n) => {
              const ActiveIcon = n.icon;
              const isActive = location.pathname === n.path || (n.path === '/admin/overview' && location.pathname === '/admin');
              return (
                <Link
                  key={n.path}
                  to={n.path}
                  className={`shrink-0 whitespace-nowrap px-4 py-2 rounded-xl text-xs font-semibold transition-colors flex items-center gap-2 ${isActive ? 'bg-[#e5b93b] text-[#0b1320]' : 'bg-white/5 text-slate-300 hover:bg-white/10 border border-white/10'}`}
                >
                  <ActiveIcon className="h-3 w-3" />
                  <span>{n.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>
      </header>
      <main className="flex-1 w-full bg-slate-50 py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
