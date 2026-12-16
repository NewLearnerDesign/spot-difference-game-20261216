// Tiny WebAudio chimes, made in code — no sound files, no network.
let ctx = null;
function ensure() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); }
    catch { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, at, dur, type = 'sine', gain = 0.12) {
  const ac = ensure();
  if (!ac) return;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  g.gain.setValueAtTime(gain, ac.currentTime + at);
  g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + at + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(ac.currentTime + at);
  osc.stop(ac.currentTime + at + dur + 0.02);
}
export const sfx = {
  found(chain) { tone(660 + chain * 110, 0, 0.18); tone(990 + chain * 110, 0.07, 0.22); },
  wrong() { tone(160, 0, 0.2, 'square', 0.06); },
  hint() { tone(1320, 0, 0.3, 'sine', 0.08); },
  won() { [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.12, 0.35)); },
  lost() { [392, 330, 262].forEach((f, i) => tone(f, i * 0.16, 0.35, 'triangle')); },
};
