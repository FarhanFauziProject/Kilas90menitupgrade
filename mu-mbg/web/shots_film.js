// MU-MBG, the full film (G7): praproduksi/shotlist.json S01 - S30 on the original VO (audio/mix.m4a).
// The locked animation tests are placed at their film times: A1 (S01-S02, 0 - 4.86), A4 (S19, 32.65 - 34.50), A6 (S29-S30, 55.0 - 58.9),
// taken from shots_tes3.js with their pins in film time (useFilmTime). Every other shot follows the storyboard with the same rigs,
// acting primitives (sz/act.js), sets and hero props. Render: SHOTS=shots_film python render.py video --gpu --fps 60
import { heroDapur, heroDapur2, heroKota, heroStadion, heroLight, heroChaos, heroFilm, STRUK_PATH } from './sets/hero.js';
import { E, clamp, lerp, idle, blinkAt, hop, spring, wobble, buzz, P, antic, recoil, face, lookAt, beats } from './sz/act.js';
import { lipsync } from './sz/rig2.js';
import { VO } from './vo.js';
import { T, SUBC as SUBC_FILM } from './shots.js';
import { KLOOK_CLEAN } from './shots_hero.js';
import { buildShots as tesShots, useFilmTime } from './shots_tes3.js';

useFilmTime();
export const SUBS = [];
export const END = { top: 'KOMEN A / B / C', big: '', sub: ['FOLLOW KILAS90MENIT'] };
export const SUBC = SUBC_FILM;
const SC = 1.22;
const cam = (pos, look, fov = 40, o = {}) => ({ pos, look, fov, ...o });
const hd = (a, b) => Math.atan2(b[0] - a[0], b[1] - a[1]) * 180 / Math.PI;
const wt = (k, i, e = 0) => T[k] + VO[k].words[i][e ? 'e' : 's'];
const ramp = (t, a, b, f = E.io) => f(clamp((t - a) / (b - a)));
const L = lerp;
const pulse = (t, t0, w = 0.06) => Math.exp(-Math.pow((t - t0) / w, 2));

const SPK = {}; for (const k in VO) { const w = VO[k].words; SPK[k] = { ...VO[k], lip: lipsync(w), span: [w[0].s - 0.06, w[w.length - 1].e + 0.1] }; }
// mouth from the VO: the talking keys of whoever speaks (Ujang l01 l02 l04 l06 l08 l10 l12, the boss l03 l05 l07 l09 l11)
function talk(keys, t) { for (const k of keys) { const S = SPK[k], r = t - T[k] + 0.035; if (r < S.span[0] || r > S.span[1]) continue;
    const i = Math.round(r * 100), e = i >= 0 && i < S.env.length ? S.env.charCodeAt(i) - 48 : 0, v = S.lip(r);
    return { ex: 'talk', talk: 'AEIOUKL'.includes(v) && e < 9 ? 'X' : v, mouthOpen: 0.5 + 0.8 * clamp((e - 12) / 24) }; } return {}; }
const UJK = ['l01', 'l02', 'l04', 'l06', 'l08', 'l10', 'l12'], BOK = ['l03', 'l05', 'l07', 'l09', 'l11'];
const steam = (t) => [0, 1, 2].map((i) => ({ key: 'steam' + i, kind: 'steam', p: [[1.55, 1.25, -5.9], [2.6, 1.25, -5.9], [3.65, 1.25, -5.9]][i], size: 0.9, aspect: 0.7, k: (t * 0.35 + 0.4 + i * 0.33) % 1, s: 1 }));
const worker = (t, id, x, z, fc, seed, o = {}) => { const b = Math.sin(t * 5.2 + seed), d = idle(t, seed, 1.2);
  return { id, x, z, scale: SC, face: fc + 8 * Math.sin(t * 0.9 + seed), ex: 'neutral', headNod: 16 + 6 * b, head: d.head, sq: d.sq, hands: { L: [-90, 470 + 25 * b, 200], R: [90, 470 - 25 * b, 200] }, hand: { L: 'grip', R: 'grip' },
    blink: blinkAt(t, [0.7 + seed * 0.3, 2.4 + seed * 0.2, 5.1 + seed]), ...o }; };
// people: defaults + the VO mouth while they speak (a pose's own mouth / ex wins when they are silent)
const ujang = (t, o) => { const d = idle(t, 1.3, 1), sp = talk(UJK, t); return { id: 'ujangR', scale: SC, sq: d.sq, head: d.head * 0.4, blink: blinkAt(t, [1.9, 6.1, 11.3, 15.2, 22.9, 28.1, 40.0, 45.5, 51.1]), ...o, ...(sp.ex ? { ex: o.exTalk || 'talk', talk: sp.talk, mouthOpen: sp.mouthOpen, mouth: undefined } : {}) }; };
const bos = (t, o) => { const d = idle(t, 0.4, 1), sp = talk(BOK, t); return { id: 'bosR', scale: SC, sq: d.sq, head: d.head * 0.4, blink: blinkAt(t, [3.0, 7.7, 14.6, 23.0, 33.2, 44.9, 51.0]), ...o, ...(sp.ex ? { ex: o.exTalk || 'talk', talk: sp.talk, mouthOpen: sp.mouthOpen, mouth: undefined } : {}) }; };
const KIT = (t, o = {}) => ({ set: 'dapur', sun: [-30, 22, 6], sunI: 3.0, sunCol: '#fff1de', mb: 0.35, look: KLOOK_CLEAN, vig: 0.42, fx: steam(t), ...o, props: { beams: {}, ...(o.props || {}) } });
const kick = (t0, amp) => ({ f: Math.round(t0 * 30), amp });

// places in the kitchen (metres): table 1 at (0.2, -1.4) 2.6 x 0.8, top 0.92; table 2 at (0.2, -3.3); the range and woks at z = -5.9; the door at x = 4.98
const U1 = [0.55, -1.95], CHAIR = [2.85, 0.7], CALC = [0.85, 0.95, -1.05], BB = [-0.15, -5.3];
const MON = { kal: [-0.45, 2.1, -6.36] };

// numbers the props show
const typed = (t) => { const a = wt('l04', 3), k = clamp((t - a) / 1.3), s = '7.200.000.000'; return t < a ? { v: '0', unit: 'US$' } : t < wt('l04', 9) - 0.1 ? { v: s.slice(0, Math.max(1, Math.round(k * 13))), unit: 'US$' } : { v: '132.602.400.000.000', unit: 'Rp' }; };
const STRUK = { a: wt('l04', 3) + 0.2, b: wt('l04', 14, 1) };
const GROW = { a: wt('l06', 8) - 0.35, b: wt('l06', 12) + 0.05 };
// the receipt's leading edge at k (0..1 of its length): a point on the polyline of STRUK_PATH and the direction it runs
const SEGL = STRUK_PATH.slice(1).map((q, i) => Math.hypot(...q.map((v, j) => v - STRUK_PATH[i][j]))), SLEN = SEGL.reduce((a, b) => a + b, 0);
const edge = (k) => { let d = clamp(k) * SLEN, i = 0; while (i < SEGL.length - 1 && d > SEGL[i]) { d -= SEGL[i]; i++; } const a = STRUK_PATH[i], b = STRUK_PATH[i + 1], f = clamp(d / SEGL[i]);
  const dir = b.map((v, j) => (v - a[j]) / SEGL[i]); return { p: a.map((v, j) => L(v, b[j], f)), dir }; };
const QCAM = cam([-0.45, 1.85, -2.55], [-0.45, 1.95, -6.35], 54), QBOARD = [-0.45, 2.55, -6.3], QCAL = [0.95, 2.35, -6.36], QB = [-0.05, -5.3], QU = [-1.1, -5.65];
const POLL = { A: wt('l11', 2), B: wt('l11', 5), C: wt('l11', 12) };

export async function augment(SETS) { await heroDapur(SETS.dapur); await heroDapur2(SETS.dapur); await heroKota(SETS.kota); await heroStadion(SETS.stadion); heroLight(SETS.dapur); await heroChaos(SETS.dapur); await heroFilm(SETS); }

export function buildShots() {
  const tes = Object.fromEntries(tesShots().map((s) => [s.id, s]));
  const S = (id, t0, t1, fn) => ({ id, dur: t1 - t0, fn: (u) => fn(t0 + u * (t1 - t0), u) });
  return [
    tes.A1,   // S01 - S02 (0 - 4.86)

    // S03 "Tebak dulu:": Ujang leans in to the lens and sweeps up three trays from the table; the boss, at the back, pretends not to hear
    S('S03', 4.86, 5.65, (t) => { const lean = antic(t, 4.95, { pre: 0.1, dip: 0.2, f: 2.6, z: 0.45 }), grab = ramp(t, 5.25, 5.5, E.out);
      return KIT(t, { cam: cam([0.75, 1.55, 0.9], [0.55, 1.5, -1.95], 42), dof: { cinf: 6, focus: 2.85, cmax: 6 },
        actors: [ujang(t, { x: U1[0], z: U1[1], face: hd(U1, [0.75, 0.9]), cheat: 0.5, cheatB: 0.3, ex: 'smug', eyes: 'dot', brows: { tilt: -0.2, raise: 0.7, one: 0.6 }, leanF: 18 * clamp(lean, 0, 1.1), headNod: -6,
            hands: { L: L([-150, 520, 200], [-140, 470, 330], grab), R: L([160, 560, 220], [150, 520, 340], grab) }, hand: { L: 'open', R: 'open' }, ...(grab > 0.6 ? { tool: 'ompreng', toolHand: 'R', toolAng: 0, toolScale: 0.9, handDir: { R: -90 } } : {}) }),
          bos(t, { x: 2.3, z: -4.7, face: 150, cheatB: 0.2, ex: 'smug', eyes: 'half', headNod: 10, look: [0.6, 0.3], hands: { L: [-90, 470, 160], R: [80, 700, 160] }, hand: { L: 'mitten', R: 'fist' } }),
          worker(t, 'petugasR2', -0.9, -4.5, 70, 1)] }); }),

    // S04 "tiga ratus, tiga ribu, atau tiga puluh ribu?": one tray, a stack of ten, then a wobbling tower his own height that he hugs, eyes panicking
    S('S04', 5.65, 8.6, (t) => { const a = wt('l02', 2), b = wt('l02', 4), c = wt('l02', 7), n = t < b ? 1 : t < c ? 1 + Math.round(9 * ramp(t, b, b + 0.25, E.out)) : 10 + Math.round(30 * ramp(t, c, c + 0.3, E.out));
      const tower = t > c, wob = tower ? 0.05 * Math.sin((t - c) * 7) * (0.6 + 0.4 * Math.min(1, (t - c))) : 0, up = ramp(t, c, c + 0.5);
      const hands = t < b ? { L: [-150, 500, 200], R: [170, 640, 260] } : t < c ? { L: [-130, 470, 260], R: [140, 470, 260] } : { L: [-120, 560 + 40 * wob * 10, 300], R: [120, 640 - 40 * wob * 10, 300] };
      const fc = face(t, [[5.65, { ex: 'happy', eyes: 'dot', brows: { tilt: -0.2, raise: 0.6 } }], [b, { ex: 'smug', eyes: 'half', brows: { tilt: 0, raise: 0.4, one: 0.8 } }], [c + 0.2, { ex: 'scared', eyes: 'wide', brows: { tilt: -1, raise: 1 } }]]);
      return KIT(t, { cam: cam([0.65, 1.4, 1.75], [0.5, L(1.25, 1.65, up), -1.6], 44), dof: { cinf: 5, focus: 3.5, cmax: 5 },
        props: { stack: { p: [-0.05, 0.93, -1.42], n, r: [0, 0.2, wob], lean: tower ? wob * 40 : 0 } },
        actors: [ujang(t, { x: U1[0], z: U1[1], face: hd(U1, [0.65, 1.75]), cheat: 0.5, cheatB: 0.3, ...fc, hands, hand: { L: 'open', R: t < b ? 'grip' : 'open' }, handDir: { L: -100, R: -80 },
            leanF: tower ? -6 + 60 * wob : 6, head: tower ? 60 * wob : 0, crouch: 20 * pulse(t, b, 0.1) + 20 * pulse(t, c, 0.12), look: tower ? [0.2, -0.8] : [0, 0.1], sweat: tower }),
          worker(t, 'petugasR1', -0.6, -3.55, 150, 2, tower ? { ex: 'scared', eyes: 'wide', crouch: 80 * ramp(t, c + 0.3, c + 0.6), hands: { L: [-120, 760, 200], R: [120, 780, 200] }, hand: { L: 'open', R: 'open' } } : {}),
          worker(t, 'petugasR2', 1.7, -3.6, 200, 4)] }); }),

    // S05 "Tulis di komentar!": low close, his finger stabs down at the comments while the tower sways over him; behind, a cook writes her guess on her palm
    S('S05', 8.6, 9.6, (t) => { const wob = 0.06 * Math.sin((t - 7.7) * 7), dn = antic(t, wt('l02', 10), { pre: 0.12, dip: 0.25, f: 3, z: 0.4 });
      return KIT(t, { cam: cam([0.6, 1.2, 0.15], [0.48, 1.62, -1.95], 40), dof: { cinf: 6, focus: 2.1, cmax: 6 },
        props: { stack: { p: [-0.4, 0.93, -1.5], n: 40, r: [0, 0.2, wob], lean: wob * 40 } },
        actors: [ujang(t, { x: U1[0], z: U1[1], face: hd(U1, [0.6, 0.15]), cheat: 0.6, cheatB: 0.4, ex: 'happy', eyes: 'dot', brows: { tilt: -0.3, raise: 0.8 }, look: [0.1, 0.6],
            hands: { L: [-240, 760, 120], R: L([160, 620, 250], [150, 330, 330], clamp(dn, 0, 1.1)) }, hand: { L: 'open', R: 'point' }, handDir: { L: -120, R: 90 }, headNod: 8 * clamp(dn, 0, 1), sweat: true }),
          worker(t, 'petugasR1', -0.7, -3.75, 170, 2, { ex: 'effort', eyes: 'squint', headNod: 26, hands: { L: [-40, 540, 200], R: [60, 560, 230 + 20 * Math.sin(t * 22)] }, hand: { L: 'open', R: 'point' }, handDir: { L: 0, R: -60 } })] }); }),

    // S06 "Halah, MU mah klub bola, Jang.": over Ujang's shoulder; the boss sprawls in his plastic chair, feet up on the end of table 1,
    // waves it away on "Halah", then reaches into the kerupuk jar
    S('S06', 9.6, 12.3, (t) => { const wave = Math.sin((t - 9.67) * 2 * Math.PI * 2.6) * ramp(t, 9.62, 9.75) * (1 - ramp(t, 10.5, 10.7)), reach = ramp(t, 11.1, 11.45) * (1 - ramp(t, 11.9, 12.2)), Uo = [1.35, -0.2];
      return KIT(t, { cam: cam([0.85, 1.75, -0.95], [2.7, 1.1, 0.75], 40), dof: { cinf: 7, focus: 2.6, cmax: 7 },
        props: { kursiBos: { p: [CHAIR[0] + 0.05, CHAIR[1] + 0.12], ry: hd(CHAIR, Uo) * Math.PI / 180, tip: 0.1 }, toples: { p: [3.35, 0.0, 0.25] } },
        actors: [ujang(t, { x: Uo[0], z: Uo[1], face: hd(Uo, CHAIR), cheat: 0.0, cheatB: 0, ex: 'neutral', hands: { L: [-110, 400, 80], R: [110, 400, 80] }, hand: { L: 'mitten', R: 'mitten' } }),
          bos(t, { x: CHAIR[0], z: CHAIR[1], y: 0.1, face: hd(CHAIR, Uo), cheat: 0.55, cheatB: 0.3, ex: 'smug', eyes: 'half', brows: { tilt: 0.4, raise: 0.2, one: 0.8 }, crouch: 250, leanF: -14, torso: -6,
            feet: { L: [-40, 260, 300, -20], R: [40, 300, 320, -30] }, look: [-0.6, 0.1], headNod: -4,
            hands: { L: [-150, 520, 120], R: reach > 0.01 ? L([230, 600, 80], [330, 330, 60], reach) : [230 - 30 * wave, 700 + 40 * wave, 60] }, hand: { L: 'mitten', R: reach > 0.5 ? 'grip' : 'open' }, handDir: { R: -70 + 30 * wave } })] }); }),

    // S07 "Paling seratus dapur.": close on the boss; he flicks a kerupuk up on "seratus", it bounces off his forehead on "dapur"; he keeps the confident face (hold)
    S('S07', 12.3, 13.66, (t) => { const C = [2.2, 1.3, 0.05], up = wt('l03', 7), hit = wt('l03', 8), Uo = [1.35, -0.2];
      let kr = null; if (t < up) kr = { on: 'bosR', at: 'handR', off: [0, 0.04, 0], r: [0.3, 0, 0] };
      else if (t < hit) kr = { arc: { a: [up, 'bosR', 'handR'], b: [hit, 'bosR', 'head'], k: ramp(t, up, hit, (x) => x), h: 0.45 }, off: [0, 0.16, 0.06], r: [t * 9, 0, t * 5] };
      else kr = { arc: { a: [hit, 'bosR', 'head'], b: [3.6, 0.02, 1.1], k: ramp(t, hit, hit + 0.55, (x) => x), h: 0.35 }, off: [0, 0.16, 0.06], r: [t * 9, 0, t * 5] };
      const bump = recoil(t, hit, 1, 3, 6), hold = t > hit && t < hit + 0.75;
      return KIT(t, { cam: { ...cam([2.05, 1.35, -0.25], [2.85, 1.2, 0.75], 40), roll: 0.6 * buzz(t, hit, 1, 14, 8) }, dof: { cinf: 9, focus: 1.0, cmax: 9 },
        props: { kerupuk: { ...kr, s: 2.6 }, kursiBos: { p: [CHAIR[0] + 0.05, CHAIR[1] + 0.12], ry: hd(CHAIR, Uo) * Math.PI / 180, tip: 0.1 } },
        actors: [bos(t, { x: CHAIR[0], z: CHAIR[1], y: 0.1, face: hd(CHAIR, Uo), cheat: 0.6, cheatB: 0.3, ex: 'smug', eyes: hold ? 'squint' : 'half', brows: hold ? { tilt: -0.6, raise: 0.9 } : { tilt: 0.4, raise: 0.25, one: 0.8 },
          crouch: 250, leanF: -14 - 8 * bump, headNod: -10 - 28 * bump, head: 12 * bump, feet: { L: [-40, 260, 300, -20], R: [40, 300, 320, -30] }, mouth: t > up && t < hit + 0.1 ? 'O2' : hold ? 'wavy' : 'smirk', lookProp: t < hit ? 'kerupuk' : undefined, look: t >= hit ? [-0.5, 0] : undefined, lookGain: 4,
          hands: { L: [-150, 520, 120], R: P(t, [[12.3, [230, 560, 80]], [up - 0.12, [220, 520, 90]], [up, [240, 760, 90], 'snap'], [up + 0.3, [230, 600, 80]]]) }, hand: { L: 'mitten', R: 'open' } })] }); }),

    // S08 "Forbes taksir MU": Ujang slams the receipt calculator on table 1, the trays jump; he starts typing
    S('S08', 13.66, 14.9, (t) => { const slam = T.l04 + 0.02, dn = P(t, [[13.66, 0], [slam - 0.1, 0], [slam, 1, 'in'], [slam + 0.2, 0.85, 'out']]);
      return KIT(t, { cam: { ...cam([0.95, 1.2, 1.35], [0.7, 1.15, -1.5], 42), roll: 0.8 * buzz(t, slam, 1, 16, 8) }, kick: kick(slam, 0.02), dof: { cinf: 5, focus: 2.5, cmax: 5 },
        props: { calc: typed(t), stack: { p: [-0.3, 0.93 + 0.05 * pulse(t, slam + 0.05, 0.05), -1.35], n: 3, r: [0.02 * pulse(t, slam + 0.05, 0.06), 0.3, 0] } },
        actors: [ujang(t, { x: 0.75, z: -1.75, face: hd([0.75, -1.75], [0.95, 1.35]), cheat: 0.5, cheatB: 0.3, ex: 'effort', eyes: 'dot', brows: { tilt: 0.6, raise: 0.2 },
          hands: { L: L([-140, 760, 220], [-60, 450, 330], dn), R: L([140, 800, 220], [80, 450, 340], dn) }, hand: { L: 'open', R: 'open' }, crouch: 50 * dn, leanF: 14 * dn, headNod: 10 * dn }),
          worker(t, 'petugasR2', -0.4, -3.6, 160, 4, { headNod: 4 - 6 * pulse(t, slam + 0.1, 0.15) })] }); }),

    // S09 "tujuh koma dua miliar dolar,": insert from above, the finger types, the display fills, the paper starts to come out
    S('S09', 14.9, 16.55, (t) => { const tap = Math.abs(Math.sin(t * 16)), k = 0.03 * ramp(t, STRUK.a, 16.55, (x) => x);
      return KIT(t, { mb: 0.2, cam: cam([0.93, 1.42, -0.62], [0.85, 0.95, -1.06], 30), dof: { cinf: 12, focus: 0.5, cmax: 9 }, props: { calc: typed(t), strukW: { k } },
        actors: [ujang(t, { x: 0.75, z: -1.75, face: 0, cheat: 0, ex: 'effort', headNod: 30, hands: { L: [-90, 450, 330], R: [60, 460 + 30 * tap, 360] }, hand: { L: 'open', R: 'point' }, handDir: { R: 70 } })] }); }),

    // S10 "Bos. Seratus tiga puluh dua triliun rupiah.": low, following the paper as it runs off the table, along the floor, past the boss's
    // shoes (his feet come down off the table, his eyes follow it) and out of the door; the display ends on Rp132.602.400.000.000
    S('S10', 16.55, 19.6, (t, u) => { const k = L(0.03, 1, ramp(t, 16.55, 19.3, (x) => x)), down = ramp(t, 17.6, 17.95), Uo = [1.35, -0.2], f = E.io(u);
      const e = edge(clamp(k, 0.1, 0.5)), side = [e.dir[2], 0, -e.dir[0]];
      const fp = [e.p[0] - e.dir[0] * 1.2 - side[0] * 0.55, 0.62, e.p[2] - e.dir[2] * 1.2 - side[2] * 0.55], fl = [e.p[0] + e.dir[0] * 0.35, 0.05, e.p[2] + e.dir[2] * 0.35];
      const w = ramp(t, 17.8, 18.3), rf = ramp(t, 17.8, 19.6);
      const pre = ramp(t, 16.8, 17.15), fp2 = L([1.75, 0.75, 0.55], fp, pre), fl2 = L([1.05, 0.55, -0.92], fl, pre);
      return KIT(t, { cam: cam(L(fp2, L([3.9, 1.1, 2.9], [4.3, 0.95, 3.1], rf), w), L(fl2, L([2.0, 0.5, -0.3], [2.2, 0.35, 0.2], rf), w), L(50, 56, w)), dof: { cinf: 4, focus: L(1.4, 2.2, w), cmax: 4 }, mb: 0,
        props: { calc: typed(t), strukW: { k }, kursiBos: { p: [CHAIR[0] + 0.05, CHAIR[1] + 0.12], ry: hd(CHAIR, Uo) * Math.PI / 180, tip: 0.1 * (1 - down) } },
        actors: [bos(t, { x: CHAIR[0], z: CHAIR[1], y: 0.1 * (1 - down), face: hd(CHAIR, Uo), cheat: 0.5, cheatB: 0.3, ex: down > 0.5 ? 'confused' : 'smug', eyes: down > 0.5 ? 'wide' : 'half',
          crouch: 250 - 110 * down, leanF: L(-14, 20, down), feet: { L: L([-40, 260, 300, -20], [-30, 0, 40, 0], down), R: L([40, 300, 320, -30], [30, 0, -20, 0], down) }, headNod: L(-6, 30, down), look: [0.6, 0.8 * down],
          hands: { L: [-150, 520, 120], R: [150, 520, 120] }, hand: { L: 'mitten', R: 'mitten' } }),
          ujang(t, { x: 0.75, z: -1.75, face: hd([0.75, -1.75], CHAIR), cheat: 0.5, cheatB: 0.3, ex: 'smug', eyes: 'half', hands: { L: [90, 560, 140], R: [-90, 580, 150] }, hand: { L: 'fist', R: 'fist' } })] }); }),

    // S11 "Seratus tiga puluh dua TRILIUN?!": the boss sips his coffee, on "TRILIUN" it sprays out, the chair goes over backwards; Ujang ducks
    S('S11', 19.6, 21.79, (t) => { const tr = wt('l05', 4), sp = ramp(t, tr - 0.02, tr + 0.35, E.out), tip = P(t, [[19.6, 0.05], [tr, 0.05], [tr + 0.25, 0.5, 'out'], [tr + 0.5, 1.45, 'in'], [21.79, 1.42]]), Uo = [1.35, -0.2];
      const fall = clamp((tip - 0.05) / 1.4), sip = ramp(t, 19.62, 19.85) * (1 - ramp(t, tr + 0.3, tr + 0.5));
      return KIT(t, { cam: { ...cam([4.2, 1.35, 2.65], [2.6, 1.0, 0.45], 48), roll: 1.2 * buzz(t, tr + 0.5, 1, 14, 7) }, kick: kick(tr + 0.5, 0.03), dof: { cinf: 6, focus: 2.7, cmax: 6 },
        props: { kursiBos: { p: [CHAIR[0] + 0.05, CHAIR[1] + 0.12], ry: hd(CHAIR, Uo) * Math.PI / 180, tip }, cangkir: { on: 'bosR', at: 'handR', off: [0, 0.05, 0], r: [0.2 + 0.6 * sp, 0, -0.9 - 0.6 * sp] },
          strukW: { k: 1 }, ...(sp > 0 && t < tr + 1.4 ? { semburan: { on: 'bosR', at: 'mouth', off: [-0.03, 0, 0.02], dir: [-0.6, 0.45, 0.55], k: 0.25 + 0.75 * sp } } : {}), calc: typed(t) },
        actors: [bos(t, { x: CHAIR[0] - 0.25 * fall, z: CHAIR[1] + 0.15 * fall, y: 0.1 + 0.05 * fall, roll: 75 * fall, face: hd(CHAIR, Uo), cheat: 0.7, cheatB: 0.4, ex: t < tr ? 'smug' : 'shock', eyes: t < tr ? 'half' : 'wide',
          brows: t < tr ? { tilt: 0.3, raise: 0.2 } : { tilt: -0.6, raise: 1 }, mouth: t > tr ? 'O2' : undefined, sweat: t > tr, crouch: 250, leanF: -14 - 20 * fall, feet: { L: [-60, 210 + 120 * fall, 260, -30], R: [60, 300 + 120 * fall, 300, -40] },
          hands: { L: L([-150, 520, 120], [-300, 640, 200], sp), R: L([120, 640, 280], [330, 760, 80], sp) }, hand: { L: sp > 0.5 ? 'open' : 'mitten', R: 'grip' }, headNod: -10 * sip }),
          ujang(t, { x: 0.75, z: -1.75, face: hd([0.75, -1.75], CHAIR), cheat: 0.5, cheatB: 0.3, ex: t > tr + 0.1 ? 'scared' : 'smug', eyes: t > tr + 0.1 ? 'wide' : 'half', crouch: 120 * ramp(t, tr + 0.05, tr + 0.25) * (1 - ramp(t, tr + 1.0, tr + 1.3)),
            hands: t > tr + 0.05 ? { L: [-170, 740, 260], R: [170, 760, 260] } : { L: [90, 560, 140], R: [-90, 580, 150] }, hand: { L: t > tr ? 'open' : 'fist', R: t > tr ? 'open' : 'fist' } })] }); }),

    // S12 "Satu dapur kayak gini": Ujang knocks the tiled wall twice (one, two), flour dust sifts down off the shelf
    S('S12', 21.79, 23.1, (t) => { const k1 = wt('l06', 0), k2 = wt('l06', 1), W0 = [-4.35, -2.6], knock = Math.max(pulse(t, k1, 0.05), pulse(t, k2, 0.05));
      return KIT(t, { cam: cam([-2.55, 1.6, 0.15], [-4.6, 1.45, -2.75], 44), dof: { cinf: 5, focus: 3.0, cmax: 5 },
        fx: [...steam(t), { key: 'dust', kind: 'softdust', p: [-4.75, 1.95, -2.85], size: 0.7, k: ramp(t, k1, k1 + 0.9, (x) => x), depth: true }],
        actors: [ujang(t, { x: W0[0], z: W0[1], face: -95, cheat: 0.65, cheatB: 0.35, ex: 'happy', eyes: 'dot', brows: { tilt: -0.2, raise: 0.6 }, look: [0.4, 0.1],
          hands: { L: [-120, 450, 120], R: [260, 680 + 20 * knock, 220 - 60 * knock] }, hand: { L: 'mitten', R: 'fist' }, leanF: 4 * knock, head: -4 * knock })] }); }),

    // S13 "empat setengah miliar.": outside, the first SPPG building; a giant price tag drops on a rope off the roof corner on "empat" and swings;
    // a delivery worker in the yard turns to look
    S('S13', 23.1, 24.6, (t) => { const d = wt('l06', 4), drop = ramp(t, d - 0.05, d + 0.25, E.in), sw = t > d + 0.25 ? 0.35 * Math.exp(-(t - d - 0.25) * 1.6) * Math.sin((t - d - 0.25) * 6) : 0;
      return { set: 'kota', props: { kota2: { on: true, n: 1 }, field: { n: 1 }, hills: {}, label: { p: [3.2, L(16, 6.4, drop), 14.2], ry: 0, sw } }, mb: 0.2, vig: 0.4,
        sun: [-260, 300, 260], sunI: 3.4, sunCol: '#fff3e0', look: { skyCols: [[0.84, 0.91, 0.98], [0.33, 0.58, 0.92]], clouds: 0.5, fog: ['#dfe8f0', 300, 3200], hemi: ['#dbe6ff', '#8a8a6a', 1.15], sat: 1.04, expo: 1.08, bloom: 0.25, curve: 0.08, gain: '#fffaf2' },
        cam: cam([-7.5, 1.7, 33], [1.5, 4.6, 12], 50), dof: { cinf: 0 }, shadow: { ext: 60, c: [0, 18] },
        actors: [worker(t, 'petugasR1', -2.6, 21.5, L(150, 40, ramp(t, d + 0.15, d + 0.45)), 2, { ex: t > d + 0.2 ? 'shock' : 'neutral', eyes: t > d + 0.2 ? 'wide' : 'dot', tool: 'ompreng', toolHand: 'R', toolAng: 0, hand: { L: 'grip', R: 'open' }, handDir: { R: -90 }, hands: { L: [-90, 470, 200], R: [160, 560, 220] } })],
        subY: 1500 }; }),

    // S14 - S15 "Jadi... dua puluh sembilan ribu dapur!": one crane move up the water tower (Ujang on the deck looks up at us), and on "dapur!"
    // the empty fields fill: copies of the kitchen pop out in a wave from the first one to the hills (count by distance)
    S('S14', 24.6, 27.65, (t, u) => { const g = ramp(t, GROW.a, GROW.b, (x) => x), n = Math.round(1 + 29466 * Math.pow(g, 2.4)), cr = E.io(ramp(t, 24.6, 26.2)), set = ramp(t, 26.0, 27.4);
      const C = t < 26.2 ? L([-12, 4, 46], [-22.5, 35.5, 48.2], cr) : L([-22.5, 35.5, 48.2], [-25, 38.6, 55.5], set), LK = t < 26.2 ? L([-8, 8, 20], [-25, 34, 40.6], cr) : L([-25, 34, 40.6], [-24, -50, -400], E.io(set));
      const jump = hop(t, wt('l06', 12) + 0.05, { h: 0.35, pre: 0.1, dur: 0.45 }), cheer = ramp(t, wt('l06', 12), wt('l06', 12) + 0.2, E.out);
      return { set: 'kota', props: { kota2: { on: true, n }, field: { n }, hills: {} }, mb: 0.15, vig: 0.42,
        sun: [-260, 300, 260], sunI: 3.4, sunCol: '#fff3e0', look: { skyCols: [[0.84, 0.91, 0.98], [0.33, 0.58, 0.92]], clouds: 0.5, fog: ['#dfe8f0', 300, 4200], hemi: ['#dbe6ff', '#8a8a6a', 1.15], sat: 1.06, expo: 1.08, bloom: 0.3, curve: 0.1, gain: '#fffaf2' },
        cam: cam(C, LK, L(50, 46, set)), dof: { cinf: 0 }, shadow: { ext: 220, c: [-20, -60] },
        actors: [{ id: 'ujangR', x: -25.3, z: 40.6, y: 33.15 + jump.y, sq: jump.sq, scale: SC, face: hd([-25.3, 40.6], [C[0], C[2]]), cheat: 0.5, ex: cheer > 0.5 ? 'laugh' : 'happy', eyes: cheer > 0.5 ? 'happy' : 'dot',
          look: [0, cheer > 0.5 ? 0.3 : -0.6], hands: { L: L([-120, 450, 80], [-260, 900, 40], cheer), R: L([120, 450, 80], [260, 900, 40], cheer) }, hand: { L: 'open', R: 'open' }, head: -10 * cheer }],
        subY: 430 }; }),

    // S16 "Wih...": the boss in the yard, close and low: he lowers his head and stares, mouth falling open, kitchens to the horizon behind him
    S('S16', 27.65, 29.4, (t, u) => { const B = [-9, 28], o = ramp(t, 27.7, 28.6);
      return { set: 'kota', props: { kota2: { on: true, n: 29467 }, field: { n: 29467 }, hills: {} }, mb: 0.1, vig: 0.45,
        sun: [-260, 300, 260], sunI: 3.4, sunCol: '#fff3e0', look: { skyCols: [[0.84, 0.91, 0.98], [0.33, 0.58, 0.92]], clouds: 0.5, fog: ['#dfe8f0', 300, 4200], hemi: ['#dbe6ff', '#8a8a6a', 1.15], sat: 1.04, expo: 1.08, bloom: 0.3, curve: 0.1, gain: '#fffaf2' },
        cam: cam(L([-9.15, 1.3, 29.25], [-9.1, 1.32, 29.05], E.io(u)), [-8.95, 1.62, 27.5], 34), dof: { cinf: 0 }, shadow: { ext: 30, c: [-9, 26] },
        actors: [bos(t, { x: B[0], z: B[1], face: 10, cheat: 0.9, cheatB: 0.6, ex: 'shock', eyes: 'wide', brows: { tilt: -0.5, raise: L(0.3, 1, o) }, mouth: 'O2', mouthOpen: o, look: [0.3, -0.7],
          headNod: L(-4, -14, o), hands: { L: [-120, 420, 60], R: [120, 420, 60] }, hand: { L: 'mitten', R: 'mitten' }, exTalk: 'shock' })], subY: 1550 }; }),

    // S17 "satu Indonesia kebagian dapur atuh.": straight up, the field of kitchens spreading to every horizon
    S('S17', 29.4, 30.99, (t, u) => { const f = E.io(u);
      return { set: 'kota', props: { kota2: { on: true, n: 29467 }, field: { n: 29467 }, hills: {} }, mb: 0, vig: 0.4,
        sun: [-260, 300, 260], sunI: 3.4, sunCol: '#fff3e0', look: { skyCols: [[0.84, 0.91, 0.98], [0.33, 0.58, 0.92]], clouds: 0.5, fog: ['#e4ecf2', 900, 7000], hemi: ['#dbe6ff', '#8a8a6a', 1.15], sat: 1.04, expo: 1.08, bloom: 0.3, curve: 0.1, gain: '#fffaf2' },
        cam: cam(L([-40, 120, 160], [-200, 900, 900], f), L([-10, 0, -60], [0, 0, -700], f), 50, { far: 20000 }), dof: { cinf: 0 }, shadow: { ext: 900, c: [0, -400] }, actors: [], subY: 1550 }; }),

    // S18 "Atau langsung jadi makanan:": Ujang slides a full tray down table 1 like a bartender; the cooks along the line lift their hands
    // out of its way one by one; it shoots off the end toward the door (match cut to the stadium)
    S('S18', 30.99, 32.65, (t, u) => { const go = wt('l08', 1) - 0.05, k = ramp(t, go, 32.25, (x) => x * (2 - x)), out = ramp(t, 32.25, 32.65, (x) => x), x = L(-1.05, 1.55, k);
      const tr = t < 32.25 ? [x, 0.955, -1.35] : [L(1.55, 1.05, out), 0.955 + 0.4 * out + 0.25 * Math.sin(out * Math.PI), L(-1.35, 0.75, out * out * (3 - 2 * out))];
      const dodge = (x0) => ramp(t, go + (x0 + 1.05) / 2.6 * (32.25 - go) - 0.25, go + (x0 + 1.05) / 2.6 * (32.25 - go), E.out) * (1 - ramp(t, go + (x0 + 1.05) / 2.6 * (32.25 - go) + 0.35, go + (x0 + 1.05) / 2.6 * (32.25 - go) + 0.6));
      const push = antic(t, go, { pre: 0.15, dip: 0.3, f: 3, z: 0.4 });
      return KIT(t, { mb: 0.6, cam: cam([L(-0.2, 1.0, E.io(ramp(t, go, 32.4))), 1.45, 1.3], [L(-0.2, 1.6, E.io(ramp(t, go, 32.5))), 1.0, -1.5], 54), dof: { cinf: 4, focus: t > 32.25 ? L(2.1, 0.6, out) : 2.1, cmax: 4 },
        props: { slide: { p: tr, r: [t > 32.25 ? 1.25 * out : 0, t > 32.25 ? 0.6 * out : 0, t > 32.25 ? 0.4 * Math.sin(out * 9) : 0] }, stack: { p: [0.95, 0.93, -1.62], n: 2 + Math.round(16 * ramp(t, 30.99, 32.2, (x) => x)), r: [0, 0.3, 0] } },
        actors: [ujang(t, { x: -1.5, z: -1.95, face: 120, cheat: 0.5, cheatB: 0.3, ex: 'smug', eyes: 'half', brows: { tilt: 0, raise: 0.3, one: 0.8 }, hands: { L: [-110, 400, 80], R: L([150, 470, 200], [250, 470, 360], clamp(push, 0, 1)) }, hand: { L: 'mitten', R: 'open' }, leanF: 10 * clamp(push, 0, 1) }),
          ...[[-0.2, 'petugasR1', 2], [0.65, 'petugasR2', 4], [1.35, 'petugasR3', 3]].map(([x0, id, sd]) => { const dg = dodge(x0); return worker(t, id, x0, -2.15, 25 - 30 * (x0 > 0.5), sd, dg > 0.02 ? { ex: 'scared', eyes: 'wide', hands: { L: L([-90, 470, 200], [-160, 820, 160], dg), R: L([90, 470, 200], [160, 840, 160], dg) }, hand: { L: 'open', R: 'open' }, leanF: -10 * dg } : {}); })] }); }),

    tes.A4,   // S19 (32.65 - 34.50)

    // S20 "Tujuh puluh juta anak makan gratis...": the stands full of schoolkids eating from trays; a tray passed along the front row; the kid in
    // front beams at us with full cheeks
    S('S20', 34.5, 36.7, (t, u) => { const f = E.io(u), Z0 = -62.6, row = (r) => [Z0 - r * 0.8, 0.42 * (r + 1)];
      const kids = [[-1.6, 0, 1], [-0.95, 0, 2], [-0.3, 0, 3], [0.35, 0, 4], [1.0, 0, 5], [-1.3, 1, 6], [-0.6, 1, 7], [0.1, 1, 8], [0.8, 1, 9], [-0.9, 2, 10], [0.4, 2, 11]];
      const pass = L(-1.6, 1.0, ramp(t, 34.6, 36.4, (x) => x)), holder = Math.round((pass + 1.6) / 0.65);
      const acts = kids.map(([x, r, i]) => { const [z, y] = row(r), b = Math.sin(t * 6 + i), me = r === 0 && i === 1 + holder, chew = Math.sin(t * 14 + i);
        return { id: 'anakR' + i, x, z, y, scale: 0.78, face: 0, cheat: 0.6, ex: i === 3 ? 'laugh' : ['happy', 'laugh', 'happy'][i % 3], eyes: i === 3 ? 'happy' : 'dot', mouth: i % 2 ? 'wavy' : undefined, headNod: 8 + 4 * chew, blink: blinkAt(t, [35 + i * 0.2]),
          hands: me ? { L: [-120, 520, 260], R: [140, 540, 260] } : { L: [-100, 470 + 20 * b, 220], R: [110, 640 + 20 * chew, 200] }, hand: { L: 'grip', R: 'grip' }, ...(r > 0 || !me ? { tool: 'ompreng', toolHand: 'L', toolAng: 0, toolScale: 0.8 } : {}) }; });
      return { set: 'stadion', props: { kids: { on: 1 }, heap: { level: 1.2 }, ompreng3: { p: [pass, row(0)[1] + 0.95, row(0)[0] + 0.25], r: [0.4, 0, 0], s: 0.9 } }, mb: 0.3, vig: 0.4,
        look: { hdri: 'kloofendal_48d_partly_cloudy_puresky', envI: 1.15, bloom: 0.3, curve: 0.18, sat: 1.0 },
        cam: cam([L(-1.2, 0.8, f), 1.55, -59.4], [L(-0.9, 1.0, f), 1.25, -63.2], 46), dof: { cinf: 3, focus: 3.4, cmax: 4 }, shadow: { ext: 12, c: [0, -63] }, actors: acts, subY: 1550 }; }),

    // S21 "seratus delapan puluh sembilan hari!": time-lapse from the stands: sun and night chase each other, the pitch's tray heap is eaten and
    // refilled, the big screen counts the days 0 -> 189
    S('S21', 36.7, 38.45, (t, u) => { const ph = u * 6, day = 0.5 + 0.5 * Math.cos(ph * 2 * Math.PI), lvl = 1.6 + 1.2 * Math.sin(ph * 2 * Math.PI + 1);
      return { set: 'stadion', props: { heap: { level: lvl }, screen: { n: 13260240000, days: Math.round(189 * clamp(u * 1.05)) } }, mb: 0, vig: 0.45,
        sun: [Math.cos(ph * 2 * Math.PI) * 300, 40 + 280 * day, Math.sin(ph * 2 * Math.PI) * 300], sunI: 1.0 + 2.4 * day, sunCol: '#fff1de',
        look: { skyCols: [[L(0.05, 0.86, day), L(0.07, 0.9, day), L(0.18, 0.96, day)], [L(0.02, 0.36, day), L(0.03, 0.58, day), L(0.12, 0.9, day)]], clouds: 0.5, hemi: ['#dbe6ff', '#555a6a', 0.7 + 0.5 * day], expo: L(0.85, 1.1, day), sat: 1.0, bloom: 0.3 },
        cam: cam([-9, 25, -8], [-29, 24, -70], 46), dof: { cinf: 0 }, shadow: { ext: 90, c: [-10, -20] }, actors: [], subY: 1550 }; }),

    // S22 "Berarti MU lebih kaya dari MBG dong?": back in the kitchen, the boss gets up beside his toppled chair, brushes the coffee off,
    // winds his red scarf on and kisses it on "MBG dong"
    S('S22', 38.45, 41.9, (t) => { const up = ramp(t, 38.5, 39.1, E.out), wrap = ramp(t, 39.4, 40.2), kiss = pulse(t, wt('l09', 5) + 0.05, 0.25), Uo = [1.35, -0.2], B = [2.75, 0.75];
      return KIT(t, { cam: cam([0.85, 1.75, -0.95], [2.65, 1.25, 0.75], 40), dof: { cinf: 7, focus: 2.6, cmax: 7 },
        props: { kursiBos: { p: [CHAIR[0] + 0.25, CHAIR[1] + 0.3], ry: hd(CHAIR, Uo) * Math.PI / 180, tip: 1.45 }, calc: { v: '132.602.400.000.000', unit: 'Rp' } },
        actors: [ujang(t, { x: Uo[0], z: Uo[1], face: hd(Uo, B), cheat: 0, cheatB: 0, ex: 'neutral', hands: { L: [-110, 400, 80], R: [110, 400, 80] }, hand: { L: 'mitten', R: 'mitten' } }),
          bos(t, { x: B[0], z: B[1], face: hd(B, Uo), cheat: 0.6, cheatB: 0.35, ex: kiss > 0.3 ? 'happy' : 'smug', eyes: kiss > 0.3 ? 'happy' : 'half', brows: { tilt: 0.3, raise: 0.3, one: 0.7 }, scarf: t > 39.5, crouch: L(150, 0, up),
            headNod: L(20, -4, up) + 18 * kiss, hands: t < 39.3 ? { L: [-60, 520, 200], R: [80 + 40 * Math.sin(t * 20), 560, 220] } : wrap < 1 ? { L: [-70, 700, 160], R: [70, 720, 160] } : { L: [20, 640 - 40 * kiss, 240], R: [-20, 600, 220] },
            hand: { L: 'open', R: 'open' } })] }); }),

    // S23 "Belum, Bos.": close on Ujang, cool light; one finger goes up, slowly
    S('S23', 41.9, 43.3, (t) => { const f = ramp(t, wt('l10', 0) - 0.05, wt('l10', 0) + 0.35, E.out);
      return KIT(t, { look: { ...KLOOK_CLEAN, gain: '#eef4ff', hemi: ['#b9cbe6', '#3f4652', 0.6] }, vig: 0.5, cam: cam([0.85, 1.6, -0.45], [0.6, 1.68, -1.95], 40), dof: { cinf: 7, focus: 1.5, cmax: 7 },
        actors: [ujang(t, { x: U1[0], z: U1[1], face: hd(U1, [0.8, -0.95]), cheat: 0.6, cheatB: 0.4, ex: 'smug', eyes: 'half', brows: { tilt: 0.2, raise: 0.3, one: 0.9 }, mouth: 'smirk', exTalk: 'talk',
          hands: { L: [-110, 400, 80], R: L([120, 420, 120], [190, 700, 260], f) }, hand: { L: 'mitten', R: f > 0.4 ? 'point' : 'mitten' }, handDir: { R: -90 }, head: 6 })] }); }),

    // S24 "Anggaran MBG tahun depan dua ratus empat puluh triliun.": Ujang hits "="; the second receipt shoots out like a fire hose and winds
    // round the boss up to his scarf on "triliun": a paper mummy, only his eyes
    S('S24', 43.3, 46.6, (t) => { const eq = wt('l10', 2), k = ramp(t, eq + 0.1, wt('l10', 10, 1), (x) => x), B = [2.75, 0.75];
      return KIT(t, { mb: 0.5, cam: cam([0.7, 1.6, -1.25], [2.7, 1.15, 0.75], 44), dof: { cinf: 5, focus: 3.0, cmax: 5 }, kick: kick(eq, 0.015),
        props: { calc: { v: t < eq ? '132.602.400.000.000' : '240.000.000.000.000', unit: 'Rp' }, mumi: { c: [B[0] + 0.02, B[1] + 0.05], k }, kursiBos: { p: [CHAIR[0] + 0.25, CHAIR[1] + 0.3], ry: 0.4, tip: 1.45 } },
        actors: [ujang(t, { x: 0.75, z: -1.75, face: hd([0.75, -1.75], [0.3, 2.5]), cheat: 0.5, cheatB: 0.3, ex: 'smug', eyes: 'half', hands: { L: [-110, 400, 80], R: L([120, 700, 260], [70, 460, 340], ramp(t, eq - 0.2, eq, E.in)) }, hand: { L: 'mitten', R: 'point' }, handDir: { R: 80 } }),
          bos(t, { x: B[0], z: B[1], face: hd(B, [0.3, 2.5]), cheat: 0.7, cheatB: 0.5, ex: k > 0.2 ? 'shock' : 'smug', eyes: k > 0.2 ? 'wide' : 'half', brows: k > 0.2 ? { tilt: -0.6, raise: 1 } : { tilt: 0.3, raise: 0.3 }, scarf: true, sweat: k > 0.3,
            hands: L([20, 600, 240], [-40, 420, 60], ramp(t, eq + 0.2, eq + 0.6)), hand: { L: 'open', R: 'open' }, sx: 1 + 0.05 * k })] }); }),

    // S25 "Itu hampir dua MU...": over the Manchester roofs: a second stadium rises out of the ground beside the first on "dua", stops at 80 %
    // under scaffolding and a crane ("hampir")
    S('S25', 46.6, 48.4, (t, u) => { const k = 0.8 * ramp(t, wt('l10', 13) - 0.15, wt('l10', 14, 1), E.out), f = E.io(u);
      return { set: 'stadion', props: { twin: { k }, scaffold: {}, rumah: {} }, actors: [], mb: 0, vig: 0.4, cam: { ...cam(L([-230, 120, 150], [-250, 150, 170], f), [80, L(0, 10, f), 0], 52), roll: 0.4 * buzz(t, wt('l10', 14, 1), 1, 10, 6) },
        dof: { cinf: 0 }, shadow: { ext: 260, c: [90, 40] }, subY: 430 }; }),

    // S26 "habis setahun.": the boss deflates; behind him the calendar flips through twelve months in a second; his scarf slides down and away
    S('S26', 48.4, 49.47, (t, u) => { const B = [-0.75, -5.0];
      return KIT(t, { cam: cam([-0.55, 1.65, -2.4], [-0.5, 1.75, -5.6], 44), dof: { cinf: 6, focus: 2.6, cmax: 6 },
        props: { kalender: { p: [-0.25, 2.12, -6.36], s: 1.7, m: 12 * ramp(t, 48.45, 49.35, (x) => x) } },
        actors: [bos(t, { x: B[0], z: B[1], face: 5, cheat: 0.8, cheatB: 0.5, ex: 'sad', eyes: 'half', mouth: 'wavy', brows: { tilt: -1, raise: 0.4 }, scarf: true, scarfDrop: ramp(t, 48.6, 49.4, E.in),
          crouch: L(0, 60, ramp(t, 48.45, 49.2)), headNod: L(0, 22, ramp(t, 48.45, 49.2)), hands: { L: [-110, 380, 40], R: [110, 380, 40] }, hand: { L: 'mitten', R: 'mitten' }, sweat: true })] }); }),

    // S27 "Menurut kalian: A, beli MU.": the boss turns quiz-show host under the poll board (moved up into the frame), a ladle for a microphone;
    // he presents the board, on "A" he holds up his phone and taps "buy"; Ujang, at the side, facepalms
    S('S27', 49.47, 52.5, (t) => { const a = ramp(t, POLL.A - 0.1, POLL.A + 0.12, E.out), tap = t > 51.25 ? Math.abs(Math.sin((t - 51.25) * 9)) : 0, fp = ramp(t, 51.0, 51.3), pres = ramp(t, 49.5, 49.8, E.out);
      return KIT(t, { cam: QCAM, dof: { cinf: 5, focus: 3.0, cmax: 5 },
        props: { board: { mode: 'poll', n: t < POLL.A ? 0 : 1, pick: t < POLL.A ? -1 : 0, p: QBOARD }, kalender: { p: QCAL, m: 11 } },
        actors: [bos(t, { x: QB[0], z: QB[1], face: 0, cheat: 0.8, cheatB: 0.6, ex: 'happy', eyes: 'dot', brows: { tilt: -0.2, raise: 0.7 }, scarf: false, head: a < 0.5 ? -8 * pres : 4,
          hands: a < 0.5 ? { L: L([-110, 420, 80], [-300, 880, 160], pres), R: [90, 720, 300] } : { L: [-60, 700 - 30 * tap, 300], R: L([150, 560, 200], [140, 760, 260], a) },
          hand: { L: a < 0.5 ? 'point' : 'point', R: 'grip' }, handDir: { L: a < 0.5 ? 140 : 60, R: -90 }, tool: a > 0.5 ? 'phone' : 'sutil', toolHand: 'R', toolAng: a > 0.5 ? 0 : 0.35 }),
          ujang(t, { x: QU[0], z: QU[1], face: 30, cheat: 0.5, cheatB: 0.3, ex: fp > 0.5 ? 'sad' : 'neutral', eyes: fp > 0.5 ? 'squint' : 'dot', mouth: fp > 0.5 ? 'wavy' : undefined, look: [0.6, 0.1],
            hands: { L: [-110, 400, 80], R: L([110, 400, 80], [40, 720, 230], fp) }, hand: { L: 'mitten', R: 'open' }, headNod: 16 * fp })] }); }),

    // S28 "B, bangun dua puluh sembilan ribu dapur.": the same framing; on "B" he shows an open palm to the board, then a tiny SPPG kitchen
    // sits in his hand; on "bangun" he blows on it and it multiplies into rows of little kitchens; Ujang leans in, interested
    S('S28', 52.5, 55.0, (t) => { const bw = wt('l11', 6), blow = pulse(t, bw + 0.05, 0.14), k = ramp(t, bw + 0.08, wt('l11', 11, 1), (x) => x), show = ramp(t, 52.8, 53.05, E.out), b = ramp(t, POLL.B - 0.05, POLL.B + 0.15, E.out) * (1 - show);
      return KIT(t, { cam: QCAM, dof: { cinf: 5, focus: 3.0, cmax: 5 },
        props: { board: { mode: 'poll', n: 2, pick: 1, p: QBOARD }, kalender: { p: QCAL, m: 11 }, ...(show > 0.05 ? { maket: { on: 'bosR', at: 'handR', off: [0, 0.03, 0.04], n: 1 + Math.round(23 * k), k: 1, spread: 1.3 * k, s: 1.25 * show } } : {}) },
        actors: [bos(t, { x: QB[0], z: QB[1], face: 0, cheat: 0.8, cheatB: 0.6, ex: 'smug', eyes: 'dot', brows: { tilt: -0.2, raise: 0.6 }, mouth: blow > 0.3 ? 'O2' : undefined, scarf: false,
          hands: { L: L([-120, 520, 160], [-320, 820, 200], b), R: L([150, 470, 200], [120, 560, 330], show) }, hand: { L: b > 0.3 ? 'open' : 'mitten', R: 'open' }, handDir: { R: -100 }, leanF: 10 * blow, headNod: 10 * blow }),
          ujang(t, { x: QU[0], z: QU[1], face: 40, cheat: 0.5, cheatB: 0.3, ex: 'happy', eyes: 'wide', brows: { tilt: -0.3, raise: 0.8 }, leanF: 14 * ramp(t, 53.5, 53.9), look: [0.7, 0.0], hands: { L: [-110, 400, 80], R: [110, 400, 80] }, hand: { L: 'mitten', R: 'mitten' } })] }); }),

    tes.A6,   // S29 - S30 (55.0 - 58.9)

    // the last beat: the frame holds while the poll card comes up (loops to the cover)
    { id: 'S30b', dur: T.end - 58.9, fn: (u) => ({ ...tes.A6.fn(1), mb: 0, ov: { poll: clamp(0.5 + u * 3), noSub: true } }) },
  ];
}
