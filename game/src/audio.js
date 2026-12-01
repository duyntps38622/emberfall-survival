// Procedural Web Audio API sound effects (zero external files).

let ctx = null;

function ensureCtx() {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (AudioCtx) ctx = new AudioCtx();
  }
  if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

export function playTone(freq, duration = 0.09, type = 'triangle', gainVal = 0.08) {
  const c = ensureCtx();
  if (!c) return;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, c.currentTime);
  gain.gain.setValueAtTime(gainVal, c.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + duration);
  osc.connect(gain);
  gain.connect(c.destination);
  osc.start();
  osc.stop(c.currentTime + duration);
}

export const sfx = {
  chop: () => playTone(165, 0.07, 'square', 0.06),
  pickup: () => playTone(540, 0.09, 'sine', 0.07),
  craft: () => {
    playTone(420, 0.08, 'triangle', 0.07);
    setTimeout(() => playTone(630, 0.11, 'triangle', 0.07), 55);
  },
  hurt: () => playTone(110, 0.14, 'sawtooth', 0.09),
  snarl: () => playTone(92, 0.16, 'sawtooth', 0.05),
};

