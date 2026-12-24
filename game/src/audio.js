// All sound is synthesized with WebAudio — no assets, no network. A slow
// two-oscillator pad under the vale, chimes for shards, a small fanfare
// when an errand closes and a deep bell for a Great Lantern.

let ctx = null, master = null, muted = false, padTimer = 0;

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
  } catch { ctx = null; }
}
export const isMuted = () => muted;
export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}

function tone(freq, dur, type = 'sine', vol = 0.16, when = 0, slide = 0) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + when;
  const osc = ctx.createOscillator(), g = ctx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g); g.connect(master);
  osc.start(t); osc.stop(t + dur + 0.05);
}

// Called once a frame; keeps a quiet chord breathing under the game.
export function ambient(dt, night) {
  if (!ctx || muted) return;
  padTimer -= dt;
  if (padTimer > 0) return;
  padTimer = 4.5;
  const base = night ? 110 : 130.81; // A2 by night, C3 by day
  tone(base, 5.2, 'triangle', 0.045);
  tone(base * 1.5, 5.2, 'sine', 0.032, 0.4);
  tone(base * 2, 4.6, 'sine', 0.02, 0.9);
}

export const sfx = {
  shard: () => { tone(1318, 0.35, 'sine', 0.14); tone(1975, 0.4, 'sine', 0.08, 0.06); },
  talk: () => tone(660, 0.16, 'triangle', 0.1, 0, 120),
  accept: () => { tone(523, 0.22, 'triangle', 0.12); tone(784, 0.3, 'triangle', 0.12, 0.1); },
  complete: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.42, 'triangle', 0.13, i * 0.11)),
  bell: () => { tone(196, 2.4, 'sine', 0.22); tone(294, 2.0, 'sine', 0.1, 0.05); tone(392, 1.6, 'sine', 0.06, 0.1); },
  mount: () => tone(392, 0.25, 'triangle', 0.11, 0, 160),
  splash: () => tone(300, 0.3, 'sine', 0.07, 0, -170),
  step: () => tone(90 + Math.random() * 30, 0.07, 'sine', 0.025),
  win: () => [392, 523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.8, 'triangle', 0.14, i * 0.16)),
};
