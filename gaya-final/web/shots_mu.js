// Episode "MU pindah ke Liga Indonesia" (Kilas90Menit, satir fiktif) — SHOTFILE=mu. Draft 1, cuts 1–7 (0–8.6 s) for the first
// storyboard. VO: ep-mu/audio/vo_take1.mp3 (Mangili), word times ep-mu/audio/vo_take1_words.json. Shot list: ep-mu/SHOTLIST.md.
// Cast on rig C (sz/rig2.js pemain/jas): MU players muA/muB, the coach, the manager. Worlds: ep_mu/sets.js.
import { E, clamp, lerp, idle, blinkAt } from './sz/act.js';
import { pemain, jas, drawRig } from './sz/rig2.js';
import { CHARS } from './sz/cards.js';
import { LIGHTS } from './gf/lights.js';
import { loadEp, ruangGanti, kantor, globe, awan, ll2v } from './ep_mu/sets.js';

export const LABEL = 'SIMULASI FIKTIF / SATIR';
// ---------- cast ----------
const MU = { shirt: '#d61f26', trim: '#ffffff', shorts: '#ffffff', socks: '#121214', boots: '#141416', crest: '#f4c430' };
const CAST = {
  muA: pemain({ kit: { ...MU, num: 10 }, skin: '#f1d3bd', hair: 'crop', hairCol: '#5a3b22' }),
  muB: pemain({ kit: { ...MU, num: 7 }, skin: '#7a4a2e', hair: 'buzz', hairCol: '#151010' }),
  pelatih: jas({ suit: '#1d2230', shirt: '#c8141c', tie: null, hair: 'side', hairCol: '#8a8a8a', skin: '#e9c8ae' }),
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
export const SH = { C01: 0, C02: 1.3, C03: 2.4, C04: 3.7, C05: 4.8, C06: 6.1, C07: 7.4, END: 8.6 };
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
  return A;
}

export async function buildSets() { await loadEp(); return { ruang: ruangGanti(), kantor: kantor(), globe: globe(), awan: awan() }; }

export function buildShots() {
  const LIGHT = { C01: 'mu_dingin', C02: 'mu_dingin', C03: 'mu_kantor', C04: 'mu_layar', C05: 'mu_kantor', C06: 'mu_angkasa', C07: 'mu_langit' };
  const ids = Object.keys(SH);
  const S = (id, fn, su) => ({ id, dur: SH[ids[ids.indexOf(id) + 1]] - SH[id], fn: (u, lf, t) => ({ light: LIGHT[id], t, actors: cast(t), ...fn(u, lf, t) }), su });
  const gdir = (lat, lon, d) => ll2v(lat, lon, d).toArray();
  return [
    // C01 COVER/hook: close on the No.10 slumped on the bench, head down; a slow dolly out reveals the lockers and the crest (frame 0 = cover)
    S('C01', (u) => { const k = E.io(u); return { set: 'ruang', mb: 0, cam: cam(lerp([-0.15, 1.12, -0.55], [0.15, 1.3, 0.75], k), lerp([-0.3, 0.98, -2.3], [0.0, 1.05, -2.5], k), lerp(40, 46, k)), dof: { cinf: 2 }, shadow: { ext: 5 } }; }, 0.05),
    // C02 the coach by the rain window, both hands go to his head; medium, a little from below
    S('C02', (u) => { const k = E.io(u); return { set: 'ruang', mb: 0.3, cam: cam(lerp([-0.4, 1.15, 1.2], [-0.6, 1.12, 0.95], k), [-2.4, 1.45, -0.6], 36), dof: { cinf: 4 }, shadow: { ext: 5 } }; }),
    // C03 the office, over the manager's shoulder: the laptop, the query typing itself
    S('C03', (u, lf, t) => { const k = E.io(u); return { set: 'kantor', type: clamp((t - 2.5) / 1.05), res: 0, mb: 0.2, cam: cam(lerp([1.3, 1.5, 0.35], [1.15, 1.42, 0.05], k), [0.42, 0.9, -1.27], 30), dof: { cinf: 3, focus: 1.7 }, shadow: { ext: 4 } }; }),
    // C04 punch-in on the screen: the results, Indonesia highlighted
    S('C04', (u, lf, t) => { const k = E.snap(clamp(u * 3)); return { set: 'kantor', type: 1, res: clamp((t - 3.85) / 0.3), mb: 0, cam: cam(lerp([0.37, 0.95, -0.66], [0.37, 0.93, -0.78], k), [0.37, 0.89, -1.27], 30), dof: { cinf: 0 }, shadow: { ext: 3 } }; }),
    // C05 a player at the wall map jabs Indonesia, eyes wide (the "solution"); a quick comic punch-in on the jab
    S('C05', (u, lf, t) => { const k = sm(5.25, 5.4, t); return { set: 'kantor', type: 1, res: 1, pin: clamp((t - 5.25) / 0.2), mb: 0.3, sub: { y: 520 }, cam: cam(lerp([-1.85, 1.22, 0.5], [-2.4, 1.25, -0.15], k), lerp([-3.5, 1.38, -1.2], [-3.6, 1.45, -1.32], k), lerp(46, 40, k)), dof: { cinf: 3 }, shadow: { ext: 5 } }; }),
    // C06 the globe: the camera swings from Europe to Asia as the arc draws from Manchester to Jakarta, the plane at its head
    S('C06', (u, lf, t) => { const k = E.io(u); return { set: 'globe', arc: clamp((t - 6.15) / 1.15), spin: 0, mb: 0, cam: cam(gdir(lerp(38, 12, k), lerp(25, 95, k), 21), [0, 0, 0], 40), dof: { cinf: 0 }, logo: true }; }),
    // C07 above the clouds: the airliner cruising past, tracked from the side, a slight bank
    S('C07', (u, lf, t) => { const k = E.io(u), z = (t - 7.4) * 70; return { set: 'awan', planeZ: z, bank: 0.05 * Math.sin(u * 2), cam: cam([42, 4, z + 48 - 14 * k], [0, -4, z - 2], 42), mb: 0, dof: { cinf: 0 }, shadow: { ext: 40 } }; }),
  ];
}
