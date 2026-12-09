// MU-MBG hero frames (gerbang G3, praproduksi v1): one second per hero, the still is taken at +0.5 s.
// Render: SHOTS=shots_hero SS=2 python render.py stills 0.5 1.5 2.5 ...   (?shots=shots_hero)
// Ids follow praproduksi/shotlist.json: H1 = S01 (hook), H2 = S10 (struk), H3 = S15 (29.000 dapur), H4 = S19 (hujan ompreng), H5 = S25 (stadion kedua), H6 = S29 (dapur kacau)
import { heroDapur, heroDapur2, heroKota, heroStadion, heroLight, heroChaos } from './sets/hero.js';

export const SUBS = [];
export const END = { top: 'KOMEN A / B / C', big: '', sub: ['FOLLOW KILAS90MENIT'] };
const SC = 1.22;
const cam = (pos, look, fov = 40, o = {}) => ({ pos, look, fov, ...o });
const hd = (a, b) => Math.atan2(b[0] - a[0], b[1] - a[1]) * 180 / Math.PI;   // heading from [x, z] a toward [x, z] b
// subtitle as it will sit in the film at that moment: the words of the chunk, the spoken one in yellow
const W = (i, ...words) => words.map((w, k) => [w, i + 0.05 + 0.05 * k, i + 0.95]);
export const SUBC = [W(0, 'DIJUAL...'), W(2, 'TRILIUN'), W(3, '29.000', 'DAPUR!'), W(4, 'OMPRENG.'), W(5, 'HAMPIR', 'DUA MU...'), W(6, 'DAPUR', 'UJANG?')];   // (the TV frame, t = 1, has noSub)

export const KLOOK = { envI: 0.45, hemi: ['#a9bcd6', '#4a403a', 0.5], sat: 1.06, expo: 1.05, bloom: 0.38, curve: 0.22, lift: 0.03, liftCol: '#1d3640', gain: '#fff4e6', ao: 0.75, glow: 0.1 };
// a point in front of a camera: dist along the view, x right, y up (metres), for props framed to the lens
export const lensAt = (pos, look, dist, x, y) => { const d = look.map((v, i) => v - pos[i]), L = Math.hypot(...d), f = d.map((v) => v / L);
  const r0 = [-f[2], 0, f[0]], rl = Math.hypot(...r0), r = r0.map((v) => v / rl), u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
  return [0, 1, 2].map((i) => pos[i] + f[i] * dist + r[i] * x + u[i] * y); };
const steam = (t) => [0, 1, 2].map((i) => ({ key: 'steam' + i, kind: 'steam', p: [[1.55, 1.25, -5.9], [2.6, 1.25, -5.9], [3.65, 1.25, -5.9]][i], size: 0.9, aspect: 0.7, k: (0.4 + i * 0.33) % 1, s: 1 }));

export async function augment(SETS) { await heroDapur(SETS.dapur); await heroDapur2(SETS.dapur); await heroKota(SETS.kota); await heroStadion(SETS.stadion); heroLight(SETS.dapur); await heroChaos(SETS.dapur); }

export function buildShots() {
  const S = (id, dur, fn) => ({ id, dur, fn });
  return [
    // H1 = S01: over the boss's shoulder, his phone (the red stadium, live) in the foreground, Ujang popping up behind it, the busy MBG kitchen beyond
    S('H1', 1, () => { const C = [2.62, 1.16, 1.55], U = [1.15, -2.3];
      return { set: 'dapur', sun: [-30, 22, 6], sunI: 3.4, sunCol: '#ffd6a0', mb: 0, look: KLOOK, vig: 0.5,
        cam: cam(C, [0.95, 1.22, -2.6], 34), dof: { cinf: 16, focus: 4.1, cmax: 9 },
        props: { hp: { cp: [-0.045, -0.075, 0.5], tilt: -6, roll: -9, yaw: 10 }, calc: { v: '0', unit: 'US$' }, beams: {} },
        actors: [
          { id: 'ujangR', x: U[0], z: U[1], y: 0, scale: SC, face: hd(U, [C[0], C[2]]), cheat: 0.2, cheatB: 0.2, ex: 'talk', talk: 'O', mouthOpen: 1, eyes: 'wide',
            brows: { tilt: -0.3, raise: 1, one: 0.4 }, look: [0.5, 0.3], crouch: 26, leanF: 18, head: -12, hands: { L: [-250, 560, 200], R: [240, 640, 200] }, hand: { L: 'open', R: 'open' }, handDir: { L: -150, R: -40 } },
          { id: 'petugasR2', x: -0.9, z: -4.5, scale: SC, face: 70, ex: 'neutral', headNod: 18, hands: { L: [-120, 480, 160], R: [140, 520, 180] }, hand: { L: 'grip', R: 'grip' } },
          { id: 'petugasR3', x: 2.9, z: -5.05, scale: SC, face: 160, ex: 'effort', hands: { L: [-60, 560, 220], R: [70, 600, 230] }, hand: { L: 'grip', R: 'grip' } },
        ],
        fx: steam(0), subY: 1720 }; }),
    // TV: the live broadcast picture for the boss's phone (cropped 16:9 from the middle of this frame into tex/hp_stadion.jpg)
    S('TV', 1, () => ({ set: 'stadion', props: { players: {} }, actors: [], mb: 0, cam: cam([-58, 24, 6], [6, 2, -2], 30), dof: { cinf: 0 }, shadow: { ext: 110, c: [0, 0] }, ov: { noSub: true, noLogo: true } })),
    // H2 = S10: low on the floor: the receipt runs past the boss's shoes and out of the bright door; Ujang at the calculator behind
    S('H2', 1, () => ({ set: 'dapur', sun: [-30, 22, 6], sunI: 3.2, sunCol: '#ffd6a0', mb: 0, look: KLOOK, vig: 0.5,
      cam: cam([3.4, 0.5, 3.1], [2.05, 0.85, -0.6], 62), dof: { cinf: 10, focus: 2.65, cmax: 8 },
      props: { struk2: {}, calc: { v: '132.602.400.000.000', unit: 'Rp' }, beams: {} },
      actors: [
        { id: 'bosR', x: 2.6, z: 0.6, scale: SC, face: hd([2.6, 0.6], [3.9, 2.2]), cheat: 0.3, ex: 'shock', eyes: 'wide', sweat: true, headNod: 24, look: [0, 0.85], brows: { tilt: -0.4, raise: 1 },
          leanF: 10, hands: { L: [-170, 505, 190], R: [170, 510, 190] }, hand: { L: 'grip', R: 'grip' } },
        { id: 'ujangR', x: 0.45, z: -1.85, scale: SC, face: hd([0.45, -1.85], [3.4, 3.1]) + 15, cheat: 0.4, ex: 'smug', eyes: 'half', hands: { L: [-60, 520, 220], R: [80, 540, 230] }, hand: { L: 'poke', R: 'poke' }, headNod: 12 },
        { id: 'petugasR1', x: -1.2, z: -3.4, scale: SC, face: 150, ex: 'neutral', headNod: 18, hands: { L: [-90, 470, 200], R: [90, 470, 200] }, hand: { L: 'grip', R: 'grip' } } ],
      fx: steam(0), subY: 1560 })),
    // H3 = S15: the crane has risen: 29.467 kitchens fill the fields to the hills, the first one (with its sign) in the foreground
    S('H3', 1, () => ({ set: 'kota', props: { kota2: { on: true }, field: { n: 29467 }, hills: {} }, mb: 0, vig: 0.45,
      sun: [-120, 60, -400], sunI: 3.4, sunCol: '#ffc58a',
      look: { skyCols: [[1.0, 0.74, 0.5], [0.36, 0.5, 0.78]], clouds: 0.45, fog: ['#e9c9a6', 250, 4200], hemi: ['#c9d4f0', '#6a5a40', 0.9], sat: 1.08, expo: 1.05, bloom: 0.45, curve: 0.18, lift: 0.02, liftCol: '#2a3550', gain: '#fff0dc' },
      actors: [{ id: 'ujangR', x: -25.3, z: 40.6, y: 33.15, scale: SC, face: hd([-25.3, 40.6], [-24.5, 48]), cheat: 0.5, ex: 'happy', eyes: 'happy', look: [0, 0.6], hands: { L: [-260, 900, 40], R: [260, 900, 40] }, hand: { L: 'open', R: 'open' }, head: -10 }],
      cam: cam([-25.0, 38.6, 55.5], [-24, -50, -400], 46), dof: { cinf: 0 }, shadow: { ext: 220, c: [-20, -60] }, subY: 430 })),
    // H4 = S19: from the lower stand: ompreng rain down on the red stadium and pile up on the pitch, red seats in front
    S('H4', 1, () => { const CP = [-51.5, 5.0, 5.6], CL = [-30, 14, -4], A = (d, x, y, rx, ry, rz) => [...lensAt(CP, CL, d, x, y), rx, ry, rz];
      return { set: 'stadion', props: { heap: { level: 1.1 }, rain: {}, hujanMid: {}, kursi: { p: [-49.4, 3.62, 1.5], ry: Math.PI / 2 },
        omprengHero: { list: [A(1.5, -0.2, -0.32, -0.9, 0.5, 0.35), A(2.6, 0.22, 0.12, -1.15, -0.4, -0.2), A(4.2, -0.55, 0.95, -0.6, 1.3, 0.6), A(6.5, 0.85, 1.9, -1.4, 0.2, -0.8), A(9.5, -1.0, 3.4, -0.3, 2.4, 0.4)] } },
      actors: [], mb: 0, look: { hdri: 'kloofendal_48d_partly_cloudy_puresky', envI: 1.1, bloom: 0.4, curve: 0.2, sat: 1.08 }, vig: 0.45,
      cam: cam(CP, CL, 56), dof: { cinf: 6, focus: 2.6, cmax: 10 }, shadow: { ext: 120, c: [0, 0] }, subY: 1500 }; }),
    // H5 = S25: over the Manchester terraces: the red stadium and, beside it, the second one at 80 % on scaffolding with a tower crane
    S('H5', 1, () => ({ set: 'stadion', props: { twin: { k: 0.8 }, scaffold: {}, rumah: {} }, actors: [], mb: 0, cam: cam([70, 75, 340], [100, 12, 0], 36), dof: { cinf: 0 }, shadow: { ext: 260, c: [90, 40] }, subY: 430 })),
    // H6 = S29: the same kitchen, now a pitch: #4 fights a wok fire with the extinguisher (panic), #10 keeps a drumstick up like a ball (proud, oblivious),
    // #9 heads a flying ompreng (rice everywhere), #7 slips on the wet floor by the sign; smoke, alarm, a tipped chair. Warm fire key vs cool room
    S('H6', 1, () => ({ set: 'dapur', sun: [-30, 22, 6], sunI: 1.6, sunCol: '#ffe2c0', mb: 0, look: { ...KLOOK, hemi: ['#9fb4d4', '#3e3532', 0.42], envI: 0.4, bloom: 0.5 }, vig: 0.5,
      cam: cam([2.95, 1.28, 2.7], [2.55, 1.2, -5.5], 58), dof: { cinf: 8, focus: 2.4, cmax: 7 },
      props: { kacau: {}, rusuh: {}, api: { k: 1, t: 0.3 }, busa: { k: 1, a: [2.25, 1.5, -5.0], b: [2.6, 1.1, -5.85] }, terbang: { p: [3.55, 1.85, -2.1], r: [1.1, 0.5, -0.5] }, ayamBola: { p: [2.48, 0.74, 0.12], r: [0.4, 0.3, 2.5] } },
      actors: [
        { id: 'pemainR1', x: 2.05, z: -4.85, scale: SC, face: 200, cheat: 0.8, cheatB: 0.7, num: 4, ex: 'scared', eyes: 'wide', brows: { tilt: 0.5, raise: 1 }, sweat: true, leanF: -10,
          hands: { L: [-150, 620, 160], R: [190, 760, 200] }, hand: { L: 'grip', R: 'grip' }, tool: 'apar', toolHand: 'R', toolAng: -0.5 },
        { id: 'pemainR2', x: 2.2, z: 0.15, scale: SC, face: 15, cheat: 0.6, num: 10, ex: 'happy', eyes: 'happy', look: [0.6, -0.5], headNod: 18, feet: { R: [40, 330, 120, -25] },
          hands: { L: [-300, 600, 40], R: [300, 640, 40] }, hand: { L: 'open', R: 'open' }, handDir: { L: -160, R: -20 } },
        { id: 'pemainR3', x: 3.65, z: -2.45, y: 0.1, scale: SC, face: 330, cheat: 0.55, num: 9, ex: 'effort', eyes: 'dot', look: [-0.2, 0.9], head: -14, leanF: -8,
          hands: { L: [-240, 520, 60], R: [240, 520, 60] }, hand: { L: 'fist', R: 'fist' } } ],
      fx: [{ key: 'smoke1', kind: 'smoke', p: [1.7, 3.2, -6.0], size: 1.6, k: 0.4 }], subY: 1600 })),
  ];
}
