// Timeline v3: near shots are 3D on a real stadium photograph (HDRI); large-scale shots are 3D in an open field with modelled Monas and Burj Khalifa.
import { byKey } from './stacks.js';
import { TIMING } from './timing.js';
import { MONAS, BURJ } from './landmarks.js';
import { GHOST_X } from './stacks.js';

const [x1, x2, x3, x4, x5, x6, x7, x8] = ['1905', '1928', '1961', '1973', '1984', '1999', '2009', '2017'].map((k) => byKey[k].x);
const L = (a, b, u) => a + (b - a) * u;
const L3 = (a, b, u) => [L(a[0], b[0], u), L(a[1], b[1], u), L(a[2], b[2], u)];
const io = (u) => (u < 0.5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2);
const orb = (cx, cz, r, ang, y) => [cx + Math.sin(ang) * r, y, cz + Math.cos(ang) * r];
const MACRO = { ap: 0.009, max: 0.013 }, MED = { ap: 0.003, max: 0.012 };
const V = (a, b, u) => ({ cx: L(a.cx, b.cx, u), cy: L(a.cy, b.cy, u), h: L(a.h, b.h, u) });
const FULL = Object.fromEntries(Object.values(byKey).map((b) => [b.key, b.n]));
const P = 'plain', MB = ['monas', 'burj'];
const mx = MONAS.x, mz = MONAS.z, bx = BURJ.x, bz = BURJ.z, gx = GHOST_X;
// 3D shots: cam(u, H) -> { pos, tgt, fov, dof, sh }.  Plate shots: plate, view(u), towers(M) with M(key) = metres built so far.
export const SHOTS = [
  { id: 'S01', dur: 2.4, over: { '1905': 1 }, cam: (u) => ({ pos: L3([x1 - 0.2, 0.64, 1.52], [x1 - 0.16, 0.58, 1.38], io(u)), tgt: [x1, 0.115, 0], fov: 34, dof: { ap: 0.006, max: 0.011 }, sh: [[x1, 0.1, 0], 1.2] }) },
  { id: 'S01b', dur: 1.6, over: { '1905': 1 }, cam: (u) => ({ pos: L3([x1 + 0.4, 0.205, 0.66], [x1 + 0.34, 0.19, 0.57], u), tgt: [x1, 0.124, 0], fov: 32, dof: { ap: 0.008, max: 0.012 }, sh: [[x1, 0.1, 0], 1.0] }) },
  { id: 'S02', dur: 2.2, world: P, show: MB, over: FULL, cam: (u) => ({ pos: L3([x8 + 330, 14, 1050], [x8 + 300, 18, 960], io(u)), tgt: [x8 - 60, 980, -20], fov: 54, sh: [[x8 - 60, 300, -30], 260] }) },
  { id: 'S03', dur: 2.3, over: { '1905': 1, '1928': 11, '1961': 152, '1973': 922, '1984': 5000 }, cam: (u) => ({ pos: L3([x1 - 2.2, 0.55, 5.2], [x1 - 1.8, 0.6, 4.6], io(u)), tgt: [x1 + 4.5, 2.6, -0.5], fov: 50, dof: { ap: 0.001, max: 0.004 }, sh: [[x1 + 4, 2, 0], 14] }) },
  { id: 'S04', dur: 2.3, cam: (u) => ({ pos: L3([x1 + 0.95, 0.66, 1.5], [x1 + 0.78, 0.58, 1.28], io(u)), tgt: [x1, 0.14, 0], fov: 36, dof: MED, sh: [[x1, 0.1, 0], 1.4] }) },
  { id: 'S05', dur: 1.3, cam: (u) => ({ pos: L3([x1 + 0.09, 0.9, 0.38], [x1 + 0.07, 0.83, 0.33], u), tgt: [x1, 0.129, 0.01], fov: 34, dof: { ap: 0.004, max: 0.008 }, sh: [[x1, 0.1, 0], 1.0] }) },
  { id: 'S06', show: ['old'], dur: 1.4, cam: (u) => ({ pos: L3([x1 - 0.5, 0.215, 0.72], [x1 - 0.43, 0.2, 0.62], u), tgt: [x1, 0.124, 0], fov: 32, dof: { ap: 0.008, max: 0.012 }, sh: [[x1, 0.1, 0], 1.0] }) },
  { id: 'S06b', show: ['fa'], dur: 2.8, cam: (u) => ({ pos: orb(x1, 0, 1.7, L(0.32, 0.62, u), 0.62), tgt: [x1, 0.2, 0], fov: 36, dof: MED, sh: [[x1, 0.1, 0], 1.6] }) },
  { id: 'S07', show: ['fa'], dur: 2.2, cam: (u) => ({ pos: L3([x1 - 0.95, 0.19, 1.05], [x1 - 0.82, 0.18, 0.93], u), tgt: [x1, 0.15, 0], fov: 32, dof: MACRO, sh: [[x1, 0.1, 0], 1.6] }) },
  { id: 'S08', dur: 2.0, cam: (u) => ({ pos: L3([x2 - 1.2, 0.36, 1.7], [x2 - 0.75, 0.3, 1.3], io(u)), tgt: L3([x2 - 0.4, 0.2, 0], [x2, 0.19, 0], io(u)), fov: 36, dof: MED, sh: [[x2 - 0.5, 0.1, 0], 2.4] }) },
  { id: 'S09', show: ['clegg'], dur: 2.4, cam: (u) => ({ pos: L3([x2 + 0.5, 0.2, 0.62], [x2 + 0.46, 0.27, 0.56], io(u)), tgt: L3([x2, 0.16, 0], [x2, 0.19, 0], io(u)), fov: 32, dof: { ap: 0.006, max: 0.01 }, sh: [[x2, 0.15, 0], 1.0] }) },
  { id: 'S10', show: ['clegg'], dur: 2.8, cam: (u) => ({ pos: L3([x2 - 1.25, 0.42, 1.7], [x2 - 1.1, 0.4, 1.52], u), tgt: [x2, 0.17, 0], fov: 36, dof: MED, sh: [[x2, 0.1, 0], 1.8] }) },
  { id: 'S11', dur: 1.8, cam: (u, H) => ({ pos: [x3 + 1.25, 0.25 + 0.95 * (H('1961') - 0.12), 1.9], tgt: [x3, H('1961'), 0], fov: 38, dof: MED, sh: [[x3, 0.8, 0], 2.5] }) },
  { id: 'S12', show: ['ball'], dur: 1.4, cam: (u) => ({ pos: L3([x3 - 0.5, 1.0, 3.6], [x3 - 0.42, 1.02, 3.3], u), tgt: [x3 + 0.05, 0.86, 0], fov: 40, dof: MED, sh: [[x3, 0.8, 0], 2.5] }) },
  { id: 'S13', dur: 1.7, cam: (u) => ({ pos: L3([x4 - 5.2, 0.7, 7.4], [x4 - 3.8, 0.85, 6.4], io(u)), tgt: [x4, 3.8, 0], fov: 46, sh: [[x4 - 2, 2, 0], 10] }) },
  { id: 'S14', dur: 1.5, cam: (u) => { const y = L(2.6, 9.8, io(u)); return { pos: [x4 + 2.6, y, 3.6], tgt: [x4, y - 0.25, 0], fov: 42, sh: [[x4, 5, 0], 7] }; } },
  { id: 'S15', dur: 1.4, cam: (u) => ({ pos: L3([x5 - 34, 1.7, 52], [x5 - 31, 1.9, 48], u), tgt: [x5, 22, 0], fov: 56, sh: [[x5, 20, 0], 45] }) },
  { id: 'S16', dur: 1.2, cam: (u) => ({ pos: L3([x5 + 30, 1.6, 40], [x5 + 27, 1.8, 36.5], u), tgt: [x5 - 2, 23, 0], fov: 56, sh: [[x5, 20, 0], 45] }) },
  { id: 'S17', dur: 3.0, world: P, show: ['monas'], cam: (u) => ({ pos: L3([34, 34, 560], [32, 46, 500], io(u)), tgt: [36, 150, -10], fov: 42, sh: [[36, 60, -10], 140] }) },
  { id: 'S18', dur: 3.4, world: P, show: ['monas', 'mark'], cam: (u) => ({ pos: L3([x6 + 170, 120, 330], [x6 + 140, 150, 280], io(u)), tgt: L3([x6 + 34, 120, -10], [x6 + 28, 150, -10], io(u)), fov: 40, sh: [[36, 60, -10], 140] }) },
  { id: 'S19', dur: 2.4, world: P, show: MB, cam: (u) => ({ pos: L3([-50, 40, 1480], [-52, 70, 1340], io(u)), tgt: [-56, 410, -30], fov: 42, sh: [[-56, 300, -30], 260] }) },
  { id: 'S20', dur: 2.2, world: P, show: MB, cam: (u) => ({ pos: L3([-238, 772, 400], [-232, 778, 372], u), tgt: [-56, 806, -30], fov: 36, sh: [[-56, 300, -30], 260] }) },
  { id: 'S21', dur: 0.8, world: P, show: MB, cam: (u) => ({ pos: L3([x7 + 40, 830, 70], [x7 + 36, 826, 62], u), tgt: [bx * 0.5, 380, bz * 0.5], fov: 58, sh: [[-56, 300, -30], 260] }) },
  { id: 'S22', dur: 1.8, cam: (u) => ({ pos: L3([x8 + 0.9, 0.3, 2.5], [x8 + 0.8, 0.32, 2.3], u), tgt: [x8 - 0.3, 1.7, 0], fov: 62, sh: [[x8, 1, 0], 4] }) },
  { id: 'S23', dur: 3.2, world: P, show: MB, cam: (u, H) => { const h = H('2017'), d = 380 + h * 1.12; return { pos: [x8 + 0.16 * d, 20 + h * 0.42, d], tgt: [x8 - 40, 60 + h * 0.5, -20], fov: 44, sh: [[-56, 300, -30], 260] }; } },
  { id: 'S24', dur: 1.3, world: P, show: MB, cam: (u) => ({ pos: L3([x8 + 420, 1420, 860], [x8 + 400, 1440, 800], u), tgt: [x8, 1720, 0], fov: 44, sh: [[x8, 300, 0], 260] }) },
  { id: 'S25', dur: 1.6, world: P, show: MB, cam: (u) => ({ pos: orb(x8, 0, L(520, 900, io(u)), L(0.55, 0.85, u), L(1700, 1560, io(u))), tgt: [x8, 1640, 0], fov: 44, sh: [[x8, 300, 0], 260] }) },
  { id: 'S26', dur: 1.3, cam: (u) => ({ pos: L3([x1 - 1.5, 0.33, 0.78], [x1 - 1.4, 0.325, 0.72], u), tgt: [x1 + 6, 1.9, -0.3], fov: 50, dof: { ap: 0.003, max: 0.012, focus: 1.7 }, sh: [[x1, 0.1, 0], 1.6] }) },
  { id: 'S27', dur: 2.2, world: P, show: MB, cam: (u) => ({ pos: L3([x8 + 720, 1330, 940], [x8 + 690, 1340, 900], u), tgt: [x8, 1600, 0], fov: 42, sh: [[x8, 300, 0], 260] }) },
  { id: 'S28', dur: 2.6, world: P, show: ['burj', 'ghosts'], cam: (u) => ({ pos: L3([96, 120, 2700], [94, 150, 2480], io(u)), tgt: [86, 980, 0], fov: 46, sh: [[86, 300, 0], 300] }) },
  { id: 'S28b', dur: 2.0, world: P, show: ['burj', 'ghosts'], cam: (u) => ({ pos: L3([120, 860, 640], [116, 870, 600], u), tgt: [80, 915, 0], fov: 40, sh: [[86, 300, 0], 300] }) },
  { id: 'S29', dur: 2.6, world: P, show: ['burj', 'ghosts'], cam: (u) => ({ pos: L3([260, 1460, 1300], [240, 1500, 1180], io(u)), tgt: [x8 + 20, 1620, 0], fov: 46, sh: [[86, 300, 0], 300] }) },
  { id: 'S30', dur: 5.8, world: P, show: MB, cam: (u) => ({ pos: orb(x8, 0, 820, L(1.05, 1.3, u), 1520), tgt: [x8, 1700, 0], fov: 44, sh: [[x8, 300, 0], 260] }) },
  { id: 'S30b', dur: 3.0, world: P, show: MB, cam: (u) => ({ pos: orb(x8, 0, 820, L(1.3, 1.45, u), L(1520, 1480, u)), tgt: [x8, 1700, 0], fov: 44, sh: [[x8, 300, 0], 260] }) },
  { id: 'S31', dur: 1.2, cam: (u) => ({ pos: L3([x1 - 1.7, 0.36, 0.82], [x1 - 1.66, 0.36, 0.8], u), tgt: [x1 + 6, 2.3, -0.4], fov: 52, dof: { ap: 0.003, max: 0.012, focus: 1.9 }, sh: [[x1, 0.1, 0], 1.6] }) },
];
for (const s of SHOTS) if (TIMING && TIMING.durs[s.id]) s.dur = TIMING.durs[s.id];
let acc = 0; for (const s of SHOTS) { s.t0 = acc; acc += s.dur; s.t1 = acc; }
export const TOTAL_SEC = acc;
const S = Object.fromEntries(SHOTS.map((s) => [s.id, s]));
export const at = (id, u) => S[id].t0 + u * S[id].dur;

export const PLAN = {
  '1905': { t0: at('S04', 0.3) - 0.5, t1: at('S04', 0.3), mode: 'drop' },
  '1928': { t0: at('S08', 0.15), t1: at('S08', 0.85), mode: 'feed' },
  '1961': { t0: at('S11', 0.05), t1: at('S11', 0.8), mode: 'feed' },
  '1973': { t0: at('S13', 0.05), t1: at('S13', 0.92), mode: 'feed' },
  '1984': { t0: at('S15', 0.0), t1: at('S15', 0.95), mode: 'feed' },
  '1999': { t0: at('S17', 0.04), t1: at('S17', 0.9), mode: 'feed' },
  '2009': { t0: at('S19', 0.04), t1: at('S19', 0.92), mode: 'feed' },
  '2017': { t0: at('S22', 0.35), t1: at('S23', 0.95), mode: 'rocket' },
};

const top = (k) => (H) => [byKey[k].x, H(k), 0];
// overlays: [type, fromShot, u0, toShot, u1, params]; anc = 3D anchor, pp = anchor in plate pixels
export const OVERLAYS = [
  ['mini', 'S01', 0.0, 'S01b', 0.98, { lines: ['Rekor transfer 1905', 'Alf Common · £1.000'], big: '1 CM', x: 120, y: 330, instant: true }],
  ['bracket', 'S01b', 0.15, 'S01b', 0.98, { top: [x1 + 0.104, 0.1293, 0.171], bot: [x1 + 0.104, 0.12, 0.171], label: '1 cm' }],
  ['mini', 'S02', 0.0, 'S02', 0.98, { lines: ['Rekor transfer 2017', 'Neymar · €222 juta'], big: '2 KM', x: 120, y: 330, instant: true, anc: () => [x8, 2000, 0] }],
  ['cta', 'S03', 0.04, 'S03', 0.98, {}],
  ['reading', 'S04', 0.34, 'S05', 0.98, { key: '1905', y: 312, x: 420, anc: () => [x1, 0.13, 0.12] }],
  ['tag', 'S06', 0.1, 'S06', 0.98, { text: 'rekor lama 1904: £520', anc: () => [x1 - 0.12, 0.1252, 0.275] }],
  ['mini', 'S06', 0.2, 'S06', 0.98, { lines: ['6 bulan kemudian'], big: 'HAMPIR 2×', x: 420, y: 330 }],
  ['tag', 'S06b', 0.3, 'S07', 0.98, { text: 'batas FA: £350', anc: () => [x1 + 0.32, 0.1235, 0] }],
  ['quote', 'S06b', 0.06, 'S07', 0.98, { who: 'FA · 1908', text: 'Batas harga transfer: £350.', y: 312 }],
  ['stamp', 'S07', 0.22, 'S07', 0.98, { text: 'DIBATALKAN', sub: '3 BULAN KEMUDIAN', y: 760 }],
  ['reading', 'S08', 0.3, 'S09', 0.98, { key: '1928', y: 312, x: 420, count: true, anc: top('1928') }],
  ['tag', 'S09', 0.35, 'S09', 0.98, { text: 'keping ke-10 = penggaris', anc: () => [x2 + 0.134, 0.215, 0.148] }],
  ['tag', 'S10', 0.25, 'S10', 0.98, { text: 'batas: £10.000', anc: () => [x2 + 0.34, 0.22, 0] }],
  ['quote', 'S10', 0.06, 'S10', 0.98, { who: 'Presiden FA · 1928', text: '"Tak ada pemain di dunia yang pantas £10.000."', y: 312, foot: 'Sir Charles Clegg' }],
  ['tag', 'S12', 0.15, 'S12', 0.98, { text: 'bola · 22 cm', anc: () => [x3 + 0.55, 0.22, 0.3] }],
  ['reading', 'S11', 0.22, 'S12', 0.98, { key: '1961', y: 312, x: 420, count: true, anc: top('1961') }],
  ['reading', 'S13', 0.18, 'S14', 0.98, { key: '1973', y: 312, x: 60, count: true, anc: top('1973') }],
  ['reading', 'S15', 0.1, 'S16', 0.98, { key: '1984', y: 312, x: 420, count: true, anc: top('1984') }],
  ['strip', 'S17', 0.06, 'S17', 0.98, { key: '1999', count: true }],
  ['top3', 'S17', 0.1, 'S17', 0.98, { key: '1999' }],
  ['tag', 'S17', 0.15, 'S18', 0.98, { text: 'Monas · 132 m', anc: () => [mx, 132, mz] }],
  ['strip', 'S18', 0.1, 'S18', 0.98, { custom: { year: '1997', from: 'barcelona', to: 'inter', name: 'Ronaldo (Brasil)', fee: '£19,5 juta', tag: '195 m' } }],
  ['tag', 'S18', 0.2, 'S18', 0.98, { text: '1997 · £19,5 juta · 195 m', anc: () => [x6, 195, 0], side: 'left' }],
  ['strip', 'S19', 0.06, 'S20', 0.98, { key: '2009', count: true }],
  ['top3', 'S19', 0.1, 'S19', 0.98, { key: '2009' }],
  ['tag', 'S19', 0.3, 'S21', 0.98, { text: 'Burj Khalifa · 828 m', anc: () => [bx, 828, bz], side: 'left' }],
  ['tag', 'S20', 0.1, 'S21', 0.98, { text: 'Ronaldo · 800 m', anc: () => [x7, 800, 0] }],
  ['level3', 'S20', 0.15, 'S20', 0.98, { a: [bx, 800, bz], b: [x7, 800, 0] }],
  ['reading', 'S22', 0.12, 'S22', 0.98, { key: '2017', y: 312, x: 420, count: true }],
  ['strip', 'S23', 0.02, 'S23', 0.98, { key: '2017', count: true }],
  ['top3', 'S23', 0.05, 'S23', 0.98, { key: '2017' }],
  ['tag', 'S23', 0.1, 'S23', 0.98, { text: 'Burj Khalifa · 828 m', anc: () => [bx, 828, bz], side: 'left' }],
  ['mini', 'S24', 0.08, 'S24', 0.98, { lines: ['2017 · Neymar', '200.000 keping'], big: '2 KM', x: 120, y: 330, anc: () => [x8, 2000, 0] }],
  ['verdict', 'S25', 0.08, 'S26', 0.98, { big: '200.000×', cap: '£1.000 → £200 juta', y: 312 }],
  ['mini', 'S27', 0.1, 'S27', 0.98, { lines: ['Rekor Neymar sejak 2017'], big: '9 TAHUN', x: 120, y: 330 }],
  ['quote', 'S28', 0.06, 'S28', 0.98, { who: 'Musim panas 2026', text: '6 transfer di atas €100 juta. Semuanya masih di bawah €222 juta.', y: 312, foot: 'Sumber: FootballTransfers (Nov 2026)' }],
  ['tag', 'S28', 0.25, 'S28', 0.98, { text: '6 transfer 2026 · ≥ €100 juta', anc: () => [gx(5), 600, 0] }],
  ['tag', 'S28b', 0.1, 'S28b', 0.98, { text: '€100 juta = 900 m', anc: () => [gx(4), 900, 0] }],
  ['tag', 'S29', 0.1, 'S29', 0.98, { text: 'Neymar · 2.000 m', anc: () => [x8, 2000, 0], side: 'left' }],
  ['poll', 'S30', 0.03, 'S30b', 0.99, { q: 'Siapa pecahkan rekor ini duluan?', opts: [{ k: 'A', t: 'Real Madrid', at: TIMING.poll[0] - 0.15 }, { k: 'B', t: 'Klub Liga Inggris', at: TIMING.poll[1] - 0.15 }, { k: 'C', t: 'Klub Arab Saudi', at: TIMING.poll[2] - 0.15 }] }],
  ['title', 'S31', 0.0, 'S31', 1.0, { l1: 'DARI £1.000 KE', l2: '£200 JUTA', l3: 'Rekor transfer dunia, 1905–2017' }],
  ['source', 'S03', 0.3, 'S30b', 0.99, { text: 'Sumber: Wikipedia · FourFourTwo · Arsenal.com · FootballTransfers' }],
].map(([type, a, ua, b, ub, p]) => ({ type, t0: at(a, ua), t1: at(b, ub), ...p, base: p.key ? byKey[p.key] : null }));

export function subtitleCues() { return TIMING.cues; }
