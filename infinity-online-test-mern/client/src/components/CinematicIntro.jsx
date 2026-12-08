import { useEffect, useState } from 'react';
import InfinityLogo from './InfinityLogo';

export default function CinematicIntro({ onComplete }) {
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    const t1 = setTimeout(() => setExiting(true), 1250);
    const t2 = setTimeout(() => onComplete(), 1800);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [onComplete]);

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#040712] overflow-hidden ${
        exiting ? 'intro-fade-out' : ''
      }`}
    >
      <div className="relative flex items-center justify-center">
        <div className="absolute w-72 h-72 sm:w-96 sm:h-96 rounded-full border border-cyan-400/15 animate-spin-slow">
          <span className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-3 h-3 rounded-full bg-cyan-400 shadow-[0_0_20px_#22d3ee]" />
        </div>
        <div className="absolute w-52 h-52 sm:w-64 sm:h-64 rounded-full border border-indigo-400/20 animate-spin-reverse">
          <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full bg-violet-400 shadow-[0_0_16px_#a78bfa]" />
        </div>
        <div className="absolute w-40 h-40 rounded-full bg-cyan-500/10 blur-3xl animate-pulse" />

        <div className="relative flex flex-col items-center gap-4 px-6">
          <InfinityLogo className="w-28 h-16 sm:w-36 sm:h-20" animate />
          <div className="text-center">
            <p className="text-xs font-mono tracking-[0.35em] uppercase text-cyan-300/90">
              Infinity Classes
            </p>
            <p className="mt-1 text-[11px] text-slate-400 tracking-widest uppercase">
              Precision Assessment Engine
            </p>
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={onComplete}
        className="mt-14 text-xs font-medium text-slate-400 hover:text-cyan-300 transition-colors tracking-wider uppercase"
      >
        Skip Intro →
      </button>
    </div>
  );
}
