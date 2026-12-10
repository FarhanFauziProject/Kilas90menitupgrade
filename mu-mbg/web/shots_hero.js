// MU-MBG hero frames (gerbang G3, praproduksi v1): one second per hero, the still is taken at +0.5 s.
// Render: SHOTS=shots_hero SS=2 python render.py stills 0.5 1.5 2.5 ...   (?shots=shots_hero)
// Ids follow praproduksi/shotlist.json: H1 = S01 (hook), H2 = S10 (struk), H3 = S15 (29.000 dapur), H4 = S19 (hujan ompreng), H5 = S25 (stadion kedua), H6 = S29 (dapur kacau)
import { heroDapur, heroDapur2, heroKota, heroStadion, heroLight, heroChaos } from './sets/hero.js';
import { lerp } from './sz/act.js';

export const SUBS = [];
export const END = { top: 'KOMEN A / B / C', big: '', sub: ['FOLLOW KILAS90MENIT'] };
const SC = 1.22;
const cam = (pos, look, fov = 40, o = {}) => ({ pos, look, fov, ...o });
const hd = (a, b) => Math.atan2(b[0] - a[0], b[1] - a[1]) * 180 / Math.PI;   // heading from [x, z] a toward [x, z] b
// subtitle as it will sit in the film at that moment: the words of the chunk, the spoken one in yellow
const W = (i, ...words) => words.map((w, k) => [w, i + 0.05 + 0.05 * k, i + 0.95]);
export const SUBC = [W(0, 'DIJUAL...'), W(2, 'TRILIUN'), W(3, '29.000', 'DAPUR!'), W(4, 'OMPRENG.'), W(5, 'HAMPIR', 'DUA MU...'), W(6, 'DAPUR', 'UJANG?')];   // (the TV frame, t = 1, has noSub)

export const KLOOK = { envI: 0.45, hemi: ['#a9bcd6', '#4a403a', 0.5], sat: 1.06, expo: 1.05, bloom: 0.38, curve: 0.22, lift: 0.03, liftCol: '#1d3640', gain: '#fff4e6', ao: 0.75, glow: 0.1 };
// H1 (G5): the kitchen read clean: white tiles, navy, steel; warm only in the highlights
export const KLOOK_CLEAN = { ...KLOOK, hemi: ['#c3d2e6', '#4c4f55', 0.62], envI: 0.55, sat: 1.0, gain: '#fbfcff', liftCol: '#1b2a3c', lift: 0.025, curve: 0.18 };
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
    // H1 = S01 (G5): over the boss's shoulder (his back and cheek soft in the left foreground, the phone in his hands, MU on screen);
    // Ujang pops up behind the counter: head tilted, one brow up, one palm flat on the steel, the other finger at the phone
    S('H1', 1, () => { const C = [3.12, 1.58, 2.6], U = [1.15, -2.3], B = [2.42, 1.645];
      return { set: 'dapur', sun: [-30, 22, 6], sunI: 3.0, sunCol: '#fff1de', mb: 0, look: KLOOK_CLEAN, vig: 0.42,
        cam: cam(C, [1.0, 1.12, -2.6], 34), dof: { cinf: 9, focus: 5.0, cmax: 7 },
        props: { hp: { cp: [0.03, -0.11, 0.62], tilt: -4, roll: -6, yaw: 8, s: 0.8 }, calc: { v: '0', unit: 'US$' }, beams: {} },
        actors: [
          { id: 'bosR', x: B[0], z: B[1], scale: SC, face: 82, crouch: 130, ex: 'neutral', eyes: 'dot', look: [0.7, 0.7], headNod: 20, mouth: 'X', hands: { L: [200, 520, 300], R: [320, 500, 200] }, hand: { L: 'grip', R: 'grip' } },
          { id: 'ujangR', x: U[0], z: U[1], y: 0, scale: SC, face: hd(U, [C[0], C[2]]) - 8, cheat: 0.5, ex: 'smug', eyes: 'half', brows: { tilt: 0.1, raise: 0.2, one: 1 }, mouth: 'smirk',
            look: [0.45, 0.5], crouch: 34, leanF: 16, head: 15, torso: 6,
            hands: { L: [-230, 450, 300], R: [340, 560, 300] }, hand: { L: 'open', R: 'point' }, handDir: { R: 35 } },
          { id: 'petugasR2', x: -0.9, z: -4.5, scale: SC, face: 70, ex: 'neutral', headNod: 18, hands: { L: [-120, 480, 160], R: [140, 520, 180] }, hand: { L: 'grip', R: 'grip' } },
          { id: 'petugasR3', x: 2.9, z: -5.05, scale: SC, face: 160, ex: 'effort', hands: { L: [-60, 560, 220], R: [70, 600, 230] }, hand: { L: 'grip', R: 'grip' } },
        ],
        fx: steam(0), subY: 1720 }; }),
    // TV: the live broadcast picture for the boss's phone (cropped 16:9 from the middle of this frame into tex/hp_stadion.jpg)
    S('TV', 1, () => ({ set: 'stadion', props: { players: {} }, actors: [], mb: 0, cam: cam([-58, 24, 6], [6, 2, -2], 30), dof: { cinf: 0 }, shadow: { ext: 110, c: [0, 0] }, ov: { noSub: true, noLogo: true } })),
    // H2 = S10 (G5): low on the floor behind the paper heap. At 'TRILIUN' the boss, on a plastic chair, chokes: coffee sprays out of his mouth,
    // the chair tips back on two legs, his feet kick up, one fist clamps the receipt; the paper runs from the heap at the lens up to that fist and on
    // back to the calculator, where Ujang stands, arms folded, pleased
    S('H2', 1, () => { const B = [2.85, 0.7], C = [3.45, 0.32, 3.7], hB = hd(B, [C[0], C[2]]) + 58;
      return { set: 'dapur', sun: [-30, 22, 6], sunI: 3.0, sunCol: '#fff1de', mb: 0, look: KLOOK_CLEAN, vig: 0.48,
        cam: cam(C, [2.0, 0.82, -0.6], 60), dof: { cinf: 9, focus: 2.75, cmax: 8 },
        props: { struk2: { only: 'tumpuk' }, calc: { v: '132.602.400.000.000', unit: 'Rp' }, beams: {},
          struk3: { on: 'bosR', at: 'handL', a: [[0.85, 0.96, -1.1], [1.0, 0.95, -0.95], [1.1, 0.55, -0.85], [1.25, 0.003, -0.6], [1.9, 0.003, -0.75], [2.2, 0.003, -0.3], [1.6, 0.003, -0.1], [1.75, 0.003, 0.35], [2.2, 0.003, 0.65], [2.45, 0.4, 0.95]],
            b: [[2.75, 0.5, 1.3], [2.85, 0.003, 1.6], [3.1, 0.003, 1.95], [2.9, 0.003, 2.3], [3.3, 0.003, 2.7], [3.8, 0.003, 3.9]] },
          kursiBos: { p: [B[0] + 0.05, B[1] - 0.12], ry: hB * Math.PI / 180, tip: 0.38 },
          cangkir: { on: 'bosR', at: 'handR', off: [0, 0.05, 0], r: [0.2, 0, -0.9] },
          semburan: { on: 'bosR', at: 'mouth', off: [-0.03, 0, 0.02], dir: [-0.45, 0.62, 0.65], k: 0.85 } },
        actors: [
          { id: 'bosR', x: B[0], z: B[1], y: 0.08, scale: SC, face: hB, cheat: 0.55, roll: 9, ex: 'shock', eyes: 'wide', brows: { tilt: -0.6, raise: 1 }, mouth: 'O2', sweat: true, look: [0.2, -0.3],
            crouch: 250, leanF: -22, torso: -12, head: 14, feet: { L: [-60, 210, 260, -30], R: [60, 300, 300, -40] },
            hands: { L: [-260, 560, 300], R: [330, 760, 80] }, hand: { L: 'fist', R: 'grip' } },
          { id: 'ujangR', x: 0.45, z: -1.85, scale: SC, face: hd([0.45, -1.85], [C[0], C[2]]) + 15, cheat: 0.4, ex: 'smug', eyes: 'half', brows: { tilt: 0, raise: 0.1, one: 0.8 }, headNod: 10, head: 6,
            hands: { L: [90, 560, 140], R: [-90, 580, 150] }, hand: { L: 'fist', R: 'fist' } },
          { id: 'petugasR1', x: -1.2, z: -3.4, scale: SC, face: 150, ex: 'shock', eyes: 'wide', headNod: 4, hands: { L: [-90, 470, 200], R: [90, 470, 200] }, hand: { L: 'grip', R: 'grip' } } ],
        fx: steam(0), subY: 1560 }; }),
    // H3 = S15: the crane has risen: 29.467 kitchens fill the fields to the hills, the first one (with its sign) in the foreground
    S('H3', 1, () => ({ set: 'kota', props: { kota2: { on: true }, field: { n: 29467 }, hills: {} }, mb: 0, vig: 0.45,
      sun: [-420, 110, -60], sunI: 3.6, sunCol: '#ffc58a',
      look: { skyCols: [[1.0, 0.74, 0.5], [0.36, 0.5, 0.78]], clouds: 0.45, fog: ['#e9c9a6', 250, 4200], hemi: ['#c9d4f0', '#6a5a40', 0.9], sat: 1.08, expo: 1.05, bloom: 0.45, curve: 0.18, lift: 0.02, liftCol: '#2a3550', gain: '#fff0dc' },
      actors: [{ id: 'ujangR', x: -25.3, z: 40.6, y: 33.15, scale: SC, face: hd([-25.3, 40.6], [-24.5, 48]), cheat: 0.5, ex: 'happy', eyes: 'happy', look: [0, 0.6], hands: { L: [-260, 900, 40], R: [260, 900, 40] }, hand: { L: 'open', R: 'open' }, head: -10 }],
      cam: cam([-25.0, 38.6, 55.5], [-24, -50, -400], 46), dof: { cinf: 0 }, shadow: { ext: 220, c: [-20, -60] }, subY: 430 })),
    // H4 = S19 (G5): from pitch level: trays land around the lens (one flat on the grass, one tumbling in, one bouncing with a rice splash),
    // a steward ducks under his golf umbrella as one clangs off it, the rain thins into the red stand behind
    // H4 (G6): the moment of the hit, pitch level. The camera has eased toward the steward (the gag reads on a phone) but keeps the pitch,
    // the stand and the bouncing foreground tray. The main tray (1.6x) lands on the canopy, the umbrella tilts ~18 deg, the grip stays in
    // his rendered hand (contact mark), the free hand flinches up, knees bent, head pulled in, eyes squeezed.
    S('H4', 1, () => { const CP = [-33, 0.62, 20], CL0 = [-8, 5.0, 9], CL = lerp(CL0, [-26.3, 2.1, 16.7], 0.55), A = (d, x, y, rx, ry, rz, sc) => [...lensAt(CP, CL, d, x, y), rx, ry, rz, sc];
      const ST = [-26.6, 17.2], bounce = lensAt(CP, CL, 3.0, 0.3, -0.62);
      return { set: 'stadion', props: { heap: { level: 0 }, rain: { n: 220 }, hujanMid: {}, h4lantai: {}, rumput: { c: [-30, 17], r: 9 },
        omprengHero: { list: [A(1.5, -0.2, -0.62, 0.5, 0.5, 0.1), [bounce[0], 0.2, bounce[2], 0.55, 1.1, -0.35], A(6.0, -0.9, 1.1, -0.5, 1.6, 0.9)] },
        cipratan: { list: [[bounce[0], 0.05, bounce[2], 0.55, 0.55], [ST[0] + 0.36, 2.72, ST[1] + 0.2, 0.35, 0.45]] },
        payung: { on: 'satpamR1', at: 'handR', off: [0, 0, 0], r: [0.12, 0, -0.62] }, ompreng3: { on: 'satpamR1', at: 'handR', off: [0.36, 1.06, 0.1], r: [0.35, 0.5, 1.05], s: 1.6 } },
      actors: [{ id: 'satpamR1', x: ST[0], z: ST[1], scale: 1.12, face: hd(ST, [CP[0], CP[2]]) + 15, cheat: 0.4, ex: 'scared', eyes: 'squint', brows: { tilt: -1, raise: 0.4 }, sweat: true,
        look: [0, 0.4], crouch: 108, headNod: 28, leanF: 2, head: -8, hands: { L: [-240, 790, 140], R: [190, 820, 60] }, hand: { L: 'open', R: 'grip' }, handDir: { L: -140 } }],
      mb: 0, look: { hdri: 'kloofendal_48d_partly_cloudy_puresky', envI: 1.15, bloom: 0.32, curve: 0.2, sat: 0.95 }, vig: 0.45,
      fx: [{ key: 'klang', kind: 'smoke', p: [ST[0] + 0.3, 2.62, ST[1] + 0.12], size: 0.45, k: 0.2, depth: true }],
      cam: cam(CP, CL, 46), dof: { cinf: 1.6, focus: 5.0, cmax: 3.5 }, shadow: { ext: 40, c: [-26, 12] }, subY: 1500 }; }),
    // H5 = S25: over the Manchester terraces: the red stadium and, beside it, the second one at 80 % on scaffolding with a tower crane
    S('H5', 1, () => ({ set: 'stadion', props: { twin: { k: 0.8 }, scaffold: {}, rumah: {} }, actors: [], mb: 0, cam: cam([70, 75, 340], [100, 12, 0], 36), dof: { cinf: 0 }, shadow: { ext: 260, c: [90, 40] }, subY: 430 })),
    // H6 = S29 (G5): one gag, chained. #10 (FG, centre) keeps a drumstick up on his instep like a ball, cocky, eyes on it; his last touch sent a tray
    // into #9's head behind him (rice everywhere, #9 stunned); at the back #4 panics at a wok that went up in flames (sodet raised, leaning away).
    // Warm fire light and smoke come from that wok; the alarm blinks above. The extinguisher stays with Ujang for the end.
    // H6 (G6): the camera turns so the wok sits right of centre and #10 juggles on the left, smaller (about 15%) and out of the
    // camera-to-wok line; #9 in the middle heads the tray, #4 recoils from the flare beside the wok. Nothing covers the kick, the
    // drumstick, the wok or the cook. #10 is side-on so the kicking leg (thigh, knee, shin, boot) reads against the floor.
    // H6 (G6): the over-kick. The camera turns so the wok sits right of centre and #10 is on the left, smaller (about a quarter) and out
    // of the camera-to-wok line; the drumstick is at the top of its flight, above every head, on its way into the flaring wok;
    // #10 is thrown back by his own kick (side-on: thigh, knee, shin and boot read), #4 at the wok and #9 in the middle look up at it.
    S('H6', 1, () => { const P10 = [1.92, -0.32], P9 = [3.5, -2.45], P4 = [3.3, -5.25], C = [2.45, 1.3, 3.3], LK = [2.0, 1.15, -5.5];
      return { set: 'dapur', sun: [-30, 22, 6], sunI: 1.4, sunCol: '#ffe2c0', mb: 0, look: { ...KLOOK_CLEAN, hemi: ['#a9bcd8', '#3e3a3a', 0.45], envI: 0.42, bloom: 0.5 }, vig: 0.5,
        cam: cam(C, LK, 56), dof: { cinf: 5, focus: 3.75, cmax: 5 },
        props: { kacau: {}, rusuh: {}, api: { k: 1.0, t: 0.3 }, terbang: { p: [2.25, 1.02, -4.95], r: [0, 0.3, 0], b: 0 },
          ayamBola: { p: [2.32, 2.62, -1.7], r: [1.1, 0.4, 2.6], s: 2.0 } },
        actors: [
          { id: 'pemainR2', x: P10[0], z: P10[1], scale: SC, face: 70, cheat: 0.6, num: 10, ex: 'shock', eyes: 'wide', brows: { tilt: -0.5, raise: 1 }, mouth: 'O2', lookProp: 'ayamBola', headNod: -12, head: 10,
            feet: { L: [-30, 470, 330, 60], R: [20, 0, -60, -10] }, crouch: 16, torso: -16, hands: { L: [-80, 860, -300], R: [80, 620, 220] }, hand: { L: 'open', R: 'open' }, handDir: { L: -150, R: -20 } },
          { id: 'pemainR3', x: P9[0], z: P9[1], scale: SC, face: -30, cheat: 0.6, num: 9, ex: 'shock', eyes: 'wide', brows: { tilt: -0.4, raise: 1 }, lookProp: 'ayamBola', headNod: -16, leanF: -6,
            hands: { L: [-200, 500, 80], R: [210, 520, 60] }, hand: { L: 'open', R: 'open' } },
          { id: 'pemainR1', x: P4[0], z: P4[1], scale: SC, face: 30, cheat: 0.7, cheatB: 0.6, num: 4, ex: 'scared', eyes: 'wide', brows: { tilt: -1, raise: 1 }, sweat: true, lookProp: 'ayamBola', leanF: -10, torso: -6,
            hands: { L: [-150, 560, 160], R: [180, 620, 160] }, hand: { L: 'open', R: 'grip' }, tool: 'sutil', toolHand: 'R', toolAng: 0.6 } ],
        fx: [{ key: 'smoke1', kind: 'smoke', p: [2.6, 1.9, -5.9], size: 1.2, k: 0.45, depth: true }, { key: 'smoke2', kind: 'smoke', p: [2.3, 2.85, -6.0], size: 1.6, k: 0.7, depth: true }], subY: 1600 }; }),
  ];
}
