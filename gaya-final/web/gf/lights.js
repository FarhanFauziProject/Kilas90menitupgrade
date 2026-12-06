// Overhaul P1: shot-directable lighting. The world keeps one sun (the set's afternoon sun, so shadows stay consistent from cut to
// cut); each shot picks a preset that adds a fill and a rim light placed relative to the camera, sets the sun's strength and the
// grade. Every preset has a job (comment), not just other numbers.
//   fill / rim: [colour, intensity, azimuth (deg; 0 = from the camera, -90 = camera-left, 180 = from behind the subject), elevation (deg)]
//   rimCard: how strongly the rim light draws a lit edge on the drawn characters (sz/cards.js)
//   look: overrides of the set's look (post: expo, bloom, glow, lift, gain, sat, warm = split-tone strength, ao, vig, fog, hemi)
// Bloom stays low everywhere (0.08-0.18): highlights come from the light and the materials, not from haze.
const BASE = { hemi: ['#d3e0f8', '#8c8178', 1.0], bloom: 0.14, glow: 0.03, lift: 0.012, liftCol: '#2f3542', gain: '#fffaf4', curve: 0.1 };
export const LIGHTS = {
  // the cover / frame 0: a poster. The bike's paint must read (fill on its shadow side, a warm rim tracing its top line),
  // Ujang must come off the wall (rim), the board stays the brightest flat thing in frame
  cover: { sunI: 2.6, fill: ['#a8c0ff', 1.0, -55, 10], rim: ['#ffcf98', 1.9, 160, 32], rimCard: 0.7,
    look: { ...BASE, hemi: ['#cbd9f4', '#7f766f', 0.85], expo: 1.02, sat: 1.06, warm: 0.7, ao: 0.48, vig: 0.24 } },
  // in and in front of the workshop: warm afternoon key, a cool sky fill from the open front; walls held below the faces
  workshop: { sunI: 2.4, fill: ['#a9c1ff', 0.55, -60, 12], rim: ['#ffd6a6', 1.1, 150, 28], rimCard: 0.55,
    look: { ...BASE, hemi: ['#cddcf6', '#857a71', 0.9], expo: 1.0, sat: 1.03, warm: 0.75, ao: 0.45, vig: 0.2 } },
  // the dealer yard and the street, wide: bright, airy, a blue haze that pushes the far end of the row back (depth), soft fill
  dealer: { sunI: 2.9, fill: ['#b8cbff', 0.35, -40, 20], rim: ['#ffe0b8', 0.9, 165, 25], rimCard: 0.5,
    look: { ...BASE, hemi: ['#d0e0fb', '#8f8a80', 1.15], fog: ['#d9e1ea', 18, 230], expo: 1.0, sat: 1.04, warm: 0.4, gain: '#f9fbff', ao: 0.42, vig: 0.16 } },
  // product inserts: lower key, a strong rim that draws the paint's highlight lines, little fill so the forms model
  product: { sunI: 2.0, fill: ['#9fb6ff', 0.4, -70, 8], rim: ['#fff0dc', 2.3, 150, 35], rimCard: 0.6,
    look: { ...BASE, hemi: ['#c4d2ee', '#6f6863', 0.7], expo: 1.0, sat: 1.07, warm: 0.6, ao: 0.5, vig: 0.28 } },
  // emotional close-ups: the face first. A broad soft fill from the camera side, a rim to lift the head off the blurred
  // background, gentler contrast
  closeup: { sunI: 2.3, fill: ['#c3d2ff', 0.85, -30, 18], rim: ['#ffd9ad', 1.5, 170, 30], rimCard: 0.8,
    look: { ...BASE, hemi: ['#d6e2f8', '#8e857c', 1.0], expo: 1.03, sat: 1.04, warm: 0.6, ao: 0.32, vig: 0.26, curve: 0.06, glow: 0, bloom: 0.1 } },
  // aerials: hard sun, no fill or rim (they would light the whole town), heavy aerial perspective
  aerial: { sunI: 3.2, fill: null, rim: null, rimCard: 0,
    look: { ...BASE, hemi: ['#d4e3ff', '#8f9088', 1.25], expo: 1.0, sat: 0.98, warm: 0.55, ao: 0.4, vig: 0.12, bloom: 0.08 } },
  // the toll road: low golden sun, long warm rim on the queue, warm haze
  highway: { sunI: 3.0, sunCol: '#ffc98c', fill: ['#9db4ff', 0.3, -50, 10], rim: ['#ffc27a', 1.6, 175, 18], rimCard: 0.7,
    look: { ...BASE, hemi: ['#d8dcef', '#93806c', 1.0], expo: 1.0, sat: 1.05, warm: 1.0, ao: 0.4, vig: 0.18 } },
  // comic reaction beats: high key and punchy, near-frontal fill so poses and faces read at a glance
  comedy: { sunI: 2.6, fill: ['#d0dcff', 0.8, -15, 15], rim: ['#ffe4c2', 0.8, 160, 30], rimCard: 0.5,
    look: { ...BASE, hemi: ['#d8e5fc', '#948b80', 1.1], expo: 1.05, sat: 1.1, warm: 0.65, ao: 0.36, vig: 0.12 } },
};
