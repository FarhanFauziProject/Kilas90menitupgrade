// "Klub MU = Berapa Dapur MBG?" (Kilas90Menit, gaya terkunci; the world pushed toward realism): Ujang works in an MBG kitchen in Bandung,
// the boss runs it. Forbes' value of Manchester United (US$7,2 miliar ≈ Rp132,6 T) becomes 29.467 kitchens (a field of them from the air),
// then 13,26 miliar ompreng that fill a red stadium's pitch (70 juta anak, 189 hari); the twist: MBG 2027 (Rp240 T) is 1,8 MU, a second
// stadium rises beside the first. Numbers live on things: the whiteboard, the desk calculator, the billboard, the stadium screen.
// Facts: ../FACTS.md. Characters: the sz-tes rig (Ujang, Bos), placed by a world heading (face); cheat / cheatB turn a face to the camera.
import { E, clamp, lerp, idle, blinkAt, hop } from './sz/act.js';
import { lipsync } from './sz/rig2.js';
import { VO } from './vo.js';

const cam = (pos, look, fov = 40, o = {}) => ({ pos, look, fov, ...o });
export const SUBS = [];
export const END = { top: 'KOMEN A / B / C', big: '', sub: ['FOLLOW KILAS90MENIT'] };
const SC = 1.22, MH = (y) => y / 1000 * 1.72 * SC;

// ---------- timeline ----------
export const T = { l01: 0.06, l02: 4.86, l03: 9.6, l04: 13.66, l05: 19.64, l06: 21.79, l07: 27.65, l08: 30.99, l09: 38.45, l10: 41.9, l11: 49.47, l12: 58.0, end: 59.25 };
const wt = (k, i, e = 0) => T[k] + VO[k].words[i][e ? 'e' : 's'];
const SH = { S01: 0, S02: 2.1, S03: 3.5, S04: 4.86, S05: 6.45, S06: 8.55, S07: 9.6, S08: 11.95, S09: 13.66, S10: 15.7, S11: 17.15, S12: 19.64, S13: 21.79, S14: 23.3, S15: 24.55, S16: 26.4,
  S17: 27.65, S18: 29.35, S19: 30.99, S20: 32.55, S21: 34.45, S22: 36.6, S23: 38.45, S24: 41.9, S25: 43.3, S26: 46.5, S27: 49.47, S28: 52.4, S29: 55.2, S30: 57.85 };

// ---------- places (dapur set, metres) ----------
const hd = (a, b) => Math.atan2(b.x - a.x, b.z - a.z) * 180 / Math.PI;
const U0 = { x: -2.35, z: -0.75 };        // Ujang at the front corner of the prep table
const B1 = { x: 0.95, z: -2.35 };         // the boss between the two prep tables, facing the front
const BB = { x: -0.15, z: -5.3 };         // the boss beside the whiteboard for the poll
const UQ = { x: -1.6, z: -3.9 };          // Ujang storming in at the end ("BOS!")
const U_B = hd(U0, B1), B_U = hd(B1, U0);
const BOARD = [-1.6, 1.75, -6.37], CALC = [0.85, 0.95, -1.05];

// ---------- speech ----------
const SP = {}; for (const k in VO) { const w = VO[k].words; SP[k] = { ...VO[k], lip: lipsync(w), span: [w[0].s - 0.06, w[w.length - 1].e + 0.1] }; }
function speech(keys, t) {
  for (const k of keys) { const S = SP[k], r = t - T[k] + 0.035; if (r < S.span[0] || r > S.span[1]) continue;
    const i = Math.round(r * 100), e = i >= 0 && i < S.env.length ? S.env.charCodeAt(i) - 48 : 0, v = S.lip(r);
    return { talk: 'AEIOUKL'.includes(v) && e < 9 ? 'X' : v, mouthOpen: 0.5 + 0.8 * clamp((e - 12) / 24) }; }
  return {};
}
const talking = (k, t) => { const S = SP[k], r = t - T[k]; return r > S.span[0] && r < S.span[1]; };
const pulse = (t, t0, w = 0.06) => Math.exp(-Math.pow((t - t0) / w, 2));
const ramp = (t, a, b, f = E.io) => f(clamp((t - a) / (b - a)));

// ---------- subtitles ----------
const C = (k, txt, i0, i1 = i0) => [txt, wt(k, i0), wt(k, i1, 1)];
export const SUBC = [
  [C('l01', 'KALAU', 0)], [C('l01', 'MANCHESTER', 1)], [C('l01', 'UNITED', 2)], [C('l01', 'DIJUAL...', 3)], [C('l01', 'DUITNYA', 4), C('l01', 'BISA', 5)], [C('l01', 'BANGUN', 6), C('l01', 'BERAPA', 7)], [C('l01', 'DAPUR', 8), C('l01', 'MBG', 9)], [C('l01', 'KAYAK', 10), C('l01', 'GINI?', 11)],
  [C('l02', 'TEBAK', 0), C('l02', 'DULU:', 1)], [C('l02', '300,', 2, 3)], [C('l02', '3.000,', 4, 5)], [C('l02', 'ATAU', 6)], [C('l02', '30.000?', 7, 9)], [C('l02', 'TULIS', 10), C('l02', 'DI', 11)], [C('l02', 'KOMENTAR!', 12)],
  [C('l03', 'HALAH,', 0)], [C('l03', 'MU', 1), C('l03', 'MAH', 2)], [C('l03', 'KLUB', 3), C('l03', 'BOLA,', 4)], [C('l03', 'JANG.', 5)], [C('l03', 'PALING', 6)], [C('l03', '100', 7), C('l03', 'DAPUR.', 8)],
  [C('l04', 'FORBES', 0), C('l04', 'TAKSIR', 1)], [C('l04', 'MU', 2)], [C('l04', 'US$7,2', 3, 5)], [C('l04', 'MILIAR,', 6, 7)], [C('l04', 'BOS.', 8)], [C('l04', 'Rp132', 9, 12)], [C('l04', 'TRILIUN', 13)], [C('l04', 'RUPIAH.', 14)],
  [C('l05', 'Rp132', 0, 3)], [C('l05', 'TRILIUN?!', 4)],
  [C('l06', 'SATU', 0), C('l06', 'DAPUR', 1)], [C('l06', 'KAYAK', 2), C('l06', 'GINI', 3)], [C('l06', 'Rp4,5', 4, 5)], [C('l06', 'MILIAR.', 6)], [C('l06', 'JADI...', 7)], [C('l06', '29.000', 8, 11)], [C('l06', 'DAPUR!', 12)],
  [C('l07', 'WIH...', 0)], [C('l07', 'SATU', 1), C('l07', 'INDONESIA', 2)], [C('l07', 'KEBAGIAN', 3)], [C('l07', 'DAPUR', 4), C('l07', 'ATUH.', 5)],
  [C('l08', 'ATAU', 0), C('l08', 'LANGSUNG', 1)], [C('l08', 'JADI', 2), C('l08', 'MAKANAN:', 3)], [C('l08', '13', 4, 5), C('l08', 'MILIAR', 6)], [C('l08', 'OMPRENG.', 7)], [C('l08', '70', 8, 9), C('l08', 'JUTA', 10)], [C('l08', 'ANAK', 11)], [C('l08', 'MAKAN', 12), C('l08', 'GRATIS...', 13)], [C('l08', '189', 14, 17), C('l08', 'HARI!', 18)],
  [C('l09', 'BERARTI', 0)], [C('l09', 'MU', 1), C('l09', 'LEBIH', 2)], [C('l09', 'KAYA', 3), C('l09', 'DARI', 4)], [C('l09', 'MBG', 5), C('l09', 'DONG?', 6)],
  [C('l10', 'BELUM,', 0), C('l10', 'BOS.', 1)], [C('l10', 'ANGGARAN', 2), C('l10', 'MBG', 3)], [C('l10', 'TAHUN', 4), C('l10', 'DEPAN', 5)], [C('l10', 'Rp240', 6, 9)], [C('l10', 'TRILIUN.', 10)], [C('l10', 'ITU', 11), C('l10', 'HAMPIR', 12)], [C('l10', '2', 13), C('l10', 'MU...', 14)], [C('l10', 'HABIS', 15), C('l10', 'SETAHUN.', 16)],
  [C('l11', 'MENURUT', 0), C('l11', 'KALIAN:', 1)], [C('l11', 'A,', 2)], [C('l11', 'BELI', 3), C('l11', 'MU.', 4)], [C('l11', 'B,', 5)], [C('l11', 'BANGUN', 6)], [C('l11', '29.000', 7, 10), C('l11', 'DAPUR.', 11)],
  [C('l11', 'C...', 12)], [C('l11', 'MU-NYA', 13), C('l11', 'DISURUH', 14)], [C('l11', 'MASAK', 15), C('l11', 'DI', 16)], [C('l11', 'DAPUR', 17), C('l11', 'UJANG?', 18)],
  [C('l12', 'BOS!', 0)],
];

// ---------- the world's numbers ----------
const POLL = { A: wt('l11', 2), B: wt('l11', 5), C: wt('l11', 12) };
const GROW = { a: wt('l06', 8) - 0.6, b: wt('l06', 12, 1) + 0.4 };                // the field of kitchens grows 1 -> 29.467
const FILL = { a: wt('l08', 4) - 0.2, b: wt('l08', 7, 1) + 0.6 };                // the pitch fills with ompreng
const DAYS = { a: wt('l08', 14) - 0.1, b: wt('l08', 18, 1) };                      // the screen's days 0 -> 189
const CASH = { a: wt('l04', 9) - 0.1, b: wt('l04', 13, 1) + 0.2 }, KIDS = wt('l08', 8) - 0.3;          // the money cube rises; the kids fill the stands
const TWIN = { a: wt('l10', 6) - 0.2, b: wt('l10', 14, 1) };                       // the second stadium rises (0 -> 0.8)
function props(t) {
  const board = t < T.l02 ? { mode: 'hook' } : t < SH.S13 ? { mode: 'cta', k: +ramp(t, wt('l02', 10) - 0.1, wt('l02', 12, 1)).toFixed(2) }
    : t < T.l11 ? { mode: 'sum', k: +clamp((t - SH.S14 + 0.1) / 1.0).toFixed(2) }
    : { mode: 'poll', n: t < POLL.A ? 0 : t < POLL.B ? 1 : t < POLL.C ? 2 : 3, pick: t < POLL.A ? -1 : t < POLL.B ? 0 : t < POLL.C ? 1 : 2 };
  // the calculator: 7.200.000.000 typed while "tujuh koma dua miliar dolar", then the result in rupiah from "Seratus"
  const typ = clamp((t - wt('l04', 3)) / 1.3), usd = '7.200.000.000'.slice(0, Math.max(1, Math.round(typ * 13)));
  const calc = t < wt('l04', 9) - 0.1 ? { v: t < wt('l04', 3) ? '0' : usd, unit: 'US$' } : { v: '132.602.400.000.000', unit: 'Rp  (x 18.417)' };
  const field = { n: Math.round(1 + (29466) * Math.pow(ramp(t, GROW.a, GROW.b, (x) => x), 2.2)) };
  const heapL = 3.2 * ramp(t, FILL.a, FILL.b);
  const screen = t >= TWIN.a - 1.0 ? { mode: 'mbg' } : { n: Math.round(13260240000 * ramp(t, FILL.a, FILL.b, (x) => x)), days: Math.round(189 * ramp(t, DAYS.a, DAYS.b, (x) => x)) };
  const P = { board, calc, field, count: { n: field.n }, heap: { level: +heapL.toFixed(3) }, screen, twin: { k: +(0.8 * ramp(t, TWIN.a, TWIN.b)).toFixed(3) } };
  if (t < SH.S12) { P.players = {}; P.cash = { k: +ramp(t, CASH.a, CASH.b).toFixed(3), face: 0.6 }; }
  if (t >= KIDS) P.kids = { on: 1 };
  if (t >= SH.S02 && t < SH.S03) P.vs = {};
  return P;
}

// ---------- Ujang ----------
const REST = { L: [-114, 382, 10], R: [114, 382, 10] }, HIP = { L: [-128, 445, 6], R: [128, 445, 6] }, CROSS = { L: [70, 522, 64], R: [-70, 538, 70] };
const TRAY = (up = 1) => ({ tool: 'ompreng', toolHand: 'R', toolAng: 0, toolScale: 0.9 + 0.1 * up, hand: { R: 'open' }, handDir: { R: -90 } });
function ujang(t) {
  const id = idle(t, 1.3, 1), sp = speech(['l01', 'l02', 'l04', 'l06', 'l08', 'l10', 'l12'], t);
  const base = { id: 'ujangR', x: U0.x, z: U0.z, face: 40, ex: 'happy', sq: id.sq, capLag: id.capLag, head: id.head * 0.4, scale: SC, blink: blinkAt(t, [1.9, 6.1, 11.3, 15.2, 22.9, 28.1, 33.0, 40.0, 45.5, 51.1]), ...sp };
  // 1. the hook: an ompreng held up beside his face, to us
  if (t < T.l02) { const up = ramp(t, 0.0, 0.35, E.out);
    return { ...base, face: 10, cheatB: 0.3, ex: 'talk', eyes: 'dot', brows: { tilt: -0.2, raise: 0.6 + 0.3 * pulse(t, wt('l01', 3), 0.25) }, hands: { L: HIP.L, R: lerp(REST.R, [220, 520, 130], up) }, ...TRAY(up), hand: { L: 'fist', R: 'open' }, headNod: -5 * pulse(t, wt('l01', 11), 0.15), leanF: 3 }; }
  // 2. "Tebak dulu": jabs per option, then points down at the comments
  if (t < T.l03) { const jab = pulse(t, wt('l02', 2), 0.08) + pulse(t, wt('l02', 4), 0.08) + pulse(t, wt('l02', 7), 0.08), down = ramp(t, wt('l02', 10) - 0.1, wt('l02', 10) + 0.15);
    return { ...base, face: 10, cheatB: 0.3, ex: 'happy', eyes: down > 0.5 ? undefined : 'dot', brows: { tilt: -0.2, raise: 0.6 }, hands: { L: HIP.L, R: lerp([70, 600, 240 + 60 * jab], [60, 420, 230], down) }, hand: { L: 'fist', R: 'point' },
      handDir: down > 0.5 ? { R: 80 } : undefined, look: [0, 0.4 * down], headNod: 6 * down - 3 * jab, leanF: 6 * jab }; }
  // 3. the boss scoffs: Ujang turns to him, smug
  if (t < T.l04) return { ...base, face: lerp(20, U_B, ramp(t, T.l03 + 0.1, T.l03 + 0.5)), cheat: 0.5, cheatB: 0.3, ex: 'smug', hands: CROSS, hand: { L: 'fist', R: 'fist' } };
  // 4. explains Forbes (hands talk), points at the calculator on "Seratus"
  if (t < T.l05) { const ex = talking('l04', t), beat = Math.sin(2 * Math.PI * 2.2 * (t - 13)) * (ex ? 1 : 0), pt = ramp(t, wt('l04', 9) - 0.2, wt('l04', 9) + 0.1);
    return { ...base, face: U_B, cheat: 0.5, cheatB: 0.3, ex: ex ? 'talk' : 'neutral', eyes: 'dot', brows: { tilt: 0, raise: 0.35 },
      hands: { L: [-150, 520, 160 + 20 * beat], R: lerp([150, 520, 160 - 20 * beat], [230, 460, 220], pt) }, hand: { L: 'open', R: pt > 0.5 ? 'point' : 'open' }, handDir: { L: -110, R: pt > 0.5 ? -40 : -70 } }; }
  // 5. the boss chokes: arms crossed, a smug nod
  if (t < T.l06) return { ...base, face: U_B, cheat: 0.55, cheatB: 0.35, ex: 'smug', hands: CROSS, hand: { L: 'fist', R: 'fist' }, headNod: 6 * pulse(t, wt('l05', 4) + 0.3, 0.15), mouth: 'smirk' };
  // 6. "Satu dapur kayak gini": arms wide (this whole kitchen), then counts on "dua puluh sembilan ribu"
  if (t < T.l07) { const wide = ramp(t, wt('l06', 1) - 0.15, wt('l06', 1) + 0.25), big = ramp(t, wt('l06', 8) - 0.1, wt('l06', 8) + 0.2);
    return { ...base, face: lerp(U_B, 15, wide), cheat: 0.6, cheatB: 0.4, ex: big > 0.5 ? 'laugh' : 'talk', eyes: big > 0.5 ? 'happy' : 'dot',
      hands: { L: lerp([-150, 520, 160], [-330, 600, 40], wide), R: lerp([150, 520, 160], [330, 600, 40], wide) }, hand: { L: 'open', R: 'open' }, handDir: { L: -150, R: -30 } }; }
  // 7. "Wih": a proud thumbs-up, nodding
  if (t < T.l08) return { ...base, face: U_B, cheat: 0.5, cheatB: 0.3, ex: 'happy', eyes: 'happy', hands: { L: REST.L, R: [140, 620, 160] }, hand: { L: 'mitten', R: 'fist' }, headNod: 4 * Math.sin(2 * Math.PI * 1.5 * t) };
  // 8. "Atau langsung jadi makanan": the ompreng held up again, then both arms up on "189 hari"
  if (t < T.l09) { const up = ramp(t, wt('l08', 14) - 0.2, wt('l08', 14) + 0.2);
    return { ...base, face: lerp(U_B, 15, 0.5), cheat: 0.55, cheatB: 0.4, ex: up > 0.5 ? 'laugh' : 'talk', eyes: up > 0.5 ? 'happy' : 'wide', hands: { L: lerp(HIP.L, [-220, 880, 40], up), R: lerp([220, 520, 130], [220, 880, 40], up) },
      ...(up < 0.5 ? TRAY(1) : {}), hand: { L: up > 0.5 ? 'open' : 'fist', R: 'open' }, handDir: up > 0.5 ? { L: -120, R: -60 } : { R: -90 } }; }
  // 9. the boss gloats: Ujang shakes his head, a finger raised
  if (t < T.l10) return { ...base, face: U_B, cheat: 0.5, cheatB: 0.3, ex: 'smug', hands: { L: REST.L, R: [120, 760, 120] }, hand: { L: 'mitten', R: 'point' }, handDir: { R: -90 }, brows: { tilt: 0.2, raise: 0.4, one: 0.8 }, headAdd: 10 * Math.sin(2 * Math.PI * 1.8 * t) * (t > T.l09 + 2.0 ? 1 : 0) };
  // 10. "Belum, Bos": teasing, counting two fingers on "dua MU"
  if (t < T.l11) { const two = ramp(t, wt('l10', 13) - 0.2, wt('l10', 13) + 0.1);
    return { ...base, face: lerp(U_B, 20, 0.4), cheat: 0.6, cheatB: 0.4, ex: 'happy', eyes: talking('l10', t) ? 'dot' : 'happy', brows: { tilt: -0.5, raise: 0.8 },
      hands: { L: REST.L, R: lerp([150, 560, 150], [170, 760, 150], two) }, hand: { L: 'mitten', R: two > 0.5 ? 'point' : 'open' }, handDir: { R: two > 0.5 ? -95 : -70 } }; }
  // 11. the poll: wiping the table (mostly out of frame); "BOS!": storms in, pointing
  if (t < SH.S30) return { ...base, face: U_B, cheat: 0.4, ex: 'confused', hands: { L: REST.L, R: [150, 470, 200 + 30 * Math.sin(2 * Math.PI * 2 * t)] }, hand: { L: 'mitten', R: 'open' } };
  const H = hop(t, wt('l12', 0) - 0.08, { h: 0.1, dur: 0.3, pre: 0.06 });
  return { ...base, x: UQ.x, z: UQ.z, y: H.y, face: hd(UQ, BB), cheat: 0.7, cheatB: 0.5, ex: 'angry', sq: H.sq, crouch: H.crouch * 0.4, hands: { L: HIP.L, R: [220, 640, 140] }, hand: { L: 'fist', R: 'point' }, handDir: { R: 170 }, leanF: 8 };
}

// ---------- the boss ----------
const REST_B = { L: [-104, 365, 10], R: [104, 365, 10] }, HIPB = { L: [-124, 440, 6], R: [124, 440, 6] }, BCROSS = { L: [70, 522, 64], R: [-70, 538, 70] };
function bos(t) {
  const id = idle(t, 0.4, 1), sp = speech(['l03', 'l05', 'l07', 'l09', 'l11'], t);
  const base = { id: 'bosR', x: B1.x, z: B1.z, face: B_U, ex: 'smug', sq: id.sq, head: id.head * 0.4, scale: SC, blink: blinkAt(t, [3.0, 7.7, 14.6, 23.0, 33.2, 44.9, 51.0]), cheatB: 0.35, ...sp };
  // 1. checking the trays, head down; looks up at "Tebak dulu"
  if (t < T.l03) { const up = ramp(t, 5.2, 5.6);
    return { ...base, face: lerp(0, B_U, up), cheat: 0.3, headNod: lerp(18, 0, up), ex: up > 0.5 ? 'smug' : 'neutral', eyes: up > 0.5 ? 'half' : undefined, hands: { L: [-80, 470, 170], R: [80, 470, 170] }, hand: { L: 'mitten', R: 'mitten' }, look: [0, lerp(0.6, 0, up)] }; }
  // 2. "Halah": a dismissive wave
  if (t < T.l04) { const wave = Math.sin(2 * Math.PI * 3 * (t - T.l03)) * (t < T.l03 + 1.0 ? 1 : 0);
    return { ...base, cheat: 0.55, ex: 'smug', brows: { tilt: 0.4, raise: 0.2, one: 0.8 }, hands: { L: REST_B.L, R: [220, 640 + 30 * wave, 40] }, hand: { L: 'mitten', R: 'open' }, handDir: { R: -80 + 25 * wave } }; }
  // 3. arms crossed while Ujang talks; 4. "TRILIUN?!": jumps, hands up
  if (t < T.l06) { const H = hop(t, wt('l05', 4) - 0.05, { h: 0.12, dur: 0.3, pre: 0.08 }), shock = ramp(t, T.l05, T.l05 + 0.12, E.out);
    return { ...base, y: H.y, sq: id.sq * H.sq, crouch: H.crouch, ex: t < T.l05 ? 'smug' : 'shock', cheat: t < T.l05 ? 0.6 : 0.9, cheatB: t < T.l05 ? 0.35 : 0.6,
      hands: t < T.l05 ? BCROSS : { L: lerp(BCROSS.L, [-330, 500, 0], shock), R: lerp(BCROSS.R, [330, 510, 0], shock) }, hand: t < T.l05 ? { L: 'fist', R: 'fist' } : { L: 'open', R: 'open' },
      handDir: t < T.l05 ? undefined : { L: -150, R: -30 }, brows: t < T.l05 ? { tilt: 0.3, raise: 0.1, one: 0.6 } : undefined, headNod: -8 * shock, sweat: t > T.l05 + 0.5 }; }
  // 5. Ujang explains: the boss listens, hand on chin
  if (t < T.l07) return { ...base, cheat: 0.6, ex: 'confused', hands: { L: BCROSS.L, R: [40, 650, 120] }, hand: { L: 'fist', R: 'fist' }, headNod: 4 };
  // 6. "Wih... satu Indonesia": looks up and around, amazed, arms open
  if (t < T.l08) { const look = Math.sin(2 * Math.PI * 0.6 * (t - T.l07));
    return { ...base, face: B_U + 25 * look, cheat: 0.65, ex: 'shock', eyes: 'wide', hands: { L: [-260, 600, 60], R: [260, 600, 60] }, hand: { L: 'open', R: 'open' }, handDir: { L: -140, R: -40 }, look: [0, -0.5] }; }
  // 7. listens, nodding, rubbing his belly ("makanan")
  if (t < T.l09) return { ...base, cheat: 0.6, ex: 'happy', eyes: 'happy', hands: { L: [-40, 430, 120], R: [50, 450, 120] }, hand: { L: 'mitten', R: 'mitten' }, headNod: 5 * Math.sin(2 * Math.PI * 1.2 * t) };
  // 8. "Berarti MU lebih kaya dari MBG dong?": smug, hands on hips
  if (t < T.l10) return { ...base, cheat: 0.7, ex: 'smug', eyes: 'half', brows: { tilt: 0.3, raise: 0.3, one: 0.7 }, hands: HIPB, hand: { L: 'fist', R: 'fist' }, headNod: -4 };
  // 9. "Belum, Bos": the smugness drains, then shock at "hampir dua MU"
  if (t < T.l11) { const s = ramp(t, wt('l10', 13), wt('l10', 13) + 0.2, E.out);
    return { ...base, cheat: 0.65, ex: s > 0.5 ? 'shock' : 'confused', hands: s > 0.5 ? { L: [-280, 520, 40], R: [280, 520, 40] } : HIPB, hand: { L: s > 0.5 ? 'open' : 'fist', R: s > 0.5 ? 'open' : 'fist' }, handDir: s > 0.5 ? { L: -150, R: -30 } : undefined, sweat: s > 0.5 }; }
  // 10. the poll at the whiteboard: points at A / B / C, a sly grin on "dapur Ujang?"
  if (t < T.l12) { const pA = pulse(t, POLL.A, 0.2), pB = pulse(t, POLL.B, 0.2), pC = pulse(t, POLL.C, 0.2), sly = ramp(t, wt('l11', 13), wt('l11', 13) + 0.2);
    return { ...base, x: BB.x, z: BB.z, face: 15, cheat: 0.7, cheatB: 0.5, ex: sly > 0.5 ? 'smug' : 'talk', eyes: sly > 0.5 ? 'half' : 'dot', brows: { tilt: 0.1, raise: 0.4, one: 0.6 },
      hands: { L: [-250, 760 + 15 * (pA + pB + pC), 60], R: HIPB.R }, hand: { L: 'point', R: 'fist' }, handDir: { L: t < POLL.B ? -150 : t < POLL.C ? -170 : -190 }, headYaw: -20 * (pA + pB + pC) }; }
  // 11. "BOS!": he flinches
  const fl = ramp(t, wt('l12', 0), wt('l12', 0) + 0.12, E.out);
  return { ...base, x: BB.x, z: BB.z, face: lerp(15, hd(BB, UQ), fl), cheat: 0.7, cheatB: 0.4, ex: 'scared', hands: { L: [-98, 598, 112], R: [102, 606, 116] }, hand: { L: 'open', R: 'open' }, handDir: { L: -96, R: -84 }, crouch: 16 * fl, leanF: -6 * fl };
}

// ---------- sound cues (for tools/mixdown.py) ----------
export const CUE = { calcType: [wt('l04', 3), wt('l04', 3) + 1.3], calcEq: wt('l04', 9) - 0.1, shock: wt('l05', 4), grow: [GROW.a, GROW.b], fill: [FILL.a, FILL.b], days: [DAYS.a, DAYS.b], twin: [TWIN.a, TWIN.b],
  pollA: POLL.A, pollB: POLL.B, pollC: POLL.C, bos: wt('l12', 0), whip: [SH.S11, SH.S15, SH.S20, SH.S25], cash: [CASH.a, CASH.b], end: T.end };

// ---------- shots ----------
export function buildShots() {
  const kit = (t, over = {}) => ({ set: 'dapur', sun: [-30, 22, 6], sunI: 2.2, props: props(t), actors: [ujang(t), bos(t)].map((a) => (over[a.id] ? { ...a, ...over[a.id] } : a)),
    fx: [0, 1, 2].map((i) => ({ key: 'steam' + i, kind: 'steam', p: [[1.55, 1.25, -5.9], [2.6, 1.25, -5.9], [3.65, 1.25, -5.9]][i], size: 0.9, aspect: 0.7, k: (t * 0.35 + i * 0.33) % 1, s: 1 })) });
  const only = (sc, ...ids) => ({ ...sc, actors: sc.actors.filter((a) => ids.includes(a.id)) });
  const out = (set, t) => ({ set, props: props(t), actors: [] });
  const kick = (t0, amp) => ({ f: Math.round(t0 * 30), amp });
  const L = lerp, io = E.io, sm = (u) => u * u * (3 - 2 * u);
  const UH = (dy = 0) => [U0.x, MH(732) + dy, U0.z], BH = (p = B1, dy = 0) => [p.x, MH(734) + dy, p.z];
  const S = (id, fn) => ({ id, fn });
  const list = [
    // S01 COVER: the red stadium, a sale banner hung from the roof ("DIJUAL CEPAT"), the team in red on the centre circle (a slow drone push)
    S('S01', (u, lf, t) => { const k = io(u); return { ...out('stadion', t), mb: 0.12, cam: cam(L([0, 33, 50], [0, 29, 38], k), [0, 14, -55], 60), dof: { cinf: 0 }, shadow: { ext: 110, c: [0, -10] }, subY: 1550 }; }),
    // S02 Ujang: Ujang holds an ompreng up to us; the table of filled trays, the whiteboard "1 KLUB MU = ? DAPUR MBG" behind, steam off the woks
    S('S02', (u, lf, t) => { const k = io(u), K = kit(t), uj = K.actors.find((x) => x.id === 'ujangR'); return { ...out('stadion', t), actors: [], mb: 0.12,
      cam: cam(L([-1, 24, 180], [-2, 25.5, 175], k), L([-7, 9, 70], [-7, 10, 68], k), 54), dof: { cinf: 0 }, shadow: { ext: 120, c: [-10, 80] }, subY: 790 }; }),
    // S03 the trays close: a slow dolly along table 1 (rice, chicken, vegetables, tempe, banana)
    S('S03', (u, lf, t) => { const k = sm(u), K = kit(t); return { ...K, actors: [],  mb: 0.3, cam: cam(L([-0.6, 1.4, -2.08], [0.4, 1.38, -2.08], k), L([-0.45, 0.93, -1.45], [0.55, 0.93, -1.45], k), 40), dof: { cinf: 9 }, shadow: { ext: 3 }, subY: 1500 }; }),
    // S04 Ujang to us: "Tebak dulu" (front medium, a small arc)
    S('S04', (u, lf, t) => { const k = io(u), a = L(-6, 8, k) * Math.PI / 180, d = L(3.0, 2.6, k); return { ...only(kit(t), 'ujangR'), mb: 0.4, kick: kick(wt('l02', 0), 0.012),
      cam: cam([U0.x + Math.sin(a) * d + 0.6, 1.66, U0.z + Math.cos(a) * d], UH(0.02), 44), dof: { cinf: 6 }, shadow: { ext: 5 } }; }),
    // S05 the whiteboard: A 300 / B 3.000 / C 30.000
    S('S05', (u, lf, t) => { const k = io(u); return { ...kit(t), actors: [], mb: 0.4, cam: cam(L([-1.5, 1.78, -2.7], [-1.58, 1.76, -3.0], k), BOARD, 50), dof: { cinf: 3 }, shadow: { ext: 4 } }; }),
    // S06 "Tulis di komentar!": Ujang points down at us
    S('S06', (u, lf, t) => { const k = io(u); return { ...only(kit(t), 'ujangR'), mb: 0.4, cam: cam(L([-1.9, 1.75, 1.35], [-1.95, 1.6, 1.1], k), L(UH(0.0), UH(-0.2), k), 44), dof: { cinf: 6 }, shadow: { ext: 4 } }; }),
    // S07 the boss between the tables: "Halah, MU mah klub bola" (push over Ujang's shoulder)
    S('S07', (u, lf, t) => { const k = io(u); return { ...kit(t, { ujangR: { cheat: 0.1, cheatB: 0 } }), mb: 0.4, cam: cam(L([-2.9, 1.8, 0.4], [-2.7, 1.75, 0.2], k), BH(B1, -0.05), 36), dof: { cinf: 6 }, shadow: { ext: 6 } }; }),
    // S08 "Paling seratus dapur": the boss medium, trays in the foreground
    S('S08', (u, lf, t) => { const k = io(u); return { ...only(kit(t), 'bosR'), mb: 0.4, cam: cam(L([1.1, 1.45, 0.5], [1.0, 1.5, 0.2], k), BH(B1, 0.02), 42), dof: { cinf: 6 }, shadow: { ext: 4 } }; }),
    // S09 "Forbes taksir MU...": Ujang medium over the boss's shoulder
    S('S09', (u, lf, t) => { const k = io(u); return { ...only(kit(t), 'ujangR'), mb: 0.4, cam: cam(L([0.2, 1.7, -2.6], [-0.05, 1.68, -2.45], k), UH(0.0), 40), dof: { cinf: 6 }, shadow: { ext: 6 } }; }),
    // S10 the desk calculator: 7.200.000.000 typed, then = 132.602.400.000.000 (close, a slow push)
    S('S10', (u, lf, t) => { const k = io(u); return { ...kit(t), actors: [], mb: 0.3, cam: cam(L([0.55, 1.25, -0.55], [0.68, 1.15, -0.72], k), [CALC[0], 0.96, CALC[2] - 0.05], 34), dof: { cinf: 4 }, shadow: { ext: 2 }, subY: 1550 }; }),
    // S11 "Seratus tiga puluh dua triliun rupiah": the money rises on the centre circle, an 11 m cube of Rp100.000 bundles, the team looking up (low on the pitch)
    S('S11', (u, lf, t) => { const k = io(u); return { ...out('stadion', t), mb: 0.15, cam: cam(L([30, 5, 44], [25, 6.5, 37], k), [0, 9.5, 0], 54), dof: { cinf: 0 }, shadow: { ext: 60, c: [0, -10] }, subY: 1600 }; }),
    // S12 "TRILIUN?!": the boss close, he jumps (flash + kick)
    S('S12', (u, lf, t) => { const k = io(u); return { ...only(kit(t), 'bosR'), mb: 0.5, flash: 0.6 * pulse(t, wt('l05', 4), 0.05), kick: kick(wt('l05', 4), 0.03), cam: cam(L([1.05, 1.5, 0.2], [1.0, 1.52, -0.15], k), BH(B1, 0.06), 44), dof: { cinf: 8 }, shadow: { ext: 4 } }; }),
    // S13 "Satu dapur kayak gini": the whole kitchen, wide, a crane up from behind the trays
    S('S13', (u, lf, t) => { const k = io(u); return { ...kit(t), mb: 0.4, cam: cam(L([3.9, 1.45, 1.9], [3.6, 2.4, 1.7], k), [-0.2, 1.1, -3.4], 60), dof: { cinf: 2 }, shadow: { ext: 8 } }; }),
    // S14 the whiteboard writes the sum: US$7,2 M = Rp132,6 T; 1 dapur = Rp4,5 M = 29.467 dapur
    S('S14', (u, lf, t) => { const k = io(u); return { ...kit(t), actors: [], mb: 0.3, cam: cam(L([-1.5, 1.78, -2.7], [-1.58, 1.76, -3.0], k), BOARD, 50), dof: { cinf: 3 }, shadow: { ext: 4 } }; }),
    // S15 "Jadi... 29 ribu dapur!": out over the fields; kitchen buildings appear outward from the first one (low, rising)
    S('S15', (u, lf, t) => { const k = io(u); return { ...out('kota', t), mb: 0.04, cam: cam(L([-7, 2.2, 36], [50, 52, 96], k), L([0, 4.2, 12], [0, 0, -50], k), L(48, 52, k)), dof: { cinf: 0 }, shadow: { ext: 160, c: [0, -40] }, subY: 1550 }; }),
    // S16 the billboard over the field: 29.467 DAPUR, the field to the horizon
    S('S16', (u, lf, t) => { const k = io(u); return { ...out('kota', t), mb: 0.12, cam: cam(L([34, 32, 48], [28, 33, 42], k), [0, 23, -30], 48), dof: { cinf: 0 }, shadow: { ext: 160, c: [0, -60] }, subY: 1600 }; }),
    // S17 "Wih...": the boss amazed, looking up (kitchen)
    S('S17', (u, lf, t) => { const k = io(u); return { ...only(kit(t), 'bosR'), mb: 0.4, cam: cam(L([0.7, 1.05, -0.3], [0.75, 1.1, -0.6], k), BH(B1, 0.1), 42), dof: { cinf: 7 }, shadow: { ext: 4 } }; }),
    // S18 "satu Indonesia kebagian dapur": the drone very high, the field of kitchens to the horizon
    S('S18', (u, lf, t) => { const k = sm(u); return { ...out('kota', t), mb: 0.1, cam: cam(L([150, 240, 300], [180, 270, 280], k), [0, 0, -260], 50), dof: { cinf: 0 }, shadow: { ext: 600, c: [0, -300] }, subY: 1600 }; }),
    // S19 "Atau langsung jadi makanan": Ujang with the ompreng (kitchen, front)
    S('S19', (u, lf, t) => { const k = io(u); return { ...only(kit(t), 'ujangR'), mb: 0.4, cam: cam(L([-1.5, 1.7, 2.1], [-1.65, 1.68, 1.75], k), UH(0.02), 42), dof: { cinf: 7 }, shadow: { ext: 4 } }; }),
    // S20 "13 miliar ompreng": the red stadium, the pitch fills with trays (a crane over the Stretford-side stand)
    S('S20', (u, lf, t) => { const k = io(u); return { ...out('stadion', t), mb: 0.12, cam: cam(L([22, 20, 46], [28, 32, 58], k), [0, 1, -22], 54), dof: { cinf: 0 }, shadow: { ext: 120, c: [0, 0] }, subY: 1550 }; }),
    // S21 the screen: the tray count runs, "70 JUTA ANAK", the days begin
    S('S21', (u, lf, t) => { const k = io(u); return { ...out('stadion', t), mb: 0.12, cam: cam(L([-33, 5.2, 8], [-35, 5.4, 4], k), [-47, 4.2, -3], 46), dof: { cinf: 0 }, shadow: { ext: 80, c: [-20, -40] }, subY: 1650 }; }),
    // S22 "189 hari!": low over the heap of trays toward the screen
    S('S22', (u, lf, t) => { const k = io(u); return { ...out('stadion', t), mb: 0.12, cam: cam(L([10, 5.2, 30], [6, 5.6, 18], k), [-28, 26, -68], 50), dof: { cinf: 0 }, shadow: { ext: 80, c: [0, -10] }, subY: 1650 }; }),
    // S23 "Berarti MU lebih kaya dari MBG dong?": the boss, smug (kitchen)
    S('S23', (u, lf, t) => { const k = io(u); return { ...only(kit(t), 'bosR'), mb: 0.4, cam: cam(L([1.2, 1.6, 0.6], [1.1, 1.62, 0.25], k), BH(B1, 0.04), 42), dof: { cinf: 7 }, shadow: { ext: 4 } }; }),
    // S24 "Belum, Bos.": Ujang teasing (front)
    S('S24', (u, lf, t) => { const k = io(u); return { ...only(kit(t), 'ujangR'), mb: 0.4, cam: cam(L([-1.3, 1.7, 1.9], [-1.5, 1.7, 1.55], k), UH(0.02), 42), dof: { cinf: 7 }, shadow: { ext: 4 } }; }),
    // S25 "anggaran MBG tahun depan 240 triliun": the stadium from high, the screen flips, a second stadium rises beside it
    S('S25', (u, lf, t) => { const k = io(u); return { ...out('stadion', t), mb: 0, cam: cam(L([40, 230, 430], [70, 260, 420], k), [85, 10, -20], 58), dof: { cinf: 0 }, shadow: { ext: 300, c: [85, 0] }, subY: 1600 }; }),
    // S26 "hampir dua MU... habis setahun": low wide past the first stand to the rising twin
    S('S26', (u, lf, t) => { const k = io(u); return { ...out('stadion', t), mb: 0, cam: cam(L([-40, 85, 330], [-10, 95, 350], k), [115, 20, -20], 60), dof: { cinf: 0 }, shadow: { ext: 260, c: [85, 0] }, subY: 1600 }; }),
    // S27 the poll: the boss beside the whiteboard, "A, beli MU"
    S('S27', (u, lf, t) => { const k = io(u); return { ...only(kit(t), 'bosR'), mb: 0.4, cam: cam(L([0.1, 1.7, -1.3], [-0.05, 1.7, -1.6], k), [-0.75, 1.5, -5.8], 48), dof: { cinf: 4 }, shadow: { ext: 6 } }; }),
    // S28 the board close: B lights up
    S('S28', (u, lf, t) => { const k = io(u); return { ...kit(t), actors: [], mb: 0.4, cam: cam(L([-1.5, 1.78, -2.7], [-1.58, 1.76, -3.0], k), BOARD, 50), dof: { cinf: 3 }, shadow: { ext: 4 } }; }),
    // S29 "C... MU-nya disuruh masak di dapur Ujang?": the boss close, sly
    S('S29', (u, lf, t) => { const k = io(u); return { ...only(kit(t), 'bosR'), mb: 0.4, cam: cam(L([0.5, 1.62, -3.6], [0.3, 1.64, -3.9], k), [BB.x - 0.05, MH(734) - 0.05, BB.z], 42), dof: { cinf: 6 }, shadow: { ext: 4 } }; }),
    // S30 "BOS!": Ujang storms in, the boss flinches; crane back, the poll card (loop to the cover)
    S('S30', (u, lf, t) => { const k = io(u); return { ...kit(t), mb: 0.4, kick: kick(wt('l12', 0), 0.015), ov: { poll: clamp((t - SH.S30 - 0.5) / 0.3), noSub: t > 58.75 },
      cam: cam(L([0.9, 1.7, -0.6], [1.1, 2.1, -0.2], k), [-0.95, 1.3, -4.7], L(54, 58, k)), dof: { cinf: 3 }, shadow: { ext: 8 } }; }),
  ];
  const ids = Object.keys(SH); return list.map((s, i) => ({ ...s, dur: (i + 1 < ids.length ? SH[ids[i + 1]] : T.end) - SH[ids[i]] }));
}
