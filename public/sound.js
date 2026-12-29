let ac;
export const unlock = () => { try { ac ??= new AudioContext(); ac.resume(); } catch { /* sem som */ } };
function tone(f0, f1, dur, { type = 'sine', vol = 0.12, at = 0 } = {}) {
  if (!ac) return;
  const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(ac.destination); o.start(t); o.stop(t + dur);
}
export const sound = {
  fly: () => tone(280, 900, 0.45, { type: 'triangle' }),
  mine: () => [523, 659, 784].forEach((f, i) => tone(f, f, 0.22, { at: 0.35 + i * 0.11 })),
  tick: () => tone(700, 620, 0.09, { vol: 0.07 }),
  bye: () => [784, 659, 523, 659].forEach((f, i) => tone(f, f * 0.98, 0.26, { at: i * 0.16, type: 'triangle', vol: 0.09 })),
  pop: () => tone(420, 760, 0.1),
};
