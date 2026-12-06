// R10 facial performance library (reusable for any rig2 character).
// FACES[name] = { fx: face parameters, body: the small body accent that sells the emotion (head tilt, shoulders, gaze) }.
// The parts do NOT arrive together: sz/motion.js LAG times them (pupils/eyes first, lids, brows +0.05 s, mouth +0.11 s,
// smirk +0.13 s, blush +0.2 s), so a change of expression reads as a thought, not a texture swap.
//   express(name, t0, o) -> a perform() beat (o.k scales the intensity, o.speed the springs)
//   laughter(r, r0) -> the procedural layer for uncontrollable laughter (decays into breathing; never constant noise)
//   settle(r, r0, amp, freq, decay) -> a decaying secondary wobble (replaces constant tremble)
export const FACES = {
  neutral: { fx: { open: 0.5, pupil: 1, lid: 0.08, lidTilt: 0, browRaise: 0.05, browTilt: 0, browOne: 0, mouthOpen: 0, mouthWide: 0.45, smile: 0.15, squint: 0, skew: 0, teeth: 0, blush: 0 }, body: { head: 0, headNod: 0, shrug: 0, look: [0, 0] } },
  // one brow down, lids lowered, eyes slide sideways, mouth pressed and pulled to one side; head tips away
  suspicious: { fx: { open: 0.62, pupil: 0.8, lid: 0.55, lidTilt: 0.35, browRaise: -0.2, browTilt: 0.55, browOne: 0.65, mouthOpen: 0, mouthWide: 0.32, smile: -0.25, squint: 0.35, skew: 0.7 }, body: { head: -7, headNod: 5, look: [0.75, 0.05], shrug: 6 } },
  // brows in a tilted knot (one up), eyes wide but pupils small, mouth crooked open a little, head cocked
  confused: { fx: { open: 0.78, pupil: 0.7, lid: 0.1, browRaise: 0.55, browTilt: -0.4, browOne: 0.9, mouthOpen: 0.22, mouthWide: 0.3, smile: -0.2, skew: -0.6 }, body: { head: 12, headNod: -3, look: [-0.3, -0.35], shrug: 14 } },
  // big eyes, high brows, wide open grin, chin up, shoulders up
  excited: { fx: { open: 1.05, pupil: 1.15, lid: 0, browRaise: 1.2, browTilt: -0.3, mouthOpen: 0.85, mouthWide: 0.95, smile: 1, squint: 0 }, body: { head: 4, headNod: -8, shrug: 18, look: [0, -0.1] } },
  // saucer eyes, tiny pupils, brows at the top, jaw dropped, head pulled back
  shocked: { fx: { open: 1.35, pupil: 0.35, lid: 0, browRaise: 1.6, browTilt: -0.55, mouthOpen: 1.15, mouthWide: 0.45, smile: -0.35, squint: 0 }, body: { head: 0, headNod: -12, shrug: 34, look: [0, 0] } },
  // blush, eyes look down and away, lids half shut, worried brows, a small wobbly smile, head ducked
  embarrassed: { fx: { open: 0.58, pupil: 0.9, lid: 0.45, lidTilt: -0.4, browRaise: 0.45, browTilt: -0.75, mouthOpen: 0.05, mouthWide: 0.35, smile: 0.35, skew: 0.35, blush: 1 }, body: { head: -9, headNod: 12, shrug: 16, look: [-0.6, 0.7] } },
  // heavy lids, one brow up, a one-sided smirk, chin up looking down the nose
  smug: { fx: { open: 0.6, pupil: 0.9, lid: 0.6, lidTilt: 0.2, browRaise: 0.2, browTilt: 0.15, browOne: 0.75, mouthOpen: 0, mouthWide: 0.55, smile: 0.75, skew: 0.85 }, body: { head: 6, headNod: -9, shrug: -4, look: [0.15, 0.25] } },
  // brows hard down and in, squint, gritted teeth, head forward
  frustrated: { fx: { open: 0.55, pupil: 0.8, lid: 0.3, lidTilt: 0.8, browRaise: -0.45, browTilt: 1, mouthOpen: 0.2, mouthWide: 0.85, smile: -0.6, squint: 0.55, teeth: 1 }, body: { head: -3, headNod: 9, shrug: 22, look: [0, 0] } },
  // wide eyes, pupils darting (procedural), brows up and in, mouth a wide grimace, shoulders to the ears
  panic: { fx: { open: 1.25, pupil: 0.45, lid: 0, browRaise: 1.35, browTilt: -0.95, mouthOpen: 0.45, mouthWide: 1, smile: -0.9, teeth: 0.7 }, body: { head: 0, headNod: -4, shrug: 40, look: [0.6, 0] }, sweat: true },
  // eyes squeezed into arcs, brows up, mouth thrown open, head back (laughter() adds the rhythm)
  laughter: { fx: { open: 0.05, pupil: 1, lid: 0, squint: 1, browRaise: 0.8, browTilt: -0.4, mouthOpen: 0.95, mouthWide: 1, smile: 1 }, body: { head: 8, headNod: -14, shrug: 12, look: [0, 0] } },
};
export const FACE_ORDER = ['neutral', 'suspicious', 'confused', 'excited', 'shocked', 'embarrassed', 'smug', 'frustrated', 'panic', 'laughter'];

const mixFx = (a, k) => { const o = {}; for (const key in a) o[key] = typeof a[key] === 'number' ? FACES.neutral.fx[key] !== undefined ? FACES.neutral.fx[key] + (a[key] - FACES.neutral.fx[key]) * k : a[key] * k : a[key]; return o; };
export function express(name, t0, o = {}) {
  const F = FACES[name] || FACES.neutral, k = o.k ?? 1, B = F.body || {};
  const body = { head: (B.head || 0) * k, headNod: (B.headNod || 0) * k, shrug: (B.shrug || 0) * k };
  // every face key is set on every beat (unset keys fall back to neutral), so nothing leaks from the previous expression
  return { t: t0, pose: { fx: mixFx({ ...FACES.neutral.fx, ...F.fx }, k), ...body, look: B.look || [0, 0], ...(o.pose || {}) }, speed: o.speed ?? 1.2, antic: o.antic };
}
// a decaying wobble: amplitude amp at r0, frequency freq (Hz), gone after ~decay seconds (an exponential envelope)
export function settle(r, r0, amp, freq = 2.2, decay = 0.9) { if (r < r0) return 0; const x = r - r0; return amp * Math.exp(-x * 3 / decay) * Math.sin(2 * Math.PI * freq * x); }
// uncontrollable laughter: bursts (ha-ha-ha) in a slowing rhythm, the body pumps (shoulders, head, belly squash), the
// mouth flaps with each burst, tears of laughter come late; after ~2.5 s it runs out into breathing
export function laughter(r, r0) {
  if (r < r0) return {};
  const x = r - r0, env = Math.min(1, x / 0.2) * Math.exp(-Math.max(0, x - 1.6) * 1.2), f = 4.2 - 1.4 * Math.min(1, x / 2.5), ph = 2 * Math.PI * (f * x - 0.35 * f * x * x / 2.5 * 0.5);
  const b = Math.max(0, Math.sin(ph));   // a burst per cycle
  return { shrug: 14 * env * b, headNod: -6 * env * b, head: 5 * env * Math.sin(ph * 0.5), sq: 1 - 0.035 * env * b, crouch: 8 * env * b, fxAdd: { mouthOpen: 0.35 * env * (b - 0.5), squint: 0 } };
}
