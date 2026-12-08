export default function ScoreSparkline({ attempts = [] }) {
  if (attempts.length < 2) return null;

  const ordered = [...attempts].reverse().slice(-10);
  const scores = ordered.map((a) => Math.round((a.score / a.totalQuestions) * 100));

  const w = 320;
  const h = 76;
  const pad = 10;

  const points = scores.map((val, idx) => {
    const x = pad + (idx / (scores.length - 1)) * (w - pad * 2);
    const y = h - pad - (val / 100) * (h - pad * 2);
    return { x, y, val };
  });

  const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
  const areaPath = `${linePath} L ${points[points.length - 1].x} ${h - pad} L ${points[0].x} ${h - pad} Z`;

  return (
    <div className="glass-panel rounded-3xl p-5 sm:p-6">
      <div className="flex items-center justify-between mb-3">
        <div>
          <p className="text-xs font-mono uppercase tracking-wider text-cyan-300">
            Performance Trajectory
          </p>
          <p className="text-xs text-slate-400">Last {scores.length} attempts (% accuracy)</p>
        </div>
        <span className="font-mono text-xs font-bold text-emerald-300">
          Latest: {scores[scores.length - 1]}%
        </span>
      </div>

      <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-20 overflow-visible">
        <defs>
          <linearGradient id="sparkArea" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="rgba(34,211,238,0.32)" />
            <stop offset="100%" stopColor="rgba(34,211,238,0.0)" />
          </linearGradient>
        </defs>
        <path d={areaPath} fill="url(#sparkArea)" />
        <path
          d={linePath}
          fill="none"
          stroke="#22d3ee"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {points.map((p, idx) => (
          <circle
            key={idx}
            cx={p.x}
            cy={p.y}
            r="4"
            fill="#050814"
            stroke="#22d3ee"
            strokeWidth="2"
          />
        ))}
      </svg>
    </div>
  );
}
