// Timeline: shots (camera), stack building plan, readings and VO lines with subtitle chunks.
import { byKey } from './stacks.js';
import { TIMING } from './timing.js';
import { MONAS, BURJ, PERSON } from './landmarks.js';

const [x1, x2, x3, x4, x5, x6, x7, x8] = ['1905', '1928', '1961', '1973', '1984', '1999', '2009', '2017'].map((k) => byKey[k].x);
const L = (a, b, u) => a + (b - a) * u;
const L3 = (a, b, u) => [L(a[0], b[0], u), L(a[1], b[1], u), L(a[2], b[2], u)];
const io = (u) => (u < 0.5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2);
const orb = (cx, cz, r, ang, y) => [cx + Math.sin(ang) * r, y, cz + Math.cos(ang) * r];
const MACRO = { ap: 0.009, max: 0.013 }, MED = { ap: 0.003, max: 0.012 };
const ALL = { '1905': 1, '1928': 11, '1961': 152, '1973': 922, '1984': 5000, '1999': 32000, '2009': 80000, '2017': 200000 };

// cam(u, H): H(key) = y of the stack's top (m). Returns pos, tgt, fov, dof, sh: [centre, radius] for the sun shadow.
export const SHOTS = [
  { id: 'S01', dur: 2.4, over: { '1905': 1 }, cam: (u) => ({ pos: L3([x1 - 0.2, 0.64, 1.52], [x1 - 0.16, 0.58, 1.38], io(u)), tgt: [x1, 0.115, 0], fov: 34, dof: { ap: 0.006, max: 0.011 }, sh: [[x1, 0.1, 0], 1.2] }) },
  { id: 'S01b', dur: 1.6, over: { '1905': 1 }, cam: (u) => ({ pos: L3([x1 + 0.4, 0.205, 0.66], [x1 + 0.34, 0.19, 0.57], u), tgt: [x1, 0.124, 0], fov: 32, dof: { ap: 0.008, max: 0.012 }, sh: [[x1, 0.1, 0], 1.0] }) },
  { id: 'S02', dur: 2.2, over: ALL, cam: (u) => ({ pos: orb(x8, 0, 9, L(2.6, 2.9, u), L(2001.5, 2000.8, u)), tgt: [x8, 1999.2, 0], fov: 50, sh: [[x8, 1995, 0], 20] }) },
  { id: 'S03', show: ['p1905'], dur: 2.3, cam: (u) => ({ pos: L3([x1 - 1.5, 1.05, 4.9], [x1 - 1.2, 1.0, 4.5], io(u)), tgt: [x1 + 0.9, 0.8, 0], fov: 40, dof: { ap: 0.0012, max: 0.005 }, sh: [[x1 + 2, 0.1, 0], 6] }) },
  { id: 'S04', dur: 2.3, cam: (u) => ({ pos: L3([x1 + 0.95, 0.66, 1.5], [x1 + 0.78, 0.58, 1.28], io(u)), tgt: [x1, 0.14, 0], fov: 36, dof: MED, sh: [[x1, 0.1, 0], 1.4] }) },
  { id: 'S05', dur: 1.3, cam: (u) => ({ pos: L3([x1 + 0.09, 0.9, 0.38], [x1 + 0.07, 0.83, 0.33], u), tgt: [x1, 0.129, 0.01], fov: 34, dof: { ap: 0.004, max: 0.008 }, sh: [[x1, 0.1, 0], 1.0] }) },
  { id: 'S06', show: ['old'], dur: 1.4, cam: (u) => ({ pos: L3([x1 - 0.5, 0.215, 0.72], [x1 - 0.43, 0.2, 0.62], u), tgt: [x1, 0.124, 0], fov: 32, dof: { ap: 0.008, max: 0.012 }, sh: [[x1, 0.1, 0], 1.0] }) },
  { id: 'S06b', show: ['fa'], dur: 2.8, cam: (u) => ({ pos: orb(x1, 0, 1.7, L(0.32, 0.62, u), 0.62), tgt: [x1, 0.2, 0], fov: 36, dof: MED, sh: [[x1, 0.1, 0], 1.6] }) },
  { id: 'S07', show: ['fa'], dur: 2.2, cam: (u) => ({ pos: L3([x1 - 0.95, 0.19, 1.05], [x1 - 0.82, 0.18, 0.93], u), tgt: [x1, 0.15, 0], fov: 32, dof: MACRO, sh: [[x1, 0.1, 0], 1.6] }) },
  { id: 'S08', show: ['p1928'], dur: 2.0, cam: (u) => ({ pos: L3([x2 - 2.3, 0.36, 1.7], [x2 - 0.75, 0.3, 1.3], io(u)), tgt: L3([x2 - 0.8, 0.2, 0], [x2, 0.19, 0], io(u)), fov: 36, dof: MED, sh: [[x2 - 0.5, 0.1, 0], 2.4] }) },
  { id: 'S09', show: ['clegg'], dur: 2.4, cam: (u) => ({ pos: L3([x2 + 0.5, 0.2, 0.62], [x2 + 0.46, 0.27, 0.56], io(u)), tgt: L3([x2, 0.16, 0], [x2, 0.19, 0], io(u)), fov: 32, dof: { ap: 0.006, max: 0.01 }, sh: [[x2, 0.15, 0], 1.0] }) },
  { id: 'S10', show: ['p1928', 'clegg'], dur: 2.8, cam: (u) => ({ pos: L3([x2 - 1.7, 0.95, 3.5], [x2 - 1.5, 0.93, 3.2], u), tgt: [x2 + 0.35, 0.72, 0], fov: 40, dof: MED, sh: [[x2, 0.3, 0], 2.5] }) },
  { id: 'S11', show: ['person'], dur: 1.8, cam: (u, H) => ({ pos: [x3 + 1.25, 0.25 + 0.95 * (H('1961') - 0.12), 1.9], tgt: [x3, H('1961'), 0], fov: 38, dof: MED, sh: [[x3, 0.8, 0], 2.5] }) },
  { id: 'S12', show: ['person'], dur: 1.4, cam: (u) => ({ pos: L3([x3 + 0.35, 1.0, 5.9], [x3 + 0.38, 1.02, 5.5], u), tgt: [x3 + 0.38, 1.35, 0], fov: 40, dof: MED, sh: [[x3, 0.8, 0], 2.5] }) },
  { id: 'S13', show: ['p1973'], dur: 1.7, cam: (u) => ({ pos: L3([x4 - 10.5, 0.7, 7.6], [x4 - 7.5, 0.9, 6.4], io(u)), tgt: [x4, 3.6, 0], fov: 44, sh: [[x4 - 4, 2, 0], 10] }) },
  { id: 'S14', show: ['p1973'], dur: 1.5, cam: (u) => { const y = L(2.6, 9.8, io(u)); return { pos: [x4 + 2.6, y, 3.6], tgt: [x4, y - 0.25, 0], fov: 42, sh: [[x4, 5, 0], 7] }; } },
  { id: 'S15', dur: 1.4, cam: (u) => ({ pos: L3([-24, 1.8, 34], [-21, 2.0, 31], u), tgt: [30, 27, -32], fov: 62, sh: [[x5, 20, 0], 60] }) },
  { id: 'S16', dur: 1.2, cam: (u) => ({ pos: L3([x5 + 6.5, 52.5, 13], [x5 + 5.5, 53.2, 11], u), tgt: [x5, 49.5, 0], fov: 44, sh: [[x5, 45, 0], 20] }) },
  { id: 'S17', dur: 3.0, show: ['monas'], cam: (u) => ({ pos: L3([30, 150, 245], [34, 158, 222], io(u)), tgt: [50, 150, -40], fov: 64, sh: [[45, 100, -40], 140] }) },
  { id: 'S18', dur: 3.4, cam: (u) => ({ pos: L3([x6 + 12, 212, 22], [x6 + 10, 198.5, 18], io(u)), tgt: L3([x6, 205, 0], [x6, 195.6, 0], io(u)), fov: 40, sh: [[x6, 200, 0], 20] }) },
  { id: 'S19', dur: 2.4, cam: (u, H) => { const h = H('2009'); return { pos: [x7 - 14, Math.max(8, h + 7), 21], tgt: [x7, Math.max(2, h - 12), 0], fov: 60, sh: [[x7, h - 10, 0], 40] }; } },
  { id: 'S20', dur: 2.2, show: ['burj'], cam: (u) => ({ pos: L3([10, 420, 640], [14, 425, 610], u), tgt: [-22, 415, -75], fov: 64, sh: [[-22, 400, -75], 500] }) },
  { id: 'S21', dur: 0.8, cam: (u) => ({ pos: L3([x7 + 7, 812, 9], [x7 + 6.5, 809, 8.5], u), tgt: [x7 - 6, 0, -40], fov: 62, sh: [[x7, 790, 0], 20] }) },
  { id: 'S22', show: ['p2017'], dur: 1.8, cam: (u) => ({ pos: L3([x8 + 0.9, 0.3, 2.5], [x8 + 0.8, 0.32, 2.3], u), tgt: [x8 - 0.3, 1.7, 0], fov: 62, sh: [[x8, 1, 0], 4] }) },
  { id: 'S23', dur: 3.2, cam: (u, H) => { const h = H('2017'); return { pos: [x8 + 18, Math.max(6, h + 4), 26], tgt: [x8, h + 1, 0], fov: 48, sh: [[x8, h, 0], 40] }; } },
  { id: 'S24', dur: 1.3, cam: (u) => ({ pos: orb(x8, 0, 20, L(2.7, 2.85, u), L(2006, 2004, u)), tgt: [x8, 2001, 0], fov: 54, sh: [[x8, 1995, 0], 25] }) },
  { id: 'S25', dur: 1.6, show: ['monas', 'burj'], cam: (u) => ({ pos: L3([-40, 700, 2250], [-20, 820, 2100], io(u)), tgt: [10, 820, 0], fov: 62, sh: [[0, 400, 0], 1200] }) },
  { id: 'S26', dur: 1.3, cam: (u) => ({ pos: L3([x1 - 2.5, 0.35, 0.5], [x1 - 2.36, 0.345, 0.47], u), tgt: [x1 + 7.45, 1.4, -0.55], fov: 50, dof: { ap: 0.003, max: 0.012, focus: 2.5 }, sh: [[x1, 0.1, 0], 1.6] }) },
  { id: 'S27', dur: 2.2, cam: (u) => ({ pos: orb(x8, 0, 26, L(2.55, 2.95, u), 2002), tgt: [x8, 2002, 0], fov: 54, sh: [[x8, 1995, 0], 30] }) },
  { id: 'S28', dur: 2.6, show: ['ghost'], cam: (u) => ({ pos: L3([130, 820, 1350], [134, 860, 1250], io(u)), tgt: [140, 980, 0], fov: 62, sh: [[130, 500, 0], 800] }) },
  { id: 'S28b', dur: 2.0, show: ['ghost'], cam: (u) => ({ pos: L3([175, 880, 150], [170, 890, 135], u), tgt: [135, 905, 0], fov: 56, sh: [[140, 900, 0], 90] }) },
  { id: 'S29', dur: 2.6, show: ['ghost'], cam: (u) => ({ pos: L3([150, 430, 1250], [146, 450, 1180], u), tgt: [132, 760, 0], fov: 62, sh: [[130, 600, 0], 900] }) },
  { id: 'S30', dur: 5.8, cam: (u) => ({ pos: orb(x8, 0, 34, L(2.75, 2.95, u), L(2010, 2007, u)), tgt: [x8, 2004, 0], fov: 56, sh: [[x8, 1990, 0], 40] }) },
  { id: 'S30b', dur: 3.0, cam: (u) => ({ pos: orb(x8, 0, 60, L(3.1, 3.3, u), L(2000, 2004, u)), tgt: [x8, 2008, 0], fov: 58, sh: [[x8, 1990, 0], 40] }) },
  { id: 'S31', show: ['p1905'], dur: 1.2, cam: (u) => ({ pos: L3([x1 - 2.9, 0.4, 0.6], [x1 - 2.86, 0.4, 0.59], u), tgt: [x1 + 7.2, 1.9, -0.7], fov: 52, dof: { ap: 0.003, max: 0.012, focus: 2.9 }, sh: [[x1, 0.1, 0], 1.6] }) },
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
const R = (k) => byKey[k];
// overlays: [type, fromShot, u0, toShot, u1, params]
export const OVERLAYS = [
  ['mini', 'S01', 0.12, 'S01b', 0.98, { lines: ['1905 · Alf Common', '1 keping = £1.000'], big: '£1.000', x: 120, y: 330 }],
  ['bracket', 'S01b', 0.15, 'S01b', 0.98, { top: [x1 + 0.104, 0.1293, 0.171], bot: [x1 + 0.104, 0.12, 0.171], label: '1 cm' }],
  ['mini', 'S02', 0.12, 'S02', 0.98, { lines: ['2017 · Neymar', '€222 juta'], big: '2 km', x: 120, y: 330, anc: () => [x8, 2000.12, 0] }],
  ['cta', 'S03', 0.04, 'S03', 0.98, {}],
  ['reading', 'S04', 0.34, 'S05', 0.98, { key: '1905', y: 312, x: 420, anc: () => [x1, 0.13, 0.12] }],
  ['quote', 'S06b', 0.06, 'S07', 0.98, { who: 'FA · 1908', text: 'Batas harga transfer: £350.', y: 312 }],
  ['tag', 'S06', 0.1, 'S06', 0.98, { text: 'rekor lama 1904: £520', anc: () => [x1 - 0.12, 0.1252, 0.275] }],
  ['mini', 'S06', 0.2, 'S06', 0.98, { lines: ['6 bulan kemudian'], big: 'HAMPIR 2×', x: 420, y: 330 }],
  ['tag', 'S06b', 0.3, 'S07', 0.98, { text: 'batas FA: £350', anc: () => [x1 + 0.32, 0.1235, 0] }],
  ['stamp', 'S07', 0.22, 'S07', 0.98, { text: 'DIBATALKAN', sub: '3 BULAN KEMUDIAN', y: 760 }],
  ['reading', 'S08', 0.3, 'S09', 0.98, { key: '1928', y: 312, x: 420, count: true, anc: top('1928') }],
  ['tag', 'S09', 0.35, 'S09', 0.98, { text: 'keping ke-10 = penggaris', anc: () => [x2 + 0.134, 0.215, 0.148] }],
  ['tag', 'S10', 0.25, 'S10', 0.98, { text: 'batas: £10.000', anc: () => [x2 + 0.34, 0.22, 0] }],
  ['quote', 'S10', 0.06, 'S10', 0.98, { who: 'Presiden FA · 1928', text: '"Tak ada pemain di dunia yang pantas £10.000."', y: 312, foot: 'Sir Charles Clegg' }],
  ['tag', 'S12', 0.15, 'S12', 0.98, { text: 'Suárez · 1,75 m', anc: () => [PERSON.x, PERSON.h, PERSON.z] }],
  ['reading', 'S11', 0.22, 'S12', 0.98, { key: '1961', y: 312, x: 420, count: true, anc: top('1961') }],
  ['reading', 'S13', 0.18, 'S14', 0.98, { key: '1973', y: 312, x: 60, count: true, anc: top('1973') }],
  ['reading', 'S15', 0.1, 'S16', 0.98, { key: '1984', y: 312, x: 420, count: true, anc: top('1984') }],
  ['tag', 'S15', 0.2, 'S15', 0.98, { text: 'tiang lampu · 40 m', anc: () => [46, 42, -63] }],
  ['tag', 'S17', 0.2, 'S17', 0.98, { text: 'Monas · 132 m', anc: () => [MONAS.x, MONAS.h, MONAS.z] }],
  ['reading', 'S17', 0.06, 'S17', 0.98, { key: '1999', y: 312, x: 60, count: true }],
  ['reading', 'S18', 0.14, 'S18', 0.98, { custom: { year: '1997 · rekor dunia', from: 'barcelona', to: 'inter', name: 'Ronaldo (Brasil)', fee: '£19,5 juta', tag: '195 m' }, y: 312, x: 420, anc: () => [x6 + 0.3, 195.12, 0.25] }],
  ['toplabel', 'S19', 0.08, 'S19', 0.98, { key: '2009' }],
  ['reading', 'S19', 0.06, 'S20', 0.3, { key: '2009', y: 312, x: 60, count: true }],
  ['mini', 'S20', 0.2, 'S20', 0.98, { lines: ['Ronaldo 2009'], big: '800 m', x: 80, y: 330, anc: () => [x7, 800.12, 0] }],
  ['tag', 'S20', 0.3, 'S20', 0.98, { text: 'Burj Khalifa · 828 m', anc: () => [BURJ.x, BURJ.h, BURJ.z] }],
  ['reading', 'S22', 0.12, 'S23', 0.5, { key: '2017', y: 312, x: 420, count: true }],
  ['toplabel', 'S23', 0.3, 'S23', 0.98, { key: '2017' }],
  ['mini', 'S24', 0.08, 'S24', 0.98, { lines: ['2017 · Neymar', '200.000 keping'], big: '2 km', x: 120, y: 330, anc: () => [x8, 2000.12, 0] }],
  ['verdict', 'S25', 0.08, 'S26', 0.98, { big: '200.000×', cap: '£1.000 → £200 juta', y: 312 }],
  ['tag', 'S25', 0.3, 'S26', 0.0, { text: 'Neymar · 2.000 m', anc: () => [x8, 2000, 0] }],
  ['tag', 'S28', 0.25, 'S29', 0.98, { text: '€100 juta = 900 m', anc: () => [186, 900.12, 0] }],
  ['tag', 'S29', 0.15, 'S29', 0.98, { text: 'Neymar: tembus awan', anc: () => [x8, 1010, 0] }],
  ['mini', 'S27', 0.1, 'S27', 0.98, { lines: ['Rekor Neymar sejak 2017'], big: '9 TAHUN', x: 120, y: 330 }],
  ['quote', 'S28', 0.06, 'S29', 0.98, { who: 'Musim panas 2026', text: '6 transfer di atas €100 juta. Semuanya masih di bawah €222 juta.', y: 312, foot: 'Sumber: FootballTransfers (Nov 2026)' }],
  ['poll', 'S30', 0.03, 'S30b', 0.99, { q: 'Siapa pecahkan rekor ini duluan?', opts: [{ k: 'A', t: 'Real Madrid', at: TIMING.poll[0] - 0.15 }, { k: 'B', t: 'Klub Liga Inggris', at: TIMING.poll[1] - 0.15 }, { k: 'C', t: 'Klub Arab Saudi', at: TIMING.poll[2] - 0.15 }] }],
  ['title', 'S31', 0.0, 'S31', 1.0, { l1: 'DARI £1.000 KE', l2: '£200 JUTA', l3: 'Rekor transfer dunia, 1905–2017' }],
  ['source', 'S03', 0.3, 'S30b', 0.99, { text: 'Sumber: Wikipedia · FourFourTwo · Arsenal.com · FootballTransfers' }],
].map(([type, a, ua, b, ub, p]) => ({ type, t0: at(a, ua), t1: at(b, ub), ...p, base: p.key ? R(p.key) : null }));

// VO lines. vo = text for the voice (numbers in words), chunks = [subtitle text (max 3 words), spoken word count]
export const LINES = [
  { from: 'S01', to: 'S01', vo: 'Kalau rekor transfer tahun seribu sembilan ratus lima tingginya satu senti,', chunks: [['Kalau rekor transfer', 3], ['tahun 1905', 5], ['tingginya 1 cm,', 3]] },
  { from: 'S02', to: 'S02', vo: 'rekor Neymar tingginya dua kilometer.', chunks: [['rekor Neymar', 2], ['tingginya', 1], ['2 kilometer.', 2]] },
  { from: 'S03', to: 'S03', vo: 'Follow dulu, kita naik dari bawah.', chunks: [['Follow dulu,', 2], ['kita naik', 2], ['dari bawah.', 2]] },
  { from: 'S04', to: 'S05', vo: 'Middlesbrough beli Alf Common dari Sunderland. Seribu pound.', chunks: [['Middlesbrough beli', 2], ['Alf Common', 2], ['dari Sunderland.', 2], ['£1.000.', 2]] },
  { from: 'S06', to: 'S07', vo: 'Inggris geger. FA bikin batas harga, tiga ratus lima puluh pound. Cuma bertahan tiga bulan.', chunks: [['Inggris geger.', 2], ['FA bikin', 2], ['batas harga', 2], ['£350.', 5], ['Cuma bertahan', 2], ['3 bulan.', 2]] },
  { from: 'S08', to: 'S09', vo: 'Lalu Arsenal tebus David Jack. Sepuluh ribu delapan ratus sembilan puluh pound.', chunks: [['Lalu Arsenal', 2], ['tebus David Jack.', 3], ['£10.890.', 7]] },
  { from: 'S10', to: 'S10', vo: 'Kata presiden FA, nggak ada pemain semahal itu.', chunks: [['Kata presiden FA,', 3], ['nggak ada pemain', 3], ['semahal itu.', 2]] },
  { from: 'S11', to: 'S12', vo: 'Inter beli Luis Suárez. Seratus lima puluh dua ribu.', chunks: [['Inter beli', 2], ['Luis Suárez.', 2], ['£152.000.', 5]] },
  { from: 'S13', to: 'S14', vo: 'Cruyff ke Barcelona. Sembilan ratus dua puluh dua ribu.', chunks: [['Cruyff', 1], ['ke Barcelona.', 2], ['£922.000.', 6]] },
  { from: 'S15', to: 'S16', vo: 'Napoli beli Maradona. Lima juta.', chunks: [['Napoli beli', 2], ['Maradona.', 1], ['£5 juta.', 2]] },
  { from: 'S17', to: 'S17', vo: 'Inter bayar tiga puluh dua juta buat Vieri.', chunks: [['Inter bayar', 2], ['£32 juta', 4], ['buat Vieri.', 2]] },
  { from: 'S18', to: 'S18', vo: 'Dua tahun sebelumnya, Inter juga pecahkan rekor buat Ronaldo Brasil.', chunks: [['Dua tahun sebelumnya,', 3], ['Inter juga', 2], ['pecahkan rekor', 2], ['buat Ronaldo Brasil.', 3]] },
  { from: 'S19', to: 'S20', vo: 'Real Madrid tebus Cristiano Ronaldo. Delapan puluh juta. Hampir setinggi Burj Khalifa.', chunks: [['Real Madrid tebus', 3], ['Cristiano Ronaldo.', 2], ['£80 juta.', 3], ['Hampir setinggi', 2], ['Burj Khalifa.', 2]] },
  { from: 'S22', to: 'S23', vo: 'Lalu dua ribu tujuh belas. PSG bayar dua ratus dua puluh dua juta euro untuk Neymar.', chunks: [['Lalu 2017.', 5], ['PSG bayar', 2], ['€222 juta', 7], ['untuk Neymar.', 2]] },
  { from: 'S24', to: 'S26', vo: 'Dua kilometer. Dua ratus ribu kali lipat dari Alf Common.', chunks: [['2 kilometer.', 2], ['200.000 kali lipat', 5], ['dari Alf Common.', 3]] },
  { from: 'S27', to: 'S29', vo: 'Sembilan tahun lewat. Musim panas dua ribu dua puluh enam, ada enam transfer di atas seratus juta euro. Semuanya masih di bawah Neymar.', chunks: [['9 tahun lewat.', 3], ['Musim panas 2026,', 6], ['ada 6 transfer', 3], ['di atas', 2], ['€100 juta.', 4], ['Semuanya masih', 2], ['di bawah Neymar.', 3]] },
  { from: 'S30', to: 'S30', vo: 'Siapa yang pecahkan duluan? A, Real Madrid. B, klub Inggris. C, klub Arab Saudi. Jawab di komentar.', chunks: [['Siapa yang', 2], ['pecahkan duluan?', 2], ['A: Real Madrid.', 3], ['B: klub Inggris.', 3], ['C: Arab Saudi.', 4], ['Jawab di komentar.', 3]] },
];
// estimated timing (replaced by real word timings once the VO exists): spread chunks over the line by spoken-word count
export function subtitleCues(wordTimes) {
  const cues = [];
  for (const ln of LINES) {
    const a = S[ln.from].t0 + 0.12, b = S[ln.to].t1 - 0.12, total = ln.chunks.reduce((p, c) => p + c[1], 0); let acc2 = 0;
    for (const [txt, n] of ln.chunks) { const c0 = a + (b - a) * (acc2 / total); acc2 += n; const c1 = a + (b - a) * (acc2 / total); cues.push({ t0: c0, t1: c1, text: txt }); }
  }
  if (TIMING && TIMING.cues) return TIMING.cues; if (wordTimes) return wordTimes; return cues;
}
