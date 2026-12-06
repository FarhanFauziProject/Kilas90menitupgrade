// R7 pose library for the 2.5D rig (sz/rig2.js): reusable key poses with a clear silhouette, asymmetric and with weight
// (hips / shoulders tilted against each other, the weight on one leg). Values are rig2 pose fields in design units
// (~581 per metre; hands [x right, y up from the soles, z toward the camera]). Use them as beats in sz/motion.js perform().
// 16 faces live in rig2 EX: neutral talk happy laugh smug shock effort tired angry sad confused scared dumbfounded grimace evil bawl.
export const POSES = {
  // standing, weight on the left leg, the right knee relaxed: the default rest that is never symmetric
  rest: { hips: 4, feet: { L: [-6, 0, 18, 0], R: [14, 0, -16, 0] }, hands: { L: [-112, 378, 14], R: [118, 396, 4] }, hand: { L: 'mitten', R: 'mitten' }, head: -2 },
  // presenting something to his left (screen-left): open palm out, the other hand on the hip, a lean toward it
  present: { hips: -5, lean: -3, torso: -4, hands: { L: [-262, 548, 96], R: [128, 445, 6] }, hand: { L: 'open', R: 'fist' }, handDir: { L: 196 }, head: -6, headYaw: -14, ex: 'happy' },
  // pointing far to the left at something at shoulder height: the arm straight, the body behind the point
  pointL: { hips: -6, lean: -5, torso: -6, hands: { L: [-300, 640, 60], R: [96, 430, 30] }, hand: { L: 'point', R: 'fist' }, handDir: { L: 182 }, head: -4, headYaw: -20, look: [-0.6, -0.1], ex: 'happy' },
  pointUp: { hips: 5, torso: 3, hands: { L: [-120, 430, 20], R: [150, 830, 60] }, hand: { L: 'fist', R: 'point' }, handDir: { R: -86 }, head: 5, headNod: -10, look: [0.2, -0.5], ex: 'talk' },
  pointDown: { hips: -3, torso: 6, crouch: 14, hands: { L: [-120, 440, 10], R: [230, 430, 110] }, hand: { L: 'fist', R: 'point' }, handDir: { R: 60 }, headNod: 10, look: [0.3, 0.5], ex: 'happy' },
  // shock: a jolt up and back, both hands up by the face, fingers spread, mouth open
  shock: { sq: 1.08, crouch: -14, lean: -4, torso: -5, hands: { L: [-150, 760, 120], R: [150, 760, 120] }, hand: { L: 'open', R: 'open' }, handDir: { L: -70, R: -110 }, headNod: -8, ex: 'shock', sweat: true },
  // confused: one hand scratching the back of the head, head tilted, a hip out
  confused: { hips: 7, torso: 4, hands: { L: [-110, 410, 10], R: [80, 860, -40] }, hand: { L: 'mitten', R: 'fist' }, head: 12, headYaw: 10, ex: 'confused' },
  // laughing: leaning back, a hand on the belly, the other slapping the knee
  laugh: { lean: -8, torso: -10, crouch: 20, hands: { L: [-40, 470, 120], R: [170, 300, 80] }, hand: { L: 'open', R: 'open' }, headNod: -16, ex: 'laugh' },
  // thinking: hand on the chin, the other arm across the belly, weight back
  think: { hips: -5, torso: -2, hands: { L: [-20, 470, 110], R: [40, 690, 130] }, hand: { L: 'fist', R: 'fist' }, head: 8, headNod: 6, look: [0.4, -0.4], ex: 'neutral', mouth: 'wavy' },
  // celebrate: both fists up, a hop's stretch
  celebrate: { sq: 1.06, hands: { L: [-180, 880, 40], R: [190, 900, 40] }, hand: { L: 'fist', R: 'fist' }, headNod: -12, ex: 'laugh' },
  // falling reaction: arms flailing up, one leg kicked, the body tipping
  fall: { lean: 14, torso: 10, hands: { L: [-250, 820, 60], R: [260, 700, -40] }, hand: { L: 'open', R: 'open' }, feet: { L: [-30, 0, 10, 0], R: [90, 140, 40, 0.4] }, ex: 'scared' },
  // hands on the hips (impatient), arms crossed (unimpressed), a shrug, a facepalm, a wave
  hips: { hips: 6, hands: { L: [-130, 430, 6], R: [130, 430, 6] }, hand: { L: 'fist', R: 'fist' }, head: -6, ex: 'smug' },
  crossed: { hips: -4, hands: { L: [62, 522, 66], R: [-62, 538, 72] }, hand: { L: 'fist', R: 'fist' }, head: 4, ex: 'tired' },
  shrug: { crouch: 6, hands: { L: [-210, 560, 60], R: [210, 560, 60] }, hand: { L: 'open', R: 'open' }, handDir: { L: 200, R: -20 }, head: 10, ex: 'confused', mouth: 'flat' },
  facepalm: { torso: 6, headNod: 14, hands: { L: [-110, 410, 10], R: [10, 760, 150] }, hand: { L: 'mitten', R: 'open' }, handDir: { R: -100 }, ex: 'tired', eyes: 'closed' },
  wave: { hips: 4, hands: { L: [-112, 380, 14], R: [220, 820, 40] }, hand: { L: 'mitten', R: 'open' }, handDir: { R: -70 }, head: 6, ex: 'happy' },
  // leaning an elbow / hand on something at hip height to his right (the bike's seat), relaxed, ankles crossed
  lean: { hips: 8, lean: 6, torso: 5, hands: { L: [-90, 420, 40], R: [210, 470, -20] }, hand: { L: 'mitten', R: 'mitten' }, feet: { L: [30, 0, 10, 0], R: [-20, 0, -10, 0] }, head: 6, ex: 'smug' },
};
// shallow merge of a library pose with extras (hands / feet / handDir objects merged one level)
export function pose(name, extra = {}) { const P = POSES[name] || {}, o = { ...P, ...extra };
  for (const k of ['hands', 'hand', 'handDir', 'feet']) if (P[k] || extra[k]) o[k] = { ...(P[k] || {}), ...(extra[k] || {}) }; return o; }
