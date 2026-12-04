// World test (private): 9 one-second shots in the "pabrik" world, each framed like one reference frame so the two worlds can be
// compared side by side. Only our world, our characters and our words (no props, characters, markings or text of theirs).
import { ZONE_LOOK } from './sets/pabrik.js';
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a, b, k) => (Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * k) : a + (b - a) * k);
const cam = (pos, look, fov = 40, o = {}) => ({ pos, look, fov, ...o });
const pop = (k) => (k <= 0 ? 0 : k < 0.5 ? 1.15 * Math.sin((k / 0.5) * Math.PI / 2) : 1.15 - 0.15 * clamp((k - 0.5) / 0.5));
const A = (x, z) => [x, z], B = (x, z) => [80 + x, z], C = (x, z) => [-80 + x, z], D = (x, z) => [170 + x, z];
const P3 = (z, p) => [z[0] + p[0], p[1], z[1] + p[2]];   // zone-local [x, y, z] -> world, z = zone origin [x0, z0]
const ZA = [0, 0], ZB = [80, 0], ZC = [-80, 0], ZD = [170, 0];
const yawLook = (pos, yaw, pitch, d = 20) => [pos[0] + d * Math.sin(yaw) * Math.cos(pitch), pos[1] + d * Math.sin(pitch), pos[2] - d * Math.cos(yaw) * Math.cos(pitch)];
const NOON = [38, 62, 30], DUSK = [-34, 12, 50];
const dusk = { look: ZONE_LOOK.dusk, sun: DUSK, sunCol: '#ffcfaa', sunI: 3.2, bl: { env: 'dusk' } };

export const SUBS = [[0, 1, 'di gudang'], [1, 2, 'tiga kali'], [2, 3, 'tidak ada'], [3, 4, 'semuanya'], [4, 5, 'sepanjang jalan'], [5, 6, 'satu jam'], [6, 7, 'ambil lagi'], [7, 8, 'sepuluh tank.'], [8, 9, '']];
export const END = { top: 'KOMEN', big: 'GAS', sub: ['kalau mau versi', 'lengkapnya'] };
export const MATCH = { D1: 'f_009.2', D2: 'f_000.4', D3: 'f_016.2', D4: 'f_017.3', D5: 'f_027.2', D6: 'f_043.4', D7: 'f_047.6', D8: 'f_051.2', D9: 'f_066.6' };   // review only

export function buildShots() {
  return [
    // D1 courtyard: white building behind, grey tank on the dock at the left with its gun over the yard, desk centre, the boss at the right, fence
    { id: 'D1', dur: 1, fn: (u) => ({ set: 'pabrik', cam: cam(mix(P3(ZA, [0.62, 1.75, 3.05]), P3(ZA, [0.56, 1.75, 2.88]), u), P3(ZA, [-1.3, 0.72, -1.55]), 62), dof: { cinf: 6 }, shadow: { ext: 14 },
      actors: [{ id: 'bos', x: 0.0, z: -2.0, ex: 'smug', armL: [330, 470], armR: [270, 486] }] }) },
    // D2 factory yard, low: Ujang big left of centre hammering, chimney + gables behind, fast whip pan to the right
    { id: 'D2', dur: 1, fn: (u) => { const w = u - 0.5, k = clamp((u - 0.35) / 0.4), pos = P3(ZB, [3.0, 0.78, 7.8]);
      return { set: 'pabrik', mb: 1.0, cam: cam(pos, yawLook(pos, -0.08 + w * 1.1, 0.13), 70, { roll: -4 + 12 * w }), dof: { cinf: 12 }, shadow: { ext: 20 },
        fx: [{ key: 'smoke0', kind: 'smoke', on: 'ujang', at: [610, 610], size: 1.3, k: 0.35 + 0.3 * u, s: 1 }, { key: 'burst', kind: 'burst', on: 'ujang', at: [580, 540], size: 0.75, k: 1, s: pop(0.5 + k), roll: 0.3 }],
        actors: [{ id: 'ujang', x: 80 + 2.6, z: 5.95, ex: 'effort', armL: [190, 600], armR: [500, 520], tool: 'hammer', toolSide: 'R', toolAng: 2.1, lean: 4, legs: [-12, 12] }] }; } },
    // D3 factory yard, eye level: Ujang centre, gables + arched windows behind, a tank close at the right, another at the left, tyre stacks
    { id: 'D3', dur: 1, fn: (u) => ({ set: 'pabrik', bl: { sat: 1.0 }, cam: cam(mix(P3(ZB, [2.3, 1.5, 8.2]), P3(ZB, [2.25, 1.5, 7.9]), u), P3(ZB, [1.6, 2.3, -19]), 58), dof: { cinf: 8 }, shadow: { ext: 18 },
      actors: [{ id: 'ujang', x: 80 + 2.1, z: 4.4, ex: 'tired', armL: [190, 600], armR: [410, 600] }] }) },
    // D4 factory yard from high up: facade + gate at the top, tripod over a tank, tanks around, Ujang small at the bottom, motion blur
    { id: 'D4', dur: 1, fn: (u) => ({ set: 'pabrik', mb: 0.8, bl: { sat: 1.0 }, cam: cam(mix(P3(ZB, [2.4, 10.8, 9.8]), P3(ZB, [3.4, 10.2, 8.2]), u), mix(P3(ZB, [4.2, 0.4, -10.5]), P3(ZB, [4.6, 0.4, -11.2]), u), 62), dof: { cinf: 4 }, shadow: { ext: 24 },
      actors: [{ id: 'ujang', x: 80 + 2.2, z: 2.6, ex: 'happy', armL: [150, 330], armR: [450, 310] }] }) },
    // D5 wheat field: high camera beside the road, wheat at the left, verge, poles + wires, birch lines, the sand tank rushing past below
    { id: 'D5', dur: 1, fn: (u) => ({ set: 'pabrik', mb: 0.9, bl: { sat: 1.15, expo: 1.1 }, cam: cam(mix(P3(ZD, [-2.6, 4.6, 9]), P3(ZD, [-2.2, 4.3, 7.4]), u), P3(ZD, [1.2, 0.2, -38]), 56, { roll: -3 }), dof: { cinf: 3 }, shadow: { ext: 30 },
      actors: [{ id: 'ujang', x: 170 - 3.2, z: 1.0, ex: 'shock', armL: [170, 520], armR: [430, 520] }] }) },
    // D6 frost field at dusk: low by the green tank's wheels, the stopwatch big and sharp right of centre
    { id: 'D6', dur: 1, fn: (u) => ({ set: 'pabrik', ...dusk, cam: cam(P3(ZC, [2.9, 0.55, 0.4]), P3(ZC, [3.9, 0.75, -3.2]), 64), dof: { focus: 0.9, cinf: 16 }, shadow: { ext: 10 },
      props: { watch: { d: 0.9, r: 0.06, u: 0.0, s: 0.55, min: 7.5, yaw: -0.45, pitch: 0.05, roll: 0.08 } } }) },
    // D7 frost field at dusk: side of the green tank with a crate on its back, Ujang on the deck behind the crate, winter tanks behind
    { id: 'D7', dur: 1, fn: (u) => ({ set: 'pabrik', ...dusk, cam: cam(mix(P3(ZC, [4.6, 1.35, 3.6]), P3(ZC, [4.5, 1.35, 3.4]), u), P3(ZC, [2.6, 1.5, -3.4]), 50), dof: { cinf: 10 }, shadow: { ext: 12 },
      actors: [{ id: 'ujang', x: -80 + 1.95, z: -4.4, y: 1.45, ex: 'tired', armL: [190, 600], armR: [410, 600] }] }) },
    // D8 frost field from above: the row of tanks down the dark road toward the top left, birches at the right
    { id: 'D8', dur: 1, fn: (u) => ({ set: 'pabrik', ...dusk, mb: 0.7, cam: cam(mix(P3(ZC, [0.6, 11, -1.5]), P3(ZC, [0.2, 10.6, -3.5]), u), P3(ZC, [-8.5, 0, -44]), 56), dof: { cinf: 3 }, shadow: { ext: 40 },
      actors: [{ id: 'bos', x: -80 - 3.2, z: -6.5, ex: 'shock', armL: [170, 520], armR: [430, 520] }] }) },
    // D9 end card over the frost field: the pair small in the middle, tanks behind
    { id: 'D9', dur: 1, fn: (u) => ({ set: 'pabrik', ...dusk, cam: cam(P3(ZC, [0.6, 1.7, 5.2]), P3(ZC, [-0.6, 1.2, -6]), 58), dof: { cinf: 8 }, ov: { end: 0.6 }, shadow: { ext: 14 },
      actors: [{ id: 'ujang', x: -80 + 0.9, z: -1.4, ex: 'happy', armL: [150, 330], armR: [450, 310] }, { id: 'bos', x: -80 - 0.7, z: -1.0, ex: 'shock', armL: [170, 520], armR: [430, 520] }] }) },
  ];
}
