// Rig test (private, not for posting): the 2.5D character rig (sz/rig2.js) acting a short dialogue in courtyard A.
// Ujang walks in, turns to us and introduces himself (wave, hand on chest, a sweep at the tank, thumbs-up, hands on hips)
// while the camera circles him, so the drawing turns by itself. The boss walks in: "Paling jago?" and blames him for the
// crate. Ujang shrinks, scratches his head with a sheepish grin, turns his back and slinks off; the boss crosses his arms.
// Characters are placed by a world heading (face); the drawn angle is that heading seen from each shot's camera.
import { K, E, clamp, lerp, idle, blinkAt, walkPath } from './sz/act.js';
import { lipsync, walk3, UJANG, BOS } from './sz/rig2.js';
import { VO } from './rig_vo.js';

const cam = (pos, look, fov = 40, o = {}) => ({ pos, look, fov, ...o });
export const SUBS = [];
export const END = { top: '', big: '', sub: [] };

// ---------- timeline (s) ----------
export const T = { uj: 1.05, bos: 5.7, he: 11.0, ha: 13.1, end: 16.75 };
const at = (clip, s) => clip + s;   // a time inside a voice clip -> scene time
const SH = { R1: 0, R2: 1.95, R3: 3.0, R4: 5.5, R5: 7.95, R6: 9.47, R7: 10.85, R8: 12.4, R9: 14.75 };

// ---------- places (zone A, the courtyard) ----------
const U = { x: -0.6, z: 1.9 }, B = { x: 0.28, z: 2.78 };   // the boss stops a little nearer the camera than Ujang (a diagonal two-shot)
const hd = (a, b) => Math.atan2(b.x - a.x, b.z - a.z) * 180 / Math.PI;   // world heading from a to b (deg; 0 = +z, 90 = +x)
const wrapA = (a) => ((((a + 180) % 360) + 360) % 360) - 180;
const U2B = hd(U, B), B2U = hd(B, U);
const off = (p, h, d) => ({ x: p.x + d * Math.sin(h * Math.PI / 180), z: p.z + d * Math.cos(h * Math.PI / 180) });
const P3 = (p, y) => [p.x, y, p.z];

// ---------- speech: visemes from the words, mouth size from the loudness of the take ----------
const SP = {}; for (const k in VO) SP[k] = { ...VO[k], lip: lipsync(VO[k].words) };
for (const k in SP) { const w = SP[k].words; SP[k].span = [w[0].s - 0.06, w[w.length - 1].e + 0.1]; }
function speech(k, t0, t, restFace) {   // restFace: between sounds the face keeps its own mouth (a grin, a frown) instead of the rest shape
  const S = SP[k], r = t - t0 + 0.035;   // mouth shapes lead the sound by about a frame
  if (r < S.span[0] || r > S.span[1]) return {};
  const i = Math.round(r * 100), e = i >= 0 && i < S.env.length ? S.env.charCodeAt(i) - 48 : 0, v = S.lip(r);
  const open = 'AEIOUKL'.includes(v) && e < 9 ? 'X' : v;   // the take is silent here: lips together
  if (restFace && open === 'X') return {};
  return { talk: open, mouthOpen: 0.5 + 0.8 * clamp((e - 12) / 24) };
}

// ---------- Ujang ----------
const UW = walkPath(U.x - 1.05, 1, 0.9, 0.42, 2, -0.45);          // 2 steps + a braking half step, at rest by t = 0.95
const UOUT = { t0: 12.52, v: 1.0, stride: 0.44, head: 190 };      // slinks off at the end, away from us into the yard (stops short of the table)
const uOutDist = (t) => { const r = t - UOUT.t0; return r <= 0 ? 0 : r < 0.25 ? UOUT.v * r * r / 0.5 : Math.min(UOUT.v * (r - 0.125), 2.9); };   // (out of every shot before he would reach the table)
const STEP = (t, t0, d = 0.16, h = 30) => (t > t0 && t < t0 + d ? h * Math.sin(Math.PI * (t - t0) / d) : 0);   // a quick foot lift (turning in place)
const HIP = { L: [-128, 445, 6], R: [128, 445, 6] }, REST = { L: [-112, 380, 10], R: [112, 380, 10] };

function ujang(t) {
  const id = idle(t, 1.3, 1), sp = { ...speech('uj', T.uj, t), ...speech('he', T.he, t, true) };
  const base = { id: 'ujangR', x: U.x, z: U.z, face: 30, ex: 'happy', sq: id.sq, capLag: id.capLag, blink: blinkAt(t, [0.5, 2.98, 5.95, 8.4, 10.75]), ...sp };
  // 1. walks in from the left, eyes on us before the body turns
  if (t < UW.tEnd) {
    const w = walk3(UW.dist(t), UJANG, { stride: 0.42, end: UW.len }), brake = clamp((t - (UW.tEnd - 0.47)) / 0.47);
    return { ...base, x: UW.x(t), face: 90, feet: w.feet, hands: w.hands, crouch: w.crouch, sq: w.sq, leanF: 4.5 * (1 - brake), head: w.head, capLag: w.capLag,
      headYaw: K(t, [[0.45, 0], [0.85, -38]]), look: [K(t, [[0.4, 0], [0.6, -1]]), 0] };
  }
  // 2. turns to us (the head arrives first, the body overshoots a touch and settles), the wave goes up on "Halo!"
  if (t < SH.R2) {
    const face = K(t, [[UW.tEnd, 90], [1.2, 26], [1.34, 30]]), hdir = K(t, [[UW.tEnd, 52], [1.1, 30]]);
    const up = K(t, [[0.95, 0], [1.24, 1.05], [1.34, 1]]), wav = Math.sin(2 * Math.PI * 3.3 * (t - 1.12)) * clamp((t - 1.12) / 0.1) * (1 - clamp((t - 1.78) / 0.14));
    const halo = Math.exp(-Math.pow((t - 1.24) / 0.12, 2));
    return { ...base, face, headYaw: hdir - face, look: [lerp(-1, 0, clamp((t - 0.95) / 0.15)), 0],
      feet: { L: [-4, STEP(t, 0.97), 24, 0], R: [4, STEP(t, 1.08), -20, 0] }, crouch: 12 * Math.exp(-Math.pow((t - 1.0) / 0.06, 2)) - 6 * halo, sq: id.sq + 0.035 * halo,
      hands: { L: lerp([-118, 386, 30], REST.L, clamp((t - 0.95) / 0.3)), R: lerp([118, 386, -10], [178 + 14 * wav, 846, 36], up) }, hand: { R: up > 0.4 ? 'open' : 'mitten' }, handRot: { R: 26 * wav },
      brows: { tilt: -0.2, raise: 0.6 }, headNod: -6 * halo, head: 5 * halo + 2 * id.head / 2.4 };
  }
  // 3. "Saya Ujang," hand pats his chest twice, the other on the hip, chin up on his name
  if (t < SH.R3) {
    const k = E.out(clamp((t - SH.R2) / 0.14)), pat = Math.exp(-Math.pow((t - at(T.uj, 1.06)) / 0.05, 2)) + Math.exp(-Math.pow((t - at(T.uj, 1.34)) / 0.05, 2));
    const proud = E.io(clamp((t - at(T.uj, 1.3)) / 0.2)) * (1 - E.io(clamp((t - 2.82) / 0.16)));
    return { ...base, ex: proud > 0.5 ? 'happy' : 'talk', eyes: proud > 0.5 ? 'happy' : 'dot', brows: { tilt: -0.1, raise: 0.4 + 0.4 * proud },
      hands: { L: lerp(REST.L, HIP.L, E.out(clamp((t - SH.R2) / 0.2))), R: K(t, [[SH.R2, [178, 846, 36]], [SH.R2 + 0.11, [168, 660, 84], 'in'], [SH.R2 + 0.24, [8, 560, 112], 'out']]).map((v, i) => (i === 2 ? v - 16 * pat : v)) }, hand: { L: 'fist', R: 'open' }, handDir: { R: 196 },
      headNod: -7 * proud, head: 3 * proud + id.head * 0.4, sq: id.sq + 0.025 * proud, crouch: 4 * pat, look: [0, -0.2 * proud] };
  }
  // 4. "montir tank" — a sweep back at the tank (head and eyes follow the hand), then "paling jago" thumbs-up with a pump,
  //    "di sini!" both fists on the hips, chest out
  if (t < SH.R4 + 0.2) {
    const sw = K(t, [[3.0, 0], [3.24, 1.05], [3.34, 1]]) * (1 - E.io(clamp((t - 3.78) / 0.24)));
    const th = E.out(clamp((t - 3.93) / 0.12)), pre = Math.exp(-Math.pow((t - 3.86) / 0.05, 2)) * (1 - th), pump = Math.exp(-Math.pow((t - at(T.uj, 3.34)) / 0.07, 2));
    const hips = E.io(clamp((t - 4.52) / 0.24)), sini = Math.exp(-Math.pow((t - at(T.uj, 3.8)) / 0.08, 2));
    const look = K(t, [[3.02, 0], [3.2, -46, 'out'], [3.62, -40], [3.86, 0, 'io']]);
    const SWP = [-318, 612, -24], L = lerp(lerp(lerp(HIP.L, REST.L, E.io(clamp((t - 3.0) / 0.12))), SWP, sw), HIP.L, hips);
    const R0 = lerp([8, 560, 112], REST.R, E.io(clamp((t - 3.0) / 0.18))), R1 = lerp([110, 520, 96], [150, 578, 150 + 40 * pump], th);
    const R = hips > 0 ? lerp(R1, HIP.R, hips) : th > 0 || pre > 0.01 ? lerp(R0, R1, Math.max(th, 0.6 * pre)) : R0;
    return { ...base, face: 30 - 8 * sw, headYaw: look + 8 * sw, look: [look / 46, 0], eyes: sw > 0.3 ? 'dot' : th > 0.5 ? 'happy' : undefined, brows: { tilt: -0.2, raise: 0.5 },
      hands: { L, R }, hand: { L: hips > 0.3 ? 'fist' : sw > 0.15 ? 'open' : 'mitten', R: hips > 0.5 ? 'fist' : th > 0.3 ? 'thumb' : 'mitten' }, handDir: sw > 0.15 && hips < 0.3 ? { L: 182 } : undefined,
      sq: id.sq + 0.05 * pump - 0.03 * pre + 0.04 * hips, crouch: 10 * pre - 6 * pump + 8 * sini, headNod: -4 * pump - 9 * hips, head: 4 * pump + id.head * 0.4, leanF: -3 * hips };
  }
  // 5. the boss walks in. Ujang holds the pose, grinning; on "jago?" the grin drains, his head turns to the boss, he sweats
  if (t < SH.R5) {
    const drain = clamp((t - 6.5) / 0.12), turn = E.io(clamp((t - 6.82) / 0.3)), drop = E.io(clamp((t - 7.25) / 0.3));
    return { ...base, ex: drain > 0.5 ? 'neutral' : 'happy', eyes: drain > 0.5 ? 'dot' : 'happy', mouth: drain > 0.5 ? 'flat' : 'grin', brows: drain > 0.5 ? { tilt: -0.3, raise: 0.35 } : { tilt: -0.2, raise: 0.6 },
      hands: { L: lerp(HIP.L, REST.L, drop), R: lerp(HIP.R, REST.R, drop) }, hand: { L: drop > 0.5 ? 'mitten' : 'fist', R: drop > 0.5 ? 'mitten' : 'fist' },
      face: 30 + 14 * turn, headYaw: (U2B - 30 - 14) * 0.82 * turn, look: [turn, 0], headNod: -9 * (1 - drain) + 3 * turn, leanF: -3 * (1 - drop), sweat: t > 7.3, head: id.head * 0.4 };
  }
  // 6. faces the boss; scared, hands up, flinches on "KA-MU!"
  const faceB = U2B - 8;
  if (t < SH.R7) {
    const ka = at(T.bos, 4.42), fl = Math.exp(-Math.pow((t - ka) / 0.09, 2)) + 0.8 * Math.exp(-Math.pow((t - ka - 0.22) / 0.09, 2)), up = E.out(clamp((t - 9.45) / 0.18));
    return { ...base, face: faceB, ex: 'scared', hands: { L: lerp(REST.L, [-98, 598, 112], up), R: lerp(REST.R, [102, 606, 116], up) }, hand: { L: up > 0.4 ? 'open' : 'mitten', R: up > 0.4 ? 'open' : 'mitten' }, handDir: up > 0.4 ? { L: -96, R: -84 } : undefined,
      leanF: -5 - 5 * fl, crouch: 14 + 18 * fl, sq: 0.97 - 0.05 * fl, headNod: -4 - 5 * fl, look: [0.2, 0], sweat: true };
  }
  // 7. sheepish: a nervous grin, scratches the back of his head, then turns his back and slinks off to the left
  const laugh = [0.068, 0.308, 0.468, 0.992, 1.157].reduce((m, b) => m + Math.exp(-Math.pow((t - T.he - b) / 0.05, 2)), 0);
  const down = E.io(clamp((t - 10.95) / 0.2)), scr = E.io(clamp((t - 11.1) / 0.26)) * (1 - E.io(clamp((t - 12.0) / 0.25))), jig = Math.sin(2 * Math.PI * 8.5 * (t - 11.2));
  if (t < UOUT.t0) {
    const hdir = K(t, [[11.25, faceB], [11.5, faceB - 22, 'io'], [11.85, faceB - 22], [12.32, UOUT.head, 'io']]);
    const face = K(t, [[11.9, faceB], [12.42, UOUT.head + 6], [12.52, UOUT.head]]);
    return { ...base, face, headYaw: hdir - face, ex: 'happy', eyes: t < 11.55 ? 'dot' : 'happy', mouth: 'teeth', brows: { tilt: -0.9, raise: 0.55 }, sweat: true,
      hands: { L: lerp([-98, 598, 112], REST.L, down), R: lerp(lerp([102, 606, 116], REST.R, down), [118, 792 + 8 * jig, 10], scr) }, hand: { L: 'mitten', R: 'mitten' },
      head: 7 * scr + 2 * jig * scr, crouch: 10 * (1 - down) + 5 + 7 * laugh, sq: id.sq + 0.02 * laugh, headNod: 3 * laugh, feet: { L: [-4, STEP(t, 12.05), 24, 0], R: [4, STEP(t, 12.2), -20, 0] } };
  }
  const d = uOutDist(t), w = walk3(d, UJANG, { stride: UOUT.stride }), p = off(U, UOUT.head, d), wk = E.io(clamp((t - UOUT.t0) / 0.32));
  return { ...base, ...p, face: UOUT.head, ex: 'happy', eyes: 'happy', mouth: 'teeth', brows: { tilt: -0.9, raise: 0.55 }, sweat: t < 12.9,
    feet: { L: lerp(UJANG.stance.L, w.feet.L, wk), R: lerp(UJANG.stance.R, w.feet.R, wk) }, hands: { L: lerp(REST.L, w.hands.L, wk), R: lerp(REST.R, w.hands.R, wk) }, crouch: w.crouch + 6, sq: w.sq, head: w.head, capLag: w.capLag, leanF: 7 * clamp((t - UOUT.t0) / 0.25), headNod: 4 };
}

// ---------- the boss ----------
const BWALK = { head: -72, stride: 0.4, v: 0.8, steps: 4 }, BW = walkPath(0, 1, BWALK.v, BWALK.stride, BWALK.steps, 4.6);   // stops at t 7.1
const BS = off(B, BWALK.head, -BW.len);
const ADV = (t) => 0.34 * E.io(clamp((t - 8.42) / 0.42));   // he closes in on Ujang during "Kemarin..." (in the close shot: feet out of frame)
const bossAt = (t) => off(B, B2U, ADV(t));
export const BOS_STEPS = BW.contacts.filter((c) => c > SH.R4 - 0.1);
// sound cues for audio/rig_mix.py: when a foot lands, when a sleeve rubs, when a hand pats the chest
const exitSteps = []; for (let k = 1; UOUT.stride * k <= 2.9; k++) { const d = UOUT.stride * k, r = d < UOUT.v * 0.125 ? Math.sqrt(d * 0.5 / UOUT.v) : d / UOUT.v + 0.125; if (UOUT.t0 + r < T.end) exitSteps.push(+(UOUT.t0 + r).toFixed(3)); }
export const CUE = {
  he: T.he, ha: T.ha,
  ujSteps: [...UW.contacts.filter((c) => c >= 0), 1.13, 1.24, 12.21, 12.36, ...exitSteps], ujLight: [1.13, 1.24, 12.21, 12.36],
  bosSteps: [...BW.contacts.filter((c) => c > SH.R4), 10.16],
  rub: [[1.0, 0.9], [1.95, 0.7], [3.0, 1.0], [3.86, 0.7], [4.56, 0.8], [7.25, 0.6], [7.96, 1.0], [9.45, 0.9], [10.95, 0.6], [11.02, 0.9], [11.12, 0.5], [12.0, 0.7], [at(T.ha, 0.12), 0.5]],
  pat: [at(T.uj, 1.06), at(T.uj, 1.34)], thrust: 8.04,
};
const CROSS = { L: [70, 522, 64], R: [-70, 538, 70] }, FB = -100;   // the boss faces -x while he talks (a cheat between Ujang and the camera)
function bos(t) {
  if (t < SH.R4 - 0.1) return null;
  const id = idle(t, 0.4, 1), sp = { ...speech('bos', T.bos, t), ...speech('ha', T.ha, t, true) };
  const P0 = bossAt(t), base = { id: 'bosR', x: P0.x, z: P0.z, face: FB, ex: 'smug', sq: id.sq, blink: blinkAt(t, [7.85, 11.15, 12.9]), ...sp };
  const BACK = { L: [-34, 430, -78], R: [34, 430, -78] };
  // 1. strolls in, hands behind his back, eyes on Ujang ("Paling" under his breath)
  if (t < BW.tEnd) {
    const w = walk3(BW.dist(t), BOS, { stride: BWALK.stride, end: BW.len, lift: 40 }), p = off(BS, BWALK.head, BW.dist(t));
    return { ...base, ...p, face: BWALK.head, feet: w.feet, hands: BACK, crouch: w.crouch * 0.8, sq: w.sq, head: w.head * 0.6, leanF: 2, headYaw: K(t, [[5.6, 0], [6.1, -22]]), look: [-0.8, 0] };
  }
  // 2. "...jagooo?" leans in at Ujang, one brow up, head cocked
  if (t < 7.95) {
    const k = E.io(clamp((t - BW.tEnd) / 0.25)), go = E.out(clamp((t - at(T.bos, 0.99)) / 0.25));
    const st = E.io(clamp((t - BW.tEnd - 0.05) / 0.22));
    return { ...base, face: lerp(BWALK.head, -55, k), headYaw: -22, hands: BACK, feet: { L: [-6, STEP(t, BW.tEnd + 0.05, 0.22, 16), 22 * st, 0], R: [6, 0, -22 * st, 0] }, leanF: 7 * go, head: -9 * go + id.head * 0.3, headNod: 5 * go, brows: { tilt: 0.25, raise: 0.35, one: 1.0 * go }, eyes: 'half', look: [-0.9, 0.1] };
  }
  // 3. "Kemarin peti saya jatuh gara-gara kamu!" points at Ujang, jabbing on the stresses; steps in on "KA-MU!"
  const jab = [0.53, 0.75, 3.36, 3.88, 4.15, 4.42, 4.62].reduce((m, s, i) => m + (i > 4 ? 1.4 : 1) * Math.exp(-Math.pow((t - at(T.bos, s)) / 0.06, 2)), 0);
  const point = K(t, [[8.02, 0], [8.2, 1.05], [8.28, 1]]), pull = E.io(clamp((t - 7.95) / 0.09)), stomp = E.io(clamp((t - 10.02) / 0.14));
  if (t < 10.95) {
    return { ...base, ex: 'angry', hands: { L: lerp(BACK.L, [-104, 370, 8], E.io(clamp((t - 7.96) / 0.25))), R: lerp(lerp(BACK.R, [70, 610, 40], pull), [24, 628, 236 + 26 * jab], point) }, headYaw: -22 * (1 - E.io(clamp((t - 7.95) / 0.3))),
      face: K(t, [[7.95, -55], [8.15, FB]]), hand: { R: point > 0.3 ? 'point' : 'mitten' }, leanF: 7 + 5 * stomp + 2 * jab, head: -4 + id.head * 0.3, headNod: 4 * jab, brows: { tilt: 0.9, raise: -0.1 }, sq: id.sq - 0.02 * jab,
      feet: { L: [-6, STEP(t, 10.02, 0.14, 26), 22 + 50 * stomp, 0], R: [6, 0, -22, 0] }, crouch: 8 * Math.exp(-Math.pow((t - 10.18) / 0.07, 2)) };
  }
  // 4. crosses his arms, shakes his head, watches Ujang slink off, then gives us a tired look
  const cr = E.back(clamp((t - 11.02) / 0.3)), sigh = E.io(clamp((t - at(T.ha, 0.1)) / 0.3)) * (1 - E.io(clamp((t - at(T.ha, 0.75)) / 0.3)));
  const hadeuh = clamp((t - at(T.ha, 0.8)) / 0.15) * (1 - clamp((t - at(T.ha, 1.95)) / 0.2)), shake = 13 * Math.sin(2 * Math.PI * 1.5 * (t - at(T.ha, 0.8))) * hadeuh
    + 6 * Math.sin(2 * Math.PI * 1.8 * (t - at(T.ha, 2.1))) * clamp((t - at(T.ha, 2.1)) / 0.1) * (1 - clamp((t - at(T.ha, 3.2)) / 0.2));
  const follow = t > 11.6 ? clamp(wrapA(hd(P0, ujang(t)) + 35), -75, 75) * E.io(clamp((t - 11.6) / 0.4)) : 0, toUs = E.io(clamp((t - at(T.ha, 1.9)) / 0.3));
  return { ...base, face: K(t, [[11.0, FB], [11.4, -35]]), ex: 'tired', brows: { tilt: 0.5, raise: 0 }, hands: { L: lerp([-104, 370, 8], CROSS.L, cr), R: lerp([24, 628, 236], CROSS.R, cr) }, hand: { L: cr > 0.4 ? 'fist' : 'mitten', R: cr > 0.4 ? 'fist' : 'point' },
    leanF: 7 * (1 - cr) - 2 * cr, feet: { L: [-6, 0, 72 - 50 * cr, 0], R: [6, 0, -22, 0] }, headYaw: shake + follow * (1 - Math.max(toUs, 0.6 * hadeuh)), look: [toUs > 0.5 ? 0 : -0.5, 0], head: id.head * 0.4 + 4 * hadeuh,
    headNod: 3 + 9 * sigh, sq: id.sq - 0.03 * sigh, crouch: 7 * sigh, blink: sigh > 0.5 ? 1 : base.blink, brows: toUs > 0.5 ? { tilt: 0.3, raise: 0.25, one: 0.8 } : { tilt: 0.5, raise: 0 } };
}

// ---------- shots ----------
const LOOK_U = (y = 1.1) => P3(U, y);
function orbit(h, r, y) { const p = off(U, h, r); return [p.x, y, p.z]; }
export function buildShots() {
  const scene = (t) => ({ set: 'pabrik', sun: [-34, 58, 40], sunI: 2.6, actors: [ujang(t), bos(t)].filter(Boolean), ov: { noSub: true }, bl: { sat: 1.0 } });
  const kick = (t0, amp) => ({ f: Math.round(t0 * 30), amp });
  return [
    // R1: wide 3/4 from the front-right, the tank on the dock behind: Ujang walks in, turns to us, waves
    { id: 'R1', dur: SH.R2 - SH.R1, fn: (u, lf, t) => { const k = E.io(u); return { ...scene(t), mb: 0.5, cam: cam(lerp([2.25, 1.22, 5.45], [2.05, 1.2, 5.0], k), lerp([-1.1, 1.02, 1.75], [-0.72, 1.06, 1.85], E.io(clamp(t / 1.2))), 40), dof: { cinf: 6 }, shadow: { ext: 9 } }; } },
    // R2: medium, nearly frontal, a slow push in: "Saya Ujang,"
    { id: 'R2', dur: SH.R3 - SH.R2, fn: (u, lf, t) => { const k = E.io(u); return { ...scene(t), mb: 0.5, cam: cam(lerp([0.5, 1.3, 4.05], [0.42, 1.3, 3.8], k), LOOK_U(1.12), 34), dof: { cinf: 9 }, shadow: { ext: 6 } }; } },
    // R3: the camera circles him from front-right to front-left while he talks: the drawing turns with it (no smear: the subject holds still)
    { id: 'R3', dur: SH.R4 - SH.R3, fn: (u, lf, t) => { const k = E.io(u); return { ...scene(t), mb: 0, cam: cam(orbit(lerp(68, 6, k), lerp(2.7, 2.45, k), lerp(1.22, 1.32, k)), LOOK_U(1.1), 38), dof: { cinf: 8 }, shadow: { ext: 7 } }; } },
    // R4: two-shot from the front: the boss strolls in from the right
    { id: 'R4', dur: SH.R5 - SH.R4, fn: (u, lf, t) => { const k = E.io(u); return { ...scene(t), mb: 0.5, cam: cam(lerp([0.7, 1.12, 6.3], [0.62, 1.1, 5.95], k), [-0.2, 1.0, 2.4], 46), dof: { cinf: 6 }, shadow: { ext: 8 } }; } },
    // R5: the boss, 3/4 from Ujang's side, pointing off-screen at him: "Kemarin peti saya jatuh" (fence and trees behind)
    { id: 'R5', dur: SH.R6 - SH.R5, fn: (u, lf, t) => { const k = E.io(u), Bt = bossAt(t), c = off(Bt, FB + 55, lerp(2.15, 2.0, k)), l = off(Bt, FB, 0.2); return { ...scene(t), mb: 0.5, cam: cam([c.x, 1.3, c.z], [l.x, 1.17, l.z], 36), dof: { cinf: 10 }, shadow: { ext: 6 } }; } },
    // R6: side-on two-shot, low: the finger in Ujang's face on "gara-gara kamu!" (a kick on KA-MU)
    { id: 'R6', dur: SH.R7 - SH.R6, fn: (u, lf, t) => { const k = E.io(u), Bt = bossAt(t), M = { x: (U.x + Bt.x) / 2, z: (U.z + Bt.z) / 2 }, c = off(M, U2B - 90, lerp(3.2, 3.05, k)); return { ...scene(t), mb: 0.5, kick: kick(at(T.bos, 4.42), 0.02), cam: cam([c.x, 1.12, c.z], [M.x, 1.02, M.z], 50), dof: { cinf: 9 }, shadow: { ext: 7 } }; } },
    // R7: Ujang alone, a nervous grin at us and a scratch of the head, then he turns away
    { id: 'R7', dur: SH.R8 - SH.R7, fn: (u, lf, t) => { const k = E.io(u), c = off(U, 0, lerp(2.3, 2.15, k)); return { ...scene(t), mb: 0.5, cam: cam([c.x, 1.25, c.z], LOOK_U(1.08), 34), dof: { cinf: 9 }, shadow: { ext: 6 } }; } },
    // R8: from the front, the boss near us with his arms crossed; Ujang slinks off into the yard; the boss sighs and shakes his head
    { id: 'R8', dur: SH.R9 - SH.R8, fn: (u, lf, t) => { const k = E.io(u); return { ...scene(t), mb: 0.5, cam: cam(lerp([-1.25, 1.5, 5.9], [-1.12, 1.46, 5.6], k), lerp([-0.3, 0.96, 1.45], [-0.22, 0.92, 1.25], k), 44), dof: { cinf: 6 }, shadow: { ext: 10 } }; } },
    // R9: the boss alone, square to us: "Ujang, Ujang." (the end)
    { id: 'R9', dur: T.end - SH.R9, fn: (u, lf, t) => { const k = E.io(u), Bt = bossAt(t), c = off(Bt, -35, lerp(1.8, 1.62, k)); return { ...scene(t), mb: 0.5, cam: cam([c.x, 1.32, c.z], [Bt.x, 1.24, Bt.z], 30), dof: { cinf: 10 }, shadow: { ext: 6 } }; } },
  ];
}
