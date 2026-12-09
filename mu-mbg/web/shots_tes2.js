// MU-MBG animation tests round 2 (G4, after the G3 rework): A1 = H1 hook (S01 + S02, film 0 - 4.86), A6 = H6 kitchen chaos (S29, film 55.0 - 58.0).
// Render: SHOTS=shots_tes2 python render.py video --fps 24, then mux the matching slices of audio/mix.m4a.
// Acting principles on purpose: anticipation before every big move, overshoot (spring), follow-through (hands and cap settle late),
// eyes that track the object they care about, expression changes on the beat, physical contact with props.
import { heroDapur, heroDapur2, heroLight, heroChaos } from './sets/hero.js';
import { E, clamp, lerp, idle, blinkAt, hop, spring, wobble, buzz } from './sz/act.js';
import { lipsync } from './sz/rig2.js';
import { VO } from './vo.js';
import { T, SUBC as SUBC_FILM } from './shots.js';
import { KLOOK } from './shots_hero.js';

export const SUBS = [];
export const END = { top: 'KOMEN A / B / C', big: '', sub: ['FOLLOW KILAS90MENIT'] };
const SC = 1.22;
const cam = (pos, look, fov = 40, o = {}) => ({ pos, look, fov, ...o });
const hd = (a, b) => Math.atan2(b[0] - a[0], b[1] - a[1]) * 180 / Math.PI;
const wt = (k, i, e = 0) => T[k] + VO[k].words[i][e ? 'e' : 's'];
const ramp = (t, a, b, f = E.io) => f(clamp((t - a) / (b - a)));

const WIN = [['A1', 0, 4.86], ['A6', 55.0, 58.0]];
let o = 0; const OFF = WIN.map(([id, a, b]) => { const r = { id, a, b, o }; o += b - a; return r; });
export const SUBC = SUBC_FILM.map((ch) => { const w0 = ch[0][1]; const win = OFF.find((r) => w0 >= r.a - 0.05 && w0 < r.b); return win ? ch.map(([w, s, e]) => [w, s - win.a + win.o, Math.min(e, win.b) - win.a + win.o]) : null; }).filter(Boolean);

const SP = {}; for (const k in VO) { const w = VO[k].words; SP[k] = { ...VO[k], lip: lipsync(w), span: [w[0].s - 0.06, w[w.length - 1].e + 0.1] }; }
function speech(k, t) { const S = SP[k], r = t - T[k] + 0.035; if (r < S.span[0] || r > S.span[1]) return null;
  const i = Math.round(r * 100), e = i >= 0 && i < S.env.length ? S.env.charCodeAt(i) - 48 : 0, v = S.lip(r);
  return { ex: 'talk', talk: 'AEIOUKL'.includes(v) && e < 9 ? 'X' : v, mouthOpen: 0.5 + 0.8 * clamp((e - 12) / 24) }; }
const steam = (t) => [0, 1, 2].map((i) => ({ key: 'steam' + i, kind: 'steam', p: [[1.55, 1.25, -5.9], [2.6, 1.25, -5.9], [3.65, 1.25, -5.9]][i], size: 0.9, aspect: 0.7, k: (t * 0.35 + 0.4 + i * 0.33) % 1, s: 1 }));
const worker = (t, id, x, z, face, seed) => { const b = Math.sin(t * 5.2 + seed), d = idle(t, seed, 1.2);
  return { id, x, z, scale: SC, face: face + 8 * Math.sin(t * 0.9 + seed), ex: 'neutral', headNod: 16 + 6 * b, head: d.head, sq: d.sq, hands: { L: [-90, 470 + 25 * b, 200], R: [90, 470 - 25 * b, 200] }, hand: { L: 'grip', R: 'grip' }, blink: blinkAt(t, [0.7 + seed, 2.9 + seed]) }; };

export async function augment(SETS) { await heroDapur(SETS.dapur); await heroDapur2(SETS.dapur); heroLight(SETS.dapur); await heroChaos(SETS.dapur); }

export function buildShots() {
  const S = (id, dur, fn) => ({ id, dur, fn });
  return [
    // ---- A1: the hook. 0 - 0.9: the match on the phone, the boss chews (the phone bobs), steam behind; Ujang hidden below the table.
    // 1.05: anticipation, a dip; 1.15 "dijual": he springs up with overshoot, hands late (follow-through), eyes dart from the phone to the boss;
    // focus racks phone -> Ujang. 2.1: whip on his arm sweep to the wide; 3.4 "dapur MBG kayak gini": arms open with overshoot, the cook waves the ladle.
    S('A1', 4.86, (u) => { const t = u * 4.86; const C = [2.62, 1.16, 1.55], U = [1.15, -2.3], POP = wt('l01', 3) - 0.1, WHIP = 2.1, SPREAD = wt('l01', 8) - 0.12;
      const up = spring(t, POP, 2.8, 0.36), dip = t > POP - 0.16 && t < POP ? Math.sin(Math.PI * (t - POP + 0.16) / 0.16) : 0, late = spring(t, POP + 0.08, 2.4, 0.42);
      const sp = speech('l01', t) || { ex: 'neutral' }, look = t < POP + 0.25 ? [0.0, -0.6] : [0.55, 0.3];   // he peeks at the phone, then to the boss
      if (t < WHIP) {
        const chew = Math.sin(t * 17) * (t < POP + 0.3 ? 1 : 0.2), rack = ramp(t, POP + 0.05, POP + 0.5), hy = lerp(-0.95, 0, up) - 0.06 * dip;
        const uj = { id: 'ujangR', x: U[0], z: U[1], y: hy, scale: SC, face: hd(U, [C[0], C[2]]), cheat: 0.2, cheatB: 0.2, ...sp, ex: sp.ex === 'talk' ? 'talk' : 'shock', eyes: 'wide', look,
          brows: { tilt: -0.3, raise: 0.3 + 0.7 * up, one: 0.4 }, crouch: 26 + 30 * dip, leanF: 18 - 8 * (up - 1) * (up > 1 ? 4 : 0), head: -12 + 6 * wobble(t, POP + 0.2, 1, 3, 5),
          hands: { L: lerp([-150, 420, 200], [-250, 560, 200], late), R: lerp([150, 420, 200], [240, 640, 200], late) }, hand: { L: 'open', R: 'open' }, handDir: { L: -150, R: -40 } };
        return { set: 'dapur', sun: [-30, 22, 6], sunI: 3.4, sunCol: '#ffd6a0', mb: 0, look: KLOOK, vig: 0.5, cam: cam(C, [0.95, 1.22, -2.6], 34), dof: { cinf: 16, focus: lerp(0.55, 4.1, rack), cmax: 9 },
          props: { hp: { cp: [-0.045, -0.075 + 0.003 * chew, 0.5], tilt: -6 + 0.8 * chew, roll: -9, yaw: 10 }, calc: { v: '0', unit: 'US$' }, beams: {} },
          actors: [uj, worker(t, 'petugasR2', -0.9, -4.5, 70, 1), worker(t, 'petugasR3', 2.9, -5.05, 160, 3)], fx: steam(t), subY: 1720 }; }
      const w = ramp(t, WHIP, WHIP + 0.24, E.io), C2 = [1.6, 1.62, 2.75], L2 = [-0.4, 1.15, -3.2], open = spring(t, SPREAD, 2.4, 0.4), turn = ramp(t, WHIP, SPREAD, E.io);
      const ant = t > SPREAD - 0.18 && t < SPREAD ? Math.sin(Math.PI * (t - SPREAD + 0.18) / 0.18) : 0;   // he gathers his arms in before throwing them open
      const uj = { id: 'ujangR', x: U[0], z: U[1], scale: SC, face: lerp(hd(U, [C2[0], C2[2]]) - 45, hd(U, [C2[0], C2[2]]), turn), cheat: 0.4, cheatB: 0.3, ...sp, eyes: open > 0.5 ? 'happy' : 'wide', look: [lerp(-0.6, 0.2, turn), 0.2],
        brows: { tilt: -0.2, raise: 0.5 + 0.4 * open }, hands: { L: lerp(lerp([-150, 540, 120], [-90, 500, 150], ant), [-310, 780, 40], open), R: lerp(lerp([150, 540, 120], [90, 500, 150], ant), [310, 780, 40], open) },
        hand: { L: 'open', R: 'open' }, handDir: { L: -150, R: -30 }, leanF: 4 + 6 * ant - 8 * open, headNod: -8 * open, crouch: 20 * ant };
      const wave = spring(t, SPREAD + 0.3, 2.2, 0.4);
      const p2 = { id: 'petugasR2', x: 0.75, z: -4.15, scale: SC, face: lerp(20, 170, ramp(t, SPREAD, SPREAD + 0.3)), ex: wave > 0.5 ? 'happy' : 'neutral', eyes: wave > 0.5 ? 'happy' : 'dot',
        hands: { L: [-120, 480, 160], R: lerp([140, 520, 180], [220, 860, 60], wave) }, hand: { L: 'grip', R: 'open' }, handDir: { R: -60 }, tool: 'sutil', toolHand: 'R', toolAng: lerp(0.6, -0.2, wave) };
      return { set: 'dapur', sun: [-30, 22, 6], sunI: 3.0, sunCol: '#ffd6a0', mb: t < WHIP + 0.26 ? 1 : 0, look: KLOOK, vig: 0.45, cam: cam(lerp(C, C2, w), lerp([0.95, 1.22, -2.6], L2, w), lerp(34, 58, w)),
        dof: { cinf: 8, focus: 4.6, cmax: 6 }, props: { calc: { v: '0', unit: 'US$' }, beams: {} },
        actors: [uj, p2, worker(t, 'petugasR3', 2.9, -5.05, 160, 3), worker(t, 'petugasR1', -1.4, -3.0, 170, 2)], fx: steam(t), subY: 1480 }; }),

    // ---- A6: the kitchen as a pitch (film 55.0 - 58.0). #10 juggles the drumstick, eyes locked on it, proud; #9 sees the tray coming, crouches
    // (anticipation), heads it (contact 56.05): rice bursts, he wobbles dazed; the wok flares (55.6), #4 jumps back, then sprays: foam grows,
    // the flame shrinks a little and flares again. Alarm flashing. Camera locked, a small kick on the flare (motivated by the blast).
    S('A6', 3.0, (u) => { const t = 55.0 + u * 3.0, lt = u * 3.0;
      const jp = 0.56, jph = (lt % jp) / jp, jy = 0.62 + 0.42 * 4 * jph * (1 - jph), kick = jph < 0.18 || jph > 0.92;   // the drumstick's bounce, the foot meets it each beat
      const HIT = 56.05, tin = ramp(t, 55.35, HIT, E.i), dazed = t > HIT ? 1 : 0, J = hop(t, HIT - 0.05, { h: 0.18, pre: 0.16, dur: 0.32 });
      const trayP = t < HIT ? [lerp(4.9, 3.6, tin), lerp(2.3, 1.98, tin) + 0.35 * Math.sin(Math.PI * tin), lerp(-1.2, -2.42, tin)] : [3.6 - 0.6 * (t - HIT), 1.98 + 1.1 * (t - HIT) - 2.2 * (t - HIT) ** 2, -2.42 + 0.2 * (t - HIT)];
      const FLARE = 55.6, fl = 1 + 0.9 * Math.exp(-Math.max(0, t - FLARE) * 3) * (t > FLARE ? 1 : 0), spray = ramp(t, 56.25, 56.8), jump = spring(t, FLARE + 0.05, 3, 0.35);
      const shake = buzz(t, FLARE, 0.03, 18, 6);
      return { set: 'dapur', sun: [-30, 22, 6], sunI: 1.6, sunCol: '#ffe2c0', mb: 0, look: { ...KLOOK, hemi: ['#9fb4d4', '#3e3532', 0.42], envI: 0.4, bloom: 0.5 }, vig: 0.5,
        cam: cam([2.95 + shake, 1.28 + shake * 0.5, 2.7], [2.55, 1.2, -5.5], 58), dof: { cinf: 8, focus: 2.4, cmax: 7 },
        props: { kacau: { t }, rusuh: {}, api: { k: fl * (1 - 0.35 * spray), t }, busa: { k: spray, a: [2.25, 1.5, -5.0], b: [2.6, 1.1, -5.85] },
          terbang: { p: trayP, r: [1.1 + (t - 55) * 2.5, 0.5, -0.5 + (t > HIT ? (t - HIT) * 6 : 0)], b: t > HIT ? Math.min(1, (t - HIT) * 3) : 0 },
          ayamBola: { p: [2.48, jy, 0.12], r: [0.4, 0.3 + lt * 9, 2.5] } },
        actors: [
          { id: 'pemainR1', x: 2.05, z: -4.85 + 0.25 * jump, scale: SC, face: 200, cheat: 0.8, cheatB: 0.7, num: 4, ex: spray > 0.1 ? 'effort' : 'shock', eyes: 'wide', brows: { tilt: 0.5, raise: 1 }, sweat: true,
            leanF: -10 - 16 * jump * (1 - spray), hands: { L: [-150, 620, 160], R: [190, 760 + 20 * buzz(t, 56.3, 1, 14, 1), 200] }, hand: { L: 'grip', R: 'grip' }, tool: 'apar', toolHand: 'R', toolAng: -0.5 },
          { id: 'pemainR2', x: 2.2, z: 0.15, scale: SC, face: 15, cheat: 0.6, num: 10, ex: 'happy', eyes: 'happy', look: [0.5, lerp(-0.7, 0.1, (jy - 0.62) / 0.42)], headNod: 14 + 8 * (1 - (jy - 0.62) / 0.42),
            feet: { R: [40, kick ? 330 : 250, 120, -25] }, hands: { L: [-300, 600 + 30 * Math.sin(lt * 11), 40], R: [300, 640 - 30 * Math.sin(lt * 11), 40] }, hand: { L: 'open', R: 'open' }, handDir: { L: -160, R: -20 } },
          { id: 'pemainR3', x: 3.65, z: -2.45, y: 0.1 + J.y, sq: J.sq, scale: SC, face: 330, cheat: 0.55, num: 9, ex: dazed ? 'shock' : 'effort', eyes: dazed ? 'squint' : 'wide', look: [0.8 * (1 - dazed), 0.6], crouch: J.crouch,
            head: -14 + 10 * wobble(t, HIT, 1, 4, 3), leanF: -8 + 10 * wobble(t, HIT, 1, 2.5, 3), hands: { L: [-240, 520, 60], R: [240, 520, 60] }, hand: { L: 'fist', R: 'fist' } } ],
        fx: [{ key: 'smoke1', kind: 'smoke', p: [1.7, 3.2, -6.0], size: 1.6 + 0.3 * (fl - 1), k: 0.4 }], subY: 1600 }; }),
  ];
}
