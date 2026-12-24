// Tiny WebAudio chimes, generated in code: no audio files, no network.
let ctx = null;
export function unlockAudio() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; } }
  if (ctx && ctx.state === 'suspended') ctx.resume();
}
function tone(freq, at, dur, gain = 0.08, type = 'sine') {
  if (!ctx) return;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(gain, ctx.currentTime + at);
  g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + at + dur);
  o.connect(g).connect(ctx.destination);
  o.start(ctx.currentTime + at); o.stop(ctx.currentTime + at + dur + 0.05);
}
export const sfx = {
  shard: () => { tone(880, 0, 0.35); tone(1318, 0.09, 0.45); },
  talk: () => tone(520, 0, 0.15, 0.05, 'triangle'),
  cart: () => { tone(196, 0, 0.2, 0.06, 'triangle'); tone(262, 0.12, 0.25, 0.06, 'triangle'); },
  win: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.16, 0.7, 0.09)),
  step: () => tone(140 + Math.random() * 40, 0, 0.06, 0.015, 'triangle'),
};
