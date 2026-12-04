// Action test (private): one short cartoon gag in the factory yard, staged for a 9:16 frame and animated on the principles
// (anticipation, arcs, ease, overlap and drag, squash/stretch, holds), not a slide show.
// Ujang walks up to a parked T-34 with a hammer on his shoulder, taps it in his palm, winds up and whacks the tank's back.
// His arm rings, the engine coughs, the tank lurches BACKWARD at him; he leaps clear; the tank stops dead, the crate on its
// engine deck slides on, teeters on the edge and drops right at his toes. Deadpan to camera. A laugh off-screen, whip pan:
// the boss is in stitches.
import { K, E, clamp, lerp, spring, wobble, hop, walk, walkPath, idle, blinkAt, buzz } from './sz/act.js';
const B = (x, y, z) => [80 + x, y, z];
const cam = (pos, look, fov = 45, o = {}) => ({ pos, look, fov, ...o });
const SUN = [-50, 60, 30];   // sun from the left, fairly high: lights the faces without burning them out, the tank's back and near side

// ---------- timeline (s) ----------
const WALK = walkPath(-4.22, 1, 0.95, 0.42, 3, 0), X1 = -4.22 + WALK.len;   // 3 steps + a braking half step: stops at x -2.75, t 1.77
export const STEPS = WALK.contacts;
// the coughs and the engine catching follow the diesel recording (sputters 0.2 s apart, catches on the third)
export const T = { tap: [2.17, 2.43], wind: 2.62, swing: 3.08, hit: 3.2, cough: [3.5, 3.7], rev: 3.86, revStop: 4.2, leap: 3.92, land: 4.36, edge: 4.32, fall: 4.68, thud: 4.96, c2: 5.18, look: 5.53, laugh: 6.05, whip: 6.15, d1: 6.25, end: 8.1, slap: [7.24, 7.47] };
const LEAP = T.land - T.leap, X_SAFE = -4.08, REV = 1.0;
// the boss laughs on the beats of the recorded laugh (tawa-1.mp3 from 2.75 s, placed at T.laugh)
export const LAUGH_FROM = 2.75;
const HA = [2.96, 3.1, 3.31, 3.52, 3.72, 3.94, 4.17, 4.43].map((b) => T.laugh + b - LAUGH_FROM);

export const SUBS = [];
export const END = { top: '', big: '', sub: [] };

// ---------- the tank ----------
function tankMove(t) {
  let dx = 0, dy = 0, th = 0;
  if (t > T.hit) dy += 0.003 * buzz(t, T.hit, 1, 30, 8);                                                     // the hull rings
  for (const c of T.cough) if (t > c) { const k = t - c; dy += 0.022 * Math.exp(-k * 13) * Math.sin(k * 2 * Math.PI * 15); dx += 0.035 * Math.exp(-k * 9) * Math.sin(k * 2 * Math.PI * 4); th += 0.006 * Math.exp(-k * 10) * Math.sin(k * 2 * Math.PI * 9); }
  if (t > T.cough[0]) dy += 0.0035 * Math.sin(t * 2 * Math.PI * 23);                                          // engine running
  if (t > T.rev && t < T.revStop) {   // reverse: quick pick-up, then flat out; the nose dips as it pulls away
    const u = (t - T.rev) / (T.revStop - T.rev), a = 0.35, v = 1 / (1 - a / 2);
    dx -= REV * (u < a ? v * u * u / (2 * a) : v * (a / 2 + u - a)); th -= 0.022 * Math.sin(Math.PI * Math.min(1, u / 0.6));
  }
  if (t >= T.revStop) { dx -= REV + wobble(t, T.revStop, 0.07, 2.6, 7); th += wobble(t, T.revStop, 0.07, 1.7, 3.0); }   // dead stop: rocks back on its tracks
  dy += 3.0 * Math.abs(Math.sin(th));   // rock on the end of the tracks, not through the ground
  return { dx, dy, drz: th };
}
// a point fixed to the tank (tank-local x, y) in zone coordinates, plus the tank's pitch
function onTank(lx, ly, t) { const m = tankMove(t), c = Math.cos(m.drz), s = Math.sin(m.drz); return [1.5 + m.dx + lx * c - ly * s, m.dy + lx * s + ly * c, m.drz]; }

// ---------- the crate (lies across the engine deck; origin = middle of its base) ----------
const CR = { x: -1.2, y: 1.42, lx: -2.7, hw: 0.397, h: 0.653 }, DECK = -2.95;   // home, its spot on the deck (tank-local x), half width, height
const restY = (r) => -Math.min(...[[-CR.hw, 0], [CR.hw, 0], [-CR.hw, CR.h], [CR.hw, CR.h]].map(([x, y]) => x * Math.sin(r) + y * Math.cos(r)));   // origin height resting on the ground at angle r
const LANDX = 1.5 - REV - 3.45 - 0.05;   // lands on its back face, just off the tank's tail
function crateWorld(t) {
  if (t < T.revStop) return onTank(CR.lx, CR.y, t);
  if (t < T.edge) { const u = (t - T.revStop) / (T.edge - T.revStop); return onTank(CR.lx + (DECK + 0.04 - CR.lx) * (1 - (1 - u) * (1 - u)), CR.y, t); }   // slides on, braking
  const tee = (tt) => { const [ex, ey, tr] = onTank(DECK, CR.y, tt), k = tt - T.edge, phi = (0.12 + 0.09 * Math.sin(k * 2 * Math.PI * 3.4) * Math.exp(-k * 2)) * E.io(clamp(k / 0.08)) + 0.22 * Math.pow(clamp(k / (T.fall - T.edge)), 2.5);
    return [ex + 0.04 * Math.cos(phi + tr), ey + 0.04 * Math.sin(phi + tr), phi + tr]; };   // rocks on the deck edge, then tips
  if (t < T.fall) return tee(t);
  const [x0, y0, r0] = tee(T.fall);
  if (t < T.thud) { const u = (t - T.fall) / (T.thud - T.fall), r = r0 + (Math.PI / 2 - r0) * Math.pow(u, 1.25);
    return [x0 + (LANDX - x0) * E.io(u), Math.max(restY(r), y0 + (restY(Math.PI / 2) - y0) * u * u), r]; }
  const k = t - T.thud, r = Math.PI / 2 + 0.09 * Math.exp(-k * 7) * Math.sin(k * 2 * Math.PI * 2.6);
  return [LANDX - 0.03 * (1 - Math.exp(-k * 12)), restY(r) + 0.07 * Math.abs(Math.sin(Math.min(Math.PI, k * Math.PI / 0.16))) * (k < 0.16 ? 1 : 0), r];
}
const crateMove = (t) => { const [x, y, r] = crateWorld(t); return { dx: x - CR.x, dy: y - CR.y, drz: r }; };

// ---------- Ujang ----------
function ujangX(t) { if (t < WALK.tEnd) return WALK.x(t); if (t < T.leap - 0.05) return X1;   // the leap: pushes off over the take-off, then flies at a steady speed (ballistic)
  const push = clamp((t - (T.leap - 0.05)) / 0.1); return X1 + (X_SAFE - X1) * (t < T.leap + 0.05 ? 0.12 * push * push : 0.12 + 0.88 * clamp((t - T.leap - 0.05) / (LEAP - 0.05))); }
const SH = [378, 400], A0 = -2.55, A1 = -0.12;   // hand angle about the right shoulder: wound up behind the head, level with the shoulder at the hit
const arcHand = (a, r = 200) => [SH[0] + r * Math.cos(a), SH[1] + r * Math.sin(a)];
const swingU = (t) => { const u = clamp((t - T.swing) / (T.hit - T.swing)); return u * u; };   // accelerates into the hit
const HAND_TAP = [415, 585], TAP_ANG = -1.21, PALM = [246, 542];
// the panic flail in the air: arms windmilling, legs running on nothing
function flail(t) { const w = (t - T.leap) * 2 * Math.PI * 6.5;
  return { w, R: [500 + 22 * Math.sin(w), 230 + 26 * Math.cos(w)], ang: 0.35 + 0.25 * Math.sin(w), L: [104 + 26 * Math.cos(w), 262 + 26 * Math.sin(w)],
    feet: [[-20 + 54 * Math.sin(w), 46 + 32 * Math.cos(w), 0.3 * Math.sin(w)], [32 - 54 * Math.sin(w), 46 - 32 * Math.cos(w), -0.3 * Math.sin(w)]] }; }
function ujang(t) {
  const base = { id: 'ujang', x: 80 + ujangX(t), z: 3.85, tool: 'hammer', toolSide: 'R', shoeDir: 1, kneeDir: 1 }, id = idle(t, 1.3, 0.8);
  // 1. walks in, hammer on the shoulder; brakes over the last half step and settles
  if (t < 1.95) {
    const w = walk(WALK.dist(t), { dir: 1, stride: 0.42, end: WALK.len }), s = Math.max(0, t - WALK.tEnd), settle = 12 * Math.exp(-s * 8) * Math.sin(s * 17);
    return { ...base, ex: 'happy', feet: w.feet, crouch: w.crouch + settle, sq: w.sq, lean: w.lean, torso: w.torso, head: w.head + id.head * 0.3, capLag: w.capLag - settle * 0.4,
      armR: [394, 418], toolAng: 0.55 + 0.08 * Math.sin(2 * Math.PI * (w.f - 0.5)) * (w.lean / 5), armL: [196 + 58 * w.arm, 600 - 24 * Math.abs(w.arm)], elbL: 0.6, blink: blinkAt(t, [1.15]) };
  }
  // 2. sizes up the tank; hammer off the shoulder into his palm, two confident taps
  if (t < T.wind) {
    const toPalm = E.io(clamp((t - 1.95) / (T.tap[0] - 1.95))), tapA = K(t, [[T.tap[0], TAP_ANG], [T.tap[0] + 0.13, -0.8, 'out'], [T.tap[1], TAP_ANG, 'in'], [T.tap[1] + 0.08, -1.02, 'out'], [T.tap[1] + 0.16, TAP_ANG, 'io']]);
    const ang = t < T.tap[0] ? lerp(0.55, TAP_ANG, toPalm) : tapA, hit = T.tap.reduce((m, b) => Math.max(m, t > b ? Math.exp(-(t - b) * 16) : 0), 0);
    return { ...base, ex: t < 2.04 ? 'happy' : 'smug', crouch: 5 * hit + 2 * id.sq, sq: id.sq, lean: id.lean + 1.5 * hit, look: clamp((t - 1.95) / 0.08), head: K(t, [[1.95, 0], [2.06, -5, 'out'], [2.32, 3, 'io'], [2.62, 1]]) + 2 * hit,
      armR: lerp([394, 418], HAND_TAP, toPalm), toolAng: ang, armL: lerp([196, 598], [PALM[0], PALM[1] + 9 * hit], E.io(clamp((t - 1.95) / 0.18))), capLag: 4 * hit, blink: blinkAt(t, [2.5]) };
  }
  // 3. wind-up (anticipation): hammer up and back on an arc, body squashes and leans away; a tense hold before the swing
  if (t < T.swing) {
    const k = clamp((t - T.wind) / 0.36), e = E.io(k), trem = t > 2.98 ? Math.sin(t * 90) * 2.5 : 0, top = arcHand(A0);
    const hand = k < 0.5 ? lerp(HAND_TAP, [372, 300], E.io(k / 0.5)) : lerp([372, 300], top, E.io((k - 0.5) / 0.5));
    return { ...base, ex: k > 0.3 ? 'effort' : 'smug', look: 1, crouch: 46 * e, lean: -6 * e, torso: -8 * e, sq: 1 - 0.12 * e, head: -6 * e, capLag: 10 * e,
      armR: [hand[0] + trem, hand[1]], toolAng: k < 0.5 ? lerp(TAP_ANG, -0.4, E.io(k / 0.5)) : lerp(-0.4, A0 + Math.PI / 2, E.io((k - 0.5) / 0.5)), armL: lerp(PALM, [352, 470], e), feet: [[-24 * e, 0, 0], [34 * e, 0, 0]] };
  }
  // 4. the swing (0.12 s, accelerating) with drag on the hammer and a ghost trail; 5. impact frames held
  if (t < T.hit + 0.067) {
    const u = swingU(t), a = lerp(A0, A1, u), r = 200 + 24 * Math.sin(Math.PI * Math.sqrt(u));
    const trail = t < T.hit ? [0.06, 0.04, 0.02].map((d) => { const uu = swingU(t - d), aa = lerp(A0, A1, uu); return [...arcHand(aa, r), aa + Math.PI / 2 - 0.4 * (1 - uu)]; }) : null;
    return { ...base, ex: 'effort', look: 1, crouch: lerp(46, 26, u), lean: lerp(-6, 10, u), torso: lerp(-8, 12, u), sq: 0.88 + 0.2 * Math.sin(Math.PI * Math.min(1, u * 1.25)) + 0.1 * u, head: lerp(-6, 10, u), capLag: lerp(10, -16, u),
      armR: arcHand(a, r), toolAng: a + Math.PI / 2 - 0.4 * (1 - u), trail, armL: lerp([352, 470], [160, 590], u), feet: [[-24, 0, 0], [34, 0, 0]] };
  }
  // 6. recoil: the hammer bounces off, his arm rings (buzz), he winces
  if (t < T.cough[0]) {
    const t0 = T.hit + 0.067, r = t - t0, a = A1 - 0.55 * spring(t, t0, 2.6, 0.45), bz = buzz(t, t0, 1, 23, 6), h = arcHand(a);
    return { ...base, ex: 'effort', look: 1, crouch: 26 * Math.exp(-r * 5), lean: 10 * Math.exp(-r * 6) + 2.5 * bz, torso: 12 * Math.exp(-r * 5), sq: 1 + 0.04 * bz, head: 10 * Math.exp(-r * 6) + 3 * bz, headX: 4 * bz,
      capLag: -16 * Math.exp(-r * 5) + 8 * bz, armR: [h[0] + 9 * bz, h[1] + 6 * buzz(t, t0, 1, 19, 6)], toolAng: a + Math.PI / 2 + 0.12 * bz, armL: [160, 590], feet: [[-24, 0, 0], [34, 0, 0]] };
  }
  // 7. the engine coughs: two flinches, eyes on the tank
  if (t < T.leap - 0.06) {
    const h = hop(t, T.cough[0] + 0.05, { pre: 0.05, dur: 0.2, h: 0.08 }), f2 = t > T.cough[1] ? Math.exp(-(t - T.cough[1]) * 12) : 0, a = A1 - 0.55;
    return { ...base, ex: 'shock', look: 1, y: h.y, sq: h.sq, crouch: h.crouch - 12 * f2, lean: -5 + id.lean, head: -4 + 3 * f2, capLag: h.air ? -10 : 4 * f2, sweat: t > T.cough[0] + 0.1,
      armR: lerp(arcHand(a), [472, 430], E.out(clamp((t - T.cough[0]) / 0.12))), toolAng: lerp(a + Math.PI / 2, 0.5, E.out(clamp((t - T.cough[0]) / 0.12))), armL: lerp([160, 590], [150, 392], E.out(clamp((t - T.cough[0]) / 0.1))), feet: h.air ? [[-26, 18, 0], [34, 22, 0]] : [[-24, 0, 0], [34, 0, 0]] };
  }
  // 8. the tank comes back at him: a panic leap, legs running in the air, arms flailing (they swing into the flail, not jump)
  if (t < T.land) {
    const h = hop(t, T.leap, { pre: 0.06, dur: LEAP, h: 0.4 }), air = t >= T.leap, fl = flail(t), e = E.out(clamp((t - T.leap + 0.04) / 0.09)), r = clamp((t - T.leap) / 0.04);
    return { ...base, ex: 'shock', look: 1, y: h.y, sq: air ? lerp(0.8, 1.16 - 0.1 * Math.sin(Math.PI * h.k), r) : h.sq, crouch: h.crouch, lean: air ? lerp(-6, -13, e) : -6, head: air ? -10 * e : -4, capLag: air ? lerp(6, -22 + 6 * Math.sin(fl.w * 0.5), e) : 6, sweat: true,
      armR: lerp([472, 430], fl.R, e), toolAng: lerp(0.5, fl.ang, e), armL: lerp([150, 392], fl.L, e), feet: air ? fl.feet.map((f, i) => lerp(i ? [38, 0, 0] : [-30, 0, 0], f, e)) : [[-30, 0, 0], [38, 0, 0]] };
  }
  // 9. lands in a deep squash (arms come down), looks up at the crate teetering over him, frozen; 10. it drops at his toes: he flinches, eyes shut
  if (t < T.c2) {
    const h = hop(t, T.leap, { pre: 0.06, dur: LEAP, h: 0.4 }), fl = t > T.thud ? Math.exp(-(t - T.thud) * 7) : 0, up = E.io(clamp((t - T.land - 0.08) / 0.16)) * (1 - E.io(clamp((t - T.thud - 0.05) / 0.2)));
    const trem = Math.sin(t * 70) * (t > T.land + 0.12 ? 1.6 : 0), F = flail(T.land), d = E.out(clamp((t - T.land) / 0.16));
    return { ...base, ex: 'shock', look: 1 - 0.4 * up, lookY: -1.2 * up, y: 0, sq: h.sq * (1 - 0.08 * fl), crouch: h.crouch + 30 * fl, lean: lerp(-13, -6, d) + 0.3 * trem, head: lerp(-10, 0, d) - 12 * up + 6 * fl, headY: -10 * up + 10 * fl, capLag: lerp(-18, 0, d) + 5 * up - 14 * fl, sweat: true,
      blink: t > T.thud && t < T.thud + 0.16 ? 1 : 0, armR: lerp(F.R, [466 - 12 * fl, 520 - 30 * fl + trem], d), toolAng: lerp(F.ang, 2.6, d), armL: lerp(F.L, [160 + 10 * fl, 540 - 30 * fl], d), feet: [[-30, 0, 0], [38, 0, 0]] };
  }
  // 11. frozen, then the eyes slide to us: deadpan
  const k = clamp((t - T.look) / 0.14), dead = t > T.look + 0.08;
  return { ...base, ex: dead ? 'tired' : 'shock', look: 1 - E.io(k), sq: idle(t, 2, 0.4).sq, head: idle(t, 2, 0.3).head, crouch: 2, lean: -6 + 4 * E.io(clamp((t - T.c2) / 0.3)), sweat: !dead || t < T.look + 0.45, blink: blinkAt(t, [T.look + 0.41, 7.25]),
    armR: [454, 490], toolAng: 2.6, armL: [170, 510], feet: [[-30, 0, 0], [38, 0, 0]] };
}

// a point drawn inside Ujang's torso group (design units) after the rig's crouch, torso turn, squash and lean: for effects on the card
function rigPt(s, [x, y], py = 650) {
  const c = s.crouch || 0, tr = (s.torso || 0) * Math.PI / 180, ln = (s.lean || 0) * Math.PI / 180, sq = s.sq ?? 1, sx = 1 / Math.sqrt(sq);
  let dx = x - 300, dy = y - py; const X = 300 + dx * Math.cos(tr) - dy * Math.sin(tr), Y = py + dx * Math.sin(tr) + dy * Math.cos(tr) + c;
  dx = (X - 300) * sx; dy = (Y - 975) * sq; return [300 + dx * Math.cos(ln) - dy * Math.sin(ln), 975 + dx * Math.sin(ln) + dy * Math.cos(ln)];
}
const P_HIT = ujang(T.hit), HEAD_HIT = rigPt(P_HIT, [P_HIT.armR[0] + 180 * Math.sin(P_HIT.toolAng), P_HIT.armR[1] - 180 * Math.cos(P_HIT.toolAng)]);

// ---------- the boss, by the tank's nose ----------
const laughL = (t) => HA.reduce((m, b) => m + Math.exp(-Math.pow((t - b + 0.02) / 0.055, 2)), 0);
function bos(t) {
  const base = { id: 'bos', x: 80 + 3.9, z: 5.35, ex: 'smug', shoeDir: -1, kneeDir: -1 }, id = idle(t, 0.4, 1);
  if (t < T.cough[0]) return { ...base, ...id, armL: [330 + 6 * Math.sin(t * 8), 468], armR: [270, 486], look: -1, blink: blinkAt(t, [1.6, 3.0]) };
  if (t < T.rev) return { ...base, ex: 'neutral', ...id, armL: [330, 468], armR: [270, 486], look: -1, head: 4 };
  const h = hop(t, T.rev + 0.08, { pre: 0.06, dur: 0.32, h: 0.16 });
  if (t < T.thud + 0.25) { const e = E.out(clamp((t - T.rev) / 0.1)); return { ...base, ex: 'shock', y: h.y, sq: h.sq, crouch: h.crouch, armL: lerp([330, 468], [150, 330], e), armR: lerp([270, 486], [450, 330], e), look: -1, lean: h.air ? 6 : wobble(t, T.rev + 0.4, 4, 3, 4), head: wobble(t, T.rev + 0.4, 6, 3, 4) }; }
  if (t < T.laugh) { const k = clamp((t - T.thud - 0.25) / 0.2); return { ...base, ex: 'happy', armL: lerp([150, 330], [250, 540], E.io(k)), armR: lerp([450, 330], [360, 590], E.io(k)), lean: -3 + 1.5 * Math.sin(t * 40) * k, crouch: 6 * k, head: -4 * k, look: -1 }; }
  // laughs on every "HA": rises, head back; points at Ujang, holds his belly; doubles over to slap his knee twice
  const L = laughL(t), k = clamp((t - T.laugh) / 0.22), slap = T.slap.reduce((m, b) => Math.max(m, Math.exp(-Math.pow((t - b) / 0.07, 2))), 0), bent = E.io(clamp((t - T.slap[0] + 0.11) / 0.12)) * (1 - E.io(clamp((t - T.slap[1] - 0.08) / 0.16)));
  return { ...base, ex: 'happy', armL: lerp([250, 540], [36 + 10 * L, 436 - 14 * L], E.back(k)), armR: lerp([360, 590], [388, 800], slap), lean: (-8 - 4 * L) * (1 - bent) + 12 * bent, sq: 1 + 0.06 * L - 0.02,
    crouch: 12 - 22 * L + 34 * bent, head: (-10 - 8 * L) * (1 - bent) + 6 * bent, headY: -6 * L, capLag: 0, look: -1, blink: 0 };
}

export function buildShots() {
  const scene = (t) => ({ set: 'pabrik', sun: SUN, sunI: 2.7, move: { hero: tankMove(t), crate: crateMove(t) }, actors: [ujang(t), bos(t)], ov: { noSub: true }, bl: { sat: 1.0 },
    flash: t >= T.hit && t < T.hit + 0.034 ? 0.15 : 0 });
  const fx = (t) => {
    const out = [], ux = ujangX;
    STEPS.forEach((ts, i) => { const d = t - ts; if (d >= 0 && d < 0.3 && i > 0) out.push({ key: 'step' + (i % 3), kind: 'ring', p: B(ux(ts) + 0.14, 0.02 + 0.18 * 0.3, 3.95), size: 0.3, aspect: 0.5, k: clamp(d / 0.3), s: 1 }); });
    const r = t - T.hit; if (r >= 0 && r < 0.32) { out.push({ key: 'burst', kind: 'burst', on: 'ujang', at: [HEAD_HIT[0] + 30, HEAD_HIT[1]], size: 0.62, k: 1, s: 1.2 * Math.exp(-r * 5) * (0.6 + 0.4 * E.back(clamp(r / 0.07))), roll: 0.3 });
      out.push({ key: 'spark', kind: 'spark', on: 'ujang', at: [HEAD_HIT[0] + 30, HEAD_HIT[1]], size: 0.9, k: clamp(r / 0.3), s: 1 }); }
    const tk = tankMove(t).dx;
    T.cough.forEach((c, i) => { const d = t - c; if (d >= 0 && d < 0.7) out.push({ key: 'cough' + i, kind: 'exhaust', p: B(-2.05 + tk - 0.25 * d, 1.0 + 0.3 * d, 3.55 - i * 0.7), size: 0.75, k: clamp(d / 0.7), s: 1 }); });
    const g = t - T.rev; if (g >= 0 && g < 1.0) out.push({ key: 'roar', kind: 'exhaust', p: B(-2.1 + tk - 0.3 * g, 1.1 + 0.4 * g, 3.2), size: 1.35, k: clamp(g / 1.0), s: 1 });
    const dd = t - (T.rev + 0.08); if (dd >= 0 && dd < 0.9) out.push({ key: 'track', kind: 'dirt', p: B(-2.2 + tk, 0.3, 4.4), size: 0.75, k: clamp(dd / 0.9), s: 1 });
    const lp = t - T.leap; if (lp >= 0 && lp < 0.35) out.push({ key: 'leapdust', kind: 'ring', p: B(X1, 0.02 + 0.18 * 0.6, 3.95), size: 0.6, aspect: 0.5, k: clamp(lp / 0.35), s: 1 });
    const ld = t - T.land; if (ld >= 0 && ld < 0.4) out.push({ key: 'landdust', kind: 'ring', p: B(X_SAFE, 0.02 + 0.18 * 0.7, 3.95), size: 0.7, aspect: 0.5, k: clamp(ld / 0.4), s: 1 });
    const th = t - T.thud; if (th >= 0 && th < 0.9) { out.push({ key: 'thud', kind: 'ring', p: B(LANDX - 0.33, 0.02 + 0.18 * 1.5, 4.25), size: 1.5, aspect: 0.5, k: clamp(th / 0.9), s: 1 }); out.push({ key: 'thud2', kind: 'dirt', p: B(LANDX - 0.33, 0.3, 4.3), size: 0.9, k: clamp(th / 0.9), s: 1 }); }
    return out;
  };
  const kick = (t0, amp) => ({ f: Math.round(t0 * 30), amp });
  return [
    // A: 3/4 from the front-left, low: Ujang walks in toward the tank's back (crate on its deck); the camera trucks with him and settles
    { id: 'A1', dur: T.wind, fn: (u, lf, t) => { const k = E.io(clamp(t / 2.25)); return { ...scene(t), fx: fx(t), mb: 0.6, cam: cam(lerp(B(-6.2, 1.0, 8.0), B(-5.4, 1.0, 8.0), k), lerp(B(-3.2, 1.0, 3.6), B(-2.2, 1.15, 3.4), k), 46), dof: { cinf: 8 }, shadow: { ext: 9 } }; } },
    // B: closer and lower on the wind-up, the hit (flash, kick), the ringing arm and the coughs; a slow push in
    { id: 'B1', dur: T.rev - T.wind, fn: (u, lf, t) => { const k = E.io(u); return { ...scene(t), fx: fx(t), mb: 0.85, kick: kick(T.hit, 0.06), cam: cam(lerp(B(-4.95, 0.95, 7.35), B(-4.75, 0.93, 7.0), k), B(-2.3, 1.15, 3.7), 51), dof: { cinf: 12 }, shadow: { ext: 7 } }; } },
    // C: front-on medium: the tank comes back, he leaps clear (the camera pans with him), the crate slides, teeters and drops; kick on the thud
    { id: 'C1', dur: T.c2 - T.rev, fn: (u, lf, t) => { const k = E.io(u); return { ...scene(t), fx: fx(t), mb: 0.8, kick: kick(T.thud, 0.05), cam: cam(lerp(B(-3.3, 0.85, 8.55), B(-3.4, 0.85, 8.4), k), lerp(B(-3.32, 1.42, 3.85), B(-3.4, 1.4, 3.85), k), 54), dof: { cinf: 9 }, shadow: { ext: 8 } }; } },
    // C2: close on Ujang beside the crate: the slow deadpan to camera; the laugh starts off-screen and the camera whips away
    { id: 'C2', dur: T.d1 - T.c2, fn: (u, lf, t) => { const k = E.io(u), w = E.in(clamp((t - T.whip) / (T.d1 - T.whip))); return { ...scene(t), fx: fx(t), mb: w > 0 ? 1.0 : 0.5, cam: cam(lerp(B(-4.0, 1.3, 6.85), B(-4.02, 1.3, 6.65), k), lerp(B(-3.92, 1.2, 3.85), B(-0.5, 1.2, 4.6), w), 40), dof: { cinf: 10 }, shadow: { ext: 6 } }; } },
    // D: the whip lands on the boss by the tank's nose, laughing on every beat of the laugh; a slow push in
    { id: 'D1', dur: T.end - T.d1, fn: (u, lf, t) => { const w = E.out(clamp((t - T.d1) / 0.18)), k = E.io(u); return { ...scene(t), sunI: 2.1, fx: fx(t), mb: w < 1 ? 1.0 : 0.5, cam: cam(lerp(B(5.6, 1.0, 8.4), B(5.45, 1.0, 8.1), k), lerp(B(0.5, 1.2, 4.6), B(3.8, 1.15, 5.2), w), 44, { roll: 3 * (1 - w) }), dof: { cinf: 9 }, shadow: { ext: 8 } }; } },
  ];
}
