// shots.js — "Laga Paling Brutal" (Battle of Santiago, 2 June 1962). One function per cut: (u 0..1 in the cut, lf local frame) -> state.
// Times follow the VO (audio/vo.wav, words.json). World: pitch centre = origin, x = east (Andes), z = south.
import * as M from './motion.js';
import { POSE as P, KIT, gaitPose } from './chars.js';

const E = M.ease, mix = M.mix, key = M.key, clamp = M.clamp, lerp = M.lerp;
const L = 1, R = -1;

// ---------- cast ----------
const HAIRS = ['short', 'slick', 'curly', 'short', 'slick'], HC = ['#22160f', '#3a2618', '#1a120d', '#4a301c', '#2a1b14'];
export const CAST = {
  sanchez: { ...KIT.chile, hair: 'curly', hairCol: '#5a3420' },
  landa: { ...KIT.chile, hair: 'slick', hairCol: '#1d130d' },
  maschio: { ...KIT.italia, hair: 'slick', hairCol: '#7a4a26', armband: true },
  ferrini: { ...KIT.italia, hair: 'messy', hairCol: '#3b2a20' },
  david: { ...KIT.italia, hair: 'quiff', hairCol: '#3d2a20' },
  aston: { ...KIT.wasit, hair: 'short', hairCol: '#3a2a1e' },
  aston66: { top: '#2e3340', shorts: '#2e3340', collar: '#f2f2f2', tie: '#7a2a2a', socks: null, hair: 'slick', hairCol: '#3a2f28', shortsTop: 0.24, hat: 'fedora', hatCol: '#3b3631', buttons: '#1a1a1a' },
  wasit70: { ...KIT.wasit, hair: 'short', hairCol: '#6a5a4a' },
  pemain70: { top: '#c8302c', shorts: '#f2efe8', socks: '#c8302c', collar: '#ffffff', hair: 'short', hairCol: '#c8a46a' },
  polisi: { ...KIT.polisi, hair: 'short', hat: 'police', hatCol: '#5d6b2e' },
  jurnalis: { top: '#f1ede4', shorts: '#3a3a42', collar: '#f1ede4', tie: '#28406a', socks: null, hair: 'slick', hairCol: '#14100c', shortsTop: 0.24, buttons: '#d8d2c4' },
  ayah: { noSleeve: true, noShortsLegs: true, top: '#ead7bf', shorts: '#b8302a', belt: '#f2efe6', collar: null, socks: null, hair: 'slick', hairCol: '#14100c', moustache: true, shortsTop: 0.34, shoes: '#2a1f18' },
  leonelKecil: { top: '#e9e1cf', shorts: '#4a4a52', collar: '#e9e1cf', socks: null, hair: 'curly', hairCol: '#4a2c1a', shortsTop: 0.3 },
};
for (let i = 1; i <= 10; i++) { CAST['chile' + i] = { ...KIT.chile, hair: HAIRS[i % 5], hairCol: HC[i % 5] }; CAST['italia' + i] = { ...KIT.italia, hair: HAIRS[(i + 2) % 5], hairCol: HC[(i + 1) % 5] }; }
const FANC = [['#5a4634', 'fedora', '#3b3530'], ['#c8372d', null, null], ['#2f3c5e', 'cap', '#5a4636'], ['#e8e2d6', null, null], ['#7a5a3c', 'fedora', '#2a2826'], ['#3a3f4a', 'cap', '#6f665c'], ['#a32b25', null, null], ['#b89c74', 'fedora', '#4d5260'], ['#2a4f9a', null, null], ['#6b6b70', 'cap', '#5a4636'], ['#8a3b2e', 'fedora', '#3b3530'], ['#4a5a3a', null, null]];
for (let i = 1; i <= 14; i++) { const [c, hat, hc] = FANC[(i - 1) % FANC.length]; CAST['fan' + i] = { top: c, shorts: '#34343a', collar: i % 3 ? '#e8e2d6' : null, socks: null, hair: HAIRS[i % 5], hairCol: HC[i % 5], hat, hatCol: hc, shortsTop: 0.2, moustache: i % 4 === 0 }; }
for (let i = 1; i <= 12; i++) CAST['polisi' + i] = CAST.polisi;

// ---------- helpers ----------
const cam = (pos, look, fov = 40, o = {}) => ({ pos, look, fov, ...o });
const camK = (a, b, k) => ({ pos: mix(a.pos, b.pos, k), look: mix(a.look, b.look, k), fov: mix(a.fov, b.fov, k), roll: mix(a.roll || 0, b.roll || 0, k), near: a.near });
const life = (lf, seed) => { const e = M.eyes(lf, seed); return { blink: e.blink, gaze: e.gaze[0], bob: 0.004 * Math.sin(lf * 0.09 + seed) }; };
function stand(id, x, z, yaw, o = {}, lf = 0, seed = 1) { return { id, x, z, yaw, legs: { L: { f: 0.03, x: 0.02 }, R: { f: -0.03, x: 0.02 } }, arms: { L: P.rest(L), R: P.rest(R) }, expr: 'neutral', ...life(lf, seed), ...o }; }
function run(id, P0, P1, k0, k1, u, o = {}) { const w = M.walk(u, k0, k1, P0, P1, { step: o.step ?? 0.95, lift: o.lift ?? 0.2, acc: o.acc ?? 0.1, yaw0: o.yaw0, yaw1: o.yaw1 }); const g = gaitPose(w); return { id, ...g, lean: (g.lean || 0) + (w.moving ? (o.leanAdd ?? 9) : 0), ...o.extra }; }
function walk(id, P0, P1, k0, k1, u, o = {}) { const w = M.walk(u, k0, k1, P0, P1, { step: o.step ?? 0.36, lift: o.lift ?? 0.07, acc: o.acc ?? 0.22, yaw0: o.yaw0, yaw1: o.yaw1 }); return { id, ...gaitPose(w), ...o.extra }; }
const face = (from, to) => Math.atan2(to[0] - from[0], to[1] - from[1]) * 180 / Math.PI;   // yaw that looks from [x,z] at [x,z]

// police line on the east track (in front of the barrier), facing the pitch
const policeLine = (lf, n = 12) => Array.from({ length: n }, (_, i) => stand('polisi' + (i + 1), 47.4, -33 + i * 6, -90, { arms: { L: P.hips(L), R: P.hips(R) }, expr: 'stern' }, lf, 30 + i));
// kick-off line-up: Chile at -z, Italy at +z, receding east (towards the Andes)
function lineup(lf, o = {}) {
  const A = [], ch = ['sanchez', 'landa', 'chile1', 'chile2', 'chile3', 'chile4', 'chile5', 'chile6', 'chile7', 'chile8', 'chile9'], it = ['maschio', 'ferrini', 'david', 'italia1', 'italia2', 'italia3', 'italia4', 'italia5', 'italia6', 'italia7', 'italia8'];
  ch.forEach((id, k) => A.push(stand(id, 0.4 + 1.6 * k, -1.35 - 0.45 * k, -90 + (k === 0 ? 18 : 4), { expr: k === 0 ? 'angry' : 'stern', arms: k ? { L: P.rest(L), R: P.rest(R) } : { L: P.rest(L), R: P.rest(R) } }, lf, k + 1)));
  it.forEach((id, k) => A.push(stand(id, 0.4 + 1.6 * k, 1.35 + 0.45 * k, -90 - (k === 0 ? 18 : 4), { expr: k === 0 ? 'angry' : 'stern' }, lf, k + 20)));
  A.push(stand('aston', 0.95, 0, -90, { arms: { L: P.rest(L), R: P.whistle(R) }, expr: 'stern' }, lf, 50));
  return A;
}
const ball = (x, y, z, o = {}) => ({ kind: 'ball', x, y, z, ...o });

// ---------- the cuts ----------
export function buildShots({ ST, SETS }) {
  const S = SETS.stadion, seat = (t, r, u) => ST.seat(S, t, r, u);
  const boardP = S.userData.boardPos;
  const shots = [];
  const add = (id, dur, fn) => shots.push({ id, dur, fn });

  // S01 0.00 "Pelanggaran pertama terjadi..." — the first foul: a slide tackle at ground level, Andes behind (faces cheated to the lens)
  add('S01-tekel', 2.25, (u, lf) => {
    const k = E.out(clamp(u * 1.5)), sl = E.out(clamp(u * 1.3));
    return { set: 'stadion', cam: camK(cam([-3.3, 0.55, 0.15], [0.6, 1.05, 0.05], 46), cam([-2.9, 0.52, 0.12], [0.6, 1.05, 0.05], 44), E.io(u)),
      actors: [
        { id: 'italia1', x: 0.55 - 0.25 * k, z: -0.35, yaw: -78, lean: 12 + 26 * k, y: 0.06 * k, legs: { L: { f: 0.25, up: 0.12 + 0.2 * k }, R: { f: -0.35, up: 0.3 * k } }, arms: { L: P.pointSide(L, 0.6 * k), R: P.pointSide(R, 0.4 * k) }, expr: k > 0.25 ? 'shock' : 'determined', ...life(lf, 3) },
        { id: 'chile1', x: 0.75, z: lerp(1.5, 0.6, sl), yaw: -140, crouch: 0.42, lean: -24, legs: { L: { f: 0.05, ky: 1.5 }, R: { f: 0.66, up: 0.1, pitch: -35 } }, arms: { L: P.pointSide(L, -0.6), R: P.pointSide(R, 0.3) }, expr: 'angry' },
        stand('aston', 9, -4, -100, { arms: { L: P.rest(L), R: P.whistle(R) } }, lf, 50),
        ...policeLine(lf),
      ], objs: [ball(0.05 - 0.6 * k, 0.11 + 0.18 * Math.sin(Math.PI * k), -0.25 + 0.1 * k)], state: { score: [0, 0], clock: 0 }, ov: { cover: u }, dof: { cinf: 9 } };
  });
  // S02 2.25 "di detik KE-12." — the referee's stopwatch: 12 seconds
  add('S02-stopwatch', 1.64, (u, lf) => {
    const p = [-3.0, 1.18, 4.0];
    return { set: 'stadion', cam: cam([-3.0 - 0.26, 1.23, 4.0 + 0.02], [-2.95, 1.2, 3.98], 40 - 4 * E.io(u), { near: 0.02 }),
      actors: [stand('aston', -2.6, 3.9, -95, { arms: { L: { ik: [0.02, 1.2, 0.34], pole: [1, -0.6, 0.2], fist: true }, R: P.rest(R) }, headTurn: -10, nod: 18, expr: 'stern' }, lf, 50), ...policeLine(lf)],
      objs: [{ kind: 'stopwatch', x: p[0], y: p[1], z: p[2], ry: -90, sec: 12 }], state: { score: [0, 0] }, dof: { cinf: 10, lock: true, focus: 0.26 }, fix: { t: 0.26 } };
  });
  // S03 3.89 "Chile lawan Italia," — the line-up (ref between captains, ball on the spot, police on the track)
  add('S03-lineup', 1.37, (u, lf) => ({ set: 'stadion', cam: camK(cam([-9.5, 1.35, 0.2], [2.5, 1.55, 0], 46), cam([-8.3, 1.3, 0.1], [2.5, 1.55, 0], 44), E.io(u)),
    actors: [...lineup(lf), ...policeLine(lf)], objs: [ball(0.55, 0.11, 0)], state: { score: [0, 0] }, dof: { cinf: 4 } }));
  // S04 5.26 "Piala Dunia" — the entrance: ESTADIO NACIONAL, the COPA DEL MUNDO CHILE 1962 banner, crowds streaming in
  add('S04a-gerbang', 1.14, (u, lf) => ({ set: 'stadion', cam: camK(cam([-124, 1.8, 9.5], [-92.4, 6.2, 0], 44), cam([-120, 2.0, 8.5], [-92.4, 6.3, 0], 42), E.io(u)), actors: [], fix: { t: 0.1 }, state: { score: [0, 0] } }));
  // S05 6.40 "1962." — aerial: the full bowl, the city, the snowy Andes behind
  add('S04b-udara', 1.14, (u) => ({ set: 'stadion', cam: camK(cam([-215, 96, 55], [40, 70, -10], 50), cam([-198, 90, 50], [40, 66, -10], 49), E.io(u)), actors: lineup(0).slice(0, 4), state: { score: [0, 0] } }));
  // S05 7.54 "Laga yang disebut paling brutal" — a melee in the middle, the referee in it
  const melee = (lf, k = 1) => [
    { id: 'sanchez', x: 1.6, z: -0.9, yaw: 70, lean: 14, legs: { L: { f: 0.25 }, R: { f: -0.35 } }, arms: { L: P.punch(L, 0.4 * k), R: P.punch(R, 0.2) }, expr: 'shout' },
    { id: 'david', x: 2.45, z: -0.55, yaw: -110, lean: -6, legs: { L: { f: 0.2 }, R: { f: -0.3 } }, arms: { L: P.guard(L), R: P.punch(R, 0.5) }, expr: 'angry' },
    { id: 'landa', x: 0.7, z: 0.4, yaw: 60, lean: 10, legs: { L: { f: 0.3 }, R: { f: -0.3 } }, arms: { L: P.point(L, 0.2), R: P.rest(R) }, expr: 'shout' },
    { id: 'ferrini', x: 1.6, z: 0.95, yaw: -120, lean: 12, legs: { L: { f: 0.25 }, R: { f: -0.3 } }, arms: { L: P.cross(L), R: P.point(R, 0.3) }, expr: 'shout' },
    { id: 'chile2', x: 3.4, z: 0.4, yaw: -60, lean: 16, legs: { L: { f: 0.35 }, R: { f: -0.25 } }, arms: { L: P.point(L, 0), R: P.point(R, 0) }, expr: 'angry' },
    { id: 'italia1', x: 3.1, z: 1.5, yaw: -150, lean: -10, legs: { L: { f: 0.2 }, R: { f: -0.2 } }, arms: { L: P.guard(L), R: P.guard(R) }, expr: 'shock' },
    { id: 'maschio', x: 0.9, z: -2.0, yaw: 30, lean: 8, legs: { L: { f: 0.2 }, R: { f: -0.3 } }, arms: { L: P.point(L, 0.1), R: P.rest(R) }, expr: 'shout' },
    { id: 'aston', x: 2.2, z: 0.25, yaw: -80, legs: { L: { f: 0.15 }, R: { f: -0.15 } }, arms: { L: P.pointSide(L, 0.2), R: P.whistle(R) }, expr: 'shout' },
    ...policeLine(lf)];
  add('S05-ricuh', 1.75, (u, lf) => ({ set: 'stadion', cam: camK(cam([-2.3, 1.55, -3.6], [2.0, 1.3, -0.6], 46), cam([-1.9, 1.5, -3.2], [2.0, 1.3, -0.6], 44), E.io(u)), actors: melee(lf, u), state: { score: [0, 0], clock: 40 }, shake: 0.6, dof: { cinf: 4 } }));
  // S06 9.29 "dalam sejarah Piala Dunia." — crane up and away: the brawl becomes a dot in the full bowl
  add('S06-crane', 1.76, (u, lf) => ({ set: 'stadion', cam: camK(cam([-10, 4.5, -10], [2, 1, 0], 44), cam([-120, 78, -150], [4, -4, 4], 46), E.in(u) * 0.35 + E.io(u) * 0.65), actors: melee(lf), state: { score: [0, 0], clock: 40 } }));
  // S07 11.05 "Sebelumnya, wartawan Italia menulis" — Rome, night: the journalist typing, the dome through the window behind him
  add('S07-roma', 1.95, (u, lf) => { const T = SETS.roma.userData.typist; const ph = lf * 0.55;
    return { set: 'roma', cam: camK(cam([T.x + 2.1, 1.3, T.z + 1.45], [T.x + 0.15, 1.12, T.z - 0.15], 42), cam([T.x + 1.8, 1.28, T.z + 1.2], [T.x + 0.15, 1.12, T.z - 0.15], 40), E.io(u)),
      actors: [{ id: 'jurnalis', x: T.x, z: T.z, yaw: 90, crouch: 0.22, legs: { L: { f: 0.32, ky: 0.6 }, R: { f: 0.36, ky: 0.6 } }, lean: 8, arms: { L: P.type(L, ph), R: P.type(R, ph + 1.3) }, expr: 'smug', nod: 8, ...life(lf, 70) }] }; });
  // S08 13.00 "artikel yang menghina Santiago." — in the Santiago stands a fan reads the Italian paper; anger spreads
  add('S08-koran', 2.01, (u, lf) => { const s1 = seat(0, 1, 0.5), s2 = seat(0, 1, 0.474), s3 = seat(0, 1, 0.526), s4 = seat(0, 2, 0.487), s5 = seat(0, 2, 0.513);
    const k = E.io(clamp((u - 0.3) / 0.4));
    return { set: 'stadion', cam: camK(cam([s1.x - 1.75, s1.y + 1.2, s1.z + 0.25], [s1.x - 0.25, s1.y + 1.12, s1.z], 40), cam([s1.x - 2.3, s1.y + 1.3, s1.z + 0.45], [s1.x - 0.2, s1.y + 1.18, s1.z], 42), E.io(u)),
      actors: [
        { id: 'fan1', x: s1.x, y: s1.y, z: s1.z, yaw: s1.yaw, arms: { L: { ik: [0.28, 0.92, 0.32], pole: [1, -0.4, -0.3] }, R: { ik: [-0.28, 0.92, 0.32], pole: [-1, -0.4, -0.3], fist: k > 0.5 } }, expr: k > 0.5 ? 'angry' : 'thinking', nod: 14 - 10 * k, ...life(lf, 80) },
        stand('fan2', s2.x, s2.z, s2.yaw - 30, { y: s2.y, expr: k > 0.3 ? 'angry' : 'neutral', headTurn: -25 }, lf, 81),
        stand('fan3', s3.x, s3.z, s3.yaw + 30, { y: s3.y, expr: k > 0.4 ? 'shout' : 'neutral', headTurn: 25, arms: { L: P.point(L, 0.2), R: P.rest(R) } }, lf, 82),
        stand('fan4', s4.x, s4.z, s4.yaw, { y: s4.y, expr: 'angry', arms: { L: P.rest(L), R: P.cheer(R) } }, lf, 83),
        stand('fan5', s5.x, s5.z, s5.yaw, { y: s5.y, expr: 'stern' }, lf, 84)],
      objs: [{ kind: 'newspaper', x: s1.x - 0.33, y: s1.y + 0.92, z: s1.z, ry: -90, rx: -18 }], fix: { t: 0 }, state: { score: [0, 0] }, dof: { cinf: 7 } }; });
  // S09 15.01 "66.000 orang Chile" — a sea of heads, pulling back to the full bowl
  add('S09-penuh', 1.68, (u) => ({ set: 'stadion', cam: camK(cam([60, 40, 14], [64, 10, -10], 50), cam([18, 92, 70], [42, 4, -26], 52), E.io(u)), actors: [], state: { score: [0, 0] } }));
  // S10 16.69 "datang dengan dendam." — angry fans right above the barrier, upper tier + Andes behind them
  const fansH1 = (lf, k = 1) => { const A = []; let i = 1;
    for (const [r, us] of [[0, [0.468, 0.488, 0.508, 0.528]], [1, [0.478, 0.498, 0.518, 0.538]], [2, [0.47, 0.49, 0.51, 0.53]]]) for (const uu of us) { if (i > 12) break; const s = seat(0, r, uu), id = 'fan' + i;
      const raise = (i % 3 === 0) ? { L: P.cheer(L), R: P.cheer(R) } : (i % 3 === 1) ? { L: P.rest(L), R: P.cheer(R) } : { L: P.point(L, 0.6), R: P.rest(R) };
      A.push(stand(id, s.x, s.z, s.yaw + (i % 2 ? 8 : -8), { y: s.y + 0.03 * Math.max(0, Math.sin(lf * 0.4 + i)) * k, arms: raise, expr: i % 2 ? 'shout' : 'angry' }, lf, 90 + i)); i++; }
    return A; };
  add('S10-dendam', 1.37, (u, lf) => ({ set: 'stadion', cam: camK(cam([44.2, 1.4, -1.6], [52, 4.2, 0.4], 44), cam([45.2, 1.35, -1.2], [52, 4.6, 0.3], 42), E.io(u)), actors: [...fansH1(lf), ...policeLine(lf)], state: { score: [0, 0] }, dof: { cinf: 3 } }));
  // S11 18.06 "Menit-menit awal," — early on: Ferrini goes through Landa; the scoreboard clock behind them
  add('S11-ferrini-tekel', 1.06, (u, lf) => { const k = E.out(clamp(u * 1.4)), C = [15.9, -34.9], RT = [0.84, 0.54], yw = -82.7;
    return { set: 'stadion', cam: camK(cam([13.47, 0.8, -31.12], [18.82, 2.19, -39.44], 42), cam([13.7, 0.82, -31.5], [18.82, 2.25, -39.44], 40), E.io(u)),
      actors: [
        { id: 'ferrini', x: C[0] + 0.6 * RT[0], z: C[1] + 0.6 * RT[1], yaw: yw, lean: 16, crouch: 0.04, legs: { L: { f: -0.3 }, R: { f: 0.62, up: 0.3 * k, pitch: -25 } }, arms: { L: P.pointSide(L, 0), R: P.pointSide(R, -0.3) }, expr: 'angry' },
        { id: 'landa', x: C[0] - 0.45 * RT[0], z: C[1] - 0.45 * RT[1], yaw: yw - 10, lean: 10 + 22 * k, sway: 10 * k, y: 0.12 * k, legs: { L: { f: 0.3, up: 0.25 * k }, R: { f: -0.35, up: 0.3 * k } }, arms: { L: P.pointSide(L, 0.6), R: P.pointSide(R, 0.5) }, expr: 'shock' },
        stand('aston', 24, -44, -150, { arms: { L: P.rest(L), R: P.whistle(R) } }, lf, 50)],
      objs: [ball(C[0] - 1.15 * RT[0], 0.11, C[1] - 1.15 * RT[1])], state: { score: [0, 0], clock: 12 }, dof: { cinf: 3 } }; });
  // S12 19.12 "Ferrini dari Italia diusir wasit." — the referee sends him off (two-shot cheated to the lens, Andes behind)
  add('S12-diusir', 2.25, (u, lf) => { const k = E.back(clamp((u - 0.2) / 0.3));
    return { set: 'stadion', cam: camK(cam([-4.4, 1.5, 0.0], [0.6, 1.32, 0.0], 40), cam([-3.9, 1.48, 0.0], [0.6, 1.32, 0.0], 38), E.io(u)),
      actors: [
        stand('aston', 0.6, -0.52, -40, { arms: { L: P.rest(L), R: mix(P.whistle(R), P.pointSide(R, 0.3), k) }, expr: 'stern', headTurn: 12 }, lf, 50),
        stand('ferrini', 0.6, 0.52, -140, { arms: { L: P.point(L, 0.2), R: P.hips(R) }, expr: k > 0.5 ? 'shock' : 'angry', lean: -6 * k }, lf, 21),
        ...policeLine(lf)],
      state: { score: [0, 0], clock: 12 }, dof: { cinf: 5 } }; });
  // S13 21.37 "Dia menolak keluar." — Ferrini sits down on the grass, arms crossed (3/4 so the bent knees read)
  add('S13-menolak', 1.11, (u, lf) => ({ set: 'stadion', cam: camK(cam([-1.5, 0.95, 2.4], [0.71, 0.72, 0.665], 42), cam([-1.25, 0.92, 2.15], [0.71, 0.72, 0.665], 40), E.io(u)),
    actors: [
      { id: 'ferrini', x: 0.6, z: 0.5, yaw: -92, crouch: 0.48, legs: { L: { f: 0.46, x: 0.06, ky: 2 }, R: { f: 0.5, x: 0.03, ky: 2 } }, lean: -6, arms: { L: P.cross(L), R: P.cross(R) }, expr: 'sulk', headTurn: 30, ...life(lf, 21) },
      stand('aston', 3.45, -0.55, -75, { arms: { L: P.rest(L), R: P.pointSide(R, 0.25) }, expr: 'angry' }, lf, 50), ...policeLine(lf)],
    state: { score: [0, 0], clock: 12 }, dof: { cinf: 5 } }));
  // S14 22.48 "Polisi harus menyeretnya." — two policemen drag him off
  add('S14-diseret', 1.75, (u, lf) => { const x = lerp(1.2, -0.8, E.io(u)), ph = lf * 0.35;
    const p1 = walk('polisi1', [1.4, -0.05], [-0.6, -0.05], 0, 1, u, { yaw0: -90, yaw1: -90 }), p2 = walk('polisi2', [1.4, 1.25], [-0.6, 1.25], 0, 1, u, { yaw0: -90, yaw1: -90 });
    p1.arms = { L: { ik: [0.38, 1.08, 0.16], pole: [1, -0.4, -0.3], fist: true }, R: P.rest(R) }; p1.lean = 10; p1.expr = 'determined';
    p2.arms = { L: P.rest(L), R: { ik: [-0.38, 1.08, 0.16], pole: [-1, -0.4, -0.3], fist: true } }; p2.lean = 10; p2.expr = 'determined';
    return { set: 'stadion', cam: camK(cam([-3.6, 1.35, 4.2], [0.5, 1.15, 0.6], 40), cam([-4.2, 1.35, 3.9], [-0.4, 1.15, 0.6], 40), E.io(u)),
      actors: [p1, p2, { id: 'ferrini', x: x - 0.1, z: 0.6, yaw: -90, lean: -16, legs: { L: { f: 0.25 + 0.1 * Math.sin(ph), up: Math.max(0, 0.25 * Math.sin(ph)) }, R: { f: 0.35, up: Math.max(0, 0.2 * Math.sin(ph + 2)) } }, arms: { L: P.grabbed(L), R: P.grabbed(R) }, expr: 'shout', ...life(lf, 21) },
        ...policeLine(lf).slice(2)], state: { score: [0, 0], clock: 13 }, dof: { cinf: 4 } }; });
  // S15 24.23 "Lalu Leonel Sanchez," — hero low angle, fists up
  add('S15-sanchez', 1.45, (u, lf) => ({ set: 'stadion', cam: camK(cam([-2.4, 0.75, 1.0], [0, 1.55, 0], 40), cam([-2.0, 0.8, 0.85], [0, 1.55, 0], 38), E.io(u)),
    actors: [stand('sanchez', 0, 0, -68, { arms: { L: P.guard(L), R: P.guard(R) }, expr: 'determined', lean: 4 }, lf, 1), ...policeLine(lf)], state: { score: [0, 0], clock: 41 }, dof: { cinf: 6 } }));
  // S16 25.68 "anak seorang petinju," — flashback: his father boxing, little Leonel watching from ringside
  add('S16-ayah-petinju', 1.21, (u, lf) => { const ph = lf * 0.25;
    return { set: 'ring', cam: camK(cam([-2.4, 1.25, 6.2], [0.3, 1.85, 0.2], 42), cam([-2.15, 1.22, 5.85], [0.3, 1.85, 0.2], 40), E.io(u)),
      actors: [
        { id: 'ayah', x: 0.5, y: 1.0, z: 0.4, yaw: -62, lean: 6, legs: { L: { f: 0.22, x: 0.06 }, R: { f: -0.22, x: 0.06 } }, arms: { L: { ...P.punch(L, 0.5 + 0.5 * Math.max(0, Math.sin(ph))), prop: 'glove' }, R: { ...P.guard(R), prop: 'glove' } }, expr: 'determined', bob: 0.03 * Math.sin(ph * 2) },
        stand('leonelKecil', -1.78, 3.98, 155, { scale: 0.62, arms: { L: P.rest(L), R: P.rest(R) }, expr: 'grin', headTilt: -16 }, lf, 5)], dof: { cinf: 4 } }; });
  // S17 26.89 "melayangkan hook kiri." — the left hook (slow motion), both cheated to the lens; the referee far behind with his back turned
  add('S17-hook', 1.35, (u, lf) => { const k = E.out(clamp(u / 0.55));
    return { set: 'stadion', cam: camK(cam([0.0, 1.45, 2.9], [0.0, 1.38, 0], 40), cam([0.0, 1.44, 2.6], [0.0, 1.38, 0], 38), E.io(u)),
      actors: [
        { id: 'sanchez', x: -0.52, z: 0, yaw: 52, lean: 10 + 8 * k, twist: 24 * k, legs: { L: { f: 0.3 }, R: { f: -0.35 } }, arms: { L: P.punch(L, k), R: P.guard(R) }, expr: 'angry' },
        { id: 'maschio', x: 0.42, z: 0.06, yaw: -52, lean: -12 * k, headTurn: 30 * k, headTilt: -14 * k, legs: { L: { f: 0.1 }, R: { f: -0.25 } }, arms: { L: P.pointSide(L, 0.3 * k), R: P.rest(R) }, expr: k > 0.4 ? 'wince' : 'angry' },
        stand('aston', 3.5, -9, 160, { arms: { L: P.pointSide(L, 0), R: P.rest(R) } }, lf, 50)],
      state: { score: [0, 0], clock: 41 }, dof: { cinf: 7 } }; });
  // S18 28.24 "Hidung kapten Italia patah." — Maschio, broken nose, captain's armband
  add('S18-hidung', 1.85, (u, lf) => ({ set: 'stadion', cam: camK(cam([-1.75, 1.52, 0.95], [0, 1.45, 0], 38), cam([-1.5, 1.5, 0.8], [0, 1.45, 0], 36), E.io(u)),
    actors: [stand('maschio', 0, 0, -62, { arms: { L: { ik: [0.135, 1.36, 0.268], pole: [1, -0.5, 0.1] }, R: { ik: [-0.125, 1.355, 0.272], pole: [-1, -0.5, 0.1] } }, expr: 'wince', nose: true, sway: 4 * Math.sin(lf * 0.3) }, lf, 20), ...policeLine(lf)],
    state: { score: [0, 0], clock: 41 }, dof: { cinf: 6 } }));
  // S19 30.09 "Wasit tidak lihat." — the referee faces us and looks the other way; the fight goes on behind him
  add('S19-tidak-lihat', 1.30, (u, lf) => ({ set: 'stadion', cam: camK(cam([-6.3, 1.5, 1.7], [-1.0, 1.35, 0.15], 40), cam([-6.0, 1.48, 1.6], [-1.0, 1.35, 0.15], 38), E.io(u)),
    actors: [
      stand('aston', -3.7, 1.05, -78, { arms: { L: P.pointSide(L, 0.3), R: P.rest(R) }, expr: 'whistle', headTurn: 42 }, lf, 50),
      { id: 'sanchez', x: 1.7, z: -0.9, yaw: 80, lean: 14, legs: { L: { f: 0.3 }, R: { f: -0.3 } }, arms: { L: P.punch(L, 0.8), R: P.guard(R) }, expr: 'angry' },
      { id: 'maschio', x: 2.55, z: -0.7, yaw: -100, lean: -12, legs: { L: { f: 0.2 }, R: { f: -0.3 } }, arms: { L: P.facepalm(L), R: P.rest(R) }, expr: 'wince', nose: true }, ...policeLine(lf)],
    state: { score: [0, 0], clock: 41 }, dof: { cinf: 3 } }));
  // S20 31.39 "Mario David membalas" — David, furious
  add('S20-david', 1.07, (u, lf) => ({ set: 'stadion', cam: camK(cam([-1.9, 1.48, -1.5], [0, 1.5, 0], 38), cam([-1.6, 1.48, -1.25], [0, 1.5, 0], 36), E.io(u)),
    actors: [stand('david', 0, 0, -128, { arms: { L: P.guard(L), R: P.guard(R) }, expr: 'angry', lean: 6 }, lf, 22), ...policeLine(lf)], state: { score: [0, 0], clock: 60 }, dof: { cinf: 6 } }));
  // S21 32.46 "dengan tendangan ke kepala." — the flying kick: David airborne, leaning far back, his boot on Sánchez's head; the referee runs in
  add('S21-tendangan', 1.45, (u, lf) => { const k = E.out(clamp(u / 0.5));
    return { set: 'stadion', cam: camK(cam([0.2, 1.0, 3.9], [0.2, 1.2, 0], 44), cam([0.2, 1.0, 3.5], [0.2, 1.2, 0], 42), E.io(u)),
      actors: [
        { id: 'sanchez', x: -0.55, z: 0.15, yaw: 35, crouch: 0.15, lean: 14 * k, headTilt: -18 * k, headTurn: -16 * k, legs: { L: { f: 0.22 }, R: { f: -0.3 } }, arms: { L: P.pointSide(L, -0.2), R: P.pointSide(R, 0.3) }, expr: k > 0.5 ? 'shock' : 'neutral', sweat: k },
        { id: 'david', x: 0.45, y: 0.65 * k, z: -0.2, yaw: -60, lean: -45 * k, twist: -10 * k, legs: { L: { f: -0.05, up: 0.45 * k, ky: 1 }, R: { f: lerp(0.25, 0.78, k), x: -0.04, up: lerp(0, 0.64, k), pitch: -80 * k } }, arms: { L: P.pointSide(L, 0.8), R: P.pointSide(R, 0.6) }, expr: 'shout' },
        run('aston', [5.5, -6.5], [3.2, -4.0], 0, 1, u, { extra: { expr: 'shout' } })],
      state: { score: [0, 0], clock: 60 }, dof: { cinf: 5 } }; });
  // S22 33.91 "Diusir juga." — David is sent off too; he trudges away past the referee's pointing arm
  add('S22-diusir-juga', 0.99, (u, lf) => ({ set: 'stadion', cam: camK(cam([-1.0, 1.5, 6.0], [0.4, 1.2, 0.9], 40), cam([-0.9, 1.48, 5.6], [0.4, 1.2, 0.9], 38), E.io(u)),
    actors: [stand('aston', 1.2, 0.2, -21, { arms: { L: P.rest(L), R: P.pointSide(R, 0.25) }, expr: 'stern' }, lf, 50),
      walk('david', [0.6, 0.9], [-0.6, 1.6], 0, 1, u, { extra: { expr: 'sulk', nod: 14 } }), ...policeLine(lf)], state: { score: [0, 0], clock: 60 }, dof: { cinf: 4 } }));
  // S23 34.90 "Polisi masuk lapangan empat kali." — police run onto the pitch, straight at us
  add('S23-polisi-masuk', 1.94, (u, lf) => ({ set: 'stadion', cam: camK(cam([38.6, 0.85, 2.4], [46, 1.8, -0.6], 46), cam([37.8, 0.85, 2.2], [46, 1.9, -0.6], 44), E.io(u)),
    actors: [...[[-1.6, 0], [0.4, 0.06], [2.3, 0.12], [-3.4, 0.16], [4.2, 0.2], [1.3, 0.26]].map(([z, d], i) => run('polisi' + (i + 1), [47.8 + (i % 2) * 0.6, z], [39.8 + (i % 3) * 0.6, z * 0.7 + 1.2], d, 0.96 + d * 0.2, u, { extra: { expr: 'determined' } })),
      ...policeLine(lf).slice(7)], state: { score: [1, 0], clock: 80 }, dof: { cinf: 3 } }));
  // S24 36.84 "Chile menang 2-0." — the rusty scoreboard: CHILE 2 ITALIA 0, clock at 90, fans jumping
  add('S24-papan-skor', 1.67, (u, lf) => { const c = ST.ovalPt(44.6, 1.25), cen = ST.ovalPt(53, 1.25), jump = (i) => 0.12 * Math.max(0, Math.sin(lf * 0.42 + i * 1.3));
    const fans = []; let i = 1; for (const [r, us] of [[0, [1.222, 1.238, 1.254, 1.27]], [1, [1.215, 1.232, 1.262, 1.28]], [2, [1.226, 1.246, 1.266]]]) for (const uu of us) { const s = seat(0, r, uu);
      fans.push(stand('fan' + i, s.x, s.z, s.yaw + (i % 2 ? 10 : -10), { y: s.y + jump(i), arms: { L: P.cheer(L), R: i % 2 ? P.cheer(R) : { ...P.cheer(R), prop: i % 4 === 1 ? 'flag' : undefined } }, expr: i % 2 ? 'cheer' : 'grin' }, lf, 100 + i)); i++; }
    return { set: 'stadion', cam: camK(cam([c.x, 1.45, c.z], [lerp(cen.x, boardP.x, 0.62), lerp(4, boardP.y, 0.62), lerp(cen.z, boardP.z, 0.62)], 46), cam([c.x - 0.6, 1.4, c.z + 0.6], [lerp(cen.x, boardP.x, 0.66), lerp(4, boardP.y, 0.66), lerp(cen.z, boardP.z, 0.66)], 44), E.io(u)),
      actors: fans, state: { score: [2, 0], clock: 90 }, dof: { cinf: 2 } }; });
  // S25 38.51 "Wasitnya, Ken Aston," — the referee alone in the dressing room
  const astonSit = (lf, o = {}) => ({ id: 'aston', x: -0.35, z: -1.86, yaw: 0, crouch: 0.22, legs: { L: { f: 0.34, x: 0.03, ky: 0.8 }, R: { f: 0.37, x: 0.03, ky: 0.8 } }, arms: { L: { ik: [0.17, 0.76, 0.3], pole: [1, -0.2, -0.4] }, R: { ik: [-0.17, 0.76, 0.3], pole: [-1, -0.2, -0.4] } }, lean: 12, nod: 12, expr: 'tired', ...life(lf, 50), ...o });
  add('S25-ruang-ganti', 1.45, (u, lf) => ({ set: 'ruang', cam: camK(cam([1.45, 1.4, 1.55], [-0.35, 0.85, -1.75], 44), cam([1.15, 1.32, 1.25], [-0.35, 0.85, -1.75], 42), E.io(u)), actors: [astonSit(lf)], dof: { cinf: 3 } }));
  // S26 39.96 "pulang dengan satu masalah:" — close on his tired face
  add('S26-lelah', 1.60, (u, lf) => ({ set: 'ruang', cam: camK(cam([-0.15, 1.2, -0.15], [-0.35, 1.15, -1.62], 38), cam([-0.2, 1.18, -0.4], [-0.35, 1.15, -1.62], 36), E.io(u)), actors: [astonSit(lf, { nod: 4 + 8 * E.io(u), expr: 'worried' })], dof: { cinf: 6 } }));
  // S27 41.56 "waktu itu belum ada kartu." — empty hands: nothing to show
  add('S27-belum-ada-kartu', 1.95, (u, lf) => ({ set: 'ruang', cam: camK(cam([-0.25, 1.22, 0.5], [-0.35, 1.0, -1.6], 42), cam([-0.27, 1.2, 0.3], [-0.35, 1.0, -1.6], 40), E.io(u)),
    actors: [astonSit(lf, { arms: { L: { ik: [0.12, 1.0, 0.25], pole: [1, -0.6, -0.2] }, R: { ik: [-0.12, 1.0, 0.25], pole: [-1, -0.6, -0.2] } }, nod: 26, expr: 'worried', sweat: 0.6 })], dof: { cinf: 5 } }));
  // S28 43.51 "Empat tahun kemudian," — London 1966, dusk: his open car comes up the high street towards the lights
  const carZ = (u) => lerp(40, 3.6, E.out(u));
  const astonCar = (z, lf, o = {}) => ({ id: 'aston66', x: -2.64, y: 0.4, z: z + 0.42, yaw: 180, crouch: 0.22, legs: { L: { f: 0.46, up: -0.1, ky: 0.6 }, R: { f: 0.48, up: -0.1, ky: 0.6 } }, arms: { L: { ik: [0.17, 0.96, 0.36], pole: [1, -0.4, -0.4] }, R: { ik: [-0.17, 0.96, 0.36], pole: [-1, -0.4, -0.4] } }, expr: 'neutral', ...life(lf, 55), ...o });
  add('S28-london', 1.33, (u, lf) => { const z = carZ(0.15 + 0.6 * u); return { set: 'london', cam: camK(cam([-4.6, 4.4, -4.0], [-0.6, 2.4, 60], 46), cam([-4.5, 4.2, -3.4], [-0.6, 2.3, 56], 45), E.io(u)),
    actors: [astonCar(z, lf)], state: { car: z, light: 'amber', busZ: lerp(14, 34, u) } }; });
  // S29 44.84 "berhenti di lampu merah London," — stopped at the red light (from behind his shoulder)
  add('S29-lampu-merah', 1.67, (u, lf) => ({ set: 'london', cam: camK(cam([-0.9, 1.95, 8.2], [-5.4, 2.7, -0.6], 42), cam([-1.0, 1.9, 7.6], [-5.5, 2.75, -0.6], 40), E.io(u)),
    actors: [astonCar(3.6, lf)], state: { car: 3.6, light: 'red' }, dof: { cinf: 3 } }));
  // S30 46.51 "dia dapat ide." — red light on his face, the idea lands
  const FIX30 = { k: 1.9, t: 0.04 };                                      // hand framing: bulb on the hat, chin above the subtitle
  add('S30-ide', 0.92, (u, lf) => ({ set: 'london', cam: camK(cam([-2.64, 1.66, 2.55], [-2.64, 1.6, 4.1], 38), cam([-2.64, 1.66, 2.75], [-2.64, 1.6, 4.1], 36), E.io(u)),
    actors: [astonCar(3.6, lf, { expr: u > 0.3 ? 'idea' : 'thinking', browUp: u > 0.3 ? 6 : 0 })], objs: u > 0.3 ? [{ kind: 'bulb', x: -2.64, y: 2.02 + 0.03 * Math.sin(lf), z: 4.0, s: 1.1 }] : [], state: { car: 3.6, light: 'red', tlGlow: 3 }, dof: { cinf: 5 }, fix: FIX30 }));
  // S31 47.43 "Kuning: hati-hati." — amber lamp -> yellow card
  const sig = (dy, d = 2.5) => { const yaw = Math.PI / 6 - 0.25, c = [-6.4 + d * Math.sin(yaw), 3.1 + dy * 0.4, -0.4 + d * Math.cos(yaw)]; return { pos: c, look: [-6.4, 3.4 + dy * 0.6, -0.4] }; };
  add('S31-kuning', 1.45, (u) => { const k = E.back(clamp((u - 0.35) / 0.35)), a = sig(0), b = sig(0);
    return { set: 'london', cam: camK(cam(a.pos, a.look, 44), cam(mix(b.pos, b.look, 0.15), b.look, 40), E.io(u)),
      objs: k > 0.01 ? [{ kind: 'bigYellow', x: -6.05, y: 3.25, z: 0.45, s: 0.5 * k, ry: 30, rz: 8 }] : [], state: { car: 3.6, light: 'amber' } }; });
  // S32 48.88 "Merah: keluar." — red lamp -> red card
  add('S32-merah', 1.18, (u) => { const k = E.back(clamp((u - 0.25) / 0.35)), a = sig(0.33);
    return { set: 'london', cam: camK(cam(a.pos, a.look, 42), cam(mix(a.pos, a.look, 0.15), a.look, 38), E.io(u)),
      objs: k > 0.01 ? [{ kind: 'bigRed', x: -6.75, y: 3.55, z: 0.35, s: 0.5 * k, ry: 30, rz: -8 }] : [], state: { car: 3.6, light: 'red' } }; });
  // S33 50.06 "Piala Dunia 1970," — Mexico: a new bowl, a new tournament
  add('S33-meksiko', 1.75, (u) => ({ set: 'meksiko', cam: camK(cam([-250, 140, 190], [0, 0, 0], 44), cam([-200, 95, 150], [0, 4, 0], 42), E.io(u)), actors: [] }));
  // S34 51.81 "kartu kuning dan merah dipakai pertama kali." — the first card is shown
  add('S34-kartu-pertama', 2.59, (u, lf) => { const k = E.back(clamp((u - 0.12) / 0.3));
    return { set: 'meksiko', cam: camK(cam([-3.6, 0.95, 1.2], [0.2, 1.55, 0.25], 44), cam([-3.2, 0.92, 1.05], [0.2, 1.6, 0.25], 42), E.io(u)),
      actors: [stand('wasit70', 0, -0.2, -62, { arms: { L: P.rest(L), R: { ...mix(P.rest(R), P.holdUp(R), k), prop: 'yellowCard' } }, expr: 'stern' }, lf, 60),
        stand('pemain70', 0.7, 0.95, -120, { arms: { L: P.headSides(L), R: P.headSides(R) }, expr: 'shock' }, lf, 61)], dof: { cinf: 5 } }; });
  // S35 54.40 "Menurut kamu, siapa paling pantas dapat kartu merah?" — the three suspects, dusk, floodlights on, the referee with the red card
  const trioP = [[1.3, -1.0], [2.25, 0.0], [3.2, 1.0]];
  const trio = (lf, hi = -1) => [
    stand('ferrini', ...trioP[0], -100, { arms: { L: P.cross(L), R: P.cross(R) }, expr: hi === 0 ? 'sulk' : 'stern' }, lf, 21),
    stand('sanchez', ...trioP[1], -92, { arms: { L: P.hips(L), R: P.hips(R) }, expr: hi === 1 ? 'smug' : 'stern' }, lf, 1),
    stand('david', ...trioP[2], -84, { arms: { L: P.rest(L), R: P.thinkChin(R) }, expr: hi === 2 ? 'angry' : 'stern' }, lf, 22),
    stand('aston', 0.3, 1.2, -120, { arms: { L: P.rest(L), R: { ...P.holdUp(R), prop: 'redCard' } }, expr: 'stern' }, lf, 50)];
  add('S35-siapa', 2.70, (u, lf) => ({ set: 'stadion', look: 'dusk', cam: camK(cam([-4.4, 1.25, -1.2], [1.9, 1.2, 0.2], 46), cam([-3.8, 1.22, -1.0], [1.9, 1.2, 0.2], 44), E.io(u)), actors: trio(lf), state: { score: [2, 0], clock: 90, lamps: 2.6 }, dof: { cinf: 3 } }));
  // S36 57.10 "Ferrini, Sanchez, atau David? Tulis di komentar." — the camera visits each as he is named, then pulls back
  add('S36-polling', 3.50, (u, lf) => { const tS = 0.23, tD = 0.43, tB = 0.62;
    const at = (p) => cam([p[0] - 2.1, 1.45, p[1] - 0.55], [p[0], 1.35, p[1]], 38), back = cam([-4.6, 1.3, -1.3], [1.9, 1.2, 0.2], 48);
    const c = u < tS ? at(trioP[0]) : u < tD ? camK(at(trioP[0]), at(trioP[1]), E.io((u - tS) / 0.08)) : u < tB ? camK(at(trioP[1]), at(trioP[2]), E.io((u - tD) / 0.08)) : camK(at(trioP[2]), back, E.io((u - tB) / 0.25));
    const hi = u < tS ? 0 : u < tD ? 1 : u < tB ? 2 : -1;
    return { set: 'stadion', look: 'dusk', cam: c, actors: trio(lf, hi), state: { score: [2, 0], clock: 90, lamps: 2.6 }, ov: { poll: clamp((u - 0.02) / 0.6), follow: clamp((u - 0.72) / 0.2), noSub: true }, dof: { cinf: 3 } }; });
  return shots;
}

// ---------- model sheet: one character per still, front / three-quarter / side ----------
export const LINEUP = [['sanchez', 'SANCHEZ', 'determined'], ['chile1', 'CHILE PLAYER', 'neutral'], ['maschio', 'MASCHIO', 'smug'], ['ferrini', 'FERRINI', 'sulk'], ['david', 'DAVID', 'angry'], ['aston', 'KEN ASTON', 'stern'], ['polisi', 'CARABINERO', 'stern'], ['fanLineup', 'CHILEAN FAN 1962', 'shout']];
CAST.fanLineup = { noShortsLegs: true, top: '#7a4f2e', shorts: '#5e3d24', collar: null, socks: null, hair: 'short', hairCol: '#2a1b14', hat: 'fedora', hatCol: '#8a5a34', shortsTop: 0.08, buttons: '#3a2616', scarf: '#d23a2e' };
export function buildModelShots() {
  const shots = [], views = [['front', 0], ['3-4', -40], ['side', -90]];
  for (const [id, , expr] of LINEUP) for (const [vn, yaw] of views) shots.push({ id: id + ':' + vn, dur: 1, fn: () => ({ set: 'studio', cam: cam([0, 0.95, 7.6], [0, 0.9, 0], 17), actors: [{ id, x: 0, z: 0, yaw, legs: { L: { f: 0.0, x: 0.03 }, R: { f: 0.0, x: 0.03 } }, arms: id === 'fanLineup' ? { R: P.rest(R), L: { ik: [0.43, 1.05, 0.08], pole: [0.2, -1, -0.2], prop: 'flag' } } : { L: P.rest(L), R: P.rest(R) }, expr }], ov: { noSub: true, noLogo: true } }) });
  return shots;
}
