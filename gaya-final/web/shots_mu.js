// Episode "MU pindah ke Liga Indonesia" (Kilas90Menit, satir fiktif) — SHOTFILE=mu. Draft 1, cuts 1–7 (0–8.6 s) for the first
// storyboard. VO: ep-mu/audio/vo_take1.mp3 (Mangili), word times ep-mu/audio/vo_take1_words.json. Shot list: ep-mu/SHOTLIST.md.
// Cast on rig C (sz/rig2.js pemain/jas): MU players muA/muB, the coach, the manager. Worlds: ep_mu/sets.js.
import { E, clamp, lerp, idle, blinkAt } from './sz/act.js';
import { pemain, jas, drawRig, walk3 } from './sz/rig2.js';
import { CHARS } from './sz/cards.js';
import { LIGHTS } from './gf/lights.js';
import { loadEp, ruangGanti, kantor, globe, awan, ll2v, bandara, fantasi, taktik, stadion, skor, tabel, konpers, papua, kabin, pendidikan, lorong, kontrak, heightAt, IMG } from './ep_mu/sets.js';

export const LABEL = 'SIMULASI FIKTIF / SATIR';
// ---------- cast ----------
const MU = { shirt: '#d61f26', trim: '#ffffff', shorts: '#ffffff', socks: '#121214', boots: '#141416', crest: '#f4c430' };
const PW = { shirt: '#1d8a3e', trim: '#0d0d0d', shorts: '#0d0d0d', socks: '#1d8a3e', boots: '#111111', crest: '#f4c430' };   // Persiwa: green and black
const CAST = {
  muA: pemain({ kit: { ...MU, num: 10 }, skin: '#f1d3bd', hair: 'crop', hairCol: '#5a3b22' }),
  muB: pemain({ kit: { ...MU, num: 7 }, skin: '#7a4a2e', hair: 'buzz', hairCol: '#151010' }),
  pelatih: jas({ suit: '#1d2230', shirt: '#c8141c', tie: null, hair: 'side', hairCol: '#8a8a8a', skin: '#e9c8ae' }),
  muC: pemain({ kit: { ...MU, num: 18 }, skin: '#e2b896', hair: 'side', hairCol: '#d8b36a' }),
  muK: pemain({ kit: { shirt: '#2bb673', trim: '#111', shorts: '#1b1b1b', socks: '#2bb673', boots: '#141416', crest: '#f4c430', num: 1 }, skin: '#f0d2bb', hair: 'buzz', hairCol: '#3a2a1e' }),
  persibA: pemain({ kit: { shirt: '#1f4fbf', trim: '#ffffff', shorts: '#163a8c', socks: '#1f4fbf', boots: '#f2f2f2', crest: '#ffffff', num: 9 }, skin: '#d9a982', hair: 'crop', hairCol: '#16110e' }),
  wartawanA: jas({ suit: '#5b6b7a', shirt: '#e8e2d4', tie: null, open: true, hair: 'crop', hairCol: '#16110e', skin: '#c98d63' }),
  wartawanB: jas({ suit: '#7a5b4a', shirt: '#f3efe6', tie: null, open: true, hair: 'side', hairCol: '#2a1d18', skin: '#e8c6a6', glasses: true }),
  persiwaA: pemain({ kit: { ...PW, num: 9 }, skin: '#5a3826', hair: 'curly', hairCol: '#0e0b0a' }),
  persiwaB: pemain({ kit: { ...PW, num: 4 }, skin: '#4a2e1f', hair: 'buzz', hairCol: '#0e0b0a' }),
  persiwaC: pemain({ kit: { ...PW, num: 11 }, skin: '#6b4430', hair: 'curly', hairCol: '#120d0b' }),
  striker: pemain({ kit: { ...PW, num: 10 }, skin: '#5e3a27', hair: 'curly', hairCol: '#0e0b0a' }),
  strikerMU: pemain({ kit: { ...MU, num: 80 }, skin: '#5e3a27', hair: 'curly', hairCol: '#0e0b0a' }),
  scout: jas({ suit: '#2f3542', shirt: '#d61f26', tie: null, open: true, hair: 'crop', hairCol: '#3a2a1e', skin: '#e6c2a4' }),
  manajer: jas({ suit: '#2b2f38', shirt: '#ffffff', tie: '#d61f26', hair: 'side', hairCol: '#2a1d18', skin: '#f0d2bb', glasses: true, badge: '#f4c430' }),
};
for (const k in CAST) CHARS[k] = (g, s) => drawRig(g, CAST[k], s);
// ---------- lighting presets for this episode (colour script: Manchester cold blue-grey) ----------
const COLDL = { hemi: ['#a9b8cf', '#4b4b54', 0.95], bloom: 0.1, glow: 0.03, lift: 0.03, liftCol: '#36404e', gain: '#e9f0ff', curve: 0.08, sat: 0.84, warm: 0.15, expo: 1.0 };
Object.assign(LIGHTS, {
  mu_dingin: { sunI: 1.5, fill: ['#b9c9e6', 0.7, -40, 15], rim: ['#d7e3ff', 1.4, 165, 25], rimCard: 0.7, look: { ...COLDL, ao: 0.42, vig: 0.3 } },
  mu_kantor: { sunI: 1.3, fill: ['#ffe2c0', 0.55, -35, 20], rim: ['#c9d8f5', 1.2, 170, 28], rimCard: 0.6, look: { ...COLDL, sat: 0.9, warm: 0.35, ao: 0.4, vig: 0.26 } },
  mu_layar: { sunI: 1.0, fill: null, rim: null, rimCard: 0, look: { ...COLDL, sat: 1.0, ao: 0.2, vig: 0.22, bloom: 0.15 } },
  mu_angkasa: { sunI: 3.0, fill: null, rim: null, rimCard: 0, look: {} },
  mu_langit: { sunI: 2.8, fill: ['#cfe0ff', 0.4, -40, 10], rim: null, rimCard: 0, look: {} },
  mu_tropis: { sunI: 3.3, fill: ['#ffe9cf', 0.7, -40, 15], rim: ['#fff1d6', 1.8, 160, 30], rimCard: 0.7, look: {} },
  mu_mimpi: { sunI: 2.4, fill: ['#ffcf98', 0.9, -30, 15], rim: ['#ffe0a8', 2.4, 170, 30], rimCard: 0.9, look: {} },
  mu_stadion: { sunI: 3.0, fill: ['#e6efff', 0.6, -40, 15], rim: ['#fff3dc', 1.4, 160, 30], rimCard: 0.6, look: {} },
  mu_skor: { sunI: 0.6, fill: null, rim: null, rimCard: 0, look: {} },
  mu_papua: { sunI: 3.2, fill: ['#e9f0ff', 0.6, -40, 15], rim: ['#fff0d6', 1.6, 160, 30], rimCard: 0.6, look: {} },
  mu_hero: { sunI: 2.6, fill: ['#cfe8d4', 0.4, -40, 10], rim: ['#fff0c8', 3.6, 175, 22], rimCard: 1.2, look: { sat: 1.18, curve: 0.12, vig: 0.32, bloom: 0.25 } },
  mu_lorong: { sunI: 1.0, fill: null, rim: ['#fff0d6', 3.5, 180, 15], rimCard: 1.4, look: {} },
  mu_kontrak: { sunI: 2.0, fill: ['#ffe2bc', 0.6, -40, 25], rim: null, rimCard: 0, look: {} },
  mu_konpers: { sunI: 1.8, fill: ['#fff0dc', 0.6, -35, 20], rim: ['#ffe3c4', 1.3, 165, 28], rimCard: 0.6, look: {} },
});
// ---------- VO words -> subtitles (1–3 words, numbers as digits) ----------
const WORDS = (await (await fetch('../ep-mu/audio/vo_take1_words.json')).json()).map(([w, s, e]) => [w.replace(/[.,?!]/g, '').toUpperCase(), s, e, /[.,?!]$/.test(w)]);
export const TOTAL = 55.1;
export const SUBC = (() => { const out = []; let cur = [];
  const fix = { DISANALAH: 'DI SANALAH', KESOKAN: 'KEESOKAN', SQUAD: 'SKUAD', PERSIWA: 'PERSIWA' };
  for (const [w, s, e, end] of WORDS) { cur.push([fix[w] || w, s, e]); const len = cur.reduce((a, c) => a + c[0].length, 0);
    if (end || cur.length >= 3 || len >= 13) { out.push(cur); cur = []; } }
  if (cur.length) out.push(cur); return out; })();

// ---------- timing (cut starts, from SHOTLIST.md) ----------
// R2 (7 Des): one cut per VO sentence, ~21 cuts, slow camera. Dropped cuts keep their key with zero length (cast() still reads the ranges);
// buildShots() leaves them out. The 41-cut version is in git history (commit before "ep-mu: 21 potong").
export const SH = { C01: 0, C02: 2.4, C03: 2.4, C04: 2.4, C05: 6.2, C06: 6.2, C07: 9.0, C08: 9.0, C09: 11.5, C10: 11.5, C11: 15.2, C12: 15.2, C13: 15.2, C14: 16.6, C15: 16.6, C16: 17.82,
  C17: 18.66, C18: 18.66, C19: 21.3, C20: 21.3, C21: 21.3, C22: 24.88, C23: 24.88, C24: 26.9, C25: 30.2, C26: 30.2, C27: 30.2, C28: 30.2, C29: 33.66, C30: 35.8, C31: 35.8, C32: 35.8,
  C33: 38.34, C34: 40.82, C35: 40.82, C35b: 42.34, C36: 42.34, C36b: 42.34, C37: 45.4, C37b: 46.9, C38: 48.86, END: 55.1 };
const cam = (pos, look, fov = 40, o = {}) => ({ pos, look, fov, ...o });
const sm = (a, b, t) => E.io(clamp((t - a) / (b - a)));
// Indonesia on the office wall map (ep_mu/sets.js drawMap: lon 118, lat -2.5 on a 3.0 x 1.6 m map centred at (-3.88, 1.75, -0.6), facing +x)
const MAP_ID = [-3.86, 1.73, -0.6 - (0.03 + 0.94 * (118 + 180) / 360 - 0.5) * 3.0];

function cast(t) {
  const A = [];
  // dressing room: two players slumped on the bench; the coach by the rain window, hands on his head
  if (t < SH.C03) {
    const iA = idle(t, 0.3, 0.6), iB = idle(t, 1.7, 0.6), iC = idle(t, 2.4, 0.7);
    const sit = { rig: 'C', crouch: 70, feet: { L: [-18, 0, 150, 0], R: [16, 0, 140, 0] } };
    A.push({ id: 'muA', ...sit, x: -0.45, z: -2.2, face: 8, cheatB: 0.3, ex: 'sad', headNod: 20 + 3 * Math.sin(t * 1.3), torso: 8, lean: 3, sq: iA.sq, blink: blinkAt(t, [0.9, 2.1]),
      hands: { L: [-70, 300, 150], R: [60, 300, 160] }, hand: { L: 'mitten', R: 'mitten' }, look: [0, -0.6] });
    A.push({ id: 'muB', ...sit, x: 0.55, z: -2.2, face: -10, cheatB: 0.3, ex: 'sad', headNod: 12, head: -6, torso: 5, sq: iB.sq, blink: blinkAt(t, [0.4, 1.9]),
      hands: { L: [-40, 330, 170], R: [40, 330, 170] }, hand: { L: 'fist', R: 'mitten' }, look: [0.2, -0.5] });
    const grab = sm(1.35, 1.65, t);
    A.push({ id: 'pelatih', rig: 'C', x: -2.3, z: -0.55, face: 50, cheat: 0.5, cheatB: 0.4, ex: grab > 0.5 ? 'grimace' : 'sad', headNod: 10 - 6 * grab, sq: iC.sq, blink: blinkAt(t, [1.2]),
      hands: { L: lerp([-104, 368, 8], [-92, 760, 60], grab), R: lerp([104, 368, 8], [92, 770, 60], grab) }, hand: { L: 'open', R: 'open' }, look: [0, -0.3 + 0.4 * grab] });
  }
  // the office: the manager types; a player at the map finds Indonesia
  else if (t < SH.C06) {
    const iM = idle(t, 0.9, 0.5), tap = Math.abs(Math.sin(t * 22)) * (t < 3.6 ? 1 : 0);
    A.push({ id: 'manajer', rig: 'C', x: 0.6, z: -0.42, face: 180, crouch: 68, feet: { L: [-16, 0, 120, 0], R: [16, 0, 120, 0] }, ex: 'neutral', headNod: 14, sq: iM.sq,
      hands: { L: [-60, 430 + 10 * tap, 150], R: [60, 430 + 10 * (1 - tap), 150] }, hand: { L: 'mitten', R: 'mitten' } });
    const pt = sm(5.05, 5.3, t), eur = sm(5.3, 5.5, t);
    A.push({ id: 'muB', rig: 'C', x: -3.42, z: -0.95, face: -100, cheat: 0.75, cheatB: 0.45, ex: eur > 0.5 ? 'happy' : 'confused', brows: { tilt: -0.4, raise: 1.1 * eur }, eyes: eur > 0.5 ? 'wide' : undefined,
      handsW: pt > 0.05 ? { R: MAP_ID } : undefined, handsAbsW: { R: pt }, hand: { L: 'mitten', R: 'point' }, hands: { L: [-104, 380, 8], R: [118, 600, 90] }, sq: 1 + 0.03 * Math.exp(-Math.pow((t - 5.32) / 0.06, 2)), crouch: -8 * eur, look: [-0.6, 0.1] });
  }
  // the arrival: three players stride toward us in sunglasses (slow), the No.10 already wearing a winner's medal, No.18 with the empty
  // trophy; reporters behind the rope on both sides, flashes
  else if (t >= SH.C08 && t < SH.C10) {
    const v = 0.38, base = (id, x, z0, seed) => { const d = Math.max(0, (t - SH.C08) * v), W = walk3(d, CAST[id], { stride: 0.42 }), I = idle(t, seed, 0.5);
      return { id, rig: 'C', x, z: z0 + d, face: 0, shades: 1, ex: 'smug', feet: W.feet, hands: W.hands, crouch: W.crouch, sq: W.sq * I.sq, head: W.head, headYaw: 0, look: [0, 0] }; };
    A.push({ ...base('muA', -0.1, -2.6, 0.2), medal: 1, hand: { L: 'mitten', R: 'thumb' }, hands: { L: [-104, 380, 8], R: [112, 560, 120] } });
    A.push({ ...base('muB', -0.9, -3.4, 1.1), hand: { L: 'grip', R: 'mitten' } });
    A.push({ ...base('muC', 0.82, -3.2, 2.2), hands: { L: [-70, 500, 140], R: [70, 500, 140] }, hand: { L: 'grip', R: 'grip' } });
    for (const [id, x, z, f] of [['wartawanA', -3.2, -0.5, 70], ['wartawanB', 3.2, 0.3, -70], ['wartawanA2', -3.4, 1.8, 75], ['wartawanB2', 3.3, 2.4, -75]]) {
      const fl = Math.sin(t * 9 + x) > 0.9; A.push({ id, rig: 'C', x, z, face: f, cheat: 0.4, ex: 'shock', hands: { L: [-40, 760, 160], R: [40, 760, 160] }, hand: { L: 'grip', R: 'grip' }, sq: idle(t, x, 1).sq }); }
  }
  // the dream: the No.10 on the podium, trophy over his head
  else if (t >= SH.C10 && t < SH.C12) {
    const up = sm(11.7, 12.3, t), I = idle(t, 0.4, 0.8);
    A.push({ id: 'muA', rig: 'C', x: 0, z: 0, y: 0.4, face: 0, ex: 'laugh', medal: 1, hands: { L: lerp([-80, 420, 120], [-58, 1000, 30], up), R: lerp([80, 420, 120], [58, 1000, 30], up) }, hand: { L: 'fist', R: 'fist' }, headNod: -10 * up, sq: I.sq, look: [0, 0.4] });
    A.push({ id: 'muB', rig: 'C', x: -1.6, z: -0.6, y: 0.4, face: 20, ex: 'laugh', hands: { L: [-90, 900, 60], R: [90, 900, 60] }, hand: { L: 'open', R: 'open' }, sq: idle(t, 1.3, 1).sq });
    A.push({ id: 'muC', rig: 'C', x: 1.6, z: -0.5, y: 0.4, face: -20, ex: 'happy', hands: { L: [-100, 700, 80], R: [110, 920, 40] }, hand: { L: 'mitten', R: 'thumb' }, sq: idle(t, 2.1, 1).sq });
  }
  // the tactics room: the coach, proud, taps the board
  else if (t >= SH.C12 && t < SH.C13) {
    const tap = Math.exp(-Math.pow((t - 14.35) / 0.07, 2)) + Math.exp(-Math.pow((t - 14.75) / 0.07, 2));
    A.push({ id: 'pelatih', rig: 'C', x: -1.45, z: -2.5, face: 40, cheat: 0.6, ex: 'smug', handsW: { R: [-0.75 + 0.04 * tap, 1.75, -3.3] }, handsAbsW: { R: sm(13.8, 14.1, t) }, hand: { L: 'mitten', R: 'point' }, hands: { L: [-104, 380, 8], R: [112, 560, 60] }, sq: idle(t, 0.7, 0.6).sq });
  }
  // Bandung: the MU XI walks out (confident); the goal: Persib's No.9 shoots, the MU keeper dives too late
  else if (t >= SH.C14 && t < SH.C16) {
    if (t < SH.C15) { const d = (t - SH.C14) * 1.1;
      for (const [id, x, z0, seed] of [['muA', 0, 12, 0.3], ['muB', -1.3, 11.2, 1.2], ['muC', 1.3, 11.4, 2.1]]) { const W = walk3(d, CAST[id], { stride: 0.45 });
        A.push({ id, rig: 'C', x, z: z0 + d, face: 0, ex: 'smug', medal: id === 'muA' ? 1 : 0, feet: W.feet, hands: W.hands, crouch: W.crouch, sq: W.sq, head: W.head, headNod: -6 }); } }
    else { const k = clamp((t - 17.3) / 0.12), dv = sm(17.38, 17.7, t);
      A.push({ id: 'persibA', rig: 'C', x: 5.6, z: 38.6, face: -20, ex: 'angry', feet: { L: [-6, 0, 30, 0], R: [10, 40 * Math.sin(Math.PI * k), lerp(-160, 220, k), 0] }, hands: { L: [-160, 560, -20], R: [150, 520, 40] }, hand: { L: 'open', R: 'open' }, lean: -6 * k });
      A.push({ id: 'muK', rig: 'C', x: lerp(0.2, 1.6, dv), z: 51.6, y: 0.5 * Math.sin(Math.PI * dv), face: 180, cheat: 0.7, cheatB: 0.4, ex: dv > 0.3 ? 'scared' : 'neutral', roll: 70 * dv, hands: { L: [-150, 820, 40], R: [150, 840, 40] }, hand: { L: 'open', R: 'open' } }); }
  }
  // after the 3-0: the No.10 lifts the medal off, slowly, eyes down
  else if (t >= SH.C17 && t < SH.C18) {
    const off = sm(18.9, 19.7, t);
    A.push({ id: 'muA', rig: 'C', x: 0, z: 20, face: 10, ex: 'sad', medal: 1, headNod: 30, look: [0, -0.8], hands: { L: lerp([-60, 470, 120], [-40, 470, 190], off), R: lerp([60, 470, 120], [40, 470, 190], off) }, hand: { L: 'grip', R: 'grip' }, sq: idle(t, 0.9, 0.5).sq });
    A.push({ id: 'muB', rig: 'C', x: -1.6, z: 18.2, face: 20, ex: 'sad', headNod: 22, crouch: 30, hands: { L: [-90, 420, 60], R: [90, 420, 60] }, hand: { L: 'mitten', R: 'mitten' } });
  }
  // the slogan shrinks: the coach beside the board, head down
  else if (t >= SH.C22 && t < SH.C23) {
    A.push({ id: 'pelatih', rig: 'C', x: -1.45, z: -2.5, face: 30, cheat: 0.6, ex: 'sad', headNod: 18, hands: { L: [-80, 470, 140], R: [80, 470, 140] }, hand: { L: 'mitten', R: 'mitten' }, sq: idle(t, 0.7, 0.4).sq });
  }
  // the press room: the manager presents THE REBUILD at the screen, the coach at the top table, the players in the front row
  else if (t >= SH.C23 && t < SH.C27) {
    const pt = sm(25.0, 25.3, t), add = Math.exp(-Math.pow((t - 26.75) / 0.08, 2));
    A.push({ id: 'manajer', rig: 'C', x: 1.55, z: -3.25, face: 25, cheat: 0.55, ex: 'smug', brows: { raise: 0.4 }, handsW: { R: [2.35 - 0.05 * add, 1.85, -3.68] }, handsAbsW: { R: pt }, hand: { L: 'mitten', R: 'point' }, hands: { L: [-104, 380, 8], R: [112, 560, 60] }, sq: idle(t, 0.3, 0.5).sq });
    A.push({ id: 'pelatih', rig: 'C', x: -2.2, z: -3.3, face: 0, crouch: 68, feet: { L: [-16, 0, 100, 0], R: [16, 0, 100, 0] }, ex: 'smug', hands: { L: [-70, 470, 180], R: [70, 470, 180] }, hand: { L: 'mitten', R: 'thumb' }, sq: idle(t, 1.1, 0.5).sq });
    const th = sm(27.9, 28.15, t);
    for (const [id, x, seed] of [['muA', -0.7, 0.2], ['muB', 0.25, 1.3], ['muC', 1.15, 2.4]]) A.push({ id, rig: 'C', x, z: 0.65, face: 180 + (x * -8), ex: t > 27.85 ? 'happy' : 'neutral',
      hands: { L: [-104, 380, 8], R: lerp([108, 380, 8], [100, 760, 160], th) }, hand: { L: 'mitten', R: 'thumb' }, sq: idle(t, seed, 0.6).sq * (1 + 0.04 * Math.exp(-Math.pow((t - 28.0 - seed * 0.04) / 0.05, 2))) });
  }
  // the small plane: two players in their seats, still relaxed (one with sunglasses, one dozing off)
  else if (t >= SH.C27 && t < SH.C28) {
    const sit = { rig: 'C', crouch: 30, feet: { L: [-16, 0, 130, 0], R: [16, 0, 130, 0] } };
    A.push({ id: 'muA', ...sit, x: -0.6, z: -0.8, face: 180, ex: 'smug', shades: 1, hands: { L: [-80, 420, 150], R: [100, 640, 120] }, hand: { L: 'mitten', R: 'thumb' }, sq: idle(t, 0.4, 0.5).sq });
    A.push({ id: 'muB', ...sit, x: 0.6, z: -0.8, face: 180, ex: 'happy', eyes: 'closed', headNod: 14, head: 10, hands: { L: [-60, 420, 150], R: [60, 420, 150] }, hand: { L: 'mitten', R: 'mitten' }, sq: idle(t, 1.2, 0.5).sq });
  }
  // the bus pulls up outside the stadium (no people needed: C29–C31 are landscape)
  // the tunnel: three Persiwa players walk to the light (silhouettes against the pitch)
  else if (t >= SH.C32 && t < SH.C33) {
    const d = (t - SH.C32) * 1.2;
    for (const [id, x, z0, seed] of [['persiwaA', 0, -2.2, 0.2], ['persiwaB', -0.5, -1.5, 1.1], ['persiwaC', 0.5, -1.35, 2.2]]) { const W = walk3(d, CAST[id], { stride: 0.5 });
      A.push({ id, rig: 'C', x, z: z0 - d, face: 180, ex: 'neutral', feet: W.feet, hands: W.hands, crouch: W.crouch, sq: W.sq, head: W.head }); }
  }
  // the reveal: Persiwa, arms folded, the wind in the shirts; then the MU No.10 losing his nerve
  else if (t >= SH.C33 && t < SH.C35) {
    for (const [id, x, z, f, seed] of [['persiwaA', 0, -30, 180, 0.3], ['persiwaB', 0.72, -29.4, 172, 1.4], ['persiwaC', -0.72, -29.5, 188, 2.3]])
      A.push({ id, rig: 'C', x, z, face: f, ex: 'smug', brows: { tilt: 0.35 }, hands: { L: [70, 560, 150], R: [-70, 540, 160] }, hand: { L: 'mitten', R: 'mitten' }, headNod: -6, sq: idle(t, seed, 0.6).sq * (1 + 0.012 * Math.sin(t * 9 + seed)) });
    if (t >= SH.C34) { const k = sm(39.8, 40.2, t); A.push({ id: 'muA', rig: 'C', x: 0, z: -20, face: 180, ex: k > 0.5 ? 'scared' : 'shock', sweat: 1, crouch: 14 * k, headNod: 6 * k, hands: { L: [-60, 470 + 60 * k, 150], R: [60, 470 + 60 * k, 150] }, hand: { L: 'open', R: 'open' }, sq: 1 - 0.03 * k }); }
  }
  // the punchline board: the coach stares at "???" (no words)
  else if (t >= SH.C35b && t < SH.C36) {
    A.push({ id: 'pelatih', rig: 'C', x: -1.1, z: -2.5, face: 40, cheat: 0.5, ex: 'dumbfounded', eyes: 'wide', hands: { L: [-104, 380, 8], R: [104, 380, 8] }, hand: { L: 'mitten', R: 'mitten' } });
  }
  // the next morning: the scout runs with the contract, the manager follows with a case full of cash; the Persiwa No.10 is offered the move
  else if (t >= SH.C36 && t < SH.C37) {
    if (t < SH.C36b) { const d = (t - SH.C36) * 3.2, W = walk3(d * 1.0, CAST.scout, { stride: 0.75 });
      A.push({ id: 'scout', rig: 'C', x: 36, z: 20 - d, face: 180, ex: 'happy', feet: W.feet, hands: W.hands, crouch: W.crouch + 10, sq: W.sq, lean: 10, handsW: { R: [36.3, 1.35, 20 - d - 0.35] }, handsAbsW: { R: 1 }, hand: { L: 'mitten', R: 'grip' } });
      const d2 = (t - SH.C36) * 2.2, W2 = walk3(d2, CAST.manajer, { stride: 0.6 });
      A.push({ id: 'manajer', rig: 'C', x: 34.6, z: 23 - d2, face: 180, ex: 'smug', feet: W2.feet, hands: W2.hands, crouch: W2.crouch, sq: W2.sq, handsW: { R: [34.95, 0.9, 23 - d2 - 0.1] }, handsAbsW: { R: 1 }, hand: { L: 'mitten', R: 'grip' } }); }
    else { const op = sm(44.0, 44.4, t), yes = sm(44.9, 45.2, t);
      A.push({ id: 'striker', rig: 'C', x: 30.27, z: 10.03, face: 70, cheat: 0.5, ex: yes > 0.5 ? 'happy' : 'shock', eyes: yes > 0.5 ? undefined : 'wide', hands: { L: [-104, 380, 8], R: lerp([104, 380, 8], [100, 720, 140], yes) }, hand: { L: 'mitten', R: 'thumb' }, sq: idle(t, 0.5, 0.6).sq });
      A.push({ id: 'manajer', rig: 'C', x: 31.18, z: 10.75, face: -110, cheat: 0.45, ex: 'smug', hands: { L: [-80, 560, 200], R: [80, 560, 200] }, hand: { L: 'grip', R: 'grip' } });
      A.push({ id: 'scout', rig: 'C', x: 31.55, z: 9.15, face: -60, cheat: 0.5, ex: 'happy', hands: { L: [-104, 380, 8], R: [120, 620, 110] }, hand: { L: 'mitten', R: 'point' } }); }
  }
  // Old Trafford: the new No.80 presented, scarf-less arms up; the squad applauds
  else if (t >= SH.C37b && t < SH.C38) {
    const up = sm(47.0, 47.3, t), cl = Math.abs(Math.sin(t * 14));
    A.push({ id: 'strikerMU', rig: 'C', x: 0, z: 20, face: 0, ex: 'laugh', hands: { L: lerp([-104, 380, 8], [-80, 980, 40], up), R: lerp([104, 380, 8], [80, 980, 40], up) }, hand: { L: 'open', R: 'open' }, sq: idle(t, 0.5, 1).sq });
    for (const [id, x, z, f, seed] of [['muA', -1.5, 19.2, 20, 0.2], ['muB', 1.5, 19.3, -20, 1.3]]) A.push({ id, rig: 'C', x, z, face: f, ex: 'happy', hands: { L: [-18 - 10 * cl, 640, 190], R: [18 + 10 * cl, 650, 190] }, hand: { L: 'open', R: 'open' }, sq: idle(t, seed, 0.8).sq });
  }
  // the statement: the coach at the top table, completely serious
  else if (t >= SH.C38) {
    A.push({ id: 'pelatih', rig: 'C', x: -2.2, z: -3.3, face: 0, crouch: 68, feet: { L: [-16, 0, 100, 0], R: [16, 0, 100, 0] }, ex: 'neutral', brows: { tilt: 0.25 }, hands: { L: [-60, 470, 190], R: [60, 470, 190] }, hand: { L: 'mitten', R: 'mitten' }, blink: blinkAt(t, [50.2, 52.9]), sq: idle(t, 0.8, 0.3).sq });
  }
  return A;
}

// ---------- titles and fades drawn over the frame (main.js calls this under the subtitles) ----------
export function overlay(g, st, t, W, H) {
  const T = st.title; if (T && T.k > 0) { const k = Math.min(1, T.k); g.save(); g.globalAlpha = k; g.textAlign = 'center'; g.textBaseline = 'middle';
    const y = T.y ?? 560, sc = 1 + 0.06 * (1 - k); g.translate(W / 2, y); g.scale(sc, sc);
    if (T.logo && IMG[T.logo]) { const s2 = 170; g.drawImage(IMG[T.logo], -s2 / 2, -s2 - 70, s2, s2 * IMG[T.logo].height / IMG[T.logo].width); }
    g.font = `400 ${T.size || 150}px Anton`; g.lineJoin = 'round'; g.lineWidth = 16; g.strokeStyle = 'rgba(0,0,0,.65)'; g.strokeText(T.txt, 0, 0); g.fillStyle = T.col || '#ffffff'; g.fillText(T.txt, 0, 0);
    if (T.sub) { g.font = `800 ${(T.size || 150) * 0.28}px Manrope`; g.lineWidth = 8; g.strokeText(T.sub, 0, (T.size || 150) * 0.68); g.fillStyle = '#f2f2f2'; g.fillText(T.sub, 0, (T.size || 150) * 0.68); }
    g.restore(); }
  if (st.black) { g.fillStyle = `rgba(0,0,0,${Math.min(1, st.black)})`; g.fillRect(0, 0, W, H); }
}

export async function buildSets() { await loadEp(); return { ruang: ruangGanti(), kantor: kantor(), globe: globe(), awan: awan(), bandara: bandara(), fantasi: fantasi(), taktik: taktik(), bandung: stadion(), skor: skor(), tabel: tabel(), konpers: konpers(), papua: papua(), kabin: kabin(), pendidikan: pendidikan(), lorong: lorong(), kontrak: kontrak(),
  ot: stadion({ home: ['#d61f26', '#ffffff', '#8f1d23'], koreo: 'UNITED', koreoCol: ['#d61f26', '#ffffff'] }) }; }

export function buildShots() {
  const LIGHT = { C01: 'mu_dingin', C02: 'mu_dingin', C03: 'mu_kantor', C04: 'mu_layar', C05: 'mu_kantor', C06: 'mu_angkasa', C07: 'mu_langit', C08: 'mu_tropis', C09: 'mu_tropis', C10: 'mu_mimpi', C11: 'mu_mimpi', C12: 'mu_kantor', C13: 'mu_stadion', C14: 'mu_stadion', C15: 'mu_stadion', C16: 'mu_skor', C17: 'mu_stadion', C18: 'mu_skor', C19: 'mu_skor', C20: 'mu_skor', C21: 'mu_skor', C22: 'mu_kantor', C23: 'mu_konpers', C24: 'mu_layar', C25: 'mu_konpers', C26: 'mu_layar', C27: 'mu_papua', C28: 'mu_papua', C29: 'mu_papua', C30: 'mu_papua', C31: 'mu_papua', C32: 'mu_lorong', C33: 'mu_hero', C34: 'mu_papua', C35: 'mu_skor', C35b: 'mu_kantor', C36: 'mu_papua', C36b: 'mu_papua', C37: 'mu_kontrak', C37b: 'mu_stadion', C38: 'mu_konpers' };
  const ids = Object.keys(SH);
  const S = (id, fn, su) => ({ id, dur: SH[ids[ids.indexOf(id) + 1]] - SH[id], fn: (u, lf, t) => ({ light: LIGHT[id], t, actors: cast(t), ...fn(u, lf, t) }), su });
  const gdir = (lat, lon, d) => ll2v(lat, lon, d).toArray();
  return [
    // C01 COVER/hook: close on the No.10 slumped on the bench, head down; a slow dolly out reveals the lockers and the crest (frame 0 = cover)
    S('C01', (u) => { const k = E.io(u); return { set: 'ruang', mb: 0, cam: cam(lerp([-0.15, 1.12, -0.55], [0.15, 1.3, 0.75], k), lerp([-0.42, 1.04, -2.3], [0.0, 1.05, -2.5], k), lerp(40, 46, k)), dof: { cinf: 2 }, shadow: { ext: 5 } }; }, 0.05),
    // C02 the coach by the rain window, both hands go to his head; medium, a little from below
    S('C02', (u) => { const k = E.io(u); return { set: 'ruang', sub: { y: 1660 }, mb: 0.3, cam: cam(lerp([-0.4, 1.15, 1.2], [-0.6, 1.12, 0.95], k), [-2.4, 1.45, -0.6], 36), dof: { cinf: 4 }, shadow: { ext: 5 } }; }),
    // C03 the office, over the manager's shoulder: the laptop, the query typing itself
    S('C03', (u, lf, t) => { const k = E.io(u); return { set: 'kantor', type: clamp((t - 2.5) / 1.05), res: 0, mb: 0.2, cam: cam(lerp([1.3, 1.5, 0.35], [1.15, 1.42, 0.05], k), [0.42, 0.9, -1.27], 30), dof: { cinf: 3, focus: 1.7 }, shadow: { ext: 4 } }; }),
    // C04 punch-in on the screen: the results, Indonesia highlighted
    S('C04', (u, lf, t) => { const k = E.io(u); return { set: 'kantor', type: 1, res: clamp((t - 3.85) / 0.3), mb: 0, cam: cam(lerp([0.42, 0.95, -0.4], [0.42, 0.93, -0.5], k), [0.42, 0.89, -1.27], 30), dof: { cinf: 0 }, shadow: { ext: 3 } }; }),
    // C05 a player at the wall map jabs Indonesia, eyes wide (the "solution"); a quick comic punch-in on the jab
    S('C05', (u, lf, t) => { const k = sm(5.25, 5.4, t); return { set: 'kantor', type: 1, res: 1, pin: clamp((t - 5.25) / 0.2), mb: 0.3, sub: { y: 520 }, cam: cam(lerp([-1.85, 1.22, 0.5], [-2.4, 1.25, -0.15], k), lerp([-3.5, 1.38, -1.2], [-3.66, 1.45, -1.25], k), lerp(46, 40, k)), dof: { cinf: 3 }, shadow: { ext: 5 } }; }),
    // C06 the globe: the camera swings from Europe to Asia as the arc draws from Manchester to Jakarta, the plane at its head
    S('C06', (u, lf, t) => { const k = E.io(u); return { set: 'globe', arc: clamp((t - 6.45) / 1.9), spin: 0, mb: 0, cam: cam(gdir(lerp(32, 14, k), lerp(55, 100, k), lerp(22, 20, k)), [0, 0, 0], 40), dof: { cinf: 0 }, logo: true }; }),
    // C07 above the clouds: the airliner cruising past, tracked from the side, a slight bank
    S('C07', (u, lf, t) => { const k = E.io(u), z = (t - 7.4) * 70; return { set: 'awan', planeZ: z, bank: 0.05 * Math.sin(u * 2), cam: cam([42, 4, z + 48 - 14 * k], [0, -4, z - 2], 42), mb: 0, dof: { cinf: 0 }, shadow: { ext: 40 } }; }),
    // C08 Indonesia: low hero angle, three players stride at us in sunglasses, reporters behind the ropes, warm sun (slow motion feel)
    S('C08', (u, lf, t) => { const k = E.io(u); return { set: 'bandara', bags: [[-1.4, -3.0 + (t - SH.C08) * 0.38, 0.2], [1.35, -2.9 + (t - SH.C08) * 0.38, -0.2]], mb: 0, cam: cam(lerp([0.15, 0.42, 1.2], [0.15, 0.45, 1.35], k), [0, 1.45, -2.6], 50), dof: { cinf: 2 }, shadow: { ext: 8 } }; }),
    // C09 the gag: close on the medal already round the No.10's neck, then a rack to No.18 hugging the empty trophy
    S('C09', (u, lf, t) => { const k = sm(10.55, 10.85, t), d = (t - 8.6) * 0.55; return { set: 'bandara', bags: [[-1.4, -3.0 + d, 0.2], [1.35, -2.9 + d, -0.2]], trophy: { p: [0.82, 0.72, -3.2 + d + 0.32] }, mb: 0,
      cam: cam(lerp([-0.05, 1.22, -2.6 + d + 1.35], [0.6, 1.45, -3.2 + d + 2.2], k), lerp([-0.1, 1.22, -2.6 + d], [0.8, 1.25, -3.2 + d], k), 36), dof: { cinf: 6, focus: 0.95 }, shadow: { ext: 4 } }; }),
    // C10 the dream: on a golden podium, the trophy goes up, confetti; a heroic orbit from below
    S('C10', (u, lf, t) => { const k = E.io(u), up = sm(11.7, 12.3, t); return { set: 'fantasi', trophy: { p: [0, 0.4 + lerp(0.72, 1.82, up), 0.05] }, confetti: clamp((t - 11.9) / 2.0), table: false, mb: 0.2,
      cam: cam([3.2 * Math.sin(lerp(-0.5, 0.25, k)), lerp(0.8, 1.0, k), 3.2 * Math.cos(lerp(-0.5, 0.25, k))], [0, 1.7, 0], 44), dof: { cinf: 2 }, shadow: { ext: 6 } }; }),
    // C11 the dream table: Man United first by a mile; a push-in on the board
    S('C11', (u, lf, t) => { const k = E.io(u); return { set: 'fantasi', trophy: { p: [0, 2.22, 0.05] }, confetti: 1, mb: 0, cam: cam(lerp([0.6, 2.4, 3.2], [1.15, 2.45, 2.4], k), lerp([3.0, 2.7, -2.5], [3.22, 2.75, -2.5], k), 40), dof: { cinf: 0 } }; }),
    // C12 the tactics board: DATANG -> MENANG -> JUARA, the coach taps it, proud; dramatic push-in
    S('C12', (u, lf, t) => { const k = E.io(u); return { set: 'taktik', sub: { y: 1560 }, wb: 'DATANG\n↓\nMENANG\n↓\nJUARA', mb: 0, cam: cam(lerp([-0.5, 1.45, 2.7], [-0.3, 1.6, 1.4], k), [-0.15, 1.6, -3.3], 40), dof: { cinf: 2 }, shadow: { ext: 5 } }; }),
    // C13 Bandung: a high reveal over the blue stand, the koreo PERSIB, down to the pitch
    S('C13', (u, lf, t) => { const k = E.io(u); return { set: 'bandung', mb: 0, cam: cam(lerp([44, 14, -24], [40, 20, -29], k), lerp([-30, 6, 2], [-46, 7, 6], k), 44), dof: { cinf: 0 } }; }),
    // C14 the MU players walk out, confident, the blue crowd behind; low and in front
    S('C14', (u, lf, t) => { const k = E.io(u), d = (t - SH.C14) * 1.1; return { set: 'bandung', mb: 0.2, cam: cam([0.5, 0.45, 15.8 + d], [0, 1.6, 11 + d], 44), dof: { cinf: 2 }, shadow: { ext: 8, c: [0, 13] } }; }),
    // C15 Persib's No.9 strikes, the ball flies past the diving keeper into the net (fast, tracking the ball)
    S('C15', (u, lf, t) => { const k = clamp((t - 17.4) / 0.32), b = k <= 0 ? [5.3, 0.11, 38.9] : lerp([5.3, 0.11, 38.9], [2.6, 1.7, 52.6], E.out(k)); b[1] += 0.9 * Math.sin(Math.PI * k);
      const vel = k > 0 && k < 1 ? [(2.6 - 5.3) / 0.32, 1.6 / 0.32 + 2.8 * Math.cos(Math.PI * k), (52.6 - 38.9) / 0.32] : null;
      return { set: 'bandung', ball: b, ballVel: vel, netBulge: 0.5 * clamp((t - 17.72) / 0.08), mb: 0.3, cam: cam(lerp([7.2, 1.3, 36.0], [5.2, 1.4, 42.5], E.io(u)), lerp([4.5, 0.78, 40], [2.4, 1.3, 52], E.io(u)), 34), dof: { cinf: 1 }, shadow: { ext: 12, c: [3, 46] } }; }),
    // C16 "Kalah." — a hard cut to the board, PERSIB 3–0 MAN UNITED, silence
    S('C16', (u) => ({ set: 'skor', ov: { noSub: true }, skor: { home: 'PERSIB', away: 'MAN UNITED', hs: 3, as: 0, hl: 'persib', al: 'mu' }, mb: 0, cam: cam([0, 2.6, lerp(7.4, 7.0, u)], [0, 2.6, 0], 40), dof: { cinf: 0 }, logo: true })),
    // C17 on the pitch after: the No.10 lifts the medal off his neck, slowly; close
    S('C17', (u, lf, t) => { const k = E.io(u); return { set: 'bandung', mb: 0, cam: cam(lerp([0.2, 1.35, 22.2], [0.1, 1.3, 21.6], k), [0, 1.15, 20], 36), dof: { cinf: 5 }, shadow: { ext: 5, c: [0, 20] } }; }),
    // C18–C20 the montage: whip pans between boards, each a defeat (Persija, Persebaya, Bali United)
    ...[['C18', 'PERSIJA', 'persija', 2, 0], ['C19', 'PERSEBAYA', 'persebaya', 3, 1], ['C20', 'BALI UNITED', 'baliutd', 4, 0]].map(([id, n, l, a, b]) =>
      S(id, (u) => { return { set: 'skor', skor: { home: n, away: 'MAN UNITED', hs: a, as: b, hl: l, al: 'mu' }, mb: 0, cam: cam([0, 2.6, lerp(7.4, 7.0, E.io(u))], [0, 2.6, 0], 40), dof: { cinf: 0 }, logo: true }; })),
    // C21 the table: Man United's row slides down into the relegation zone
    S('C21', (u, lf, t) => ({ set: 'tabel', muPos: lerp(3, 8, E.io(clamp((t - 23.2) / 1.2))), sub: { y: 1730 }, mb: 0, cam: cam([0, 2.25, lerp(8.6, 8.2, u)], [0, 2.25, 0], 40), dof: { cinf: 0 }, logo: true })),
    // C22 the board shrinks its ambitions: "YANG PENTING MENANG SEKALI" -> "YANG PENTING CETAK GOL"
    S('C22', (u, lf, t) => { const k = E.io(u); return { set: 'taktik', wbSub: 'YANG PENTING', wb: t < 24.25 ? 'MENANG\nSEKALI' : 'CETAK\nGOL', sub: { y: 1560 }, mb: 0, cam: cam(lerp([-0.5, 1.5, 2.6], [-0.3, 1.6, 2.1], k), [-0.15, 1.6, -3.3], 40), dof: { cinf: 2 }, shadow: { ext: 5 } }; }),
    // C23 the press conference: THE REBUILD on the screen, the manager presenting, the coach confident (tracking)
    S('C23', (u) => { const k = E.io(u); return { set: 'konpers', slide: 'rebuild', sub: { y: 1700 }, mb: 0.2, cam: cam(lerp([3.1, 1.35, 2.6], [3.0, 1.38, 2.1], k), lerp([2.7, 1.55, -3.6], [2.65, 1.58, -3.6], k), 50), dof: { cinf: 2 }, shadow: { ext: 7 } }; }),
    // C24 one more slide: COMPETITION DIFFICULTY: EASY (punch-in)
    S('C24', (u) => { const k = E.io(u); return { set: 'konpers', slide: 'easy', mb: 0, cam: cam([3.2, 1.9, lerp(1.6, 1.2, k)], [3.2, 1.9, -3.7], 40), dof: { cinf: 0 } }; }),
    // C25 the players smile again: thumbs up (reaction close-up, from the screen side)
    S('C25', (u) => { const k = E.io(u); return { set: 'konpers', slide: 'easy', mb: 0, cam: cam(lerp([0.3, 1.32, -1.3], [0.25, 1.3, -0.95], k), [0.2, 1.25, 0.65], 42), dof: { cinf: 3 }, shadow: { ext: 4, c: [0, 0.6] } }; }),
    // C26 the fixture list: next opponent hidden, "???" — a slow push-in
    S('C26', (u) => { const k = E.io(u); return { set: 'konpers', slide: 'jadwal', mb: 0, cam: cam([3.2, 1.9, lerp(2.8, 2.2, k)], [3.2, 1.9, -3.7], 40), dof: { cinf: 0 } }; }),
    // C27 the small plane to Papua: the two still relaxed; the camera drifts to the window (white sky)
    S('C27', (u) => { const k = E.io(clamp((u - 0.5) / 0.5)); return { set: 'kabin', mb: 0, cam: cam(lerp([-0.35, 1.2, -2.0], [-0.8, 1.25, -1.62], k), lerp([-0.62, 1.18, -0.8], [-1.25, 1.25, -1.6], k), lerp(46, 40, k)), dof: { cinf: 2 }, shadow: { ext: 4 } }; }),
    // C28 HERO: out over the Baliem valley (real terrain), the N219 ahead of us, ridges in cloud, the valley opening below
    S('C28', (u, lf, t) => { const k = E.io(u), tt = t - SH.C28, P0 = [-900 + 70 * tt, 0, 5600]; P0[1] = Math.max(heightAt(P0[0], P0[2]) + 260, 620);
      const cp = [P0[0] - lerp(40, 10, k), P0[1] + lerp(-8, 30, k), P0[2] - lerp(70, 260, k)];
      return { set: 'papua', plane: { p: P0, ry: Math.PI / 2, rz: 0.06 }, mb: 0, cam: cam(cp, [P0[0] + lerp(40, 5, k), P0[1] + lerp(4, 40, k), P0[2] + lerp(70, 700, k)], lerp(36, 42, k), { near: 1 }), dof: { cinf: 0 }, shadow: { ext: 3000, c: [P0[0], P0[2] + 1500] } }; }),
    // C29 the valley floor: the team bus on the road among the gardens and the honai, tracked from the air
    S('C29', (u, lf, t) => { const k = E.io(u), tt = t - SH.C29, bx = -1840 + 13 * tt, bz = 650; const hb = heightAt(bx, bz);
      return { set: 'papua', bus: [bx, bz, Math.PI / 2], mb: 0, cam: cam([bx - 20, hb + lerp(14, 11, k), bz - 34], [bx + 9, hb + 1.5, bz + 24], 40, { near: 0.3 }), dof: { cinf: 0 }, shadow: { ext: 120, c: [-1790, 690] } }; }),
    // C30 at the stadium: the bus rolls along the road by the wall, mountains behind (low tracking)
    S('C30', (u, lf, t) => { const tt = t - SH.C30, bz = 110 - 9 * tt; return { set: 'pendidikan', bus: [62, bz, Math.PI], mb: 0.2, cam: cam([52, 1.7, bz - 30], [61, 3.5, bz + 6], 34), dof: { cinf: 0 }, shadow: { ext: 60, c: [60, bz] } }; }),
    // C31 Stadion Pendidikan from above the corner, the green bowl small under the mountains; a slow push-in
    S('C31', (u) => { const k = E.io(u); return { set: 'pendidikan', mb: 0.1, cam: cam(lerp([-50, 48, -230], [-40, 40, -190], k), [0, -4, 60], 34, { near: 0.5 }), dof: { cinf: 0 }, shadow: { ext: 200 } }; }),
    // C32 the tunnel: at boot height, three silhouettes walk toward the light; the camera rises
    S('C32', (u) => { const k = E.io(u); return { set: 'lorong', mb: 0.2, cam: cam([0.1, lerp(0.3, 1.1, k), lerp(2.6, 1.8, k)], [0, lerp(1.0, 1.4, k), -6], 44), dof: { cinf: 2 }, shadow: { ext: 5 } }; }),
    // C33 "Persiwa Wamena.": extreme low angle, a slow tilt up the green shirts, mountains behind; the name in cinematic type
    S('C33', (u, lf, t) => { const k = E.io(u); return { set: 'pendidikan', title: { txt: 'PERSIWA WAMENA', k: clamp((t - 38.5) / 0.35), y: 520, size: 118, logo: 'persiwa', col: '#ffffff' }, ov: { noSub: true }, mb: 0,
      cam: cam([lerp(0.6, -0.6, k), lerp(0.25, 0.45, k), -34.6], [0, lerp(1.0, 1.9, k), -29.6], 40), dof: { cinf: 2 }, shadow: { ext: 8, c: [0, -30] } }; }),
    // C34 the MU No.10 sees them: the music stops; he shrinks a little (close, from the Persiwa side)
    S('C34', (u) => { const k = E.io(u); return { set: 'pendidikan', mb: 0, cam: cam([0.2, 1.25, lerp(-22.4, -22.0, k)], [0, 1.2, -20], 40), dof: { cinf: 4 }, shadow: { ext: 5, c: [0, -20] } }; }),
    // C35 "Lima kosong.": hard cut, the board: PERSIWA WAMENA 5–0 MANCHESTER UNITED
    S('C35', (u) => ({ set: 'skor', ov: { noSub: true }, skor: { home: 'PERSIWA', away: 'MAN UNITED', hs: 5, as: 0, hl: 'persiwa', al: 'mu' }, mb: 0, cam: cam([0, 2.6, lerp(7.2, 6.8, u)], [0, 2.6, 0], 40), dof: { cinf: 0 }, logo: true })),
    // C35b the strategy board now reads "???", the coach staring (silent)
    S('C35b', (u) => { const k = E.io(u); return { set: 'taktik', wbSub: 'STRATEGI', wb: '???', ov: { noSub: true }, mb: 0, cam: cam(lerp([-0.45, 1.5, 2.7], [-0.4, 1.55, 2.35], k), [-0.45, 1.55, -3.3], 46), dof: { cinf: 2 }, shadow: { ext: 5 } }; }),
    // C36 the next day: the scout sprints along the touchline with the contract, the manager behind him with the case
    S('C36', (u, lf, t) => { const d = (t - SH.C36) * 3.2, d2 = (t - SH.C36) * 2.2; return { set: 'pendidikan', paper: { p: [36.3, 1.4, 20 - d - 0.45], rx: -0.3 }, cash: { p: [34.95, 0.62, 23 - d2 - 0.25], ry: Math.PI / 2 }, mb: 0.3,
      cam: cam([33.4, 1.3, 20 - d - 3.6], [36.0, 1.25, 20 - d + 0.6], 46), dof: { cinf: 2 }, shadow: { ext: 10, c: [35, 18 - d] } }; }),
    // C36b the offer: the case opens in front of the Persiwa No.10, he says yes
    S('C36b', (u) => { const k = E.io(u); return { set: 'pendidikan', cash: { p: [30.66, 0.88, 10.62], ry: -1.1 }, mb: 0, cam: cam(lerp([27.2, 1.4, 13.6], [27.8, 1.35, 12.9], k), [30.6, 1.15, 10.4], 42), dof: { cinf: 3 }, shadow: { ext: 6, c: [30.5, 10.5] } }; }),
    // C37 the contract: £80.000.000, the signature writes itself, a camera flash
    S('C37', (u, lf, t) => { const sg = clamp((t - 45.6) / 0.8); return { set: 'kontrak', sign: sg, pen: [0.03 + 0.12 * sg, 0.83, 0.33 - 0.01 * Math.sin(sg * 18)], flash: Math.exp(-Math.pow((t - 46.75) / 0.06, 2)), mb: 0,
      cam: cam([lerp(0.12, 0.04, E.io(u)), lerp(1.5, 1.38, E.io(u)), 0.78], [0.0, 0.8, 0.12], 36), dof: { cinf: 2, focus: 0.7 }, shadow: { ext: 2 } }; }),
    // C37b match cut to Old Trafford: the No.80 presented to a red stand, arms up, the squad clapping
    S('C37b', (u, lf, t) => { const k = E.io(u); return { set: 'ot', sub: { y: 1720 }, flash: 0.6 * Math.exp(-Math.pow((t - 46.95) / 0.07, 2)), mb: 0.1, cam: cam([lerp(0.5, 0.2, k), lerp(0.8, 0.95, k), lerp(23.6, 23.0, k)], [0, 1.6, 19.6], 46), dof: { cinf: 2 }, shadow: { ext: 8, c: [0, 20] } }; }),
    // C38 the statement: the coach at the top table, serious; a slow push; TRUST THE PROCESS.; hard cut to black
    S('C38', (u, lf, t) => { const k = E.io(clamp((t - SH.C38) / 5.2)); return { set: 'konpers', slide: 'rebuild', title: { txt: 'TRUST THE PROCESS.', k: clamp((t - 51.72) / 0.25), y: 560, size: 104 }, black: t > 54.1 ? 1 : 0, label: t <= 54.1, logo: t <= 54.1, ov: { noSub: t > 51.7 },
      mb: 0, cam: cam(lerp([-2.2, 1.25, -0.4], [-2.2, 1.22, -1.5], k), [-2.2, 1.12, -3.3], 40), dof: { cinf: 2 }, shadow: { ext: 5, c: [-2.2, -3] } }; }),
  ].filter((x) => x.dur > 0);
}
