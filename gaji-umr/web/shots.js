// "Gaji Thom Haye vs UMK Bandung" (Kilas90Menit, gaya terkunci): Ujang presses "HAYE 33" name sets in a Bandung jersey workshop
// and tells the boss that Haye earns Ujang's monthly pay in about five hours. Numbers live on things in the world: the whiteboard,
// the pay slip, the hang tag on the HAYE 33 jersey, the wall clock, the pile of slips and the cork wall where a month of Haye's
// reported pay is pinned up as Ujang's slips (one row = one year: 2027..2039). Facts: ../FACTS.md.
// Characters: the sz-tes rig (Ujang, Bos), placed by a world heading (face); cheat / cheatB turn a face toward the camera.
import { K, E, clamp, lerp, idle, blinkAt, walkPath, hop } from './sz/act.js';
import { lipsync, walk3, UJANG, BOS } from './sz/rig2.js';
import { VO } from './vo.js';

const cam = (pos, look, fov = 40, o = {}) => ({ pos, look, fov, ...o });
export const SUBS = [];
export const END = { top: 'KOMEN A / B / C', big: '', sub: ['FOLLOW KILAS90MENIT'] };
const SC = 1.22;                         // the rig card is 1.72 m; both characters are drawn 1.22x (Ujang ~1.77 m) to match the furniture
const MH = (y) => y / 1000 * 1.72 * SC;  // design units above the soles -> metres

// ---------- timeline: when each voice line starts (scene seconds) ----------
export const T = { l01: 0.12, l02: 4.25, l03: 9.45, l04: 12.95, l05: 19.4, l06: 21.6, l07: 27.75, l08: 30.1, l09: 35.9, l10: 40.2, l11: 43.6, l12: 50.35, end: 54.6 };
const wt = (k, i, e = 0) => T[k] + VO[k].words[i][e ? 'e' : 's'];   // scene time of a word's start (or end)
const SH = { S01: 0, S02: 1.9, S03: 3.3, S04: 4.25, S05: 6.3, S06: 8.0, S07: 9.45, S08: 11.2, S09: 12.95, S10: 15.2, S11: 16.9, S12: 19.4, S13: 21.6, S14: 24.25,
  S15: 26.45, S16: 27.75, S17: 30.1, S18: 32.2, S19: 34.75, S20: 35.9, S21: 38.0, S22: 40.2, S23: 42.0, S24: 43.6, S25: 46.3, S26: 48.1, S27: 50.35, S28: 52.8 };

// ---------- places (world, metres) ----------
const hd = (a, b) => Math.atan2(b.x - a.x, b.z - a.z) * 180 / Math.PI;   // heading from a to b (deg; 0 = +z toward the usual camera, 90 = +x)
const U0 = { x: 0.15, z: -0.75 };        // Ujang behind the heat-press table
const B0 = { x: -3.05, z: 1.35 };        // the boss at his desk
const B1 = { x: -1.4, z: 0.72 };         // the boss at the front-left corner of Ujang's table
const UB = { x: -0.72, z: -2.58 };       // Ujang writing on the whiteboard (below its left end, left of the rack)
const BB = { x: -0.72, z: -2.52 };       // the boss presenting the poll (below the board's left end)
const UQ = { x: -1.42, z: -2.2 };       // Ujang hopping left of the boss ("C! C! C!")
const WALL = { x: -6.1, z: -0.9 }, RACK = { x: 1.25, z: -2.25 }, BOARD = { x: 0.55, y: 2.43, z: -3.19 }, CLOCK = [-1.3, 2.5, -3.18], TAG = [1.39, 1.18, -2.15];
const U_BOS = hd(U0, B1), U_B0 = hd(U0, B0), U_WALL = hd(U0, WALL), B_U = hd(B1, U0), B_WALL = hd(B1, WALL);

// ---------- speech: visemes from the words, mouth size from the loudness of the take ----------
const SP = {}; for (const k in VO) { const w = VO[k].words; SP[k] = { ...VO[k], lip: lipsync(w), span: [w[0].s - 0.06, w[w.length - 1].e + 0.1] }; }
function speech(keys, t, restFace) {
  for (const k of keys) { const S = SP[k], r = t - T[k] + 0.035; if (r < S.span[0] || r > S.span[1]) continue;
    const i = Math.round(r * 100), e = i >= 0 && i < S.env.length ? S.env.charCodeAt(i) - 48 : 0, v = S.lip(r);
    const open = 'AEIOUKL'.includes(v) && e < 9 ? 'X' : v; if (restFace && open === 'X') return {};
    return { talk: open, mouthOpen: 0.5 + 0.8 * clamp((e - 12) / 24) }; }
  return {};
}
const talking = (k, t) => { const S = SP[k], r = t - T[k]; return r > S.span[0] && r < S.span[1]; };

// ---------- subtitles: chunks of 1-2 words, spoken word in yellow; numbers written as digits ----------
const C = (k, txt, i0, i1 = i0) => [txt, wt(k, i0), wt(k, i1, 1)];
export const SUBC = [
  [C('l01', 'BOS!', 0)], [C('l01', 'GAJI', 1), C('l01', 'SEBULAN', 2)], [C('l01', 'SAYA...', 3)], [C('l01', 'THOM', 4), C('l01', 'HAYE', 5)], [C('l01', 'DAPET', 6), C('l01', 'DALAM', 7)], [C('l01', '5', 8), C('l01', 'JAM!', 9)],
  [C('l02', 'TEBAK', 0), C('l02', 'DULU:', 1)], [C('l02', 'SAYA', 2), C('l02', 'KERJA', 3)], [C('l02', 'BERAPA', 4), C('l02', 'TAHUN,', 5)], [C('l02', 'BIAR', 6), C('l02', 'SAMA', 7)], [C('l02', 'SEBULAN', 8), C('l02', 'DIA?', 9)], [C('l02', 'TULIS', 10), C('l02', 'DI', 11)], [C('l02', 'KOMENTAR!', 12)],
  [C('l03', 'NGACO', 0), C('l03', 'KAMU!', 1)], [C('l03', 'GAJI', 2), C('l03', 'KAMU', 3)], [C('l03', 'KAN', 4), C('l03', 'UMK', 5)], [C('l03', 'BANDUNG.', 6)],
  [C('l04', 'Rp5.075.356,', 0, 5)], [C('l04', 'BOS.', 6)], [C('l04', 'HAYE?', 7)], [C('l04', 'DILAPORKAN', 8)], [C('l04', 'Rp750', 9, 12), C('l04', 'JUTA.', 13)], [C('l04', 'SEBULAN.', 14)],
  [C('l05', '750', 0, 3), C('l05', 'JUTA?!', 4)],
  [C('l06', 'SEHARI', 0)], [C('l06', 'Rp25', 1, 3), C('l06', 'JUTA.', 4)], [C('l06', 'TIAP', 5)], [C('l06', '4', 6), C('l06', 'JAM', 7)], [C('l06', '52', 8, 10), C('l06', 'MENIT...', 11)], [C('l06', 'SATU', 12), C('l06', 'GAJI', 13)], [C('l06', 'SAYA.', 14)],
  [C('l07', 'TERUS...', 0)], [C('l07', 'SEBULAN', 1), C('l07', 'DIA?', 2)],
  [C('l08', '147', 0, 3), C('l08', 'KALI', 4)], [C('l08', 'GAJI', 5), C('l08', 'SAYA.', 6)], [C('l08', '12', 7, 8), C('l08', 'TAHUN', 9)], [C('l08', 'LEBIH,', 10), C('l08', 'BOS!', 11)],
  [C('l09', 'HADEUH...', 0)], [C('l09', 'GAJI', 1), C('l09', 'SAYA', 2)], [C('l09', 'JUGA', 3), C('l09', 'KALAH,', 4)], [C('l09', 'JANG.', 5)],
  [C('l10', 'YA', 0), C('l10', 'UDAH,', 1)], [C('l10', 'NAIKIN', 2), C('l10', 'ATUH', 3)], [C('l10', 'GAJI', 4), C('l10', 'SAYA!', 5)],
  [C('l11', 'MENURUT', 0), C('l11', 'KALIAN:', 1)], [C('l11', 'A,', 2), C('l11', 'WAJAR.', 3)], [C('l11', 'B,', 4), C('l11', 'KEMAHALAN.', 5)], [C('l11', 'C,', 6), C('l11', 'UMR-NYA', 7)], [C('l11', 'YANG', 8), C('l11', 'KEKECILAN?', 9)],
  [C('l12', 'C!', 0)], [C('l12', 'C!', 1)], [C('l12', 'C!', 2)], [C('l12', 'C!', 3)],
];

// ---------- props (the numbers in the world) ----------
const POLL = { A: wt('l11', 2), B: wt('l11', 4), C: wt('l11', 6) };
const FALL = { t0: 26.5, land: 27.12 };
function props(t) {
  const board = t < T.l02 ? { mode: 'hook' } : t < T.l06 ? { mode: 'cta', k: +clamp((t - wt('l02', 10) + 0.1) / 0.45).toFixed(2) }
    : t < T.l11 ? { mode: 'hari', k: +(t < 24.3 ? 0.5 * clamp((t - 21.75) / 2.0) : 0.5 + 0.5 * clamp((t - 24.3) / 3.0)).toFixed(2) }
    : { mode: 'poll', k: t < POLL.A ? 0 : t < POLL.B ? 1 : t < POLL.C ? 2 : 3, pick: t < POLL.A ? -1 : t < POLL.B ? 0 : t < POLL.C ? 1 : 2 };
  const spin = E.io(clamp((t - 24.3) / 2.1));                                       // 4 h 52 min go by on the clock during "tiap empat jam lima puluh dua menit"
  const wallN = t < 30.25 ? 0 : 147.8 * Math.pow(clamp((t - 30.25) / 4.6), 1.6);    // the cork wall fills, slow then fast (147.8 slips by 34.85)
  const P = { press: { open: E.out(clamp((t - 2.02) / 0.32)) * (1 - E.io(clamp((t - 3.4) / 0.5))) }, board, clock: { min: 610 + 292 * spin + (t > 26.4 ? (t - 26.4) / 60 : t / 60) }, pile: { n: t < FALL.land ? 0 : 1 }, wall: { n: +wallN.toFixed(3) }, tag: {} };
  if (t >= T.l02) P.slip = {};                                                      // Ujang has laid his slip down on the table
  if (t >= FALL.t0 && t < FALL.land) { const k = (t - FALL.t0) / (FALL.land - FALL.t0); P.fall = { x: 0.5 + 0.08 * Math.sin(k * 7), y: lerp(2.3, 0.935, k * k), z: 0.12 + 0.06 * Math.sin(k * 5), rx: -Math.PI / 2 + 0.9 * Math.sin(k * 9) * (1 - k), rz: 2.5 * k }; }
  return P;
}

// ---------- Ujang ----------
const REST = { L: [-114, 382, 10], R: [114, 382, 10] }, HIP = { L: [-128, 445, 6], R: [128, 445, 6] }, CROSS = { L: [70, 522, 64], R: [-70, 538, 70] };
const STEP = (t, t0, d = 0.16, h = 30) => (t > t0 && t < t0 + d ? h * Math.sin(Math.PI * (t - t0) / d) : 0);
const pulse = (t, t0, w = 0.06) => Math.exp(-Math.pow((t - t0) / w, 2));
function ujang(t) {
  const id = idle(t, 1.3, 1), sp = speech(['l01', 'l02', 'l04', 'l06', 'l08', 'l10', 'l12'], t);
  const base = { id: 'ujangR', x: U0.x, z: U0.z, face: 0, ex: 'happy', sq: id.sq, capLag: id.capLag, head: id.head * 0.4, scale: SC, blink: blinkAt(t, [1.7, 5.9, 10.2, 14.1, 18.3, 22.9, 31.4, 37.2, 41.5, 47.0]), ...sp };
  // 1. behind the press with his slip up beside his face, grinning at us; on "Bos!" he turns and calls across the room (hand at his mouth)
  if (t < T.l02) {
    const call = E.io(clamp((t - 0.12) / 0.2)) * (1 - E.io(clamp((t - 0.75) / 0.3))), turn = E.io(clamp((t - 0.1) / 0.3)) * (1 - 0.6 * E.io(clamp((t - 1.3) / 0.5)));
    return { ...base, face: lerp(0, U_B0 * 0.55, turn), headYaw: lerp(0, -18, turn), cheat: 0.35, cheatB: 0.3, ex: t < 0.1 ? 'happy' : 'talk', eyes: t < 0.1 ? undefined : 'dot', brows: { tilt: -0.1, raise: 0.6 },
      hands: { L: lerp(HIP.L, [-46, 676, 150], call), R: [178, 560, 110] }, hand: { L: call > 0.4 ? 'open' : 'fist', R: 'fist' }, handDir: call > 0.4 ? { L: -10 } : undefined,
      tool: 'slip', toolHand: 'R', toolAng: 0, toolScale: 1.15, leanF: 4 * call, headNod: -4 * call, look: [-0.5 * turn, 0] };
  }
  // 2. to us: points at the camera on "Tebak dulu" (a jab per stressed word), hand on chest for "saya", palms up for "berapa tahun";
  //    then a thumb over his shoulder at the rack of HAYE jerseys ("sebulan dia?"); a finger down at the comments
  if (t < T.l03) {
    const jab = pulse(t, wt('l02', 0)) + pulse(t, wt('l02', 1), 0.08), chest = E.io(clamp((t - wt('l02', 2) + 0.1) / 0.15)) * (1 - E.io(clamp((t - wt('l02', 4)) / 0.15)));
    const palms = E.io(clamp((t - wt('l02', 4)) / 0.18)) * (1 - E.io(clamp((t - wt('l02', 6)) / 0.2))), thumb = E.io(clamp((t - wt('l02', 6)) / 0.2)) * (1 - E.io(clamp((t - wt('l02', 10)) / 0.2)));
    const down = E.io(clamp((t - wt('l02', 10)) / 0.2)), point = 1 - chest - palms - thumb - down;
    let R = [70, 600, 260 + 50 * jab], L = REST.L, hR = 'point', hL = 'mitten';
    if (chest > 0.01) { R = lerp(R, [20, 560, 110], chest); hR = chest > 0.5 ? 'open' : hR; }
    if (palms > 0.01) { R = lerp(R, [190, 520, 150], palms); L = lerp(L, [-190, 520, 150], palms); hR = hL = palms > 0.4 ? 'open' : hR; }
    if (thumb > 0.01) { R = lerp(R, [150, 650, -30], thumb); hR = thumb > 0.4 ? 'thumb' : hR; }
    if (down > 0.01) { R = lerp(R, [60, 420, 230], down); hR = 'point'; }
    return { ...base, face: 0, ex: palms > 0.5 ? 'confused' : 'happy', eyes: point > 0.5 || down > 0.5 ? undefined : 'dot', brows: { tilt: -0.2, raise: 0.5 + 0.4 * palms },
      hands: { L: lerp(L, HIP.L, point * 0.8 + down * 0.8), R }, hand: { L: point + down > 0.5 ? 'fist' : hL, R: hR }, handDir: palms > 0.4 ? { R: -60, L: -120 } : down > 0.5 ? { R: 80 } : undefined,
      headYaw: 26 * thumb, look: [0.5 * thumb, 0.4 * down], headNod: 6 * down - 3 * jab, leanF: 6 * jab + 3 * point, sq: id.sq + 0.03 * jab, crouch: 6 * palms };
  }
  // 3. the boss comes over: Ujang turns to him; reads out his pay (hands explain), "Haye?" turns and presents the rack behind him
  if (t < T.l05) {
    const toB = E.io(clamp((t - 9.6) / 0.4)), ex = talking('l04', t), haye = E.io(clamp((t - wt('l04', 7) + 0.15) / 0.25)) * (1 - E.io(clamp((t - 17.2) / 0.3)));
    const beat = Math.sin(2 * Math.PI * 2.2 * (t - 13)) * (ex ? 1 : 0);
    return { ...base, face: lerp(0, U_BOS, toB) + 70 * haye, headYaw: 55 * haye, cheat: 0.45, cheatB: 0.25, ex: ex ? 'talk' : 'neutral', eyes: 'dot', brows: { tilt: 0, raise: 0.3 + 0.3 * haye },
      hands: { L: lerp(lerp(REST.L, [-150, 520, 160 + 20 * beat], ex && haye < 0.5 ? 1 : 0), REST.L, haye), R: lerp(lerp(REST.R, [150, 520, 160 - 20 * beat], ex ? 1 : 0), [250, 600, 40], haye) },
      hand: { L: ex ? 'open' : 'mitten', R: ex || haye > 0.4 ? 'open' : 'mitten' }, handDir: haye > 0.4 ? { R: -20 } : ex ? { L: -110, R: -70 } : undefined, look: [0.6 * haye, 0] };
  }
  // 4. the boss shouts: Ujang, arms crossed, a smug nod
  if (t < T.l06) return { ...base, face: U_BOS, cheat: 0.5, cheatB: 0.35, ex: 'smug', hands: CROSS, hand: { L: 'fist', R: 'fist' }, headNod: 6 * pulse(t, 20.9, 0.15), mouth: 'smirk' };
  // 5. at the whiteboard, writing "1 HARI = Rp25 JUTA" (marker hand scribbles), half-turned to us while he talks
  if (t < SH.S15) {
    const wr = Math.sin(2 * Math.PI * 4.5 * t), writing = t < 24.0 ? 1 : 0;
    return { ...base, x: UB.x, z: UB.z, face: 118, headYaw: -55, cheat: 0.5, cheatB: 0.2, ex: 'talk', eyes: 'dot', brows: { tilt: 0, raise: 0.4 },
      hands: { L: REST.L, R: writing ? [40 + 50 * (t % 1), 880 + 16 * wr, 230] : [110, 560, 160] }, hand: { L: 'mitten', R: 'fist' }, tool: 'marker', toolHand: 'R', toolAng: 0.5, toolScale: 1.1, look: [0.5 * writing, -0.4 * writing] };
  }
  // 6. back at his table: points across at the cork wall as it fills ("147 kali"), turns to the boss: "12 tahun lebih, Bos!"
  if (t < T.l09) {
    const pt = E.io(clamp((t - 30.15) / 0.25)), toB = E.io(clamp((t - wt('l08', 7) + 0.1) / 0.3)), wide = pulse(t, wt('l08', 11), 0.12);
    return { ...base, face: lerp(U_WALL * 0.85, U_BOS, toB), headYaw: lerp(-15, 0, toB), cheat: lerp(0.15, 0.5, toB), cheatB: lerp(0.1, 0.3, toB), ex: toB > 0.5 ? 'laugh' : 'talk', eyes: toB > 0.5 ? 'happy' : 'wide',
      hands: { L: lerp(REST.L, [-270, 640, 80], pt * (1 - toB)), R: lerp(REST.R, [210, 560, 140], toB) }, hand: { L: 'point', R: toB > 0.4 ? 'open' : 'mitten' }, handDir: { L: 182 }, leanF: 6 * wide, sq: id.sq + 0.04 * wide, crouch: 10 * wide };
  }
  // 7. with the boss as he sighs: a sympathetic face, hands behind his back
  if (t < T.l10) return { ...base, face: U_BOS, cheat: 0.5, cheatB: 0.3, ex: 'sad', hands: { L: [-50, 420, -90], R: [50, 420, -90] }, hand: { L: 'mitten', R: 'mitten' }, headNod: 8, head: 6 };
  // 8. cheeky: rubs his hands ("naikin atuh gaji saya!"), then the boss glares and he flinches, hands up
  if (t < T.l11) {
    const rub = Math.sin(2 * Math.PI * 6 * t) * (t < 42.0 ? 1 : 0), scared = E.out(clamp((t - 42.25) / 0.18));
    return { ...base, face: lerp(U_BOS * 0.6, U_BOS, scared), cheat: 0.6, cheatB: 0.4, ex: scared > 0.5 ? 'scared' : 'happy', eyes: scared > 0.5 ? undefined : t < 41.2 ? 'dot' : 'happy', mouth: scared > 0.5 ? undefined : talking('l10', t) ? undefined : 'grin',
      brows: scared > 0.5 ? undefined : { tilt: -0.6, raise: 0.9 }, hands: { L: lerp([-24, 520 + 10 * rub, 140], [-98, 598, 112], scared), R: lerp([24, 520 - 10 * rub, 140], [102, 606, 116], scared) },
      hand: { L: scared > 0.4 ? 'open' : 'mitten', R: scared > 0.4 ? 'open' : 'mitten' }, handDir: scared > 0.4 ? { L: -96, R: -84 } : undefined, crouch: 16 * scared + 18 * pulse(t, 42.3, 0.08), leanF: -6 * scared };
  }
  // 9. "C! C! C!": hops beside the whiteboard pointing at option C, one hop per shout
  if (t < T.l12 - 0.2) return null;   // off screen while the boss reads the poll
  const H = [0, 1, 2, 3].map((i) => hop(t, wt('l12', i) - 0.04, { h: 0.12, dur: 0.3, pre: 0.08 })), hh0 = H.reduce((m, h) => (h.air || h.crouch ? h : m), H[0]), hh = { y: hh0.y, sq: 1 + (hh0.sq - 1) * 0.4, crouch: hh0.crouch * 0.35 };
  return { ...base, x: UQ.x, z: UQ.z, y: hh.y, face: 35, cheat: 0.7, cheatB: 0.45, ex: 'laugh', eyes: 'happy', sq: hh.sq, crouch: hh.crouch, hands: { L: [-200, 700, 60], R: [140, 880, 60] }, hand: { L: 'open', R: 'open' }, handDir: { L: -125, R: -70 }, handRot: { R: 12 * Math.sin(2 * Math.PI * 3 * t) } };
}

// ---------- the boss ----------
const BACK = { L: [-34, 430, -78], R: [34, 430, -78] }, BCROSS = { L: [70, 522, 64], R: [-70, 538, 70] };
const BWALK = { v: 0.95, stride: 0.42, steps: 3, t0: 9.5 }, BW = walkPath(0, 1, BWALK.v, BWALK.stride, BWALK.steps, BWALK.t0), BHEAD = hd(B0, B1), BLEN = Math.hypot(B1.x - B0.x, B1.z - B0.z);
function bos(t) {
  const id = idle(t, 0.4, 1), sp = speech(['l03', 'l05', 'l07', 'l09', 'l11'], t, false);
  const base = { id: 'bosR', x: B1.x, z: B1.z, face: B_U, ex: 'smug', sq: id.sq, head: id.head * 0.4, scale: SC, blink: blinkAt(t, [3.0, 7.7, 14.6, 23.0, 33.2, 44.9]), cheatB: 0.35, ...sp };
  // 1. at his desk, reading the ledger (head down); on "lima jam!" he looks up at Ujang, one brow up
  if (t < BWALK.t0) {
    const up = E.io(clamp((t - 3.35) / 0.3));
    return { ...base, x: B0.x, z: B0.z, face: 75, headYaw: lerp(-20, -40, up), cheat: lerp(0.2, 0.55, up), headNod: lerp(20, -6, up), ex: up > 0.5 ? 'smug' : 'tired', eyes: up > 0.5 ? 'half' : 'half', look: [0, lerp(0.7, -0.2, up)],
      brows: { tilt: 0.2, raise: 0.3, one: up }, hands: { L: [-120, 470, 130], R: [110, 470, 140] }, hand: { L: 'mitten', R: 'mitten' } };
  }
  // 2. walks over to Ujang's table waving it off ("Ngaco kamu!"), stops, points at the slip on the table ("UMK Bandung")
  if (t < T.l04) {
    const d = Math.min(BW.dist(t), BLEN), w = walk3(BW.dist(t), BOS, { stride: BWALK.stride, end: BLEN, lift: 40 }), wave = Math.sin(2 * Math.PI * 3 * (t - 9.6)) * (t < 11.0 ? 1 : 0), stop = t > BW.tEnd;
    const p = { x: B0.x + (B1.x - B0.x) * d / BLEN, z: B0.z + (B1.z - B0.z) * d / BLEN }, toSlip = E.io(clamp((t - wt('l03', 2) + 0.1) / 0.25));
    return { ...base, x: p.x, z: p.z, face: stop ? lerp(BHEAD, B_U, E.io(clamp((t - BW.tEnd) / 0.3))) : BHEAD, cheat: 0.5, ex: 'smug', feet: stop ? undefined : w.feet, crouch: stop ? 0 : w.crouch * 0.8,
      hands: { L: t < 11.0 ? [-250, 640 + 30 * wave, 30] : REST_B.L, R: lerp(BACK.R, [90, 470, 230], toSlip) }, hand: { L: t < 11.0 ? 'open' : 'mitten', R: toSlip > 0.5 ? 'point' : 'mitten' }, handDir: t < 11.0 ? { L: -100 + 25 * wave } : undefined,
      brows: { tilt: 0.4, raise: 0.2, one: 0.8 }, headNod: 8 * toSlip, look: [0, 0.4 * toSlip] };
  }
  // 3. arms crossed while Ujang talks; 4. "750 JUTA?!": jumps, hands up, eyes wide (flash + kick on JUTA)
  if (t < T.l06) {
    const H = hop(t, wt('l05', 4) - 0.05, { h: 0.12, dur: 0.3, pre: 0.08 }), shock = E.out(clamp((t - T.l05 - 0.05) / 0.12));
    return { ...base, y: H.y, sq: id.sq * H.sq, crouch: H.crouch, ex: t < T.l05 ? 'smug' : 'shock', cheat: t < T.l05 ? 0.6 : 0.9, cheatB: t < T.l05 ? 0.35 : 0.6, hands: t < T.l05 ? BCROSS : { L: lerp(BCROSS.L, [-330, 500, 0], shock), R: lerp(BCROSS.R, [330, 510, 0], shock) },
      hand: t < T.l05 ? { L: 'fist', R: 'fist' } : { L: 'open', R: 'open' }, handDir: t < T.l05 ? undefined : { L: -150, R: -30 }, brows: t < T.l05 ? { tilt: 0.3, raise: 0.1, one: 0.6 } : undefined, headNod: -8 * shock };
  }
  // 5. nervous: clasps his hands, sweat ("Terus... sebulan dia?")
  if (t < T.l08) return { ...base, ex: talking('l07', t) ? 'scared' : 'shock', cheat: 0.6, sweat: true, hands: { L: [-30, 520, 140], R: [30, 530, 145] }, hand: { L: 'fist', R: 'mitten' }, headNod: 6, look: [0, -0.1] };
  // 6. turns to the filling cork wall, stares up at it (back mostly to us)
  if (t < T.l09) { const tw = E.io(clamp((t - 30.4) / 0.5));
    return { ...base, face: lerp(B_U, B_WALL, tw), headNod: -14 * tw, cheat: 0.15, cheatB: 0.1, ex: 'shock', hands: REST_B, hand: { L: 'open', R: 'open' }, handDir: { L: -95, R: -85 } }; }
  // 7. "Hadeuh..." turns back, slumps, shakes his head; "gaji saya juga kalah, Jang." hand on his chest
  if (t < T.l10) { const back = E.io(clamp((t - 35.95) / 0.4)), shake = 12 * Math.sin(2 * Math.PI * 1.6 * (t - wt('l09', 0))) * clamp((t - wt('l09', 0)) / 0.1) * (1 - clamp((t - wt('l09', 0, 1)) / 0.15)), chest = E.io(clamp((t - wt('l09', 1)) / 0.25));
    return { ...base, face: lerp(B_WALL, B_U, back), cheat: 0.6, headAdd: shake, ex: chest > 0.5 ? 'sad' : 'tired', crouch: 22 * back, sq: id.sq - 0.03 * back, headNod: 10 * back, blink: t < 36.5 && t > 36.0 ? 1 : base.blink,
      hands: { L: REST_B.L, R: lerp(REST_B.R, [10, 560, 110], chest) }, hand: { L: 'mitten', R: chest > 0.4 ? 'open' : 'mitten' }, handDir: chest > 0.4 ? { R: 200 } : undefined }; }
  // 8. Ujang's cheek: the boss straightens up and glares, a finger at him
  if (t < T.l11) { const glare = E.out(clamp((t - 42.05) / 0.18));
    return { ...base, cheat: 0.6, ex: glare > 0.5 ? 'angry' : 'tired', crouch: 22 * (1 - glare), hands: { L: REST_B.L, R: lerp(REST_B.R, [180, 620, 160], glare) }, hand: { R: glare > 0.5 ? 'point' : 'mitten', L: 'mitten' }, handDir: glare > 0.5 ? { R: -15 } : undefined, leanF: 8 * glare, headNod: -6 * glare }; }
  // 9. the poll at the whiteboard: to us, points at A / B / C on the board as he reads them (board on his left = screen right)
  const pA = pulse(t, POLL.A, 0.2), pB = pulse(t, POLL.B, 0.2), dir = t < POLL.B ? -48 : t < POLL.C ? -36 : -24, lU = t > T.l12 ? 1 : 0;
  return { ...base, x: BB.x, z: BB.z, face: 12, cheat: 0.7, cheatB: 0.5, ex: lU ? 'confused' : 'smug', brows: { tilt: 0.1, raise: 0.4, one: 0.6 },
    hands: { L: HIPB.L, R: [240, 800 + 15 * (pA + pB), 70] }, hand: { L: 'fist', R: 'point' }, handDir: { R: dir }, headYaw: lU ? -45 : 0, look: [lU ? -0.7 : 0.3, 0] };
}
const REST_B = { L: [-104, 365, 10], R: [104, 365, 10] }, HIPB = { L: [-124, 440, 6], R: [124, 440, 6] };

// ---------- sound cues (for audio/mix.py) ----------
export const CUE = { press: 2.02, fall: FALL.t0, land: FALL.land, shock: wt('l05', 4), hopsC: [0, 1, 2, 3].map((i) => +(wt('l12', i) - 0.04).toFixed(3)), bosSteps: BW.contacts, clock: [24.3, 26.4], wall: [30.25, 34.85], marker: [21.75, 24.0], glare: 42.05,
  pollA: POLL.A, pollB: POLL.B, pollC: POLL.C, whip: [SH.S10, SH.S17], end: T.end };

// ---------- shots: every one moves ----------
export function buildShots() {
  const scene = (t, over = {}) => ({ set: 'konveksi', sun: [30, 42, 16], sunI: 2.6, glow: 0.1, props: props(t), actors: [ujang(t), bos(t)].filter(Boolean).map((a) => (over[a.id] ? { ...a, ...over[a.id] } : a)) });
  const kick = (t0, amp) => ({ f: Math.round(t0 * 30), amp });
  const L = lerp, io = E.io;
  const UH = (dy = 0) => [U0.x, MH(732) + dy, U0.z];   // Ujang's head (at the table)
  const BH = (p = B1, dy = 0) => [p.x, MH(734) + dy, p.z];
  const S = (id, fn) => ({ id, fn });
  // over the boss's shoulder onto Ujang: behind the boss (away from Ujang) by `back` metres, `side` metres to his left
  const OTS = (side, back) => { const dx = U0.x - B1.x, dz = U0.z - B1.z, n = Math.hypot(dx, dz), ux = dx / n, uz = dz / n; return [B1.x - back * ux + side * -uz, 1.75, B1.z - back * uz + side * ux]; };
  const list = [
    // S01 COVER/hook: Ujang behind the press, slip up beside his face; the whiteboard "GAJI SEBULAN UJANG = ± 5 JAM THOM HAYE" over his
    //     shoulder, the HAYE 33 rack and the clock behind; the boss at his desk far left. A slow push in, a little rise.
    S('S01', (u, lf, t) => { const k = io(u); return { ...scene(t), mb: 0.4, cam: cam(L([0.22, 2.05, 1.35], [0.22, 2.0, 1.12], k), L([0.3, 1.72, -1.5], [0.3, 1.72, -1.5], k), 54), dof: { cinf: 4 }, shadow: { ext: 7 } }; }),
    // S02 the press opens: HAYE 33 on a blue back (top-down close, push), a puff of steam on "Thom Haye"
    S('S02', (u, lf, t) => { const k = io(u), st = t - 2.02;
      return { ...scene(t), actors: [], mb: 0.4, fx: st > 0 && st < 0.9 ? [{ key: 'steam', kind: 'steam', p: [-0.25, 1.02, 0.12], size: 0.9, aspect: 0.7, k: clamp(st / 0.9), s: 1 }] : [], cam: cam(L([-0.2, 1.95, 0.85], [-0.22, 1.72, 0.7], k), [-0.25, 0.95, 0.03], 40), dof: { cinf: 6 }, shadow: { ext: 3 } }; }),
    // S03 the boss at his desk looks up from his ledger, one brow up (a push from over the cabinet side)
    S('S03', (u, lf, t) => { const k = io(u); return { ...scene(t), mb: 0.4, cam: cam(L([-1.85, 1.45, 3.1], [-2.0, 1.5, 2.75], k), BH(B0, -0.05), 36), dof: { cinf: 8 }, shadow: { ext: 5 } }; }),
    // S04 Ujang to us: "Tebak dulu: saya kerja berapa tahun" (the board behind now asks the question); a push with a small arc
    S('S04', (u, lf, t) => { const k = io(u), a = L(14, 26, k) * Math.PI / 180, d = L(2.05, 1.7, k); return { ...scene(t), mb: 0.4, kick: kick(wt('l02', 0), 0.012), cam: cam([U0.x + 0.1 + Math.sin(a) * d, L(1.5, 1.55, k), U0.z + Math.cos(a) * d], UH(-0.12), 42), dof: { cinf: 7 }, shadow: { ext: 5 } }; }),
    // S05 from the side: the thumb over his shoulder at the HAYE 33 rack ("biar sama sebulan dia?"); a slow orbit toward the rack
    S('S05', (u, lf, t) => { const k = io(u); return { ...scene(t), mb: 0.4, cam: cam(L([1.7, 1.55, 1.2], [1.85, 1.6, 0.8], k), L([0.15, 1.45, -1.0], [0.22, 1.45, -1.2], k), 46), dof: { cinf: 6 }, shadow: { ext: 5 } }; }),
    // S06 the whiteboard: "TULIS DI KOMENTAR ↓" written on, the camera tilts down after the arrow
    S('S06', (u, lf, t) => { const k = io(u); return { ...scene(t), actors: [], mb: 0.4, cam: cam(L([0.55, 2.3, 1.05], [0.55, 2.25, 0.8], k), L([0.55, 2.55, -3.2], [0.55, 2.3, -3.2], k), 48), dof: { cinf: 3 }, shadow: { ext: 4 } }; }),
    // S07 the boss strides over waving it off ("Ngaco kamu!"); a low tracking shot that moves with him
    S('S07', (u, lf, t) => { const k = io(u), b = bos(t - 0.12); return { ...scene(t), mb: 0.5, cam: cam([b.x + 0.9, 1.05, b.z + 2.7], [b.x + 0.25, 1.3, b.z], 44), dof: { cinf: 6 }, shadow: { ext: 7 } }; }),
    // S08 the slip on the table (a push down onto it): "Rp5.075.356 · UMK KOTA BANDUNG 2027" — "Gaji kamu kan UMK Bandung."
    S('S08', (u, lf, t) => { const k = io(u); return { ...scene(t), actors: [], mb: 0.4, cam: cam(L([0.6, 1.85, 0.78], [0.55, 1.7, 0.62], k), [0.45, 0.93, 0.1], 44), dof: { cinf: 5 }, shadow: { ext: 2 }, subY: 1420 }; }),
    // S09 over the boss's shoulder onto Ujang reading out his pay; a slow push
    S('S09', (u, lf, t) => { const k = io(u); return { ...scene(t, { bosR: { cheat: 0.15, cheatB: 0 } }), mb: 0.4, cam: cam(L(OTS(0.55, 1.35), OTS(0.5, 1.15), k), UH(-0.2), 42), dof: { cinf: 6 }, shadow: { ext: 6 } }; }),
    // S10 "Haye?": Ujang turns and presents the rack; the camera swings from him to the HAYE 33 jersey with its yellow tag
    S('S10', (u, lf, t) => { const w = io(clamp((t - SH.S10 - 0.25) / 0.6)); return { ...scene(t), mb: w > 0 && w < 1 ? 1.0 : 0.4, cam: cam(L(L([0.35, 1.5, 1.55], [1.15, 1.45, 0.55], w), [1.25, 1.4, 0.1], io(clamp((t - SH.S10 - 0.85) / 0.85))), L(UH(-0.2), [1.3, 1.3, -2.25], w), 42, { roll: 3 * Math.sin(Math.PI * w) }), dof: { cinf: 6 }, shadow: { ext: 5 } }; }),
    // S11 the hang tag close: "THOM HAYE · 33 / GAJI SEBULAN ± Rp750 JT (dilaporkan media)", a slow push
    S('S11', (u, lf, t) => { const k = io(u); return { ...scene(t), actors: [], mb: 0.4, cam: cam(L([1.52, 1.22, -1.32], [1.47, 1.2, -1.55], k), TAG, 40), dof: { cinf: 4 }, shadow: { ext: 2 }, subY: 1440 }; }),
    // S12 "750 JUTA?!": the boss close, he jumps (flash + kick on JUTA), a push in from below
    S('S12', (u, lf, t) => { const k = io(u); return { ...scene(t), mb: 0.5, flash: 0.6 * pulse(t, wt('l05', 4), 0.05), kick: kick(wt('l05', 4), 0.03), cam: cam(L([-1.15, 1.25, 2.55], [-1.2, 1.3, 2.1], k), BH(B1, 0.06), 44), dof: { cinf: 8 }, shadow: { ext: 4 } }; }),
    // S13 Ujang writes on the whiteboard "1 HARI = Rp25 JUTA" (half-turned to us, talking); a slow arc
    S('S13', (u, lf, t) => { const k = io(u); return { ...scene(t), mb: 0.4, cam: cam(L([-1.4, 1.55, 0.4], [-1.6, 1.6, 0.1], k), L([0.05, 1.9, -3.0], [-0.05, 1.9, -3.0], k), 50), dof: { cinf: 4 }, shadow: { ext: 5 } }; }),
    // S14 the wall clock: 4 h 52 min spin by ("tiap empat jam lima puluh dua menit"), a push in
    S('S14', (u, lf, t) => { const k = io(u); return { ...scene(t), actors: [], mb: 0.3, cam: cam(L([-1.25, 2.3, -1.75], [-1.27, 2.4, -2.15], k), CLOCK, 40), dof: { cinf: 4 }, shadow: { ext: 2 }, subY: 1430 }; }),
    // S15 "satu gaji saya": one slip drops onto the table (follow it down), a soft landing
    S('S15', (u, lf, t) => { const k = io(u), f = clamp((t - FALL.t0) / (FALL.land - FALL.t0)); return { ...scene(t), actors: [], mb: 0.4, kick: kick(FALL.land, 0.008), cam: cam(L([0.95, 1.65, 0.95], [0.85, 1.45, 0.8], k), [0.5, L(1.45, 0.95, E.io(f)), 0.12], 42), dof: { cinf: 4 }, shadow: { ext: 2 } }; }),
    // S16 the boss, nervous, sweating ("Terus... sebulan dia?"): a slow push in, a hint of a dutch angle
    S('S16', (u, lf, t) => { const k = io(u); return { ...scene(t), mb: 0.4, cam: cam(L([-0.95, 1.5, 2.15], [-1.1, 1.52, 1.75], k), BH(B1, -0.05), 32, { roll: -3 * k }), dof: { cinf: 9 }, shadow: { ext: 4 } }; }),
    // S17 the cork wall fills row by row (2027, 2028 ...): over Ujang's pointing arm, a pan along the rows
    S('S17', (u, lf, t) => { const k = io(u); return { ...scene(t), mb: 0.4, cam: cam(L([1.35, 1.5, -0.4], [1.2, 1.55, -0.45], k), L([-6.1, 2.55, -1.3], [-6.1, 2.2, -0.9], k), 50), dof: { cinf: 3 }, shadow: { ext: 8 } }; }),
    // S18 a crane back and up: the whole wall (147+ slips, 12 rows) with Ujang turning to the boss: "12 tahun lebih, Bos!"
    S('S18', (u, lf, t) => { const k = io(u); return { ...scene(t), mb: 0.4, cam: cam(L([1.9, 1.75, -0.2], [2.45, 2.05, 0.05], k), L([-3.5, 1.9, -1.0], [-3.6, 2.1, -0.9], k), 52), dof: { cinf: 2 }, shadow: { ext: 9 }, subY: 900, actors: [ujang(t)] }; }),
    // S19 low behind the boss: he stares up at the wall towering over him; the last part slip pops in
    S('S19', (u, lf, t) => { const k = io(u); return { ...scene(t), mb: 0.4, cam: cam(L([0.6, 1.0, 1.95], [0.4, 0.95, 1.85], k), L([-6.1, 2.5, -0.9], [-6.1, 2.7, -0.9], k), 50), dof: { cinf: 2 }, shadow: { ext: 8 } }; }),
    // S20 "Hadeuh...": the boss close, a sigh, he slumps and shakes his head
    S('S20', (u, lf, t) => { const k = io(u); return { ...scene(t), mb: 0.4, cam: cam(L([-1.3, 1.5, 2.35], [-1.35, 1.45, 2.05], k), BH(B1, 0.08), 40), dof: { cinf: 8 }, shadow: { ext: 4 } }; }),
    // S21 two-shot: "gaji saya juga kalah, Jang." Ujang sorry for him; a slow sideways drift
    S('S21', (u, lf, t) => { const k = io(u); return { ...scene(t), mb: 0.4, cam: cam(L([-0.95, 1.6, 3.7], [-0.7, 1.6, 3.7], k), [-0.75, 1.3, 0.0], 60), dof: { cinf: 5 }, shadow: { ext: 6 } }; }),
    // S22 Ujang close: "Ya udah, naikin atuh gaji saya!" grin, rubbing his hands; a push in
    S('S22', (u, lf, t) => { const k = io(u); return { ...scene(t), mb: 0.4, cam: cam(L([0.35, 1.55, 1.45], [0.32, 1.55, 1.05], k), UH(-0.15), 34), dof: { cinf: 9 }, shadow: { ext: 4 } }; }),
    // S23 the boss glares and points; Ujang flinches (two-shot from behind the boss, a kick on the glare)
    S('S23', (u, lf, t) => { const k = io(u); return { ...scene(t, { bosR: { cheat: 0.3, cheatB: 0.1 } }), mb: 0.4, kick: kick(42.1, 0.01), cam: cam(L(OTS(0.6, 1.4), OTS(0.55, 1.25), k), UH(-0.25), 44), dof: { cinf: 5 }, shadow: { ext: 6 } }; }),
    // S24 the poll: the boss at the whiteboard to us, "Menurut kalian: A, wajar." (A lights up); a push in
    S('S24', (u, lf, t) => { const k = io(u); return { ...scene(t), mb: 0.4, cam: cam(L([-0.95, 1.6, 0.6], [-0.9, 1.62, 0.2], k), [-0.42, 1.95, -2.8], 46), dof: { cinf: 4 }, shadow: { ext: 5 }, subY: 980 }; }),
    // S25 the board close: B lights up ("kemahalan"); a small drift right
    S('S25', (u, lf, t) => { const k = io(u); return { ...scene(t), mb: 0.4, cam: cam(L([0.45, 2.4, -0.45], [0.65, 2.4, -0.55], k), [BOARD.x, 2.35, BOARD.z], 46), dof: { cinf: 3 }, shadow: { ext: 4 } }; }),
    // S26 the boss: "C, UMR-nya yang kekecilan?" (C lights up behind him); a push from the side
    S('S26', (u, lf, t) => { const k = io(u); return { ...scene(t), mb: 0.4, cam: cam(L([-0.78, 1.58, -0.95], [-0.8, 1.6, -1.3], k), [BB.x + 0.18, MH(734) - 0.12, BB.z], 52), dof: { cinf: 6 }, shadow: { ext: 4 } }; }),
    // S27 "C! C! C!": Ujang hops into the frame beside the board pointing at C, the boss turns to him; a kick on each C
    S('S27', (u, lf, t) => { const k = io(u); return { ...scene(t), mb: 0.4, kick: kick(wt('l12', 1), 0.012), cam: cam(L([-1.85, 1.5, 0.5], [-1.75, 1.55, 0.15], k), [-1.05, 1.75, -2.7], 50), dof: { cinf: 4 }, shadow: { ext: 6 } }; }),
    // S28 the end: crane back and up over the workshop, the poll card "KOMEN A / B / C · FOLLOW KILAS90MENIT"
    S('S28', (u, lf, t) => { const k = io(u); return { ...scene(t), mb: 0.4, ov: { poll: clamp((t - SH.S28) / 0.3), noSub: t > 53.2 }, cam: cam(L([-1.2, 1.6, 0.5], [-0.4, 2.7, 2.6], k), L([-1.0, 1.8, -2.8], [-0.7, 1.6, -2.8], k), L(46, 54, k)), dof: { cinf: 3 }, shadow: { ext: 8 } }; }),
  ];
  const ids = Object.keys(SH); return list.map((s, i) => ({ ...s, dur: (i + 1 < ids.length ? SH[ids[i + 1]] : T.end) - SH[ids[i]] }));
}
