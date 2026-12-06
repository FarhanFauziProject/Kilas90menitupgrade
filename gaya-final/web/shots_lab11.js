// R10 animation lab (SHOTFILE=lab10): FU/FB facial library contact sheets, P1/P9 performance (R10 vs R9 beat), walks,
// fall, bike interaction, Bos. Copied from the R9 lab (shots_lab9.js stays as the R9 reference).
// R9 animation lab (SHOTFILE=lab9). Everything is judged frame by frame on the laptop renders.
//   RA / RB / RC  the same acting beat, same camera, light, set and timing, three rigs:
//                 A = R8 card (one canvas), B = R8 layered 2.5D card, C = R9 segmented deformable torso
//   WS / WF / W3  walk validation on FIXED cameras (side, front, three-quarter), rig C, casual style; the camera never moves,
//                 so foot slip, bounce and arm arcs are judged against the ground and not against a moving frame
//   WC / WK       confident and comedic walks, fixed three-quarter camera
//   F5            the rebuilt fall (walk, anticipation, slip, loss of balance, recovery attempt, reaction, fall, impact,
//                 secondary motion, recovery). Render also with SLOW=4 for the slow-motion check.
//   I6            the rebuilt bike interaction: in frame from frame 0, both hands pinned to the seat in WORLD space
//                 (a.handsW -> main.js solves them into the card), the push drives a damped spring on the suspension,
//                 the hands ride the seat, the rebound kicks back into his body, he reacts to it
import { E, clamp, lerp, blinkAt, wobble } from './sz/act.js';
import { UJANG, BOS } from './sz/rig2.js';
import { walkR8 } from './sz/walk.js';
import { perform, alive, addPose } from './sz/motion.js';
import { FACES, FACE_ORDER, express, settle, laughter } from './sz/faces.js';

export const SUBC = [];
const cam = (pos, look, fov = 40, o = {}) => ({ pos, look, fov, ...o });
const GY = 0.125, PY = 0.12;
const HERO = { x: -0.35, z: 2.5, ry: -1.55 };
const D = { I7S: 6.0, I7R: 6.0, I7F: 6.0, B4: 4.2, B5: 4.6, P1: 3.6, WS: 3.0, F5: 5.6 };   // R11 lab (SHOTFILE=lab11)   // B4 (r9d): Bos, exaggerated reactive surprise on rig C
const T0 = {}; { let t = 0; for (const k of Object.keys(D)) { T0[k] = t; t += D[k]; } }
export const TOTAL = Object.values(D).reduce((a, b) => a + b, 0);
const scene = (o) => ({ set: 'bengkel', sun: [-45, 55, 52], yard: 60, hero: { ...HERO }, board: { page: 'calc', k: 1 }, clock: 16 * 60 + 25, ...o });
const FACE = { calm: { open: 0.5, pupil: 1, browRaise: 0.1, browTilt: 0, mouthOpen: 0, mouthWide: 0.45, smile: 0.35 } };
const breath = (t, seed) => ({ ...alive(t, seed, 1), blink: blinkAt(t, [0.9, 3.2, 5.6, 8.1, 10.7, 13.3, 15.8, 18.9, 21.4, 24.2, 27.5, 30.9, 33.6]) });

// ---------- FU / FB: the facial library, one expression a second, the body accent with it; laughter runs its procedural
// rhythm; panic's pupils dart. Camera: a medium close-up that still shows shoulders (the body sells half the emotion)
function faceSheet(t, id, who) {
  const r = t - T0[id], B = [{ t: 0, pose: { ...(who === 'bos' ? REST_BF : REST_UF) } }];
  FACE_ORDER.forEach((n, i) => B.push(express(n, i * 1.0 + 0.05, { speed: 1.25 })));
  const P = perform(r, B, who === 'bos' ? REST_BF : REST_UF), idx = Math.min(9, Math.floor(r)), name = FACE_ORDER[idx];
  const L = name === 'laughter' ? laughter(r, idx + 0.15) : {}, dart = name === 'panic' ? { look: [0.7 * Math.sign(Math.sin(r * 9)), 0.1 * Math.sin(r * 5)] } : {};
  const fx = { ...(P.fx || {}) }; if (L.fxAdd) fx.mouthOpen = (fx.mouthOpen || 0) + L.fxAdd.mouthOpen; delete L.fxAdd;
  const a = { id: who === 'bos' ? 'bosR' : 'ujangR', rig: 'C', x: who === 'bos' ? 9.0 : 3.0, z: 4.7, y: PY, face: -10, cheat: 0.85, cheatB: 0.6, ...addPose(breath(t, 5), P, L), ...dart, fx,
    sweat: name === 'panic', hand: { L: 'fist', R: 'fist' } };
  const X = a.x; return scene({ light: 'closeup', actors: [a], cam: cam([X + 0.3, 1.38, 7.2], [X - 0.05, 1.3, 4.7], 26), dof: { cinf: 5 }, shadow: { ext: 4, c: [X, 4.7] }, mb: 0.2, ov: { noSub: true } });
}
const REST_UF = { hips: 4, hipShift: 6, feet: { L: [-6, 0, 18, 0], R: [14, 0, -16, 0] }, hands: { L: [-112, 378, 14], R: [118, 396, 4] }, spine: 0, pelvis: 0 };
const REST_BF = { hips: -3, spine: 0, pelvis: 0, hands: { L: [62, 522, 66], R: [-62, 538, 72] } };

// ---------- P9 / P1: the same idea beat. P9 = the R9 keys; P1 = R10 acting: asymmetric rest, a weight shift BEFORE the
// step (hips over the standing leg, a dip), anticipation (the arm winds back across the body, chest turns away), the
// point with a curved line of action (pelvis and chest counter-rotated, spine bowed into it, shoulder extended), follow-
// through (the hand overshoots and settles, the head arrives last), and a settle into a new asymmetric pose
const REST_U = { hips: 4, hipShift: 6, feet: { L: [-6, 0, 18, 0], R: [14, 0, -16, 0] }, hands: { L: [-112, 378, 14], R: [118, 396, 4] }, hand: { L: 'mitten', R: 'mitten' }, fx: { ...FACE.calm }, spine: 0, pelvis: 0 };
function perfShot(t, id, r10) {
  const r = t - T0[id];
  const keys = r10 ? [
    { t: 0, pose: { ...REST_U, hips: 7, hipShift: 12, shoulders: -4, spine: -6, head: 4, hands: { L: [-104, 372, 12], R: [132, 430, 20] }, hand: { R: 'fist' } } },
    express('excited', 0.25, { k: 0.6 }),
    // weight first: onto the right leg, a dip; the left foot unloads
    { t: 0.45, pose: { hips: 10, hipShift: 22, crouch: 14, spine: 8, feet: { L: [-6, 10, 18, 0.2], R: [14, 0, -16, 0] } }, speed: 1.4 },
    // anticipation: the pointing arm winds back across the chest, chest turns away, the eyes find the target first
    { t: 0.7, pose: { torso: 6, pelvis: -3, spine: 16, shrug: 8, hands: { L: [40, 560, 60], R: [130, 440, 20] }, hand: { L: 'fist' }, look: [-0.8, -0.1], headYaw: -10 }, speed: 1.5 },
    // the step and the point: left foot out, pelvis one way, chest the other, spine bowed INTO the point, shoulder reaching
    { t: 1.0, pose: { hips: -10, hipShift: -20, lean: -6, torso: -13, pelvis: 7, spine: 30, shrug: -6, crouch: 10, feet: { L: [-16, 0, 46, 0], R: [40, 12, -42, 0.3] },
      hands: { L: [-340, 650, 70], R: [126, 440, 0] }, hand: { L: 'point', R: 'fist' }, handDir: { L: 184 }, head: -7, headYaw: -26, fx: { open: 0.72, browRaise: 0.95, mouthOpen: 0.45, smile: 0.7 } }, antic: 0.1, speed: 1.35, damp: 1.0 },
    // follow-through: the hand overshoots and comes back, the head arrives late (overlap)
    { t: 1.35, pose: { hands: { L: [-318, 632, 70] }, head: -5 }, overlap: 1.6 },
    // back to us: head first, then shoulders, then hips (successive breaking of joints)
    { t: 2.0, pose: { headYaw: 0, look: [0, 0], head: 5 }, overlap: 0.5 },
    { t: 2.2, pose: { hips: 6, hipShift: 10, lean: 0, torso: 3, pelvis: -3, spine: -10, feet: REST_U.feet, hands: { L: [-160, 520, 120], R: [150, 520, 120] }, hand: { L: 'open', R: 'open' }, handDir: { L: 320, R: 220 } }, overlap: 1.3 },
    express('smug', 2.75, { k: 0.8, pose: { hips: 8, hipShift: 14, spine: -6, hands: { L: [-100, 380, 14], R: [150, 470, 40] }, hand: { L: 'mitten', R: 'thumb' }, handDir: { R: -90 } } }),
  ] : [
    { t: 0, pose: REST_U },
    { t: 0.3, pose: { crouch: -8, shrug: 10, spine: -10, fx: { browRaise: 0.7, open: 0.62, mouthOpen: 0.25, smile: 0.5 } } },
    { t: 0.7, pose: { hips: -10, hipShift: -18, lean: -5, torso: -12, pelvis: 6, spine: 34, shrug: 0, crouch: 8, feet: { L: [-14, 0, 40, 0], R: [40, 10, -40, 0.25] },
      hands: { L: [-318, 640, 70], R: [124, 440, 0] }, hand: { L: 'point', R: 'fist' }, handDir: { L: 184 }, head: -6, headYaw: -26, look: [-0.8, -0.1],
      fx: { open: 0.7, browRaise: 0.9, mouthOpen: 0.45, smile: 0.7 } }, antic: 0.35 },
    { t: 1.55, pose: { headYaw: 0, look: [0, 0], head: 4, fx: { open: 0.55, browRaise: 0.4, mouthOpen: 0.3, smile: 0.6 } }, overlap: 0.6 },
    { t: 1.75, pose: { hips: 6, hipShift: 9, lean: 0, torso: 4, pelvis: -4, spine: -16, feet: REST_U.feet, hands: { L: [-150, 520, 120], R: [150, 520, 120] }, hand: { L: 'open', R: 'open' }, handDir: { L: 320, R: 220 } }, overlap: 1.2 },
    { t: 2.2, pose: { crouch: 14, spine: 8, hands: { L: [-180, 460, 140], R: [180, 455, 140] }, fx: { browRaise: 0.9, mouthOpen: 0.6 } }, speed: 1.4 },
    { t: 2.6, pose: { crouch: 0, spine: -6, hips: 5, hipShift: 8, hands: { L: [-120, 420, 20], R: [130, 430, 10] }, hand: { L: 'fist', R: 'fist' }, head: 5, fx: { open: 0.4, mouthOpen: 0, smile: 0.9, browOne: 0.5 } } },
  ];
  const P = perform(r, keys, REST_U);
  const a = { id: 'ujangR', rig: 'C', x: 0.75, z: 2.3, y: GY, face: -8, cheat: 0.4, cheatB: 0.3, ...addPose(breath(t, 2), P) };
  return scene({ light: 'workshop', actors: [a], cam: cam([2.6, 1.28, 4.45], [0.25, 0.95, 2.35], 42), dof: { cinf: 3 }, shadow: { ext: 6 }, mb: 0.3 });
}

// ---------- walk validation: fixed cameras ----------
// side: walks left to right through a static frame; front: walks toward the lens; 3q: diagonal past a static camera
function walkFixed(t, id, style, view) {
  const r0 = t - T0[id], v = style === 'confident' ? 1.15 : style === 'comedic' ? 0.85 : 1.0, fromStand = view !== 'front' && style === 'casual';
  // R10: from a standstill the weight moves first (hips over the standing foot, a dip, the body tips forward), THEN the
  // foot leaves; WF / WC / WK start mid-stride
  const SH = fromStand ? 0.42 : 0, r = Math.max(0, r0 - SH), d = (fromStand ? 0 : 0.35) + r * v;
  const w = walkR8(d, UJANG, style), X0 = view === 'front' ? 0.2 : 2.2, Z = 4.75, x = X0 + d;
  const sh = fromStand ? Math.sin(Math.PI * Math.min(1, r0 / SH) * 0.5) * (1 - Math.min(1, r / 0.3)) : 0;   // the pre-step shift, handed over to the cycle
  if (fromStand) { w.hipShift = (w.hipShift || 0) * (1 - sh) - 16 * sh; w.hips = (w.hips || 0) * (1 - sh) - 7 * sh; w.crouch = (w.crouch || 0) + 14 * sh; w.lean = (w.lean || 0) + 4 * sh; w.shoulders = (w.shoulders || 0) + 4 * sh; }
  const a = { id: 'ujangR', rig: 'C', x, z: Z, y: PY, face: 90, cheat: view === 'side' ? 0.25 : 0.35, cheatB: 0, ...breath(t, 1), ...w, hand: { L: 'mitten', R: 'mitten' },
    spine: (w.lean || 0) * 1.5, fx: style === 'confident' ? { ...FACE.calm, open: 0.42, smile: 0.6, browOne: 0.4 } : style === 'comedic' ? { ...FACE.calm, open: 0.7, smile: 0.8, browRaise: 0.5 } : { ...FACE.calm, smile: 0.5 },
    look: [0.4, 0], capLag: w.capLag };
  const mid = X0 + 0.35 + 1.2 * v;
  const C = view === 'side' ? cam([mid, 0.95, Z + 6.4], [mid, 0.82, Z], 42)
    : view === 'front' ? cam([X0 + 5.4, 1.0, Z - 0.25], [X0 + 1.5, 0.8, Z], 38)
    : cam([mid + 3.0, 1.05, Z + 4.7], [mid - 0.15, 0.8, Z], 44);
  return scene({ light: 'dealer', actors: [a], cam: C, dof: { cinf: 6 }, shadow: { ext: 7, c: [mid, Z] }, mb: 0.3 });
}

// ---------- F5: the fall, rebuilt (rig C) ----------
// 0 .. 1.05 normal comedic walk | 1.05 .. 1.25 anticipation: the front foot lands on the oil, a hitch, he rises on it and
// his eyes drop to the floor | 1.25 slip: the foot shoots forward | 1.25 .. 1.55 loss of balance (spine bowed back,
// arms fly) | 1.55 .. 2.15 recovery attempt (pitches forward, hops, windmill) | 2.15 .. 2.35 the reaction in the air
// (huge eyes, a held stretch) | 2.35 .. 2.5 the fall | 2.5 impact: seated, legs out in front (toward the camera, drawn in
// front of the body), hands planted behind | secondary: head, cap, arms, belly settle on their own timings | recovery:
// dazed, rubs his head, a grin at us, pushes up onto one hand.
// The silhouette at the impact is read from a near-side camera: torso upright-back, legs horizontal, a clear L.
function F5(t) {
  const r = t - T0.F5, X0 = 7.9, ANT = 1.05, SLIP = 1.25, v = 1.0;
  const dW = Math.min(r, ANT) * v + (r > ANT ? 0.12 * clamp((r - ANT) / (SLIP - ANT)) : 0);
  const w = walkR8(Math.min(r, ANT) * v, UJANG, 'comedic'), x = X0 + dW + (r > SLIP ? 0.38 * E.out(clamp((r - SLIP) / 1.25)) : 0);
  const W0 = walkR8(ANT * v, UJANG, 'comedic');
  const base = { feet: W0.feet, crouch: W0.crouch, hands: W0.hands, lean: W0.lean, hips: W0.hips, spine: 0, pelvis: 0, fx: { ...FACE.calm, smile: 0.6 } };
  const IMP = 2.5;
  const beats = [
    { t: 0, pose: base },
    // anticipation: the step lands, the foot skids a hair, he rises onto it (stretch), arms tuck, eyes drop to the floor
    { t: ANT + 0.12, pose: { crouch: -14, spine: -6, feet: { L: [-12, 0, -30, 0.2], R: [18, 0, 70, -0.15] }, hands: { L: [-120, 470, 30], R: [130, 470, 30] },
      look: [0.3, 0.8], headNod: 10, fx: { open: 0.75, pupil: 0.8, browRaise: 0.5, mouthOpen: 0.1, smile: 0 } }, speed: 1.6 },
    // slip: the front foot shoots up and forward, the hips drop, the spine bows back (C curve), arms fly up, eyes pop
    { t: SLIP + 0.04, pose: { feet: { L: [-10, 0, -40, 0], R: [20, 170, 270, -0.5] }, lean: -16, torso: -10, spine: -40, pelvis: -8, crouch: 40, hands: { L: [-220, 780, 60], R: [240, 720, 60] },
      hand: { L: 'open', R: 'open' }, look: [0, 0], fx: { open: 1.25, pupil: 0.55, browRaise: 1.4, mouthOpen: 0.75, smile: -0.3 }, headNod: -14 }, antic: 0, speed: 2.0 },
    // recovery attempt: throws himself forward (spine reverses), hops on one leg, grimace
    { t: SLIP + 0.38, pose: { lean: 15, torso: 12, spine: 32, pelvis: 6, crouch: 12, feet: { L: [-10, 70, 70, 0.3], R: [20, 0, -30, 0] },
      fx: { open: 0.9, squint: 0.55, mouthOpen: 0.4, mouthWide: 1, smile: -0.8, browTilt: 0.8 }, headNod: 12 }, speed: 1.7 },
    { t: SLIP + 0.68, pose: { lean: -11, torso: -7, spine: -24, crouch: 18, feet: { L: [-10, 0, 20, 0], R: [20, 100, 130, -0.3] }, headNod: -8 }, speed: 1.8 },
    // the reaction: both feet off the ground, laid back in the air, a held stretch; the face realises
    { t: SLIP + 0.95, pose: { lean: -26, torso: -14, spine: -46, pelvis: -10, crouch: 70, feet: { L: [-20, 230, 190, -0.4], R: [30, 270, 260, -0.6] }, hands: { L: [-240, 760, 30], R: [250, 740, 30] },
      fx: { open: 1.4, pupil: 0.32, squint: 0, browRaise: 1.7, browTilt: -0.6, mouthOpen: 1.15, mouthWide: 0.4, smile: -0.2 }, headNod: -16 }, speed: 1.5 },
    // R10 protective reaction: on the way down both arms swing back and down to catch the floor (they land a beat before the seat)
    { t: IMP - 0.12, pose: { hands: { L: [-230, 300, -120], R: [240, 290, -120] }, hand: { L: 'open', R: 'open' }, torso: -12, spine: 30 }, antic: 0, speed: 2.4 },
    // impact: hips on the ground, legs straight out (toward the lens), torso rocked back, hands slap the floor behind
    { t: IMP, pose: { lean: 0, torso: -16, spine: 22, pelvis: 4, crouch: 292, feet: { L: [-34, 24, 262, -0.3], R: [44, 40, 248, -0.4] }, hands: { L: [-210, 230, -90], R: [220, 220, -90] },
      hand: { L: 'open', R: 'open' }, fx: { open: 0.12, squint: 1, mouthOpen: 0.5, mouthWide: 1, smile: -1, browTilt: 0.9, browRaise: 0 }, headNod: 20 }, antic: 0, speed: 2.6, damp: 0.7 },
    // dazed
    { t: IMP + 0.75, pose: { torso: -6, spine: 6, headNod: 0, hands: { L: [-190, 230, -40], R: [60, 860, 60] }, hand: { R: 'open' }, handDir: { R: -150 },
      fx: { open: 0.75, pupil: 0.4, squint: 0, mouthOpen: 0.15, smile: -0.2, browTilt: -0.4, browRaise: 0.6, browOne: -0.6 } } },
    // recovery: a grin at us, then he pushes up onto the left hand (the first move of getting up)
    { t: IMP + 1.7, pose: { torso: 2, spine: -4, head: 8, hands: { L: [-170, 240, 40], R: [90, 820, 70] }, fx: { open: 0.35, pupil: 1, mouthOpen: 0.25, smile: 1, browRaise: 0.4, browOne: 0.5 } } },
    { t: IMP + 2.45, pose: { torso: 10, lean: 6, spine: 14, crouch: 262, hands: { L: [-150, 210, 10], R: [170, 520, 90] }, hand: { R: 'thumb' }, handDir: { R: -90 }, feet: { L: [-34, 0, 200, 0], R: [44, 60, 150, -0.2] } }, antic: 0.3 },
  ];
  const P = perform(r, beats, base);
  const wm = r > SLIP + 0.05 && r < SLIP + 0.9 ? clamp((r - SLIP - 0.05) / 0.12) * (1 - clamp((r - SLIP - 0.75) / 0.15)) : 0, an = (r - SLIP) * 15;
  const WL = [-150 + 115 * Math.cos(an), 650 + 145 * Math.sin(an), 60], WR = [150 + 115 * Math.cos(an + Math.PI), 650 + 145 * Math.sin(an + Math.PI), 60];
  const bl = (p, q) => p.map((v, i) => v + (q[i] - v) * wm), arms = wm && P.hands ? { hands: { L: bl(P.hands.L, WL), R: bl(P.hands.R, WR) } } : {};
  const air = r > SLIP + 0.8 && r < IMP ? Math.sin(Math.PI * (r - SLIP - 0.8) / (IMP - SLIP - 0.8)) * 0.34 : 0;
  const im = r - IMP, hit = im > 0 ? Math.exp(-im * 9) : 0;
  const sec = im > 0 ? { headNod: (P.headNod || 0) + 22 * wobble(r, IMP, 1, 2.6, 4.2), capLag: 40 * wobble(r, IMP + 0.03, 1, 2.2, 3), headY: -18 * wobble(r, IMP, 1, 3, 6),
    spine: (P.spine || 0) + 14 * wobble(r, IMP + 0.02, 1, 2.4, 4) } : {};
  const pose = { ...P, ...(r < ANT ? { feet: w.feet, crouch: w.crouch, hands: w.hands, hips: w.hips, hipShift: w.hipShift, shoulders: w.shoulders, lean: w.lean, headY: w.headY, sq: w.sq, spine: (w.lean || 0) * 1.5 } : {}), ...arms };
  if (im > 0 && pose.hands && r < IMP + 0.7) pose.hands = { L: [pose.hands.L[0], pose.hands.L[1] + 55 * wobble(r, IMP + 0.04, 1, 3, 5), pose.hands.L[2]], R: [pose.hands.R[0], pose.hands.R[1] + 65 * wobble(r, IMP + 0.07, 1, 3, 5), pose.hands.R[2]] };
  const live = r > IMP + 0.9 ? { head: (pose.head || 0) + 4 * Math.sin(r * 2.1), torso: (pose.torso || 0) + 2.5 * Math.sin(r * 1.7 + 1) } : {};
  const a = { id: 'ujangR', rig: 'C', x, z: 4.75, y: PY + air, gy: PY, face: 90, cheat: 0.5, cheatB: 0.12, ...breath(t, 4), ...pose, ...sec, ...live,
    sq: (pose.sq ?? 1) * (1 - 0.2 * hit), sx: 1 + 0.18 * hit, hand: pose.hand || { L: 'open', R: 'open' }, fx: { ...FACE.calm, smile: 0.6, ...(pose.fx || {}) } };
  const fol = X0 + 0.55 + 1.0 * E.io(clamp(r / 2.7));   // the camera pans with him and settles on where he lands
  return scene({ light: 'comedy', actors: [a], cam: cam([fol + 0.5, 1.0, 8.7], [fol, 0.55, 4.75], 42), dof: { cinf: 3 }, shadow: { ext: 6, c: [X0 + 1, 4.75] }, mb: 0.35,
    kick: { f: Math.round((T0.F5 + IMP) * 30), amp: 0.02 }, fx: im > 0 ? [{ key: 'f5dust', kind: 'softdust', p: [x - 0.1, 0.22, 4.85], size: 1.6, aspect: 0.45, k: clamp(im / 0.7), s: 1 }] : [] });
}

// ---------- I6: the bike interaction, rebuilt ----------
// suspension: a damped spring (mass on the shocks) driven by the force he puts through his arms; integrated from the
// start of the shot every frame (deterministic, cheap), so the rebound is a real consequence of the push
function suspension(r, force) {
  const k = 260, c = 9, dt = 1 / 480; let y = 0, v = 0;
  for (let s = 0; s < r; s += dt) { const a = -k * y - c * v - force(s); v += a * dt; y += v * dt; }
  return y;   // metres, negative = down
}
// a world point on the seat top (bike-local x along the bike, z across), with the bike's sink (dy) and roll applied
// (rotation order YXZ as in sets/bengkel.js: p_world = T + Ry * Rx * p)
function seatW(lx, lz, dy, roll) {
  const prof = [[0.1, 0.83], [0.02, 0.87], [-0.22, 0.875], [-0.42, 0.9], [-0.5, 0.955], [-0.68, 0.985]];
  let ly = prof[0][1]; for (let i = 0; i < prof.length - 1; i++) { const [x1, y1] = prof[i], [x2, y2] = prof[i + 1]; if (lx <= x1 && lx >= x2) ly = y1 + (y2 - y1) * (x1 - lx) / (x1 - x2); }
  ly += 0.01;   // the palm sits on the cushion, not in it
  const y1 = ly * Math.cos(roll) - lz * Math.sin(roll), z1 = ly * Math.sin(roll) + lz * Math.cos(roll), ry = HERO.ry;
  return [HERO.x + lx * Math.cos(ry) + z1 * Math.sin(ry), GY + dy + y1, HERO.z - lx * Math.sin(ry) + z1 * Math.cos(ry)];
}
function I6(t) {
  const r = t - T0.I6, ARR = 1.1;
  const w = walkR8(0.45 + r * 0.9, UJANG, 'casual', { end: 1.65 }), x = 0.14 + (1.47 - w.travel), zz = 2.5;   // R10 r10b: walks in from the right toward the bike, mid-stride at frame 0
  const settled = r > ARR, ease = E.io(clamp((r - ARR + 0.05) / 0.35));
  // the push (N/kg-ish units): a gathering load, a hard press, release; then a small slap with the pat
  const push = (s) => 9.5 * clamp((s - 1.55) / 0.3) * (1 - clamp((s - 2.25) / 0.12)) + 6 * Math.exp(-Math.pow((s - 3.45) / 0.05, 2));
  const dy = suspension(r, push), roll = dy * 1.1;   // he presses on the near edge: the bike leans toward him as it sinks (near edge down)
  const P = perform(r, [
    { t: 0, pose: {} },
    // arrives, plants both hands (the hands land in world space on the seat, see handsW)
    { t: 1.15, pose: { lean: -4, torso: -8, spine: 10, hips: -6, hipShift: -10, hand: { L: 'open', R: 'open' }, handDir: { L: 190, R: 200 }, fx: { ...FACE.calm, smile: 0.6 } } },
    // loads his weight: knees bend, shoulders rise, chest drops over the hands, face strains
    { t: 1.85, pose: { crouch: 62, shrug: 30, torso: -18, lean: -10, spine: 26, pelvis: 6, hipShift: -18, fx: { open: 0.35, squint: 0.6, mouthOpen: 0, mouthWide: 0.9, smile: -0.2, browTilt: 0.6 } }, antic: 0.25 },
    // the release: the bike springs back up under his hands and pushes him up, a surprised lift
    { t: 2.3, pose: { crouch: -10, shrug: 4, torso: -2, lean: 2, spine: -14, fx: { open: 0.95, pupil: 0.7, squint: 0, mouthOpen: 0.4, smile: 0.2, browRaise: 1.1, browTilt: 0 } }, speed: 1.5 },
    // he laughs at it
    { t: 2.75, pose: { crouch: 6, spine: 6, torso: -4, head: 6, fx: { open: 0.4, mouthOpen: 0.55, smile: 1, browRaise: 0.4, squint: 0.4 } } },
    // a proud pat with the right hand, then turns to us, thumbs up; the left hand stays on the seat
    { t: 3.3, pose: { headYaw: 8, head: 4, fx: { open: 0.38, mouthOpen: 0.1, smile: 1, browOne: 0.6, browRaise: 0.3, squint: 0 } } },
    { t: 3.9, pose: { hips: 6, hipShift: 8, torso: 0, spine: -6, headYaw: 14, hand: { R: 'thumb' }, handDir: { R: -90 }, hands: { R: [140, 640, 80] } } },
  ], (() => { const W = walkR8(9, UJANG, 'casual', { end: 1.65 }); return { feet: W.feet, crouch: 0, hands: W.hands, spine: 0, pelvis: 0, fx: { ...FACE.calm, smile: 0.5 } }; })());
  const WP = { feet: w.feet, crouch: w.crouch, hips: w.hips, hipShift: w.hipShift, shoulders: w.shoulders ?? 0, headY: w.headY ?? 0, sq: w.sq, hands: w.hands };
  const mixv = (p, q, k) => (Array.isArray(p) ? p.map((v, i) => v + ((q?.[i] ?? v) - v) * k) : typeof p === 'number' ? p + ((q ?? p) - p) * k : k < 0.5 ? p : q);
  const mixo = (p, q, k) => { const o = { ...q }; for (const kk in p) o[kk] = p[kk] && typeof p[kk] === 'object' && !Array.isArray(p[kk]) ? mixo(p[kk], q[kk] || {}, k) : mixv(p[kk], q[kk], k); return o; };
  const pose = { ...P, ...mixo(WP, { feet: P.feet, crouch: P.crouch ?? 0, hips: P.hips ?? 0, hipShift: P.hipShift ?? 0, shoulders: 0, headY: 0, sq: P.sq ?? 1, hands: P.hands || w.hands }, ease) };
  // world contact: from the reach (ARR .. 1.15) the hands blend onto the seat; the right hand lifts for the pat at 3.35, comes
  // down on the seat at 3.45 and leaves for the thumbs up at 3.75
  const reach = E.io(clamp((r - ARR + 0.1) / 0.25)), patUp = r > 3.2 && r < 3.45 ? Math.sin(Math.PI * (r - 3.2) / 0.25) * 0.12 : 0;
  const rOff = 1 - E.io(clamp((r - 3.6) / 0.3));
  const L = seatW(-0.3, -0.13, dy, roll), Rw = seatW(-0.02, -0.14, dy, roll); Rw[1] += patUp;   // R10: hands 28 cm apart along the seat, within reach
  const a = { id: 'ujangR', rig: 'C', x, z: zz, y: GY, face: -90 + 18 * ease, cheat: 0.55, cheatB: 0.3, ...breath(t, 6), ...pose,
    handsW: reach > 0 ? { L, R: Rw } : undefined, handsAbsW: { L: reach, R: reach * rOff },
    crouch: (pose.crouch || 0) - (settled ? dy * 581 * 0.6 : 0),   // the rebound rides up his arms into his body
    fx: { ...FACE.calm, smile: 0.5, ...(pose.fx || {}) }, look: [-0.4, 0.2] };
  const fk = E.io(clamp(r / 1.5));   // the camera turns with him as he arrives, then holds (motivated, no drift)
  return scene({ light: 'workshop', actors: [a], hero: { ...HERO, dy, roll }, cam: cam(lerp([1.85, 1.4, 4.45], [1.55, 1.36, 4.2], fk), lerp([0.8, 0.86, 2.5], [0.02, 0.82, 2.4], fk), 42),   // r10c: clear of the A-frame and the mirrors
    dof: { cinf: 2.5 }, shadow: { ext: 5 }, mb: 0.3 });
}

// ---------- B4: Bos hears the number. Reactive, exaggerated, grown in stages (eyes -> brows -> jaw -> hands), the spine
// carries it: he sinks and curls in (anticipation), jolts up into a back-bowed stretch, then a forward hunch on the double take
const REST_B = { hips: -3, spine: 0, pelvis: 0, hands: { L: [62, 522, 66], R: [-62, 538, 72] }, hand: { L: 'fist', R: 'fist' }, fx: { open: 0.45, pupil: 1, browRaise: 0, browTilt: 0.2, mouthOpen: 0, mouthWide: 0.4, smile: 0.25, browOne: 0.5 } };
function B4(t) {
  const r = t - T0.B4;
  const P = perform(r, [
    { t: 0, pose: REST_B },
    { t: 0.5, pose: { crouch: 16, spine: 14, headNod: 8, fx: { open: 0.3, squint: 0.4, browTilt: 0.6, smile: 0 } }, speed: 1.4 },
    { t: 0.85, pose: { crouch: -22, sq: 1.07, shrug: 46, spine: -30, pelvis: -4, headNod: -10, lean: -4, fx: { open: 1.3, pupil: 0.45, squint: 0, browRaise: 0.3, browTilt: 0 } }, antic: 0, speed: 1.6 },
    { t: 0.95, pose: { fx: { browRaise: 1.6, browTilt: -0.5, mouthOpen: 0.45, mouthWide: 0.3 } }, speed: 1.5 },
    { t: 1.03, pose: { hands: { L: [-150, 760, 120], R: [170, 800, 110] }, hand: { L: 'open', R: 'open' }, handDir: { L: 296, R: 248 }, sweat: true }, speed: 1.3 },
    { t: 1.3, pose: { fx: { mouthOpen: 1.2, mouthWide: 0.55 }, headNod: -4, spine: -20 }, speed: 0.9 },
    { t: 2.25, pose: { headYaw: -24, look: [-0.7, 0], spine: 6, fx: { open: 0.9, mouthOpen: 0.7 } }, speed: 1.6 },
    { t: 2.7, pose: { headYaw: 6, look: [0.1, 0], shrug: 30, spine: 22, pelvis: 4, crouch: 10, lean: 4, hands: { L: [-120, 700, 130], R: [135, 720, 130] }, fx: { open: 1.35, pupil: 0.38, mouthOpen: 1.15 } }, antic: 0.3, speed: 1.8 },
    { t: 3.5, pose: { spine: 8, crouch: 4, shrug: 18, fx: { open: 1.1, mouthOpen: 0.9 } } },
  ], REST_B);
  // R10: no constant shake (r9 7.5 Hz read as jitter): each hit leaves a decaying wobble on its own timing
  const tremble = { torso: settle(r, 0.85, 2.2, 2.4, 0.8) + settle(r, 2.7, 1.6, 2.6, 0.7), head: settle(r, 0.9, 3, 2.1, 0.9) + settle(r, 2.75, 2.4, 2.3, 0.8), shrug: settle(r, 0.88, 6, 2.0, 0.8) };
  const a = { id: 'bosR', rig: 'C', x: 9.0, z: 4.7, y: PY, face: -15, cheat: 0.8, cheatB: 0.6, ...addPose(breath(t, 3), P, tremble) };
  return scene({ light: 'closeup', actors: [a], cam: cam(lerp([9.4, 1.36, 7.7], [9.35, 1.36, 7.45], E.io(r / D.B4)), [8.95, 1.22, 4.7], 30), dof: { cinf: 6 }, shadow: { ext: 5, c: [9, 4.7] }, mb: 0.3, yard: 120 });
}
// ---------- R11 I7: the bike interaction rebuilt as a physical gag that reads without words.
// Ujang stands at the TAIL, on the bike's centre line, and pushes the back of the bike down to test the rear shock.
// Why this staging: his card stands in the same depth as the bike, so the seat's near edge really covers the bottom of his
// palms (contact by occlusion, no floating hands), no mirror can cross his face (they are at the other end), and his whole
// body - anchored feet, bending knees, compressing shoulders, the weight going in - reads in profile.
// Suspension: rear spring (damped) driven by the force through his arms; the bike pitches about the front tyre.
function bikeToWorld(lx, ly, lz, dy, roll, pitch) {   // bike-local point -> world, rotation order YXZ (Ry * Rx * Rz) as in sets/bengkel.js
  const cz = Math.cos(pitch), sz = Math.sin(pitch), x1 = lx * cz - ly * sz, y1 = lx * sz + ly * cz, z1 = lz;
  const cx = Math.cos(roll), sx = Math.sin(roll), y2 = y1 * cx - z1 * sx, z2 = y1 * sx + z1 * cx, ry = HERO.ry;
  return [HERO.x + x1 * Math.cos(ry) + z2 * Math.sin(ry), GY + dy + y2, HERO.z - x1 * Math.sin(ry) + z2 * Math.cos(ry)];
}
const I7CAM = { I7S: [[2.75, 1.02, 1.85], [-0.35, 0.86, 1.85], 40], I7R: [[1.85, 1.3, -0.75], [-0.3, 0.86, 1.75], 40], I7F: [[2.35, 1.25, 4.3], [-0.3, 0.9, 1.75], 38] };
function I7(t, id) {
  const r = t - T0[id];
  const F = (s) => 11 * clamp((s - 1.5) / 0.15) * (1 - clamp((s - 1.95) / 0.1)) + 5 * Math.exp(-Math.pow((s - 2.62) / 0.07, 2)) + 5 * Math.exp(-Math.pow((s - 3.0) / 0.07, 2)) + 3 * Math.exp(-Math.pow((s - 3.55) / 0.05, 2));
  const yR = suspension(r, F), pitch = -yR / 1.1, dy = -0.55 * Math.sin(pitch);   // rear drop yR (m) -> tail-down pitch, front tyre stays down
  const ST = { hips: 6, hipShift: 10, feet: { L: [-8, 0, -46, 0], R: [16, 0, 30, 0] }, hands: { L: [-108, 380, 16], R: [120, 400, 6] }, hand: { L: 'mitten', R: 'mitten' }, spine: -4, pelvis: 0, head: 3, look: [0.5, 0.2], fx: { ...FACES.neutral.fx, smile: 0.3 } };
  const P = perform(r, [
    { t: 0, pose: ST },
    // eyes on the shock, then the reach: weight forward onto the front foot, both hands land on the bike
    { t: 0.45, pose: { look: [0.9, 0.5], headNod: 8, fx: { ...FACES.suspicious.fx } } },
    { t: 0.85, pose: { lean: 8, torso: 10, spine: 10, crouch: 12, hipShift: -6, hand: { L: 'open', R: 'open' }, handDir: { L: 200, R: 195 } }, speed: 1.3 },
    // anticipation: the seat is at his shoulder height, so he dips first (knees bend, a breath in) ...
    { t: 1.2, pose: { crouch: 34, shrug: -4, spine: 14, lean: 6, sq: 0.97, fx: { open: 0.62, browRaise: 0.4, mouthOpen: 0, mouthWide: 0.3, smile: 0, squint: 0.2 } }, speed: 1.6 },
    // ... THE PUSH: springs up onto his toes and drops his weight down through locked arms: chest over the hands, shoulders
    // jammed up to the ears (compression), back leg straight with the heel up, front knee bent, face strains (teeth)
    { t: 1.6, pose: { crouch: -24, sq: 1.03, shrug: 38, lean: 17, torso: 24, spine: 22, pelvis: 8, hipShift: -20, feet: { L: [-8, 30, -64, 0.6], R: [16, 0, 34, 0] },
      fx: { ...FACES.frustrated.fx, browTilt: 0.6 } }, antic: 0.1, speed: 1.9 },
    // release: the tail springs up under his hands and knocks him back down onto flat feet: surprise
    { t: 2.02, pose: { crouch: 26, sq: 0.97, shrug: 6, lean: -4, torso: -4, spine: -20, pelvis: -4, hipShift: 8, feet: { L: [-8, 0, -46, 0], R: [16, 0, 30, 0] }, fx: { ...FACES.shocked.fx, mouthOpen: 0.5 } }, speed: 2.2 },
    // delighted: two quick test pumps (little hops onto the toes)
    { t: 2.45, pose: { crouch: 4, shrug: 12, lean: 8, torso: 12, spine: 8, sq: 1, fx: { ...FACES.excited.fx, mouthOpen: 0.5 } }, speed: 1.6 },
    { t: 2.58, pose: { crouch: -14, shrug: 26, feet: { L: [-8, 20, -56, 0.4], R: [16, 0, 34, 0] } }, speed: 2.2 },
    { t: 2.78, pose: { crouch: 14, shrug: 6, feet: { L: [-8, 0, -46, 0], R: [16, 0, 30, 0] } }, speed: 2 },
    { t: 2.96, pose: { crouch: -14, shrug: 26, feet: { L: [-8, 20, -56, 0.4], R: [16, 0, 34, 0] } }, speed: 2.2 },
    { t: 3.22, pose: { crouch: 6, shrug: 4, lean: 4, torso: 6, spine: 2, feet: { L: [-8, 0, -46, 0], R: [16, 0, 30, 0] } }, speed: 1.6 },
    // a proud pat on the tail with the right hand, then he straightens and gives us the smug thumbs up (left hand stays on)
    { t: 3.95, pose: { crouch: 0, lean: 0, torso: 0, spine: -8, hips: 8, hipShift: 14, headYaw: 30, look: [-0.2, 0], hand: { R: 'thumb' }, handDir: { R: -90 }, hands: { R: [150, 640, 90] }, fx: { ...FACES.smug.fx } }, speed: 1.2 },
  ], ST);
  const reach = E.io(clamp((r - 0.72) / 0.3)), patUp = r > 3.38 && r < 3.6 ? Math.sin(Math.PI * (r - 3.38) / 0.22) * 0.1 : 0, rOff = 1 - E.io(clamp((r - 3.85) / 0.25));
  const Lw = bikeToWorld(-0.64, 0.995, 0.07, dy, 0, pitch), Rw = bikeToWorld(-0.84, 0.975, -0.06, dy, 0, pitch); Rw[1] += patUp;
  const a = { id: 'ujangR', rig: 'C', x: HERO.x, z: 1.45, y: GY, face: 8, cheat: 0.45, cheatB: 0.15, ...addPose(breath(t, 8), P),
    handsW: reach > 0 ? { L: Lw, R: Rw } : undefined, handsAbsW: { L: reach, R: reach * rOff } };
  const C = I7CAM[id];
  return scene({ light: 'workshop', actors: [a], hero: { ...HERO, dy, pitch }, cam: cam(C[0], C[1], C[2]), dof: { cinf: 2.5 }, shadow: { ext: 5, c: [-0.3, 1.8] }, mb: 0.25 });
}
// ---------- R11 B5: Bos hears the number. A DELAYED reaction told by the body: he doesn't get it (a blink, a polite smile),
// the penny drops (eyes widen slowly, the smile dies), the take: a sharp anticipation down-and-in, then he is thrown back into
// a C-curve (spine bowed back, chest open, hands flung up and out, one foot steps back), a held beat, then the double take
// forward into an S-curve hunch toward us (chin out, hands clawing the air) - no shaking, every move has a settle
function B5(t) {
  const r = t - T0.B5;
  const P = perform(r, [
    { t: 0, pose: { ...REST_B, fx: { ...FACES.neutral.fx, smile: 0.35 } } },
    { t: 0.35, pose: { headNod: 4, fx: { smile: 0.45, lid: 0.2 } } },
    { t: 0.9, pose: { fx: { ...FACES.confused.fx, mouthOpen: 0.05 }, head: 6 } , speed: 0.8 },
    { t: 1.35, pose: { fx: { open: 1.0, pupil: 0.6, lid: 0, smile: -0.1, mouthOpen: 0.1, browRaise: 0.6 }, head: 0 }, speed: 0.7 },
    { t: 1.62, pose: { crouch: 22, spine: 18, lean: 5, shrug: -6, headNod: 12, hands: { L: [40, 470, 80], R: [-40, 480, 80] }, fx: { open: 0.3, squint: 0.6, browTilt: 0.8 } }, speed: 2.0 },
    { t: 1.85, pose: { crouch: -26, sq: 1.08, shrug: 44, spine: -40, pelvis: -6, lean: -9, headNod: -14, feet: { L: [-8, 0, 10, 0], R: [26, 0, -46, 0.2] },
      hands: { L: [-210, 800, 120], R: [230, 830, 110] }, hand: { L: 'open', R: 'open' }, handDir: { L: 300, R: 240 }, fx: { ...FACES.shocked.fx } }, antic: 0, speed: 2.4, damp: 0.7 },
    { t: 2.9, pose: { crouch: 18, sq: 0.98, shrug: 26, spine: 30, pelvis: 6, lean: 10, headNod: 6, head: -4, hands: { L: [-150, 640, 160], R: [165, 660, 160] }, hand: { L: 'grip', R: 'grip' },
      fx: { ...FACES.panic.fx, teeth: 0, mouthOpen: 1.15, mouthWide: 0.6 } }, antic: 0.3, speed: 2.0 },
    { t: 3.7, pose: { crouch: 10, spine: 18, shrug: 18, lean: 6 }, speed: 0.9 },
  ], REST_B);
  const sec = { headNod: settle(r, 1.92, 7, 2.2, 0.7) + settle(r, 2.98, 5, 2.4, 0.6), shrug: settle(r, 1.9, 8, 2.0, 0.6) };
  const a = { id: 'bosR', rig: 'C', x: 9.0, z: 4.7, y: PY, face: -15, cheat: 0.8, cheatB: 0.6, sweat: r > 2.0, ...addPose(breath(t, 3), P, sec) };
  return scene({ light: 'closeup', actors: [a], cam: cam([9.36, 1.16, 7.75], [8.95, 1.3, 4.7], 31), dof: { cinf: 6 }, shadow: { ext: 5, c: [9, 4.7] }, mb: 0.3, yard: 120 });
}
export function buildShots() {
  const F = { I7S: (t) => I7(t, 'I7S'), I7R: (t) => I7(t, 'I7R'), I7F: (t) => I7(t, 'I7F'), B4, B5, P1: (t) => perfShot(t, 'P1', true), WS: (t) => walkFixed(t, 'WS', 'casual', 'side'), F5 };
  return Object.keys(D).map((id) => ({ id, dur: D[id], su: 0.5, fn: (u, lf, t) => F[id](t) }));
}
