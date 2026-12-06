// R7 character animation module (reusable for every Kilas90Menit episode).
// A performance is a list of beats: { t, pose, antic, settle }. Between beats the pose does not just lerp:
//  * anticipation: before a big move the body first goes a little the OTHER way (antic, 0..1, default by distance)
//  * overshoot + settle: each part arrives on a damped spring, so it passes the target and comes back (follow-through)
//  * overlapping action: parts start at different times: hips first, then torso, shoulders, head, then hands and the cap
//  * moving holds: on a held pose the body keeps breathing and drifting a little (never frozen)
// Pose fields are numbers or arrays of numbers (nested objects like hands.L are walked); strings (hand shapes, faces)
// switch at the moment of the beat's "contact" (when the move is half done).
import { spring, clamp } from './act.js';

// how late each part follows the body (seconds) and how springy it is (freq Hz, damping)
export const LAG = { hips: 0, hipShift: 0, pelvis: 0, spine: 0.025, crouch: 0, sq: 0.0, lean: 0.01, torso: 0.03, shoulders: 0.05, head: 0.07, headNod: 0.07, headYaw: 0.06,
  'hands.L': 0.07, 'hands.R': 0.09, capLag: 0.12, look: 0.02, face: 0.02, yaw: 0.02, shrug: 0.03, feet: 0.0,
  // R8: a face changes in order, not all at once: eyes, then brows, then the mouth
  'fx.open': 0, 'fx.pupil': 0, 'fx.squint': 0.01, 'fx.browRaise': 0.05, 'fx.browTilt': 0.05, 'fx.browOne': 0.06, 'fx.smile': 0.08, 'fx.mouthOpen': 0.11, 'fx.mouthWide': 0.11,
  // R10: lids follow the eyes, the pupils snap first, a smirk and a blush come late
  'fx.lid': 0.03, 'fx.lidTilt': 0.03, 'fx.skew': 0.13, 'fx.teeth': 0.1, 'fx.blush': 0.2 };
const SPR = { 'fx.open': [4.2, 0.45], 'fx.pupil': [4, 0.5], 'fx.browRaise': [3.2, 0.32], 'fx.mouthOpen': [2.4, 0.38], default: [2.6, 0.42], head: [2.2, 0.36], 'hands.L': [2.4, 0.34], 'hands.R': [2.4, 0.34], capLag: [1.8, 0.25], sq: [3.4, 0.3], crouch: [3.0, 0.4] };

const isNum = (v) => typeof v === 'number', isArr = (v) => Array.isArray(v) && v.every(isNum);
function flat(o, pre = '', out = {}) { for (const [k, v] of Object.entries(o || {})) { const key = pre + k;
  if (isNum(v) || isArr(v)) out[key] = v; else if (v && typeof v === 'object' && !Array.isArray(v)) flat(v, key + '.', out); else out[key] = v; } return out; }
function unflat(m) { const o = {}; for (const [k, v] of Object.entries(m)) { const ps = k.split('.'); let c = o; for (let i = 0; i < ps.length - 1; i++) c = c[ps[i]] ??= {}; c[ps[ps.length - 1]] = v; } return o; }
const mix = (a, b, k) => (isArr(a) ? a.map((v, i) => v + ((b[i] ?? v) - v) * k) : a + (b - a) * k);
const mag = (a, b) => (isArr(a) ? Math.hypot(...a.map((v, i) => (b[i] ?? v) - v)) : Math.abs(b - a));

// perform(t, beats, base): the pose at time t. base = the rest pose under everything (idle, position...)
export function perform(t, beats, base = {}) {
  const B = flat(base); let cur = { ...B };
  for (let i = 0; i < beats.length; i++) {
    const bt = beats[i]; if (t < bt.t - 0.25) break;
    const target = { ...cur, ...flat(bt.pose) }, prev = cur, next = {};
    for (const key of new Set([...Object.keys(prev), ...Object.keys(target)])) {
      let a = prev[key], b = target[key];
      if (b === undefined) { next[key] = a; continue; }
      // R9: a part that had no value yet springs in from neutral (0, sq 1) instead of snapping on 0.25 s early (lab9 pops);
      // a hand direction has no neutral (the rig aims it), so it switches exactly at the beat's contact, never before
      if (a === undefined && !key.startsWith('handDir') && (isNum(b) || isArr(b))) a = isArr(b) ? b.map(() => 0) : key === 'sq' ? 1 : 0;
      if (!(isNum(b) || isArr(b)) || a === undefined || !(isNum(a) || isArr(a))) { const on = t >= bt.t + (bt.contact ?? 0.06); next[key] = on ? b : a; if (!on && a === undefined) delete next[key]; continue; }
      if (key.startsWith('handDir') && isNum(a)) b = a + ((((b - a) % 360) + 540) % 360 - 180);   // turn the short way round
      const root = key.split('.').slice(0, 2).join('.'), lag = LAG[root] ?? LAG[key.split('.')[0]] ?? 0.04, [f, z] = SPR[root] ?? SPR[key.split('.')[0]] ?? SPR.default;
      const t0 = bt.t + lag * (bt.overlap ?? 1);
      // anticipation: a short counter-move (opposite to the coming change) in the ~0.16 s before the part sets off
      const an = bt.antic ?? clamp(mag(a, b) / 220) * 0.18, pre = bt.anticDur ?? 0.16;
      let k = spring(t, t0, f * (bt.speed ?? 1), z * (bt.damp ?? 1));
      if (t < t0 && t > t0 - pre) k = -an * Math.sin(Math.PI * (t - (t0 - pre)) / pre);
      next[key] = mix(a, b, k);
    }
    cur = next;
  }
  return unflat(cur);
}
// a moving hold: slow breathing and a drift so a held pose stays alive (add to a pose)
export function alive(t, seed = 0, k = 1) { const s = Math.sin, a = t * 2 * Math.PI;
  return { sq: 1 + 0.012 * k * s(a * 0.32 + seed), torso: 1.2 * k * s(a * 0.21 + seed * 2), head: 1.6 * k * s(a * 0.17 + seed * 3), hips: 1.5 * k * s(a * 0.13 + seed) }; }
// combine pose objects: later ones add their numbers onto earlier ones (for idle + performance + accents)
export function addPose(...ps) { const out = {}; for (const p of ps) for (const [k, v] of Object.entries(flat(p))) { const o = out[k]; out[k] = (isNum(v) && isNum(o)) ? (k === 'sq' ? o * v : o + v) : (isArr(v) && isArr(o)) ? o.map((x, i) => x + (v[i] || 0)) : v; } return unflat(out); }
