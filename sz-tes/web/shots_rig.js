// Rig test v2 (private, not for posting): the 2.5D character rig (sz/rig2.js) in a short dialogue in the factory yard (zone B),
// on and around the T-34 from the action scene. Ujang works on the engine deck, stands, turns to us and introduces himself
// (wave, hand on chest, a sweep over the tank, thumbs-up, a stomp on the deck, fists on hips) while the camera circles him.
// The boss comes round the back of the tank: "Paling jago?", points down at yesterday's crate (fallen on its side in the mud,
// lid knocked off), then up at Ujang: "gara-gara kamu!". Ujang laughs it off, scratches his head, tiptoes across the deck, hops
// down off the far side and slinks away toward the hall; the boss sighs: "Hadeuh... Ujang, Ujang." Every shot moves (crane down,
// push-in, orbit, whip pan, over-the-shoulder push, rise). Subtitles: Kilas90Menit style.
// Characters are placed by a world heading (face); the drawn angle is that heading seen from each shot's camera. cheat / cheatB
// swing a head / body part of the way toward the camera (stage cheating), so a face stays readable while it looks past us.
import { K, E, clamp, lerp, idle, blinkAt, walkPath } from './sz/act.js';
import { lipsync, walk3, UJANG, BOS } from './sz/rig2.js';
import { VO } from './rig_vo.js';

const cam = (pos, look, fov = 40, o = {}) => ({ pos, look, fov, ...o });
const Z = (x, y, z) => [80 + x, y, z];   // zone B (factory yard) -> world
export const SUBS = [];
export const END = { top: '', big: '', sub: [] };

// ---------- timeline (s) ----------
export const T = { uj: 1.05, bos: 5.7, he: 11.0, ha: 13.1, end: 16.75 };
const at = (clip, s) => clip + s;   // a time inside a voice clip -> scene time
const SH = { C1: 0, C2: 1.95, C3: 3.0, C4: 5.5, C5: 7.95, C6: 8.88, C7: 9.47, C8: 10.85, C9: 12.4, C10: 14.75 };

// ---------- places (zone B coordinates; the hero T-34 sits at x 1.5, z 3.0, rear end at x -1.95, left side at z 4.3) ----------
const hd = (a, b) => Math.atan2(b.x - a.x, b.z - a.z) * 180 / Math.PI;   // world heading from a to b (deg; 0 = +z, 90 = +x)
const wrapA = (a) => ((((a + 180) % 360) + 360) % 360) - 180;
const off = (p, h, d) => ({ x: p.x + d * Math.sin(h * Math.PI / 180), z: p.z + d * Math.cos(h * Math.PI / 180) });
// (deck heights measured from the tank model: the flat plate of the engine deck is at 1.445, the far track guard at 0.97)
const U = { x: -0.82, z: 2.85 }, UY = 1.45;                          // Ujang on the engine deck
const B = { x: -2.35, z: 4.95 };                                    // the boss by the tank's rear corner, below Ujang
const CRATE = { x: -0.55, z: 4.95 };                                 // middle of yesterday's crate: fallen on its side in the mud along the tank (1.75 m long), lid knocked off
const UFACE = hd(U, B);                                             // Ujang faces the boss (and, from the front, us)
const FB = 70;                                                      // the boss faces along the tank, a little toward the front; his head turns up to Ujang
// the crate: rolled onto its side (open top toward the front), the lid lying in the mud in front of it
const CRATE_MOVE = { dx: CRATE.x + 1.2, dy: 0.397 - 0.02 - 1.42, dz: CRATE.z - 0.325 - 3.0, dry: 1.63, drz: Math.PI / 2,
  parts: { wooden_crate_02_lid: { world: { x: 80 + CRATE.x + 0.5, y: 0.045, z: CRATE.z + 0.78, ry: Math.PI / 2 + 0.22, rx: 0.03, rz: -0.04 } } } };

// ---------- speech: visemes from the words, mouth size from the loudness of the take ----------
const SP = {}; for (const k in VO) SP[k] = { ...VO[k], lip: lipsync(VO[k].words) };
for (const k in SP) { const w = SP[k].words; SP[k].span = [w[0].s - 0.06, w[w.length - 1].e + 0.1]; }
function speech(k, t0, t, restFace) {   // restFace: between sounds the face keeps its own mouth (a grin, a frown) instead of the rest shape
  const S = SP[k], r = t - t0 + 0.035;   // mouth shapes lead the sound by about a frame
  if (r < S.span[0] || r > S.span[1]) return {};
  const i = Math.round(r * 100), e = i >= 0 && i < S.env.length ? S.env.charCodeAt(i) - 48 : 0, v = S.lip(r);
  const open = 'AEIOUKL'.includes(v) && e < 9 ? 'X' : v;   // the take is silent here: lips together
  if (restFace && open === 'X') return {};
  return { talk: open, mouthOpen: 0.5 + 0.8 * clamp((e - 12) / 24) };
}
// subtitles (Kilas90Menit): chunks of at most three words with their times; the word being spoken turns yellow
const W = (k, t0, idx, txt) => { const w = VO[k].words[idx]; return [txt, t0 + w.s, t0 + w.e]; };
export const SUBC = [
  [W('uj', T.uj, 0, 'HALO!')], [W('uj', T.uj, 1, 'SAYA'), W('uj', T.uj, 2, 'UJANG,')], [W('uj', T.uj, 3, 'MONTIR'), W('uj', T.uj, 4, 'TANK')],
  [W('uj', T.uj, 5, 'PALING'), W('uj', T.uj, 6, 'JAGO')], [W('uj', T.uj, 7, 'DI'), W('uj', T.uj, 8, 'SINI!')],
  [W('bos', T.bos, 0, 'PALING'), W('bos', T.bos, 1, 'JAGO?')], [W('bos', T.bos, 2, 'KEMARIN'), W('bos', T.bos, 3, 'PETI'), W('bos', T.bos, 4, 'SAYA')], [W('bos', T.bos, 5, 'JATUH')],
  [W('bos', T.bos, 6, 'GARA-GARA'), W('bos', T.bos, 8, 'KAMU!')],
  [['HEHE...', T.he + 0.03, T.he + 1.33]],
  [W('ha', T.ha, 1, 'HADEUH...')], [W('ha', T.ha, 2, 'UJANG,'), W('ha', T.ha, 3, 'UJANG.')],
];

// ---------- Ujang ----------
const HIP = { L: [-128, 445, 6], R: [128, 445, 6] }, REST = { L: [-114, 382, 10], R: [114, 382, 10] };
const STEP = (t, t0, d = 0.16, h = 30) => (t > t0 && t < t0 + d ? h * Math.sin(Math.PI * (t - t0) / d) : 0);   // a quick foot lift (turning in place)
// the way off: a turn away from us, two tiptoe steps across the deck to the far side, a hop down behind the tank, then off toward the hall
const EXIT = { turn: 12.02, step: 12.3, hop: 12.9, land: 13.38, walk: 13.64, edge: { x: -0.82, z: 2.25 }, edgeY: 1.44, landAt: { x: -0.1, z: 0.75 }, head: 125, v: 0.72, stride: 0.36 };
const EXH = UFACE - wrapA(UFACE - hd(U, EXIT.edge));   // straight across the deck (the short way round from UFACE)
const EXW = EXH + wrapA(EXIT.head - EXH);               // the walk heading, reached the short way round from EXH
const exitDist = (t) => { const r = t - EXIT.walk; return r <= 0 ? 0 : r < 0.25 ? EXIT.v * r * r / 0.5 : EXIT.v * (r - 0.125); };

function ujang(t) {
  const id = idle(t, 1.3, 1), sp = { ...speech('uj', T.uj, t), ...speech('he', T.he, t, true) };
  const base = { id: 'ujangR', x: 80 + U.x, z: U.z, y: UY, face: UFACE, ex: 'happy', sq: id.sq, capLag: id.capLag, blink: blinkAt(t, [0.42, 2.98, 5.95, 8.4, 10.75]), ...sp };
  // 1. crouched on the engine deck, checking a hatch (pats it twice), stands up, turns to us; the wave goes up on "Halo!"
  if (t < SH.C2) {
    const up = E.io(clamp((t - 0.25) / 0.38)), turn = K(t, [[0.5, 0], [1.04, 1.04], [1.16, 1]]), pat = [0.08, 0.24].reduce((m, b) => m + Math.exp(-Math.pow((t - b) / 0.045, 2)), 0);
    const face = lerp(70, UFACE, turn), hdir = lerp(70, UFACE, E.io(clamp((t - 0.44) / 0.5)));
    const wv = K(t, [[0.95, 0], [1.24, 1.05], [1.34, 1]]), wav = Math.sin(2 * Math.PI * 3.3 * (t - 1.12)) * clamp((t - 1.12) / 0.1) * (1 - clamp((t - 1.8) / 0.14)), halo = Math.exp(-Math.pow((t - 1.24) / 0.12, 2));
    const crouchH = [60, 250 - 34 * pat, 210];
    return { ...base, face, headYaw: hdir - face, headNod: 18 * (1 - up) - 6 * halo, crouch: 130 * (1 - up) + 8 * Math.exp(-Math.pow((t - 0.98) / 0.06, 2)) - 6 * halo, leanF: 26 * (1 - up), sq: id.sq + 0.035 * halo,
      ex: up < 0.5 ? 'neutral' : 'happy', eyes: up < 0.5 ? 'dot' : undefined, look: [0, up < 0.5 ? 0.6 : 0],
      feet: { L: [-4, STEP(t, 0.6), 24, 0], R: [4, STEP(t, 0.82), -20, 0] },
      hands: { L: lerp([-40, 380, 170], REST.L, up), R: wv > 0 ? lerp(lerp(crouchH, REST.R, up), [178 + 14 * wav, 846, 36], wv) : lerp(crouchH, REST.R, up) },
      hand: { R: wv > 0.4 ? 'open' : up < 0.5 ? 'open' : 'mitten' }, handRot: { R: 26 * wav }, brows: { tilt: -0.2, raise: 0.6 * up }, head: 5 * halo + id.head * 0.4 };
  }
  // 2. "Saya Ujang," hand pats his chest twice, the other on the hip, chin up on his name
  if (t < SH.C3) {
    const pat = Math.exp(-Math.pow((t - at(T.uj, 1.06)) / 0.05, 2)) + Math.exp(-Math.pow((t - at(T.uj, 1.34)) / 0.05, 2));
    const proud = E.io(clamp((t - at(T.uj, 1.3)) / 0.2)) * (1 - E.io(clamp((t - 2.82) / 0.16)));
    return { ...base, ex: proud > 0.5 ? 'happy' : 'talk', eyes: proud > 0.5 ? 'happy' : 'dot', brows: { tilt: -0.1, raise: 0.4 + 0.4 * proud },
      hands: { L: lerp(REST.L, HIP.L, E.out(clamp((t - SH.C2) / 0.22))), R: K(t, [[SH.C2, [178, 846, 36]], [SH.C2 + 0.11, [168, 660, 84], 'in'], [SH.C2 + 0.24, [8, 560, 112], 'out']]).map((v, i) => (i === 2 ? v - 16 * pat : v)) },
      hand: { L: 'fist', R: 'open' }, handDir: { R: 196 }, headNod: -7 * proud, head: 3 * proud + id.head * 0.4, sq: id.sq + 0.025 * proud, crouch: 4 * pat, look: [0, -0.2 * proud] };
  }
  // 3. "montir tank" a sweep down over the tank he stands on (head and eyes follow the hand), "paling jago" thumbs-up with a pump,
  //    "di sini!" a stomp on the deck and both fists on the hips, chest out;
  // 4. (from the boss's entrance) holds the pose, grinning; on "jago?" the grin drains, he looks down at the boss, sweats
  if (t < SH.C5) {
    const sw = K(t, [[3.0, 0], [3.26, 1.05], [3.36, 1]]) * (1 - E.io(clamp((t - 3.78) / 0.24)));
    const th = E.out(clamp((t - 3.93) / 0.12)), pre = Math.exp(-Math.pow((t - 3.86) / 0.05, 2)) * (1 - th), pump = Math.exp(-Math.pow((t - at(T.uj, 3.34)) / 0.07, 2));
    const hips = E.io(clamp((t - 4.52) / 0.24)), stomp = Math.exp(-Math.pow((t - at(T.uj, 3.72)) / 0.06, 2)), lift = STEP(t, at(T.uj, 3.56), 0.16, 48);
    const look = K(t, [[3.02, 0], [3.22, -34, 'out'], [3.62, -30], [3.86, 0, 'io']]), nod = K(t, [[3.02, 0], [3.22, 16, 'out'], [3.62, 14], [3.86, 0, 'io']]);
    const SWP = [-300, 470, 150], L = lerp(lerp(lerp(HIP.L, REST.L, E.io(clamp((t - 3.0) / 0.12))), SWP, sw), HIP.L, hips);
    const R0 = lerp([8, 560, 112], REST.R, E.io(clamp((t - 3.0) / 0.18))), R1 = lerp([110, 520, 96], [150, 578, 150 + 40 * pump], th);
    const R = hips > 0 ? lerp(R1, HIP.R, hips) : th > 0 || pre > 0.01 ? lerp(R0, R1, Math.max(th, 0.6 * pre)) : R0;
    const drain = clamp((t - 6.5) / 0.12), turnB = E.io(clamp((t - 6.7) / 0.3)), drop = E.io(clamp((t - 7.25) / 0.3));
    return { ...base, headYaw: look * (1 - turnB) + 6 * turnB, look: [look / 40 * (1 - turnB) + 0.3 * turnB, 0.2 * turnB], headNod: nod - 4 * pump - 9 * hips * (1 - drain) + 14 * turnB,
      eyes: sw > 0.3 ? 'dot' : drain > 0.5 ? 'dot' : th > 0.5 && hips < 0.5 ? 'happy' : undefined, mouth: drain > 0.5 ? 'flat' : t > 5.2 ? 'grin' : undefined,
      brows: drain > 0.5 ? { tilt: -0.3, raise: 0.35 } : { tilt: -0.2, raise: 0.5 }, sweat: t > 7.3,
      hands: { L: lerp(L, REST.L, drop), R: lerp(R, REST.R, drop) }, hand: { L: hips > 0.3 && drop < 0.5 ? 'fist' : sw > 0.15 ? 'open' : 'mitten', R: hips > 0.5 && drop < 0.5 ? 'fist' : th > 0.3 && hips < 0.5 ? 'thumb' : 'mitten' },
      handDir: sw > 0.15 && hips < 0.3 ? { L: 168 } : undefined, feet: { L: [-4, lift, 24, 0], R: [4, 0, -20, 0] },
      sq: id.sq + 0.05 * pump - 0.03 * pre + 0.04 * hips * (1 - drop) - 0.05 * stomp, crouch: 10 * pre - 6 * pump + 16 * stomp, head: 4 * pump + id.head * 0.4, leanF: -3 * hips * (1 - drop) + 4 * sw };
  }
  // 5. the boss blames him: scared, hands up, flinches on "KA-MU!"
  if (t < SH.C8) {
    const ka = at(T.bos, 4.42), fl = Math.exp(-Math.pow((t - ka) / 0.09, 2)) + 0.8 * Math.exp(-Math.pow((t - ka - 0.22) / 0.09, 2)), up = E.out(clamp((t - 9.45) / 0.2));
    return { ...base, ex: t < 9.45 ? 'neutral' : 'scared', eyes: t < 9.45 ? 'dot' : undefined, mouth: t < 9.45 ? 'flat' : undefined, headNod: 14, look: [0.3, 0.3], sweat: true,
      hands: { L: lerp(REST.L, [-98, 598, 112], up), R: lerp(REST.R, [102, 606, 116], up) }, hand: { L: up > 0.4 ? 'open' : 'mitten', R: up > 0.4 ? 'open' : 'mitten' }, handDir: up > 0.4 ? { L: -96, R: -84 } : undefined,
      leanF: -5 - 5 * fl * up, crouch: 14 * up + 18 * fl, sq: 0.97 - 0.05 * fl };
  }
  // 6. sheepish: a nervous laugh, scratches the side of his head, turns away from us, tiptoes across the deck, hops down off the far
  //    side of the tank and slinks off toward the hall
  const laugh = [0.068, 0.308, 0.468, 0.992, 1.157].reduce((m, b) => m + Math.exp(-Math.pow((t - T.he - b) / 0.05, 2)), 0);
  const down = E.io(clamp((t - 10.95) / 0.2)), scr = E.io(clamp((t - 11.1) / 0.26)) * (1 - E.io(clamp((t - 11.95) / 0.25))), jig = Math.sin(2 * Math.PI * 8.5 * (t - 11.2));
  const sheep = { ex: 'happy', eyes: t < 11.55 ? 'dot' : 'happy', mouth: 'teeth', brows: { tilt: -0.9, raise: 0.55 }, sweat: true };
  // the head leads the turn away from us; the body follows (a half-second turn that runs on into the first steps)
  const hdir = K(t, [[11.25, UFACE], [11.5, UFACE - 14, 'io'], [11.9, UFACE - 14], [12.4, EXH + 10, 'io'], [12.75, EXH, 'io']]), face = lerp(UFACE, EXH, 0.5 - 0.5 * Math.cos(Math.PI * clamp((t - EXIT.turn) / 0.5)));
  if (t < EXIT.step) {
    return { ...base, ...sheep, face, headYaw: hdir - face, headNod: 6 - 6 * scr,
      hands: { L: lerp([-98, 598, 112], REST.L, down), R: lerp(lerp([102, 606, 116], REST.R, down), [124, 770 + 7 * jig, -2], scr) }, hand: { L: 'mitten', R: scr > 0.3 ? 'open' : 'mitten' }, handDir: scr > 0.3 ? { R: -64 + 10 * jig } : undefined,
      head: 7 * scr + 2 * jig * scr, crouch: 10 * (1 - down) + 5 + 7 * laugh, sq: id.sq + 0.02 * laugh, feet: { L: [-4, STEP(t, 11.98), 24, 0], R: [4, STEP(t, 12.12), -20, 0] } };
  }
  const ACROSS = Math.hypot(EXIT.edge.x - U.x, EXIT.edge.z - U.z);
  const CROUCH_H = { L: [-112, 460, 30], R: [112, 460, 30] }, UP_H = { L: [-150, 760, 20], R: [150, 760, 20] }, PRE = 0.12;
  if (t < EXIT.hop) {   // three tiptoe steps across the deck (planted feet: the walk cycle over the distance), then a crouch to jump
    const r = t - EXIT.step, q = clamp(r / 0.54), k = q * q * (3 - 2 * q), w = walk3(ACROSS * k, UJANG, { stride: ACROSS / 3.5, end: ACROSS, lift: 30 }), wk = E.io(clamp(r / 0.1)), pre = clamp((t - (EXIT.hop - PRE)) / PRE);
    return { ...base, ...sheep, x: 80 + lerp(U.x, EXIT.edge.x, k), z: lerp(U.z, EXIT.edge.z, k), y: lerp(UY, EXIT.edgeY, k), face, headYaw: hdir - face, look: [0, 0.3],
      feet: { L: lerp(UJANG.stance.L, w.feet.L, wk), R: lerp(UJANG.stance.R, w.feet.R, wk) }, hands: { L: lerp(lerp(REST.L, w.hands.L, wk), CROUCH_H.L, E.io(pre)), R: lerp(lerp(REST.R, w.hands.R, wk), CROUCH_H.R, E.io(pre)) },
      crouch: 5 + 9 * wk + w.crouch * wk * 0.5 + 60 * Math.sin(Math.PI / 2 * pre), sq: lerp(id.sq, 1, wk) - 0.14 * pre, leanF: 6 * wk + 6 * pre, headNod: 6 * (1 - wk) };
  }
  const air = clamp((t - EXIT.hop) / (EXIT.land - EXIT.hop));
  if (t < EXIT.land) {   // off the far side, over the track guard: up a little, then down (a parabola: constant gravity), arms up, legs tucked
    const px = lerp(EXIT.edge.x, EXIT.landAt.x, air), pz = lerp(EXIT.edge.z, EXIT.landAt.z, air), y = EXIT.edgeY * (1 - air) + 2.2 * air * (1 - air), r = E.io(clamp((t - EXIT.hop) / 0.1)), ra = E.io(clamp((t - EXIT.hop) / 0.14));
    return { ...base, ...sheep, mouth: 'O2', x: 80 + px, z: pz, y, face: EXH, look: [0, 0.6], sq: lerp(lerp(0.86, 1.1, r), 1.02, E.in(air)), crouch: lerp(74, 0, r),
      feet: { L: lerp([-4, 0, 0, 0], [-6, 40 + 20 * air, 30, 0.3], ra), R: lerp([4, 0, 0, 0], [6, 60 - 20 * air, -30, -0.3], ra) }, hands: { L: lerp(CROUCH_H.L, UP_H.L, ra), R: lerp(CROUCH_H.R, UP_H.R, ra) }, hand: { L: 'open', R: 'open' }, leanF: lerp(12, 6, ra) };
  }
  // landed behind the tank: a squash, then a hunched tiptoe away toward the hall
  const land = t - EXIT.land, sqL = Math.exp(-land * 9), dd = exitDist(t), w = walk3(dd, UJANG, { stride: EXIT.stride, lift: 40 }), wk = E.io(clamp((t - EXIT.walk) / 0.32)), p = off(EXIT.landAt, EXIT.head, dd), dn = E.out(clamp(land / 0.14));
  const FL = { L: [-6, 60, 30, 0.3], R: [6, 40, -30, -0.3] }, STAND = { L: lerp(FL.L, UJANG.stance.L, dn), R: lerp(FL.R, UJANG.stance.R, dn) }, ARMS = { L: lerp(UP_H.L, REST.L, dn), R: lerp(UP_H.R, REST.R, dn) };
  return { ...base, ...sheep, sweat: t < 14.2, x: 80 + p.x, z: p.z, y: 0, face: lerp(EXH, EXW, E.io(clamp(land / 0.4))), headNod: 4,
    feet: { L: lerp(STAND.L, w.feet.L, wk), R: lerp(STAND.R, w.feet.R, wk) }, hands: { L: lerp(ARMS.L, w.hands.L, wk), R: lerp(ARMS.R, w.hands.R, wk) },
    crouch: w.crouch * wk + 6 * dn + 16 * wk + 80 * sqL * Math.min(1, land / 0.035), sq: (w.sq - 1) * wk + 1 + 0.02 * (1 - dn) - 0.2 * sqL * Math.min(1, land / 0.035), head: w.head * wk, capLag: w.capLag * wk, leanF: 12 * wk };
}

// ---------- the boss ----------
const BWALK = { head: hd({ x: -2.69, z: 3.18 }, B), stride: 0.4, v: 0.8, steps: 4 }, BW = walkPath(0, 1, BWALK.v, BWALK.stride, BWALK.steps, 4.6);   // comes round the back of the tank toward us, stops at t 7.1
const BS = off(B, BWALK.head, -BW.len);
const CROSS = { L: [70, 522, 64], R: [-70, 538, 70] }, BACK = { L: [-34, 430, -78], R: [34, 430, -78] };
const UP = (t) => clamp(wrapA(hd(B, ujang(t)) - FB), -70, 70);   // head turn toward Ujang (on the tank)
function C10cam(t) { const k = E.io(clamp((t - SH.C10) / (T.end - SH.C10))); return off(B, 32, lerp(1.95, 1.62, k)); }
function bos(t) {
  if (t < SH.C4 - 0.1) return null;
  const id = idle(t, 0.4, 1), sp = { ...speech('bos', T.bos, t), ...speech('ha', T.ha, t, true) };
  const base = { id: 'bosR', x: 80 + B.x, z: B.z, face: FB, ex: 'smug', sq: id.sq, blink: blinkAt(t, [7.85, 11.15, 12.9]), cheatB: 0.35, ...sp };
  // 1. strolls round the back of the tank toward us, hands behind his back, eyes on Ujang up on the deck ("Paling" under his breath)
  const go = E.out(clamp((t - at(T.bos, 0.99)) / 0.25));   // the "jagooo?" look: one brow up, head cocked, a lean back
  if (t < BW.tEnd) {
    const w = walk3(BW.dist(t), BOS, { stride: BWALK.stride, end: BW.len, lift: 40 }), p = off(BS, BWALK.head, BW.dist(t));
    return { ...base, x: 80 + p.x, z: p.z, face: BWALK.head, feet: w.feet, hands: BACK, crouch: w.crouch * 0.8, sq: w.sq - 1 + id.sq, head: w.head * 0.6 - 9 * go + id.head * 0.3, leanF: 2 * (1 - go) - 3 * go,
      headYaw: K(t, [[5.6, 0], [6.2, 55]]), headNod: K(t, [[5.6, 0], [6.2, -14]]) - 4 * go, brows: { tilt: 0.25, raise: 0.35, one: 1.0 * go }, eyes: 'half', look: [0.6 + 0.1 * go, -0.5 - 0.1 * go], cheat: 0.3 };
  }
  // 2. stops, turns along the tank, looks up at Ujang: "...jagooo?" one brow up, head cocked
  if (t < SH.C5) {
    const k = E.io(clamp((t - BW.tEnd) / 0.3)), st = E.io(clamp((t - BW.tEnd - 0.05) / 0.22)), face = lerp(BWALK.head, FB, k);
    return { ...base, face, headYaw: lerp(55, UP(t), k), headNod: -14 - 4 * go, hands: BACK, feet: { L: [-6 * st, STEP(t, BW.tEnd + 0.05, 0.22, 16), 22 * st, 0], R: [6 * st, 0, -22 * st, 0] },
      leanF: -3 * go, head: -9 * go + id.head * 0.3, brows: { tilt: 0.25, raise: 0.35, one: 1.0 * go }, eyes: 'half', look: [0.7, -0.6], cheat: lerp(0.3, 0.55, k) };
  }
  // 3. "Kemarin peti saya jatuh" points down at the crate beside him (with the arm away from us, so it never crosses his chest),
  //    "gara-gara kamu!" swings the finger up at Ujang, jabbing on the stresses, a stomp on "KA-MU!"
  const jab = [3.88, 4.15, 4.42, 4.62].reduce((m, s, i) => m + (i > 1 ? 1.4 : 1) * Math.exp(-Math.pow((t - at(T.bos, s)) / 0.06, 2)), 0);
  const point = K(t, [[8.0, 0], [8.2, 1.05], [8.28, 1]]), pull = E.io(clamp((t - 7.95) / 0.09)), toU = E.io(clamp((t - 9.5) / 0.22)), stomp = E.io(clamp((t - 10.02) / 0.14));
  const crateDir = clamp(wrapA(hd(B, { x: CRATE.x - 0.875, z: CRATE.z }) - FB), -80, 80), toCrate = E.io(clamp((t - 7.95) / 0.3));
  if (t < SH.C8) {
    const P_CRATE = [60, 400, 230], P_UP = [70, 770, 190];
    return { ...base, ex: 'angry', hands: { L: lerp(BACK.L, [-104, 370, 8], E.io(clamp((t - 7.96) / 0.25))), R: lerp(lerp(BACK.R, [62, 536, 52], pull), lerp(P_CRATE, P_UP, toU).map((v, i) => (i === 2 ? v + 26 * jab : v)), point) },
      hand: { R: point > 0.86 ? 'point' : 'fist' }, headYaw: lerp(lerp(UP(t), crateDir * 0.6, toCrate), UP(t), toU), cheat: 0.45,
      headNod: lerp(lerp(-18, 10, toCrate), -16, toU) + 4 * jab, leanF: lerp(-3, 6, toCrate) + 5 * stomp + 2 * jab, head: -4 + id.head * 0.3, brows: { tilt: 0.9, raise: -0.1 }, sq: id.sq - 0.02 * jab, look: [toU > 0.5 ? 0.6 : 0.5, toU > 0.5 ? -0.6 : 0.6],
      feet: { L: [-6, 0, 22, 0], R: [6, STEP(t, 10.02, 0.14, 26), -22 + 70 * stomp, 0] }, crouch: 8 * Math.exp(-Math.pow((t - 10.18) / 0.07, 2)) };
  }
  // 4. crosses his arms, watches Ujang tiptoe off across the deck and drop down behind the tank, turns back to us with a sigh,
  //    shakes his head ("Hadeuh..."), then says "Ujang, Ujang." to us
  const cr = E.back(clamp((t - 11.02) / 0.3)), sigh = E.io(clamp((t - at(T.ha, 0.1)) / 0.3)) * (1 - E.io(clamp((t - at(T.ha, 0.75)) / 0.3)));
  const hadeuh = clamp((t - at(T.ha, 0.8)) / 0.15) * (1 - clamp((t - at(T.ha, 1.95)) / 0.2)), shake = 13 * Math.sin(2 * Math.PI * 1.5 * (t - at(T.ha, 0.8))) * hadeuh
    + 6 * Math.sin(2 * Math.PI * 1.8 * (t - at(T.ha, 2.1))) * clamp((t - at(T.ha, 2.1)) / 0.1) * (1 - clamp((t - at(T.ha, 3.2)) / 0.2));
  const faceE = K(t, [[11.0, FB], [11.45, 25]]), watch = clamp(wrapA(hd(B, ujang(t)) - faceE), -90, 90), back = E.io(clamp((t - 13.2) / 0.4)), toUs = E.io(clamp((t - at(T.ha, 1.9)) / 0.3));
  return { ...base, face: faceE, ex: 'tired', hands: { L: lerp([-104, 370, 8], CROSS.L, cr), R: lerp([70, 770, 190], CROSS.R, cr) }, hand: { R: cr > 0.4 ? 'fist' : 'point', L: cr > 0.4 ? 'fist' : 'mitten' },
    leanF: 6 * (1 - cr) - 2 * cr, headYaw: watch * (1 - back), cheat: lerp(0.25, 0.7, back) + 0.3 * toUs, headAdd: shake, headNod: lerp(-16, 3 + 9 * sigh, E.io(clamp((t - 10.85) / 0.4))),
    look: [back > 0.5 ? 0 : 0.5, back > 0.5 ? 0 : -0.2], head: id.head * 0.4 + 4 * hadeuh, sq: id.sq - 0.03 * sigh, crouch: 7 * sigh, blink: sigh > 0.5 ? 1 : base.blink,
    brows: toUs > 0.5 ? { tilt: 0.3, raise: 0.25, one: 0.8 } : { tilt: 0.5, raise: 0 } };
}

// ---------- sound cues for audio/rig_mix.py ----------
const exitSteps = []; for (let k = 1; k < 9; k++) { const d = EXIT.stride * k, r = d < EXIT.v * 0.125 ? Math.sqrt(d * 0.5 / EXIT.v) : d / EXIT.v + 0.125; if (EXIT.walk + r < T.end) exitSteps.push(+(EXIT.walk + r).toFixed(3)); }
export const CUE = {
  he: T.he, ha: T.ha, deckPat: [0.08, 0.24], stomp: at(T.uj, 3.72), deckStep: [0.76, 0.98, 12.14, 12.28, EXIT.step + 0.17, EXIT.step + 0.33, EXIT.step + 0.5], land: EXIT.land,
  ujSteps: exitSteps, bosSteps: [...BW.contacts.filter((c) => c > SH.C4), 10.16],
  rub: [[0.35, 0.8], [1.0, 0.9], [1.95, 0.7], [3.0, 1.0], [3.86, 0.7], [4.56, 0.8], [7.25, 0.6], [7.96, 1.0], [9.45, 0.9], [10.95, 0.6], [11.02, 0.9], [11.12, 0.5], [12.0, 0.7], [EXIT.hop - 0.1, 0.8], [at(T.ha, 0.12), 0.5]],
  pat: [at(T.uj, 1.06), at(T.uj, 1.34)], thrust: 8.04, whip: SH.C4 + 0.06,
};

// ---------- shots: every one moves ----------
const UH = (dy = 1.0) => Z(U.x, UY + dy, U.z);            // a point on Ujang (dy above the deck)
export function buildShots() {
  // over: per-shot stage cheats for an actor, e.g. { bosR: { cheat: 0.1 } }
  const scene = (t, over = {}) => ({ set: 'pabrik', sun: [-50, 60, 30], sunI: 2.6, actors: [ujang(t), bos(t)].filter(Boolean).map((a) => (over[a.id] ? { ...a, ...over[a.id] } : a)), bl: { sat: 1.0 },
    move: { crate: CRATE_MOVE } });
  const kick = (t0, amp) => ({ f: Math.round(t0 * 30), amp });
  return [
    // C1: high over the deck, a crane down as Ujang (crouched at a hatch) stands, turns to us and waves: ends low, looking up at him
    { id: 'C1', dur: SH.C2 - SH.C1, fn: (u, lf, t) => { const k = E.io(u), c = off(U, lerp(-32, -24, k), lerp(3.0, 3.4, k)); return { ...scene(t), mb: 0.5, cam: cam(Z(c.x, lerp(3.0, 1.45, k), c.z), Z(U.x, UY + lerp(0.45, 0.88, k), U.z), 40), dof: { cinf: 7 }, shadow: { ext: 7 } }; } },
    // C2: from below, a push in: "Saya Ujang,"
    { id: 'C2', dur: SH.C3 - SH.C2, fn: (u, lf, t) => { const k = E.io(u); return { ...scene(t), mb: 0.5, cam: cam(lerp(Z(-1.75, 1.7, 6.3), Z(-1.55, 1.86, 5.65), k), UH(0.98), 36), dof: { cinf: 9 }, shadow: { ext: 6 } }; } },
    // C3: the camera circles him and rises (front-left round to front-right) while he talks: the drawing turns with it
    { id: 'C3', dur: SH.C4 - SH.C3, fn: (u, lf, t) => { const k = E.io(u), c = off(U, lerp(-74, 22, k), lerp(3.05, 2.7, k)); return { ...scene(t), mb: 0, cam: cam(Z(c.x, lerp(1.35, 2.05, k), c.z), UH(0.9), 40), dof: { cinf: 8 }, shadow: { ext: 8 } }; } },
    // C4: whip pan down from Ujang to the boss coming round the back of the tank toward us; a slow push as he stops and looks up
    { id: 'C4', dur: SH.C5 - SH.C4, fn: (u, lf, t) => { const w = E.io(clamp((t - SH.C4) / 0.22)), k = E.io(clamp((t - SH.C4 - 0.2) / (SH.C5 - SH.C4 - 0.2)));
      const look = lerp(UH(1.0), lerp(Z(-2.05, 1.25, 4.1), Z(-1.95, 1.25, 4.0), k), w), pos = lerp(Z(-3.3, 0.75, 8.15), Z(-2.95, 0.9, 7.65), k);
      return { ...scene(t), mb: w < 1 ? 1.0 : 0.5, cam: cam(pos, look, 48, { roll: 4 * (1 - w) * clamp(w * 8) }), dof: { cinf: 6 }, shadow: { ext: 9 } }; } },
    // C5: the boss, a push in with a little arc: "Kemarin peti saya" (points down at the crate beside him, just out of shot)
    { id: 'C5', dur: SH.C6 - SH.C5, fn: (u, lf, t) => { const k = E.io(u), c = off(B, lerp(22, 28, k), lerp(2.45, 2.15, k)); return { ...scene(t), mb: 0.5, cam: cam(Z(c.x, lerp(1.2, 1.12, k), c.z), Z(B.x + 0.12, 1.0, B.z), 40), dof: { cinf: 10 }, shadow: { ext: 6 } }; } },
    // C6: insert from beside the boss, looking down along the tank: the crate on its side in the mud, its lid knocked off: "jatuh" (a quick push in)
    { id: 'C6', dur: SH.C7 - SH.C6, fn: (u, lf, t) => { const k = E.out(u); return { ...scene(t), mb: 0.6, cam: cam(lerp(Z(-3.15, 1.68, 6.4), Z(-2.9, 1.52, 6.08), k), Z(-0.45, 0.3, 5.1), 44), dof: { cinf: 10 }, shadow: { ext: 5 } }; } },
    // C7: over the boss's shoulder, low, pushing in on Ujang up on the tank: "gara-gara kamu!" (his finger in front; a kick on KA-MU)
    { id: 'C7', dur: SH.C8 - SH.C7, fn: (u, lf, t) => { const k = E.io(u), c = off(off(B, UFACE, lerp(3.4, 3.0, k)), UFACE + 90, 0.9);
      return { ...scene(t, { bosR: { cheat: 0.15, cheatB: 0 } }), mb: 0.5, kick: kick(at(T.bos, 4.42), 0.025), cam: cam(Z(c.x, lerp(1.75, 1.65, k), c.z), Z(U.x - 0.4, UY + 0.5, U.z + 0.6), 32), dof: { cinf: 6 }, shadow: { ext: 8 } }; } },
    // C8: Ujang from below, a slow push in: the nervous laugh and the scratch, then he turns away to sneak off
    { id: 'C8', dur: SH.C9 - SH.C8, fn: (u, lf, t) => { const k = E.io(u), c = off(U, -18, lerp(2.7, 2.25, k)); return { ...scene(t), mb: 0.5, cam: cam(Z(c.x, lerp(1.75, 1.95, k), c.z), UH(1.02), 36), dof: { cinf: 9 }, shadow: { ext: 6 } }; } },
    // C9: rising and pulling back behind the boss's shoulder: Ujang tiptoes across the deck, drops down behind the tank and slinks
    //     off toward the hall; the boss watches him go, turns back to us, sighs and shakes his head
    { id: 'C9', dur: SH.C10 - SH.C9, fn: (u, lf, t) => { const k = E.io(u); return { ...scene(t), mb: 0.5, cam: cam(lerp(Z(-3.2, 1.35, 7.9), Z(-3.1, 2.5, 9.1), k), lerp(Z(-1.7, 1.35, 3.6), Z(-1.6, 1.01, 2.8), k), 46), dof: { cinf: 5 }, shadow: { ext: 10 } }; } },
    // C10: the boss alone, square to us, a slow push in: "Ujang, Ujang." (the end)
    { id: 'C10', dur: T.end - SH.C10, fn: (u, lf, t) => { const c = C10cam(t); return { ...scene(t), mb: 0.5, cam: cam(Z(c.x, 1.3, c.z), Z(B.x, 1.24, B.z), 30), dof: { cinf: 10 }, shadow: { ext: 6 } }; } },
  ];
}
