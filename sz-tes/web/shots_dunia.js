// World test (private): 9 one-second shots in the "pabrik" world, each framed like one reference frame so the two worlds can be
// compared side by side. Only our world, our characters and our words (no props, characters, markings or text of theirs).
import { ZONE_LOOK } from './sets/pabrik.js';
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a, b, k) => (Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * k) : a + (b - a) * k);
const cam = (pos, look, fov = 40, o = {}) => ({ pos, look, fov, ...o });
const ease = (u) => u * u * (3 - 2 * u);
// cartoon motion for the cards: walking / running legs, swinging arms, a hop, blinks
const walk = (lt, speed = 2.2, amp = 16, bob = 0.022, lean = 2) => { const ph = lt * Math.PI * 2 * speed; return { legs: [amp * Math.sin(ph), -amp * Math.sin(ph)], y: bob * Math.abs(Math.sin(ph)), lean }; };
const swing = (lt, sp = 13.4, a = 26) => ({ armL: [196 + a * Math.sin(lt * sp), 600 - 18 * Math.cos(lt * sp)], armR: [404 - a * Math.sin(lt * sp), 600 + 18 * Math.cos(lt * sp)] });
const blinkAt = (lt, at) => (lt > at && lt < at + 0.1 ? 1 : 0);
const hop = (lt, t0, d = 0.35, h = 0.16) => { const k = (lt - t0) / d; return k > 0 && k < 1 ? h * Math.sin(Math.PI * k) : 0; };
const pop = (k) => (k <= 0 ? 0 : k < 0.5 ? 1.15 * Math.sin((k / 0.5) * Math.PI / 2) : 1.15 - 0.15 * clamp((k - 0.5) / 0.5));
const A = (x, z) => [x, z], B = (x, z) => [80 + x, z], C = (x, z) => [-80 + x, z], D = (x, z) => [170 + x, z];
const P3 = (z, p) => [z[0] + p[0], p[1], z[1] + p[2]];   // zone-local [x, y, z] -> world, z = zone origin [x0, z0]
const ZA = [0, 0], ZB = [80, 0], ZC = [-80, 0], ZD = [170, 0];
const yawLook = (pos, yaw, pitch, d = 20) => [pos[0] + d * Math.sin(yaw) * Math.cos(pitch), pos[1] + d * Math.sin(pitch), pos[2] - d * Math.cos(yaw) * Math.cos(pitch)];
const NOON = [38, 62, 30], DUSK = [-34, 12, 50];
const dusk = { look: ZONE_LOOK.dusk, sun: DUSK, sunCol: '#ffcfaa', sunI: 3.2, bl: { env: 'dusk' } };

const DUR = { D1: 1.3, D2: 1.0, D3: 1.2, D4: 1.2, D5: 1.3, D6: 1.1, D7: 1.2, D8: 1.4, D9: 1.6 };
const WORDS = { D1: 'di gudang', D2: 'tiga kali', D3: 'tidak ada', D4: 'semuanya', D5: 'sepanjang jalan', D6: 'satu jam', D7: 'ambil lagi', D8: 'sepuluh tank.', D9: '' };
export const SUBS = (() => { let t = 0; return Object.keys(DUR).map((k) => { const r = [t, t + DUR[k], WORDS[k]]; t += DUR[k]; return r; }); })();
export const END = { top: 'KOMEN', big: 'GAS', sub: ['kalau mau versi', 'lengkapnya'] };
export const MATCH = { D1: 'f_009.2', D2: 'f_000.4', D3: 'f_016.2', D4: 'f_017.3', D5: 'f_027.2', D6: 'f_043.4', D7: 'f_047.6', D8: 'f_051.2', D9: 'f_066.6' };   // review only

export function buildShots() {
  return [
    // D1 courtyard: white building behind, grey tank on the dock at the left with its gun over the yard, desk centre, the boss at the right, fence
    { id: 'D1', dur: DUR.D1, fn: (u) => ({ set: 'pabrik', cam: cam(mix(P3(ZA, [1.0, 1.85, 3.9]), P3(ZA, [0.45, 1.7, 2.7]), ease(u)), mix(P3(ZA, [-1.0, 0.8, -1.6]), P3(ZA, [-1.45, 0.74, -1.5]), ease(u)), 62), dof: { cinf: 6 }, shadow: { ext: 14 },
      actors: [{ id: 'bos', x: 0.0, z: -2.0, ex: 'smug', armL: [330 + 6 * Math.sin(u * 30), 466 + 10 * Math.abs(Math.sin(u * 15))], armR: [270, 486], blink: blinkAt(u * DUR.D1, 0.75), lean: 2 * Math.sin(u * 6) }] }) },
    // D2 factory yard, low: Ujang big left of centre hammering, chimney + gables behind, fast whip pan to the right
    { id: 'D2', dur: DUR.D2, fn: (u) => { const w = u - 0.5, k = clamp((u - 0.35) / 0.4), pos = P3(ZB, [3.0, 0.78, 7.8]);
      return { set: 'pabrik', mb: 1.0, cam: cam(pos, yawLook(pos, -0.08 + w * 1.1, 0.13), 70, { roll: -4 + 12 * w }), dof: { cinf: 12 }, shadow: { ext: 20 },
        fx: [{ key: 'smoke0', kind: 'smoke', on: 'ujang', at: [610, 610], size: 1.3, k: u < 0.52 ? 0 : 0.3 + 0.6 * (u - 0.52), s: 1 }, { key: 'burst', kind: 'burst', on: 'ujang', at: [580, 540], size: 0.75, k: u < 0.52 ? 0 : 1, s: pop(0.5 + clamp((u - 0.52) / 0.3)), roll: 0.3 }],
        actors: [{ id: 'ujang', x: 80 + 2.6, z: 5.95, ex: 'effort', armL: [190, 600], ...(() => { const up = clamp(u / 0.45), hit = clamp((u - 0.45) / 0.07), reb = clamp((u - 0.52) / 0.3);
          const ang = u < 0.45 ? mix(1.2, 2.7, ease(up)) : u < 0.52 ? mix(2.7, 0.15, hit) : 0.15 + 0.35 * Math.sin(Math.PI * reb);
          return { toolAng: ang, armR: u < 0.45 ? [mix(470, 500, up), mix(560, 450, up)] : [mix(500, 470, hit), mix(450, 650, hit)], lean: u < 0.45 ? mix(2, -6, up) : mix(-6, 9, hit) }; })(), tool: 'hammer', toolSide: 'R', legs: [-12, 12], y: hop(u, 0.5, 0.2, 0.05) }] }; } },
    // D3 factory yard, eye level: Ujang centre, gables + arched windows behind, a tank close at the right, another at the left, tyre stacks
    { id: 'D3', dur: DUR.D3, fn: (u) => ({ set: 'pabrik', bl: { sat: 1.0 }, cam: cam(mix(P3(ZB, [2.45, 1.6, 10.2]), P3(ZB, [2.2, 1.45, 7.4]), ease(u)), P3(ZB, [1.6, 2.3, -19]), 58), dof: { cinf: 8 }, shadow: { ext: 18 },
      actors: [{ id: 'ujang', x: 80 + 2.1, z: mix(4.2, 4.9, u), ex: 'tired', ...walk(u * DUR.D3, 1.5, 12, 0.02, 1), ...swing(u * DUR.D3, 9.4, 14), blink: blinkAt(u * DUR.D3, 0.5) }] }) },
    // D4 factory yard from high up: facade + gate at the top, tripod over a tank, tanks around, Ujang small at the bottom, motion blur
    { id: 'D4', dur: DUR.D4, fn: (u) => ({ set: 'pabrik', mb: 0.8, bl: { sat: 1.0 }, cam: cam(mix(P3(ZB, [1.8, 13.5, 12.5]), P3(ZB, [3.6, 9.6, 7.6]), ease(u)), mix(P3(ZB, [4.0, 0.4, -9]), P3(ZB, [4.6, 0.4, -12]), ease(u)), 62), dof: { cinf: 4 }, shadow: { ext: 24 },
      move: { tankB1: { dx: 1.6 * u * Math.cos(0.55), dz: -1.6 * u * Math.sin(0.55) } },
      actors: [{ id: 'ujang', x: 80 + mix(1.6, 3.0, u), z: 2.6, ex: 'happy', ...walk(u * DUR.D4, 2.2, 18, 0.03, 3), armL: [150, 330 + 25 * Math.sin(u * 20)], armR: [450, 310 - 25 * Math.sin(u * 20)] }] }) },
    // D5 wheat field: high camera beside the road, wheat at the left, verge, poles + wires, birch lines, the sand tank rushing past below
    { id: 'D5', dur: DUR.D5, fn: (u) => ({ set: 'pabrik', mb: 0.9, bl: { sat: 1.15, expo: 1.1 }, cam: cam(mix(P3(ZD, [-2.9, 4.9, 13]), P3(ZD, [-2.0, 4.0, 4.5]), u), P3(ZD, [1.2, 0.2, -38]), 56, { roll: -3 + 2 * u }), dof: { cinf: 3 }, shadow: { ext: 30 },
      move: { tankD5: { dz: 7 * u, dry: Math.PI } },
      actors: [{ id: 'ujang', x: 170 - 3.3, z: mix(0.2, 3.4, u), ex: 'shock', ...walk(u * DUR.D5, 3.4, 26, 0.06, 7), armL: [190 + 40 * Math.sin(u * DUR.D5 * 21.4), 470 - 30 * Math.cos(u * DUR.D5 * 21.4)], armR: [410 - 40 * Math.sin(u * DUR.D5 * 21.4), 470 + 30 * Math.cos(u * DUR.D5 * 21.4)] }] }) },
    // D6 frost field at dusk: low by the green tank's wheels, the stopwatch big and sharp right of centre
    { id: 'D6', dur: DUR.D6, fn: (u) => ({ set: 'pabrik', ...dusk, cam: cam(mix(P3(ZC, [2.55, 0.55, 0.6]), P3(ZC, [3.25, 0.6, 0.25]), ease(u)), mix(P3(ZC, [3.7, 0.75, -3.2]), P3(ZC, [4.2, 0.75, -3.3]), ease(u)), 64), dof: { focus: 0.9, cinf: 16 }, shadow: { ext: 10 },
      props: { watch: { d: 0.9, r: 0.06, u: 0.0, s: 0.55, min: 7.5 + Math.floor(u * DUR.D6 * 5) * 0.2, yaw: -0.45, pitch: 0.05, roll: 0.08 } } }) },
    // D7 frost field at dusk: side of the green tank with a crate on its back, Ujang on the deck behind the crate, winter tanks behind
    { id: 'D7', dur: DUR.D7, fn: (u) => ({ set: 'pabrik', ...dusk, cam: cam(mix(P3(ZC, [4.2, 1.35, 3.5]), P3(ZC, [5.9, 1.4, 3.6]), ease(u)), mix(P3(ZC, [2.4, 1.5, -3.4]), P3(ZC, [4.1, 1.5, -3.4]), ease(u)), 50), dof: { cinf: 10 }, shadow: { ext: 12 },
      move: { tankC1: { dx: 1.7 * ease(u) } },
      actors: [{ id: 'ujang', x: -80 + 1.95 + 1.7 * ease(u), z: -4.4, y: 1.45 + 0.015 * Math.sin(u * 40), ex: 'tired', armL: [222, 520], armR: [400, 520], lean: 2 * Math.sin(u * 9), blink: blinkAt(u * DUR.D7, 0.7) }] }) },
    // D8 frost field from above: the row of tanks down the dark road toward the top left, birches at the right
    { id: 'D8', dur: DUR.D8, fn: (u) => ({ set: 'pabrik', ...dusk, mb: 0.7, cam: cam(mix(P3(ZC, [1.2, 12, 3.0]), P3(ZC, [-0.8, 10, -9]), u), mix(P3(ZC, [-8.0, 0, -40]), P3(ZC, [-8.6, 0, -52]), u), 56), dof: { cinf: 3 }, shadow: { ext: 40 },
      actors: [{ id: 'bos', x: -80 - 3.2, z: mix(-6.0, -8.2, u), ex: 'shock', ...walk(u * DUR.D8, 2.0, 16, 0.03, 2), ...swing(u * DUR.D8, 12.6, 22) }] }) },
    // D9 end card over the frost field: the pair small in the middle, tanks behind
    { id: 'D9', dur: DUR.D9, fn: (u) => ({ set: 'pabrik', ...dusk, cam: cam(mix(P3(ZC, [0.85, 1.75, 6.6]), P3(ZC, [0.55, 1.65, 4.7]), ease(u)), P3(ZC, [-0.6, 1.2, -6]), 58), dof: { cinf: 8 }, ov: { end: clamp((u - 0.12) / 0.75) }, shadow: { ext: 14 },
      actors: [{ id: 'ujang', x: -80 + 0.9, z: -1.4, ex: 'happy', armL: [190, 600], armR: [455 + 28 * Math.sin(u * DUR.D9 * 14), 300 + 18 * Math.cos(u * DUR.D9 * 14)], lean: 2 * Math.sin(u * DUR.D9 * 7) },
        { id: 'bos', x: -80 - 0.7, z: -1.0, ex: 'shock', armL: [150, 360], armR: [450, 360], y: hop(u * DUR.D9, 0.15, 0.4, 0.22) + hop(u * DUR.D9, 0.7, 0.35, 0.12) }] }) },
  ];
}
