// MU-MBG hero frames (gerbang G3, praproduksi v1): one second per hero, the still is taken at +0.5 s.
// Render: SHOTS=shots_hero SS=2 python render.py stills 0.5 1.5 2.5 ...   (?shots=shots_hero)
// Ids follow praproduksi/shotlist.json: H1 = S01 (hook), H2 = S10 (struk), H3 = S15 (29.000 dapur), H4 = S19 (hujan ompreng), H5 = S25 (stadion kedua), H6 = S29 (dapur kacau)
import { heroDapur, heroDapur2, heroKota, heroStadion } from './sets/hero.js';

export const SUBS = [];
export const END = { top: 'KOMEN A / B / C', big: '', sub: ['FOLLOW KILAS90MENIT'] };
const SC = 1.22;
const cam = (pos, look, fov = 40, o = {}) => ({ pos, look, fov, ...o });
const hd = (a, b) => Math.atan2(b[0] - a[0], b[1] - a[1]) * 180 / Math.PI;   // heading from [x, z] a toward [x, z] b
// subtitle as it will sit in the film at that moment: the words of the chunk, the spoken one in yellow
const W = (i, ...words) => words.map((w, k) => [w, i + 0.05 + 0.05 * k, i + 0.95]);
export const SUBC = [W(0, 'DIJUAL...'), W(2, 'TRILIUN'), W(3, '29.000', 'DAPUR!'), W(4, 'OMPRENG.'), W(5, 'HAMPIR', 'DUA MU...'), W(6, 'DAPUR', 'UJANG?')];   // (the TV frame, t = 1, has noSub)

const steam = (t) => [0, 1, 2].map((i) => ({ key: 'steam' + i, kind: 'steam', p: [[1.55, 1.25, -5.9], [2.6, 1.25, -5.9], [3.65, 1.25, -5.9]][i], size: 0.9, aspect: 0.7, k: (0.4 + i * 0.33) % 1, s: 1 }));

export async function augment(SETS) { await heroDapur(SETS.dapur); await heroDapur2(SETS.dapur); await heroKota(SETS.kota); await heroStadion(SETS.stadion); }

export function buildShots() {
  const S = (id, dur, fn) => ({ id, dur, fn });
  return [
    // H1 = S01: over the boss's shoulder, his phone (the red stadium, live) in the foreground, Ujang popping up behind it, the busy MBG kitchen beyond
    S('H1', 1, () => { const C = [2.6, 1.18, 1.5], U = [0.95, -2.25];
      return { set: 'dapur', sun: [-30, 22, 6], sunI: 2.2, mb: 0,
        cam: cam(C, [0.55, 1.05, -2.6], 36), dof: { cinf: 3.5, focus: 0.62, cmax: 14 },
        props: { hp: { cp: [-0.025, -0.06, 0.5], tilt: -4, roll: -5, yaw: 6 }, calc: { v: '0', unit: 'US$' } },
        actors: [
          { id: 'ujangR', x: U[0], z: U[1], y: 0, scale: SC, face: hd(U, [C[0], C[2]]), cheat: 0.2, cheatB: 0.2, ex: 'talk', talk: 'O', mouthOpen: 1, eyes: 'wide',
            brows: { tilt: -0.3, raise: 1, one: 0.4 }, look: [0.4, 0.25], crouch: 20, leanF: 14, head: -10, hands: { L: [-230, 600, 200], R: [210, 640, 200] }, hand: { L: 'open', R: 'point' }, handDir: { L: -140, R: -60 } },
          { id: 'bosR', x: 2.72, z: 0.66, y: -0.62, scale: SC, face: hd([2.62, 0.42], [0.55, -2.6]), ex: 'smug', hands: { L: [-120, 620, 200], R: [120, 620, 200] }, hand: { L: 'mitten', R: 'mitten' } },
          { id: 'petugasR1', x: -0.5, z: -2.45, scale: SC, face: 170, ex: 'neutral', headNod: 18, hands: { L: [-90, 470, 200], R: [90, 470, 200] }, hand: { L: 'grip', R: 'grip' } },
          { id: 'petugasR2', x: 0.75, z: -4.15, scale: SC, face: 20, ex: 'happy', hands: { L: [-120, 480, 160], R: [140, 520, 180] }, hand: { L: 'grip', R: 'grip' }, headNod: 10 },
          { id: 'petugasR3', x: 2.9, z: -5.05, scale: SC, face: 160, ex: 'effort', hands: { L: [-60, 560, 220], R: [70, 600, 230] }, hand: { L: 'grip', R: 'grip' } },
        ],
        fx: steam(0), subY: 1720 }; }),
    // TV: the live broadcast picture for the boss's phone (cropped 16:9 from the middle of this frame into tex/hp_stadion.jpg)
    S('TV', 1, () => ({ set: 'stadion', props: { players: {} }, actors: [], mb: 0, cam: cam([-58, 24, 6], [6, 2, -2], 30), dof: { cinf: 0 }, shadow: { ext: 110, c: [0, 0] }, ov: { noSub: true, noLogo: true } })),
    // H2 = S10: low on the floor: the receipt runs past the boss's shoes and out of the bright door; Ujang at the calculator behind
    S('H2', 1, () => ({ set: 'dapur', sun: [-30, 22, 6], sunI: 2.2, mb: 0, cam: cam([-0.3, 2.9, -1.6], [3.4, 0.0, 1.1], 50), dof: { cinf: 0 },
      props: { struk: {}, calc: { v: '132.602.400.000.000', unit: 'Rp' } },
      actors: [
        { id: 'bosR', x: 3.35, z: 0.55, scale: SC, face: hd([3.35, 0.55], [-0.3, -1.6]) + 20, cheat: 0.4, ex: 'confused', eyes: 'wide', headNod: 22, look: [-0.3, 0.9], brows: { tilt: -0.3, raise: 0.8 }, hands: { L: [-124, 440, 6], R: [140, 560, 150] }, hand: { L: 'fist', R: 'open' }, handDir: { R: -40 }, sweat: true },
        { id: 'ujangR', x: 0.45, z: -0.55, scale: SC, face: 140, cheat: 0.5, ex: 'smug', hands: { L: [-60, 520, 220], R: [80, 520, 230] }, hand: { L: 'poke', R: 'poke' }, headNod: 14 },
        { id: 'petugasR1', x: -1.2, z: -3.0, scale: SC, face: 150, ex: 'happy', hands: { L: [-90, 470, 200], R: [90, 470, 200] }, hand: { L: 'grip', R: 'grip' } } ],
      fx: steam(0), subY: 1650 })),
    // H3 = S15: the crane has risen: 29.467 kitchens fill the fields to the hills, the first one (with its sign) in the foreground
    S('H3', 1, () => ({ set: 'kota', props: { field: { n: 29467 }, hills: {} }, actors: [], mb: 0, cam: cam([16, 24, 52], [-14, 0, -320], 50), dof: { cinf: 0 }, shadow: { ext: 220, c: [-20, -60] }, subY: 430 })),
    // H4 = S19: from the lower stand: ompreng rain down on the red stadium and pile up on the pitch, red seats in front
    S('H4', 1, () => ({ set: 'stadion', props: { heap: { level: 0.9 }, rain: {}, kursi: { p: [-49.4, 3.62, 1.5], ry: Math.PI / 2 } }, actors: [], mb: 0,
      cam: cam([-51.5, 5.6, 4.5], [10, 15, -6], 58), dof: { cinf: 0 }, shadow: { ext: 120, c: [0, 0] }, subY: 1460 })),
    // H5 = S25: over the Manchester terraces: the red stadium and, beside it, the second one at 80 % on scaffolding with a tower crane
    S('H5', 1, () => ({ set: 'stadion', props: { twin: { k: 0.8 }, scaffold: {}, rumah: {} }, actors: [], mb: 0, cam: cam([70, 75, 340], [100, 12, 0], 36), dof: { cinf: 0 }, shadow: { ext: 260, c: [90, 40] }, subY: 430 })),
    // H6 = S29: the same wide as S02, now in chaos: footballers in red kits and hairnets cook; burnt rice smoking, trays on the floor, the alarm light
    S('H6', 1, () => ({ set: 'dapur', sun: [-30, 22, 6], sunI: 2.0, mb: 0, cam: cam([1.6, 1.62, 2.75], [-0.4, 1.15, -3.2], 58), dof: { cinf: 0 },
      props: { kacau: {} },
      actors: [
        { id: 'pemainR1', x: 2.6, z: -5.0, scale: SC, face: 180, num: 7, ex: 'scared', hands: { L: [-80, 560, 220], R: [90, 640, 230] }, hand: { L: 'grip', R: 'grip' } },
        { id: 'pemainR2', x: -0.6, z: -0.3, scale: SC, face: 30, cheat: 0.6, ex: 'happy', eyes: 'happy', feet: { R: [10, 260, 60, -20] }, hands: { L: [-260, 700, 40], R: [240, 640, 40] }, hand: { L: 'open', R: 'open' }, handDir: { L: -150, R: -30 }, tool: 'ompreng', toolHand: 'L', toolAng: -0.4 },
        { id: 'pemainR3', x: 1.0, z: -1.9, scale: SC, face: 200, cheat: 0.7, ex: 'confused', hands: { L: [-260, 560, 40], R: [260, 560, 40] }, hand: { L: 'open', R: 'open' }, handDir: { L: -160, R: -20 }, sweat: true },
        { id: 'pemainR4', x: 3.7, z: -3.6, scale: SC, face: 230, cheat: 0.5, ex: 'scared', hands: { L: [-200, 700, 120], R: [200, 760, 120] }, hand: { L: 'open', R: 'open' } } ],
      fx: [{ key: 'smoke1', kind: 'smoke', p: [2.0, 2.0, -5.6], size: 2.6, k: 0.5 }, { key: 'smoke2', kind: 'smoke', p: [3.4, 2.3, -5.5], size: 2.2, k: 0.35 }, ...steam(0)], subY: 1480 })),
  ];
}
