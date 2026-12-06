import { Link, NavLink, Outlet, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext.jsx';

const NAV = {
  customer: [['/', 'Services'], ['/bookings', 'My bookings'], ['/wallet', 'Wallet']],
  provider: [['/provider', 'My jobs']],
  admin: [['/admin', 'Dashboard'], ['/admin/providers', 'Providers']],
};

export function Protected({ roles, children }) {
  const { user, loading } = useAuth();
  if (loading) return <p className="p-8">Loading…</p>;
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;
  return children;
}

export default function Layout() {
  const { user, logout, unread, toast } = useAuth();
  const nav = useNavigate();
  const link = ({ isActive }) => `rounded-md px-3 py-1.5 text-sm font-medium ${isActive ? 'bg-white/20' : 'hover:bg-white/10'}`;
  return (
    <div className="min-h-screen">
      <header className="bg-pine text-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-2 px-4 py-3">
          <Link to="/" className="mr-4 text-xl font-extrabold tracking-tight">Sahulat <span className="text-saffron">سہولت</span></Link>
          <nav className="flex flex-1 flex-wrap gap-1">
            {(NAV[user?.role] || []).map(([to, label]) => <NavLink key={to} to={to} end className={link}>{label}</NavLink>)}
          </nav>
          {user && (
            <>
              <NavLink to="/notifications" className={link} aria-label={`Notifications, ${unread} unread`}>
                Notifications {unread > 0 && <span className="ml-1 rounded-full bg-saffron px-2 py-0.5 text-xs font-bold text-ink">{unread}</span>}
              </NavLink>
              <span className="hidden text-sm opacity-80 sm:inline">{user.name} ({user.role})</span>
              <button className="btn bg-white/15 hover:bg-white/25" onClick={() => { logout(); nav('/login'); }}>Log out</button>
            </>
          )}
        </div>
      </header>
      {toast && (
        <div role="status" className="fixed right-4 top-16 z-50 max-w-xs rounded-lg bg-ink p-4 text-sm text-white shadow-lg">
          <p className="font-semibold">{toast.title}</p>
          <p className="opacity-80">{toast.body}</p>
        </div>
      )}
      <main className="mx-auto max-w-6xl px-4 py-6"><Outlet /></main>
    </div>
  );
}
