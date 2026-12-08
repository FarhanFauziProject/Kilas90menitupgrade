// "1 Tiket Final Piala Dunia = Berapa Mangkuk Seblak?" (Kilas90Menit, gaya terkunci): Ujang runs a seblak stall in a Bandung alley;
// the boss, eating at the plastic table, learns what the final's tickets cost in bowls. The bowls really come: knee-deep around the
// stall (7.707), up to the roofs (60.720), a sea over the kampung (1.095.811); at the poll it snaps back to the plain stall.
// Numbers live on things: the menu board, the receipts, the tally sign (bowls + the year they run out), the TV, the phone, the banner.
// Facts: ../FACTS.md. Characters: the sz-tes rig (Ujang, Bos), placed by a world heading (face); cheat / cheatB turn a face to the camera.
import { E, clamp, lerp, idle, blinkAt, hop } from './sz/act.js';
import { lipsync } from './sz/rig2.js';
import { VO } from './vo.js';

const cam = (pos, look, fov = 40, o = {}) => ({ pos, look, fov, ...o });
export const SUBS = [];
export const END = { top: 'KOMEN A / B / C', big: '', sub: ['FOLLOW KILAS90MENIT'] };
const SC = 1.22, MH = (y) => y / 1000 * 1.72 * SC;   // characters drawn 1.22x (Ujang ~1.77 m); design units above the soles -> metres

// ---------- timeline: when each voice line starts (scene seconds) ----------
export const T = { l01: 0.1, l02: 4.95, l03: 9.75, l04: 12.45, l05: 17.15, l06: 19.2, l07: 25.5, l08: 28.4, l09: 36.2, l10: 40.65, l11: 48.2, l12: 57.35, end: 59.0 };
const wt = (k, i, e = 0) => T[k] + VO[k].words[i][e ? 'e' : 's'];
const SH = { S01: 0, S02: 2.3, S03: 4.95, S04: 6.55, S05: 8.65, S06: 9.75, S07: 12.45, S08: 14.55, S09: 17.15, S10: 19.2, S11: 21.3, S12: 23.3, S13: 25.5, S14: 27.0,
  S15: 28.4, S16: 30.4, S17: 32.6, S18: 34.5, S19: 36.2, S20: 38.4, S21: 40.65, S22: 42.7, S23: 45.0, S24: 48.2, S25: 51.5, S26: 53.9, S27: 57.3 };

// ---------- places (world, metres) ----------
const hd = (a, b) => Math.atan2(b.x - a.x, b.z - a.z) * 180 / Math.PI;
const U0 = { x: -2.0, z: -1.0 };          // Ujang behind the cart, the menu board on the wall behind him
const B1 = { x: 1.2, z: -0.95 };          // the boss at the end of the table
const BB = { x: -1.45, z: 0.35 };         // the boss beside the cart's front corner, presenting the poll (the board over his shoulder)
const UQ = { x: -0.6, z: 0.15 };          // Ujang storming in at the end ("BOS!")
const U_B = hd(U0, B1), B_U = hd(B1, U0);
const HPP = [-1.5, 4.4, -0.55];   // where the phone is held up during the close (S22, on top of the heap)
const BOARD = [-2.45, 2.3, -1.0], TALLY = [0.9, 3.55, -3.35], NOTA = [-1.23, 1.25, -0.28], TV = [-1.9, 2.25, -4.0], PHONE = [0.02, 0.77, -0.66], TICKET = [0.62, 0.77, -0.72], BOWL = [0.3, 0.86, -0.85];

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

// ---------- subtitles: 1-2 words, spoken word in yellow; numbers as digits ----------
const C = (k, txt, i0, i1 = i0) => [txt, wt(k, i0), wt(k, i1, 1)];
export const SUBC = [
  [C('l01', 'SATU', 0), C('l01', 'TIKET', 1)], [C('l01', 'FINAL', 2)], [C('l01', 'PIALA', 3), C('l01', 'DUNIA...', 4)], [C('l01', 'KALAU', 5), C('l01', 'DIBELIIN', 6)], [C('l01', 'SEBLAK,', 7)], [C('l01', 'DAPET', 8), C('l01', 'BERAPA', 9)], [C('l01', 'MANGKUK?', 10)],
  [C('l02', 'TEBAK', 0), C('l02', 'DULU:', 1)], [C('l02', '600,', 2, 3)], [C('l02', '6.000,', 4, 5)], [C('l02', 'ATAU', 6)], [C('l02', '60.000?', 7, 9)], [C('l02', 'TULIS', 10), C('l02', 'DI', 11)], [C('l02', 'KOMENTAR!', 12)],
  [C('l03', 'HALAH,', 0)], [C('l03', 'PALING', 1), C('l03', '100', 2)], [C('l03', 'MANGKUK,', 3), C('l03', 'JANG.', 4)],
  [C('l04', 'TIKET', 0), C('l04', 'PALING', 1)], [C('l04', 'MURAHNYA', 2), C('l04', 'AJA', 3)], [C('l04', 'US$4.000', 4, 6)], [C('l04', 'BOS.', 7)], [C('l04', 'Rp77', 8, 10), C('l04', 'JUTA', 11)], [C('l04', 'RUPIAH.', 12)],
  [C('l05', '77', 0, 2), C('l05', 'JUTA?!', 3)],
  [C('l06', 'ITU', 0)], [C('l06', '7.700', 1, 4)], [C('l06', 'MANGKUK.', 5)], [C('l06', 'MAKAN', 6), C('l06', 'SEHARI', 7)], [C('l06', 'SATU...', 8)], [C('l06', 'HABISNYA', 9)], [C('l06', '21', 10, 12), C('l06', 'TAHUN.', 13)],
  [C('l07', 'AH,', 0)], [C('l07', 'ITU', 1), C('l07', 'MAH', 2)], [C('l07', 'KURSI', 3), C('l07', 'PALING', 4)], [C('l07', 'BELAKANG...', 5)],
  [C('l08', 'KURSI', 0), C('l08', 'DEPAN,', 1)], [C('l08', 'FIFA', 2), C('l08', 'JUAL', 3)], [C('l08', 'US$32.000.', 4, 8)], [C('l08', 'Rp600', 9, 10), C('l08', 'JUTA.', 11)], [C('l08', '60.000', 12, 14), C('l08', 'MANGKUK...', 15)], [C('l08', '166', 16, 19), C('l08', 'TAHUN!', 20)],
  [C('l09', 'HADEUH...', 0)], [C('l09', 'ITU', 1), C('l09', 'MAH', 2)], [C('l09', 'SAMPAI', 3), C('l09', 'CUCU', 4)], [C('l09', 'SAYA', 5), C('l09', 'PUNYA', 6)], [C('l09', 'CUCU.', 7)],
  [C('l10', 'BELUM,', 0), C('l10', 'BOS.', 1)], [C('l10', 'DI', 2), C('l10', 'PASAR', 3)], [C('l10', 'JUAL-ULANG', 4)], [C('l10', 'ADA', 5), C('l10', 'YANG', 6)], [C('l10', 'PASANG', 7)], [C('l10', 'Rp11', 8), C('l10', 'MILIAR.', 9)], [C('l10', 'SEJUTA', 10)], [C('l10', 'MANGKUK.', 11)], [C('l10', '3.000', 12, 13), C('l10', 'TAHUN.', 14)],
  [C('l11', 'MENURUT', 0), C('l11', 'KALIAN:', 1)], [C('l11', 'A,', 2)], [C('l11', 'NONTON', 3), C('l11', 'FINAL', 4)], [C('l11', '90', 5, 6), C('l11', 'MENIT.', 7)], [C('l11', 'B,', 8)], [C('l11', 'SEBLAK', 9)], [C('l11', '3.000', 10, 11), C('l11', 'TAHUN.', 12)],
  [C('l11', 'C,', 13)], [C('l11', 'DUA-DUANYA...', 14)], [C('l11', 'DITRAKTIR', 15), C('l11', 'UJANG?', 16)],
  [C('l12', 'BOS!', 0)],
];

// ---------- the world's numbers ----------
const POLL = { A: wt('l11', 2), B: wt('l11', 8), C: wt('l11', 13) };
const HEAP = { w0: wt('l06', 5) - 0.1, w1: wt('l06', 5) + 2.2, a0: wt('l08', 12) - 0.3, a1: wt('l08', 15, 1) + 0.6, s0: wt('l10', 10) - 0.2, s1: wt('l10', 11, 1) + 0.5 };
const ramp = (t, a, b, f = E.io) => f(clamp((t - a) / (b - a)));
const real = (t) => t >= T.l11 || t < HEAP.w0;              // the plain stall (before the bowls come / after the snap back)
const level = (t) => (real(t) ? { w: 0, a: 0, sea: 0, banner: 0 } : { w: 0.45 * ramp(t, HEAP.w0, HEAP.w1, E.out), a: 3.0 * ramp(t, HEAP.a0, HEAP.a1), sea: ramp(t, HEAP.s0, HEAP.s1), banner: ramp(t, HEAP.s1 - 0.4, HEAP.s1 + 0.5) });
const onTop = (t) => { const L = level(t); return Math.max(L.a, 0) > 2 ? L.a : 0; };   // the characters stand on the bowls once the alley is full
function props(t) {
  const n = t < HEAP.w0 ? 0 : t < HEAP.a0 ? 7707 * ramp(t, HEAP.w0, HEAP.w1 - 0.3, E.out) : t < HEAP.s0 ? 7707 + (60720 - 7707) * ramp(t, HEAP.a0, HEAP.a1 - 0.4) : 60720 + (1095811 - 60720) * ramp(t, HEAP.s0, HEAP.s1);
  const year = t < wt('l06', 9) ? 2026 : t < wt('l08', 16) ? 2026 + 21 * ramp(t, wt('l06', 9), wt('l06', 13, 1)) : t < wt('l10', 12) ? 2047 + 145 * ramp(t, wt('l08', 16), wt('l08', 20, 1)) : 2192 + 2836 * ramp(t, wt('l10', 12), wt('l10', 14, 1));
  const menu = t < T.l02 ? { mode: 'hook' } : t < T.l11 ? { mode: 'cta', k: +ramp(t, wt('l02', 10) - 0.1, wt('l02', 12, 1)).toFixed(2) }
    : { mode: 'poll', k: t < POLL.A ? 0 : t < POLL.B ? 1 : t < POLL.C ? 2 : 3, pick: t < POLL.A ? -1 : t < POLL.B ? 0 : t < POLL.C ? 1 : 2 };
  const nota = t < SH.S16 ? { which: 1, k: +ramp(t, SH.S08 + 0.15, SH.S08 + 1.9, (x) => x).toFixed(2) } : { which: 2, k: +ramp(t, SH.S16 + 0.1, SH.S16 + 1.8, (x) => x).toFixed(2) };
  return { menu, nota, tally: { n: Math.round(n), year: Math.round(year) }, bowls: level(t), tv: { k: +(0.5 + 0.5 * Math.sin(t * 9)).toFixed(1) }, hp: { k: t < wt('l10', 8) ? 0.2 : t < wt('l10', 10) ? 0.5 : 1, ...(t >= SH.S22 && t < SH.S23 ? { pos: [HPP[0], HPP[1] + 0.01 * Math.sin(t * 7), HPP[2]], yaw: 0.05, scale: 2.4 } : {}) }, ticket: {}, tableBowl: {} };
}

// ---------- Ujang ----------
const REST = { L: [-114, 382, 10], R: [114, 382, 10] }, HIP = { L: [-128, 445, 6], R: [128, 445, 6] }, CROSS = { L: [70, 522, 64], R: [-70, 538, 70] };
function ujang(t) {
  const id = idle(t, 1.3, 1), sp = speech(['l01', 'l02', 'l04', 'l06', 'l08', 'l10', 'l12'], t), y = onTop(t);
  const base = { id: 'ujangR', x: U0.x, z: U0.z, y, face: 90, ex: 'happy', sq: id.sq, capLag: id.capLag, head: id.head * 0.4, scale: SC, blink: blinkAt(t, [1.9, 6.1, 11.3, 15.2, 21.9, 27.1, 33.0, 38.0, 43.5, 50.1]), ...sp };
  // 1. the hook: to us, a steaming bowl held up beside his face ("kalau dibeliin seblak"), a nod on "mangkuk?"
  if (t < T.l02) { const up = ramp(t, 0.0, 0.35, E.out);
    return { ...base, face: 0, cheatB: 0.2, ex: 'talk', eyes: 'dot', brows: { tilt: -0.2, raise: 0.6 + 0.3 * pulse(t, wt('l01', 10), 0.2) }, hands: { L: HIP.L, R: lerp(REST.R, [210, 500, 130], up) }, hand: { L: 'fist', R: 'open' }, handDir: { R: -90 },
      tool: 'bowl', toolHand: 'R', toolAng: 0, toolScale: 0.95, headNod: -5 * pulse(t, wt('l01', 10), 0.15), leanF: 3 }; }
  // 2. "Tebak dulu": jabs a finger at us per option, then points down at the comments
  if (t < T.l03) { const jab = pulse(t, wt('l02', 2), 0.08) + pulse(t, wt('l02', 4), 0.08) + pulse(t, wt('l02', 7), 0.08), down = ramp(t, wt('l02', 10) - 0.1, wt('l02', 10) + 0.15);
    return { ...base, face: 0, cheatB: 0.2, ex: 'happy', eyes: down > 0.5 ? undefined : 'dot', brows: { tilt: -0.2, raise: 0.6 }, hands: { L: HIP.L, R: lerp([70, 600, 240 + 60 * jab], [60, 420, 230], down) }, hand: { L: 'fist', R: 'point' },
      handDir: down > 0.5 ? { R: 80 } : undefined, look: [0, 0.4 * down], headNod: 6 * down - 3 * jab, leanF: 6 * jab }; }
  // 3. the boss scoffs: Ujang turns to him, stirring the wok
  if (t < T.l04) { const stir = Math.sin(2 * Math.PI * 1.6 * t);
    return { ...base, face: lerp(30, U_B, ramp(t, T.l03 + 0.1, T.l03 + 0.5)), cheat: 0.5, cheatB: 0.3, ex: 'smug', hands: { L: REST.L, R: [150 + 30 * stir, 470, 180] }, hand: { L: 'mitten', R: 'fist' } }; }
  // 4. explains the price (hands talk), the receipt chatters out of the printer beside him
  if (t < T.l05) { const ex = talking('l04', t), beat = Math.sin(2 * Math.PI * 2.2 * (t - 13)) * (ex ? 1 : 0);
    return { ...base, face: U_B, cheat: 0.5, cheatB: 0.3, ex: ex ? 'talk' : 'neutral', eyes: 'dot', brows: { tilt: 0, raise: 0.35 },
      hands: { L: [-150, 520, 160 + 20 * beat], R: [150, 520, 160 - 20 * beat] }, hand: { L: 'open', R: 'open' }, handDir: { L: -110, R: -70 } }; }
  // 5. the boss chokes: Ujang, arms crossed, a smug nod
  if (t < T.l06) return { ...base, face: U_B, cheat: 0.55, cheatB: 0.35, ex: 'smug', hands: CROSS, hand: { L: 'fist', R: 'fist' }, headNod: 6 * pulse(t, 18.6, 0.15), mouth: 'smirk' };
  // 6. "7.700 mangkuk": arms wide as the bowls pour in around them, then counts years on his fingers
  if (t < T.l07) { const wide = ramp(t, wt('l06', 5) - 0.15, wt('l06', 5) + 0.25), count = ramp(t, wt('l06', 6), wt('l06', 6) + 0.3);
    return { ...base, face: lerp(U_B, 30, wide), cheat: 0.6, cheatB: 0.4, ex: count > 0.5 ? 'talk' : 'laugh', eyes: count > 0.5 ? 'dot' : 'happy',
      hands: { L: lerp([-330, 560, 40], [-60, 540, 160], count), R: lerp([330, 560, 40], [80, 560, 170], count) }, hand: { L: count > 0.5 ? 'open' : 'open', R: count > 0.5 ? 'point' : 'open' }, handDir: count > 0.5 ? { R: -100 } : { L: -150, R: -30 } }; }
  // 7. "kursi paling belakang": raises a finger, wait for it
  if (t < T.l08) return { ...base, face: U_B, cheat: 0.5, cheatB: 0.3, ex: 'smug', hands: { L: REST.L, R: [120, 760, 120] }, hand: { L: 'mitten', R: 'point' }, handDir: { R: -90 }, brows: { tilt: 0.2, raise: 0.4, one: 0.8 } };
  // 8. "Kursi depan": leans in, then throws both arms up as the alley fills
  if (t < T.l09) { const up = ramp(t, wt('l08', 15) - 0.2, wt('l08', 15) + 0.2), ex = talking('l08', t), beat = Math.sin(2 * Math.PI * 2.4 * t) * (ex ? 1 : 0);
    return { ...base, face: lerp(U_B, 20, up), cheat: 0.55, cheatB: 0.4, ex: up > 0.5 ? 'laugh' : 'talk', eyes: up > 0.5 ? 'happy' : 'wide', leanF: 6 * (1 - up),
      hands: { L: lerp([-150, 540, 170 + 20 * beat], [-220, 880, 40], up), R: lerp([150, 540, 170 - 20 * beat], [220, 880, 40], up) }, hand: { L: 'open', R: 'open' }, handDir: up > 0.5 ? { L: -120, R: -60 } : { L: -110, R: -70 } }; }
  // 9. the boss despairs: Ujang pats his own chest, sympathetic
  if (t < T.l10) return { ...base, face: U_B, cheat: 0.5, cheatB: 0.3, ex: 'sad', hands: { L: [-50, 420, -90], R: [50, 420, -90] }, hand: { L: 'mitten', R: 'mitten' }, headNod: 8, head: 6 };
  // 10. "Belum, Bos": holds the phone up with the resale listing, teasing
  if (t < T.l11) { const ph = ramp(t, wt('l10', 2) - 0.2, wt('l10', 2) + 0.2);
    return { ...base, face: lerp(U_B, 25, ph), cheat: 0.6, cheatB: 0.4, ex: 'happy', eyes: talking('l10', t) ? 'dot' : 'happy', brows: { tilt: -0.5, raise: 0.8 },
      hands: { L: REST.L, R: lerp([120, 560, 140], [190, 720, 150], ph) }, hand: { L: 'mitten', R: 'grip' }, tool: ph > 0.2 ? 'phone2' : undefined, toolHand: 'R', toolAng: 0, toolScale: 1.15 }; }
  // 11. the poll: Ujang off to the side, wiping the cart (out of frame mostly); "BOS!": storms in, pointing
  if (t < SH.S27) return { ...base, face: U_B, cheat: 0.4, ex: 'confused', hands: { L: REST.L, R: [150, 470, 200 + 30 * Math.sin(2 * Math.PI * 2 * t)] }, hand: { L: 'mitten', R: 'open' } };
  const H = hop(t, wt('l12', 0) - 0.08, { h: 0.1, dur: 0.3, pre: 0.06 });
  return { ...base, x: UQ.x, z: UQ.z, y: H.y, face: hd(UQ, BB), cheat: 0.7, cheatB: 0.5, ex: 'angry', sq: H.sq, crouch: H.crouch * 0.4, hands: { L: HIP.L, R: [220, 640, 140] }, hand: { L: 'fist', R: 'point' }, handDir: { R: 170 }, leanF: 8 };
}

// ---------- the boss ----------
const REST_B = { L: [-104, 365, 10], R: [104, 365, 10] }, HIPB = { L: [-124, 440, 6], R: [124, 440, 6] }, BCROSS = { L: [70, 522, 64], R: [-70, 538, 70] };
function bos(t) {
  const id = idle(t, 0.4, 1), sp = speech(['l03', 'l05', 'l07', 'l09', 'l11'], t), y = onTop(t);
  const base = { id: 'bosR', x: B1.x, z: B1.z, y, face: B_U, ex: 'smug', sq: id.sq, head: id.head * 0.4, scale: SC, blink: blinkAt(t, [3.0, 7.7, 14.6, 23.0, 33.2, 44.9, 51.0]), cheatB: 0.35, ...sp };
  // 1. eating at the table, head down; looks up at "Tebak dulu"
  if (t < T.l03) { const up = ramp(t, 5.2, 5.6), sl = Math.sin(2 * Math.PI * 1.2 * t) * (1 - up);
    return { ...base, face: -60, cheat: 0.3, headNod: lerp(18, 0, up), ex: up > 0.5 ? 'smug' : 'happy', eyes: up > 0.5 ? 'half' : 'happy', hands: { L: [-60, 470, 170], R: [80, 490 + 30 * sl, 190] }, hand: { L: 'mitten', R: 'grip' }, look: [0, lerp(0.6, 0, up)] }; }
  // 2. "Halah": a dismissive wave
  if (t < T.l04) { const wave = Math.sin(2 * Math.PI * 3 * (t - T.l03)) * (t < T.l03 + 1.0 ? 1 : 0);
    return { ...base, cheat: 0.55, ex: 'smug', brows: { tilt: 0.4, raise: 0.2, one: 0.8 }, hands: { L: REST_B.L, R: [220, 640 + 30 * wave, 40] }, hand: { L: 'mitten', R: 'open' }, handDir: { R: -80 + 25 * wave } }; }
  // 3. arms crossed while Ujang talks; 4. "77 JUTA?!": jumps, hands up (flash + kick on JUTA)
  if (t < T.l06) { const H = hop(t, wt('l05', 3) - 0.05, { h: 0.12, dur: 0.3, pre: 0.08 }), shock = ramp(t, T.l05, T.l05 + 0.12, E.out);
    return { ...base, y: H.y, sq: id.sq * H.sq, crouch: H.crouch, ex: t < T.l05 ? 'smug' : 'shock', cheat: t < T.l05 ? 0.6 : 0.9, cheatB: t < T.l05 ? 0.35 : 0.6,
      hands: t < T.l05 ? BCROSS : { L: lerp(BCROSS.L, [-330, 500, 0], shock), R: lerp(BCROSS.R, [330, 510, 0], shock) }, hand: t < T.l05 ? { L: 'fist', R: 'fist' } : { L: 'open', R: 'open' },
      handDir: t < T.l05 ? undefined : { L: -150, R: -30 }, brows: t < T.l05 ? { tilt: 0.3, raise: 0.1, one: 0.6 } : undefined, headNod: -8 * shock, sweat: t > T.l05 + 0.5 }; }
  // 5. the bowls pour in: looks around at them, scared
  if (t < T.l07) { const look = Math.sin(2 * Math.PI * 0.8 * (t - T.l06));
    return { ...base, face: B_U + 40 * look, cheat: 0.6, ex: 'scared', hands: { L: [-200, 600, 80], R: [200, 600, 80] }, hand: { L: 'open', R: 'open' }, handDir: { L: -130, R: -50 }, headYaw: 15 * look }; }
  // 6. "Ah, itu mah kursi paling belakang...": relaxed again, fanning himself
  if (t < T.l08) { const fan = Math.sin(2 * Math.PI * 2.2 * t);
    return { ...base, cheat: 0.6, ex: 'smug', eyes: 'half', hands: { L: HIPB.L, R: [150, 660, 150] }, hand: { L: 'fist', R: 'grip' }, tool: 'fan', toolHand: 'R', toolAng: 0.4 * fan, toolScale: 1.0, headNod: -4 }; }
  // 7. the alley fills to the roofs: shock, fan dropped
  if (t < T.l09) { const s = ramp(t, wt('l08', 12), wt('l08', 12) + 0.2, E.out);
    return { ...base, cheat: 0.7, ex: s > 0.5 ? 'shock' : 'scared', sweat: true, hands: { L: lerp([-30, 520, 140], [-280, 520, 40], s), R: lerp([30, 530, 145], [280, 520, 40], s) }, hand: { L: 'open', R: 'open' }, handDir: s > 0.5 ? { L: -150, R: -30 } : undefined }; }
  // 8. "Hadeuh...": slumps, shakes his head, hand on his forehead
  if (t < T.l10) { const sl = ramp(t, T.l09, T.l09 + 0.6), shake = 12 * Math.sin(2 * Math.PI * 1.6 * t) * (t < wt('l09', 1) ? 1 : 0), fh = ramp(t, wt('l09', 3) - 0.2, wt('l09', 3) + 0.2);
    return { ...base, cheat: 0.6, headAdd: shake, ex: 'tired', crouch: 24 * sl, sq: id.sq - 0.03 * sl, headNod: 10 * sl, hands: { L: REST_B.L, R: lerp(REST_B.R, [60, 800, 150], fh) }, hand: { L: 'mitten', R: fh > 0.4 ? 'open' : 'mitten' }, handDir: fh > 0.4 ? { R: 160 } : undefined }; }
  // 9. the phone: leans in to read it, eyes popping on "sebelas miliar"
  if (t < T.l11) { const pop = ramp(t, wt('l10', 8), wt('l10', 8) + 0.15, E.out);
    return { ...base, cheat: 0.65, ex: pop > 0.5 ? 'shock' : 'confused', leanF: 6, hands: REST_B, hand: { L: 'mitten', R: 'mitten' }, crouch: 10 * (1 - pop), sweat: pop > 0.5 }; }
  // 10. the poll at the board: to us, points at A / B / C on the board behind him; a sly grin on "ditraktir Ujang?"
  if (t < T.l12) { const pA = pulse(t, POLL.A, 0.2), pB = pulse(t, POLL.B, 0.2), pC = pulse(t, POLL.C, 0.2), sly = ramp(t, wt('l11', 15), wt('l11', 15) + 0.2);
    return { ...base, x: BB.x, z: BB.z, face: 20, cheat: 0.7, cheatB: 0.5, ex: sly > 0.5 ? 'smug' : 'talk', eyes: sly > 0.5 ? 'half' : 'dot', brows: { tilt: 0.1, raise: 0.4, one: 0.6 },
      hands: { L: [-250, 760 + 15 * (pA + pB + pC), 60], R: HIPB.R }, hand: { L: 'point', R: 'fist' }, handDir: { L: t < POLL.B ? -150 : t < POLL.C ? -170 : -190 }, headYaw: -20 * (pA + pB + pC) }; }
  // 11. "BOS!": he flinches, both hands up
  const fl = ramp(t, wt('l12', 0), wt('l12', 0) + 0.12, E.out);
  return { ...base, x: BB.x, z: BB.z, face: lerp(20, hd(BB, UQ), fl), cheat: 0.7, cheatB: 0.4, ex: 'scared', hands: { L: [-98, 598, 112], R: [102, 606, 116] }, hand: { L: 'open', R: 'open' }, handDir: { L: -96, R: -84 }, crouch: 16 * fl, leanF: -6 * fl };
}

// ---------- sound cues (for tools/mixdown.py) ----------
export const CUE = { printer: [SH.S08 + 0.15, SH.S08 + 1.9], printer2: [SH.S16 + 0.1, SH.S16 + 1.8], shock: wt('l05', 3), pourW: [HEAP.w0, HEAP.w1], pourA: [HEAP.a0, HEAP.a1], sea: [HEAP.s0, HEAP.s1],
  pollA: POLL.A, pollB: POLL.B, pollC: POLL.C, snap: T.l11, bos: wt('l12', 0), whip: [SH.S10, SH.S17, SH.S23], end: T.end };

// ---------- shots: every one moves ----------
export function buildShots() {
  const only = (sc, ...ids) => ({ ...sc, actors: sc.actors.filter((a) => ids.includes(a.id)) });
  const scene = (t, over = {}) => ({ set: 'gang', sun: [38, 62, 30], sunI: 3.1, glow: 0.18, props: props(t), actors: [ujang(t), bos(t)].filter(Boolean).map((a) => (over[a.id] ? { ...a, ...over[a.id] } : a)) });
  const kick = (t0, amp) => ({ f: Math.round(t0 * 30), amp });
  const L = lerp, io = E.io;
  const UH = (dy = 0, t = 0) => [U0.x, onTop(t) + MH(732) + dy, U0.z], BH = (p = B1, dy = 0, t = 0) => [p.x, onTop(t) + MH(734) + dy, p.z];
  const S = (id, fn) => ({ id, fn });
  const list = [
    // S01 COVER/hook: low across the table, the golden ticket and a steaming bowl in front, Ujang behind the cart holding a bowl up,
    //     the menu board "1 TIKET FINAL = ? MANGKUK" over his shoulder. A slow push in.
    S('S01', (u, lf, t) => { const k = io(u); return { ...only(scene(t), 'ujangR'), mb: 0.4, fx: [{ key: 'steam', kind: 'steam', p: [BOWL[0], 0.86, BOWL[2]], size: 0.5, aspect: 0.8, k: (t * 0.45) % 1, s: 1 }],
      cam: cam(L([0.45, 1.75, 0.95], [0.3, 1.75, 0.7], k), L([-1.9, 1.62, -1.0], [-1.95, 1.65, -1.0], k), 50), dof: { cinf: 4 }, shadow: { ext: 6 } }; }),
    // S02 "kalau dibeliin seblak": the bowl on the table close, steam, a push down; the ticket slides into frame edge
    S('S02', (u, lf, t) => { const k = io(u); return { ...scene(t), actors: [], mb: 0.4, fx: [{ key: 'steam', kind: 'steam', p: [BOWL[0], 0.9, BOWL[2]], size: 0.45, aspect: 0.8, k: (t * 0.5) % 1, s: 1 }],
      cam: cam(L([0.75, 1.25, -0.25], [0.6, 1.1, -0.42], k), [0.42, 0.8, -0.82], 42), dof: { cinf: 6 }, shadow: { ext: 3 }, subY: 1460 }; }),
    // S03 Ujang to us: "Tebak dulu: enam ratus..." a push with a small arc
    S('S03', (u, lf, t) => { const k = io(u), a = L(-3, 10, k) * Math.PI / 180, d = L(3.3, 2.9, k); return { ...only(scene(t), 'ujangR'), mb: 0.4, kick: kick(wt('l02', 0), 0.012),
      cam: cam([U0.x + Math.sin(a) * d, 1.68, U0.z + Math.cos(a) * d], UH(0.02), 44), dof: { cinf: 6 }, shadow: { ext: 5 } }; }),
    // S04 the menu board: A 600 / B 6.000 / C 60.000 (a drift across it)
    S('S04', (u, lf, t) => { const k = io(u); return { ...scene(t), actors: [], mb: 0.4, cam: cam(L([0.05, 2.25, -0.7], [-0.15, 2.3, -1.1], k), [BOARD[0], BOARD[1] - 0.04, BOARD[2]], 48), dof: { cinf: 3 }, shadow: { ext: 4 } }; }),
    // S05 "Tulis di komentar!": Ujang points down at us, the camera tilts down after his finger
    S('S05', (u, lf, t) => { const k = io(u); return { ...only(scene(t), 'ujangR'), mb: 0.4, cam: cam(L([-1.85, 1.75, 1.45], [-1.9, 1.6, 1.2], k), L(UH(0.0), UH(-0.2), k), 44), dof: { cinf: 6 }, shadow: { ext: 4 } }; }),
    // S06 the boss at the table: "Halah, paling seratus mangkuk" (a push from behind Ujang's shoulder)
    S('S06', (u, lf, t) => { const k = io(u); return { ...scene(t, { ujangR: { cheat: 0.1, cheatB: 0 } }), mb: 0.4, cam: cam(L([-2.4, 1.75, -0.35], [-2.2, 1.7, -0.5], k), BH(B1, -0.1), 40), dof: { cinf: 6 }, shadow: { ext: 6 } }; }),
    // S07 "Tiket paling murahnya aja...": Ujang medium over the boss's shoulder
    S('S07', (u, lf, t) => { const k = io(u); return { ...only(scene(t), 'ujangR'), mb: 0.4, cam: cam(L([2.2, 1.75, -0.55], [1.95, 1.72, -0.7], k), UH(-0.2), 38), dof: { cinf: 6 }, shadow: { ext: 6 } }; }),
    // S08 the receipt prints: US$4.185 = Rp77 JUTA = 7.707 MANGKUK (close, a tilt up the paper as it grows)
    S('S08', (u, lf, t) => { const k = io(u); return { ...scene(t), actors: [], mb: 0.3, cam: cam(L([-0.62, 1.42, 0.22], [-0.66, 1.5, 0.12], k), [NOTA[0], L(1.2, 1.36, k), NOTA[2]], 38), dof: { cinf: 4 }, shadow: { ext: 2 }, subY: 1500 }; }),
    // S09 "77 JUTA?!": the boss close, he jumps (flash + kick on JUTA)
    S('S09', (u, lf, t) => { const k = io(u); return { ...scene(t), mb: 0.5, flash: 0.6 * pulse(t, wt('l05', 3), 0.05), kick: kick(wt('l05', 3), 0.03), cam: cam(L([1.0, 1.3, 1.3], [1.05, 1.35, 0.9], k), BH(B1, 0.06), 44), dof: { cinf: 8 }, shadow: { ext: 4 } }; }),
    // S10 "7.700 mangkuk": wide two-shot as the bowls pour in around the stall (a quick push, whip in)
    S('S10', (u, lf, t) => { const k = io(u); return { ...scene(t), mb: 0.5, kick: kick(wt('l06', 5), 0.015), cam: cam(L([0.2, 2.1, 3.4], [0.1, 1.95, 2.8], k), [-0.4, 1.0, -1.2], 50), dof: { cinf: 2 }, shadow: { ext: 8 } }; }),
    // S11 the tally sign: 7.707 MANGKUK, counting up; a crane up from the knee-deep bowls
    S('S11', (u, lf, t) => { const k = io(u); return { ...only(scene(t)), mb: 0.4, cam: cam(L([1.6, 1.2, 0.6], [1.5, 2.45, 0.2], k), L([0.5, 0.55, -1.9], TALLY, k), 48), dof: { cinf: 3 }, shadow: { ext: 8 }, subY: 1450 }; }),
    // S12 "habisnya dua puluh satu tahun": the tally's year flips 2026 -> 2047 (close on the sign)
    S('S12', (u, lf, t) => { const k = io(u); return { ...scene(t), actors: [], mb: 0.3, cam: cam(L([1.95, 3.45, 0.1], [2.05, 3.55, -0.25], k), [TALLY[0] + 0.1, TALLY[1], TALLY[2]], 40), dof: { cinf: 3 }, shadow: { ext: 4 }, subY: 1450 }; }),
    // S13 "Ah, itu mah...": the boss, relaxed again, fanning himself
    S('S13', (u, lf, t) => { const k = io(u); return { ...scene(t), mb: 0.4, cam: cam(L([0.25, 1.62, 1.45], [0.35, 1.64, 1.15], k), BH(B1, 0.06), 42), dof: { cinf: 7 }, shadow: { ext: 4 } }; }),
    // S14 "kursi paling belakang": the TV on the wall, the seat circled at the very top of the stand (a push in)
    S('S14', (u, lf, t) => { const k = io(u); return { ...scene(t), actors: [], mb: 0.3, cam: cam(L([-0.1, 2.2, -3.7], [-0.35, 2.24, -3.82], k), TV, 50), dof: { cinf: 3 }, shadow: { ext: 4 }, subY: 1650 }; }),
    // S15 "Kursi depan, FIFA jual...": Ujang leans in, a push from below
    S('S15', (u, lf, t) => { const k = io(u); return { ...only(scene(t), 'ujangR'), mb: 0.4, cam: cam(L([-1.55, 1.7, 1.75], [-1.7, 1.68, 1.4], k), UH(0.02), 42), dof: { cinf: 7 }, shadow: { ext: 4 } }; }),
    // S16 the second receipt, longer: US$32.970 = Rp607 JUTA = 60.720 MANGKUK
    S('S16', (u, lf, t) => { const k = io(u); return { ...scene(t), actors: [], mb: 0.3, cam: cam(L([-0.6, 1.45, 0.25], [-0.64, 1.52, 0.15], k), [NOTA[0], L(1.22, 1.38, k), NOTA[2]], 38), dof: { cinf: 4 }, shadow: { ext: 2 }, subY: 1500 }; }),
    // S17 "60 ribu mangkuk": a crane up the alley as the bowls rise to the roofs (whip in)
    S('S17', (u, lf, t) => { const k = io(u); return { ...scene(t), actors: [], mb: 0.5, cam: cam(L([0.3, 1.8, 6.5], [0.5, 7.5, 9.0], k), L([0, 1.6, -6], [0, 2.5, -10], k), 52), dof: { cinf: 1 }, shadow: { ext: 16 } }; }),
    // S18 "seratus enam puluh enam tahun!": the tally above the sea of bowls, the year spins to 2192; Ujang on top of the heap, arms up
    S('S18', (u, lf, t) => { const k = io(u); return { ...only(scene(t), 'ujangR'), mb: 0.4, cam: cam(L([2.0, 4.6, 2.2], [1.8, 4.8, 1.6], k), L([-0.2, 4.2, -2.0], [0.4, 4.1, -2.8], k), 50), dof: { cinf: 2 }, shadow: { ext: 8 } }; }),
    // S19 "Hadeuh...": the boss on top of the bowls, slumped, the roofs around (a slow push)
    S('S19', (u, lf, t) => { const k = io(u); return { ...scene(t), mb: 0.4, cam: cam(L([1.75, 4.35, 0.85], [1.6, 4.4, 0.45], k), BH(B1, -0.1, t), 42), dof: { cinf: 7 }, shadow: { ext: 5 } }; }),
    // S20 "sampai cucu saya punya cucu": two-shot on the heap, the alley of bowls behind them (a sideways drift)
    S('S20', (u, lf, t) => { const k = io(u); return { ...only(scene(t), 'bosR'), mb: 0.4, cam: cam(L([-0.6, 4.6, 3.2], [0.2, 4.6, 3.2], k), [0.9, 4.2, -0.95], 50), dof: { cinf: 3 }, shadow: { ext: 8 } }; }),
    // S21 "Belum, Bos.": Ujang holds the phone up to us (push in)
    S('S21', (u, lf, t) => { const k = io(u); return { ...only(scene(t), 'ujangR'), mb: 0.4, cam: cam(L([-1.6, 4.75, 1.9], [-1.75, 4.7, 1.55], k), UH(0.02, t), 42), dof: { cinf: 7 }, shadow: { ext: 4 } }; }),
    // S22 the phone close: US$595.000 ≈ Rp10,96 MILIAR = 1.095.811 MANGKUK (the listing scrolls in); the boss's eyes pop
    S('S22', (u, lf, t) => { const k = io(u); return { ...scene(t), actors: [], mb: 0.4, cam: cam(L([-1.45, 4.55, 0.55], [-1.48, 4.5, 0.4], k), [HPP[0], HPP[1] + 0.02, HPP[2]], 36), dof: { cinf: 4 }, shadow: { ext: 3 }, subY: 1600 }; }),
    // S23 "Sejuta mangkuk. Tiga ribu tahun.": the drone rises over the kampung, the sea of bowls spreads, the banner (whip)
    S('S23', (u, lf, t) => { const k = u * u * (3 - 2 * u); return { ...only(scene(t)), mb: 0.5, cam: cam(L([0.5, 7, 6], [1.5, 17, 11], k), L([0, 3.5, -8], [0, 5.5, -19], k), L(50, 64, k)), dof: { cinf: 0 }, shadow: { ext: 40 }, subY: 1550 }; }),
    // S24 the snap back to the plain stall; the poll: the boss beside the board, "A, nonton final 90 menit"
    S('S24', (u, lf, t) => { const k = io(u); return { ...scene(t), mb: 0.4, flash: 0.7 * pulse(t, T.l11 + 0.03, 0.06), cam: cam(L([0.6, 1.65, 2.9], [0.45, 1.65, 2.55], k), [-1.65, 1.75, -0.4], 44), dof: { cinf: 4 }, shadow: { ext: 6 }, subY: 1460 }; }),
    // S25 the board close: B lights up ("seblak tiga ribu tahun")
    S('S25', (u, lf, t) => { const k = io(u); return { ...scene(t), actors: [], mb: 0.4, cam: cam(L([0.0, 2.3, -1.3], [-0.2, 2.3, -0.95], k), [BOARD[0], BOARD[1] - 0.04, BOARD[2]], 48), dof: { cinf: 3 }, shadow: { ext: 4 } }; }),
    // S26 the boss close: "C, dua-duanya... ditraktir Ujang?" a sly grin (push from the side, C lit behind him)
    S('S26', (u, lf, t) => { const k = io(u); return { ...only(scene(t), 'bosR'), mb: 0.4, cam: cam(L([0.1, 1.6, 1.5], [-0.1, 1.62, 1.2], k), [BB.x - 0.1, MH(734) - 0.1, BB.z - 0.2], 42), dof: { cinf: 6 }, shadow: { ext: 4 } }; }),
    // S27 "BOS!": Ujang storms in, the boss flinches; crane back to the stall, the poll card (frame 0 composition again: loop)
    S('S27', (u, lf, t) => { const k = io(u); return { ...scene(t), mb: 0.4, kick: kick(wt('l12', 0), 0.015), ov: { poll: clamp((t - SH.S27 - 0.5) / 0.3), noSub: t > 58.3 },
      cam: cam(L([1.7, 1.6, 3.6], [1.9, 2.1, 4.2], k), [-0.9, 1.3, -0.3], L(50, 54, k)), dof: { cinf: 3 }, shadow: { ext: 8 } }; }),
  ];
  const ids = Object.keys(SH); return list.map((s, i) => ({ ...s, dur: (i + 1 < ids.length ? SH[ids[i + 1]] : T.end) - SH[ids[i]] }));
}
