import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Clock3,
  Eye,
  EyeOff,
  Lock,
  ShieldCheck,
  Sparkles,
  Terminal,
  Zap,
} from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import InfinityLogo from '../components/InfinityLogo';
import CinematicIntro from '../components/CinematicIntro';

const DEMO_TILES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

export default function LandingAuthPage() {
  const { login, signup } = useAuth();
  const navigate = useNavigate();

  const [showIntro, setShowIntro] = useState(
    () => !sessionStorage.getItem('infinity_intro_seen')
  );
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [serverStatus, setServerStatus] = useState('checking'); // 'checking' | 'online' | 'offline'

  const [spot, setSpot] = useState({ x: 50, y: 30 });
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const [demoTick, setDemoTick] = useState(587);
  const previewRef = useRef(null);

  useEffect(() => {
    if (showIntro) return undefined;
    const id = setInterval(() => {
      setDemoTick((prev) => (prev <= 420 ? 599 : prev - 1));
    }, 1000);
    return () => clearInterval(id);
  }, [showIntro]);

  // Warm up backend & display live health status
  useEffect(() => {
    let active = true;
    apiRequest('/health')
      .then((data) => {
        if (active) setServerStatus(data.dbState === 'connected' ? 'online' : 'checking');
      })
      .catch(() => {
        if (active) setServerStatus('offline');
      });
    return () => {
      active = false;
    };
  }, []);

  const finishIntro = useCallback(() => {
    sessionStorage.setItem('infinity_intro_seen', '1');
    setShowIntro(false);
  }, []);

  function handlePointerMove(e) {
    const x = (e.clientX / window.innerWidth) * 100;
    const y = (e.clientY / window.innerHeight) * 100;
    setSpot({ x, y });
  }

  function handleCardMove(e) {
    if (!previewRef.current) return;
    const rect = previewRef.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -py * 11, ry: px * 11 });
  }

  function resetTilt() {
    setTilt({ rx: 0, ry: 0 });
  }

  function fillDemo(role) {
    setMode('login');
    setError('');
    if (role === 'student') {
      setEmail('student@infinityclasses.demo');
      setPassword('Student@123');
    } else {
      setEmail('admin@infinityclasses.demo');
      setPassword('Admin@123');
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const loggedUser =
        mode === 'login'
          ? await login(email, password)
          : await signup(name, email, password);
      navigate(loggedUser.role === 'admin' ? '/admin' : '/dashboard');
    } catch (err) {
      setError(err.message || 'Authentication failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  const mm = String(Math.floor(demoTick / 60)).padStart(2, '0');
  const ss = String(demoTick % 60).padStart(2, '0');

  return (
    <>
      {showIntro && <CinematicIntro onComplete={finishIntro} />}

      <div
        onMouseMove={handlePointerMove}
        className="relative min-h-screen overflow-hidden bg-[#050814] text-slate-100 flex flex-col"
      >
        {/* Dynamic Cursor Spotlight */}
        <div
          className="pointer-events-none fixed inset-0 transition-opacity duration-300"
          style={{
            background: `radial-gradient(650px circle at ${spot.x}% ${spot.y}%, rgba(34, 211, 238, 0.13), rgba(99, 102, 241, 0.06) 35%, transparent 70%)`,
          }}
        />

        {/* Perspective Grid + Ambient Blobs */}
        <div className="pointer-events-none fixed inset-0 bg-cyber-grid opacity-80" />
        <div className="pointer-events-none fixed -top-36 -left-36 w-[28rem] h-[28rem] rounded-full bg-indigo-600/20 blur-[120px]" />
        <div className="pointer-events-none fixed -bottom-40 -right-24 w-[30rem] h-[30rem] rounded-full bg-cyan-500/15 blur-[130px]" />

        {/* Orbital Background Geometry */}
        <div className="pointer-events-none fixed top-1/2 left-[22%] -translate-x-1/2 -translate-y-1/2 w-[540px] h-[540px] rounded-full border border-white/[0.04] animate-spin-slow hidden lg:block">
          <div className="absolute -top-1 left-1/2 w-2 h-2 rounded-full bg-cyan-400/70 shadow-[0_0_12px_#22d3ee]" />
        </div>
        <div className="pointer-events-none fixed top-1/2 left-[22%] -translate-x-1/2 -translate-y-1/2 w-[380px] h-[380px] rounded-full border border-indigo-400/[0.07] animate-spin-reverse hidden lg:block" />

        {/* Top Bar */}
        <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-5 sm:px-6">
          <div className="flex items-center gap-3">
            <InfinityLogo className="w-10 h-6" />
            <div>
              <p className="text-base font-extrabold tracking-tight text-white">Infinity Classes</p>
              <p className="text-[10px] font-mono uppercase tracking-[0.22em] text-cyan-300/80">
                MERN Assessment Engine
              </p>
            </div>
          </div>

          <div
            className={`hidden sm:flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-medium ${
              serverStatus === 'online'
                ? 'border-emerald-400/25 bg-emerald-500/10 text-emerald-200'
                : serverStatus === 'offline'
                  ? 'border-rose-400/25 bg-rose-500/10 text-rose-200'
                  : 'border-amber-400/25 bg-amber-500/10 text-amber-200'
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full animate-pulse ${
                serverStatus === 'online'
                  ? 'bg-emerald-400'
                  : serverStatus === 'offline'
                    ? 'bg-rose-400'
                    : 'bg-amber-400'
              }`}
            />
            {serverStatus === 'online'
              ? 'Engine Online · Zero-Leak Mode'
              : serverStatus === 'offline'
                ? 'Connecting to API...'
                : 'Waking Cloud Engine...'}
          </div>
        </header>

        {/* Main Split Showcase */}
        <main className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 items-center px-4 pb-12 pt-4 sm:px-6">
          <div className="grid w-full grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
            {/* Left Column: Kinetic Hero + 3D Live Preview */}
            <div className="lg:col-span-7 space-y-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/30 bg-cyan-400/10 px-3.5 py-1.5 text-xs font-semibold text-cyan-200">
                <Sparkles className="w-3.5 h-3.5 text-cyan-300" />
                <span>Next-Gen Online Testing Platform</span>
              </div>

              <div className="space-y-4">
                <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-5xl xl:text-[3.5rem] leading-[1.08]">
                  Timed Tests Built for{' '}
                  <span className="bg-gradient-to-r from-cyan-300 via-indigo-300 to-fuchsia-300 bg-clip-text text-transparent">
                    Absolute Integrity.
                  </span>
                </h1>
                <p className="max-w-xl text-sm sm:text-base text-slate-300/90 leading-relaxed">
                  Ten curated MCQs, a refresh-proof 10-minute server countdown, instant post-submit
                  answer forensics, and full admin control—engineered for speed on desktop and
                  mobile.
                </p>
              </div>

              {/* Feature Pills */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[
                  {
                    icon: ShieldCheck,
                    title: 'Zero Answer Leaks',
                    sub: 'Graded 100% server-side',
                    accent: 'text-cyan-300',
                  },
                  {
                    icon: Clock3,
                    title: 'Refresh-Proof Clock',
                    sub: 'Persists across reopens',
                    accent: 'text-indigo-300',
                  },
                  {
                    icon: Lock,
                    title: 'Single-Submit Lock',
                    sub: 'Atomic DB finalization',
                    accent: 'text-fuchsia-300',
                  },
                ].map((item) => (
                  <div
                    key={item.title}
                    className="rounded-2xl border border-white/10 bg-white/[0.03] p-3.5 backdrop-blur-md hover:border-cyan-400/30 transition"
                  >
                    <item.icon className={`w-4 h-4 ${item.accent} mb-2`} />
                    <p className="text-xs font-bold text-white">{item.title}</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">{item.sub}</p>
                  </div>
                ))}
              </div>

              {/* Interactive 3D-Tilt Live Telemetry Card */}
              <div
                ref={previewRef}
                onMouseMove={handleCardMove}
                onMouseLeave={resetTilt}
                style={{
                  transform: `perspective(1000px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
                }}
                className="hidden sm:block transition-transform duration-200 ease-out"
              >
                <div className="glass-panel rounded-3xl p-5 relative overflow-hidden">
                  <div className="absolute -right-10 -top-10 w-36 h-36 rounded-full bg-cyan-400/10 blur-2xl" />

                  <div className="flex items-center justify-between border-b border-white/10 pb-3.5">
                    <div className="flex items-center gap-2">
                      <span className="h-2.5 w-2.5 rounded-full bg-rose-400/80" />
                      <span className="h-2.5 w-2.5 rounded-full bg-amber-400/80" />
                      <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/80" />
                      <span className="ml-2 text-[11px] font-mono text-slate-400">
                        LIVE SESSION PREVIEW · Q04 / 10
                      </span>
                    </div>
                    <div className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/30 bg-cyan-400/10 px-2.5 py-1 font-mono text-xs font-bold text-cyan-200">
                      <Clock3 className="w-3.5 h-3.5" />
                      {mm}:{ss}
                    </div>
                  </div>

                  <div className="mt-4 grid grid-cols-12 gap-4 items-center">
                    <div className="col-span-7 space-y-2.5">
                      <p className="text-xs font-semibold text-white">
                        Which HTTP status code prevents duplicate submissions?
                      </p>
                      <div className="space-y-1.5">
                        <div className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-1.5 text-[11px] text-slate-400">
                          A. 200 OK
                        </div>
                        <div className="flex items-center justify-between rounded-xl border border-cyan-400/50 bg-cyan-400/15 px-3 py-1.5 text-[11px] font-semibold text-cyan-100">
                          <span>C. 409 Conflict</span>
                          <CheckCircle2 className="w-3.5 h-3.5 text-cyan-300" />
                        </div>
                      </div>
                    </div>

                    <div className="col-span-5 rounded-2xl border border-white/10 bg-black/30 p-3">
                      <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 mb-2">
                        <span>NAVIGATOR</span>
                        <span className="text-emerald-300">4 / 10</span>
                      </div>
                      <div className="grid grid-cols-5 gap-1.5">
                        {DEMO_TILES.map((n) => (
                          <div
                            key={n}
                            className={`h-6 rounded-lg flex items-center justify-center text-[10px] font-mono font-bold ${
                              n <= 3
                                ? 'bg-emerald-500/25 text-emerald-200 border border-emerald-400/40'
                                : n === 4
                                  ? 'bg-cyan-500/30 text-white border border-cyan-300 shadow-[0_0_12px_rgba(34,211,238,0.4)]'
                                  : 'bg-white/5 text-slate-500 border border-white/10'
                            }`}
                          >
                            {n}
                          </div>
                        ))}
                      </div>
                      <div className="mt-2.5 flex items-center gap-1.5 text-[10px] text-slate-400">
                        <Terminal className="w-3 h-3 text-cyan-300" />
                        <span className="font-mono">correctOption: [HIDDEN]</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: Glassmorphic Auth Studio */}
            <div className="lg:col-span-5">
              <div className="glass-panel rounded-3xl p-6 sm:p-8 relative overflow-hidden">
                <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-400/70 to-transparent" />

                <div className="grid grid-cols-2 rounded-2xl bg-black/40 p-1 border border-white/10 mb-6">
                  <button
                    type="button"
                    onClick={() => {
                      setMode('login');
                      setError('');
                    }}
                    className={`rounded-xl py-2.5 text-sm font-semibold transition-all ${
                      mode === 'login'
                        ? 'bg-gradient-to-r from-cyan-500 to-indigo-500 text-white shadow-lg shadow-cyan-500/20'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Sign In
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMode('signup');
                      setError('');
                    }}
                    className={`rounded-xl py-2.5 text-sm font-semibold transition-all ${
                      mode === 'signup'
                        ? 'bg-gradient-to-r from-cyan-500 to-indigo-500 text-white shadow-lg shadow-cyan-500/20'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Create Account
                  </button>
                </div>

                <div className="mb-5">
                  <h2 className="text-xl font-bold text-white">
                    {mode === 'login' ? 'Welcome back' : 'Start your journey'}
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-400 mt-1">
                    {mode === 'login'
                      ? 'Sign in to launch a timed test or review past scores.'
                      : 'Create a student account to take timed assessments.'}
                  </p>
                </div>

                {error && (
                  <div className="mb-4 rounded-xl border border-rose-500/40 bg-rose-500/15 px-3.5 py-2.5 text-xs sm:text-sm text-rose-200">
                    {error}
                  </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                  {mode === 'signup' && (
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                        Full Name
                      </label>
                      <input
                        type="text"
                        required
                        minLength={2}
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="e.g., Aarav Sharma"
                        className="w-full rounded-xl border border-white/15 bg-black/40 px-4 py-3 text-sm text-white placeholder-slate-500 outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20 transition"
                      />
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                      Email Address
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full rounded-xl border border-white/15 bg-black/40 px-4 py-3 text-sm text-white placeholder-slate-500 outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20 transition"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                      Password
                    </label>
                    <div className="relative">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        minLength={6}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Minimum 6 characters"
                        className="w-full rounded-xl border border-white/15 bg-black/40 px-4 py-3 pr-11 text-sm text-white placeholder-slate-500 outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20 transition"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((s) => !s)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white p-1"
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="group relative flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 via-indigo-500 to-violet-500 px-5 py-3.5 text-sm font-bold text-white shadow-lg shadow-indigo-500/25 hover:brightness-110 active:scale-[0.99] disabled:opacity-60 transition"
                  >
                    <span>
                      {submitting
                        ? 'Authenticating...'
                        : mode === 'login'
                          ? 'Enter Assessment Studio'
                          : 'Create Student Account'}
                    </span>
                    <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                  </button>
                </form>

                {/* One-Click Demo Quick Fill */}
                <div className="mt-6 border-t border-white/10 pt-5">
                  <p className="flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-slate-400 mb-2.5">
                    <Zap className="w-3.5 h-3.5 text-amber-300" />
                    Quick Demo Access (Auto-Fill)
                  </p>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => fillDemo('student')}
                      className="rounded-xl border border-cyan-400/25 bg-cyan-500/10 px-3 py-2.5 text-left hover:bg-cyan-500/20 transition"
                    >
                      <span className="block text-xs font-bold text-cyan-200">Demo Student</span>
                      <span className="block text-[10px] text-slate-400 truncate">
                        student@infinityclasses.demo
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => fillDemo('admin')}
                      className="rounded-xl border border-violet-400/25 bg-violet-500/10 px-3 py-2.5 text-left hover:bg-violet-500/20 transition"
                    >
                      <span className="block text-xs font-bold text-violet-200">Demo Admin</span>
                      <span className="block text-[10px] text-slate-400 truncate">
                        admin@infinityclasses.demo
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>
    </>
  );
}
