export default function InfinityLogo({ className = 'w-9 h-9', animate = false }) {
  return (
    <svg viewBox="0 0 120 64" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="infGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#22d3ee" />
          <stop offset="50%" stopColor="#818cf8" />
          <stop offset="100%" stopColor="#c084fc" />
        </linearGradient>
        <filter id="infGlow" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="3.5" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      <path
        d="M32 14C19.8 14 10 22.1 10 32C10 41.9 19.8 50 32 50C49 50 71 14 88 14C100.2 14 110 22.1 110 32C110 41.9 100.2 50 88 50C71 50 49 14 32 14Z"
        stroke="url(#infGrad)"
        strokeWidth="7.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        filter="url(#infGlow)"
        className={animate ? 'infinity-stroke' : ''}
      />
    </svg>
  );
}
