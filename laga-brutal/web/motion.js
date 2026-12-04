// motion.js - how rig-v2 characters move. Every function is a pure function of time, so any frame can be
// rendered on its own (sheets, previews and coverage cuts jump around the timeline).
//  - walk(): footsteps are planned on the floor, so planted feet never slide; the hips bob, the body leans,
//    arms swing against the legs, the character turns into the walk and out of it, the head leads the turn.
//  - key()/ease: pose changes with anticipation and overshoot (back easing), follow-through via lag().
//  - eyes(): darting gaze with holds, natural blinks. noise(): smooth idle motion instead of repeating sine waves.
//  - ARM: tested arm poses (side s = +1 is the arm on the screen-right when the character faces the camera).
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
const R2D = 180 / Math.PI;

export const ease = {
  lin: (t) => clamp(t),
  sm: (t) => { t = clamp(t); return t * t * (3 - 2 * t); },
  io: (t) => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; },
  out: (t) => 1 - Math.pow(1 - clamp(t), 3),
  in: (t) => Math.pow(clamp(t), 3),
  // anticipation (dips back first) and overshoot (passes the target, settles)
  back: (t, k = 1.3) => { t = clamp(t); const c = k * 1.525; return t < 0.5 ? (Math.pow(2 * t, 2) * ((c + 1) * 2 * t - c)) / 2 : (Math.pow(2 * t - 2, 2) * ((c + 1) * (t * 2 - 2) + c) + 2) / 2; },
  outBack: (t, k = 1.5) => { t = clamp(t); return 1 + (k + 1) * Math.pow(t - 1, 3) + k * Math.pow(t - 1, 2); },
  inBack: (t, k = 1.3) => { t = clamp(t); return (k + 1) * t * t * t - k * t * t; },
  // fast arrival with a small damped wobble (for takes and landings)
  spring: (t) => { t = clamp(t); return 1 - Math.exp(-5.5 * t) * Math.cos(9.5 * t) * (1 - t) - 0 * t; },
};

// mix anything numeric: numbers, arrays, plain objects (non-numbers are taken from b once k > 0.5)
export function mix(a, b, k) {
  if (a === undefined) return b; if (b === undefined) return a;
  if (typeof a === 'number' && typeof b === 'number') return a + (b - a) * k;
  if (Array.isArray(a) && Array.isArray(b)) return a.map((v, i) => mix(v, b[i], k));
  if (a && b && typeof a === 'object' && typeof b === 'object') { const o = {}; for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) o[key] = mix(a[key], b[key], k); return o; }
  return k < 0.5 ? a : b;
}
// keyframes: key(t, [[t0, v0], [t1, v1, easeFn?], ...]) - each key's ease shapes the move INTO that key
export function key(t, K) {
  if (t <= K[0][0]) return K[0][1];
  for (let i = 1; i < K.length; i++) if (t <= K[i][0]) { const [a, va] = K[i - 1], [b, vb, e] = K[i]; return mix(va, vb, (e || ease.io)((t - a) / (b - a))); }
  return K[K.length - 1][1];
}
// follow-through: sample a time function a little later than the main motion (t in shot units)
export const lag = (fn, t, dt) => fn(Math.max(0, t - dt));

// ---------- deterministic noise ----------
const hash = (n) => { let x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
export function noise(x, seed = 0) { // smooth value noise in -1..1
  const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f);
  return lerp(hash(i + seed * 57.3), hash(i + 1 + seed * 57.3), u) * 2 - 1;
}
export const rand = (i, seed = 0) => hash(i * 13.7 + seed * 91.3);

// ---------- eyes: saccades with holds, blinks ----------
// lf: frame, seed: actor seed, base: where the character is looking ([-1..1] x, y in head space)
export function eyes(lf, seed = 0, base = [0, 0], o = {}) {
  // gaze: hold a point 0.6-2.5 s, then dart (2 frames) to a nearby point; while listening the darts are smaller
  const spread = o.spread ?? 0.22;
  let t = 0, i = 0, start = -1e9; while (t <= lf && i < 400) { start = t; t += 18 + Math.floor(rand(i, seed) * 57); i++; }
  const k = clamp((lf - start) / 2), j = i - 1;
  const p0 = [(rand(j - 1, seed + 3) - 0.5) * 2 * spread, (rand(j - 1, seed + 5) - 0.5) * spread], p1 = [(rand(j, seed + 3) - 0.5) * 2 * spread, (rand(j, seed + 5) - 0.5) * spread];
  const gaze = [base[0] + lerp(p0[0], p1[0], k), base[1] + lerp(p0[1], p1[1], k)];
  // blink every 2-5 s (sometimes double), shape over 6 frames
  let b = 0; t = 0; i = 0;
  while (t <= lf + 6 && i < 400) { const d = lf - t; if (d >= 0 && d < 6) b = [0.45, 1, 1, 0.7, 0.35, 0.1][d]; if (rand(i, seed + 9) < 0.15 && d - 9 >= 0 && d - 9 < 6) b = Math.max(b, [0.45, 1, 1, 0.7, 0.35, 0.1][d - 9]); t += 60 + Math.floor(rand(i, seed + 7) * 90); i++; }
  return { gaze, blink: b };
}

// ---------- walking ----------
// accel - cruise - decel profile (0..1 -> 0..1), acc = fraction of the time spent speeding up / slowing down
function cruise(k, acc) {
  k = clamp(k); const a = clamp(acc, 0.01, 0.49), vmax = 1 / (1 - a);
  if (k < a) return 0.5 * vmax / a * k * k;
  if (k > 1 - a) { const r = 1 - k; return 1 - 0.5 * vmax / a * r * r; }
  return 0.5 * vmax * a + vmax * (k - a);
}
const angDiff = (a, b) => ((((b - a) % 360) + 540) % 360) - 180;
// walk from P0 to P1 ([x, z] metres) while t goes t0..t1. Returns body position/yaw plus legs in metres for the rig.
// opt: { yaw0, yaw1 (degrees, facing before / after), step (m), lift (m) }
export function walk(t, t0, t1, P0, P1, opt = {}) {
  const dx = P1[0] - P0[0], dz = P1[1] - P0[1], D = Math.max(1e-6, Math.hypot(dx, dz)), ux = dx / D, uz = dz / D;
  const pathYaw = Math.atan2(ux, uz) * R2D, raw = (t - t0) / Math.max(1e-6, t1 - t0), k = clamp(raw);
  const acc = opt.acc ?? 0.22, prog = cruise(k, acc), d = D * prog;
  const x = P0[0] + ux * d, z = P0[1] + uz * d;
  // footsteps: step i (1..n) moves one foot to i*s; a last half step brings the other foot alongside
  const s0 = opt.step ?? 0.34, n = Math.max(1, Math.round(D / s0)), s = D / n, liftH = opt.lift ?? 0.07;
  const ev = [];
  for (let i = 1; i <= n; i++) ev.push({ foot: i % 2 ? 'R' : 'L', from: i <= 2 ? 0 : (i - 2) * s, to: i * s, a: i === 1 ? 0 : (i - 1.4) * s, b: i === 1 ? 0.45 * s : (i - 0.6) * s });
  ev.push({ foot: n % 2 ? 'L' : 'R', from: n >= 2 ? (n - 1) * s : 0, to: D, a: Math.min(D * 0.999, (n - 0.55) * s), b: D });
  const legs = {}, swinging = {};
  for (const foot of ['L', 'R']) {
    let pos = 0, up = 0, pitch = 0, sw = 0, landedAt = -1e9;
    for (const e of ev) {
      if (e.foot !== foot || d < e.a) continue;
      if (d < e.b) { const v = (d - e.a) / (e.b - e.a); pos = lerp(e.from, e.to, ease.io(v)); up = Math.sin(Math.PI * v) * liftH * clamp((e.to - e.from) / s, 0.4, 1); pitch = v < 0.5 ? lerp(-22, 4, v * 2) : lerp(4, 16, (v - 0.5) * 2); sw = v; }
      else { pos = e.to; up = 0; sw = 0; landedAt = e.b; }
    }
    if (!sw) { const f = pos - d; pitch = landedAt > -1e8 && d - landedAt < 0.12 * s ? 16 * (1 - (d - landedAt) / (0.12 * s)) : -18 * clamp((-f / s - 0.3) / 0.45); }
    legs[foot] = { f: pos - d, up, pitch }; swinging[foot] = sw;
  }
  // speed 0..1 (relative to cruising) for lean and arm swing
  const vrel = k <= 0 || k >= 1 ? 0 : clamp((cruise(Math.min(1, k + 0.01), acc) - cruise(Math.max(0, k - 0.01), acc)) / 0.02 * (1 - acc));
  const arms = {};
  for (const [side, foot] of [['L', 'L'], ['R', 'R']]) { const sw = -clamp(legs[foot].f / s, -1, 1) * 24 * (0.35 + 0.65 * vrel); arms[side] = { fwd: 4 + sw, bend: 16 + Math.max(0, sw) * 0.9, out: 8, tw: 6 }; }
  // turning into the walk and out of it; the head leads by a few frames
  const yaw0 = opt.yaw0 ?? pathYaw, yaw1 = opt.yaw1 ?? pathYaw;
  const yawAt = (kk) => { if (kk < 0.12) return yaw0 + angDiff(yaw0, pathYaw) * ease.io((kk + 0.06) / 0.18); if (kk > 0.9) return pathYaw + angDiff(pathYaw, yaw1) * ease.io((kk - 0.9) / 0.14); return pathYaw; };
  const yaw = yawAt(raw), headTurn = clamp(angDiff(yaw, yawAt(raw + 0.07)), -60, 60);
  // weight over the standing foot; small settle after arriving
  const shift = (swinging.R ? -1 : swinging.L ? 1 : 0) * Math.sin(Math.PI * (swinging.R || swinging.L || 0)) * 7;
  const settle = raw > 1 ? -2.2 * Math.sin(Math.PI * clamp((raw - 1) / 0.08)) : 0;
  return { x, z, yaw, headTurn, legs, arms, lean: 4.5 * vrel + settle, shift, moving: k > 0 && k < 1, vrel };
}

// blend two arm poses through hand space: the hand travels on a slight forward arc (never through the body),
// the elbow follows its pole, the hand shape switches halfway. k may overshoot (back easing) for life.
export function armMix(FK, s, A, B, k) {
  if (k <= 0) return A; if (k >= 1 && k <= 1) return B;
  const a = FK(s, A), b = FK(s, B), kk = k, arc = Math.sin(Math.PI * clamp(k)) * 0.28 * Math.hypot(b.wr[0] - a.wr[0], b.wr[1] - a.wr[1], b.wr[2] - a.wr[2]);
  const wr = a.wr.map((v, i) => lerp(v, b.wr[i], kk) + (i === 2 ? arc : 0));
  const pole = a.pole.map((v, i) => lerp(v, b.pole[i], clamp(kk)));
  const hd = a.handDir && b.handDir ? a.handDir.map((v, i) => lerp(v, b.handDir[i], clamp(kk))) : (k < 0.5 ? a.handDir : b.handDir);
  const pick = k < 0.5 ? A : B;
  return { ik: wr, pole, handDir: hd, hand: pick.hand || 'relax', prop: pick.prop };
}
// arm keyframes: arms(t, s, [[t0, pose], [t1, pose, ease], ...]) blending through hand space
export function armKeys(FK, t, s, K) {
  if (t <= K[0][0]) return K[0][1];
  for (let i = 1; i < K.length; i++) if (t <= K[i][0]) { const [a, pa] = K[i - 1], [b, pb, e] = K[i]; return armMix(FK, s, pa, pb, (e || ease.back)((t - a) / (b - a))); }
  return K[K.length - 1][1];
}

// ---------- arm poses (side s: +1 = screen-right arm at turn 0). IK targets are in body design units ----------
export const ARM = {
  rest: () => ({ fwd: 4, out: 7, bend: 14, tw: 6, hand: 'relax' }),
  hips: (s) => ({ ik: [s * 120, 688, 4], pole: [s, 0.15, -0.45], hand: 'fist' }),
  chin: (s) => ({ ik: [s * 14, 404, 112], pole: [s * 0.35, 1, 0.25], hand: 'fist' }),
  facepalm: (s) => ({ ik: [s * 18, 214, 134], pole: [s * 0.6, 1, 0.2], hand: 'open', handDir: [0, -1, 0.2] }),
  phone: (s) => ({ ik: [s * 122, 262, 30], pole: [s * 0.5, 1, 0.1], hand: 'grip' }),
  scratch: (s, ph = 0) => ({ ik: [s * (82 + 8 * Math.sin(ph)), 112 + 6 * Math.cos(ph * 1.3), 40], pole: [s, 0.6, 0], hand: 'relax' }),
  point: (s, up = 0) => ({ fwd: 70 + up, out: 28, bend: 6, tw: 0, hand: 'point' }),
  pointAway: (s) => ({ fwd: 25, out: 80, bend: 4, tw: 0, hand: 'point' }),
  wave: (s, ph = 0) => ({ fwd: 20, out: 75, bend: 105, tw: -80 + 28 * Math.sin(ph), hand: 'open' }),
  shrug: () => ({ fwd: 18, out: 34, bend: 98, tw: -42, hand: 'open' }),
  present: () => ({ fwd: 42, out: 42, bend: 26, tw: -25, hand: 'open' }),
  open: () => ({ fwd: 34, out: 22, bend: 52, tw: -18, hand: 'open' }),
  chop: (s, k = 0) => ({ fwd: 40 - 12 * k, out: 12, bend: 70 - 20 * k, tw: 12, hand: 'open' }),
  cross: (s) => ({ ik: [-s * 82, 552, 84], pole: [s, 0.6, 0.1], hand: 'relax' }),
  hold: (s, prop) => ({ ik: [s * 50, 598, 124], pole: [s, 0.6, -0.2], hand: 'grip', prop }),
  holdUp: (s, prop) => ({ ik: [s * 70, 440, 150], pole: [s, 0.7, -0.1], hand: 'grip', prop }),
  read: (s, prop) => ({ ik: [s * 52, 560, 150], pole: [s, 0.7, -0.2], hand: 'grip', prop }),
  type: (s, ph = 0) => ({ ik: [s * (56 + 6 * Math.sin(ph * 1.7 + s)), 646 - 10 * Math.max(0, Math.sin(ph * 2.3 + s * 1.1)), 158], pole: [s, 0.6, -0.3], hand: 'relax' }),
  write: (s, ph = 0) => ({ ik: [s * (26 + 12 * Math.sin(ph)), 652 + 5 * Math.cos(ph * 2), 160], pole: [s, 0.6, -0.3], hand: 'grip' }),
  cheer: () => ({ fwd: 35, out: 140, bend: 28, tw: 0, hand: 'fist' }),
  pocket: (s) => ({ ik: [s * 96, 716, 26], pole: [s, 0.2, -0.6], hand: 'none' }),
  clap: (s, k = 0) => ({ ik: [s * (8 + 38 * k), 560, 132], pole: [s, 0.6, -0.1], hand: 'open', handDir: [-s, 0.1, 0.4] }),
  salute: (s) => ({ ik: [s * 54, 186, 118], pole: [s, -0.1, 0.1], hand: 'open', handDir: [-s * 0.3, -0.2, 1] }),
  bang: (s, k = 0, prop) => ({ ik: [s * (60 + 150 * Math.max(0, k)), 560 - 290 * k, 170 - 70 * Math.max(0, k)], pole: [s, 0.2, -0.5], hand: 'grip', prop }), // raised beside the head, not in front of the face
};
// pick arms by near/far side for a character turned by `turn` degrees (near = the arm closer to the camera)
export const nearSide = (turn) => (Math.sin(turn * Math.PI / 180) > 0 ? 'L' : 'R');
export const farSide = (turn) => (nearSide(turn) === 'L' ? 'R' : 'L');
export const sideSign = (side) => (side === 'R' ? 1 : -1);
