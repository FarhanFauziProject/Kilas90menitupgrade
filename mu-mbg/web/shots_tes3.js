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

const WIN = [['A1', 0, 4.86], ['A4', 32.65, 34.5], ['A6', 55.0, 58.9]];
let o = 0; const OFF = WIN.map(([id, a, b]) => { const r = { id, a, b, o }; o += b - a; return r; });
let tt = (id, f) => { const w = OFF.find((r) => r.id === id); return f - w.a + w.o; };
export const useFilmTime = () => { tt = (id, f) => f; };   // shots_film.js places these shots at their film times: pins are posed in film time   // film time -> this test's timeline (pins are posed on the timeline)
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
      // G6: the steward SEES the main tray coming (33.30: shoulders up, knees bend, head pulls in), it hits the umbrella at 33.57 (the
      // canopy tilts ~18 deg, wrist, elbow and shoulder give together), he peeks out at 33.85 and jumps as another lands at his feet.
      // The umbrella's grip is the steward's rendered hand (contact mark), in every pose.
      const b = beats([['land1', wt('l08', 5) + 0.06], ['see', 33.3], ['clang', 33.57], ['peek', 33.85], ['land2', 33.97]]);
      const CPm = lerp(CP, lensAt(CP, CL, 0.35, 0, 0.02), E.io(u)), pin = ramp(t, b.see - 0.15, b.clang + 0.1), CLm = lerp(CL, [-26.3, 2.1, 16.7], pin), FOV = lerp(54, 40, pin), A = (d, x, y, rx, ry, rz, sc) => [...lensAt(CP, CL, d, x, y), rx, ry, rz, sc];
      const CAM = cam(CPm, CLm, FOV);
      // tray 1: falls to the grass near the lens, two decaying bounces
      const G1 = lensAt(CP, CL, 2.1, 0.12, -0.6), dt1 = t - b.land1, y1 = dt1 < 0 ? 0.02 + 4.9 * dt1 * dt1 * 1.0 : 0.02 + Math.abs(Math.sin(dt1 * 9)) * 0.22 * Math.exp(-dt1 * 4.5);
      const tr1 = [G1[0], Math.min(6, y1), G1[2], dt1 < 0 ? -0.6 + dt1 * 4 : 0.45 * Math.exp(-dt1 * 3) * Math.cos(dt1 * 12), 0.5, 0.1 + (dt1 < 0 ? dt1 * 3 : 0)];
      // the umbrella: tilt (rad about the view axis) and a dip of the hand on the hit, both springing back
      const hitU = recoil(t, b.clang, 1, 2.6, 4.2), tilt = 0.32 * clamp(hitU, -0.4, 1);
      // tray 3 (the main one, 30 % bigger): falls onto the top of the canopy (the grip, as drawn at the hit, plus the shaft), then flips away right
      // G6a polish: placed relative to the canopy apex as RENDERED this frame (onProp payung / top), so it touches the cloth, not a guess
      // from the hand: falls in, rests on the apex for 0.14 s (the umbrella gives under it), then slides off the low side and drops
      const dt3 = t - b.clang, REST = [0.08, 0.27, 0.02], kIn = E.in(clamp((t - (b.clang - 0.62)) / 0.62)), kOut = clamp((dt3 - 0.14) / 0.7);
      const tr3off = dt3 < 0 ? lerp([-0.45, 4.2, -0.7], REST, kIn) : dt3 < 0.14 ? REST : [0.5 * kOut, 0.05 + 0.5 * kOut - 3.1 * kOut * kOut, 1.8 * kOut];
      const tr3p = { onProp: 'payung', anchor: 'top', off: tr3off };
      const tr3r = dt3 < 0 ? [0.35 + 0.4 * (1 - kIn), 0.5, 1.05 - 1.4 * (1 - kIn)] : dt3 < 0.14 ? [0.35, 0.5, 1.05 - tilt] : [0.35 + kOut * 7, 0.5, 1.05 - tilt + kOut * 5];
      const dt4 = t - b.land2, G4 = [ST[0] + 0.55, 0.02, ST[1] - 0.6], tr4 = [G4[0], dt4 < 0 ? 0.02 + 4.9 * dt4 * dt4 * 1.3 : 0.02 + Math.abs(Math.sin(dt4 * 10)) * 0.15 * Math.exp(-dt4 * 5), G4[2], dt4 < 0 ? 1 + dt4 * 3 : 0.1, 1.2, 0.3, 1.15];
      const tr2 = A(2.6 + lt * 0.4, -0.42 - lt * 0.1, 0.9 - lt * 2.4, -1.05 + lt * 3, -0.6, -0.5 + lt * 2);
      // body: rest -> anticipation (sees it) -> hit (gives) -> hold, hunched -> peek (leans out from under it) -> the jump at his feet
      const body = P(t, [[32.65, { crouch: 20, headNod: 0, leanF: -10, head: 4, hands: { L: [-210, 700, 120], R: [140, 860, 60] } }],
        [b.see, { crouch: 20, headNod: 0, leanF: -10, head: 4, hands: { L: [-210, 700, 120], R: [140, 860, 60] } }],
        [b.see + 0.16, { crouch: 70, headNod: 22, leanF: -4, head: 0, hands: { L: [-170, 700, 230], R: [150, 880, 60] } }, 'out'],   // shoulders up, knees bend, head in, the free forearm comes up beside his head
        [b.clang - 0.02, { crouch: 76, headNod: 24, leanF: -4, head: 0, hands: { L: [-170, 730, 240], R: [150, 872, 60] } }],
        [b.clang + 0.1, { crouch: 110, headNod: 30, leanF: 2, head: -8, hands: { L: [-170, 740, 240], R: [190, 820, 60] } }, 'snap'],   // the hit pushes the arms and the body down
        [b.peek, { crouch: 92, headNod: 18, leanF: 0, head: -4, hands: { L: [-170, 730, 240], R: [165, 850, 60] } }, 'out'],
        [b.peek + 0.15, { crouch: 86, headNod: 10, leanF: -2, head: 22, lean: 9, hands: { L: [-150, 640, 220], R: [160, 855, 60] } }, 'io'],   // peeks out sideways
        [34.5, { crouch: 80, headNod: 12, leanF: -2, head: 20, lean: 8, hands: { L: [-150, 640, 220], R: [160, 856, 60] } }]]);
      const jump = hop(t, b.land2 + 0.02, { h: 0.12, pre: 0.02, dur: 0.28 });
      const fc = face(t, [[32.65, { ex: 'scared', eyes: 'dot', brows: { tilt: -0.6, raise: 0.6 } }], [b.see, { ex: 'scared', eyes: 'wide', brows: { tilt: -1, raise: 1 } }],
        [b.clang, { ex: 'scared', eyes: 'squint', brows: { tilt: -1, raise: 0.4 } }], [b.peek, { ex: 'scared', eyes: 'wide', brows: { tilt: -1, raise: 1 } }], [b.land2 + 0.02, { ex: 'shock', eyes: 'wide', brows: { tilt: -0.6, raise: 1 } }]]);
      const spl = []; if (dt3 > 0 && dt3 < 0.9) spl.push([ST[0] + 0.18, 2.62, ST[1] + 0.62, clamp(dt3 / 0.5), 0.5]); if (dt1 > 0) spl.push([G1[0], 0.04, G1[2], clamp(dt1 / 0.45), 0.55]); if (dt4 > 0) spl.push([G4[0], 0.04, G4[2], clamp(dt4 / 0.4), 0.5]);
      const props = { heap: { level: 0 }, rain: { n: 220, t: lt }, hujanMid: { t: lt }, h4lantai: {}, rumput: { c: [-30, 17], r: 9, sat: 0.86 },
        omprengHero: { list: [tr1, tr2, null, A(6.0, -0.9, 1.1 + 2 - lt * 5, -0.5 + lt, 1.6, 0.9 + lt * 2), tr4] }, cipratan: { list: spl },
        payung: { on: 'satpamR1', at: 'handR', off: [0, 0, 0], r: [0.12, 0, -0.3 - tilt] }, ompreng3: { ...tr3p, r: tr3r, s: 1.6 } };
      return { set: 'stadion', props,
        actors: [{ id: 'satpamR1', x: ST[0], z: ST[1], y: jump.y, scale: 1.12, face: hd(ST, [CP[0], CP[2]]) + 15, cheat: 0.4, ...fc, sweat: true, ...body,
          lookProp: t < b.clang + 0.05 ? 'ompreng3' : undefined, look: t >= b.clang + 0.05 && t < b.peek + 0.1 ? [0, 0.4] : lookAt(CAM, [ST[0], 1.9, ST[1]], G4, 4), lookGain: 4,
          hand: { L: 'open', R: 'grip' }, handDir: { L: -150 }, capEl: 12 }],
        mb: 0.5, look: { hdri: 'kloofendal_48d_partly_cloudy_puresky', envI: 1.15, bloom: 0.32, curve: 0.2, sat: 0.95 }, vig: 0.45,
        cam: { ...CAM, roll: 0.6 * buzz(t, b.land1, 1, 14, 8) + 0.5 * buzz(t, b.clang, 1, 12, 7) }, dof: { cinf: 1.6, focus: 5.0, cmax: 3.5 }, shadow: { ext: 40, c: [-26, 12] }, subY: 1500 + 260 * pin,
        fx: [] }; }),

    // ---- A6 (G6, film 55.0 - 58.9). Layout of H6: wok right of centre, #10 on the left side-on (out of the camera-to-wok line), #4 at the
    // wok's right, #9 on the right. One chain, every beat caused by the one before:
    // 55.15 / 55.65 two clean juggling touches (the drumstick rises to the chest) -> 56.0 wind-up -> 56.3 over-kick, #10 loses his balance
    // -> the drumstick sails over every head and drops into the wok on "masak" (56.77) -> the flare -> #4 jumps back, his elbow knocks a
    // tray off the counter (56.95) -> #9 heads it (57.45) -> it lands upside down on #10's head, rice spilling (57.8) -> #10 slumps,
    // embarrassed. 58.0: Ujang storms in with the extinguisher, "BOS!" (58.10), and foams the wok.
    // Eyes follow the rendered drumstick / tray (lookProp), not a guess.
    S('A6', 3.9, (u) => { const t = 55.0 + u * 3.9, C = [2.45, 1.3, 3.3], LK = [2.0, 1.15, -5.5], P10 = [1.92, -0.32], P9 = [3.35, -2.3], P4 = [3.05, -5.35], WOK = [2.6, 1.1, -5.9];
      const b = beats([['k1', 55.15], ['k2', 55.65], ['wind', 56.0], ['over', 56.3], ['inWok', wt('l11', 15)], ['jump', 'inWok+0.06'], ['elbow', 'inWok+0.18'], ['header', 57.45], ['hat', 57.8], ['ujang', 58.0], ['bos', wt('l12', 0)]]);
      const pin = (k, m = 'footL') => [tt('A6', k), 'pemainR2', m];
      // the drumstick: from his hand to touch 1, touch 1 -> touch 2 (rises to the chest), touch 2 -> back down onto the foot for the big kick,
      // then the over-kick sends it high over every head into the wok
      let ayam = null;
      if (t < b.k1) ayam = { arc: { a: pin(55.0, 'handR'), b: pin(b.k1), k: E.in(clamp((t - 55.0) / (b.k1 - 55.0))), h: 0.05 } };
      else if (t < b.k2) ayam = { arc: { a: pin(b.k1), b: pin(b.k2), k: (t - b.k1) / (b.k2 - b.k1), h: 0.72 } };
      else if (t < b.over) ayam = { arc: { a: pin(b.k2), b: pin(b.over), k: (t - b.k2) / (b.over - b.k2), h: 0.95 } };
      else if (t < b.inWok) ayam = { arc: { a: pin(b.over), b: WOK, k: (t - b.over) / (b.inWok - b.over), h: 2.2 } };
      if (ayam) Object.assign(ayam, { off: [0.05, 0.13, 0.02], r: [0.6 + t * 6, 0.3, 2.2 + t * 4], s: 1.9 });
      // #10's near (left) foot: dips before each touch, snaps up to meet it, follows through; the wind-up draws it back; the over-kick swings high
      const F = (lift, dz, roll = 0) => ({ L: [-30, lift, dz, roll] });
      const feet = P(t, [[55.0, F(0, 40)], [b.k1 - 0.14, F(90, -40, -10), 'io'], [b.k1, F(310, 170, 25), 'snap'], [b.k1 + 0.16, F(240, 140, 15), 'out'],
        [b.k2 - 0.14, F(100, -30, -10), 'io'], [b.k2, F(330, 180, 25), 'snap'], [b.k2 + 0.16, F(250, 150, 15), 'out'],
        [b.wind, F(120, 60, 0), 'io'], [b.over - 0.04, F(160, -230, -25), 'io'], [b.over + 0.04, F(420, 300, 55), 'snap'], [b.over + 0.22, F(480, 330, 60), 'out'],
        [b.inWok - 0.05, F(60, 120, 0), 'io'], [b.inWok + 0.05, F(0, 60, 0), 'out'], [58.9, F(0, 60, 0)]]).L;
      // balance: after the over-kick he hops back on the standing foot and windmills (roll of the whole figure), settles by "masak"
      const tip = t > b.over ? 9 * Math.exp(-(t - b.over) * 2.2) * Math.sin(Math.min(Math.PI, (t - b.over) * 7)) : 0, hopB = t > b.over && t < b.over + 0.45 ? 0.05 * Math.sin((t - b.over) / 0.45 * Math.PI) : 0;
      const body10 = P(t, [[55.0, { torso: 4, crouch: 26, headNod: 22, hands: { L: [-60, 690, -190], R: [80, 620, 230] } }],
        [b.k1, { torso: 6, crouch: 40, headNod: 26, hands: { L: [-70, 740, -210], R: [60, 640, 240] } }], [b.k2, { torso: 6, crouch: 40, headNod: 24, hands: { L: [-70, 760, -210], R: [70, 650, 250] } }],
        [b.over - 0.04, { torso: 14, crouch: 46, headNod: 20, hands: { L: [-40, 620, 220], R: [60, 600, -240] } }, 'io'],   // wind-up: arms swing the other way
        [b.over + 0.12, { torso: -16, crouch: 16, headNod: -12, hands: { L: [-70, 820, -200], R: [80, 640, 230] } }, 'snap'],
        [b.inWok, { torso: -6, crouch: 20, headNod: -14, hands: { L: [-80, 740, -190], R: [90, 720, 200] } }, 'io'],
        [b.jump + 0.15, { torso: -4, crouch: 22, headNod: -6, hands: { L: [-60, 640, -210], R: [60, 660, 300] } }, 'back'],   // 'whoa': arms out wide at shoulder height (not above his head, not over his face)
        [b.hat - 0.05, { torso: -2, crouch: 24, headNod: -24, hands: { L: [-60, 600, -200], R: [60, 620, 280] } }],
        [b.hat + 0.3, { torso: 10, crouch: 70, headNod: 26, hands: { L: [-90, 430, 40], R: [90, 420, 60] } }, 'io'],   // slump: hands drop, shoulders down
        [58.9, { torso: 12, crouch: 74, headNod: 28, hands: { L: [-90, 420, 40], R: [90, 415, 60] } }]]);
      const f10 = face(t, [[55.0, { ex: 'smug', eyes: 'half', brows: { tilt: 0, raise: 0.3, one: 0.6 } }], [b.wind, { ex: 'effort', eyes: 'squint', brows: { tilt: 0.7, raise: 0 } }],
        [b.over + 0.2, { ex: 'shock', eyes: 'wide', brows: { tilt: -0.5, raise: 1 }, mouth: 'O2' }], [b.jump + 0.1, { ex: 'scared', eyes: 'wide', brows: { tilt: -1, raise: 1 } }],
        [b.hat + 0.08, { ex: 'sad', eyes: 'half', mouth: 'wavy', brows: { tilt: -1, raise: 0.3 } }]]);
      const p10 = { id: 'pemainR2', x: P10[0] - 0.12 * clamp((t - b.over) / 0.4), z: P10[1], y: hopB, roll: tip, scale: SC, face: 70, cheat: 0.6, num: 10, ...body10, ...f10, sweat: t > b.jump,
        lookProp: t < b.inWok + 0.1 ? 'ayamBola' : t < b.hat ? 'terbang' : undefined, look: t >= b.hat ? [0.1, 0.9] : undefined, head: t > b.hat ? -10 + 4 * wobble(t, b.hat, 1, 2, 3) : 6 * spring(t, b.over, 2, 0.4),
        feet: { L: feet, R: [20, 0, -40, 0] }, hand: { L: 'open', R: t < 55.03 ? 'grip' : 'open' }, handDir: { L: -150, R: -20 } };
      // the wok: cooking flame, a flare when the drumstick drops in, then it burns on; Ujang's foam puts it out
      const foam = clamp((t - b.bos - 0.15) / 0.45), fl = (t < b.inWok ? 0.55 : 1.3 + 0.8 * Math.exp(-(t - b.inWok) * 3.5)) * (1 - 0.85 * foam);
      // #4: stirring with his back half to us -> the flare throws him back (no wind-up: surprise), his elbow sweeps the tray off -> panic, sodet up
      const j4 = spring(t, b.jump, 3, 0.35), f4 = face(t, [[55.0, { ex: 'effort', eyes: 'squint', brows: { tilt: 0.4, raise: 0 } }], [b.jump, { ex: 'scared', eyes: 'wide', brows: { tilt: -1, raise: 1 } }]]);
      const stir = t < b.jump ? Math.sin(t * 9) : 0, wave4 = t > b.elbow + 0.2 ? Math.sin((t - b.elbow) * 14) : 0;
      const p4 = { id: 'pemainR1', x: P4[0] - 0.04 * j4, z: P4[1] + 0.35 * j4, scale: SC, face: lerp(-120, 30, ramp(t, b.jump, b.jump + 0.2, E.out)), cheat: 0.7, cheatB: 0.5, num: 4, ...f4, sweat: t > b.jump,
        leanF: lerp(12, -14, j4), torso: -8 * j4, lookProp: t > b.jump && t < b.header ? 'terbang' : undefined, look: t < b.jump ? [-0.4, 0.7] : [-0.6, -0.3],
        hands: { L: lerp([-140, 520, 160], [-300, 620, -60], j4), R: lerp([150 + 40 * stir, 540, 200], [210 + 50 * wave4, 860, 120], j4) },
        hand: { L: 'open', R: 'grip' }, tool: 'sutil', toolHand: 'R', toolAng: t < b.jump ? 0.9 + 0.3 * stir : -0.3 + 0.5 * wave4 };
      // the tray: knocked off the counter by #4's elbow, arcs to #9's head (contact at the header), off it to #10, lands upside down on his head
      let tray = null; const TR0 = [2.95, 1.02, -4.95];
      if (t < b.elbow) tray = { p: TR0, r: [0, 0.4, 0], b: 0 };
      else if (t < b.header) tray = { arc: { a: TR0, b: [tt('A6', b.header), 'pemainR3', 'head'], k: (t - b.elbow) / (b.header - b.elbow), h: 0.8 }, off: [0, 0.3, 0], r: [-1.1 + 0.6 * Math.sin((t - b.elbow) * 6), 0.4, -(t - b.elbow) * 2], b: 0 };
      else if (t < b.hat) tray = { arc: { a: [tt('A6', b.header), 'pemainR3', 'head'], b: [tt('A6', b.hat), 'pemainR2', 'head'], k: (t - b.header) / (b.hat - b.header), h: 0.55 }, off: [0, 0.3 + 0.04 * (t - b.header) / (b.hat - b.header), 0], r: [2.0 + (t - b.header) * 3.2, 0.4, -1.1 + (t - b.header) * 3], b: clamp((t - b.header) * 4) };
      else tray = { on: 'pemainR2', at: 'head', off: [0, 0.34, 0], r: [Math.PI, 0.4, 0.06 * wobble(t, b.hat, 1, 3, 4)], b: 1 };
      // #9: sees it coming (eyes on the tray), dips, hops into the header, the head snaps back (recoil), dazed wobble
      const J = hop(t, b.header - 0.08, { h: 0.18, pre: 0.18, dur: 0.32 }), f9 = face(t, [[55.0, { ex: 'neutral', eyes: 'dot' }], [b.inWok, { ex: 'shock', eyes: 'wide', brows: { tilt: -0.4, raise: 1 } }],
        [b.elbow + 0.1, { ex: 'effort', eyes: 'wide', brows: { tilt: 0.6, raise: 0.5 } }], [b.header + 0.02, { ex: 'effort', eyes: 'squint', brows: { tilt: 0.8, raise: 0 } }], [b.header + 0.3, { ex: 'confused', eyes: 'dot', brows: { tilt: 0.5, raise: 0.5, one: 1 } }]]);
      const p9 = { id: 'pemainR3', x: P9[0], z: P9[1], y: J.y, sq: J.sq, crouch: J.crouch, scale: SC, face: lerp(20, 140, ramp(t, b.elbow, b.elbow + 0.25)), cheat: 0.7, num: 9, ...f9,
        lookProp: t < b.inWok ? 'ayamBola' : t < b.header + 0.1 ? (t < b.elbow ? undefined : 'terbang') : undefined, look: t >= b.header + 0.1 ? [0.2, -0.3] : t < b.elbow && t >= b.inWok ? [0.6, -0.2] : undefined,
        headNod: t < b.header ? -14 + 30 * ramp(t, b.header - 0.08, b.header) : 16 - 30 * recoil(t, b.header, 1, 2.4, 4), head: 10 * wobble(t, b.header + 0.1, 1, 2.5, 3), leanF: -8 + 14 * clamp(J.y * 6),
        hands: { L: [-210, 440, 80], R: [200, 450, 60] }, hand: { L: 'fist', R: 'fist' } };
      // Ujang: storms in from the right edge with the extinguisher, "BOS!", foams the wok
      const acts = [p10, p9, p4];
      if (t >= b.ujang) { const run = E.out(clamp((t - b.ujang) / 0.25)), sp = speech('l12', t) || {};
        acts.push({ id: 'ujangR', x: lerp(4.3, 3.3, run), z: -0.8, scale: SC, face: -60, cheat: 0.6, ex: 'angry', eyes: 'angry', brows: { tilt: 1, raise: -0.1 }, ...(sp.ex ? { talk: sp.talk, mouthOpen: sp.mouthOpen } : { mouth: 'O2' }),
          leanF: 14 - 10 * run, crouch: 30, look: [-0.8, -0.1], hands: { L: [-160, 560, 200], R: [-60, 640, 260] }, hand: { L: 'grip', R: 'grip' }, tool: 'apar', toolHand: 'R', toolAng: -0.95 + 0.06 * Math.sin(t * 40) * foam }); }
      const kick = buzz(t, b.inWok, 0.025, 16, 7) + buzz(t, b.bos, 0.02, 14, 6);
      return { set: 'dapur', sun: [-30, 22, 6], sunI: 1.4, sunCol: '#ffe2c0', mb: 0.5, look: { ...KLOOK_CLEAN, hemi: ['#a9bcd8', '#3e3a3a', 0.45], envI: 0.42, bloom: 0.5 }, vig: 0.5,
        cam: cam([C[0] + kick, C[1] + kick * 0.5, C[2]], LK, 56), dof: { cinf: 5, focus: 3.75, cmax: 5 },
        props: { kacau: { t: t > b.inWok ? t : 0 }, rusuh: {}, api: { k: fl, t }, ...(ayam ? { ayamBola: ayam } : {}), terbang: tray, ...(foam > 0 ? { busa: { on: 'ujangR', at: 'nozzle', b: [2.6, 1.15, -5.85], k: foam, sz: 1.7 } } : {}) },
        actors: acts,
        fx: [{ key: 'smoke1', kind: 'smoke', p: [2.6, 1.9, -5.9], size: 1.0 + 0.4 * (fl - 0.55), k: (t * 0.3) % 1, depth: true }, { key: 'smoke2', kind: 'smoke', p: [2.3, 2.85, -6.0], size: 1.4 + 0.5 * (fl - 0.55), k: (t * 0.25 + 0.5) % 1, depth: true }], subY: 1600 }; }),
  ];
}
