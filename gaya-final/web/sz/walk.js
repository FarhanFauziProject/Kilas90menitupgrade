// R8 walk cycle, built from hand-set key poses per step (contact -> down -> passing -> up -> contact), not from sines.
// Each step moves the weight: the body drops onto the new foot (down), rides up over it (passing -> up), the hips tilt and
// shift over the standing leg, the shoulders counter the hips, the arms swing against the legs on arcs and arrive a
// little late (follow-through), the head is held steadier than the body (stabilisation). Feet are locked to the ground
// while they stand (they move back exactly as fast as the body moves forward) and roll heel -> flat -> heel off -> toe.
//   walkR8(dist, D, style, o) -> rig2 pose fields; dist = metres walked; style = 'casual' | 'confident' | 'comedic'
//   (character tuning: o.char = 'bos' makes it stiffer and shorter armed). o.end: stop distance (feet close together).
const STYLE = {
  casual: { stride: 0.42, bounce: 1.1, lift: 74, arm: 84, armUp: 40, lean: 2, chest: 0, hips: 4, shift: 9, sq: 0.022, head: 2, stab: 0.55, knee: 1.0 },
  confident: { stride: 0.5, bounce: 0.7, lift: 52, arm: 88, armUp: 40, lean: -1, chest: -4, hips: 7, shift: 13, sq: 0.015, head: 1.2, stab: 0.75, knee: 0.9, chin: -5 },
  comedic: { stride: 0.36, bounce: 2.4, lift: 128, arm: 118, armUp: 120, lean: 6, chest: 3, hips: 6, shift: 10, sq: 0.075, head: 5, stab: 0.2, knee: 1.6, tiptoe: 0.25 },
};
// Catmull-Rom through (t, v) keys, t in [0, 1]; the curve is the hand-set shape between key poses
function curve(keys, t) {
  const n = keys.length; let i = 0; while (i < n - 2 && t > keys[i + 1][0]) i++;
  const [t1, p1] = keys[i], [t2, p2] = keys[i + 1], p0 = (keys[i - 1] || keys[i])[1], p3 = (keys[i + 2] || keys[i + 1])[1], u = (t - t1) / Math.max(1e-6, t2 - t1), u2 = u * u, u3 = u2 * u;
  return 0.5 * (2 * p1 + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u2 + (-p0 + 3 * p1 - 3 * p2 + p3) * u3);
}
// per step (h: 0 = contact of the new front foot .. 1 = the next contact)
const K = {
  bob: [[0, 8], [0.2, 24], [0.5, 2], [0.72, -12], [1, 8]],          // crouch: contact, DOWN (weight lands), passing, UP, contact
  hip: [[0, 0], [0.22, 0.75], [0.5, 1], [0.75, 0.55], [1, 0]],      // hip hike over the standing leg
  sq: [[0, 0], [0.2, -1], [0.5, 0], [0.72, 0.8], [1, 0]],           // squash on the down, stretch on the up
};
// per foot over a full cycle (u: 0 heel strike .. 0.5 toe off .. 1 next heel strike)
const F = {
  roll: [[0, -0.36], [0.07, 0], [0.36, 0], [0.45, 0.34], [0.5, 0.72], [0.62, 0.5], [0.78, 0], [0.92, -0.26], [1, -0.36]],
  lift: [[0.5, 0], [0.6, 0.62], [0.75, 1], [0.86, 0.62], [0.95, 0.14], [1, 0]],
  swing: [[0.5, 0], [0.6, 0.16], [0.75, 0.55], [0.88, 0.9], [1, 1]],   // slow out of toe-off, fast through, slowing into contact
  arm: [[0, -1], [0.15, -0.8], [0.3, -0.25], [0.5, 0.95], [0.62, 1], [0.8, 0.3], [1, -1]],  // the arm opposite: back when its own foot strikes
};
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export function walkR8(dist, D, style = 'casual', o = {}) {
  const P = { ...STYLE[style], ...(o.char === 'bos' ? { arm: STYLE[style].arm * 0.6, armUp: STYLE[style].armUp * 0.5, lean: STYLE[style].lean - 3, hips: STYLE[style].hips * 0.6, bounce: STYLE[style].bounce * 0.7, lift: STYLE[style].lift * 0.75 } : {}), ...(o.tune || {}) };
  const stride = o.stride ?? P.stride, S = stride * 581;
  // the stop: walking ends on a whole step (a foot just struck in front), then a half-step closing: the front foot stays
  // locked while the body travels over it, the back foot swings up beside it. travel = how far the body really went (m).
  const end = o.end ?? Infinity, nSteps = Math.max(1, Math.floor((end - 0.5 * stride) / stride)), endA = Number.isFinite(end) ? nSteps * stride : Infinity;
  const d = Math.min(dist, endA), ph = d / stride, close = Number.isFinite(endA) ? clamp((dist - endA) / (0.5 * stride)) : 0, cE = close * close * (3 - 2 * close);
  const travel = d + 0.5 * stride * close;
  const run = (1 - cE) * Math.min(1, ph / 0.35 + 0.15), endK = 1;
  const feet = {}, hands = {};
  for (const [k, j] of [['L', 0], ['R', 1]]) {
    const u = ((ph + j) % 2) / 2, stance = u < 0.5, r = curve(F.roll, u) * (1 - cE);
    let z, y;
    if (stance) z = S * (0.5 - 2 * u);   // locked to the ground
    else z = S * (-0.5 + curve(F.swing, u));   // swing keys are on the same 0.5..1 clock as the lift
    y = (stance ? 0 : P.lift * P.knee * curve(F.lift, u)) + (r > 0 ? 26 * Math.sin(r) : 5 * -r) + (P.tiptoe ? P.tiptoe * 40 * (stance ? 1 : 0) * (1 - cE) : 0);
    if (close > 0) { if (stance && u < 0.01) z = S * 0.5 * (1 - close);   // the front foot, still locked while the body moves over it
      else { z = S * (-0.5 + 0.5 * cE); y = P.lift * 0.5 * Math.sin(Math.PI * close); } }   // the back foot swings up beside it
    feet[k] = [0, y, z, r];
  }
  const h = ph % 1, stanceR = Math.floor(ph) % 2 === 1 ? 1 : -1;   // which leg carries the weight in this step
  const bob = curve(K.bob, h) * P.bounce * run, crouch = bob + (P.knee - 1) * 10;
  for (const [k, sd] of [['L', -1], ['R', 1]]) {
    const u = (((ph + (k === 'L' ? 0 : 1)) % 2) / 2 + 1 - 0.06) % 1;   // its own side's foot phase (arm back when that foot strikes), 0.06 late: follow-through
    const a = curve(F.arm, u) * run, z = P.arm * a;
    hands[k] = [sd * (D.handX + 14 + Math.abs(a) * 10), D.handY + (a > 0 ? P.armUp * a * a : 16 * a * a), 8 + z];   // R8b: hands swing beside the body, not hidden in front of it
  }
  const hipK = curve(K.hip, h) * run;
  return {
    feet, hands, crouch, sq: 1 + P.sq * curve(K.sq, h) * run,
    hips: stanceR * P.hips * hipK, hipShift: stanceR * P.shift * hipK, shoulders: -stanceR * P.hips * 0.7 * hipK,
    lean: P.lean * run, torso: P.chest * run + stanceR * 1.2 * hipK,
    headY: -bob * P.stab * 0.9,   // the head rides lower than the body bob: it is held steadier
    head: -stanceR * P.head * hipK * 0.8, headNod: (P.chin || 0) + 2 * curve(K.sq, h) * run, capLag: -6 * curve(K.sq, (h + 0.9) % 1) * P.bounce * run,
    phase: ph, step: h, travel,
  };
}
export const WALK_STYLES = Object.keys(STYLE);
