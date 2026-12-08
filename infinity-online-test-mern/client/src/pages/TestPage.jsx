import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Flag,
  Grid2x2,
  Keyboard,
  Send,
  ShieldCheck,
  X,
} from 'lucide-react';
import { apiRequest } from '../api/client';
import { playTone } from '../utils/soundEngine';
import IntegrityInspector from '../components/IntegrityInspector';

const OPTION_LABELS = ['A', 'B', 'C', 'D'];

export default function TestPage() {
  const location = useLocation();
  const navigate = useNavigate();

  const [attempt, setAttempt] = useState(location.state?.initialAttempt || null);
  const [answers, setAnswers] = useState(
    () => location.state?.initialAttempt?.selectedAnswers || {}
  );
  const [flagged, setFlagged] = useState(() => {
    const id = location.state?.initialAttempt?.id;
    if (!id) return {};
    try {
      return JSON.parse(sessionStorage.getItem(`flags_${id}`) || '{}');
    } catch {
      return {};
    }
  });
  const [currentIdx, setCurrentIdx] = useState(0);
  const [remainingMs, setRemainingMs] = useState(
    location.state?.initialAttempt?.remainingMs ?? 0
  );
  const [loading, setLoading] = useState(!location.state?.initialAttempt);
  const [submitting, setSubmitting] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [showMobileNav, setShowMobileNav] = useState(false);
  const [showIntegrity, setShowIntegrity] = useState(false);
  const [saveState, setSaveState] = useState('synced');
  const [lastSaveMs, setLastSaveMs] = useState(null);
  const [error, setError] = useState('');

  const deadlineRef = useRef(
    location.state?.initialAttempt
      ? Date.now() + location.state.initialAttempt.remainingMs
      : 0
  );
  const answersRef = useRef(answers);
  const submittedRef = useRef(false);

  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);

  // Hydrate on refresh or browser reopen
  useEffect(() => {
    if (attempt) {
      const savedIdx = Number(sessionStorage.getItem(`idx_${attempt.id}`) || 0);
      if (savedIdx >= 0 && savedIdx < attempt.questions.length) setCurrentIdx(savedIdx);
      return;
    }

    async function hydrate() {
      try {
        const res = await apiRequest('/attempts/active');
        if (res.autoSubmittedAttemptId) {
          navigate(`/result/${res.autoSubmittedAttemptId}`, { replace: true });
          return;
        }
        if (!res.activeAttempt) {
          navigate('/dashboard', { replace: true });
          return;
        }
        const active = res.activeAttempt;
        deadlineRef.current = Date.now() + active.remainingMs;
        setAttempt(active);
        setAnswers(active.selectedAnswers || {});
        setRemainingMs(active.remainingMs);
        try {
          setFlagged(JSON.parse(sessionStorage.getItem(`flags_${active.id}`) || '{}'));
        } catch {
          setFlagged({});
        }
        const savedIdx = Number(sessionStorage.getItem(`idx_${active.id}`) || 0);
        if (savedIdx >= 0 && savedIdx < active.questions.length) setCurrentIdx(savedIdx);
      } catch (err) {
        setError(err.message || 'Could not load active test.');
      } finally {
        setLoading(false);
      }
    }
    hydrate();
  }, [attempt, navigate]);

  const handleSubmit = useCallback(
    async (isAuto = false) => {
      if (!attempt || submittedRef.current) return;
      submittedRef.current = true;
      setSubmitting(true);
      setShowConfirm(false);
      setError('');

      try {
        await apiRequest(`/attempts/${attempt.id}/submit`, {
          method: 'POST',
          body: JSON.stringify({
            answers: answersRef.current,
            autoSubmit: isAuto,
          }),
        });
        playTone('submit');
        sessionStorage.removeItem(`idx_${attempt.id}`);
        sessionStorage.removeItem(`flags_${attempt.id}`);
        navigate(`/result/${attempt.id}`, { replace: true });
      } catch (err) {
        if (err.status === 409) {
          navigate(`/result/${attempt.id}`, { replace: true });
          return;
        }
        submittedRef.current = false;
        setSubmitting(false);
        setError(err.message || 'Failed to submit test. Please try again.');
      }
    },
    [attempt, navigate]
  );

  useEffect(() => {
    if (!attempt) return;
    const tick = setInterval(() => {
      const left = Math.max(0, deadlineRef.current - Date.now());
      setRemainingMs(left);
      if (left <= 0) {
        clearInterval(tick);
        handleSubmit(true);
      }
    }, 250);
    return () => clearInterval(tick);
  }, [attempt, handleSubmit]);

  useEffect(() => {
    if (attempt) sessionStorage.setItem(`idx_${attempt.id}`, String(currentIdx));
  }, [attempt, currentIdx]);

  const selectOption = useCallback(
    async (questionId, optionIdx) => {
      if (!attempt || submitting) return;
      playTone('select');

      setAnswers((prev) => {
        const next = { ...prev };
        if (optionIdx === null) delete next[questionId];
        else next[questionId] = optionIdx;
        return next;
      });

      setSaveState('saving...');
      const t0 = performance.now();
      try {
        const res = await apiRequest(`/attempts/${attempt.id}/answer`, {
          method: 'PATCH',
          body: JSON.stringify({ questionId, selectedOption: optionIdx }),
        });
        setLastSaveMs(Math.round(performance.now() - t0));
        setSaveState('saved');
        if (typeof res.remainingMs === 'number') {
          deadlineRef.current = Date.now() + res.remainingMs;
        }
      } catch (err) {
        setSaveState('retry needed');
        if (err.status === 410 && err.data?.attemptId) {
          navigate(`/result/${err.data.attemptId}`, { replace: true });
        } else if (err.status === 409) {
          navigate(`/result/${attempt.id}`, { replace: true });
        }
      }
    },
    [attempt, submitting, navigate]
  );

  const toggleFlag = useCallback(
    (questionId) => {
      if (!attempt) return;
      playTone('flag');
      setFlagged((prev) => {
        const next = { ...prev };
        if (next[questionId]) delete next[questionId];
        else next[questionId] = true;
        sessionStorage.setItem(`flags_${attempt.id}`, JSON.stringify(next));
        return next;
      });
    },
    [attempt]
  );

  useEffect(() => {
    if (!attempt || showConfirm || showIntegrity) return;
    const question = attempt.questions[currentIdx];

    function onKeyDown(e) {
      if (['INPUT', 'TEXTAREA'].includes(e.target?.tagName)) return;
      const key = e.key.toLowerCase();
      if (key === 'arrowright') {
        playTone('navigate');
        setCurrentIdx((i) => Math.min(attempt.questions.length - 1, i + 1));
      } else if (key === 'arrowleft') {
        playTone('navigate');
        setCurrentIdx((i) => Math.max(0, i - 1));
      } else if (key === 'f') {
        toggleFlag(question.id);
      } else if (['1', '2', '3', '4'].includes(key)) {
        selectOption(question.id, Number(key) - 1);
      } else if (['a', 'b', 'c', 'd'].includes(key)) {
        selectOption(question.id, key.charCodeAt(0) - 97);
      }
    }

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [attempt, currentIdx, showConfirm, showIntegrity, selectOption, toggleFlag]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#050814] flex items-center justify-center text-slate-300 font-mono text-sm">
        Syncing server-authoritative exam session...
      </div>
    );
  }

  if (!attempt) {
    return (
      <div className="min-h-screen bg-[#050814] flex flex-col items-center justify-center gap-4 text-slate-300 px-4">
        <p>{error || 'No active test found.'}</p>
        <button
          type="button"
          onClick={() => navigate('/dashboard')}
          className="rounded-xl bg-cyan-500 px-4 py-2 text-sm font-bold text-slate-950"
        >
          Back to Dashboard
        </button>
      </div>
    );
  }

  const question = attempt.questions[currentIdx];
  const answeredCount = Object.keys(answers).length;
  const flaggedCount = Object.keys(flagged).length;
  const totalCount = attempt.questions.length;
  const unansweredCount = totalCount - answeredCount;
  const currentSelected = answers[question.id];
  const isCurrentFlagged = Boolean(flagged[question.id]);

  const totalSec = Math.ceil(remainingMs / 1000);
  const mins = String(Math.floor(totalSec / 60)).padStart(2, '0');
  const secs = String(totalSec % 60).padStart(2, '0');
  const timerPct = Math.min(100, (remainingMs / (10 * 60 * 1000)) * 100);
  const timerUrgent = totalSec <= 60;
  const timerWarning = totalSec > 60 && totalSec <= 180;

  return (
    <div className="min-h-screen bg-[#050814] text-slate-100 flex flex-col">
      {/* Sticky Precision Exam Header */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#050814]/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6 gap-2 sm:gap-3">
          <div className="flex items-center gap-3">
            <div>
              <p className="text-xs font-mono uppercase tracking-wider text-cyan-300">
                Q{String(currentIdx + 1).padStart(2, '0')} / {totalCount}
              </p>
              <p className="text-[11px] text-slate-400 hidden sm:flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                {saveState === 'saved' && lastSaveMs !== null
                  ? `Saved to DB · ${lastSaveMs}ms`
                  : saveState}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowIntegrity(true)}
              className="hidden md:inline-flex items-center gap-1.5 rounded-full border border-emerald-400/25 bg-emerald-500/10 px-3 py-1 text-[11px] font-mono text-emerald-200 hover:bg-emerald-500/20 transition"
              title="Inspect live zero-leak & server-sync telemetry"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              Zero-Leak Active
            </button>
          </div>

          <div
            className={`inline-flex items-center gap-2.5 rounded-2xl border px-3.5 sm:px-4 py-1.5 font-mono text-base sm:text-lg font-extrabold transition ${
              timerUrgent
                ? 'border-rose-400/60 bg-rose-500/20 text-rose-200 animate-pulse'
                : timerWarning
                  ? 'border-amber-400/50 bg-amber-500/15 text-amber-200'
                  : 'border-cyan-400/40 bg-cyan-500/10 text-cyan-200'
            }`}
          >
            <Clock3 className="w-4 h-4 sm:w-5 sm:h-5" />
            <span>
              {mins}:{secs}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowMobileNav((v) => !v)}
              className="lg:hidden inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-200"
            >
              <Grid2x2 className="w-4 h-4 text-cyan-300" />
              <span>
                {answeredCount}/{totalCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setShowConfirm(true)}
              disabled={submitting}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-400 px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-bold text-slate-950 hover:brightness-110 disabled:opacity-60 transition"
            >
              <Send className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span>Submit</span>
            </button>
          </div>
        </div>

        <div className="h-1 w-full bg-white/5">
          <div
            className={`h-full transition-all duration-300 ${
              timerUrgent
                ? 'bg-rose-400'
                : timerWarning
                  ? 'bg-amber-400'
                  : 'bg-gradient-to-r from-cyan-400 to-indigo-400'
            }`}
            style={{ width: `${timerPct}%` }}
          />
        </div>
      </header>

      {/* Mobile Collapsible Palette */}
      {showMobileNav && (
        <div className="lg:hidden border-b border-white/10 bg-[#0b1124] px-4 py-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono uppercase tracking-wider text-slate-300">
              {answeredCount} Answered · {unansweredCount} Left · {flaggedCount} Flagged
            </span>
            <button
              type="button"
              onClick={() => setShowMobileNav(false)}
              className="text-slate-400 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-5 gap-2">
            {attempt.questions.map((q, idx) => {
              const isAnswered = answers[q.id] !== undefined;
              const isFlagged = Boolean(flagged[q.id]);
              const isCurrent = idx === currentIdx;
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => {
                    playTone('navigate');
                    setCurrentIdx(idx);
                    setShowMobileNav(false);
                  }}
                  className={`relative h-10 rounded-xl font-mono text-sm font-bold border transition ${
                    isCurrent
                      ? 'border-cyan-300 bg-cyan-500/25 text-white ring-2 ring-cyan-400/40'
                      : isAnswered
                        ? 'border-emerald-400/40 bg-emerald-500/20 text-emerald-200'
                        : 'border-white/10 bg-white/5 text-slate-400'
                  }`}
                >
                  {idx + 1}
                  {isFlagged && (
                    <span className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full bg-amber-400" />
                  )}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={() => {
              setShowMobileNav(false);
              setShowIntegrity(true);
            }}
            className="w-full rounded-xl border border-emerald-400/25 bg-emerald-500/10 py-2 text-xs font-mono text-emerald-200"
          >
            Inspect Zero-Leak Telemetry
          </button>
        </div>
      )}

      {/* Main Workspace */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:py-8">
        {error && (
          <div className="mb-4 rounded-xl border border-rose-500/40 bg-rose-500/15 p-3.5 text-sm text-rose-200">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <section
            key={question.id}
            className="lg:col-span-8 glass-panel rounded-3xl p-5 sm:p-8 transition-all"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
              <span className="rounded-lg bg-cyan-500/15 border border-cyan-400/30 px-2.5 py-1 font-mono text-xs font-bold text-cyan-200">
                QUESTION {String(currentIdx + 1).padStart(2, '0')}
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => toggleFlag(question.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                    isCurrentFlagged
                      ? 'border-amber-400/50 bg-amber-500/15 text-amber-200'
                      : 'border-white/10 bg-white/5 text-slate-400 hover:text-amber-200'
                  }`}
                >
                  <Flag className="w-3.5 h-3.5" />
                  {isCurrentFlagged ? 'Flagged' : 'Flag'}
                </button>

                {currentSelected !== undefined && (
                  <button
                    type="button"
                    onClick={() => selectOption(question.id, null)}
                    className="rounded-lg border border-white/10 px-2.5 py-1 text-xs text-slate-400 hover:border-rose-400/40 hover:text-rose-300 transition"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>

            <h1 className="text-lg sm:text-xl font-bold text-white leading-relaxed">
              {question.text}
            </h1>

            <div className="mt-6 space-y-3">
              {question.options.map((optText, optIdx) => {
                const selected = currentSelected === optIdx;
                return (
                  <button
                    key={optIdx}
                    type="button"
                    onClick={() => selectOption(question.id, optIdx)}
                    className={`group w-full flex items-center gap-3.5 rounded-2xl border p-4 text-left transition-all active:scale-[0.995] ${
                      selected
                        ? 'border-cyan-400 bg-cyan-500/15 text-white shadow-[0_0_28px_rgba(34,211,238,0.18)]'
                        : 'border-white/10 bg-white/[0.03] text-slate-200 hover:border-white/25 hover:bg-white/[0.06]'
                    }`}
                  >
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl font-mono text-xs font-bold border transition ${
                        selected
                          ? 'border-cyan-300 bg-cyan-400 text-slate-950'
                          : 'border-white/15 bg-black/30 text-slate-300 group-hover:border-cyan-400/40'
                      }`}
                    >
                      {OPTION_LABELS[optIdx]}
                    </span>
                    <span className="flex-1 text-sm sm:text-base leading-snug">{optText}</span>
                    {selected && <CheckCircle2 className="w-5 h-5 text-cyan-300 shrink-0" />}
                  </button>
                );
              })}
            </div>

            <div className="mt-8 flex items-center justify-between gap-3 border-t border-white/10 pt-5">
              <button
                type="button"
                disabled={currentIdx === 0}
                onClick={() => {
                  playTone('navigate');
                  setCurrentIdx((i) => Math.max(0, i - 1));
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-semibold text-slate-200 hover:bg-white/10 disabled:opacity-40 transition"
              >
                <ChevronLeft className="w-4 h-4" />
                Previous
              </button>

              <span className="hidden md:inline-flex items-center gap-1.5 text-[11px] font-mono text-slate-500">
                <Keyboard className="w-3.5 h-3.5" />
                Keys: A–D select · ←/→ nav · F flag
              </span>

              {currentIdx < totalCount - 1 ? (
                <button
                  type="button"
                  onClick={() => {
                    playTone('navigate');
                    setCurrentIdx((i) => Math.min(totalCount - 1, i + 1));
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-500 px-5 py-2.5 text-sm font-bold text-white hover:brightness-110 transition"
                >
                  Next
                  <ChevronRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowConfirm(true)}
                  disabled={submitting}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-400 px-5 py-2.5 text-sm font-bold text-slate-950 hover:brightness-110 transition"
                >
                  Finish & Submit
                  <Send className="w-4 h-4" />
                </button>
              )}
            </div>
          </section>

          <aside className="hidden lg:block lg:col-span-4 glass-panel rounded-3xl p-6 sticky top-24">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-300">
              Question Navigator
            </h2>

            <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
              <div className="rounded-xl border border-emerald-400/25 bg-emerald-500/10 p-2.5">
                <span className="block text-emerald-300 font-mono text-lg font-extrabold">
                  {answeredCount}
                </span>
                <span className="text-slate-300 text-[11px]">Answered</span>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/5 p-2.5">
                <span className="block text-slate-200 font-mono text-lg font-extrabold">
                  {unansweredCount}
                </span>
                <span className="text-slate-400 text-[11px]">Left</span>
              </div>
              <div className="rounded-xl border border-amber-400/25 bg-amber-500/10 p-2.5">
                <span className="block text-amber-300 font-mono text-lg font-extrabold">
                  {flaggedCount}
                </span>
                <span className="text-slate-300 text-[11px]">Flagged</span>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-5 gap-2">
              {attempt.questions.map((q, idx) => {
                const isAnswered = answers[q.id] !== undefined;
                const isFlagged = Boolean(flagged[q.id]);
                const isCurrent = idx === currentIdx;
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => {
                      playTone('navigate');
                      setCurrentIdx(idx);
                    }}
                    className={`relative h-11 rounded-xl font-mono text-sm font-bold border transition ${
                      isCurrent
                        ? 'border-cyan-300 bg-cyan-500/25 text-white ring-2 ring-cyan-400/40'
                        : isAnswered
                          ? 'border-emerald-400/40 bg-emerald-500/20 text-emerald-200 hover:bg-emerald-500/30'
                          : 'border-white/10 bg-white/5 text-slate-400 hover:bg-white/10'
                    }`}
                  >
                    {idx + 1}
                    {isFlagged && (
                      <span className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full bg-amber-400 ring-2 ring-[#050814]" />
                    )}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setShowConfirm(true)}
              disabled={submitting}
              className="mt-6 w-full rounded-2xl bg-gradient-to-r from-emerald-400 to-cyan-400 py-3 text-sm font-bold text-slate-950 hover:brightness-110 disabled:opacity-60 transition"
            >
              Submit Assessment
            </button>
          </aside>
        </div>
      </main>

      {showConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="glass-panel w-full max-w-md rounded-3xl p-6">
            <h3 className="text-lg font-bold text-white">Lock & Submit Assessment?</h3>
            <p className="mt-2 text-sm text-slate-300">
              Answered <strong className="text-emerald-300">{answeredCount}</strong> /{' '}
              <strong>{totalCount}</strong>
              {flaggedCount > 0 && (
                <span className="text-amber-300"> · {flaggedCount} flagged for review</span>
              )}
              .
            </p>
            <p className="mt-1.5 text-xs text-slate-400">
              Your score is calculated exclusively on the server and this attempt cannot be
              resubmitted.
            </p>
            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowConfirm(false)}
                className="rounded-xl border border-white/15 px-4 py-2.5 text-sm font-semibold text-slate-300 hover:bg-white/5"
              >
                Keep Reviewing
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleSubmit(false)}
                className="rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-400 px-5 py-2.5 text-sm font-bold text-slate-950 hover:brightness-110 disabled:opacity-60"
              >
                {submitting ? 'Grading...' : 'Confirm Submit'}
              </button>
            </div>
          </div>
        </div>
      )}

      <IntegrityInspector
        open={showIntegrity}
        onClose={() => setShowIntegrity(false)}
        attempt={attempt}
        lastSaveMs={lastSaveMs}
        saveState={saveState}
      />
    </div>
  );
}
