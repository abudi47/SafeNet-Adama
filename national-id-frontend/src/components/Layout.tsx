import { Link, Outlet, useLocation } from 'react-router-dom';
import { IdCard, LayoutGrid, LogOut, Plus, Settings } from 'lucide-react';
import { useConfig } from '@/context/ConfigContext';

export default function Layout() {
  const { logout } = useConfig();
  const location = useLocation();

  return (
    <div className="min-h-screen flex flex-col">
      <header className="bg-[var(--brand)] text-white shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center">
              <IdCard className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold leading-tight">Fayda National ID</h1>
              <p className="text-xs text-white/70">Citizen registry admin</p>
            </div>
          </div>
          <nav className="flex items-center gap-2">
            <Link
              to="/"
              className={`inline-flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition ${
                location.pathname === '/' || location.pathname.startsWith('/citizens')
                  ? 'bg-white/15'
                  : 'hover:bg-white/10'
              }`}
            >
              <LayoutGrid className="w-4 h-4" />
              Citizens
            </Link>
            <Link
              to="/citizens/new"
              className="inline-flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium bg-[var(--accent)] hover:bg-blue-600 transition"
            >
              <Plus className="w-4 h-4" />
              Add record
            </Link>
            <Link
              to="/connect"
              className="inline-flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium hover:bg-white/10 transition"
            >
              <Settings className="w-4 h-4" />
            </Link>
            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium hover:bg-white/10 transition"
              title="Clear API key"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </nav>
        </div>
      </header>
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6">
        <Outlet />
      </main>
    </div>
  );
}
