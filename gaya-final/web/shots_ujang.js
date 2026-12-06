// gaya-final "Gaji Ronaldo = berapa Aerox?" — the Ujang version (REVISI 2): a dialogue between Ujang (mechanic, face of the channel)
// and Bos in front of Ujang's workshop. Every number shows up on a thing in the world (the sandwich board, Bos's newspaper, Ujang's
// calculator, the price tag, the chalkboard, the bikes that actually arrive, the pitches, the toll sign). Ronaldo is only a shirt
// (mural, poster, newspaper photo). Voices: one take per line (tools/dialog.py -> gf/dialog.json). 30 cuts, every shot moves.
import { K, E, clamp, lerp, idle, blinkAt, hop } from './sz/act.js';
import { perform } from './sz/motion.js';
import { lipsync, walk3, UJANG, BOS } from './sz/rig2.js';
import { K as WK } from './sets/bengkel.js';

const DLG = await (await fetch('gf/dialog.json')).json();
export const TOTAL = DLG.total;
const cam = (pos, look, fov = 40, o = {}) => ({ pos, look, fov, ...o });
const D2R = Math.PI / 180, hd = (a, b) => Math.atan2(b.x - a.x, b.z - a.z) / D2R;   // world heading from a to b (deg; 0 = +z, 90 = +x)
const wrapA = (a) => ((((a + 180) % 360) + 360) % 360) - 180;
const sm = (a, b, t) => E.io(clamp((t - a) / (b - a)));

// ---------- speech: visemes from the words, mouth size from the loudness of the take ----------
const SP = {}; for (const k in DLG.lines) { const L = DLG.lines[k], wl = L.words.map(([w, s, e]) => ({ w, s, e })); SP[k] = { ...L, wl, lip: lipsync(wl), span: [wl[0].s - 0.06, wl[wl.length - 1].e + 0.1] }; }
const WS = (k, i) => SP[k].t0 + SP[k].wl[i].s, WE = (k, i) => SP[k].t0 + SP[k].wl[i].e;
function speech(who, t, restFace) {
  for (const k in SP) { const S = SP[k]; if (S.who !== who) continue; const r = t - S.t0 + 0.035; if (r < S.span[0] || r > S.span[1]) continue;
    const i = Math.round(r * 100), e = i >= 0 && i < S.env.length ? S.env.charCodeAt(i) - 48 : 0, v = S.lip(r), open = 'AEIOUKL'.includes(v) && e < 9 ? 'X' : v;
    if (restFace && open === 'X') return {}; return { talk: open, mouthOpen: 0.5 + 0.8 * clamp((e - 12) / 24) }; }
  return {};
}
// ---------- subtitles: chunks of 1-2 words; numbers as digits (a chunk entry may cover several spoken words) ----------
const C = (k, parts) => parts.map(([txt, i0, i1]) => [txt, WS(k, i0), WE(k, i1 ?? i0)]);
export const SUBC = [
  C('u1', [['BISA', 2], ['BELI', 3]]), C('u1', [['1', 4], ['AEROX', 5]]), C('u1', [['TIAP', 6]]), C('u1', [['4', 7], ['MENIT!', 8]]),
  C('b2', [['NGACO!', 0]]), C('b2', [['SETAHUN', 1]]), C('b2', [['JADI', 2], ['BERAPA?', 3]]),
  C('u3', [['TEBAK', 0], ['DULU!', 1]]), C('u3', [['TULIS', 2], ['DI', 3]]), C('u3', [['KOMENTAR!', 4]]),
  C('b4', [['KATANYA', 0]]), C('b4', [['GAJINYA...', 1]]), C('b4', [['€208', 2, 4]]), C('b4', [['JUTA', 5], ['EURO', 6]]), C('b4', [['SETAHUN.', 7]]),
  C('u5', [['KALI', 0], ['KURS', 1]]), C('u5', [['HARI', 2], ['INI...', 3]]), C('u5', [['SEKITAR', 4]]), C('u5', [['Rp 4,2', 5, 7]]), C('u5', [['TRILIUN!', 8]]),
  C('b6', [['TERUS?', 0]]),
  C('u7', [['DIBAGI', 0], ['HARGA', 1]]), C('u7', [['AEROX,', 2]]), C('u7', [['Rp 30,7', 3, 6]]), C('u7', [['JUTA...', 7]]), C('u7', [['1', 8], ['AEROX,', 9]]), C('u7', [['TIAP', 10]]),
  C('u7', [['3', 11], ['MENIT', 12]]), C('u7', [['52', 13, 15], ['DETIK!', 16]]),
  C('b8', [['BERARTI', 0]]), C('b8', [['DARI', 1], ['TADI', 2]]), C('b8', [['KITA', 3], ['NGOBROL...', 4]]), C('b8', [['DIA', 5], ['UDAH', 6]]), C('b8', [['DAPET', 7], ['1?!', 8]]),
  C('u9', [['SEJAM?', 0]]), C('u9', [['15', 1, 2], ['MOTOR', 3]]), C('u9', [['LEBIH.', 4]]),
  C('b10', [['SEHARI?!', 0]]), C('u11', [['372!', 0, 4]]),
  C('b12', [['PARKIRNYA', 0]]), C('b12', [['DI', 1], ['MANA', 2]]), C('b12', [['INIII?!', 3]]),
  C('u13', [['SETAHUN?', 0]]), C('u13', [['135', 1, 4], ['RIBU', 5]]), C('u13', [['LEBIH!', 6]]), C('u13', [['28', 7, 9], ['LAPANGAN', 10]]), C('u13', [['BOLA', 11], ['LEBIH,', 12]]),
  C('u13', [['PENUH', 13], ['MOTOR!', 14]]), C('u13', [['DIJEJER', 15], ['DI', 16]]), C('u13', [['JALAN', 17], ['TOL...', 18]]), C('u13', [['LEBIH', 19], ['DARI', 20]]),
  C('u13', [['2', 21], ['KALI', 22]]), C('u13', [['PANJANG', 23]]), C('u13', [['TOL', 24], ['CIPALI!', 25]]),
  C('u14', [['SIUUUU!', 0]]),
  C('b15', [['ITU...', 0]]), C('b15', [['BARU', 1], ['GAJI', 2]]), C('b15', [['POKOK,', 3], ['JANG.', 4]]), C('b15', [['BELUM', 5], ['BONUS...', 6]]),
  C('u16', [['KALAU', 0], ['GAJI', 1]]), C('u16', [['SEHARI', 2], ['RONALDO', 3]]), C('u16', [['BUAT', 4], ['KAMU,', 5]]), C('u16', [['MAU', 6], ['BUAT', 7]]), C('u16', [['APA?', 8]]),
  C('u16', [['A.', 9], ['BAGI', 10]]), C('u16', [['KE', 11], ['OJOL', 12]]), C('u16', [['B.', 13], ['BUKA', 14]]), C('u16', [['DEALER', 15]]), C('u16', [['C.', 16], ['GANTI', 17]]),
  C('u16', [['MOTOR', 18]]), C('u16', [['TIAP', 19], ['HARI', 20]]), C('u16', [['KOMEN!', 21]]),
];

// ---------- shot times (s) ----------
export const SH = { S01: 0, S02: 1.26, S03: 2.64, S04: 4.58, S05: 7.04, S06: 8.41, S07: 10.99, S08: 12.6, S09: 15.19, S10: 16.8, S11: 18.65, S12: 21.55, S13: 23.8,
  S14: 26.1, S15: 27.3, S16: 28.19, S17: 29.07, S18: 31.17, S19: 33.13, S20: 34.0, S21: 36.05, S22: 39.15, S23: 41.0, S24: 43.25, S25: 43.85, S26: 45.45,
  S27: 47.75, S28: 49.44, S29: 52.4, S29b: 55.42, S30: 57.2, END: TOTAL };

// ---------- places (zone K, metres; the forecourt is at y 0.125, the pavement 0.12, the yard 0.11) ----------
const GY = 0.125, PY = 0.12;
const U1 = { x: 0.55, z: 2.35 };                   // Ujang beside the hero bike on the forecourt
const B1 = { x: -1.25, z: 3.7 };                  // where Bos stops (front of the forecourt)
const HERO = { x: -0.35, z: 2.5, ry: -1.55 };     // the hero bike, its face (V headlights) to the street (overhaul: turned to the cover camera)
const BOARD = { x: -3.0, z: 1.2, ry: 0.28 };      // the chalkboard stand (portrait, 1.5 x 1.9 m)
const UB = { x: -1.95, z: 1.8 };                  // Ujang at the board (it is on his screen-left)
const P2 = { x: 6.2, z: 4.75 }, B2 = { x: 9.0, z: 4.7 };   // later: Ujang and Bos on the pavement by the yard gate
const TRUCK_STOP = 2.0;                            // the truck stops in front of the workshop (its tail at x 5.25, the ramp reaches x ~7.7)
const bikeLocal = (x, y, z) => { const c = Math.cos(HERO.ry), s = Math.sin(HERO.ry); return [HERO.x + x * c + z * s, GY + y, HERO.z - x * s + z * c]; };
const MIRROR = bikeLocal(0.22, 1.31, -0.29);       // the bike's mirror nearer the street (the price tag hangs from it)
const BRD = [BOARD.x, 1.57, BOARD.z];              // the board's centre

// ---------- Ujang ----------
const REST = { L: [-114, 382, 10], R: [114, 382, 10] }, HIP = { L: [-128, 445, 6], R: [128, 445, 6] };
const STEP = (t, t0, d = 0.16, h = 30) => (t > t0 && t < t0 + d ? h * Math.sin(Math.PI * (t - t0) / d) : 0);
const blinksU = [0.62, 2.4, 4.4, 6.95, 9.3, 12.2, 15.0, 17.2, 22.4, 26.0, 28.7, 31.9, 34.4, 47.0, 50.2, 53.1, 56.4];
function ujang(t) {
  const id = idle(t, 1.3, 1), sp = speech('uj', t);
  const base = { id: 'ujangR', x: U1.x, z: U1.z, y: GY, face: 0, ex: 'happy', sq: id.sq, capLag: id.capLag, head: id.head * 0.4, blink: blinkAt(t, blinksU), ...sp };
  // S01-S02 hook: beside the bike, left hand presenting it (open palm), right hand pointing down at the sandwich board in front of
  // him; a pat on the bike on "Aerox", a thumbs-up pump on "menit!"
  if (t < SH.S03) {
    const cover = t < 0.05 ? { talk: undefined, mouthOpen: undefined } : {};
    const pat = Math.exp(-Math.pow((t - WS('u1', 5)) / 0.07, 2)), th = sm(WS('u1', 7) - 0.15, WS('u1', 7) + 0.05, t), pump = Math.exp(-Math.pow((t - WS('u1', 8)) / 0.08, 2));
    const L = lerp([-250, 560, 90], [-262, 520, 100], pat), R0 = [150, 470, 240], R1 = [150, 600, 160];
    return { ...base, ...cover, face: 8, headYaw: -8, headNod: 4 - 6 * th, look: [0.05, 0.25 - 0.4 * th], brows: { tilt: -0.2, raise: 0.7 },
      hands: { L, R: lerp(R0, R1, th).map((v, i) => (i === 2 ? v + 30 * pump : v)) }, hand: { L: 'open', R: th > 0.5 ? 'thumb' : 'point' }, handDir: th > 0.5 ? { L: 196 } : { L: 196, R: 70 },
      sq: id.sq + 0.04 * pump - 0.02 * pat, crouch: 6 * pat - 6 * pump, cheatB: 0.5 };
  }
  // S03 Bos walks in: Ujang turns his head to him, grin holding
  if (t < SH.S04) { const look = sm(2.7, 3.05, t);
    return { ...base, face: 8, headYaw: -55 * look, cheat: 0.35, hands: { L: lerp([-250, 560, 90], REST.L, sm(2.7, 3.0, t)), R: lerp([150, 600, 160], REST.R, sm(2.7, 3.0, t)) }, hand: { L: 'open', R: 'mitten' }, mouth: 'grin', look: [-0.6 * look, 0] }; }
  // S04 CTA to us: a finger up on "Tebak dulu!", then on "Tulis di komentar" a point down-right, at the phone's comment button
  if (t < SH.S05) { const up = sm(4.53, 4.73, t), poke = sm(WS('u3', 2) - 0.12, WS('u3', 2) + 0.05, t), jab = Math.exp(-Math.pow((t - WS('u3', 4)) / 0.08, 2));
    const R = poke > 0 ? lerp([150, 800, 70], [250 + 18 * jab, 465 - 12 * jab, 80], poke) : lerp(REST.R, [150, 800, 70], up);
    return { ...base, face: 0, cheatB: 0.7, cheat: 0.6, hands: { L: lerp(REST.L, HIP.L, sm(4.53, 4.78, t)), R }, hand: { L: 'fist', R: 'point' }, handDir: poke < 0.5 ? { R: -86 } : { R: 38 },
      brows: { tilt: -0.3, raise: 0.7 }, headNod: -4 + 4 * poke, look: [0, -0.1] }; }
  // S05-S06 listening to Bos read the paper: arms folded, eyebrow up
  if (t < SH.S07) return { ...base, face: -35, cheat: 0.35, hands: { L: [60, 520, 70], R: [-60, 535, 76] }, hand: { L: 'fist', R: 'fist' }, ex: 'neutral', eyes: 'dot', mouth: 'flat', brows: { tilt: 0.2, raise: 0.5, one: 0.8 }, headYaw: -25, look: [-0.5, 0] };
  // S07-S08 the calculator: out of the pocket, held at the chest, a finger tapping; the face drops on "triliun!"
  if (t < SH.S09) { const out = sm(11.0, 11.35, t), taps = Math.abs(Math.sin(2 * Math.PI * 4.2 * (t - 11.4))) * (t > 11.4 && t < 13.9 ? 1 : 0), shock = sm(14.45, 14.6, t);
    return { ...base, face: 0, cheatB: 0.8, hands: { R: lerp([122, 450, -60], [60, 470, 160], out), L: lerp(REST.L, [-30, 520 + 14 * taps, 175], out) }, hand: { R: 'grip', L: 'point' }, handDir: { L: -40 },
      ex: shock > 0.5 ? 'shock' : 'talk', eyes: shock > 0.5 ? 'wide' : 'dot', headNod: 12 - 10 * shock, look: [0, 0.5 - 0.6 * shock], sweat: shock > 0.5, sq: id.sq + 0.03 * shock }; }
  // S09-S10 to the bike: turns to it (it is on his left), points at the price tag hanging from its mirror, flicks it on "tiga puluh"
  if (t < SH.S11) { const turn = sm(15.6, 16.0, t), reach = sm(16.3, 16.75, t), flick = Math.exp(-Math.pow((t - WS('u7', 3)) / 0.06, 2));
    return { ...base, face: lerp(0, -80, turn), cheat: 0.45, cheatB: 0.2, hands: { R: REST.R, L: lerp(REST.L, [-200, 700, 140 + 40 * flick], reach) }, hand: { L: 'point' }, ex: 'talk', look: [-0.5, -0.2] }; }
  // S11 at the chalkboard (on his screen-left): finishing the sum with chalk, a tap on the circled result; turns to us on "detik!"
  if (t < SH.S12) { const wr = Math.sin(2 * Math.PI * 3.1 * (t - 18.7)) * (t < 20.9 ? 1 : 0), tap = Math.exp(-Math.pow((t - WS('u7', 16)) / 0.08, 2)), toUs = sm(20.9, 21.25, t);
    const LB = [-250 + 25 * wr, 640 + 18 * Math.cos(2 * Math.PI * 3.1 * (t - 18.7)), -20];
    return { ...base, x: UB.x, z: UB.z, face: lerp(-75, -20, toUs), cheat: 0.55, cheatB: 0.15, hands: { R: HIP.R, L: lerp(LB, [-150, 560, 120], toUs).map((v, i) => (i === 2 ? v + 50 * tap : v)) }, hand: { R: 'fist', L: toUs > 0.5 ? 'thumb' : 'grip' },
      tool: toUs < 0.5 ? 'chalk' : undefined, toolHand: 'L', toolRel: Math.PI / 2, ex: 'happy', eyes: toUs > 0.5 ? 'happy' : 'dot', look: [-0.5 * (1 - toUs), -0.2] }; }
  // S12-S13 the horn, the truck: Ujang turns to the street, grinning, arms open "here it is"
  if (t < SH.S14) { const turn = sm(23.85, 24.2, t), open = sm(24.4, 24.7, t);
    return { ...base, face: lerp(-20, 150, turn), cheat: 0.5, cheatB: 0.25, hands: { L: lerp(REST.L, [-220, 560, 80], open), R: lerp(REST.R, [220, 560, 80], open) }, hand: { L: open > 0.5 ? 'open' : 'mitten', R: open > 0.5 ? 'open' : 'mitten' },
      handDir: open > 0.5 ? { L: 200, R: -20 } : undefined, ex: 'happy', look: [0.4, 0] }; }
  // S15 the first fifteen in a row: Ujang at the near end of the row, counting along it with a pointing hand
  if (t < SH.S16) { const sw = Math.sin(2 * Math.PI * 1.6 * (t - 27.3));
    return { ...base, x: 15.9, z: 4.2, y: 0.11, face: -20, cheat: 0.55, hands: { R: HIP.R, L: [-200 - 40 * sw, 600, 120] }, hand: { R: 'fist', L: 'point' }, ex: 'happy', headYaw: -25 + 15 * sw, look: [-0.4, 0.1] }; }
  // S17-S18 the yard fills: arms out, then hands on the head laughing
  if (t < SH.S19) { const k = sm(29.1, 29.5, t);
    return { ...base, x: P2.x, z: P2.z, y: PY, face: 180, cheatB: 0.2, hands: { L: lerp(REST.L, [-260, 640, 40], k), R: lerp(REST.R, [260, 640, 40], k) }, hand: { L: 'open', R: 'open' }, ex: 'laugh' }; }
  // S19 "Setahun?": smug, a slow turn of the head up to us, one brow up
  if (t < SH.S20) { const k = sm(33.1, 33.5, t);
    return { ...base, x: P2.x, z: P2.z, y: PY, face: 10, cheatB: 0.5, hands: { L: HIP.L, R: lerp(HIP.R, [110, 660, 130], k) }, hand: { L: 'fist', R: 'point' }, handDir: { R: -80 }, ex: 'smug', brows: { tilt: 0.1, raise: 0.4, one: 0.9 }, headNod: -6 * k, look: [0, -0.3] }; }
  if (t < SH.S24) return null;   // pitches, toll road
  // S25 SIUU: back to us, a crouch, the jump with a half turn in the air, landing square to us, legs apart, arms out and down, the shout
  if (t < SH.S26 + 0.01) {
    const T0 = 44.0, hp = hop(t, T0, { pre: 0.14, dur: 0.46, h: 0.55 }), spin = clamp((t - T0) / 0.42), land = t >= T0 + 0.46, sh = sm(T0 + 0.46, T0 + 0.6, t);
    const face = 180 - 180 * E.io(spin), POSE = { L: [-250, 330, 70], R: [250, 330, 70] };
    return { ...base, x: P2.x, z: P2.z, y: PY + hp.y, gy: PY, face, cheatB: 0, cheat: 0, sq: hp.sq, crouch: (hp.crouch || 0) + 30 * sh, ex: land ? 'laugh' : 'happy',
      hands: land ? { L: lerp([-150, 700, 40], POSE.L, sh), R: lerp([150, 700, 40], POSE.R, sh) } : { L: lerp(REST.L, [-150, 760, 40], clamp((t - T0 + 0.1) / 0.2)), R: lerp(REST.R, [150, 760, 40], clamp((t - T0 + 0.1) / 0.2)) },
      hand: { L: 'open', R: 'open' }, handDir: land ? { L: 210, R: -30 } : undefined, feet: land ? { L: [-70 * sh, 0, 10, 0], R: [70 * sh, 0, 10, 0] } : hp.air ? { L: [-10, 40, 20, 0.3], R: [10, 70, -20, -0.3] } : undefined,
      headNod: land ? -14 * sh : 0, mouth: land ? 'O2' : undefined, ...(land ? {} : { talk: undefined }) };
  }
  // S27 frozen in the pose; "belum bonus..." drains the grin: jaw drops, arms sink
  if (t < SH.S28) { const drop = sm(48.2, 48.9, t);
    return { ...base, x: P2.x, z: P2.z, y: PY, face: 0, crouch: 30 * (1 - drop), hands: { L: lerp([-250, 330, 70], [-150, 300, 30], drop), R: lerp([250, 330, 70], [150, 300, 30], drop) }, hand: { L: 'open', R: 'open' },
      handDir: { L: 210 + 30 * drop, R: -30 - 30 * drop }, ex: drop > 0.5 ? 'shock' : 'laugh', eyes: drop > 0.5 ? 'wide' : 'happy', mouth: drop > 0.5 ? 'O2' : 'laugh', sweat: drop > 0.5, feet: { L: [-70, 0, 10, 0], R: [70, 0, 10, 0] } }; }
  // S28-S30 the poll at the chalkboard (on his screen-left): his left hand taps each option as he says it; on "Komen!" he points down-right
  const hi = t < WS('u16', 9) ? -1 : t < WS('u16', 13) ? 0 : t < WS('u16', 16) ? 1 : 2, yOpt = [700, 545, 385][Math.max(0, hi)];
  const tapT = [WS('u16', 9), WS('u16', 13), WS('u16', 16)], tap = tapT.reduce((m, x) => m + Math.exp(-Math.pow((t - x - 0.05) / 0.07, 2)), 0);
  const poke = sm(WS('u16', 21) - 0.25, WS('u16', 21), t);
  const L = poke > 0 ? lerp([-250, yOpt, -10], HIP.L, poke) : hi < 0 ? lerp(REST.L, [-230, 760, 40], sm(49.5, 49.9, t)) : [-255 - 10 * tap, yOpt, -10];
  const R = poke > 0 ? lerp(HIP.R, [255, 470, 80], poke) : HIP.R;   // "Komen!": points down-right, at the phone's comment button
  return { ...base, x: UB.x, z: UB.z, face: poke > 0 ? 0 : -25, cheat: 0.6, cheatB: 0.4 + 0.4 * poke, hands: { L, R }, hand: { L: poke > 0.3 ? 'fist' : 'point', R: poke > 0.3 ? 'point' : 'fist' }, handDir: poke >= 0.3 ? { R: 38 } : hi >= 0 ? { L: 182 } : undefined,
    ex: 'happy', brows: { tilt: -0.2, raise: 0.6 }, look: [-0.3 + 0.3 * poke, 0], headNod: -3 * poke };
}

// ---------- Bos ----------
const blinksB = [3.5, 6.2, 9.9, 13.1, 16.4, 22.0, 28.8, 32.4, 46.9];
const BWALK = { from: { x: -4.7, z: 3.9 }, v: 1.4, t0: 1.1, stride: 0.42 };
function bos(t) {
  if (t < BWALK.t0) return null;
  const id = idle(t, 0.4, 1), sp = speech('bos', t);
  const base = { id: 'bosR', x: B1.x, z: B1.z, y: GY, face: hd(B1, U1), ex: 'smug', sq: id.sq, head: id.head * 0.3, blink: blinkAt(t, blinksB), cheatB: 0.35, ...sp };
  // S02-S03 walks in along the front of the forecourt, newspaper under his arm; stops; "Ngaco!" with a flick of the hand and a head shake;
  // "Setahun jadi berapa?" hands on hips, head cocked
  if (t < SH.S04) {
    const L = Math.hypot(B1.x - BWALK.from.x, B1.z - BWALK.from.z), tEnd = BWALK.t0 + L / BWALK.v, d = clamp((t - BWALK.t0) * BWALK.v, 0, L), wk = 1 - sm(tEnd - 0.2, tEnd + 0.1, t);
    const w = walk3(d, BOS, { stride: BWALK.stride, end: L, lift: 40 }), x = lerp(BWALK.from.x, B1.x, d / L), z = lerp(BWALK.from.z, B1.z, d / L);
    const flick = sm(WS('b2', 0) - 0.1, WS('b2', 0) + 0.1, t) * (1 - sm(WS('b2', 0) + 0.5, WS('b2', 0) + 0.7, t)), hips = sm(WS('b2', 1) - 0.2, WS('b2', 1), t);
    const shake = 10 * Math.sin(2 * Math.PI * 3 * (t - WS('b2', 0))) * flick;
    return { ...base, x, z, face: lerp(90, hd(B1, U1), 1 - wk), feet: wk > 0.01 ? w.feet : undefined, crouch: w.crouch * wk * 0.8, cheat: 0.85, cheatB: 0.7,
      hands: hips > 0 ? { L: lerp([-90, 470, -40], [-130, 430, 6], hips), R: lerp([170, 640, 110], [130, 430, 6], hips) } : { L: [-90, 470, -40], R: flick > 0 ? lerp(w.hands.R, [170, 640, 110], flick) : w.hands.R },
      hand: { L: 'fist', R: hips > 0.5 ? 'fist' : flick > 0.3 ? 'open' : 'mitten' }, handDir: flick > 0.3 && hips < 0.5 ? { R: -40 + 30 * Math.sin(2 * Math.PI * 4 * t) } : undefined,
      headAdd: shake, head: -8 * hips + id.head * 0.3, eyes: 'half', brows: { tilt: 0.25, raise: 0.35, one: hips }, look: [0.6, -0.1], ex: 'smug' };
  }
  // S04 while Ujang talks to us: hands on hips, waiting
  if (t < SH.S05) return { ...base, cheat: 0.85, cheatB: 0.7, hands: { L: [-130, 430, 6], R: [130, 430, 6] }, hand: { L: 'fist', R: 'fist' }, eyes: 'half', head: -6, look: [0.6, 0] };
  // S05-S06 the newspaper: unfolds it, holds it up to us at chest height (his eyes over it); taps on the number
  if (t < SH.S07) { const up = sm(7.1, 7.5, t), tap = [WS('b4', 2), WS('b4', 4), WS('b4', 5)].reduce((m, x) => m + Math.exp(-Math.pow((t - x) / 0.06, 2)), 0);
    const y = lerp(480, 545, sm(8.3, 8.6, t)) + 12 * tap;
    return { ...base, face: 15, cheat: 0.75, cheatB: 0.75, hands: { L: lerp([-90, 470, -40], [-150, y, 150], up), R: lerp([60, 430, 60], [150, y, 150], up) }, hand: { L: 'grip', R: 'grip' }, eyes: 'half', ex: 'smug', headNod: 6 * sm(8.3, 8.6, t), look: [0, 0.2] }; }
  // S07-S08 watching the calculator, unimpressed; S09 "Terus?" arms folded, a foot tapping (cheated to us so the face reads)
  if (t < SH.S11) { const tapF = t > 15.0 ? STEP(t % 0.32 + 15.0, 15.0, 0.16, 22) : 0;
    return { ...base, face: hd(B1, U1) - 10, cheat: 0.8, cheatB: 0.6, hands: { L: [70, 522, 64], R: [-70, 538, 70] }, hand: { L: 'fist', R: 'fist' }, eyes: 'half', ex: t > 15.1 ? 'angry' : 'smug', brows: t > 15.1 ? { tilt: 0.6, raise: 0 } : undefined,
      feet: { L: [-6, 0, 22, 0], R: [6, tapF, -22, 0] }, head: t > 15.1 ? -5 : 0, look: [0.5, 0] }; }
  // S11-S12 checking his watch: the left wrist up, looks at it... then up at us
  if (t < SH.S13) { const up = sm(21.6, 21.95, t), look = sm(23.0, 23.3, t);
    return { ...base, face: 20, cheat: 0.6, cheatB: 0.6, hands: { L: lerp([70, 522, 64], [10, 600, 170], up), R: lerp([-70, 538, 70], [-110, 420, 20], up) }, hand: { L: 'fist', R: 'mitten' },
      headNod: 18 * up * (1 - look) - 4 * look, look: [0.1, 0.6 * up * (1 - look)], ex: look > 0.5 ? 'shock' : 'neutral', eyes: look > 0.5 ? 'wide' : 'dot', mouth: look > 0.5 ? undefined : 'flat' }; }
  // S13 the horn: a jolt, a gasp; he turns to the street and points at the truck, face cheated to us: "dia udah dapet satu?!"
  if (t < SH.S14) { const jolt = Math.exp(-Math.pow((t - 23.95) / 0.07, 2)), turn = sm(24.0, 24.35, t), pt = sm(24.35, 24.6, t);
    return { ...base, face: lerp(20, 140, turn), cheat: 0.75, cheatB: 0.35, hands: { L: lerp([10, 600, 170], [-100, 560, 60], turn), R: lerp([-110, 420, 20], [260, 720, 60], pt) }, hand: { L: 'open', R: 'point' },
      ex: 'shock', sweat: true, sq: id.sq + 0.06 * jolt, crouch: 18 * jolt, headNod: -8 }; }
  // S16 "Sehari?!": at the yard gate, eyes wide, hands to his cheeks
  if (t < SH.S17) {   // R8: the surprise grows in stages on the parametric face: eyes first, brows, then the jaw; shoulders up, one higher
    const r = t - 28.1, P = perform(r, [
      { t: 0, pose: { fx: { open: 0.75, pupil: 0.8, browRaise: 0.6, browTilt: -0.2, mouthOpen: 0.3, mouthWide: 0.4, smile: 0 }, hands: { L: REST.L, R: REST.R }, shrug: 0, crouch: 8 } },
      { t: 0.1, pose: { fx: { open: 1.32, pupil: 0.42 }, crouch: -10, shrug: 40, shrugTilt: 0.35 }, speed: 1.6, antic: 0 },
      { t: 0.17, pose: { fx: { browRaise: 1.6, browTilt: -0.5, mouthOpen: 0.6 } }, speed: 1.6 },
      { t: 0.24, pose: { hands: { L: [-128, 690, 120], R: [112, 735, 118] }, fx: { mouthOpen: 1.15, mouthWide: 0.55 } }, speed: 1.4 },
    ], {});
    const hit = sm(28.18, 28.32, t);   // R10: the recoil (rig C): spine bows back, pelvis tucks, the right foot steps back
    return { ...base, rig: 'C', x: B2.x, z: B2.z, y: PY, face: -20, cheatB: 0.6, cheat: 0.8, ...P, hand: { L: 'open', R: 'open' }, handDir: { L: -64, R: -116 }, sweat: true, sq: id.sq + 0.04 * sm(28.2, 28.35, t),
      hips: 7, hipShift: 10 - 14 * hit, head: 9, headNod: -5 - 6 * hit, lean: -2 - 5 * hit, torso: -2 - 4 * hit, spine: -26 * hit, pelvis: -5 * hit, feet: { L: [-8, 0, 10, 0], R: [22, 18 * hit * (1 - hit), -48 * hit, 0.2 * hit] } };
    }
  // S17-S18 panic: runs on the spot among the bikes, hands on his head, turning left and right: "Parkirnya di mana iniii?!"
  if (t < SH.S19) { const run = walk3((t - 29.0) * 2.2, BOS, { stride: 0.3, lift: 55 }), look = Math.sin(2 * Math.PI * 1.1 * (t - 31.2));
    return { ...base, x: B2.x, z: B2.z, y: PY, face: 30 * look, cheatB: 0.4, cheat: 0.6, feet: run.feet, crouch: run.crouch, hands: { L: [-115, 830, 30], R: [115, 830, 30] }, hand: { L: 'open', R: 'open' }, handDir: { L: -60, R: -120 },
      ex: 'scared', sweat: true, headAdd: 14 * look, sq: run.sq }; }
  if (t < SH.S24) return null;
  // S24 faints: goes stiff, tips over sideways like a plank (pivot at his feet), a bounce on the ground
  if (t < SH.S25) { const f = clamp((t - 43.32) / 0.32), fall = f * f, land = t - 43.64, bounce = land > 0 ? 6 * Math.exp(-land * 9) * Math.abs(Math.sin(land * 22)) : 0;
    return { ...base, x: B2.x, z: B2.z, y: PY, face: 0, cheatB: 1, cheat: 1, roll: 88 * fall - bounce, ex: 'tired', eyes: 'closed', mouth: 'O2', hands: { L: [-80, 360, 10], R: [80, 360, 10] }, hand: { L: 'mitten', R: 'mitten' } }; }
  // S25-S26 lying there; lifts his head and one finger weakly: "Itu... baru gaji pokok, Jang. Belum bonus..."
  const lift = sm(45.5, 45.9, t);
  return { ...base, x: B2.x, z: B2.z, y: PY, face: 0, cheatB: 1, cheat: 1, roll: 88, head: -28 * lift, headY: -10 * lift, ex: 'tired', eyes: t < 45.5 ? 'closed' : 'half', sweat: true,
    hands: { L: lerp([-80, 360, 10], [-235, 640, 60], lift), R: [80, 360, 10] }, hand: { L: lift > 0.4 ? 'point' : 'mitten', R: 'mitten' }, handDir: { L: 180 } };
}

// ---------- shots: every one moves ----------
const truckAt = (t) => { const T0 = 23.82, T1 = 24.9; if (t < T0) return 70; const k = clamp((t - T0) / (T1 - T0)), e = 1 - Math.pow(1 - k, 2.2); return lerp(60, TRUCK_STOP, e) + (t > T1 ? 0.06 * Math.exp(-(t - T1) * 8) * Math.sin((t - T1) * 30) : 0); };
const rampK = (t) => sm(26.1, 26.5, t);
function rollBike(t) {   // the first bike rolls down the ramp, then a little way along the street
  const r0 = 26.45, x0 = TRUCK_STOP + 3.25, ang = Math.asin(1.12 / 2.7), L = 2.7; if (t < r0) return { x: x0 - 1.3, y: 1.2, z: 9.3, ry: 0, roll: 0, pitch: 0 };
  const d = Math.min(L + 2.2, 2.6 * (t - r0) * (t - r0) * 1.6 + 0.8 * (t - r0)); if (d < L) return { x: x0 + d * Math.cos(ang), y: 1.15 - d * Math.sin(ang), z: 9.3, ry: 0, roll: d, pitch: -ang };
  return { x: x0 + L * Math.cos(ang) + (d - L), y: 0, z: 9.3, ry: 0, roll: d, pitch: -ang * Math.exp(-(d - L) * 6) };
};
const YARD_T = (t) => (t < SH.S15 ? 0 : t < SH.S17 ? clamp(1 + 14 * (t - SH.S15) / 0.7, 1, 15) : t < SH.S17 + 0.05 ? 15 : Math.round(lerp(15, 372, E.io(clamp((t - 29.1) / 1.7)))));
export function buildShots() {
  const scene = (t, o = {}) => {
    const yard = YARD_T(t), over = t >= SH.S18 ? 130 : 0;
    const truck = t >= 23.8 && t < SH.S18 ? { x: truckAt(t), ramp: rampK(t), load: t > 26.4 ? 5 : 6 } : null;
    return { set: 'bengkel', sun: [-45, 55, 52], actors: [ujang(t), bos(t)].filter(Boolean), yard, over, truck, rollBike: t > 26.0 && t < SH.S15 ? rollBike(t) : null,
      board: t < SH.S28 ? { page: 'calc', k: t < 15.2 ? 0 : t < SH.S11 ? 0.71 : clamp(0.71 + 0.29 * (t - 18.7) / 2.3) } : { page: 'poll', hi: t < WS('u16', 9) ? -1 : t < WS('u16', 13) ? 0 : t < WS('u16', 16) ? 1 : 2 },
      clock: 16 * 60 + 20 + (t > 21.5 ? clamp((t - 22.4) / 1.2) * 4 : 0), hero: { x: HERO.x, z: HERO.z, ry: HERO.ry }, ...o };
  };
  const kick = (t0, amp) => ({ f: Math.round(t0 * 30), amp });
  const P = (a, y) => [a.x, y, a.z];
  // overhaul P1: every cut names its lighting preset (gf/lights.js); a shot may still override it with its own `light`
  const LIGHT = { S01: 'cover', S02: 'product', S03: 'workshop', S04: 'closeup', S05: 'workshop', S06: 'closeup', S07: 'closeup', S08: 'product', S09: 'workshop',
    S10: 'product', S11: 'workshop', S12: 'closeup', S13: 'dealer', S14: 'product', S15: 'dealer', S16: 'closeup', S17: 'aerial', S18: 'comedy', S19: 'closeup',
    S20: 'aerial', S21: 'aerial', S22: 'highway', S23: 'highway', S24: 'comedy', S25: 'comedy', S26: 'comedy', S27: 'closeup', S28: 'workshop', S29: 'workshop',
    S29b: 'comedy', S30: 'closeup' };
  const S = (id, fn, su) => ({ id, dur: SH[Object.keys(SH)[Object.keys(SH).indexOf(id) + 1]] - SH[id], fn: (u, lf, t) => ({ light: LIGHT[id], ...fn(u, lf, t) }), su });   // su: storyboard still position in the cut (default the middle)
  return [
    // S01 COVER (frame 0): low, in front: the sandwich board with the hook in the foreground, Ujang behind it beside the bike (its V
    //     headlights to us), presenting the bike and pointing at the board; a slow push in
    //     overhaul (golden master A): the camera rises to 1.5 m and looks down a little, so the frame stacks in three layers:
    //     the hook board low in front, the hero bike (front three-quarter, V headlights) and Ujang above it, the workshop behind;
    //     less ceiling and dead floor, Ujang visible down past the waist
    S('S01', (u, lf, t) => { const k = E.io(u); return { ...scene(t), mb: 0, ov: { noSub: t < 1.2 }, cam: cam(lerp([1.6, 1.5, 6.6], [1.45, 1.46, 6.35], k), lerp([-0.1, 0.75, 2.5], [-0.15, 0.75, 2.5], k), 44), dof: { cinf: 2, focus: 3.9 }, shadow: { ext: 6 } }; }),
    // S02 lower and to the left, a little orbit: the bike's face, the pat on it, the thumbs-up
    S('S02', (u, lf, t) => { const k = E.io(u); return { ...scene(t), mb: 0.4, cam: cam(lerp([-1.6, 1.36, 6.15], [-1.2, 1.34, 5.85], k), [0.1, 0.63, 2.45], 48), dof: { cinf: 6 }, shadow: { ext: 6 } }; }),
    // S03 Bos walks in along the front: from the street, a pan with him to Ujang behind
    S('S03', (u, lf, t) => { const k = E.io(u); return { ...scene(t), mb: 0.4, cam: cam(lerp([-2.6, 1.3, 7.2], [-2.2, 1.3, 7.0], k), lerp([-2.75, 0.66, 3.85], [-0.4, 0.62, 3.1], E.out(clamp(u * 1.4))), 49), dof: { cinf: 4 }, shadow: { ext: 7 } }; }),
    // S04 CTA: Ujang to us, a push in from medium to close (from the right of the sandwich board)
    S('S04', (u, lf, t) => { const k = E.io(u); return { ...scene(t), mb: 0.4, cam: cam(lerp([1.95, 1.25, 4.75], [1.7, 1.27, 4.15], k), [0.78, 1.2, 2.3], 38), dof: { cinf: 9 }, shadow: { ext: 5 } }; }),
    // S05 Bos opens the paper: medium, a slight arc
    S('S05', (u, lf, t) => { const k = E.io(u); return { ...scene(t), mb: 0.4, cam: cam(lerp([-1.7, 1.25, 6.4], [-1.4, 1.22, 6.1], k), [-1.25, 1.13, 3.7], 39), dof: { cinf: 7 }, shadow: { ext: 5 },
      props: { koran: { on: 'bosR', at: [300, 975 - lerp(480, 545, sm(8.3, 8.6, t)) - 8], s: lerp(0.45, 1, sm(7.1, 7.5, t)), off: [0, 0, 0.05], pitch: -0.05 } } }; }),
    // S06 insert: the paper close (headline readable), his eyes over it; a slow push
    S('S06', (u, lf, t) => { const k = E.io(u), tap = [WS('b4', 2), WS('b4', 4), WS('b4', 5)].reduce((m, x) => m + Math.exp(-Math.pow((t - x) / 0.06, 2)), 0);
      return { ...scene(t), mb: 0.3, cam: cam(lerp([-1.18, 1.24, 5.92], [-1.2, 1.23, 5.67], k), [-1.25, 1.175, 3.7], 34), dof: { cinf: 6 }, shadow: { ext: 4 },
        props: { koran: { on: 'bosR', at: [300, 975 - 545 - 12 * tap - 8], s: 1, off: [0, 0, 0.05], pitch: -0.05 } } }; }),
    // S07 Ujang pulls out the calculator: medium close, from the right
    S('S07', (u, lf, t) => { const k = E.io(u); return { ...scene(t), mb: 0.4, cam: cam(lerp([1.95, 1.2, 4.7], [1.75, 1.2, 4.4], k), [0.62, 1.1, 2.3], 36), dof: { cinf: 8 }, shadow: { ext: 5 },
      props: { calc: { on: 'ujangR', at: [300 + 60, 975 - 470 - 30], s: 1.6 * sm(11.05, 11.35, t), off: [0, 0, 0.06], txt: '20.036,67' } } }; }),
    // S08 insert: the calculator's display: the sum ticks over to 4.167.627.360.000 on "empat koma dua triliun"; his face behind, soft
    S('S08', (u, lf, t) => { const k = E.io(u), txt = t < 13.25 ? '208.000.000' : t < 13.5 ? '× 20.036,67' : t < 13.9 ? '=' : '4.167.627.360.000';
      return { ...scene(t), mb: 0, cam: cam(lerp([U1.x + 0.22, 1.32, U1.z + 1.15], [U1.x + 0.2, 1.3, U1.z + 1.0], k), [U1.x + 0.12, 0.99, U1.z], 25), dof: { cinf: 12, focus: 0.95 }, shadow: { ext: 3 }, kick: kick(13.92, 0.012),
        props: { calc: { on: 'ujangR', at: [300 + 60, 975 - 470 - 30], s: 1.6, off: [0, 0, 0.06], txt } } }; }, 0.75),
    // S09 Bos "Terus?" in front, arms folded; behind him Ujang turns to the bike
    S('S09', (u, lf, t) => { const k = E.io(u); return { ...scene(t), mb: 0.4, cam: cam(lerp([-3.55, 1.46, 7.3], [-3.25, 1.44, 7.1], k), [-0.25, 0.45, 3.0], 44), dof: { cinf: 6 }, shadow: { ext: 6 } }; }),
    // S10 insert: the price tag swinging from the mirror, flicked: "Rp 30,7 JT"
    S('S10', (u, lf, t) => { const k = E.io(u), fl = t - WS('u7', 3), sw = fl > 0 ? 0.5 * Math.exp(-fl * 2.6) * Math.sin(fl * 9) : 0.04 * Math.sin(t * 2);
      const tagP = [MIRROR[0], MIRROR[1] - 0.08, MIRROR[2]];
      return { ...scene(t), mb: 0, cam: cam(lerp([MIRROR[0] - 0.12, MIRROR[1] - 0.05, MIRROR[2] + 1.35], [MIRROR[0] - 0.15, MIRROR[1] - 0.06, MIRROR[2] + 1.15], k), [MIRROR[0], MIRROR[1] - 0.17, MIRROR[2]], 34), dof: { cinf: 8, focus: 1.2 }, shadow: { ext: 3 },
        fx: [{ key: 'tag', kind: 'tag', p: tagP, size: 0.36, aspect: 0.5, s: 1, roll: sw, txt: 'Rp 30,7 JT|OTR JAKARTA' }] }; }),
    // S11 the chalkboard: the sum is finished, the result circled, a tap; a slow arc (Ujang at its right edge)
    S('S11', (u, lf, t) => { const k = E.io(u); return { ...scene(t), mb: 0.4, ov: { noSub: true }, cam: cam(lerp([-2.3, 1.55, 5.85], [-2.05, 1.57, 5.65], k), [-2.7, 1.72, 1.4], 48), dof: { cinf: 3 }, shadow: { ext: 6 } }; }, 0.9),
    // S12 Bos checks his watch: medium close, a push
    S('S12', (u, lf, t) => { const k = E.io(u); return { ...scene(t), mb: 0.4, cam: cam(lerp([-0.95, 1.32, 5.9], [-1.05, 1.32, 5.45], k), [-1.25, 1.18, 3.7], 34), dof: { cinf: 8 }, shadow: { ext: 5 } }; }),
    // S13 the horn: from behind Bos on the forecourt, the truck pulls up in the street; he turns and points
    S('S13', (u, lf, t) => { const k = E.io(u); return { ...scene(t), mb: 0.5, cam: cam(lerp([-3.7, 1.5, 1.6], [-3.5, 1.55, 1.85], k), lerp([1.95, 0.0, 7.45], [2.45, 0.1, 7.85], k), 48), dof: { cinf: 3 }, shadow: { ext: 12, c: [0, 6] }, kick: kick(23.95, 0.015) }; }),
    // S14 low at the end of the ramp: the first bike rolls down it toward us ("Sejam?")
    S('S14', (u, lf, t) => { const k = E.io(u); return { ...scene(t), mb: 0.4, cam: cam(lerp([10.2, 0.55, 11.4], [9.6, 0.6, 11.0], k), [6.3, 0.9, 9.3], 44), dof: { cinf: 4 }, shadow: { ext: 10, c: [7, 9] } }; }),
    // S15 the yard: fifteen bikes appear one by one along the front row while Ujang counts them
    //     overhaul (golden master B): low (0.95 m) and close at a 3/4 down the row, ~37 mm: the row recedes in strong perspective
    //     to the left, Ujang large on the right third with his whole body above the subtitle band, a slow dolly in
    S('S15', (u, lf, t) => { const k = E.io(u); return { ...scene(t), mb: 0.4, cam: cam(lerp([18.65, 0.86, 6.45], [18.4, 0.87, 6.25], k), [12.62, 0.74, 3.0], 47), dof: { cinf: 3.5 }, shadow: { ext: 14, c: [14, 2] },
      sub: { y: 470, x: 300, k: 0.82 } }; }),   // R8: Ujang near and large on the right, the row runs away on the left; the words sit in the sky (adaptive subtitle)
    // S16 Bos at the gate: "Sehari?!" close
    //     overhaul (golden master C): a longer lens (~78 mm) from further back: flatter, more flattering on the face, the background
    //     compressed behind him; Bos a little right of centre; less blur (the background stays readable)
    // R10 golden master C: surprise told by the BODY and the frame, not a bigger face: a medium shot from a little below
    // (he towers in his own shock), the whole recoil reads (spine bowed back, a foot stepping back, hands flying to his
    // cheeks), the yard of bikes behind him (the cause) stays readable as the second focal point; a slow push-in after the hit
    // R11 golden master C: back toward the R9 punch (face and hands big, eye level) but keeping R10's readable recoil and the
    // yard behind him: a medium close-up (head, hands, chest), the camera holds still for the hit, then creeps in after it
    S('S16', (u, lf, t) => { const k = E.io(clamp((t - 28.45) / 0.6)); return { ...scene(t), mb: 0.3, cam: cam(lerp([9.36, 1.16, 7.75], [9.3, 1.18, 7.4], k), [8.95, 1.32, 4.7], 29), dof: { cinf: 5, cmax: 26 }, shadow: { ext: 5, c: [9, 4] } }; }),
    // S17 the yard fills to 372: a crane up and back over it
    S('S17', (u, lf, t) => { const k = E.io(u); return { ...scene(t), mb: 0.2, cam: cam(lerp([33.5, 9.0, 11.0], [35.0, 16.0, 14.0], k), lerp([16.0, 0.5, -7.0], [15.0, 0.0, -9.0], k), 46), dof: { cinf: 0 }, shadow: { ext: 30, c: [16, -8] } }; }),
    // S18 Bos panics among the bikes on the pavement: handheld
    S('S18', (u, lf, t) => { const k = E.io(u); return { ...scene(t), mb: 0.4, cam: cam(lerp([10.8, 1.62, 8.4], [10.45, 1.58, 8.2], k), [9.0, 0.82, 4.7], 50), dof: { cinf: 5 }, shadow: { ext: 9, c: [9, 4] } }; }),   // R11: no handheld shake: the panic is in his body
    // S19 "Setahun?": Ujang, smug, a push in
    S('S19', (u, lf, t) => { const k = E.io(u); return { ...scene(t), mb: 0.3, cam: cam(lerp([6.75, 1.2, 7.0], [6.7, 1.22, 6.6], k), [6.2, 1.15, 4.75], 36), dof: { cinf: 8 }, shadow: { ext: 5, c: [6, 4] } }; }),
    // S20 the camera rises straight out of the street, high over the full yard and the town
    S('S20', (u, lf, t) => { const k = E.out(u); return { ...scene(t), mb: 0, cam: cam(lerp([7.0, 4.0, 12.0], [30.0, 75.0, 62.0], k), lerp([12.0, 0.5, -4.5], [20.0, 0.0, -21.0], k), 46), dof: { cinf: 0 }, shadow: { ext: 70, c: [16, -10] } }; }),
    // S21 the pitch grid from the sky: the carpets of bikes fill pitch after pitch, numbered 1..29 (28.5 full)
    S('S21', (u, lf, t) => { const G = WK.G, r = t - 36.05, f = clamp((r - 0.55) / 2.4), k = E.io(clamp((r - 0.35) / 2.6)), P1 = [G[0] - 160, 0, G[2] - 292.5];
      // R11: progressive scale: ONE recognisable pitch first (low and oblique: lines, goals, the carpet of bikes rolling in), then the
      // camera cranes up and back while the rest fill in order, so the count builds instead of a spreadsheet appearing at once
      return { ...scene(t), mb: 0, grid: r < 0.55 ? clamp(r / 0.55) * 0.999 : 1 + f * 27.5, cam: cam(lerp([P1[0] - 125, 60, P1[2] + 30], [G[0] + 30, 820, G[2] + 640], k), lerp([P1[0] + 4, 0, P1[2]], [G[0], 0, G[2] + 120], k), lerp(50, 60, k)), dof: { cinf: 0 }, shadow: { ext: 500, c: [G[0], G[2]] }, look: { fog: ['#e9e4dc', 900, 4200] } }; }),
    // S22 the toll road, low beside the head of the queue: a dolly along the bikes, headlights to the horizon
    S('S22', (u, lf, t) => { const k = E.io(u), R0 = WK.RD, fk = E.io(clamp((t - 39.6) / 1.1));
      // R11: low (knee height) on the shoulder line, the road's vanishing point in the upper third; the nearest bike sharp first,
      // then the focus racks down the queue toward the haze: one bike -> the endless total. A slow creep, no dolly sweep, little blur
      // (r11b: the head of the queue, x -40, sits big at the right edge)
      return { ...scene(t), mb: 0.15, cam: cam(lerp([R0[0] - 47.5, 0.5, R0[2] + 5.4], [R0[0] - 46.6, 0.52, R0[2] + 5.42], k), [R0[0] + 80, 1.3, R0[2] + 7.6], 44), dof: { cinf: 3, focus: lerp(7.2, 70, fk) }, shadow: { ext: 30, c: [R0[0], R0[2] + 6] }, look: { fog: ['#eed8c0', 140, 2100] } }; }),
    // S23 the gantry over the queue: "TOL CIPALI 116,75 km / ANTREAN AEROX 269 km"
    S('S23', (u, lf, t) => { const k = E.io(u), R0 = WK.RD; return { ...scene(t), mb: 0.3, cam: cam(lerp([R0[0] - 22, 2.2, R0[2] + 7.5], [R0[0] - 26, 2.6, R0[2] + 7.8], k), [R0[0] - 60, 8.6, R0[2] + 8.6], 44), dof: { cinf: 0 }, shadow: { ext: 40, c: [R0[0] - 40, R0[2] + 6] }, look: { fog: ['#f0dcc6', 300, 3000] } }; }),
    // S24 back at the yard: Bos faints, stiff as a plank
    S('S24', (u, lf, t) => { const k = E.io(u); return { ...scene(t), mb: 0.3, cam: cam(lerp([11.0, 1.0, 7.25], [11.15, 0.95, 7.1], sm(43.3, 43.75, t)), lerp([9.5, 0.68, 4.7], [10.1, 0.52, 4.7], sm(43.3, 43.75, t)), 50), dof: { cinf: 6 }, shadow: { ext: 6, c: [9, 4] }, kick: kick(43.64, 0.02),
      fx: t > 43.64 ? [{ key: 'bosdust', kind: 'softdust', p: [9.6, 0.25, 4.85], size: 1.6, aspect: 0.5, k: clamp((t - 43.64) / 0.55), s: 1 }] : [] }; }),
    // S25 SIUU: low and heroic in front of the full yard; the flash on the landing
    S('S25', (u, lf, t) => { const k = E.io(u), L = 44.46; return { ...scene(t), mb: 0.3, flash: t > L ? 0.25 * Math.exp(-(t - L) * 10) : 0, kick: kick(L, 0.03), cam: cam(lerp([8.55, 1.24, 9.15], [8.25, 1.26, 8.85], k), [6.2, 0.76, 4.75], 45), dof: { cinf: 4 }, shadow: { ext: 7, c: [6, 4] },
      fx: t > L ? [{ key: 'ujland', kind: 'softdust', p: [6.2, 0.2, 4.85], size: 1.2, aspect: 0.5, k: clamp((t - L) / 0.55), s: 1 }] : [] }; }),
    // S26 Bos on the ground, the camera down near him: "Itu... baru gaji pokok, Jang." (subtitle above him)
    S('S26', (u, lf, t) => { const k = E.io(u); return { ...scene(t), mb: 0.3, cam: cam(lerp([10.4, 1.02, 7.15], [10.25, 0.98, 6.95], k), [10.2, 0.55, 4.7], 54), dof: { cinf: 6 }, shadow: { ext: 5, c: [9.5, 4.5] } }; }),
    // S27 Ujang frozen in his pose; the grin drains: "Belum bonus..."
    S('S27', (u, lf, t) => { const k = E.io(u); return { ...scene(t), mb: 0.3, cam: cam(lerp([6.25, 1.15, 7.4], [6.22, 1.18, 6.85], k), [6.2, 1.05, 4.75], 36), dof: { cinf: 8 }, shadow: { ext: 5, c: [6, 4] } }; }),
    // S28 the poll at the chalkboard: Ujang turns to us; medium, an arc
    S('S28', (u, lf, t) => { const k = E.io(u); return { ...scene(t), mb: 0.3, ov: { noSub: true }, cam: cam(lerp([-1.55, 1.45, 5.45], [-1.8, 1.47, 5.2], k), [-2.65, 1.5, 1.45], 47), dof: { cinf: 3 }, shadow: { ext: 6 } }; }),
    // S29 the options light up as he says them; a slow push on the board, his hand at it
    S('S29', (u, lf, t) => { const k = E.io(u); return { ...scene(t), mb: 0.3, ov: { noSub: true }, cam: cam(lerp([-2.24, 1.55, 5.05], [-2.34, 1.55, 4.75], k), [-3.02, 1.6, 1.3], 46), dof: { cinf: 2 }, shadow: { ext: 6 } }; }),
    // S29b cutaway on option C: Bos, still flat on the pavement, lifts his finger as if he votes for it (subtitle on)
    S('S29b', (u, lf, t) => { const k = E.io(u); return { ...scene(t), mb: 0.3, cam: cam(lerp([9.95, 0.42, 6.95], [10.05, 0.42, 6.75], k), [10.3, 0.4, 4.3], 44), dof: { cinf: 5 }, shadow: { ext: 5, c: [10, 4.5] } }; }),
    // S30 "Komen!": he turns and pokes at the lens; the camera pushes in on him
    S('S30', (u, lf, t) => { const k = E.io(u); return { ...scene(t), mb: 0.3, cam: cam(lerp([-1.45, 1.3, 4.25], [-1.55, 1.32, 3.85], k), [-1.78, 1.2, 1.8], 40), dof: { cinf: 8 }, shadow: { ext: 5 } }; }),
  ];
}
