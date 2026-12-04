// Acting toolkit for the cartoon cards: keyframes with easing, springs (overshoot + settle), hops with squash/stretch,
// a walk cycle whose feet stay planted, idle life (breathing, sway, blinks). Times in seconds.
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, k) => (Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * k) : a + (b - a) * k);
export const E = {
  lin: (t) => t,
  in: (t) => t * t * t,
  out: (t) => 1 - Math.pow(1 - t, 3),
  io: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  back: (t) => { const c1 = 2.2, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); },   // overshoot, settle
  snap: (t) => 1 - Math.pow(1 - t, 6),                                                                          // very fast start (hits)
  hold: (t) => (t < 1 ? 0 : 1),
};
// keyframes [[t, value, ease], ...]: value at time t; the ease is how the motion arrives at that key
export function K(t, keys) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) { const [t1, v1, e] = keys[i]; if (t <= t1) { const [t0, v0] = keys[i - 1]; return lerp(v0, v1, (E[e || 'io'])((t - t0) / (t1 - t0))); } }
  return keys[keys.length - 1][1];
}
// damped spring answer to a step at t0: 0 -> 1 with overshoot (follow-through, settles)
export function spring(t, t0, f = 3.2, z = 0.32) { if (t <= t0) return 0; const x = t - t0, w = 2 * Math.PI * f, wd = w * Math.sqrt(1 - z * z); return 1 - Math.exp(-z * w * x) * (Math.cos(wd * x) + (z * w / wd) * Math.sin(wd * x)); }
// decaying wobble after an impact at t0 (for lag on caps, heads, a rocking tank)
export const wobble = (t, t0, amp = 1, f = 3, d = 5) => (t <= t0 ? 0 : amp * Math.exp(-(t - t0) * d) * Math.sin((t - t0) * f * 2 * Math.PI));
// a hop: squash before take-off, stretch in the air, squash on landing then wobble. h in metres. returns { y, sq, air }
export function hop(t, t0, o = {}) {
  const pre = o.pre ?? 0.12, dur = o.dur ?? 0.45, h = o.h ?? 0.3, land = t0 + dur;
  if (t > t0 - pre && t < t0) { const k = (t - (t0 - pre)) / pre; return { y: 0, sq: 1 - 0.2 * Math.sin(Math.PI * 0.5 * k), crouch: 60 * Math.sin(Math.PI * 0.5 * k), air: 0 }; }
  if (t >= t0 && t < land) { const k = (t - t0) / dur; return { y: h * 4 * k * (1 - k), sq: k < 0.5 ? 1.14 - 0.1 * k : 1.04, crouch: 0, air: 1, k }; }
  if (t >= land && t < land + 0.6) { const k = t - land; return { y: 0, sq: 1 - 0.24 * Math.exp(-k * 9) * Math.cos(k * 26), crouch: 70 * Math.exp(-k * 10), air: 0 }; }
  return { y: 0, sq: 1, crouch: 0, air: 0 };
}
// walking with planted feet for a card moving across the screen. dist = metres walked so far, dir = +1 right / -1 left on screen
// returns feet [[dx, lift], [dx, lift]] (design units), bob (m), lean (deg), arm swing phase
const UNITS = 581;   // design units per metre on the 1.72 m card
export function walkCycle(dist, dir = 1, stride = 0.36, moving = 1) {
  const ph = (dist / stride) % 2, S = stride * UNITS * 0.55, f = [];
  for (const off of [0, 1]) { const p = (ph + off) % 2;   // 0..1 stance (foot planted, slides back), 1..2 swing (lifts, travels forward)
    if (p < 1) f.push([dir * S * (0.5 - p) * moving, 0]); else { const k = p - 1; f.push([dir * S * (-0.5 + k) * moving, 42 * Math.sin(Math.PI * k) * moving]); } }
  return { feet: f, bob: 0.03 * Math.abs(Math.cos(Math.PI * ph)) * moving, lean: 4 * dir * moving, swing: Math.sin(Math.PI * ph) * moving };
}
// breathing / sway / head drift so nobody is ever frozen
export const idle = (t, seed = 0, a = 1) => ({ sq: 1 + 0.014 * a * Math.sin(t * 3.3 + seed), head: 2.4 * a * Math.sin(t * 1.6 + seed * 2), lean: 0.9 * a * Math.sin(t * 1.2 + seed), capLag: 2 * a * Math.sin(t * 1.6 + seed * 2 - 0.6) });
export const blinkAt = (t, times) => (times.some((b) => t > b && t < b + 0.1) ? 1 : 0);
