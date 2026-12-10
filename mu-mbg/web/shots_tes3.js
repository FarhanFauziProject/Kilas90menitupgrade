// MU-MBG animation tests G5c (after the G5 hero redesign): A1 = H1 hook (film 0 - 4.86), A4 = H4 tray rain (S19, film 32.65 - 34.50),
// A6 = H6 kitchen chaos (S29, film 55.0 - 58.0). VO timing from vo.js; every reaction is timed from its cause (beats()).
// Render: SHOTS=shots_tes3 python render.py video --fps 24 (audio: audio/tes3.m4a = the same slices of mix.m4a).
// Acting toolkit (sz/act.js): P() keyframed poses (no binary switches), antic() wind-up + overshoot, recoil(), face() expression changes
// with a blink, lookAt() eyes on a world target, beats() action -> reaction chains. Props touch hands / feet through the rig's contact
// marks (on / at, pin, arc in main.js): the drumstick flies between the real positions of the foot at each kick.
import { heroDapur, heroDapur2, heroStadion, heroLight, heroChaos } from './sets/hero.js';
import { E, clamp, lerp, idle, blinkAt, hop, spring, wobble, buzz, P, antic, recoil, face, lookAt, beats } from './sz/act.js';
import { lipsync } from './sz/rig2.js';
import { VO } from './vo.js';
import { T, SUBC as SUBC_FILM } from './shots.js';
import { KLOOK, KLOOK_CLEAN, lensAt } from './shots_hero.js';

export const SUBS = [];
export const END = { top: 'KOMEN A / B / C', big: '', sub: ['FOLLOW KILAS90MENIT'] };
const SC = 1.22;
const cam = (pos, look, fov = 40, o = {}) => ({ pos, look, fov, ...o });
const hd = (a, b) => Math.atan2(b[0] - a[0], b[1] - a[1]) * 180 / Math.PI;
const wt = (k, i, e = 0) => T[k] + VO[k].words[i][e ? 'e' : 's'];
const ramp = (t, a, b, f = E.io) => f(clamp((t - a) / (b - a)));

const WIN = [['A1', 0, 4.86], ['A4', 32.65, 34.5], ['A6', 55.0, 58.0]];
let o = 0; const OFF = WIN.map(([id, a, b]) => { const r = { id, a, b, o }; o += b - a; return r; });
export const SUBC = SUBC_FILM.map((ch) => { const w0 = ch[0][1]; const win = OFF.find((r) => w0 >= r.a - 0.05 && w0 < r.b); return win ? ch.map(([w, s, e]) => [w, s - win.a + win.o, Math.min(e, win.b) - win.a + win.o]) : null; }).filter(Boolean);

const SPK = {}; for (const k in VO) { const w = VO[k].words; SPK[k] = { ...VO[k], lip: lipsync(w), span: [w[0].s - 0.06, w[w.length - 1].e + 0.1] }; }
function speech(k, t) { const S = SPK[k], r = t - T[k] + 0.035; if (r < S.span[0] || r > S.span[1]) return null;
  const i = Math.round(r * 100), e = i >= 0 && i < S.env.length ? S.env.charCodeAt(i) - 48 : 0, v = S.lip(r);
  return { ex: 'talk', talk: 'AEIOUKL'.includes(v) && e < 9 ? 'X' : v, mouthOpen: 0.5 + 0.8 * clamp((e - 12) / 24) }; }
const steam = (t) => [0, 1, 2].map((i) => ({ key: 'steam' + i, kind: 'steam', p: [[1.55, 1.25, -5.9], [2.6, 1.25, -5.9], [3.65, 1.25, -5.9]][i], size: 0.9, aspect: 0.7, k: (t * 0.35 + 0.4 + i * 0.33) % 1, s: 1 }));
const worker = (t, id, x, z, fc, seed) => { const b = Math.sin(t * 5.2 + seed), d = idle(t, seed, 1.2);
  return { id, x, z, scale: SC, face: fc + 8 * Math.sin(t * 0.9 + seed), ex: 'neutral', headNod: 16 + 6 * b, head: d.head, sq: d.sq, hands: { L: [-90, 470 + 25 * b, 200], R: [90, 470 - 25 * b, 200] }, hand: { L: 'grip', R: 'grip' },
    blink: blinkAt(t, [0.7 + seed * 0.3, 2.4 + seed * 0.2]) }; };

export async function augment(SETS) { await heroDapur(SETS.dapur); await heroDapur2(SETS.dapur); await heroStadion(SETS.stadion); heroLight(SETS.dapur); await heroChaos(SETS.dapur); }

export function buildShots() {
  const S = (id, dur, fn) => ({ id, dur, fn });
  return [
    // ---- A1 (film 0 - 4.86). Over the boss's shoulder: he chews, eyes on the match. Ujang is hidden behind the counter; on "dijual" he winds
    // down (anticipation), pops up with overshoot, palm slaps the steel, finger to the phone (hands arrive late), head tilts, one brow up.
    // The boss stops chewing the instant he appears (hold), then only his eyes slide to Ujang. Focus racks phone -> Ujang on the pop.
    // 2.1: whip to the wide; on "dapur" Ujang gathers his arms in and throws them open (asymmetric), the cook waves her ladle late.
    S('A1', 4.86, (u) => { const t = u * 4.86, C = [3.12, 1.58, 2.6], LK = [1.0, 1.12, -2.6], U = [1.15, -2.3], B = [2.42, 1.645];
      const b = beats([['pop', wt('l01', 3) - 0.1], ['slap', 'pop+0.2'], ['point', 'pop+0.3'], ['bosStop', 'pop+0.1'], ['bosLook', 'pop+0.45'], ['whip', 2.1], ['spread', wt('l01', 8) - 0.12]]);
      const sp = speech('l01', t) || {}, phone = lensAt(C, LK, 0.62, 0.03, -0.11), ujHead = [U[0], 1.95, U[1]], bosHead = [B[0], 1.55, B[1]];
      if (t < b.whip) {
        const up = antic(t, b.pop, { pre: 0.16, dip: 0.12, f: 2.8, z: 0.36 }), rack = ramp(t, b.pop + 0.05, b.pop + 0.5);
        const body = P(t, [[0, { y: -0.98, crouch: 40, head: 0, hands: { L: [-150, 420, 200], R: [150, 420, 200] } }],
          [b.pop - 0.16, { y: -0.98, crouch: 40, head: 0, hands: { L: [-150, 420, 200], R: [150, 420, 200] } }],
          [b.pop + 0.12, { y: 0.03, crouch: 18, head: 6, hands: { L: [-200, 560, 240], R: [220, 600, 260] } }, 'out'],
          [b.slap, { y: 0, crouch: 30, head: 12, hands: { L: [-235, 440, 300], R: [260, 600, 290] } }, 'snap'],
          [b.point + 0.12, { y: 0, crouch: 40, head: 15, hands: { L: [-230, 450, 300], R: [250, 470, 380] } }, 'back'],
          [b.whip, { y: 0, crouch: 42, head: 15, hands: { L: [-230, 450, 300], R: [245, 462, 380] } }]]);
        body.y = lerp(-0.98, 0, clamp(up, -0.2, 1.04)) - (up < 0 ? 0.06 : 0);
        const fc = face(t, [[0, { ex: 'neutral', eyes: 'dot' }], [b.pop, { ex: 'smug', eyes: 'wide', brows: { tilt: 0, raise: 0.9, one: 1 } }], [b.point + 0.1, { ex: 'smug', eyes: 'half', brows: { tilt: 0.1, raise: 0.2, one: 1 } }]]);
        const look = t < b.point + 0.15 ? lookAt(cam(C, LK, 34), ujHead, phone) : lookAt(cam(C, LK, 34), ujHead, bosHead);
        const uj = { id: 'ujangR', x: U[0], z: U[1], scale: SC, face: hd(U, [C[0], C[2]]) - 8, cheat: 0.5, ...body, ...fc, ...(sp.ex && t > b.pop ? { talk: sp.talk, mouthOpen: sp.mouthOpen } : {}), mouth: t > b.pop && !sp.ex ? 'smirk' : undefined, look,
          hand: { L: t < b.slap - 0.05 ? 'open' : 'open', R: t < b.point - 0.05 ? 'open' : 'point' }, handDir: { R: lerp(-20, 72, ramp(t, b.point - 0.1, b.point + 0.1)) }, torso: 6 * spring(t, b.pop, 2, 0.5) };
        // the boss: chews (head bob, phone bob) until Ujang appears, freezes (hold), then only his eyes slide to Ujang, brows lift a touch
        const chewing = t < b.bosStop, chew = chewing ? Math.sin(t * 15) : 0, eyeK = ramp(t, b.bosLook, b.bosLook + 0.25);
        const bos = { id: 'bosR', x: B[0], z: B[1], scale: SC, face: 82, crouch: 130 + 6 * chew, ex: 'neutral', eyes: 'dot', mouth: chewing && chew > 0 ? 'wavy' : 'X', headNod: 20 + 2.5 * chew - 4 * recoil(t, b.bosStop, 1, 3, 6),
          look: lerp([0.7, 0.7], [-0.9, -0.2], eyeK), brows: { tilt: 0, raise: 0.35 * eyeK }, hands: { L: [200, 520, 300], R: [320, 500, 200] }, hand: { L: 'grip', R: 'grip' } };
        return { set: 'dapur', sun: [-30, 22, 6], sunI: 3.0, sunCol: '#fff1de', mb: 0, look: KLOOK_CLEAN, vig: 0.42, cam: cam(C, LK, 34), dof: { cinf: 12, focus: lerp(0.68, 5.0, rack), cmax: 8 },
          props: { hp: { cp: [0.03, -0.11 + 0.004 * chew, 0.62], tilt: -4 + 1.2 * chew, roll: -6, yaw: 8, s: 0.8 }, calc: { v: '0', unit: 'US$' }, beams: {} },
          actors: [bos, uj, worker(t, 'petugasR2', -0.9, -4.5, 70, 1), worker(t, 'petugasR3', 2.9, -5.05, 160, 3)], fx: steam(t), subY: 1720 }; }
      const g = P(t, [[b.whip, { L: [-150, 540, 120], R: [150, 540, 120] }], [wt('l01', 4) + 0.05, { L: [-200, 600, 150], R: [210, 640, 150] }, 'back'], [wt('l01', 6), { L: [-160, 560, 120], R: [200, 820, 120] }, 'back'], [wt('l01', 7) + 0.1, { L: [-170, 560, 120], R: [210, 860, 120] }], [b.spread - 0.2, { L: [-120, 500, 120], R: [130, 520, 120] }, 'io']]), w = ramp(t, b.whip, b.whip + 0.24, E.io), C2 = [1.75, 1.5, 1.05], L2 = [0.75, 1.3, -3.2], open = antic(t, b.spread, { pre: 0.2, dip: 0.35, f: 2.4, z: 0.4 }), turn = ramp(t, b.whip, b.spread, E.io);
      const uj = { id: 'ujangR', x: U[0], z: U[1], scale: SC, face: lerp(hd(U, [C2[0], C2[2]]) - 45, hd(U, [C2[0], C2[2]]), turn), cheat: 0.4, cheatB: 0.3, ...sp, eyes: open > 0.5 ? 'happy' : 'wide', look: [lerp(-0.6, 0.2, turn), 0.2],
        brows: { tilt: -0.2, raise: 0.5 + 0.4 * clamp(open, 0, 1), one: 0.5 }, head: 8 * clamp(open, 0, 1) + 3 * wobble(t, b.spread + 0.1, 1, 2.5, 4),
        hands: { L: lerp(g.L, [-330, 820, 40], open), R: lerp(g.R, [290, 700, 60], open) }, hand: { L: 'open', R: t < b.spread - 0.1 && t > wt('l01', 6) - 0.05 ? 'point' : 'open' }, handDir: { L: -150, R: t < b.spread - 0.1 ? -70 : -25 },
        leanF: 4 - 8 * open, headNod: -8 * clamp(open, 0, 1), crouch: 20 * clamp(-open * 3, 0, 1) };
      const wave = spring(t, b.spread + 0.3, 2.2, 0.4);
      const p2 = { id: 'petugasR2', x: -0.35, z: -4.3, scale: SC, face: lerp(20, 170, ramp(t, b.spread, b.spread + 0.3)), ex: wave > 0.5 ? 'happy' : 'neutral', eyes: wave > 0.5 ? 'happy' : 'dot',
        hands: { L: [-120, 480, 160], R: lerp([140, 520, 180], [220, 860, 60], wave) }, hand: { L: 'grip', R: 'open' }, handDir: { R: -60 }, tool: 'sutil', toolHand: 'R', toolAng: lerp(0.6, -0.2, spring(t, b.spread + 0.38, 2.2, 0.35)) };
      return { set: 'dapur', sun: [-30, 22, 6], sunI: 3.0, sunCol: '#fff1de', mb: t < b.whip + 0.26 ? 1 : 0, look: KLOOK_CLEAN, vig: 0.42, cam: cam(lerp(C, C2, w), lerp(LK, L2, w), lerp(34, 50, w)),
        dof: { cinf: 8, focus: 4.6, cmax: 6 }, props: { calc: { v: '0', unit: 'US$' }, beams: {} },
        actors: [uj, p2, worker(t, 'petugasR3', 2.9, -5.05, 160, 3), worker(t, 'petugasR1', -1.4, -3.0, 170, 2)], fx: steam(t), subY: 1480 }; }),

    // ---- A4 (film 32.65 - 34.50, "tiga belas miliar ompreng."). Pitch level. The first tray drops into the foreground on "tiga" and bounces
    // twice (rice splash on each hit); the rain falls in three layers (hero trays at the lens, the mid rain, the far specks); the steward
    // tracks one tray coming down, flinches before it hits (anticipation), it clangs off his umbrella on "miliar" (the canopy recoils, the
    // tray flips away), he peeks out (hold) as another lands at his feet on "ompreng".
    S('A4', 1.85, (u) => { const t = 32.65 + u * 1.85, lt = u * 1.85, CP = [-33, 0.62, 20], CL = [-10, 5.0, 9], ST = [-26.6, 17.2];
      const b = beats([['land1', wt('l08', 5) + 0.06], ['clang', wt('l08', 6)], ['flinch', 'clang-0.18'], ['peek', 'clang+0.45'], ['land2', wt('l08', 7) + 0.1]]);
      const CPm = lerp(CP, lensAt(CP, CL, 0.35, 0, 0.02), E.io(u)), pin = ramp(t, wt('l08', 6) - 0.08, wt('l08', 6) + 0.3), CLm = lerp(CL, [-26.3, 2.1, 16.7], pin), FOV = lerp(54, 42, pin), A = (d, x, y, rx, ry, rz) => [...lensAt(CP, CL, d, x, y), rx, ry, rz];
      // tray 1: falls to the grass near the lens, two decaying bounces
      const G1 = lensAt(CP, CL, 2.1, 0.12, -0.6), dt1 = t - b.land1, y1 = dt1 < 0 ? 0.02 + 4.9 * dt1 * dt1 * 1.0 : 0.02 + Math.abs(Math.sin(dt1 * 9)) * 0.22 * Math.exp(-dt1 * 4.5);
      const tr1 = [G1[0], Math.min(6, y1), G1[2], dt1 < 0 ? -0.6 + dt1 * 4 : 0.45 * Math.exp(-dt1 * 3) * Math.cos(dt1 * 12), 0.5, 0.1 + (dt1 < 0 ? dt1 * 3 : 0)];
      // tray 3: onto the umbrella, then flipped away up and right
      const top = [ST[0] + 0.1, 2.4, ST[1] + 0.35], dt3 = t - b.clang, tr3 = dt3 < 0 ? [top[0], top[1] - dt3 * 9 - 4.9 * dt3 * dt3, top[2] + dt3 * 1.4, 0.45 + dt3 * 5, 0.4, -0.75] : [top[0] - 0.2 * dt3, top[1] + 3.0 * dt3 - 4.9 * dt3 * dt3, top[2] + 2.0 * dt3, 0.45 + dt3 * 11, 0.4, -0.75 + dt3 * 7];
      const dt4 = t - b.land2, G4 = [ST[0] + 0.9, 0.02, ST[1] + 0.8], tr4 = [G4[0], dt4 < 0 ? 0.02 + 4.9 * dt4 * dt4 * 1.3 : 0.02 + Math.abs(Math.sin(dt4 * 10)) * 0.15 * Math.exp(-dt4 * 5), G4[2], dt4 < 0 ? 1 + dt4 * 3 : 0.1, 1.2, 0.3];
      const tr2 = A(2.6 + lt * 0.4, -0.42 - lt * 0.1, 0.9 - lt * 2.4, -1.05 + lt * 3, -0.6, -0.5 + lt * 2);
      const hitU = recoil(t, b.clang, 1, 3.2, 5), cr = P(t, [[32.65, { crouch: 20 }], [b.flinch, { crouch: 20 }], [b.clang, { crouch: 90 }, 'snap'], [b.peek, { crouch: 70 }], [34.5, { crouch: 55 }, 'out']]);
      const lookS = t < b.clang + 0.05 ? lookAt(cam(CPm, CLm, FOV), [ST[0], 2.0, ST[1]], tr3.slice(0, 3), 3) : t < b.peek ? [0, -0.2] : lookAt(cam(CPm, CLm, FOV), [ST[0], 2.0, ST[1]], tr3.slice(0, 3), 3);
      const fc = face(t, [[32.65, { ex: 'scared', eyes: 'wide', brows: { tilt: -1, raise: 1 } }], [b.clang, { ex: 'scared', eyes: 'squint', brows: { tilt: -1, raise: 0.4 } }], [b.peek, { ex: 'scared', eyes: 'wide', brows: { tilt: -1, raise: 1 } }]]);
      const spl = [];
      if (dt1 > 0) spl.push([G1[0], 0.04, G1[2], clamp(dt1 / 0.45), 0.55]); if (dt3 > 0) spl.push([top[0] + 0.25, 2.5, top[2], clamp(dt3 / 0.4), 0.35]); if (dt4 > 0) spl.push([G4[0], 0.04, G4[2], clamp(dt4 / 0.4), 0.5]);
      return { set: 'stadion', props: { heap: { level: 0 }, rain: { n: 220, t: lt }, hujanMid: { t: lt }, h4lantai: {}, rumput: { c: [-30, 17], r: 9 },
          omprengHero: { list: [tr1, tr2, tr3, A(6.0, -0.9, 1.1 + 2 - lt * 5, -0.5 + lt, 1.6, 0.9 + lt * 2), tr4] }, cipratan: { list: spl },
          payung: { p: [ST[0] + 0.22, 1.45 - 0.08 * clamp(cr.crouch / 90, 0, 1), ST[1] + 0.05], r: [0.15 + 0.12 * hitU, 0, -0.32 - 0.2 * hitU] } },
        actors: [{ id: 'satpamR1', x: ST[0], z: ST[1], scale: 1.12, face: hd(ST, [CP[0], CP[2]]) + 15, cheat: 0.4, ...fc, sweat: true, look: lookS, crouch: cr.crouch, leanF: -12 - 6 * hitU, head: 10 + 6 * hitU,
          hands: { L: lerp([-210, 700, 120], [-170, 820, 160], clamp(cr.crouch / 90, 0, 1)), R: [120, 820 - 40 * clamp(cr.crouch / 90, 0, 1), 60] }, hand: { L: 'open', R: 'grip' }, handDir: { L: -150 } }],
        mb: 0.5, look: { hdri: 'kloofendal_48d_partly_cloudy_puresky', envI: 1.15, bloom: 0.35, curve: 0.2, sat: 1.06 }, vig: 0.45,
        cam: cam(CPm, CLm, FOV, { roll: 0.6 * buzz(t, b.land1, 1, 14, 8) }), dof: { cinf: 3, focus: 5.0, cmax: 6 }, shadow: { ext: 40, c: [-26, 12] }, subY: 1500 + 260 * pin }; }),

    // ---- A6 (film 55.0 - 58.0, "C... MU-nya disuruh masak di dapur Ujang?"). One chain, each beat caused by the last:
    // #10 keeps the drumstick up (three touches, cocky, eyes on it) -> overhits it (big wind-up) -> it sails into the wok -> the wok flares ->
    // #4 jumps back from the flame -> his elbow sends a tray off the rack -> #9 heads it on reflex -> rice rains on #10, who goes from proud to
    // surprised to panicked to embarrassed. Camera locked; a small kick on the flare. The alarm only starts with the flare.
    S('A6', 3.0, (u) => { const t = 55.0 + u * 3.0, C = [2.7, 1.25, 3.15], LK = [2.6, 1.15, -5.5], P10 = [2.88, 0.45], P9 = [1.75, -2.1], P4 = [2.05, -4.9], WOK = [2.6, 1.05, -5.9];
      const b = beats([['k1', 55.14], ['k2', 55.52], ['k3', 55.9], ['over', 56.3], ['inWok', wt('l11', 15) - 0.02], ['jump', 'inWok+0.06'], ['launch', 'inWok+0.24'], ['header', 57.3], ['rice', 'header+0.28'], ['shame', 'rice+0.12']]);
      const KS = [b.k1, b.k2, b.k3, b.over], pin = (k) => [k, 'pemainR2', 'footL'];
      // the drumstick: in from above to the first touch, arcs between the real foot positions at each touch, then off the big kick into the wok
      let ayam = null; if (t < b.k1) ayam = { arc: { a: [55.0, 'pemainR2', 'handL'], b: pin(b.k1), k: E.in(clamp((t - 55.0) / (b.k1 - 55.0))), h: 0.05 } };
      else if (t < b.over) { const i = KS.findIndex((k, j) => t >= k && t < KS[j + 1]); ayam = { arc: { a: pin(KS[i]), b: pin(KS[i + 1]), k: (t - KS[i]) / (KS[i + 1] - KS[i]), h: 0.6 } }; }
      else if (t < b.inWok) ayam = { arc: { a: pin(b.over), b: WOK, k: (t - b.over) / (b.inWok - b.over), h: 2.3 } };
      if (ayam) Object.assign(ayam, { off: [0.07, 0.05, 0.03], r: [0.25 + t * 7, 0.3, 1.45 + t * 3], s: t > b.over ? 1.9 : 1.5 });
      // #10's left foot: up to meet each touch (wind-up dip before, follow-through after); the over-kick swings high
      const footKeys = [[55.0, 250]]; for (const k of [b.k1, b.k2, b.k3]) footKeys.push([k - 0.13, 230, 'io'], [k, 360, 'snap'], [k + 0.12, 300, 'out']);
      footKeys.push([b.over - 0.2, 150, 'io'], [b.over, 470, 'snap'], [b.over + 0.25, 380, 'out'], [b.inWok + 0.1, 0, 'io']);
      const lift = P(t, footKeys.map(([tt, v, e]) => [tt, { v }, e])).v;
      const jy = ayam ? clamp(4 * ((t - KS.find((k, j) => t >= k && (!KS[j + 1] || t < KS[j + 1])) || t) / 0.38) * (1 - 0)) : 0;
      const f10 = face(t, [[55.0, { ex: 'smug', eyes: 'half', brows: { tilt: 0, raise: 0.3, one: 0.6 } }], [b.over - 0.2, { ex: 'effort', eyes: 'squint', brows: { tilt: 0.6, raise: 0 } }],
        [b.over + 0.22, { ex: 'shock', eyes: 'wide', brows: { tilt: -0.5, raise: 1 } }], [b.jump + 0.3, { ex: 'scared', eyes: 'wide', brows: { tilt: -1, raise: 1 } }], [b.shame, { ex: 'sad', eyes: 'sad', mouth: 'wavy', brows: { tilt: -1, raise: 0.4 } }]]);
      const look10 = t < b.over + 0.1 ? [0.35, lerp(0.95, 0.2, Math.sin(Math.PI * clamp(((t - 55.0) % 0.38) / 0.38)))] : t < b.inWok + 0.4 ? lookAt(cam(C, LK, 56), [P10[0], 1.9, P10[1]], WOK) : t < b.rice ? lookAt(cam(C, LK, 56), [P10[0], 1.9, P10[1]], [P9[0], 2.2, P9[1]]) : [0.1, 0.9];
      const bal = 40 * Math.sin(t * 8.3);   // the balancing arm keeps moving while he juggles
      const body10 = P(t, [[55.0, { torso: 8, crouch: 30, headNod: 26, hands: { L: [-360, 700, -60], R: [330, 560, -20] } }], [b.over - 0.2, { torso: 14, crouch: 60, headNod: 30, hands: { L: [-330, 620, -80], R: [360, 700, -20] } }],
        [b.over, { torso: -6, crouch: 10, headNod: 10, hands: { L: [-300, 820, -60], R: [380, 520, 0] } }, 'snap'], [b.over + 0.3, { torso: -4, crouch: 20, headNod: 0, hands: { L: [-260, 760, -60], R: [360, 600, 0] } }],
        [b.jump + 0.3, { torso: 0, crouch: 50, headNod: 4, hands: { L: [-130, 930, 80], R: [150, 950, 80] } }, 'back'], [b.shame, { torso: 6, crouch: 70, headNod: 24, hands: { L: [-120, 900, 60], R: [300, 560, 40] } }, 'io'], [58.0, { torso: 6, crouch: 72, headNod: 26, hands: { L: [-110, 905, 60], R: [300, 560, 40] } }]]);
      if (t < b.over) body10.hands = { ...body10.hands, L: [body10.hands.L[0], body10.hands.L[1] + bal, body10.hands.L[2]] };
      const p10 = { id: 'pemainR2', x: P10[0], z: P10[1], scale: SC, face: 35, cheat: 0.55, num: 10, ...body10, ...f10, look: look10, head: -8 + 4 * wobble(t, b.shame, 1, 2, 3), sweat: t > b.jump,
        feet: { L: [-320, lift, 80, 45 * clamp(lift / 300)], R: [30, 0, -20, 0] }, hand: { L: t > b.shame ? 'open' : 'open', R: 'open' }, handDir: { L: t > b.jump + 0.2 ? -60 : t < b.over + 0.3 ? -20 : -90, R: 15 } };
      // the wok: a cooking flame, a flare when the drumstick lands, then it burns on bigger; smoke grows from it
      const fl = t < b.inWok ? 0.55 : 1.25 + 0.75 * Math.exp(-(t - b.inWok) * 3.5);
      // #4: stirring, focused -> the flare throws him back (recoil, no wind-up: surprise) -> panic, sodet up, waving
      const j4 = spring(t, b.jump, 3, 0.35), f4 = face(t, [[55.0, { ex: 'effort', eyes: 'squint', brows: { tilt: 0.4, raise: 0 } }], [b.jump, { ex: 'scared', eyes: 'wide', brows: { tilt: -1, raise: 1 } }]]);
      const stir = t < b.jump ? Math.sin(t * 9) : 0, wave4 = t > b.jump + 0.25 ? Math.sin((t - b.jump) * 16) : 0;
      const p4 = { id: 'pemainR1', x: P4[0] - 0.1 * j4, z: P4[1] + 0.35 * j4, scale: SC, face: lerp(200, 25, ramp(t, b.jump, b.jump + 0.2, E.out)), cheat: 0.7, cheatB: 0.6, num: 4, ...f4, sweat: t > b.jump,
        leanF: lerp(10, 18, j4), torso: 10 * j4, look: t < b.jump ? [0.3, 0.8] : [-0.6, -0.4], hands: { L: lerp([-120, 520, 160], [-260, 820, 60], j4), R: lerp([150 + 40 * stir, 540, 200], [200 + 60 * wave4, 860, 120], j4) },
        hand: { L: 'open', R: 'grip' }, tool: 'sutil', toolHand: 'R', toolAng: t < b.jump ? 0.9 + 0.3 * stir : -0.3 + 0.5 * wave4 };
      // the tray: knocked off the rack by #4's elbow, arcs to #9's head (contact at the header), then off it to the floor, rice bursting
      let tray = null; if (t >= b.launch && t < b.header) tray = { arc: { a: [2.35, 1.1, -4.85], b: [b.header, 'pemainR3', 'head'], k: E.lin((t - b.launch) / (b.header - b.launch)), h: 0.7 }, off: [0, 0.32, 0], r: [0.9 + t * 9, 0.5, -0.7], b: 0 };
      else if (t >= b.header) tray = { arc: { a: [b.header, 'pemainR3', 'head'], b: [1.2, 0.05, -0.4], k: clamp((t - b.header) / 0.55), h: 0.8 }, off: [0, 0.32, 0], r: [0.9 + t * 11, 0.5, -0.7 + (t - b.header) * 8], b: clamp((t - b.header) * 3) };
      // #9: sees it coming (eyes track), winds down, hops into the header, then wobbles, dazed
      const J = hop(t, b.header - 0.06, { h: 0.16, pre: 0.16, dur: 0.3 }), f9 = face(t, [[55.0, { ex: 'neutral', eyes: 'dot' }], [b.launch + 0.05, { ex: 'effort', eyes: 'wide', brows: { tilt: 0.5, raise: 0.6 } }], [b.header + 0.05, { ex: 'shock', eyes: 'squint', brows: { tilt: -0.6, raise: 1 } }]]);
      const look9 = t < b.launch ? [0.5, 0.3] : t < b.header ? lookAt(cam(C, LK, 56), [P9[0], 2.0, P9[1]], [lerp(2.35, P9[0], (t - b.launch) / (b.header - b.launch)), 2.4, lerp(-4.85, P9[1], (t - b.launch) / (b.header - b.launch))], 4) : [0, -0.6];
      const p9 = { id: 'pemainR3', x: P9[0], z: P9[1], y: J.y, sq: J.sq, crouch: J.crouch, scale: SC, face: 20 + 25 * ramp(t, b.launch, b.launch + 0.3), cheat: 0.5, num: 9, ...f9, look: look9,
        head: 18 * clamp(1 - (t - b.header) * 3) * (t > b.header ? 1 : 0) + 12 * wobble(t, b.header, 1, 3, 3), leanF: -14 + 12 * wobble(t, b.header, 1, 2.2, 3),
        hands: { L: [-260, 640 - 120 * ramp(t, b.launch, b.header), 80], R: [240, 760 - 160 * ramp(t, b.launch, b.header), 60] }, hand: { L: 'open', R: 'open' }, handDir: { L: -140, R: -40 } };
      const kick = buzz(t, b.inWok, 0.025, 16, 7);
      const rice = t > b.rice ? { list: [[P10[0] - 0.1, 2.3 - 1.5 * clamp((t - b.rice) / 0.4), P10[1], 0.3 + 0.7 * clamp((t - b.rice) / 0.4), 0.6]] } : null;
      return { set: 'dapur', sun: [-30, 22, 6], sunI: 1.4, sunCol: '#ffe2c0', mb: 0.6, look: { ...KLOOK_CLEAN, hemi: ['#a9bcd8', '#3e3a3a', 0.45], envI: 0.42, bloom: 0.5 }, vig: 0.5,
        cam: cam([C[0] + kick, C[1] + kick * 0.5, C[2]], LK, 56), dof: { cinf: 6, focus: 2.85, cmax: 6 },
        props: { kacau: { t: t > b.inWok ? t : 0 }, rusuh: {}, api: { k: fl, t }, ...(ayam ? { ayamBola: ayam } : {}), ...(tray ? { terbang: tray } : {}), ...(rice ? { cipratan: rice } : {}) },
        actors: [p10, p9, p4],
        fx: [{ key: 'smoke1', kind: 'smoke', p: [2.6, 1.9, -5.9], size: 1.2 + 0.4 * (fl - 0.55), k: (t * 0.3) % 1, depth: true }, { key: 'smoke2', kind: 'smoke', p: [2.3, 2.85, -6.0], size: 1.6 + 0.5 * (fl - 0.55), k: (t * 0.25 + 0.5) % 1, depth: true }], subY: 1600 }; }),
  ];
}
