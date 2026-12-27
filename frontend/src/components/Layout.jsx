import { NavLink, useNavigate } from 'react-router-dom';
import { Radio, LogOut, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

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

  async function handleLogout() {
    await logout();
    navigate('/login');
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#060d1f] text-white">
      <header className="sticky top-0 z-10 border-b border-white/10 bg-[#060d1f]/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
          <NavLink to="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#2589ff]/15 text-[#2589ff] ring-1 ring-[#2589ff]/30">
              <Radio className="h-5 w-5" />
            </span>
            <span className="text-lg font-extrabold tracking-wider text-white">
              KRIKBUZZ <span className="text-[#2589ff]">LIVE</span>
            </span>
          </NavLink>

          <div className="flex flex-wrap items-center gap-3">
            <nav className="flex flex-wrap items-center gap-1" aria-label="Main navigation">
              {NAV_ITEMS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                      isActive
                        ? 'bg-[#2589ff]/20 text-[#56a6ff] ring-1 ring-[#2589ff]/40'
                        : 'text-slate-300 hover:bg-white/5 hover:text-white'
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
                    `inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                      isActive
                        ? 'bg-emerald-500/20 text-emerald-400 ring-1 ring-emerald-500/40'
                        : 'text-emerald-400/90 hover:bg-emerald-500/10'
                    }`
                  }
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Admin
                </NavLink>
              )}
            </nav>

            <div className="flex items-center gap-2 border-l border-white/10 pl-3">
              {isAuthenticated ? (
                <>
                  <span className="hidden text-xs font-medium text-slate-300 sm:inline">
                    {user.name}{' '}
                    <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-bold uppercase text-[#56a6ff]">
                      {user.role}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:bg-white/10"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Logout
                  </button>
                </>
              ) : (
                <>
                  <NavLink
                    to="/login"
                    className="rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:bg-white/10"
                  >
                    Login
                  </NavLink>
                  <NavLink
                    to="/signup"
                    className="rounded-lg bg-[#2589ff] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#56a6ff]"
                  >
                    Sign Up
                  </NavLink>
                </>
              )}
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-white/10 bg-[#040914] py-6">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 text-xs text-slate-400 sm:flex-row sm:px-6 lg:px-8">
          <p>&copy; {new Date().getFullYear()} Krikbuzz Live</p>
          <p>India AI Open Hackathon &bull; Real-Time Match Centre</p>
        </div>
      </footer>
    </div>
  );
}
