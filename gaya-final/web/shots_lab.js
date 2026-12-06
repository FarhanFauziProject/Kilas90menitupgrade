// R7 validation lab (not part of the episode): short clips that test the character animation and the remodelled bike
// in the episode's world, rendered on the laptop with  SHOTFILE=lab  (render.py gm / clip).
//   L1 walk · L2 point at an object · L3 surprise reaction · L4 comic fall · L5 camera past the row of bikes ·
//   L6 hand on a 3D object (pats the bike, leans on it) · T1-T4 bike turntable stills (front 3/4, side, rear 3/4, headlight)
import { E, clamp, lerp, idle, blinkAt } from './sz/act.js';
import { walk3, UJANG, BOS } from './sz/rig2.js';
import { perform, alive, addPose } from './sz/motion.js';
import { POSES, pose } from './sz/poses.js';

export const SUBC = [];
const cam = (pos, look, fov = 40, o = {}) => ({ pos, look, fov, ...o });
const GY = 0.125, PY = 0.12;
const HERO = { x: -0.35, z: 2.5, ry: -1.55 };
const D = { L1: 3.0, L2: 2.6, L3: 2.4, L4: 3.0, L5: 3.0, L6: 3.0, T1: 0.5, T2: 0.5, T3: 0.5, T4: 0.5, T5: 0.5, T6: 0.5, T7: 0.5 };   // T7: side from the other flank (T2 is blocked by the oil drum)   // R9: T5 straight rear, T6 straight front
const T0 = {}; { let t = 0; for (const k of Object.keys(D)) { T0[k] = t; t += D[k]; } }
export const TOTAL = Object.values(D).reduce((a, b) => a + b, 0);
const base = (t, seed) => { const id = idle(t, 1.3, 1); return { sq: id.sq, capLag: id.capLag, blink: blinkAt(t, [0.7, 2.9, 5.1, 7.6, 9.8, 12.4, 14.9]), ...alive(t, seed) }; };
const scene = (o) => ({ set: 'bengkel', sun: [-45, 55, 52], yard: 60, hero: { ...HERO }, board: { page: 'calc', k: 1 }, clock: 16 * 60 + 25, ...o });

function L1(t) {   // walk along the pavement, the camera trucks with him
  const r = t - T0.L1, d = clamp(r * 1.15, 0, 3.0), w = walk3(d, UJANG, { stride: 0.42, end: 3.0 }), x = 3.0 + d, ph = d / 0.42;
  const a = { id: 'ujangR', x, z: 4.75, y: PY, face: 90, cheat: 0.45, cheatB: 0.15, ...base(t, 1), feet: w.feet, crouch: w.crouch, hands: w.hands, hand: { L: 'mitten', R: 'mitten' },
    hips: 5 * Math.sin(Math.PI * ph), shoulders: -3 * Math.sin(Math.PI * ph), head: w.head, capLag: w.capLag, ex: 'happy', look: [0.5, 0] };
  return scene({ light: 'dealer', actors: [a], cam: cam([x - 0.3, 1.05, 8.4], [x + 0.25, 0.85, 4.75], 40), dof: { cinf: 3 }, shadow: { ext: 6, c: [x, 4.75] }, mb: 0.4 });
}
function L2(t) {   // points at the hero bike: anticipation (pulls back), the point snaps out and overshoots, then presents it
  const r = t - T0.L2, P = perform(r, [{ t: 0, pose: POSES.rest }, { t: 0.45, pose: pose('pointL', { hands: { L: [-300, 600, 70] } }), antic: 0.3 }, { t: 1.55, pose: POSES.present }], POSES.rest);
  const a = { id: 'ujangR', x: 0.75, z: 2.3, y: GY, face: -10, cheat: 0.4, cheatB: 0.3, ...addPose(base(t, 2), P) };
  return scene({ light: 'workshop', actors: [a], cam: cam(lerp([1.5, 1.25, 5.3], [1.35, 1.24, 5.0], E.io(r / D.L2)), [0.15, 0.95, 2.4], 40), dof: { cinf: 3 }, shadow: { ext: 6 }, mb: 0.3 });
}
function L3(t) {   // Bos: surprise. A sink (anticipation), the jolt up on a stretch, hands fly to the face (they arrive late), a moving hold
  const r = t - T0.L3, P = perform(r, [{ t: 0, pose: pose('crossed', { ex: 'smug' }) }, { t: 0.55, pose: { ...POSES.shock, ex: 'dumbfounded' }, antic: 0.45, speed: 1.2 }, { t: 1.5, pose: { ex: 'shock', sq: 1.0 } }], pose('crossed'));
  const a = { id: 'bosR', x: 9.0, z: 4.7, y: PY, face: -15, cheat: 0.8, cheatB: 0.6, ...addPose(base(t, 3), P) };
  return scene({ light: 'comedy', actors: [a], cam: cam([9.55, 1.36, 7.55], [8.95, 1.22, 4.7], 30), dof: { cinf: 5 }, shadow: { ext: 5, c: [9, 4.7] }, mb: 0.3, yard: 120 });
}
function L4(t) {   // comic fall: walking, slips on the oil, legs fly up, the stiff body topples, hits the ground, bounces, a dazed face
  const r = t - T0.L4, slip = 0.55, tip = clamp((r - slip - 0.08) / 0.34), fall = tip * tip, land = r - (slip + 0.42), bounce = land > 0 ? 7 * Math.exp(-land * 8) * Math.abs(Math.sin(land * 20)) : 0;
  const d = Math.min(r, slip + 0.2) * 1.0, w = walk3(d, UJANG, { stride: 0.42 }), X0 = 9.6;
  const P = perform(r, [{ t: 0, pose: { ex: 'happy' } }, { t: slip, pose: { ...POSES.fall, ex: 'scared' }, antic: 0, speed: 1.4 }, { t: slip + 0.45, pose: { ex: 'dumbfounded', hands: { L: [-160, 420, 30], R: [170, 400, 30] }, feet: { L: [-20, 0, 0, 0], R: [20, 0, 0, 0] } } }], {});
  const daze = land > 0.3 ? { head: 7 * Math.sin((land - 0.3) * 7), headY: -3 * Math.abs(Math.sin((land - 0.3) * 3.5)), feet: { L: [-20, 0, 0, 0], R: [20, 34 * Math.max(0, Math.sin((land - 0.6) * 9)) * Math.exp(-Math.max(0, land - 0.6) * 2), 0, 0] } } : {};   // a moving hold: the dazed head lolls, a foot twitches
  const a = { id: 'ujangR', x: X0 + d, z: 4.75, y: PY, gy: PY, face: 90, cheatB: lerp(0.15, 1, clamp((r - slip) / 0.2)), cheat: lerp(0.45, 1, clamp((r - slip) / 0.2)), ...base(t, 4),
    ...(r < slip ? { feet: w.feet, crouch: w.crouch, hands: w.hands } : {}), ...P, ...daze, rollW: 0.16, roll: -(90 * fall - bounce), sq: land > 0 ? 1 - 0.12 * Math.exp(-land * 10) : 1, hand: { L: 'open', R: 'open' } };
  return scene({ light: 'comedy', actors: [a], cam: cam([X0 - 0.15, 0.85, 8.4], [X0 - 0.2, 0.5, 4.75], 42), dof: { cinf: 3 }, shadow: { ext: 6, c: [X0, 4.75] }, mb: 0.3, kick: { f: Math.round((T0.L4 + slip + 0.42) * 30), amp: 0.02 },
    fx: land > 0 ? [{ key: 'labdust', kind: 'softdust', p: [X0 + d - 0.75, 0.2, 4.85], size: 1.4, aspect: 0.5, k: clamp(land / 0.55), s: 1 }] : [] });
}
function L5(t) {   // a low dolly along the full row (the scale of 120 bikes), slight parallax with the pavement flags
  const r = t - T0.L5, k = E.io(r / D.L5), x = lerp(12.0, 16.0, k);   // r7b strobed: 3.7 m/s past bikes 0.75 m apart = half a bike per frame
  return scene({ light: 'dealer', actors: [], yard: 140, cam: cam([x, 0.72, 4.6], [x - 3.2, 0.55, 1.6], 50), dof: { cinf: 2 }, shadow: { ext: 16, c: [14, 0] }, mb: 0.5 });
}
function L6(t) {   // walks two steps to the hero bike, pats the seat twice (the hand lands on it), then leans on it
  const r = t - T0.L6, d = clamp(r * 1.0, 0, 0.75), w = walk3(d, UJANG, { stride: 0.38, end: 0.75 });
  const pats = [1.15, 1.45].reduce((m, x) => m + Math.exp(-Math.pow((r - x) / 0.06, 2)), 0);
  const P = perform(r, [{ t: 0, pose: {} }, { t: 0.85, pose: { hands: { L: [-235, 480, 40], R: [128, 445, 6] }, hand: { L: 'open', R: 'fist' }, handDir: { L: 200 }, torso: -6, hips: -5, ex: 'happy' } },
    { t: 1.8, pose: pose('lean', { lean: -6, torso: -5, hips: -8, hands: { L: [-225, 470, 30], R: [150, 640, 70] }, hand: { L: 'mitten', R: 'thumb' } }), antic: 0.2 }], {});
  const hL = P.hands?.L ? [P.hands.L[0], P.hands.L[1] - 24 * pats, P.hands.L[2]] : undefined;   // the pats: the hand drops onto the seat
  const a = { id: 'ujangR', x: 1.25 - d * 0.6, z: 2.15, y: GY, face: d < 0.74 ? -90 : -20, cheat: 0.6, cheatB: 0.4, ...base(t, 6), ...(r < 0.8 ? { feet: w.feet, crouch: w.crouch, hands: w.hands } : {}), ...P,
    ...(hL ? { hands: { ...P.hands, L: hL } } : {}) };
  return scene({ light: 'workshop', actors: [a], cam: cam([-1.35, 1.2, 4.85], [0.3, 0.85, 2.3], 38), dof: { cinf: 3 }, shadow: { ext: 5 }, mb: 0.3 });
}
// turntable stills of the remodelled bike (hero), no actors, product light
const HC = [HERO.x, 0.62, HERO.z];
// R9: the four review views show the WHOLE bike (front 3/4, side, rear 3/4 from ~5-6 m on a long lens); T4 stays the headlight detail
const TT = { T1: cam([-3.4, 1.15, 6.4], HC, 30), T2: cam([6.0, 0.8, 2.45], HC, 32), T3: cam([-3.3, 1.25, -1.5], HC, 30), T4: cam([0.05, 0.86, 3.75], [-0.35, 0.68, 3.2], 30),
  T5: cam([-0.33, 1.05, -2.3], HC, 30), T6: cam([-0.37, 1.0, 7.1], HC, 30),
  T7: cam([-5.6, 0.85, 2.55], HC, 30) };

export function buildShots() {
  const F = { L1, L2, L3, L4, L5, L6 };
  return Object.keys(D).map((id) => ({ id, dur: D[id], su: 0.5, fn: (u, lf, t) => (F[id] ? F[id](t) : scene({ light: 'product', actors: [], cam: TT[id], dof: { cinf: 1.5, focus: 2.2 }, shadow: { ext: 4 }, mb: 0, yard: 0, logo: false, ov: { noSub: true } })) }));
}
