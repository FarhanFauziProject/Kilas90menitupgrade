// Shot-matching test (private): 5 one-second shots whose framing, lens, light and blur follow 5 reference frames of the
// Segment Zero reel, built only from our own world and characters (no props, characters or text of theirs).
// M1 table + character at the right edge · M2 giant stopwatch · M3 low hit with burst · M4 big vehicle with crate · M5 end card
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a, b, k) => (Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * k) : a + (b - a) * k);
const cam = (pos, look, fov = 40, o = {}) => ({ pos, look, fov, ...o });
const pop = (k) => (k <= 0 ? 0 : k < 0.5 ? 1.15 * Math.sin((k / 0.5) * Math.PI / 2) : 1.15 - 0.15 * clamp((k - 0.5) / 0.5));
const UJ = [-0.05, -0.55];
export const SUBS = [[0.0, 1.0, 'bosnya?'], [1.0, 2.0, 'dalam sepuluh'], [2.0, 3.0, 'keras,'], [3.0, 4.0, 'satu hari.'], [4.0, 5.0, 'bosnya kaget.']];
export const END = { top: 'KOMEN', big: 'GAS', sub: ['kalau mau versi', 'lengkapnya'] };
export const MATCH = { M1: 'f_009.2', M2: 'f_043.4', M3: 'f_000.4', M4: 'f_047.6', M5: 'f_066.6' };   // reference frame per shot (review only)

export function buildShots() {
  return [
    // M1: wide lens at eye height, workbench across the middle, character at the right edge, the awning across the top
    { id: 'M1', dur: 1.0, fn: (u) => ({ set: 'gang', show: ['table'], cam: cam(mix([1.1, 1.6, -0.6], [1.05, 1.6, -0.68], u), [-0.95, 0.85, -4.6], 70), dof: { cinf: 6 },
      actors: [{ id: 'bos', x: 0.35, z: -4.4, ex: 'smug', armL: [330, 470], armR: [270, 486] }] }) },
    // M2: low camera beside the red scooter, the stopwatch sharp and big right of centre, scooter + shop blurred behind
    { id: 'M2', dur: 1.0, fn: (u) => ({ set: 'gang', cam: cam([0.732, 0.613, -0.4], [-3.681, 0.255, -2.724], 74.5), dof: { focus: 0.9, cinf: 18 },
      props: { watch: { d: 0.9, r: 0.078, u: 0.0, s: 0.52, min: 7.5, yaw: -0.5, pitch: 0.06, roll: 0.1 } } }) },
    // M3: low and close, character big left of centre, burst + dust at the lower right, roofs and sky behind, whip blur
    { id: 'M3', dur: 1.0, fn: (u, lf, t) => { const k = clamp((u - 0.35) / 0.4), hd = [500, 640], w = u - 0.5;   // fast whip through the middle frame = heavy motion blur
      // the camera swings fast on an arc around Ujang: he stays readable, the background streaks
      const ang = (-38 + 70 * w) * Math.PI / 180, P = [UJ[0] + 1.42 * Math.sin(ang), 0.82, UJ[1] + 1.42 * Math.cos(ang)];
      return { set: 'gang', mb: 1.0, cam: cam(P, [UJ[0] + 0.15 * Math.cos(ang), 1.6, UJ[1] - 0.15 * Math.sin(ang)], 70, { roll: -5 + 20 * w }), dof: { cinf: 14 },
        fx: [{ key: 'smoke0', kind: 'smoke', on: 'ujang', at: [610, 610], size: 1.3, k: 0.35 + 0.3 * u, s: 1 }, { key: 'burst', kind: 'burst', on: 'ujang', at: [580, 540], size: 0.75, k: 1, s: pop(0.5 + k), roll: 0.3 }],
        actors: [{ id: 'ujang', x: UJ[0], z: UJ[1], ex: 'effort', armL: [190, 600], armR: [500, 520], tool: 'hammer', toolSide: 'R', toolAng: 2.1, lean: 4, legs: [-12, 12] }] }; } },
    // M4: close on the first parked scooter carrying a crate, the row behind, character behind the crate on the left
    { id: 'M4', dur: 1.0, fn: (u) => ({ set: 'gang', show: ['crate'], cam: cam(mix([-0.253, 1.898, -5.4], [-0.27, 1.89, -5.36], u), [3.499, -0.49, -3.114], 73.8), dof: { cinf: 12 },
      actors: [{ id: 'ujang', x: 2.25, z: -4.18, ex: 'tired', armL: [190, 600], armR: [410, 600] }] }) },
    // M5: end card over a higher wide view, the pair small in the middle
    { id: 'M5', dur: 1.0, fn: (u) => ({ set: 'gang', cam: cam([0.55, 2.05, 2.75], [0.55, 0.96, -2.13], 60), dof: { cinf: 10 }, ov: { end: 0.6 },
      actors: [{ id: 'ujang', x: 0.1, z: -2.35, ex: 'happy', armL: [150, 330], armR: [450, 310] }, { id: 'bos', x: 1.74, z: -2.74, ex: 'shock', armL: [170, 520], armR: [430, 520] }] }) },
  ];
}
