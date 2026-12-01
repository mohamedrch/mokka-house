import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Icon, type IconName } from '../../components/Icon';
import { Logo } from '../../components/Logo';
import { useAuth } from './AuthContext';

const NAV: { to: string; label: string; icon: IconName; end?: boolean }[] = [
  { to: '/admin', label: 'Dashboard', icon: 'grid', end: true },
  { to: '/admin/products', label: 'Products', icon: 'cup' },
  { to: '/admin/categories', label: 'Categories', icon: 'layers' },
  { to: '/admin/settings', label: 'Business settings', icon: 'settings' },
  { to: '/admin/qr', label: 'QR code & poster', icon: 'qr' },
];

export function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);

  useEffect(() => setOpen(false), [location.pathname]);
  useEffect(() => {
    // The admin is English/LTR regardless of the language chosen on the public menu.
    document.documentElement.lang = 'en';
    document.documentElement.dir = 'ltr';
    document.title = 'Mokka House — Admin';
  }, []);

  const signOut = async () => {
    await logout();
    navigate('/admin/login', { replace: true });
  };

  const nav = (
    <nav aria-label="Admin" className="flex flex-1 flex-col gap-1">
      {NAV.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.end}
          className={({ isActive }) =>
            `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
              isActive ? 'bg-paper/10 text-paper' : 'text-paper/65 hover:bg-paper/5 hover:text-paper'
            }`
          }
        >
          <Icon name={item.icon} size={18} />
          {item.label}
        </NavLink>
      ))}
      <a
        href="/"
        target="_blank"
        rel="noopener"
        className="mt-2 flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-paper/65 transition hover:bg-paper/5 hover:text-paper"
      >
        <Icon name="eye" size={18} />
        View public menu
        <Icon name="external" size={14} className="ms-auto opacity-60" />
      </a>
    </nav>
  );

  return (
    <div className="min-h-screen bg-cream lg:grid lg:grid-cols-[260px_1fr]">
      {/* Mobile top bar */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-espresso-700 bg-espresso px-4 text-paper lg:hidden">
        <div className="flex items-center gap-2">
          <Logo size={28} className="text-paper" />
          <span className="font-display text-lg">Mokka House</span>
        </div>
        <button type="button" onClick={() => setOpen((o) => !o)} className="rounded-lg p-2 hover:bg-paper/10" aria-expanded={open} aria-label="Toggle navigation">
          <Icon name={open ? 'x' : 'menu'} size={22} />
        </button>
      </header>
      {open && <div className="border-b border-espresso-700 bg-espresso p-3 lg:hidden">{nav}</div>}

      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen flex-col bg-espresso p-5 text-paper lg:flex">
        <div className="mb-8 flex items-center gap-3 px-2">
          <Logo size={36} className="text-paper" />
          <div>
            <p className="font-display text-lg leading-tight">Mokka House</p>
            <p className="text-[11px] uppercase tracking-[0.2em] text-paper/50">Admin</p>
          </div>
        </div>
        {nav}
        <div className="mt-6 border-t border-paper/10 pt-4">
          <p className="truncate px-3 text-xs text-paper/50">Signed in as</p>
          <p className="truncate px-3 text-sm font-semibold">{user?.email}</p>
          <button type="button" onClick={signOut} className="mt-3 flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm text-paper/70 hover:bg-paper/5 hover:text-paper">
            <Icon name="logout" size={18} />
            Sign out
          </button>
        </div>
      </aside>

      <main className="min-w-0 px-4 py-8 sm:px-8 lg:px-10 lg:py-10">
        <div className="mx-auto max-w-5xl">
          <Outlet />
        </div>
        <div className="mx-auto mt-10 max-w-5xl lg:hidden">
          <button type="button" onClick={signOut} className="btn-ghost">
            <Icon name="logout" size={16} />
            Sign out ({user?.email})
          </button>
        </div>
      </main>
    </div>
  );
}
