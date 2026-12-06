// R8 animation lab (SHOTFILE=lab8): six 3-5 s clips, final quality, judged frame by frame.
//   M1 natural walk · M2 confident walk · M3 pointing and explaining · M4 exaggerated surprise (Bos) ·
//   M5 comedic fall and impact · M6 physical interaction with the bike (he leans his weight on it, it sinks and rocks)
// Acting is pose-to-pose (hand-set beats in sz/motion.js) on top of procedural layers (walk, breathing, wobble).
// Faces are parametric (rig2 s.fx): a surprise grows eyes -> brows -> jaw over several frames, it is not a swap.
import { E, clamp, lerp, idle, blinkAt, spring, wobble } from './sz/act.js';
import { UJANG, BOS } from './sz/rig2.js';
import { walkR8 } from './sz/walk.js';
import { perform, alive, addPose } from './sz/motion.js';

export const SUBC = [];
const cam = (pos, look, fov = 40, o = {}) => ({ pos, look, fov, ...o });
const GY = 0.125, PY = 0.12;
const HERO = { x: -0.35, z: 2.5, ry: -1.55 };
const D = { M1: 4.0, M2: 4.0, M3: 4.5, M4: 4.0, M5: 5.0, M6: 4.5, M6B: 4.5 };   // M6B = M6 with 2.5D layered cards (A/B)
const T0 = {}; { let t = 0; for (const k of Object.keys(D)) { T0[k] = t; t += D[k]; } }
export const TOTAL = Object.values(D).reduce((a, b) => a + b, 0);
const scene = (o) => ({ set: 'bengkel', sun: [-45, 55, 52], yard: 60, hero: { ...HERO }, board: { page: 'calc', k: 1 }, clock: 16 * 60 + 25, ...o });
const FACE = { calm: { open: 0.5, pupil: 1, browRaise: 0.1, browTilt: 0, mouthOpen: 0, mouthWide: 0.45, smile: 0.35 } };
const breath = (t, seed) => ({ ...alive(t, seed, 1), blink: blinkAt(t, [0.9, 3.2, 5.6, 8.1, 10.7, 13.3, 15.8, 18.9, 21.4, 24.2]) });

// ---- M1 / M2: walks (camera trucks along, a three-quarter front view so legs, hips and arms all read) ----
function walkShot(t, id, style, x0, v) {
  const r = t - T0[id], w = walkR8(r * v, UJANG, style), x = x0 + r * v;
  const a = { id: 'ujangR', x, z: 4.75, y: PY, face: 90, cheat: 0.42, cheatB: 0.15, ...breath(t, 1), ...w, hand: { L: 'mitten', R: 'mitten' },
    fx: style === 'confident' ? { ...FACE.calm, open: 0.42, smile: 0.6, browOne: 0.4 } : { ...FACE.calm, smile: 0.5 }, look: [0.6, 0], capLag: w.capLag };
  return scene({ light: 'dealer', actors: [a], cam: cam([x + 1.1, 1.0, 7.9], [x + 0.25, 0.82, 4.75], 40), dof: { cinf: 2.5 }, shadow: { ext: 6, c: [x, 4.75] }, mb: 0.35 });
}
// ---- M3: points at the bike, then turns back to us and explains (head turns first, then shoulders, then hips) ----
const REST_U = { hips: 4, hipShift: 6, feet: { L: [-6, 0, 18, 0], R: [14, 0, -16, 0] }, hands: { L: [-112, 378, 14], R: [118, 396, 4] }, hand: { L: 'mitten', R: 'mitten' }, fx: { ...FACE.calm } };
function M3(t) {
  const r = t - T0.M3;
  const P = perform(r, [
    { t: 0, pose: REST_U },
    // the idea: a small rise, brows up, a breath in
    { t: 0.35, pose: { crouch: -6, shrug: 8, fx: { browRaise: 0.7, open: 0.62, mouthOpen: 0.25, smile: 0.5 } } },
    // the point: weight thrown onto the left leg, a long line from the planted foot through the hip to the fingertip
    { t: 0.75, pose: { hips: -9, hipShift: -16, lean: -6, torso: -9, shrug: 0, crouch: 6, feet: { L: [-14, 0, 40, 0], R: [40, 10, -40, 0.25] },
      hands: { L: [-318, 640, 70], R: [124, 440, 0] }, hand: { L: 'point', R: 'fist' }, handDir: { L: 184 }, head: -6, headYaw: -26, look: [-0.8, -0.1],
      fx: { open: 0.7, browRaise: 0.9, mouthOpen: 0.45, smile: 0.7 } }, antic: 0.35 },
    // turns back to camera, head first (overlap), the pointing arm folds in late
    { t: 1.75, pose: { headYaw: 0, look: [0, 0], head: 4, fx: { open: 0.55, browRaise: 0.4, mouthOpen: 0.3, smile: 0.6 } }, overlap: 0.6 },
    { t: 1.95, pose: { hips: 5, hipShift: 8, lean: 0, torso: 2, feet: REST_U.feet, hands: { L: [-150, 520, 120], R: [150, 520, 120] }, hand: { L: 'open', R: 'open' }, handDir: { L: -40, R: -140 } }, overlap: 1.2 },
    // explaining: three beats, the open hands chop the words, the body bobs with them, brows ride each beat
    { t: 2.45, pose: { crouch: 10, hands: { L: [-170, 470, 140], R: [175, 465, 140] }, fx: { browRaise: 0.9, mouthOpen: 0.6 } }, speed: 1.4 },
    { t: 2.85, pose: { crouch: -4, hands: { L: [-140, 560, 130], R: [150, 555, 130] }, fx: { browRaise: 0.3, mouthOpen: 0.2 } }, speed: 1.4 },
    { t: 3.25, pose: { crouch: 12, hips: -5, hipShift: -8, hands: { L: [-200, 450, 150], R: [120, 600, 110] }, hand: { R: 'point' }, handDir: { R: -70 }, head: -6, fx: { browRaise: 1.1, mouthOpen: 0.7, smile: 0.8 } }, speed: 1.3 },
    // a satisfied settle (moving hold)
    { t: 3.85, pose: { crouch: 0, hips: 6, hipShift: 9, hands: { L: [-120, 420, 20], R: [130, 430, 10] }, hand: { L: 'fist', R: 'fist' }, head: 5, fx: { open: 0.4, browRaise: 0.2, mouthOpen: 0, smile: 0.9, browOne: 0.5 } } },
  ], REST_U);
  const a = { id: 'ujangR', x: 0.75, z: 2.3, y: GY, face: -8, cheat: 0.4, cheatB: 0.3, ...addPose(breath(t, 2), P) };
  return scene({ light: 'workshop', actors: [a], cam: cam(lerp([2.7, 1.3, 4.6], [2.55, 1.28, 4.35], E.io(r / D.M3)), [0.2, 0.95, 2.35], 42), dof: { cinf: 3 }, shadow: { ext: 6 }, mb: 0.3 });
}
// ---- M4: Bos, exaggerated surprise grown in stages ----
const REST_B = { hips: -3, hands: { L: [62, 522, 66], R: [-62, 538, 72] }, hand: { L: 'fist', R: 'fist' }, fx: { open: 0.45, pupil: 1, browRaise: 0, browTilt: 0.2, mouthOpen: 0, mouthWide: 0.4, smile: 0.25, browOne: 0.5 } };
function M4(t) {
  const r = t - T0.M4;
  const P = perform(r, [
    { t: 0, pose: REST_B },
    // hears it: a blink and a squint, the head comes forward, a small sink (anticipation)
    { t: 0.55, pose: { crouch: 14, headNod: 8, fx: { open: 0.3, squint: 0.4, browTilt: 0.6, smile: 0 } }, speed: 1.4 },
    // the jolt: body up on a stretch, shoulders to the ears; the eyes go first
    { t: 0.9, pose: { crouch: -20, sq: 1.07, shrug: 46, headNod: -10, lean: -4, fx: { open: 1.3, pupil: 0.45, squint: 0, browRaise: 0.3, browTilt: 0 } }, antic: 0, speed: 1.6 },
    // the brows shoot up a beat later, the hands fly up last (they drag, then overshoot)
    { t: 1.0, pose: { fx: { browRaise: 1.6, browTilt: -0.5, mouthOpen: 0.45, mouthWide: 0.3 } }, speed: 1.5 },
    { t: 1.08, pose: { hands: { L: [-150, 760, 120], R: [170, 800, 110] }, hand: { L: 'open', R: 'open' }, handDir: { L: -64, R: -112 }, sweat: true }, speed: 1.3 },
    // ...and the jaw drops all the way
    { t: 1.35, pose: { fx: { mouthOpen: 1.2, mouthWide: 0.55 }, headNod: -4 }, speed: 0.9 },
    // the double take: he glances away, then snaps back to us, eyes bigger still
    { t: 2.3, pose: { headYaw: -24, look: [-0.7, 0], fx: { open: 0.9, mouthOpen: 0.7 } }, speed: 1.6 },
    { t: 2.75, pose: { headYaw: 6, look: [0.1, 0], shrug: 30, hands: { L: [-120, 700, 130], R: [135, 720, 130] }, fx: { open: 1.35, pupil: 0.38, mouthOpen: 1.15 } }, antic: 0.3, speed: 1.8 },
  ], REST_B);
  const tremble = r > 1.4 ? { torso: 0.9 * Math.sin(r * 47), head: 1.2 * Math.sin(r * 53 + 1) } : {};   // a fine shake in the hold
  const a = { id: 'bosR', x: 9.0, z: 4.7, y: PY, face: -15, cheat: 0.8, cheatB: 0.6, ...addPose(breath(t, 3), P, tremble) };
  return scene({ light: 'closeup', actors: [a], cam: cam([9.35, 1.36, 7.6], [8.95, 1.22, 4.7], 30), dof: { cinf: 6 }, shadow: { ext: 5, c: [9, 4.7] }, mb: 0.3, yard: 120 });
}
// ---- M5: the comedic fall. walk -> slip (loss of balance) -> recovery attempt (windmill, hops) -> the hang -> fall ->
//      impact (squash, camera kick, dust) -> secondary (head, arms, legs and cap bounce on their own timings) -> recovery
function M5(t) {
  const r = t - T0.M5, X0 = 8.2, SLIP = 0.95, v = 1.0;
  const w = walkR8(Math.min(r, SLIP) * v, UJANG, 'comedic'), x = X0 + Math.min(r, SLIP) * v + (r > SLIP ? 0.35 * clamp((r - SLIP) / 1.0) : 0);
  const beats = [
    { t: 0, pose: {} },
    // slip: the front foot shoots forward and up, the body tips back, arms fly up, eyes pop
    { t: SLIP, pose: { feet: { L: [-10, 0, -40, 0], R: [20, 150, 260, -0.5] }, lean: -14, torso: -8, crouch: 30, hands: { L: [-210, 760, 60], R: [230, 700, 60] }, hand: { L: 'open', R: 'open' },
      fx: { open: 1.2, pupil: 0.6, browRaise: 1.3, mouthOpen: 0.7, smile: -0.3 }, headNod: -12 }, antic: 0, speed: 1.8 },
    // recovery attempt: pitches forward, one leg hops, the arms windmill (procedural below), a grimace
    { t: SLIP + 0.3, pose: { lean: 14, torso: 10, crouch: 10, feet: { L: [-10, 60, 60, 0.3], R: [20, 0, -30, 0] }, fx: { open: 0.9, squint: 0.5, mouthOpen: 0.4, mouthWide: 1, smile: -0.8, browTilt: 0.8 }, headNod: 10 }, speed: 1.6 },
    { t: SLIP + 0.6, pose: { lean: -10, torso: -6, feet: { L: [-10, 0, 20, 0], R: [20, 90, 120, -0.3] }, headNod: -8 }, speed: 1.7 },
    // the hang: both feet leave the ground, laid back in the air, the face realises
    { t: SLIP + 0.9, pose: { lean: -26, torso: -14, crouch: 60, feet: { L: [-20, 220, 180, -0.4], R: [30, 260, 250, -0.6] }, hands: { L: [-240, 820, 40], R: [250, 800, 40] },
      fx: { open: 1.35, pupil: 0.35, squint: 0, browRaise: 1.6, browTilt: -0.6, mouthOpen: 1.1, mouthWide: 0.4, smile: -0.2 }, headNod: -14 }, speed: 1.5 },
    // sits down hard: hips to the ground, legs out in front, torso rocked back
    { t: SLIP + 1.12, pose: { lean: 0, torso: -18, crouch: 292, feet: { L: [-30, 30, 250, -0.3], R: [40, 60, 230, -0.4] }, hands: { L: [-230, 260, -60], R: [240, 250, -60] },
      fx: { open: 0.15, squint: 1, mouthOpen: 0.5, mouthWide: 1, smile: -1, browTilt: 0.9, browRaise: 0 }, headNod: 18 }, antic: 0, speed: 2.4, damp: 0.7 },
    // dazed: tiny eyes, a lopsided brow; then he rubs his head and grins at us
    { t: SLIP + 1.9, pose: { torso: -6, headNod: 0, hands: { L: [-180, 230, 40], R: [60, 860, 60] }, hand: { R: 'open' }, handDir: { R: -150 }, fx: { open: 0.75, pupil: 0.4, squint: 0, mouthOpen: 0.15, smile: -0.2, browTilt: -0.4, browRaise: 0.6, browOne: -0.6 } } },
    { t: SLIP + 3.0, pose: { torso: 2, head: 8, hands: { L: [-170, 240, 40], R: [90, 820, 70] }, fx: { open: 0.35, pupil: 1, mouthOpen: 0.25, smile: 1, browRaise: 0.4, browOne: 0.5 } } },
  ];
  const W0 = walkR8(SLIP * v, UJANG, 'comedic'), base = { feet: W0.feet, crouch: W0.crouch, hands: W0.hands, lean: W0.lean, hips: W0.hips, fx: { ...FACE.calm, smile: 0.6 } };   // the keys start from the walk pose
  const P = perform(r, beats, base);
  // procedural layers on top of the keys: the windmilling arms, the air time, the impact
  const wm = r > SLIP + 0.05 && r < SLIP + 0.95 ? clamp((r - SLIP - 0.05) / 0.15) * (1 - clamp((r - SLIP - 0.8) / 0.15)) : 0, an = (r - SLIP) * 15;
  const arms = wm ? { hands: { L: [-150 + 110 * Math.cos(an), 640 + 140 * Math.sin(an), 60], R: [150 + 110 * Math.cos(an + Math.PI), 640 + 140 * Math.sin(an + Math.PI), 60] } } : {};
  const air = r > SLIP + 0.75 && r < SLIP + 1.12 ? Math.sin(Math.PI * (r - SLIP - 0.75) / 0.37) * 0.32 : 0;
  const IMP = SLIP + 1.12, im = r - IMP, hit = im > 0 ? Math.exp(-im * 9) : 0;
  const sec = im > 0 ? { headNod: 22 * wobble(r, IMP, 1, 2.6, 4.2), capLag: 40 * wobble(r, IMP + 0.03, 1, 2.2, 3), headY: -18 * wobble(r, IMP, 1, 3, 6),
    hands: P.hands ? { L: [P.hands.L[0], P.hands.L[1] + 60 * wobble(r, IMP + 0.04, 1, 3, 5), P.hands.L[2]], R: [P.hands.R[0], P.hands.R[1] + 70 * wobble(r, IMP + 0.07, 1, 3, 5), P.hands.R[2]] } : undefined } : {};
  const pose = { ...P, ...(r < SLIP ? { feet: w.feet, crouch: w.crouch, hands: w.hands, hips: w.hips, hipShift: w.hipShift, shoulders: w.shoulders, lean: w.lean, headY: w.headY, sq: w.sq } : {}), ...arms };
  if (sec.hands === undefined) delete sec.hands;
  const live = r > SLIP + 2.2 ? { head: 5 * Math.sin((r - SLIP) * 2.1), torso: 3 * Math.sin((r - SLIP) * 1.7 + 1), crouch: 292 - 8 * Math.abs(Math.sin((r - SLIP) * 3.2)) } : {};   // a living hold (r8a froze 48 frames)
  const a = { id: 'ujangR', x, z: 4.75, y: PY + air, gy: PY, face: 90, cheat: 0.5, cheatB: 0.25, ...breath(t, 4), ...pose, ...sec, ...live,
    sq: (pose.sq ?? 1) * (1 - 0.2 * hit), sx: 1 + 0.18 * hit, hand: pose.hand || { L: 'open', R: 'open' }, fx: { ...FACE.calm, smile: 0.6, ...(pose.fx || {}) } };
  return scene({ light: 'comedy', actors: [a], cam: cam([X0 + 1.5, 1.25, 8.1], [X0 + 0.8, 0.5, 4.75], 42), dof: { cinf: 2.5 }, shadow: { ext: 6, c: [X0 + 1, 4.75] }, mb: 0.35,
    kick: { f: Math.round((T0.M5 + IMP) * 30), amp: 0.025 }, fx: im > 0 ? [{ key: 'm5dust', kind: 'softdust', p: [x - 0.1, 0.22, 4.85], size: 1.6, aspect: 0.45, k: clamp(im / 0.7), s: 1 }] : [] });
}
// ---- M6: walks up to the bike, plants both hands on the seat and leans his weight on it: the bike sinks and rocks
//      on its springs (the 3D object answers the 2D character), then a proud pat and a thumbs up ----
function M6(t, layered = false) {
  const r = t - (layered ? T0.M6B : T0.M6), w = walkR8(r * 0.95, UJANG, 'casual', { end: 1.05 }), x = 1.35 - w.travel;
  const settled = r > 1.25;
  const P = perform(r, [
    { t: 0, pose: {} },
    { t: 1.15, pose: { hands: { L: [-250, 480, 40], R: [-120, 500, 70] }, hand: { L: 'open', R: 'open' }, handDir: { L: 190, R: 200 }, lean: -4, torso: -8, hips: -6, hipShift: -10, fx: { ...FACE.calm, smile: 0.6 } } },
    // the push: he loads his weight down through his arms (knees bend, shoulders rise), the face strains a little
    { t: 1.75, pose: { crouch: 40, shrug: 20, torso: -14, lean: -7, hands: { L: [-250, 440, 40], R: [-120, 455, 70] }, fx: { open: 0.35, squint: 0.6, mouthOpen: 0, mouthWide: 0.9, smile: -0.2, browTilt: 0.6 } }, antic: 0.25 },
    { t: 2.3, pose: { crouch: 0, shrug: 0, torso: -4, lean: 0, hands: { L: [-250, 485, 40], R: [-120, 500, 70] }, fx: { open: 0.55, squint: 0, smile: 0.7, mouthWide: 0.5, browTilt: 0 } } },
    // a proud pat, then turns to us with a thumbs up
    { t: 3.0, pose: { hands: { L: [-245, 490, 40], R: [140, 640, 80] }, hand: { R: 'thumb' }, handDir: { R: -90 }, headYaw: 8, head: 6, hips: 6, hipShift: 8, fx: { open: 0.38, smile: 1, browOne: 0.6, browRaise: 0.3 } } },
  ], (() => { const W = walkR8(9, UJANG, 'casual', { end: 1.05 }); return { feet: W.feet, crouch: 0, hands: W.hands, fx: { ...FACE.calm, smile: 0.5 } }; })());
  const push = clamp((r - 1.55) / 0.35) * (1 - clamp((r - 2.15) / 0.3)), pat = r > 3.0 ? 0.6 * Math.exp(-Math.pow((r - 3.35) / 0.06, 2)) : 0;
  const sink = -0.028 * push - 0.012 * pat + 0.008 * wobble(r, 2.25, 1, 2.4, 3.2), rock = 0.035 * push + 0.012 * wobble(r, 2.25, 1, 2.4, 3.2);   // springs: down while pushed, rebound after
  const pose = { ...P, ...(!settled ? { feet: w.feet, crouch: w.crouch, hips: w.hips, hipShift: w.hipShift, shoulders: w.shoulders, headY: w.headY, sq: w.sq, ...(r < 1.1 ? { hands: w.hands } : {}) } : {}) };
  if (pose.hands && r > 1.6) pose.hands = { ...pose.hands, L: [pose.hands.L[0], pose.hands.L[1] + sink * 581, pose.hands.L[2]] };   // the hands ride the seat down
  const a = { id: 'ujangR', x, z: 2.2, y: GY, face: settled ? -25 : -90, cheat: 0.55, cheatB: 0.35, layers: layered, ...breath(t, 6), ...pose, fx: { ...FACE.calm, smile: 0.5, ...(pose.fx || {}) }, look: [-0.4, 0.2] };
  return scene({ light: 'workshop', actors: [a], hero: { ...HERO, dy: sink, roll: rock }, cam: cam([2.35, 1.15, 4.3], [-0.05, 0.82, 2.3], 40), dof: { cinf: 2.5 }, shadow: { ext: 5 }, mb: 0.3 });
}
export function buildShots() {
  const F = { M1: (t) => walkShot(t, 'M1', 'casual', 1.2, 1.1), M2: (t) => walkShot(t, 'M2', 'confident', 0.8, 1.3), M3, M4, M5, M6: (t) => M6(t, false), M6B: (t) => M6(t, true) };
  return Object.keys(D).map((id) => ({ id, dur: D[id], su: 0.5, fn: (u, lf, t) => F[id](t) }));
}
