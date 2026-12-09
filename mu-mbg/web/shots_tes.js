// MU-MBG animation tests (gerbang G4): the three approved hero shots, animated against the real VO.
// Render: SHOTS=shots_tes python render.py video --fps 24   (then mux the matching slices of audio/mix.m4a; see tools note in the commit)
// T1 = S01 + S02 (film 0.00 - 4.86), T2 = S10 (film 16.55 - 19.60), T3 = S14 + S15 (film 24.60 - 27.65). Plans: ../praproduksi/shotlist.json, 05_acting.md, 07_kamera.md
import { heroDapur, heroDapur2, heroKota } from './sets/hero.js';
import { E, clamp, lerp, idle, blinkAt, hop, spring } from './sz/act.js';
import { lipsync } from './sz/rig2.js';
import { VO } from './vo.js';
import { T, SUBC as SUBC_FILM } from './shots.js';

export const SUBS = [];
export const END = { top: 'KOMEN A / B / C', big: '', sub: ['FOLLOW KILAS90MENIT'] };
const SC = 1.22;
const cam = (pos, look, fov = 40, o = {}) => ({ pos, look, fov, ...o });
const hd = (a, b) => Math.atan2(b[0] - a[0], b[1] - a[1]) * 180 / Math.PI;
const wt = (k, i, e = 0) => T[k] + VO[k].words[i][e ? 'e' : 's'];
const ramp = (t, a, b, f = E.io) => f(clamp((t - a) / (b - a)));

// the test windows (film time) and where they sit in this file
const WIN = [['T1', 0, 4.86], ['T2', 16.55, 19.6], ['T3', 24.6, 27.65]];
let o = 0; const OFF = WIN.map(([id, a, b]) => { const r = { id, a, b, o }; o += b - a; return r; });
export const SUBC = SUBC_FILM.map((ch) => { const w0 = ch[0][1]; const win = OFF.find((r) => w0 >= r.a - 0.05 && w0 < r.b); return win ? ch.map(([w, s, e]) => [w, s - win.a + win.o, Math.min(e, win.b) - win.a + win.o]) : null; }).filter(Boolean);

// lip-sync from the real VO
const SP = {}; for (const k in VO) { const w = VO[k].words; SP[k] = { ...VO[k], lip: lipsync(w), span: [w[0].s - 0.06, w[w.length - 1].e + 0.1] }; }
function speech(k, t) { const S = SP[k], r = t - T[k] + 0.035; if (r < S.span[0] || r > S.span[1]) return { ex: 'neutral' };
  const i = Math.round(r * 100), e = i >= 0 && i < S.env.length ? S.env.charCodeAt(i) - 48 : 0, v = S.lip(r);
  return { ex: 'talk', talk: 'AEIOUKL'.includes(v) && e < 9 ? 'X' : v, mouthOpen: 0.5 + 0.8 * clamp((e - 12) / 24) }; }

const steam = (t) => [0, 1, 2].map((i) => ({ key: 'steam' + i, kind: 'steam', p: [[1.55, 1.25, -5.9], [2.6, 1.25, -5.9], [3.65, 1.25, -5.9]][i], size: 0.9, aspect: 0.7, k: (t * 0.35 + 0.4 + i * 0.33) % 1, s: 1 }));
// kitchen staff at work: small, out of phase loops (they never stop working: environmental storytelling)
const staff = (t, list) => list.map(([id, x, z, face, seed]) => { const b = Math.sin(t * 5.2 + seed), d = idle(t, seed, 1.2);
  return { id, x, z, scale: SC, face: face + 8 * Math.sin(t * 0.9 + seed), ex: 'neutral', headNod: 16 + 6 * b, head: d.head, sq: d.sq, hands: { L: [-90, 470 + 25 * b, 200], R: [90, 470 - 25 * b, 200] }, hand: { L: 'grip', R: 'grip' }, blink: blinkAt(t, [0.7 + seed, 2.9 + seed]) }; });

export async function augment(SETS) { await heroDapur(SETS.dapur); await heroDapur2(SETS.dapur); await heroKota(SETS.kota); }

export function buildShots() {
  const S = (id, dur, fn) => ({ id, dur, fn });
  return [
    // ---- T1: S01 (0 - 2.10) phone insert, Ujang pops up at "dijual" + rack focus; S02 (2.10 - 4.86) whip pan to the wide, arms open on "dapur MBG kayak gini"
    S('T1', 4.86, (u) => { const t = u * 4.86; const C = [2.6, 1.18, 1.5], U = [0.95, -2.25], POP = wt('l01', 3) - 0.08, WHIP = 2.1, SPREAD = wt('l01', 8) - 0.1;
      const up = spring(t, POP, 3.0, 0.38), sp = speech('l01', t);
      const ujBase = { id: 'ujangR', x: U[0], z: U[1], y: 0, scale: SC, ...sp, blink: blinkAt(t, [0.4, 3.0]) };
      const actorsBG = staff(t, [['petugasR1', -1.4, -3.0, 170, 1], ['petugasR3', 2.9, -5.05, 160, 3]]);
      if (t < WHIP) {
        // the phone shakes with the boss's chewing; focus racks from the screen to Ujang as he pops up
        const chew = t < POP + 0.15 ? Math.sin(t * 19) : 0, rack = ramp(t, POP, POP + 0.45);
        const uj = { ...ujBase, y: lerp(-0.75, 0, up), face: hd(U, [C[0], C[2]]), cheat: 0.2, cheatB: 0.2, eyes: 'wide', brows: { tilt: -0.3, raise: 0.4 + 0.6 * up, one: 0.4 }, look: [0.4, 0.25],
          crouch: lerp(62, 20, up), leanF: 14, head: -10, hands: { L: lerp([-150, 420, 200], [-230, 600, 200], up), R: lerp([150, 420, 200], [210, 640, 200], up) }, hand: { L: 'open', R: 'point' }, handDir: { L: -140, R: -60 } };
        return { set: 'dapur', sun: [-30, 22, 6], sunI: 2.2, mb: 0, cam: cam(C, [0.55, 1.05, -2.6], 36), dof: { cinf: 3.5, focus: lerp(0.62, 4.3, rack), cmax: 14 },
          props: { hp: { cp: [-0.025, -0.06 + 0.002 * chew, 0.5], tilt: -4 + 0.6 * chew, roll: -5, yaw: 6 }, calc: { v: '0', unit: 'US$' } },
          actors: [uj, { id: 'petugasR2', x: 0.75, z: -4.15, scale: SC, face: 20, ex: 'happy', hands: { L: [-120, 480, 160], R: [140, 520, 180] }, hand: { L: 'grip', R: 'grip' }, headNod: 10 }, ...actorsBG],
          fx: steam(t), subY: 1720 }; }
      // S02: the whip (0.22 s, motion-blurred) follows Ujang's arm round to the wide; locked after
      const w = ramp(t, WHIP, WHIP + 0.22, E.io), C2 = [1.6, 1.62, 2.75], L2 = [-0.4, 1.15, -3.2];
      const pos = lerp(C, C2, w), look = lerp([0.55, 1.05, -2.6], L2, w), open = spring(t, SPREAD, 2.6, 0.42), turn = ramp(t, WHIP, SPREAD, E.io);
      const uj = { ...ujBase, face: lerp(hd(U, [C2[0], C2[2]]) - 40, hd(U, [C2[0], C2[2]]), turn), cheat: 0.4, cheatB: 0.3, eyes: open > 0.5 ? 'happy' : 'dot', brows: { tilt: -0.2, raise: 0.5 + 0.4 * open },
        hands: { L: lerp([-140, 520, 120], [-300, 760, 40], open), R: lerp([140, 520, 120], [300, 760, 40], open) }, hand: { L: 'open', R: 'open' }, handDir: { L: -150, R: -30 }, leanF: 4 - 6 * open, headNod: -6 * open };
      const wave = spring(t, SPREAD + 0.35, 2.4, 0.4);   // the cook at the back raises her ladle to us
      const p2 = { id: 'petugasR2', x: 0.75, z: -4.15, scale: SC, face: lerp(20, 170, ramp(t, SPREAD, SPREAD + 0.3)), ex: wave > 0.5 ? 'happy' : 'neutral', eyes: wave > 0.5 ? 'happy' : 'dot',
        hands: { L: [-120, 480, 160], R: lerp([140, 520, 180], [220, 860, 60], wave) }, hand: { L: 'grip', R: 'open' }, handDir: { R: -60 } };
      return { set: 'dapur', sun: [-30, 22, 6], sunI: 2.2, mb: t < WHIP + 0.25 ? 1 : 0, cam: cam(pos, look, lerp(36, 58, w)), dof: { cinf: 0 }, props: { calc: { v: '0', unit: 'US$' } },
        actors: [uj, p2, ...actorsBG, { id: 'bosR', x: 2.72, z: 0.66, y: -0.62, scale: SC, face: hd([2.72, 0.66], U), ex: 'smug', hands: { L: [-120, 620, 200], R: [120, 620, 200] }, hand: { L: 'mitten', R: 'mitten' } }],
        fx: steam(t), subY: 1480 }; }),

    // ---- T2: S10 (film 16.55 - 19.60): the receipt runs out over the floor, past the boss's shoes (17.8), to the door; the camera follows its head
    S('T2', 3.05, (u) => { const t = 16.55 + u * 3.05, k = ramp(t, 16.6, 19.0, E.o), sp = speech('l04', t);
      const head = [lerp(1.2, 5.2, k), 0, lerp(-0.7, 1.45, k)], pass = ramp(t, 17.5, 18.3);
      const look = lerp([1.6, 0, -0.1], [3.6, 0, 1.15], ramp(t, 16.7, 19.3, E.io));
      const bos = { id: 'bosR', x: 3.35, z: 0.55, scale: SC, face: hd([3.35, 0.55], [-0.3, -1.6]) + 20, cheat: 0.4, ex: pass > 0.5 ? 'confused' : 'neutral', eyes: 'wide', sweat: pass > 0.7,
        headNod: lerp(4, 26, pass), look: [lerp(-0.6, 0.3, pass), lerp(0.2, 0.9, pass)], brows: { tilt: -0.3, raise: 0.3 + 0.5 * pass }, hands: { L: [-124, 440, 6], R: lerp([124, 440, 6], [140, 560, 150], pass) }, hand: { L: 'fist', R: 'open' }, handDir: { R: -40 } };
      const uj = { id: 'ujangR', x: 0.45, z: -0.55, scale: SC, face: 140, cheat: 0.5, ...sp, ex: sp.ex === 'talk' ? 'talk' : 'smug', eyes: 'half', hands: { L: [-60, 520, 220], R: [80, 520 + 20 * Math.sin(t * 22) * (t < 17.0 ? 1 : 0), 230] }, hand: { L: 'poke', R: 'poke' }, headNod: 14 };
      return { set: 'dapur', sun: [-30, 22, 6], sunI: 2.2, mb: 0, cam: cam(lerp([-0.3, 2.9, -1.6], [0.1, 2.75, -1.3], ramp(t, 16.55, 19.6)), look, 50), dof: { cinf: 0 },
        props: { struk: { k }, calc: { v: '132.602.400.000.000', unit: 'Rp' } }, actors: [bos, uj, ...staff(t, [['petugasR1', -1.2, -3.0, 150, 2]])], fx: steam(t), subY: 1650 }; }),

    // ---- T3: S14 + S15 (film 24.60 - 27.65): "Jadi..." Ujang on the first kitchen's ridge; crane up slow-to-fast, the field copies itself out to the hills on "dapur!", the camera settles
    S('T3', 3.05, (u) => { const t = 24.6 + u * 3.05, cr = ramp(t, 24.6, 27.3, E.io), n = Math.round(Math.pow(29467, ramp(t, wt('l06', 8) - 0.5, wt('l06', 12) + 0.15, E.i)));
      const J = hop(t, wt('l06', 12), { h: 0.5 }), joy = ramp(t, wt('l06', 12) - 0.05, wt('l06', 12) + 0.15);
      const uj = { id: 'ujangR', x: 0, z: 2, y: 6.5 + J.y, sq: J.sq, crouch: J.crouch, scale: SC, face: hd([0, 2], [10, 24]), cheat: 0.5, ...speech('l06', t), eyes: joy > 0.5 ? 'happy' : 'dot', look: [0, 0.8],
        hands: { L: lerp([-140, 520, 60], [-260, 900, 40], joy), R: lerp([140, 520, 60], [260, 900, 40], joy) }, hand: { L: 'open', R: 'open' }, head: -18 };
      return { set: 'kota', props: { field: { n }, hills: {} }, actors: [uj], mb: 0, cam: cam(lerp([7, 9.5, 14], [16, 24, 52], cr), lerp([0, 6.8, 2], [-14, 0, -320], cr), lerp(40, 50, cr)), dof: { cinf: 0 },
        shadow: { ext: lerp(40, 220, cr), c: [lerp(0, -20, cr), lerp(0, -60, cr)] }, subY: 430 }; }),
  ];
}
