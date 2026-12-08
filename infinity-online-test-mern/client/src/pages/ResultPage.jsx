import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Clock3, MinusCircle, XCircle } from 'lucide-react';
import { apiRequest } from '../api/client';
import Navbar from '../components/Navbar';
import RadialScoreRing from '../components/RadialScoreRing';

const OPTION_LABELS = ['A', 'B', 'C', 'D'];

export default function ResultPage() {
  const { id } = useParams();
  const [result, setResult] = useState(null);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest(`/attempts/${id}/result`)
      .then((data) => setResult(data.result))
      .catch((err) => setError(err.message || 'Unable to load result.'))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#050814] text-slate-300">
        <Navbar />
        <div className="py-20 text-center font-mono text-sm">Computing answer forensics...</div>
      </div>
    );
  }

  if (error || !result) {
    return (
      <div className="min-h-screen bg-[#050814] text-slate-200">
        <Navbar />
        <div className="mx-auto max-w-2xl px-4 py-16 text-center space-y-4">
          <p className="text-rose-300">{error || 'Result not found.'}</p>
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-4 py-2 text-sm font-bold text-slate-950"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  const pct = Math.round((result.score / result.totalQuestions) * 100);
  const mins = Math.floor(result.timeTakenSeconds / 60);
  const secs = result.timeTakenSeconds % 60;
  const avgSecPerQ = Math.round(result.timeTakenSeconds / Math.max(1, result.totalQuestions));
  const ringTone = pct >= 70 ? 'emerald' : pct >= 40 ? 'amber' : 'rose';

  const visibleItems = result.breakdown.filter((q) => {
    if (filter === 'correct') return q.isCorrect;
    if (filter === 'wrong') return q.selectedOption !== null && !q.isCorrect;
    if (filter === 'skipped') return q.selectedOption === null;
    return true;
  });

  return (
    <div className="min-h-screen bg-[#050814] text-slate-100">
      <Navbar />

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 space-y-6">
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-cyan-300 hover:text-cyan-200"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Dashboard
        </Link>

        <section className="glass-panel rounded-3xl p-6 sm:p-8 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
          <div className="md:col-span-6 flex items-center gap-6">
            <RadialScoreRing
              percentage={pct}
              size={128}
              strokeWidth={10}
              label={`${pct}%`}
              sublabel={`${result.score}/${result.totalQuestions}`}
              tone={ringTone}
            />
            <div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-white">
                {pct >= 80
                  ? 'Precision Mastery'
                  : pct >= 50
                    ? 'Strong Foundation'
                    : 'Room to Level Up'}
              </h1>
              <p className="text-xs sm:text-sm text-slate-400 mt-1 flex items-center gap-1.5">
                <Clock3 className="w-4 h-4 text-cyan-300" />
                {mins}m {String(secs).padStart(2, '0')}s total · ~{avgSecPerQ}s / question
              </p>
              {result.autoSubmitted && (
                <span className="mt-2 inline-block rounded-md border border-amber-400/30 bg-amber-500/15 px-2 py-0.5 text-[10px] font-mono uppercase text-amber-200">
                  Auto-Submitted on Timeout
                </span>
              )}
            </div>
          </div>

          <div className="md:col-span-6 grid grid-cols-3 gap-3">
            <div className="rounded-2xl border border-emerald-400/25 bg-emerald-500/10 p-3.5 text-center">
              <CheckCircle2 className="w-5 h-5 text-emerald-300 mx-auto mb-1" />
              <span className="block font-mono text-xl font-extrabold text-emerald-200">
                {result.correctCount}
              </span>
              <span className="text-xs text-slate-300">Correct</span>
            </div>
            <div className="rounded-2xl border border-rose-400/25 bg-rose-500/10 p-3.5 text-center">
              <XCircle className="w-5 h-5 text-rose-300 mx-auto mb-1" />
              <span className="block font-mono text-xl font-extrabold text-rose-200">
                {result.wrongCount}
              </span>
              <span className="text-xs text-slate-300">Wrong</span>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/5 p-3.5 text-center">
              <MinusCircle className="w-5 h-5 text-slate-400 mx-auto mb-1" />
              <span className="block font-mono text-xl font-extrabold text-slate-200">
                {result.unansweredCount}
              </span>
              <span className="text-xs text-slate-400">Skipped</span>
            </div>
          </div>
        </section>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-white">Answer Forensics</h2>
          <div className="flex flex-wrap gap-1.5 rounded-2xl border border-white/10 bg-white/[0.03] p-1">
            {[
              { id: 'all', label: `All (${result.totalQuestions})` },
              { id: 'correct', label: `Correct (${result.correctCount})` },
              { id: 'wrong', label: `Wrong (${result.wrongCount})` },
              { id: 'skipped', label: `Skipped (${result.unansweredCount})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                  filter === tab.id
                    ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/30'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <section className="space-y-4">
          {visibleItems.map((q) => {
            const originalIndex = result.breakdown.findIndex((b) => b.questionId === q.questionId);
            return (
              <div key={q.questionId} className="glass-panel rounded-3xl p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <span className="font-mono text-xs font-bold text-cyan-300">
                    Question {originalIndex + 1}
                  </span>
                  {q.selectedOption === null ? (
                    <span className="rounded-full border border-white/15 bg-white/5 px-2.5 py-0.5 text-xs text-slate-300">
                      Unanswered
                    </span>
                  ) : q.isCorrect ? (
                    <span className="rounded-full border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-0.5 text-xs font-semibold text-emerald-200">
                      Correct
                    </span>
                  ) : (
                    <span className="rounded-full border border-rose-400/40 bg-rose-500/15 px-2.5 py-0.5 text-xs font-semibold text-rose-200">
                      Incorrect
                    </span>
                  )}
                </div>

                <p className="text-sm sm:text-base font-semibold text-white mb-4">{q.text}</p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {q.options.map((opt, optIdx) => {
                    const isCorrectOpt = optIdx === q.correctOption;
                    const isChosen = optIdx === q.selectedOption;

                    let style = 'border-white/10 bg-white/[0.02] text-slate-300';
                    if (isCorrectOpt) {
                      style = 'border-emerald-400/50 bg-emerald-500/15 text-emerald-100';
                    } else if (isChosen && !isCorrectOpt) {
                      style = 'border-rose-400/50 bg-rose-500/15 text-rose-100';
                    }

                    return (
                      <div
                        key={optIdx}
                        className={`flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-xs sm:text-sm ${style}`}
                      >
                        <span>
                          <strong className="font-mono mr-2">{OPTION_LABELS[optIdx]}.</strong>
                          {opt}
                        </span>
                        {isCorrectOpt && (
                          <span className="text-[10px] font-mono uppercase text-emerald-300 shrink-0">
                            Correct
                          </span>
                        )}
                        {isChosen && !isCorrectOpt && (
                          <span className="text-[10px] font-mono uppercase text-rose-300 shrink-0">
                            Your Pick
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </section>
      </main>
    </div>
  );
}
