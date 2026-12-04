// Segment-Zero-style test: 7 cuts, ~12.8 s, no real story — only to test the look (characters, world, light, camera, fx, text).
// World: sunny Bandung alley "gang", workshop on the left (x < -2.6), parked scooters on the right (x = 1.55).
const ease = (x) => x * x * (3 - 2 * x), smoother = (x) => x * x * x * (x * (x * 6 - 15) + 10), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a, b, k) => (Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * k) : a + (b - a) * k);
const cam = (pos, look, fov = 40, o = {}) => ({ pos, look, fov, ...o });
const camK = (a, b, k) => ({ pos: mix(a.pos, b.pos, k), look: mix(a.look, b.look, k), fov: mix(a.fov, b.fov, k), roll: mix(a.roll || 0, b.roll || 0, k) });
const blink = (f, seed) => ((f + seed * 37) % 83 < 4 ? 1 : 0);
const pop = (k) => (k <= 0 ? 0 : k < 0.5 ? 1.15 * Math.sin((k / 0.5) * Math.PI / 2) : 1.15 - 0.15 * clamp((k - 0.5) / 0.5));

const UJ = [-0.05, -0.55], BOS = [1.2, 1.3];
// body motion for flat cards: hops with squash on take-off/landing, walk with alternating legs + bob
const hopY = (lt, starts, dur = 0.42, h = 0.13) => { for (const s0 of starts) { const k = (lt - s0) / dur; if (k >= 0 && k <= 1) return h * Math.sin(Math.PI * k); } return 0; };
const sq = (lt, marks, w = 0.09) => { let v = 0; for (const m of marks) v = Math.max(v, 1 - Math.abs(lt - m) / w); return clamp(v); };
const squash = (k, a = 0.08) => ({ sy: 1 - a * k, sx: 1 + a * 0.75 * k });
const orbit = (c, r, h, deg) => [c[0] + r * Math.sin(deg * Math.PI / 180), h, c[2] + r * Math.cos(deg * Math.PI / 180)];
const puffs = (lt, lands, on, x = 300) => lands.map((t0, i) => ({ key: on + 'puff' + i, kind: 'puff', on, at: [x, 965], size: 0.55, k: (lt - t0) / 0.4 })).filter((e) => e.k > 0 && e.k < 1);
const walk = (lt, speed = 2.2) => { const ph = lt * Math.PI * 2 * speed; return { legs: [16 * Math.sin(ph), -16 * Math.sin(ph)], y: 0.022 * Math.abs(Math.sin(ph)), lean: 2 }; };
export const SUBS = [
  [0.12, 1.15, 'ujang bisa'], [1.15, 2.2, 'benerin motor'], [2.2, 3.0, 'dalam sepuluh'], [3.0, 3.75, 'menit.'], [3.75, 4.3, 'bosnya?'],
  [4.3, 5.25, 'cuma bisa'], [5.25, 6.2, 'nyuruh.'], [6.2, 7.05, 'ujang kerja'], [7.05, 7.9, 'keras,'], [7.9, 9.1, 'sepuluh motor,'], [9.1, 10.4, 'satu hari.'], [10.4, 12.8, 'bosnya kaget.'],
];
export const END = { top: 'KOMEN', big: 'GAS', sub: ['kalau mau versi', 'lengkapnya'] };

export function buildShots() {
  return [
    { id: 'S1', dur: 2.2, fn: (u, lf) => ({ set: 'gang', cam: cam(orbit([-0.15, 0, -0.6], mix(3.9, 3.2, smoother(u)), mix(0.88, 0.98, u), mix(40, 28, smoother(u))), [-0.15, mix(1.18, 1.24, u), -0.6], mix(40, 38.5, u)),
      dof: { cinf: 16 }, fx: puffs(lf / 30, [0.67, 1.57], 'ujang'),
      actors: [(() => { const lt = lf / 30, H = [0.25, 1.15]; return { id: 'ujang', x: UJ[0], z: UJ[1], ex: 'happy', blink: 0, y: hopY(lt, H), ...squash(sq(lt, H.flatMap((h) => [h, h + 0.42]))),
        armR: [470 - 8 * Math.sin(lf * 0.3), 300 + 6 * Math.sin(lf * 0.3) - 40 * (hopY(lt, H) > 0.02)], armL: [196, 566 - 120 * (hopY(lt, H) > 0.02)], tool: 'wrench', toolAng: -0.25 + 0.12 * Math.sin(lf * 0.3), lean: 1.5 * Math.sin(lf * 0.12) }; })()] }) },
    { id: 'S2', dur: 1.5, fn: (u, lf) => ({ set: 'gang', cam: camK(cam([-1.96, 2.42, -3.9], [-2.02, 0.92, -4.36], 72, { roll: -8 }), cam([-1.98, 2.3, -4.0], [-2.03, 0.92, -4.4], 66, { roll: -3 }), smoother(u)),
      dof: { cinf: 3 } }) },
    { id: 'S3', dur: 0.55, fn: (u) => { const k = smoother(u); const a = [-2.0, 1.0, -4.3], b = [1.0, 1.22, 0.9];
      return { set: 'gang', mb: 0.75, cam: cam(mix([0.05, 1.5, 3.4], [2.95, 1.45, 5.3], k), mix(a, b, k), mix(40, 39, k)), dof: { cinf: 14 * k },
        actors: [{ id: 'bos', x: BOS[0], z: BOS[1], ex: 'smug', armL: [330, 470], armR: [270, 486] }, { id: 'ujang', x: UJ[0], z: UJ[1], ex: 'tired', armR: [410, 600], armL: [190, 600] }] }; } },
    { id: 'S4', dur: 2.0, fn: (u, lf) => ({ set: 'gang', cam: camK(cam([2.95, 1.3, 5.3], [1.0, 1.2, 0.9], 39), cam([2.7, 1.62, 4.75], [1.0, 1.28, 0.9], 38), smoother(u)),
      dof: { cinf: 18 },
      actors: [(() => { const lt = lf / 30, wk = clamp(lt / 0.85), w = lt < 0.85 ? walk(lt) : { legs: [0, 0], y: 0, lean: 0 }, st = sq(lt, [0.85], 0.1);
        return { id: 'bos', x: mix(1.85, BOS[0], ease(wk)), z: BOS[1], ex: u < 0.45 ? 'smug' : 'neutral', blink: blink(lf, 2), ...w, ...squash(st, 0.05),
          armL: u < 0.45 ? [330, 470] : [96 + 10 * Math.sin(lf * 0.5), 420], armR: u < 0.45 ? [270, 486] : [404, 610], lean: u < 0.45 ? w.lean : -3 }; })(),
        { id: 'ujang', x: UJ[0], z: UJ[1], ex: 'tired', blink: blink(lf, 5), armR: [410, 600], armL: [190, 600] }] }) },
    { id: 'S5', dur: 1.7, fn: (u, lf, t) => {
      const hits = [6.62, 7.28], last = [...hits].reverse().find((h) => t >= h), k = last ? (t - last) / 0.3 : -1;
      const phase = ((t - 6.2) % 0.66) / 0.66, down = last && k < 1.2 ? 1 : phase < 0.55 ? 0 : clamp((phase - 0.55) / 0.12);
      const hand = mix([178, 300], [128, 560], down), ang = mix(-0.25, -1.95, down);
      const hd = [hand[0] + 200 * Math.sin(ang), hand[1] - 200 * Math.cos(ang)];
      const fx = []; if (last && k < 1) { fx.push({ key: 'burst', kind: 'burst', on: 'ujang', at: hd, size: 0.62, k: clamp(k * 3), s: pop(k * 1.4) * (1 - 0.6 * clamp(k - 0.6)), roll: last * 3 });
        fx.push({ key: 'spark', kind: 'spark', on: 'ujang', at: hd, size: 0.9, k: clamp(k), s: 1 }); }
      return { set: 'gang', kick: last ? { f: Math.round(last * 30), amp: 0.03 } : null,
        cam: camK(cam([1.35, 1.2, 2.45], [-0.38, 0.95, -0.95], 41, { roll: 0 }), cam([1.18, 1.18, 2.1], [-0.38, 0.95, -0.95], 40, { roll: -5 }), smoother(u)), dof: { cinf: 13 }, fx,
        actors: [{ id: 'ujang', x: UJ[0], z: UJ[1], ex: 'effort', armL: hand, armR: [408, 610], tool: 'hammer', toolSide: 'L', toolAng: ang, lean: -4 * down, legs: [-10, 10], ...squash(sq(t, hits, 0.12), 0.07) }] };
    } },
    { id: 'S6', dur: 2.5, fn: (u, lf, t) => { const fx = [];
      for (let i = 0; i < 10; i++) { const tc = 8.35 + i * 0.15, kx = (t - 7.95 - i * 0.03) / 0.25, k = (t - tc) / 0.3, p = [1.55, 1.75, -3.6 - i * 1.25];
        if (t < tc) { if (kx > 0) fx.push({ key: 'x' + i, kind: 'cross', p, size: 0.6, s: pop(kx), k: 1 }); } else fx.push({ key: 'chk' + i, kind: 'check', p, size: 0.62, s: pop(k), k: 1 }); }
      const kn = (t - 9.1) / 0.4; if (kn > 0) fx.push({ key: 'num', kind: 'num', txt: '10', p: [0.2, 3.2, -9.0], size: 2.6, aspect: 0.55, s: pop(kn), k: 1 });
      return { set: 'gang', cam: camK(cam([0.45, 5.0, 4.4], [1.25, 0.6, -8.0], 44), cam([0.6, 4.4, 3.1], [1.3, 0.7, -8.6], 43), smoother(u)), dof: { cinf: 0 }, fx, actors: [] }; } },
    { id: 'S7', dur: 2.4, fn: (u, lf, t) => ({ set: 'gang', cam: cam(orbit([0.55, 0, 0.3], mix(6.1, 5.65, smoother(u)), 1.5, mix(-5, 5, smoother(u))), [0.55, 1.16, 0.3], 41.5), dof: { cinf: 10 }, fx: puffs(lf / 30, [0.6, 1.15, 1.7], 'ujang'),
      ov: { end: clamp((t - 10.85) / 0.9) },
      actors: [(() => { const lt = lf / 30, H = [0.2, 0.75, 1.3, 1.85]; return { id: 'ujang', x: UJ[0], z: UJ[1], ex: 'happy', blink: 0, y: hopY(lt, H, 0.4, 0.16), ...squash(sq(lt, H.flatMap((h) => [h, h + 0.4]))),
          armL: [150, 320 + 20 * Math.sin(lf * 0.4)], armR: [450, 320 - 20 * Math.sin(lf * 0.4)] }; })(),
        (() => { const lt = lf / 30; return { id: 'bos', x: BOS[0], z: BOS[1], ex: 'shock', armL: [170, 520], armR: [430, 520], lean: lt < 0.3 ? -8 * (lt / 0.3) : -8 + 5 * clamp((lt - 0.3) / 0.6), ...squash(sq(lt, [0.05], 0.12), 0.06) }; })()] }) },
  ];
}
