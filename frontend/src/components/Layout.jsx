import { useEffect, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { Radio, LogOut, ShieldCheck, Menu, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import GlobalVideoBackground from './GlobalVideoBackground.jsx';
import GlobalSnowfall from './GlobalSnowfall.jsx';

const NAV_ITEMS = [
  { to: '/', label: 'Home', end: true },
  { to: '/match/demo', label: 'Live Match' },
  { to: '/predictions', label: 'Predictions' },
  { to: '/leaderboard', label: 'Leaderboard' },
  { to: '/ask', label: 'Ask AI' },
];

export default function Layout({ children }) {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const isHome = location.pathname === '/';

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  async function handleLogout() {
    setMobileOpen(false);
    await logout();
    navigate('/login');
  }

  const headerClass =
    isHome && !scrolled
      ? 'fixed inset-x-0 top-0 z-30 border-b border-transparent bg-gradient-to-b from-black/70 to-transparent transition-all duration-300'
      : 'fixed inset-x-0 top-0 z-30 border-b border-white/10 bg-black/75 backdrop-blur-xl transition-all duration-300';

  return (
    <div className="relative flex min-h-screen flex-col text-slate-50">
      <GlobalVideoBackground />
      <GlobalSnowfall />
      <header className={headerClass}>
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
          <NavLink to="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-lime-400/20 text-lime-400 ring-1 ring-lime-400/40 backdrop-blur-sm">
              <Radio className="h-5 w-5" />
            </span>
            <span className="text-lg font-black tracking-wider text-white">
              KRIKBUZZ <span className="text-lime-400">LIVE</span>
            </span>
          </NavLink>

          {/* Desktop nav */}
          <div className="hidden items-center gap-4 md:flex">
            <nav className="flex items-center gap-1" aria-label="Main navigation">
              {NAV_ITEMS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `rounded-lg px-3.5 py-1.5 text-sm font-semibold transition ${
                      isActive
                        ? 'bg-lime-400/20 text-lime-300 ring-1 ring-lime-400/40'
                        : 'text-white/90 hover:bg-white/10 hover:text-white'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
              {isAdmin && (
                <NavLink
                  to="/admin"
                  className={({ isActive }) =>
                    `inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-sm font-semibold transition ${
                      isActive
                        ? 'bg-cyan-400/20 text-cyan-300 ring-1 ring-cyan-400/40'
                        : 'text-cyan-300/90 hover:bg-white/10'
                    }`
                  }
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Admin
                </NavLink>
              )}
            </nav>

            <div className="flex items-center gap-2 border-l border-white/15 pl-4">
              {isAuthenticated ? (
                <>
                  <span className="text-xs font-medium text-white/85">
                    {user.name}{' '}
                    <span className="ml-1 rounded bg-white/15 px-1.5 py-0.5 text-[10px] font-bold uppercase text-lime-300">
                      {user.role}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-white/10"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Logout
                  </button>
                </>
              ) : (
                <>
                  <NavLink
                    to="/login"
                    className="rounded-lg px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-white/10"
                  >
                    Login
                  </NavLink>
                  <NavLink
                    to="/signup"
                    className="rounded-lg bg-lime-400 px-3.5 py-1.5 text-xs font-extrabold text-[#050a14] transition hover:bg-lime-300"
                  >
                    Sign Up
                  </NavLink>
                </>
              )}
            </div>
          </div>

          {/* Mobile menu button */}
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/20 text-white md:hidden"
            aria-label="Toggle navigation"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {/* Mobile menu */}
        {mobileOpen && (
          <div className="border-t border-white/10 bg-black/90 px-4 py-3 backdrop-blur-xl md:hidden">
            <nav className="flex flex-col gap-1">
              {NAV_ITEMS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `rounded-lg px-3 py-2 text-sm font-semibold ${
                      isActive ? 'bg-lime-400/20 text-lime-300' : 'text-white/85 hover:bg-white/10'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
              {isAdmin && (
                <NavLink
                  to="/admin"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg px-3 py-2 text-sm font-semibold text-cyan-300 hover:bg-white/10"
                >
                  Admin
                </NavLink>
              )}
            </nav>
            <div className="mt-3 border-t border-white/10 pt-3">
              {isAuthenticated ? (
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex w-full items-center justify-center gap-2 rounded-lg border border-white/20 py-2 text-xs font-semibold text-white"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Logout ({user.name})
                </button>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <NavLink
                    to="/login"
                    onClick={() => setMobileOpen(false)}
                    className="rounded-lg border border-white/20 py-2 text-center text-xs font-semibold text-white"
                  >
                    Login
                  </NavLink>
                  <NavLink
                    to="/signup"
                    onClick={() => setMobileOpen(false)}
                    className="rounded-lg bg-lime-400 py-2 text-center text-xs font-extrabold text-[#050a14]"
                  >
                    Sign Up
                  </NavLink>
                </div>
              )}
            </div>
          </div>
        )}
      </header>

      <main className={isHome ? 'relative z-10 flex-1' : 'relative z-10 flex-1 pt-16'}>
        {children}
      </main>

      <footer className="relative z-10 border-t border-white/10 bg-black/60 py-6 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 text-xs text-slate-400 sm:flex-row sm:px-6 lg:px-8">
          <p>&copy; {new Date().getFullYear()} Krikbuzz Live</p>
          <p>India AI Open Hackathon &bull; Real-Time Cricket Intelligence</p>
        </div>
      </footer>
    </div>
  );
}
