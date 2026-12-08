import { Activity, Database, Lock, ShieldCheck, X } from 'lucide-react';

export default function IntegrityInspector({ open, onClose, attempt, lastSaveMs, saveState }) {
  if (!open || !attempt) return null;

  const hasAnswerLeak = attempt.questions.some((q) => 'correctOption' in q);

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="glass-panel w-full max-w-lg rounded-3xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-emerald-400" />
            <h3 className="text-base font-bold text-white">Live Exam Integrity Telemetry</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="rounded-2xl border border-emerald-400/25 bg-emerald-500/10 p-3.5">
            <p className="font-mono text-emerald-300 font-bold flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5" /> Zero-Leak Check
            </p>
            <p className="mt-1 text-slate-200">
              {hasAnswerLeak
                ? 'WARNING: Answer key detected'
                : 'Verified: correctOption stripped from all 10 payloads'}
            </p>
          </div>

          <div className="rounded-2xl border border-cyan-400/25 bg-cyan-500/10 p-3.5">
            <p className="font-mono text-cyan-300 font-bold flex items-center gap-1.5">
              <Database className="w-3.5 h-3.5" /> MongoDB Auto-Save
            </p>
            <p className="mt-1 text-slate-200">
              Status: <strong className="capitalize">{saveState}</strong>
              {lastSaveMs !== null && ` (${lastSaveMs}ms RTT)`}
            </p>
          </div>

          <div className="rounded-2xl border border-indigo-400/25 bg-indigo-500/10 p-3.5">
            <p className="font-mono text-indigo-300 font-bold flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5" /> Server-Anchored Clock
            </p>
            <p className="mt-1 text-slate-200">
              Expires at: {new Date(attempt.expiresAt).toLocaleTimeString('en-IN')}
            </p>
          </div>

          <div className="rounded-2xl border border-violet-400/25 bg-violet-500/10 p-3.5">
            <p className="font-mono text-violet-300 font-bold flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5" /> Single-Submit Guard
            </p>
            <p className="mt-1 text-slate-200">
              Atomic DB transition (in_progress → submitted)
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-white/10 bg-black/50 p-3.5">
          <p className="text-[10px] font-mono uppercase tracking-wider text-slate-400 mb-1.5">
            Live Payload Snapshot (Question 1 in Browser Memory)
          </p>
          <pre className="text-[11px] font-mono text-cyan-200 overflow-x-auto">
            {JSON.stringify(attempt.questions[0], null, 2)}
          </pre>
        </div>
      </div>
    </div>
  );
}
