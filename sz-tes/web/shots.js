// Segment-Zero-style test v5: 7 cuts, ~12.85 s, no real story — only to test the look (characters, world, light, camera, fx, text).
// v5: high 3/4 wide-lens cameras (diorama look), giant stopwatch callout, tracking run along the scooters, bigger end framing.
// World: sunny Bandung alley "gang", workshop on the left (x < -2.6), parked scooters on the right (x = 1.55, z = -3.6 - 1.25 i).
const ease = (x) => x * x * (3 - 2 * x), smoother = (x) => x * x * x * (x * (x * 6 - 15) + 10), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a, b, k) => (Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * k) : a + (b - a) * k);
const cam = (pos, look, fov = 40, o = {}) => ({ pos, look, fov, ...o });
const camK = (a, b, k) => ({ pos: mix(a.pos, b.pos, k), look: mix(a.look, b.look, k), fov: mix(a.fov, b.fov, k), roll: mix(a.roll || 0, b.roll || 0, k) });
const blink = (f, seed) => ((f + seed * 37) % 83 < 4 ? 1 : 0);
const pop = (k) => (k <= 0 ? 0 : k < 0.5 ? 1.15 * Math.sin((k / 0.5) * Math.PI / 2) : 1.15 - 0.15 * clamp((k - 0.5) / 0.5));

const UJ = [-0.05, -0.55], BOS = [1.2, 1.3];
// body motion for flat cards: hops with squash on take-off/landing, walk/run with alternating legs + bob
const hopY = (lt, starts, dur = 0.42, h = 0.13) => { for (const s0 of starts) { const k = (lt - s0) / dur; if (k >= 0 && k <= 1) return h * Math.sin(Math.PI * k); } return 0; };
const sq = (lt, marks, w = 0.09) => { let v = 0; for (const m of marks) v = Math.max(v, 1 - Math.abs(lt - m) / w); return clamp(v); };
const squash = (k, a = 0.08) => ({ sy: 1 - a * k, sx: 1 + a * 0.75 * k });
const orbit = (c, r, h, deg) => [c[0] + r * Math.sin(deg * Math.PI / 180), h, c[2] + r * Math.cos(deg * Math.PI / 180)];
const puffs = (lt, lands, on, x = 300) => lands.map((t0, i) => ({ key: on + 'puff' + i, kind: 'puff', on, at: [x, 965], size: 0.55, k: (lt - t0) / 0.4 })).filter((e) => e.k > 0 && e.k < 1);
const walk = (lt, speed = 2.2, amp = 16, bob = 0.022, lean = 2) => { const ph = lt * Math.PI * 2 * speed; return { legs: [amp * Math.sin(ph), -amp * Math.sin(ph)], y: bob * Math.abs(Math.sin(ph)), lean }; };

// S6 run: Ujang runs toward the camera along the parked row; each scooter turns from X to check as he passes it
const RUN = { t0: 7.9, dur: 2.5, z0: -17.4, z1: -2.6, x: 0.72 };
const runZ = (lt) => RUN.z0 + (RUN.z1 - RUN.z0) * (lt / RUN.dur);
const SCOOT = (i) => -3.6 - i * 1.25;
const passT = (i) => RUN.t0 + ((SCOOT(i) - 0.15 - RUN.z0) / (RUN.z1 - RUN.z0)) * RUN.dur;   // when he is level with scooter i

export const SUBS = [
  [0.12, 1.15, 'ujang bisa'], [1.15, 2.2, 'benerin motor'], [2.2, 3.0, 'dalam sepuluh'], [3.0, 3.75, 'menit.'], [3.75, 4.3, 'bosnya?'],
  [4.3, 5.25, 'cuma bisa'], [5.25, 6.2, 'nyuruh.'], [6.2, 7.05, 'ujang kerja'], [7.05, 7.9, 'keras,'], [7.9, 9.1, 'sepuluh motor,'], [9.1, 10.4, 'satu hari.'], [10.4, 12.8, 'bosnya kaget.'],
];
export const END = { top: 'KOMEN', big: 'GAS', sub: ['kalau mau versi', 'lengkapnya'] };

const S2END = cam([1.02, 2.0, 2.05], [-0.45, 0.85, -1.05], 50), S4A = cam([1.1, 2.4, 4.7], [0.72, 1.12, 0.38], 50), S4B = cam([1.06, 2.28, 4.3], [0.72, 1.15, 0.38], 49);
const BOS7 = [0.8, 0.35], M7 = [0.375, -0.1];

export function buildShots() {
  return [
    // S1 2.2 s — high 3/4 orbit down onto Ujang in front of his shop, two happy hops
    { id: 'S1', dur: 2.2, fn: (u, lf) => { const k = smoother(u), sw = Math.pow(1 - clamp(u / 0.3), 3), o = orbit([-0.15, 0, -0.6], mix(3.1, 2.4, k), mix(2.4, 2.05, k), mix(36, 22, k)); return { set: 'gang', mb: 0.7,
      cam: cam([o[0] - 0.4 * sw, o[1] + 3.2 * sw, o[2] + 2.6 * sw], [mix(-0.3, -0.22, k) + 0.2 * sw, mix(0.72, 0.8, k) - 0.4 * sw, -0.7 + 0.5 * sw], mix(58, 55, k) + 6 * sw),
      dof: { cinf: 20 }, fx: puffs(lf / 30, [0.67, 1.57], 'ujang'),
      actors: [(() => { const lt = lf / 30, H = [0.25, 1.15]; return { id: 'ujang', x: UJ[0], z: UJ[1], ex: 'happy', blink: 0, y: hopY(lt, H), ...squash(sq(lt, H.flatMap((h) => [h, h + 0.42]))),
        armR: [470 - 8 * Math.sin(lf * 0.3), 300 + 6 * Math.sin(lf * 0.3) - 40 * (hopY(lt, H) > 0.02)], armL: [196, 566 - 120 * (hopY(lt, H) > 0.02)], tool: 'wrench', toolAng: -0.25 + 0.12 * Math.sin(lf * 0.3), lean: 1.5 * Math.sin(lf * 0.12) }; })()] }; } },
    // S2 1.5 s — giant stopwatch pops up in front of the lens, hand sweeps 0 -> 10 minutes; Ujang works the scooter behind it
    { id: 'S2', dur: 1.5, fn: (u, lf) => { const lt = lf / 30, k = smoother(u), m = 10 * smoother(clamp((lt - 0.22) / 1.0)), hit = clamp((lt - 1.22) / 0.22), d = mix(2.0, 1.9, k);
      return { set: 'gang', cam: camK(cam([1.2, 2.1, 2.35], [-0.45, 0.85, -1.05], 50), S2END, k), dof: { focus: d, cinf: 12 },
        props: { watch: { d, r: -0.12, u: -0.24, s: 0.9 * pop(clamp(lt / 0.3)) * (1 + 0.07 * Math.sin(Math.PI * hit)), min: m, yaw: mix(-0.42, -0.34, k), pitch: 0.14, roll: 0.05 } },
        actors: [{ id: 'ujang', x: 0.1, z: -0.85, ex: 'effort', blink: 0, armR: [430 + 22 * Math.sin(lf * 1.1), 470 + 26 * Math.cos(lf * 1.1)], armL: [200, 520], tool: 'wrench', toolAng: -1.1 + 0.45 * Math.sin(lf * 1.1), lean: -3, legs: [-8, 8] }] }; } },
    // S3 0.55 s — whip pan from the stopwatch framing to the S4 framing (motion blur)
    { id: 'S3', dur: 0.55, fn: (u) => { const k = smoother(u), b = (a, c, d) => a.map((v, i) => (1 - k) * (1 - k) * v + 2 * (1 - k) * k * c[i] + k * k * d[i]);
      return { set: 'gang', mb: 0.8, cam: { pos: mix(S2END.pos, S4A.pos, k), look: b(S2END.look, [3.4, 1.15, -0.6], S4A.look), fov: mix(S2END.fov, S4A.fov, k), roll: 5 * Math.sin(Math.PI * k) }, dof: { cinf: 14 * k },
        actors: [{ id: 'ujang', x: UJ[0], z: UJ[1], ex: 'tired', armR: [410, 600], armL: [190, 600] }] }; } },
    // S4 2.0 s — Bos walks in from the right, smug, then points; Ujang tired on the left (no overlap)
    { id: 'S4', dur: 2.0, fn: (u, lf) => ({ set: 'gang', cam: camK(S4A, S4B, smoother(u)), dof: { cinf: 18 },
      actors: [(() => { const lt = lf / 30, wk = clamp(lt / 0.85), w = lt < 0.85 ? walk(lt) : { legs: [0, 0], y: 0, lean: 0 }, st = sq(lt, [0.85], 0.1);
        return { id: 'bos', x: mix(1.82, BOS[0], ease(wk)), z: mix(1.2, BOS[1], ease(wk)), ex: u < 0.45 ? 'smug' : 'neutral', blink: blink(lf, 2), ...w, ...squash(st, 0.05),
          armL: u < 0.45 ? [330, 470] : [96 + 10 * Math.sin(lf * 0.5), 420], armR: u < 0.45 ? [270, 486] : [404, 610], lean: u < 0.45 ? w.lean : -3 }; })(),
        { id: 'ujang', x: UJ[0], z: UJ[1], ex: 'tired', blink: blink(lf, 5), armR: [410, 600], armL: [190, 600] }] }) },
    // S5 1.7 s — high close on the hammer hits, burst + sparks at the hammer head, camera kick
    { id: 'S5', dur: 1.7, fn: (u, lf, t) => {
      const hits = [6.62, 7.28], last = [...hits].reverse().find((h) => t >= h), k = last ? (t - last) / 0.3 : -1;
      const phase = ((t - 6.2) % 0.66) / 0.66, down = last && k < 1.2 ? 1 : phase < 0.55 ? 0 : clamp((phase - 0.55) / 0.12);
      const hand = mix([178, 300], [128, 560], down), ang = mix(-0.25, -1.95, down);
      const hd = [hand[0] + 200 * Math.sin(ang), hand[1] - 200 * Math.cos(ang)];
      const fx = []; if (last && k < 1) { fx.push({ key: 'burst', kind: 'burst', on: 'ujang', at: hd, size: 0.62, k: clamp(k * 3), s: pop(k * 1.4) * (1 - 0.6 * clamp(k - 0.6)), roll: last * 3 });
        fx.push({ key: 'spark', kind: 'spark', on: 'ujang', at: hd, size: 0.9, k: clamp(k), s: 1 }); }
      // the dust cloud stays where the hammer struck (hammer-head position of the down pose), not on the hammer as it lifts again
      if (last && k < 1.9) fx.unshift({ key: 'smoke' + hits.indexOf(last), kind: 'smoke', on: 'ujang', at: [128 + 200 * Math.sin(-1.95) - 30, 560 - 200 * Math.cos(-1.95) + 40], size: 1.05, k: clamp(k / 1.9), s: 1 });
      return { set: 'gang', mb: 0.7, kick: last ? { f: Math.round(last * 30), amp: 0.05 } : null,
        cam: camK(cam([-1.15, 0.62, 1.55], [-0.32, 1.12, -0.7], 60, { roll: 2 }), cam([-0.98, 0.58, 1.28], [-0.3, 1.15, -0.7], 58, { roll: 6 }), smoother(u)), dof: { cinf: 18 }, fx,
        actors: [{ id: 'ujang', x: UJ[0], z: UJ[1], ex: 'effort', armL: hand, armR: [408, 610], tool: 'hammer', toolSide: 'L', toolAng: ang, lean: -4 * down, legs: [-10, 10], ...squash(sq(t, hits, 0.12), 0.07) }] };
    } },
    // S6 2.5 s — Ujang runs toward the lens along the parked row; X marks flip to checks as he passes; counter 1..10
    { id: 'S6', dur: 2.5, fn: (u, lf, t) => { const lt = t - RUN.t0, z = runZ(lt), x = RUN.x, fx = []; let n = 0;
      for (let i = 0; i < 10; i++) { const tc = passT(i), p = [1.55, 1.72, SCOOT(i)];
        if (t < tc) { const ahead = SCOOT(i) - z, kx = (1.35 - ahead) / 0.3; if (ahead < 1.35) fx.push({ key: 'x' + i, kind: 'cross', p, size: 0.42, s: pop(kx), k: 1 }); }   // X only on the next scooter, once it is in frame
        else { n++; fx.push({ key: 'chk' + i, kind: 'check', p, size: 0.46, s: pop((t - tc) / 0.3), k: 1 }); } }
      const tl = n ? passT(10 - n) : 0;
      if (n) fx.push({ key: 'num', kind: 'num', txt: String(n), cp: [0.6, 1.42, 3.95], size: 0.9, aspect: 0.62, s: pop(0.5 + (t - tl) / 0.3), k: 1 });
      const r = { ...walk(lt, 3.4, 30, 0.06, 0), lean: 5 * Math.sin(lt * 21.4) };
      return { set: 'gang', hide: ['clothes'], cam: cam([x - 0.2 + 0.025 * Math.sin(lt * 13.1), 3.05 + 0.02 * Math.sin(lt * 17.3), z + 3.55], [x + 0.55, 0.8 + 0.015 * Math.sin(lt * 11.7), z - 0.7], 58, { roll: 1.2 * Math.sin(lt * 7.3) }), dof: { cinf: 18 }, fx,
        actors: [{ id: 'ujang', x, z, ex: 'effort', blink: 0, ...r, armL: [190 + 40 * Math.sin(lt * 21.4), 470 - 30 * Math.cos(lt * 21.4)], armR: [410 - 40 * Math.sin(lt * 21.4), 470 + 30 * Math.cos(lt * 21.4)], tool: 'wrench', toolAng: -0.6 }] }; } },
    // S7 2.4 s — pair framed big, Ujang cheering, Bos shocked, end card above their heads
    { id: 'S7', dur: 2.4, fn: (u, lf, t) => { const k = smoother(u); return { set: 'gang', cam: cam(orbit([M7[0], 0, M7[1]], mix(3.95, 3.6, k), 2.25, mix(314, 326, k)), [M7[0], 1.28, M7[1]], 54), dof: { cinf: 16 }, fx: puffs(lf / 30, [0.6, 1.15, 1.7], 'ujang'),
      ov: { end: clamp((t - 10.85) / 0.9) },
      actors: [(() => { const lt = lf / 30, H = [0.2, 0.75, 1.3, 1.85]; return { id: 'ujang', x: UJ[0], z: UJ[1], ex: 'happy', blink: 0, y: hopY(lt, H, 0.4, 0.16), ...squash(sq(lt, H.flatMap((h) => [h, h + 0.4]))),
          armL: [150, 320 + 20 * Math.sin(lf * 0.4)], armR: [450, 320 - 20 * Math.sin(lf * 0.4)] }; })(),
        (() => { const lt = lf / 30; return { id: 'bos', x: BOS7[0], z: BOS7[1], ex: 'shock', armL: [170, 520], armR: [430, 520], lean: lt < 0.3 ? -8 * (lt / 0.3) : -8 + 5 * clamp((lt - 0.3) / 0.6), ...squash(sq(lt, [0.05], 0.12), 0.06) }; })()] }; } },
  ];
}
export { RUN, passT };
