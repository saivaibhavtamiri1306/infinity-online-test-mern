import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Award,
  BarChart3,
  Clock,
  Eye,
  History,
  Play,
  RotateCcw,
  Timer,
} from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import Navbar from '../components/Navbar';
import ScoreSparkline from '../components/ScoreSparkline';

function formatDuration(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}m ${String(s).padStart(2, '0')}s`;
}

function formatDate(iso) {
  return new Date(iso).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [activeAttempt, setActiveAttempt] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    async function load() {
      try {
        const [activeRes, histRes] = await Promise.all([
          apiRequest('/attempts/active'),
          apiRequest('/attempts/history'),
        ]);
        setActiveAttempt(activeRes.activeAttempt);
        setHistory(histRes.attempts || []);
      } catch (err) {
        setError(err.message || 'Failed to load dashboard.');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  async function handleStartOrResume() {
    setStarting(true);
    setError('');
    try {
      const data = await apiRequest('/attempts/start', { method: 'POST' });
      navigate('/test', { state: { initialAttempt: data.attempt } });
    } catch (err) {
      setError(err.message || 'Unable to start test.');
      setStarting(false);
    }
  }

  const totalAttempts = history.length;
  const bestScore =
    totalAttempts > 0
      ? Math.max(...history.map((a) => Math.round((a.score / a.totalQuestions) * 100)))
      : 0;
  const avgAccuracy =
    totalAttempts > 0
      ? Math.round(
          history.reduce((sum, a) => sum + (a.score / a.totalQuestions) * 100, 0) / totalAttempts
        )
      : 0;

  return (
    <div className="min-h-screen bg-[#050814] text-slate-100">
      <Navbar />

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 space-y-8">
        {error && (
          <div className="rounded-2xl border border-rose-500/40 bg-rose-500/15 p-4 text-sm text-rose-200">
            {error}
          </div>
        )}

        {/* Active Unfinished Attempt Alert */}
        {activeAttempt && (
          <div className="rounded-3xl border border-amber-400/40 bg-gradient-to-r from-amber-500/15 via-orange-500/10 to-transparent p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="rounded-2xl bg-amber-400/20 p-2.5 text-amber-300">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base sm:text-lg font-bold text-amber-100">
                  Active Test In Progress
                </h2>
                <p className="text-xs sm:text-sm text-amber-200/80 mt-0.5">
                  Your server-synced countdown is still running (
                  {Math.ceil(activeAttempt.remainingMs / 1000)}s left). Resume immediately to
                  continue where you left off.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleStartOrResume}
              disabled={starting}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-amber-400 px-5 py-3 text-sm font-bold text-slate-950 hover:bg-amber-300 transition shrink-0"
            >
              <RotateCcw className="w-4 h-4" />
              Resume Test Now
            </button>
          </div>
        )}

        {/* Hero Launchpad + Bento Metrics */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 glass-panel rounded-3xl p-6 sm:p-8 relative overflow-hidden">
            <div className="absolute -right-16 -top-16 w-56 h-56 rounded-full bg-cyan-500/15 blur-3xl" />
            <p className="text-xs font-mono uppercase tracking-[0.2em] text-cyan-300">
              Hello, {user?.name}
            </p>
            <h1 className="mt-2 text-2xl sm:text-3xl font-extrabold text-white">
              Ready for your 10-Minute Assessment?
            </h1>
            <p className="mt-2.5 text-sm text-slate-300 leading-relaxed max-w-lg">
              You will face 10 randomized MCQs loaded directly from MongoDB. Your answers auto-save
              on every tap, and the test auto-submits when the clock hits zero.
            </p>

            <div className="mt-6 flex flex-wrap gap-3 text-xs text-slate-300">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1.5">
                <BarChart3 className="w-3.5 h-3.5 text-cyan-300" /> 10 MCQs · 1 per screen
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1.5">
                <Timer className="w-3.5 h-3.5 text-indigo-300" /> 10:00 Server Countdown
              </span>
            </div>

            <button
              type="button"
              onClick={handleStartOrResume}
              disabled={starting}
              className="mt-7 inline-flex items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-cyan-400 via-indigo-500 to-violet-500 px-6 py-3.5 text-sm sm:text-base font-bold text-white shadow-lg shadow-cyan-500/20 hover:brightness-110 active:scale-[0.99] disabled:opacity-60 transition w-full sm:w-auto"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>
                {starting
                  ? 'Preparing Test...'
                  : activeAttempt
                    ? 'Resume Active Test'
                    : 'Start New 10-MCQ Test'}
              </span>
            </button>
          </div>

          <div className="lg:col-span-5 grid grid-cols-3 lg:grid-cols-1 gap-3.5">
            {[
              {
                label: 'Tests Completed',
                value: totalAttempts,
                icon: History,
                color: 'text-cyan-300',
              },
              {
                label: 'Best Score',
                value: `${bestScore}%`,
                icon: Award,
                color: 'text-emerald-300',
              },
              {
                label: 'Average Accuracy',
                value: `${avgAccuracy}%`,
                icon: Clock,
                color: 'text-violet-300',
              },
            ].map((stat) => (
              <div
                key={stat.label}
                className="glass-panel rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2"
              >
                <div className="flex items-center gap-3">
                  <div className="rounded-xl bg-white/5 p-2.5 border border-white/10">
                    <stat.icon className={`w-4 h-4 sm:w-5 sm:h-5 ${stat.color}`} />
                  </div>
                  <span className="text-xs sm:text-sm font-medium text-slate-300">
                    {stat.label}
                  </span>
                </div>
                <span className="text-2xl sm:text-3xl font-extrabold font-mono text-white">
                  {stat.value}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* Performance Trajectory Sparkline */}
        <ScoreSparkline attempts={history} />

        {/* Attempt History */}
        <section className="glass-panel rounded-3xl p-5 sm:p-7">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-white">Past Test Attempts</h2>
              <p className="text-xs sm:text-sm text-slate-400">
                Review your score, date, duration, and detailed answer breakdown.
              </p>
            </div>
          </div>

          {loading ? (
            <div className="py-12 text-center text-sm text-slate-400">Loading history...</div>
          ) : history.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-white/15 py-12 text-center">
              <p className="text-sm font-medium text-slate-300">No attempts yet.</p>
              <p className="text-xs text-slate-500 mt-1">
                Start your first 10-question assessment above to see your history here.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {history.map((item) => {
                const pct = Math.round((item.score / item.totalQuestions) * 100);
                return (
                  <div
                    key={item.id}
                    className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.02] p-4 hover:border-cyan-400/30 transition"
                  >
                    <div className="flex items-center gap-4">
                      <div
                        className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl font-mono text-sm font-extrabold border ${
                          pct >= 70
                            ? 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30'
                            : pct >= 40
                              ? 'bg-amber-500/15 text-amber-300 border-amber-400/30'
                              : 'bg-rose-500/15 text-rose-300 border-rose-400/30'
                        }`}
                      >
                        {item.score}/{item.totalQuestions}
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold text-white">{pct}% Accuracy</span>
                          {item.autoSubmitted && (
                            <span className="rounded-md bg-amber-500/15 border border-amber-400/30 px-2 py-0.5 text-[10px] font-mono uppercase text-amber-200">
                              Auto-Submitted
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-400 mt-0.5">
                          {formatDate(item.submittedAt)} · Time taken:{' '}
                          <span className="font-mono text-slate-300">
                            {formatDuration(item.timeTakenSeconds)}
                          </span>
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => navigate(`/result/${item.id}`)}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs sm:text-sm font-semibold text-cyan-200 hover:bg-cyan-500/15 hover:border-cyan-400/40 transition"
                    >
                      <Eye className="w-4 h-4" />
                      View Review
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
