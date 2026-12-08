let audioCtx = null;

function getCtx() {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;
    audioCtx = new AudioContextClass();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function isSoundEnabled() {
  return localStorage.getItem('infinity_sound') !== 'off';
}

export function toggleSound() {
  const next = !isSoundEnabled();
  localStorage.setItem('infinity_sound', next ? 'on' : 'off');
  if (next) playTone('select');
  return next;
}

export function playTone(type = 'select') {
  if (!isSoundEnabled()) return;
  const ctx = getCtx();
  if (!ctx) return;

  const now = ctx.currentTime;
  const presets = {
    select: [{ f: 520, d: 0.06, g: 0.04 }],
    navigate: [{ f: 390, d: 0.045, g: 0.03 }],
    flag: [{ f: 680, d: 0.07, g: 0.035 }],
    submit: [
      { f: 523.25, d: 0.1, g: 0.045, delay: 0 },
      { f: 659.25, d: 0.12, g: 0.045, delay: 0.07 },
      { f: 783.99, d: 0.18, g: 0.05, delay: 0.14 },
    ],
  };

  const notes = presets[type] || presets.select;
  notes.forEach(({ f, d, g, delay = 0 }) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(f, now + delay);
    gain.gain.setValueAtTime(0.0001, now + delay);
    gain.gain.exponentialRampToValueAtTime(g, now + delay + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + delay + d);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + delay);
    osc.stop(now + delay + d + 0.02);
  });
}
