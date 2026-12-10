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
  if (t >= t0 && t < land) { const k = (t - t0) / dur, r = Math.min(1, (t - t0) / 0.04);   // push-off: squash -> stretch over a couple of frames, not in one
    return { y: h * 4 * k * (1 - k), sq: 0.8 + ((k < 0.5 ? 1.14 - 0.1 * k : 1.04) - 0.8) * r, crouch: 60 * (1 - r), air: 1, k }; }
  if (t >= land && t < land + 0.6) { const k = t - land, r = Math.min(1, k / 0.035);   // touch-down: the squash builds over two frames, then wobbles out
    return { y: 0, sq: 1.04 - 0.04 * r - 0.24 * r * Math.exp(-k * 9) * Math.cos(k * 26), crouch: 70 * r * Math.exp(-k * 10), air: 0 }; }
  return { y: 0, sq: 1, crouch: 0, air: 0 };
}
// walking with planted feet for a card moving across the screen (kept for older shots). dist = metres walked so far, dir = +1 right / -1 left
const UNITS = 581;   // design units per metre on the 1.72 m card
export function walkCycle(dist, dir = 1, stride = 0.36, moving = 1) {
  const ph = (dist / stride) % 2, S = stride * UNITS, f = [];
  for (const off of [0, 1]) { const p = (ph + off) % 2;
    if (p < 1) f.push([dir * S * (0.5 - p) * moving, 0]); else { const k = p - 1; f.push([dir * S * (-0.5 + k) * moving, 42 * Math.sin(Math.PI * k) * moving]); } }
  return { feet: f, bob: 0.03 * Math.abs(Math.cos(Math.PI * ph)) * moving, lean: 4 * dir * moving, swing: Math.sin(Math.PI * ph) * moving };
}
// A proper walk. Each foot lands heel first (toe up), rolls flat, peels off at the toe and swings through on an arc, leaving
// and landing at rest; a planted foot never slides (it moves back in card space exactly as fast as the body moves on).
// The body is lowest just after a foot lands (down) and highest just before the next lands (up); the free arm swings against
// the legs and drags a little behind them; head and cap follow late. The card itself stays on the ground: the body bobs
// by bending the knees (crouch), never by lifting the feet.
// dist = metres walked so far. o: { dir +1 right / -1 left, stride (m per step), lift (swing height, design units),
//   end (metres where the body comes to rest: over the last half step the trailing foot closes in next to the other) }
// returns { feet: [[dx, lift, roll] x2], shoeDir, kneeDir, crouch, sq, lean, arm (-1..1, +1 = left hand forward), head, capLag, f }
export function walk(dist, o = {}) {
  const dir = o.dir ?? 1, stride = o.stride ?? 0.42, S = stride * UNITS, lift = o.lift ?? 50, end = o.end ?? Infinity, bounce = o.bounce ?? 1;
  const ph = Math.min(dist, end) / stride, closeFrom = end / stride - 0.5, feet = [];
  const toeHeel = (roll) => 26 * Math.sin(Math.abs(roll));   // the heel (or toe) stays on the ground while the shoe tips
  for (const off of [0, 1]) {
    const p = (ph + off) % 2;
    if (p < 1) { const roll = p < 0.14 ? -0.32 * (1 - p / 0.14) : p > 0.7 ? 0.5 * (p - 0.7) / 0.3 : 0; feet.push([dir * S * (0.5 - p), toeHeel(roll), dir * roll]); }
    else if (ph > closeFrom) { const k = clamp((ph - closeFrom) / 0.5), e = E.io(k), roll = 0.5 * (1 - e);
      feet.push([dir * S * (-0.5 + 0.5 * e), lift * 0.55 * Math.sin(Math.PI * k) + toeHeel(roll) * (1 - k), dir * roll]); }
    else { const k = p - 1, e = E.io(k), roll = 0.5 - 0.82 * e;
      feet.push([dir * S * (-0.5 + 2 * e - k), lift * Math.sin(Math.PI * k) + toeHeel(roll) * (1 - Math.sin(Math.PI * k)), dir * roll]); }
  }
  const f = ph % 1, run = ph > closeFrom ? 1 - clamp((ph - closeFrom) / 0.5) : 1, c = Math.cos(2 * Math.PI * (f - 0.14));
  return { feet, shoeDir: dir, kneeDir: dir, crouch: 28 * c * run * bounce, sq: 1 - 0.035 * c * run * bounce, lean: 5 * dir * run,
    torso: 3.2 * Math.sin(Math.PI * (ph - 0.2)) * run * bounce,   // the hips/shoulders rock toward the planted foot each step (a swagger)
    arm: -Math.cos(Math.PI * (ph - 0.15)) * run, head: 3.6 * Math.sin(2 * Math.PI * (f - 0.3)) * run * bounce, capLag: -8 * Math.sin(2 * Math.PI * (f - 0.42)) * run * bounce, f };
}
// body path for walk(): comes in at speed v (m/s), takes `steps` full steps, then brakes to rest over a last half step
// (so the feet end together). returns { dist(t), x(t), tEnd, len, contacts: [times a foot lands] }
export function walkPath(x0, dir, v, stride, steps, t0 = 0) {
  const dC = steps * stride, tC = t0 + dC / v, Ts = stride / v, len = dC + stride / 2;
  const dist = (t) => (t <= t0 ? 0 : t <= tC ? (t - t0) * v : t <= tC + Ts ? dC + (stride / 2) * (1 - (1 - (t - tC) / Ts) ** 2) : len);
  const contacts = []; for (let k = 0; k <= steps; k++) contacts.push(+(t0 + k * stride / v).toFixed(3)); contacts.push(+(tC + Ts).toFixed(3));
  return { dist, x: (t) => x0 + dir * dist(t), tEnd: tC + Ts, len, contacts };
}
// a buzz after a hard hit (hammer ringing in the hands): fast, decaying
export const buzz = (t, t0, amp = 1, f = 22, d = 7) => (t <= t0 ? 0 : amp * Math.exp(-(t - t0) * d) * Math.sin((t - t0) * f * 2 * Math.PI));
// breathing / sway / head drift so nobody is ever frozen
export const idle = (t, seed = 0, a = 1) => ({ sq: 1 + 0.014 * a * Math.sin(t * 3.3 + seed), head: 2.4 * a * Math.sin(t * 1.6 + seed * 2), lean: 0.9 * a * Math.sin(t * 1.2 + seed), capLag: 2 * a * Math.sin(t * 1.6 + seed * 2 - 0.6) });
export const blinkAt = (t, times) => (times.some((b) => t > b && t < b + 0.1) ? 1 : 0);

// the moments a foot lands (every stride along the path): scan a position function x(t) from t0 to t1
export function footfalls(xf, t0, t1, stride = 0.36, step = 1 / 240) { const out = []; let prev = 0; const x0 = xf(t0);
  for (let t = t0; t <= t1; t += step) { const n = Math.floor(Math.abs(xf(t) - x0) / stride); if (n > prev) { out.push(+t.toFixed(3)); prev = n; } } return out; }

// ================= G5 acting primitives (reusable) =================
// Pose keyframes. keys = [[t, pose, ease], ...]: numbers and arrays interpolate (nested objects too: hands, feet, brows, look);
// strings and booleans (ex, eyes, hand kinds, tool) switch early in a transition (at `sw`, 0.3 by default), so the face leads the body.
// A key repeated with the same pose is a hold. No binary pose switching: every move has an ease and an in-between.
export function mixPose(a, b, k, sw = 0.3) {
  if (a === undefined) return b; if (b === undefined) return a;
  if (typeof a === 'number' && typeof b === 'number') return a + (b - a) * k;
  if (Array.isArray(a) && Array.isArray(b)) return a.map((v, i) => mixPose(v, b[i], k, sw));
  if (a && b && typeof a === 'object' && typeof b === 'object') { const o = {}; for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) o[key] = mixPose(a[key], b[key], k, sw); return o; }
  return k < sw ? a : b; }
export function P(t, keys, sw) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) { const [t1, p1, e] = keys[i]; if (t <= t1) { const [t0, p0] = keys[i - 1]; return mixPose(p0, p1, (E[e || 'io'])((t - t0) / Math.max(1e-6, t1 - t0)), sw); } }
  return keys[keys.length - 1][1]; }
// Anticipation -> action -> overshoot -> settle, as one curve: 0 at rest, dips to -dip just before t0 (the wind-up), springs to 1 after t0
// with overshoot (f Hz, damping z). Drive any value with it: lerp(rest, goal, antic(...)).
export function antic(t, t0, o = {}) { const pre = o.pre ?? 0.16, dip = o.dip ?? 0.22;
  if (t <= t0 - pre) return 0; if (t < t0) { const k = (t - (t0 - pre)) / pre; return -dip * Math.sin(k * Math.PI * 0.5); }
  const s = spring(t, t0, o.f ?? 3.0, o.z ?? 0.38), k = Math.min(1, (t - t0) / 0.05); return -dip * (1 - k) + s * k; }
// Recoil: a hit at t0 knocks a value by amp, it comes back with a damped wobble (heads after a header, a body after a scare)
export const recoil = (t, t0, amp = 1, f = 2.6, d = 4.5) => (t <= t0 ? 0 : amp * Math.exp(-(t - t0) * d) * Math.cos((t - t0) * f * 2 * Math.PI));
// Delayed secondary motion: the same driver read late (and softened), for caps, hands, bellies, paper ends that follow the body
export const late = (f, t, lag = 0.08, soft = 1) => soft * f(t - lag);
// Eyes on a target: where `to` is from `from` as seen through the shot's camera (pos, look, fov; 9:16), as the rig's look [x, y] (-1..1, y down)
export function lookAt(cam, from, to, gain = 6) { const pj = (q) => { const f = norm(sub(cam.look, cam.pos)), r = norm([-f[2], 0, f[0]]), u = cross(r, f), d = sub(q, cam.pos), z = dot(d, f), th = Math.tan((cam.fov || 40) * Math.PI / 360);
    return [dot(d, r) / (z * th * 0.5625), dot(d, u) / (z * th)]; };
  const a = pj(from), b = pj(to), dx = b[0] - a[0], dy = -(b[1] - a[1]), L = Math.hypot(dx, dy) || 1, m = Math.min(1, L * gain); return [dx / L * m, dy / L * m]; }
const sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], norm = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); },
  cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
// Expression transitions: [[t, { ex, eyes, brows, mouth }], ...]; brows ease across, the rest switches, with a short blink at each change
// (a face never pops from one state to the next). Returns the face fields to spread into the pose.
export function face(t, keys, blinkDur = 0.07) { let i = 0; while (i + 1 < keys.length && t >= keys[i + 1][0]) i++;
  const cur = keys[i][1], nxt = keys[i + 1], tr = nxt ? Math.max(0, Math.min(1, (t - (nxt[0] - 0.12)) / 0.12)) : 0, out = { ...cur };
  if (nxt && tr > 0 && cur.brows && nxt[1].brows) out.brows = mixPose(cur.brows, nxt[1].brows, E.io(tr));
  const since = t - keys[i][0]; if (i > 0 && since < blinkDur) out.blink = 1 - since / blinkDur; return out; }
// Action -> reaction chains: beats([['kick', 56.05], ['hit', '+0.3'], ['flinch', 'hit+0.08']]) -> { kick: 56.05, hit: 56.35, flinch: 56.43 }
// so a reaction is always timed from its cause, never from the clock
export function beats(list) { const B = {}; let prev = 0; for (const [k, v] of list) { let t;
    if (typeof v === 'number') t = v; else if (v[0] === '+') t = prev + parseFloat(v.slice(1)); else { const m = v.match(/^(\w+)([+-][\d.]+)?$/); t = B[m[1]] + (m[2] ? parseFloat(m[2]) : 0); }
    B[k] = t; prev = t; } return B; }
// Asymmetry: a pose never mirrors. Shifts one hand up and the other out, tilts the head and the torso a little (amt -1..1)
export function asym(p, amt = 0.5) { const o = { ...p, head: (p.head || 0) + 7 * amt, torso: (p.torso || 0) - 4 * amt };
  if (p.hands) o.hands = { L: p.hands.L && [p.hands.L[0] - 30 * amt, p.hands.L[1] + 60 * amt, p.hands.L[2]], R: p.hands.R && [p.hands.R[0] + 20 * amt, p.hands.R[1] - 40 * amt, p.hands.R[2] + 30 * amt] };
  return o; }
// Ballistic offset (metres) t seconds after a release with velocity v [x, y, z], gravity g: for props leaving a pinned contact point
export const fly = (v, t, g = 9.8) => [v[0] * t, v[1] * t - 0.5 * g * t * t, v[2] * t];
