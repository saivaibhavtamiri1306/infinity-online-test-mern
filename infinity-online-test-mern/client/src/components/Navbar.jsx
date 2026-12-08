import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  LogOut,
  ShieldCheck,
  UserCircle2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { isSoundEnabled, toggleSound } from '../utils/soundEngine';
import InfinityLogo from './InfinityLogo';

export default function Navbar() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [soundOn, setSoundOn] = useState(isSoundEnabled);

  function handleLogout() {
    logout();
    navigate('/');
  }

  return (
    <header className="sticky top-0 z-30 border-b border-white/10 bg-[#050814]/80 backdrop-blur-xl">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
        <Link to="/dashboard" className="flex items-center gap-2.5 group">
          <InfinityLogo className="w-9 h-6 transition-transform duration-300 group-hover:scale-105" />
          <div className="leading-tight">
            <span className="block text-sm sm:text-base font-extrabold tracking-tight text-white">
              Infinity Classes
            </span>
            <span className="hidden sm:block text-[10px] font-mono uppercase tracking-[0.2em] text-cyan-300/80">
              Assessment Studio
            </span>
          </div>
        </Link>

        {user && (
          <nav className="flex items-center gap-1.5 sm:gap-2.5">
            <Link
              to="/dashboard"
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs sm:text-sm font-medium transition ${
                location.pathname === '/dashboard'
                  ? 'bg-cyan-500/15 text-cyan-200 border border-cyan-400/30'
                  : 'text-slate-300 hover:bg-white/5 hover:text-white'
              }`}
            >
              <LayoutDashboard className="w-4 h-4" />
              <span>Dashboard</span>
            </Link>

            {user.role === 'admin' && (
              <Link
                to="/admin"
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs sm:text-sm font-medium transition ${
                  location.pathname === '/admin'
                    ? 'bg-violet-500/20 text-violet-200 border border-violet-400/30'
                    : 'text-slate-300 hover:bg-white/5 hover:text-white'
                }`}
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Admin</span>
              </Link>
            )}

            <div className="hidden md:flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-1.5">
              <UserCircle2 className="w-4 h-4 text-cyan-300" />
              <span className="text-xs font-medium text-slate-200 max-w-[140px] truncate">
                {user.name}
              </span>
              <span className="rounded-md bg-white/10 px-1.5 py-0.5 text-[10px] font-mono uppercase text-cyan-200">
                {user.role}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setSoundOn(toggleSound())}
              className="rounded-xl border border-white/10 bg-white/5 p-2 text-slate-300 hover:border-cyan-400/30 hover:text-cyan-200 transition"
              title={soundOn ? 'Mute UI sounds' : 'Enable UI sounds'}
              aria-label="Toggle UI sound"
            >
              {soundOn ? (
                <Volume2 className="w-4 h-4" />
              ) : (
                <VolumeX className="w-4 h-4 text-slate-500" />
              )}
            </button>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/25 bg-rose-500/10 px-3 py-1.5 text-xs sm:text-sm font-medium text-rose-200 hover:bg-rose-500/20 transition"
              title="Sign Out"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </nav>
        )}
      </div>
    </header>
  );
}
