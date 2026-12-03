// cast2.js - turnable 2.5D cut-out characters (rig v2, video 2 onwards).
// Same look as cast.js (thick warm ink, big eyes, real skin tones, flat colour), but every part sits on a
// simple 3D body that is projected onto the card, so a character can face any direction:
//   turn 0 = facing the camera, 90 = facing screen-right (profile), 180 = back to the camera, -90 = facing left.
// Body space: x to the screen-right at turn 0, y down (design units), z forward (toward the camera at turn 0).
// Design space 600 x 1000, feet on the ground at y = 980, body centre x = 300 (same as cast.js, so main.js cards fit).
export const INK = '#1c120e';
const LW = 10, CX = 300, GROUND = 980, D2R = Math.PI / 180;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const sinD = (a) => Math.sin(a * D2R), cosD = (a) => Math.cos(a * D2R);
export function shade(hex, k) {
  if (hex[0] !== '#') return hex; const n = parseInt(hex.slice(1), 16);
  const f = (v) => Math.max(0, Math.min(255, Math.round(v * k)));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}
function shape(g, fill, build, lw = LW, ink = INK) {
  g.beginPath(); build(g);
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (lw > 0) { g.lineWidth = lw; g.strokeStyle = ink; g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke(); }
}
const rr = (g, x, y, w, h, r) => { g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
// smooth closed (or open) curve through points (Catmull-Rom as cubic beziers)
function smooth(g, p, closed = true) {
  const n = p.length, at = (i) => p[closed ? (i + n) % n : Math.max(0, Math.min(n - 1, i))];
  g.moveTo(p[0][0], p[0][1]);
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2);
    g.bezierCurveTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1]);
  }
  if (closed) g.closePath();
}

// ---------- 3D limb math (degrees) ----------
// abduct: swing a down-pointing limb sideways toward side s; pitch: swing it forward; twist: about the vertical
const abduct = ([x, y, z], a, s) => { const c = cosD(a), n = sinD(a); return [x * c + s * y * n, -s * x * n + y * c, z]; };
const pitch = ([x, y, z], p) => { const c = cosD(p), n = sinD(p); return [x, y * c - z * n, y * n + z * c]; };
const twist = ([x, y, z], b) => { const c = cosD(b), n = sinD(b); return [x * c + z * n, y, -x * n + z * c]; };
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const len = (v) => Math.hypot(v[0], v[1], v[2]);
const nrm = (v) => { const l = len(v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
// project a body-space point for a body turned by th degrees: screen x, y and depth (toward the camera)
const proj = (v, th) => ({ x: CX + v[0] * cosD(th) + v[2] * sinD(th), y: v[1], d: -v[0] * sinD(th) + v[2] * cosD(th) });

// ---------- body measurements ----------
const HIP_Y = 707, HIP_W = 38, L_THIGH = 135, L_SHIN = 128, ANKLE_UP = 15, REACH = 261;
const SH_Y = 455, SH_W = 98, L_UP = 118, L_FORE = 106, HAND = 25;
const REST_V = GROUND - ANKLE_UP - HIP_Y; // 258: hip to ankle when standing
const HEAD = { x: 0, y: 230 };              // head centre (relative x)

// torso cross-section: half width a, half depth c at a few heights
const TORSO = [[420, 104, 64], [470, 110, 72], [560, 112, 76], [650, 114, 72], [725, 118, 68]];
// build of the character being drawn (o.build: 0.9 slim .. 1.3 heavy); set at the start of person()
let BW = 1;
const bk = (k) => 1 + (BW - 1) * k;  // partial build factor for parts that grow less than the belly
const torsoAt = (y) => {
  const belly = y > 520 ? clamp((y - 520) / 120) : 0, wa = 1 + (BW - 1) * (0.7 + 0.5 * belly), wc = 1 + (BW - 1) * (0.6 + 0.9 * belly);
  for (let i = 1; i < TORSO.length; i++) if (y <= TORSO[i][0]) { const [y0, a0, c0] = TORSO[i - 1], [y1, a1, c1] = TORSO[i], k = clamp((y - y0) / (y1 - y0)); return [lerp(a0, a1, k) * wa, lerp(c0, c1, k) * wc]; }
  return [TORSO[4][1] * wa, TORSO[4][2] * wc];
};
// point on the torso surface at angle phi (0 = chest centre, 90 = the +x side) and height y
const torsoPt = (phi, y, th, out = 0) => { const [a, c] = torsoAt(y); return proj([(a + out) * sinD(phi), y, (c + out) * cosD(phi)], th); };

// ---------- expressions ----------
// lid: upper lid closure, low: lower lid (squint), brow: [inner, outer] drop (+ = lower), asym: other side brow, mouth
const EXPR = {
  neutral: { lid: 0.15, low: 0, brow: [0, 0], mouth: 'flat' },
  smile: { lid: 0.18, low: 0.12, brow: [-3, -2], mouth: 'smile' },
  grin: { lid: 0.2, low: 0.18, brow: [-5, -3], mouth: 'grin' },
  smug: { lid: 0.45, low: 0.1, brow: [5, 2], asym: [-8, -12], mouth: 'smirk' },
  stern: { lid: 0.35, low: 0.05, brow: [14, -4], mouth: 'frown' },
  angry: { lid: 0.25, low: 0.1, brow: [20, -6], mouth: 'teeth' },
  shock: { lid: 0, low: 0, brow: [-18, -14], mouth: 'o', small: true },
  doubt: { lid: 0.38, low: 0.05, brow: [6, 3], asym: [-12, -10], mouth: 'flat', tilt: 6 },
  worried: { lid: 0.12, low: 0, brow: [-14, 6], mouth: 'worried' },
  sad: { lid: 0.35, low: 0, brow: [-12, 8], mouth: 'frown' },
  laugh: { lid: 0.1, low: 0.35, brow: [-10, -6], mouth: 'laugh' },
  scheme: { lid: 0.3, low: 0.15, brow: [16, -8], mouth: 'grin' },
  excited: { lid: 0, low: 0.1, brow: [-12, -10], mouth: 'opensmile' },
  deadpan: { lid: 0.5, low: 0.05, brow: [2, 2], mouth: 'flat' },
  thinking: { lid: 0.3, low: 0, brow: [4, 2], asym: [-10, -8], mouth: 'side' },
  wince: { lid: 0.7, low: 0.4, brow: [12, 0], mouth: 'teeth' },
  determined: { lid: 0.3, low: 0.1, brow: [10, -2], mouth: 'tight' },
};
export const EXPRESSIONS = Object.keys(EXPR);

// ---------- head outlines (16 points, clockwise from the top; profile faces +x) ----------
const HEAD_F = [[0, -150], [75, -140], [115, -100], [130, -40], [129, 25], [120, 85], [95, 135], [50, 162], [0, 167], [-50, 162], [-95, 135], [-120, 85], [-129, 25], [-130, -40], [-115, -100], [-75, -140]];
const HEAD_P = [[5, -152], [70, -136], [108, -95], [120, -35], [118, 30], [116, 85], [106, 130], [70, 162], [20, 163], [-30, 140], [-75, 110], [-110, 60], [-128, 0], [-128, -60], [-105, -112], [-55, -145]];
// blend a front outline into a profile outline for head yaw th (handles facing left by mirroring)
function blendOutline(F, Pf, th, k = 1) {
  const s = sinD(th), w = Math.pow(Math.abs(s), 0.9) * k, n = F.length;
  return F.map((p, i) => { const q = s >= 0 ? Pf[i] : [-Pf[(n - i) % n][0], Pf[(n - i) % n][1]]; return [lerp(p[0], q[0], w), lerp(p[1], q[1], w)]; });
}
// a feature on the head at yaw phi (0 = face centre): screen x offset, facing factor d (1 = facing camera)
const feat = (phi, th, r) => { const a = (phi + th) * D2R; return { x: r * Math.sin(a), d: Math.cos(a) }; };
// interpolate a hairline table [[|phi|, y], ...] (degrees 0..180) - optional left/right asymmetry
const table = (T, phi) => { const a = Math.abs((((phi % 360) + 540) % 360) - 180); for (let i = 1; i < T.length; i++) if (a <= T[i][0]) { const k = (a - T[i - 1][0]) / (T[i][0] - T[i - 1][0]); return lerp(T[i - 1][1], T[i][1], k); } return T[T.length - 1][1]; };
// projected curve of a head-surface line y = fy(phi) for the visible side (facing factor > 0)
function headCurve(fy, th, r = 128, step = 6) {
  const pts = [];
  for (let phi = -180; phi <= 180; phi += step) { const f = feat(phi, th, r); if (f.d > -0.02) pts.push([f.x, fy(phi), f.d, phi]); }
  // order left to right across the visible face
  pts.sort((a, b) => a[0] - b[0]); return pts;
}

// ---------- hair styles ----------
// mass: silhouette drawn behind the head (front & profile outlines, 16 pts), lo: hairline (y per |phi|),
// hi: optional upper boundary (bald crown), cut: y below which the mass is hidden [front, back]
const HAIR = {
  short: { mass: { F: HEAD_F.map(([x, y]) => [x * 1.05, y * 1.04 - 4]), P: HEAD_P.map(([x, y]) => [x < 0 ? x * 1.07 : x * 1.02, y * 1.04 - 4]) }, cut: [30, 92],
    lo: [[0, -102], [35, -78], [70, -18], [95, 12], [140, 66], [180, 92]] },
  slick: { mass: { F: HEAD_F.map(([x, y]) => [x * 1.04, y * 1.03 - 6]), P: HEAD_P.map(([x, y]) => [x < 0 ? x * 1.05 : x * 1.01, y * 1.03 - 6]) }, cut: [20, 88],
    lo: [[0, -118], [30, -100], [70, -30], [95, 8], [140, 62], [180, 88]], shine: true },
  // pulled back into a bun at the back of the head
  bun: { mass: { F: HEAD_F.map(([x, y]) => [x * 1.035, y * 1.03 - 6]), P: HEAD_P.map(([x, y]) => [x < 0 ? x * 1.05 : x * 1.01, y * 1.03 - 6]) }, cut: [20, 84],
    lo: [[0, -112], [30, -96], [70, -26], [95, 6], [140, 60], [180, 84]], bun: true, combed: true },
  // shoulder-length straight hair with a side part
  long: { mass: { F: [[0, -170], [86, -160], [136, -122], [156, -60], [160, 0], [162, 80], [166, 168], [150, 236], [0, 214], [-150, 236], [-166, 168], [-162, 80], [-160, 0], [-156, -60], [-136, -122], [-86, -160]],
    P: [[0, -172], [78, -160], [120, -122], [134, -76], [126, -52], [60, -36], [12, 0], [-6, 90], [-24, 200], [-80, 246], [-146, 214], [-168, 120], [-166, 20], [-158, -70], [-128, -136], [-70, -166]] }, cut: [260, 260],
    lo: [[0, -112], [12, -108], [28, -84], [48, -40], [64, 4], [80, 60], [100, 128], [130, 170], [180, 175]], part: true, strands: true, side: 18 },
  // short curly hair: a bumpy cloud outline
  curly: { mass: { F: HEAD_F.map(([x, y]) => [x * 1.16, y * 1.12 - 14]), P: HEAD_P.map(([x, y]) => [x < 0 ? x * 1.17 : x * 1.1, y * 1.12 - 14]) }, cut: [-6, 78],
    lo: [[0, -96], [35, -76], [70, -20], [95, 6], [140, 58], [180, 78]], cloud: true },
  curtains: { mass: { F: [[0, -166], [82, -156], [128, -120], [148, -60], [152, 0], [150, 62], [143, 116], [120, 136], [0, 128], [-120, 136], [-143, 116], [-150, 62], [-152, 0], [-148, -60], [-128, -120], [-82, -156]],
    P: [[0, -168], [74, -156], [116, -116], [128, -68], [122, -46], [60, -30], [10, 0], [-20, 60], [-40, 128], [-100, 140], [-140, 112], [-152, 52], [-154, -10], [-148, -72], [-122, -130], [-68, -162]] }, cut: [140, 140],
    lo: [[0, -114], [14, -104], [30, -72], [50, -38], [65, -6], [82, 40], [100, 92], [120, 124], [180, 134]], part: true, strands: true },
  bob: { mass: { F: [[0, -170], [86, -160], [136, -122], [156, -60], [160, 0], [158, 56], [150, 96], [126, 110], [0, 104], [-126, 110], [-150, 96], [-158, 56], [-160, 0], [-156, -60], [-136, -122], [-86, -160]],
    P: [[0, -172], [78, -160], [120, -122], [134, -76], [126, -52], [60, -36], [10, 0], [-20, 50], [-50, 106], [-110, 114], [-148, 90], [-160, 40], [-162, -16], [-154, -78], [-126, -136], [-70, -166]] }, cut: [115, 115],
    lo: [[0, -96], [16, -82], [34, -46], [55, 20], [75, 96], [110, 104], [180, 106]], sweep: true },
  spiky: { mass: { F: HEAD_F.map(([x, y]) => [x * 1.04, y * 1.03 - 4]), P: HEAD_P.map(([x, y]) => [x < 0 ? x * 1.05 : x * 1.01, y * 1.03 - 4]) }, cut: [25, 84],
    lo: [[0, -98], [35, -76], [70, -20], [95, 8], [140, 60], [180, 84]], spikes: true },
  // bald on top, a smooth horseshoe of hair from temple to temple round the back
  sides: { mass: null, cut: [40, 70], lo: [[0, -24], [60, -24], [76, 16], [98, 30], [140, 64], [180, 74]], hi: [[0, -24], [60, -24], [76, -56], [102, -66], [140, -62], [180, -58]], bald: true },
  buzz: { mass: null, cut: [0, 0], lo: [[0, -104], [35, -82], [70, -24], [95, 6], [140, 62], [180, 82]], buzz: true },
  none: { mass: null, lo: null },
};
export const HAIRSTYLES = Object.keys(HAIR);

// ---------- body parts ----------
// arm pose: {fwd, out, bend, tw, wrist, hand, prop}  (degrees; fwd raises the arm forward, out raises it sideways,
// bend folds the forearm forward/up, tw turns the forearm in across the body (+) or out (-))
const ARM_REST = { fwd: 4, out: 7, bend: 14, tw: 6, wrist: 0, hand: 'relax' };
const asArm = (a) => (Array.isArray(a) ? { ...ARM_REST, fwd: a[0], out: a[1], bend: a[2] ?? 14, tw: a[3] ?? 6 } : { ...ARM_REST, ...(a || {}) });
const ARMG = { shW: SH_W, shY: SH_Y, up: L_UP, fore: L_FORE };
const BEAN_ARM = { shW: 120, shY: 402, up: 150, fore: 138 };
function armChain(s, A0, th, top, G = ARMG) {
  const { up: L_UP, fore: L_FORE } = G;
  const sh = [s * G.shW * bk(0.55), G.shY, 0];
  const A = BW > 1 && !A0.ik ? { ...A0, out: A0.out + (BW - 1) * 30 } : A0; // heavier body: arms hang a bit wider
  let el, wr, fore, hdir;
  if (A.ik) { // two-bone IK to a hand target; the elbow swings toward the pole direction
    const T = A.ik, D = sub(T, sh), dl = len(D), L = clamp(dl, Math.abs(L_UP - L_FORE) + 2, L_UP + L_FORE - 1), a = nrm(D);
    const pole = A.pole || [s * 0.7, 0.45, -0.35]; let k = sub(pole, a.map((q) => q * dot(pole, a))); if (len(k) < 1e-3) k = [s, 0, 0]; k = nrm(k);
    const al = Math.acos(clamp((L_UP * L_UP + L * L - L_FORE * L_FORE) / (2 * L_UP * L), -1, 1));
    el = add(sh, add(a.map((q) => q * Math.cos(al)), k.map((q) => q * Math.sin(al))), L_UP); wr = add(sh, a, L);
    fore = nrm(sub(wr, el)); hdir = A.handDir ? nrm(A.handDir) : fore;
  } else {
    const up = pitch(abduct([0, 1, 0], A.out, s), A.fwd);
    const foreRest = twist([0, cosD(A.bend), sinD(A.bend)], -s * A.tw);
    fore = pitch(abduct(foreRest, A.out, s), A.fwd);
    const handRest = twist([0, cosD(A.bend + (A.wrist || 0)), sinD(A.bend + (A.wrist || 0))], -s * A.tw);
    hdir = pitch(abduct(handRest, A.out, s), A.fwd);
    el = add(sh, up, L_UP); wr = add(el, fore, L_FORE);
  }
  const hc = add(wr, hdir, HAND * 0.85);
  // thumb side: toward the body midline and slightly forward (perpendicular to the hand)
  let thumb = [-s * 0.8, -0.1, 0.6]; thumb = nrm(sub(thumb, hdir.map((q) => q * dot(thumb, hdir))));
  return { sh: proj(sh, th), el: proj(el, th), wr: proj(wr, th), hc: proj(hc, th), hd: proj(add(hc, hdir, 10), th), th3: proj(add(hc, thumb, 22), th), A, s };
}
export function armFK(s, A0) {
  const G = STYLE === 'bean' ? BEAN_ARM : ARMG, { up: L_UP, fore: L_FORE } = G;
  const A = asArm(A0), sh = [s * G.shW, G.shY, 0];
  if (A.ik) return { wr: A.ik, pole: A.pole || [s * 0.7, 0.45, -0.35], handDir: A.handDir };
  const up = pitch(abduct([0, 1, 0], A.out, s), A.fwd), fore = pitch(abduct(twist([0, cosD(A.bend), sinD(A.bend)], -s * A.tw), A.out, s), A.fwd);
  const el = add(sh, up, L_UP), wr = add(el, fore, L_FORE), mid = add(sh, sub(wr, sh), 0.5);
  return { wr, pole: nrm(sub(el, mid)), handDir: pitch(abduct(twist([0, cosD(A.bend + (A.wrist || 0)), sinD(A.bend + (A.wrist || 0))], -s * A.tw), A.out, s), A.fwd) };
}
function drawHand(g, c, skin, type) {
  if (type === 'none') return;
  const ang = Math.atan2(c.hd.y - c.hc.y, c.hd.x - c.hc.x), x = c.hc.x, y = c.hc.y;
  g.save(); g.translate(x, y); g.rotate(ang);
  const tx = c.th3.x - x, ty = c.th3.y - y, tl = Math.hypot(tx, ty) || 1, ta = Math.atan2(ty, tx) - ang; // thumb direction in hand space
  const tdx = Math.cos(ta) * Math.min(1, tl / 22), tdy = Math.sin(ta) * Math.min(1, tl / 22);
  if (type === 'point') {
    shape(g, skin, (g) => { g.moveTo(8, -9); g.lineTo(50, -9); g.arc(50, 0, 9, -Math.PI / 2, Math.PI / 2); g.lineTo(8, 9); }, 8);
    shape(g, skin, (g) => g.ellipse(0, 0, 24, 21, 0, 0, Math.PI * 2), 8);
  } else if (type === 'open') {
    shape(g, skin, (g) => g.ellipse(6, 0, 30, 24, 0, 0, Math.PI * 2), 8);
    g.lineWidth = 5; g.strokeStyle = INK; g.lineCap = 'round';
    for (const k of [-8, 2, 12]) { g.beginPath(); g.moveTo(22, k * 0.9); g.lineTo(34, k * 1.1); g.stroke(); }
  } else if (type === 'fist' || type === 'grip') {
    shape(g, skin, (g) => g.ellipse(2, 0, 23, 22, 0, 0, Math.PI * 2), 8);
    g.lineWidth = 5; g.strokeStyle = INK; g.beginPath(); g.moveTo(14, -12); g.quadraticCurveTo(22, 0, 14, 12); g.stroke();
  } else if (type === 'thumbs') {
    shape(g, skin, (g) => g.ellipse(2, 0, 23, 22, 0, 0, Math.PI * 2), 8);
  } else shape(g, skin, (g) => g.ellipse(4, 0, 27, 22, 0, 0, Math.PI * 2), 8); // relaxed mitten
  // thumb
  const tk = type === 'thumbs' ? 1.6 : 1;
  shape(g, skin, (g) => g.ellipse(tdx * 16 * tk, tdy * 16 * tk, 11, 15 * (type === 'thumbs' ? 1.4 : 1), Math.atan2(tdy, tdx) + Math.PI / 2, 0, Math.PI * 2), 7);
  g.restore();
}
function drawArmSeg(g, a, b, col, w = 36) {
  for (const [lw, c] of [[w + 16, INK], [w, col]]) { g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.lineWidth = lw; g.strokeStyle = c; g.lineCap = 'round'; g.stroke(); }
}

// legs: two-bone IK from the hip to an ankle target; knees bend forward. L = {f, x, up, pitch} in design units
function legChain(s, Lg, th, drop, crouch) {
  const hw = HIP_W * bk(0.6);
  const hip = [s * hw, HIP_Y + drop + crouch, 0];
  const tgt = [s * (hw + 4 + (Lg.x || 0)), GROUND - ANKLE_UP - (Lg.up || 0), Lg.f || 0];
  let v = sub(tgt, hip), L = len(v); const maxL = L_THIGH + L_SHIN - 0.5;
  if (L > maxL) { v = nrm(v).map((q) => q * maxL); L = maxL; }
  const a = nrm(v), F = [s * 0.08, 0, 1]; let k = sub(F, a.map((q) => q * dot(F, a)));
  if (len(k) < 1e-3) k = [0, -1, 0]; k = nrm(k);
  const al = Math.acos(clamp((L_THIGH * L_THIGH + L * L - L_SHIN * L_SHIN) / (2 * L_THIGH * L), -1, 1));
  const knee = add(hip, add(a.map((q) => q * Math.cos(al)), k.map((q) => q * Math.sin(al))), L_THIGH);
  const ank = add(hip, v);
  const fp = Lg.pitch || 0, fd = twist([0, -sinD(fp), cosD(fp)], s * 9);
  return { hip: proj(hip, th), knee: proj(knee, th), ank: proj(ank, th), toe: proj(add(ank, fd, 46), th), heel: proj(add(ank, fd, -14), th), fd, s, depth: proj(hip, th).d };
}

// ---------- stick / bean character (Ricks-Clips-like): big round white head, bean body, stick limbs ----------
const BEAN_HEAD = '#f8f6f1';
const BEAN_EX = {
  neutral: { eye: 'dot', brow: [0, 0], mouth: 'flat' }, smile: { eye: 'dot', brow: [-6, -4], mouth: 'smile' }, grin: { eye: 'happy', brow: [-8, -6], mouth: 'grin' },
  smug: { eye: 'half', brow: [6, 2], asym: [-10, -14], mouth: 'smirk' }, stern: { eye: 'half', brow: [16, -4], mouth: 'frown' }, angry: { eye: 'dot', brow: [22, -6], mouth: 'teeth' },
  shock: { eye: 'big', brow: [-22, -16], mouth: 'o' }, doubt: { eye: 'half', brow: [6, 3], asym: [-14, -10], mouth: 'flat' }, worried: { eye: 'dot', brow: [-16, 8], mouth: 'worried' },
  sad: { eye: 'half', brow: [-14, 10], mouth: 'frown' }, laugh: { eye: 'happy', brow: [-12, -8], mouth: 'laugh' }, scheme: { eye: 'half', brow: [18, -8], mouth: 'grin' },
  excited: { eye: 'big', brow: [-14, -12], mouth: 'opensmile' }, deadpan: { eye: 'half', brow: [2, 2], mouth: 'flat' }, thinking: { eye: 'dot', brow: [4, 2], asym: [-12, -10], mouth: 'side' },
  wince: { eye: 'squeeze', brow: [14, 0], mouth: 'teeth' }, determined: { eye: 'half', brow: [14, -4], mouth: 'tight' },
};
function beanNoodle(g, a, b, c, w, col = INK, tail) {
  g.beginPath(); g.moveTo(a.x, a.y); g.quadraticCurveTo(2 * b.x - (a.x + c.x) / 2, 2 * b.y - (a.y + c.y) / 2, c.x, c.y); if (tail) g.lineTo(tail.x, tail.y);
  g.lineWidth = w; g.strokeStyle = col; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke();
}
function beanLimb(g, pts, w = 15, col = INK) { g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y))); g.lineWidth = w; g.strokeStyle = col; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(); }
function beanHand(g, c) {
  const t = c.A.hand, x = c.hc.x, y = c.hc.y, ang = Math.atan2(c.hd.y - c.hc.y, c.hd.x - c.hc.x);
  if (t === 'none') return;
  g.fillStyle = INK;
  if (t === 'point') { beanLimb(g, [{ x, y }, { x: x + Math.cos(ang) * 30, y: y + Math.sin(ang) * 30 }], 9); g.beginPath(); g.arc(x, y, 14, 0, 7); g.fill(); return; }
  if (t === 'open') { g.beginPath(); g.arc(x, y, 16, 0, 7); g.fill(); for (const k of [-0.6, 0, 0.6]) beanLimb(g, [{ x, y }, { x: x + Math.cos(ang + k) * 26, y: y + Math.sin(ang + k) * 26 }], 7); return; }
  g.beginPath(); g.arc(x, y, t === 'fist' || t === 'grip' ? 16 : 13, 0, 7); g.fill();
}
// hair is its own sculpted mass (like Ricks Clips): it sits on the head with a little volume, has an ink outline
// and a soft highlight; the hairline follows the head round so profiles and backs are covered properly
const BHAIR = { buzz: [0.2, 4], short: [0.26, 13], curly: [0.27, 10], spiky: [0.24, 8], slick: [0.25, 17], curtains: [0.28, 15] };
function beanHair(g, hx, hy, r, st, col, thH) {
  if (!st || st.style === 'bald') return;
  const c = st.col || col || '#1d1410', sn = sinD(thH), cz = cosD(thH), back = cz < -0.15;
  const [cap, vol] = BHAIR[st.style] || [0.25, 10], Y = (k) => hy - r + r * 2 * k;
  // hairline (bottom edge of the mass), left to right, extended past the head so the clip is closed
  const line = [];
  if (st.style === 'curtains' && cz > 0.5) { const lowY = Y(cap); for (let i = 0; i <= 24; i++) { const u = -1 + 2 * i / 24, dip = Math.max(0, 1 - Math.abs(u - sn * 0.3) * 1.6); line.push([hx + u * (r + vol + 4), lowY + r * 0.06 - dip * r * 0.3]); } }
  else if (st.style === 'slick' && cz > 0.5) { const lowY = Y(cap); for (let i = 0; i <= 24; i++) { const u = -1 + 2 * i / 24; line.push([hx + u * (r + vol + 4), lowY + (u + 1) * r * 0.07 - Math.sin((u + 1) * 1.4) * r * 0.06]); } }
  else for (let i = 0; i <= 24; i++) {
    const u = -1 + 2 * i / 24, d = u * sn + Math.sqrt(Math.max(0, 1 - u * u)) * cz, f = Math.min(1, Math.max(0, (d + 0.6) / 0.75)), sm = f * f * (3 - 2 * f);
    const k = lerp(0.58 - 0.1 * (1 - Math.sqrt(Math.max(0, 1 - u * u))), cap, sm) + (st.style === 'curly' ? (i % 3 === 0 ? -0.03 : 0) : st.style === 'short' ? Math.sin(i * 1.1) * 0.012 : 0);
    line.push([hx + u * (r + vol + 4), Y(k)]); }
  const above = () => { g.beginPath(); g.moveTo(line[0][0] - 60, hy - r - vol - 80); line.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.lineTo(x - 60, y))); g.lineTo(line[line.length - 1][0] + 60, line[line.length - 1][1]); g.lineTo(line[line.length - 1][0] + 60, hy - r - vol - 80); g.closePath(); };
  const ox = -sn * vol * 0.15, oy = -vol * 0.35, R = r + vol * 0.75;   // the mass: a slightly bigger circle, nudged up
  g.save(); above(); g.clip();
  g.beginPath(); g.arc(hx + ox, hy + oy, R, 0, 7); g.fillStyle = c; g.fill();
  // soft highlight on the lit (upper-left) side of the mass, darker toward the bottom-right
  const hg = g.createRadialGradient(hx - r * 0.35, hy - r * 0.75, r * 0.05, hx - r * 0.2, hy - r * 0.5, r * 1.1);
  hg.addColorStop(0, 'rgba(255,255,255,.30)'); hg.addColorStop(0.45, 'rgba(255,255,255,.08)'); hg.addColorStop(1, 'rgba(0,0,0,.18)');
  g.fillStyle = hg; g.fill();
  if (st.style === 'short' || st.style === 'slick' || st.style === 'curtains') { g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = 7; g.lineCap = 'round';
    for (let i = 0; i < 4; i++) { const a0 = Math.PI * (1.18 + i * 0.12) + (back ? 0.3 : sn * 0.25); g.beginPath(); g.arc(hx + ox, hy + oy + r * 0.25, R * (0.72 + (i % 2) * 0.1), a0, a0 + 0.38); g.stroke(); } }
  if (st.style === 'buzz') { g.fillStyle = 'rgba(255,255,255,.10)'; for (let i = 0; i < 70; i++) { const a = Math.PI + (i * 0.618 % 1) * Math.PI, rr2 = r * (0.5 + (i * 0.37 % 1) * 0.48); g.fillRect(hx + Math.cos(a) * rr2, hy + Math.sin(a) * rr2, 3, 3); } }
  if (back) { g.strokeStyle = 'rgba(255,255,255,.16)'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.arc(hx + r * 0.1, hy - r * 0.48, r * 0.17, 0.4, 4.4); g.stroke(); }
  // outline: the outer edge of the mass
  g.beginPath(); g.arc(hx + ox, hy + oy, R, 0, 7); g.lineWidth = 12; g.strokeStyle = INK; g.stroke();
  g.restore();
  // outline along the hairline, only where it crosses the mass
  g.save(); g.beginPath(); g.arc(hx + ox, hy + oy, R + 4, 0, 7); g.clip();
  g.beginPath(); line.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.lineWidth = 8; g.strokeStyle = INK; g.lineJoin = 'round'; g.stroke(); g.restore();
  // hair that sticks out above the head
  g.lineWidth = 8; g.strokeStyle = INK; g.fillStyle = c;
  if (st.style === 'spiky') for (let i = -3; i <= 3; i++) { const a = -Math.PI / 2 + i * 0.32, bx = hx + ox + Math.cos(a) * (R - 6), by = hy + oy + Math.sin(a) * (R - 6), tx = hx + ox + Math.cos(a) * (R + 36), ty = hy + oy + Math.sin(a) * (R + 36), nx = -Math.sin(a) * 18, ny = Math.cos(a) * 18;
    g.beginPath(); g.moveTo(bx - nx, by - ny); g.lineTo(tx, ty); g.lineTo(bx + nx, by + ny); g.closePath(); g.fill(); g.stroke(); }
  if (st.style === 'curly') for (let i = -4; i <= 4; i++) { const a = -Math.PI / 2 + i * 0.3, x = hx + ox + Math.cos(a) * (R - 2), y = hy + oy + Math.sin(a) * (R - 2); g.beginPath(); g.arc(x, y, 20, 0, 7); g.fill(); g.stroke(); }
}
function beanFace(g, o, E, hx, hy, r, thH) {
  const s = sinD(thH), cz = cosD(thH); if (cz < -0.15) return;
  const fx = hx + s * r * 0.55, sq = 0.55 + 0.45 * Math.abs(cz), ey = hy - 4, gap = 50 * sq;
  const eyes = [-1, 1].map((k) => ({ x: fx + k * gap, k }));
  g.fillStyle = INK; g.strokeStyle = INK; g.lineCap = 'round';
  for (const e of eyes) {
    if (E.eye === 'big') { g.fillStyle = '#ffffff'; g.lineWidth = 7; g.beginPath(); g.ellipse(e.x, ey, 27 * sq, 30, 0, 0, 7); g.fill(); g.stroke(); g.fillStyle = INK; g.beginPath(); g.arc(e.x + s * 6, ey + 3, 11, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(e.x + s * 6 - 3, ey - 1, 4, 0, 7); g.fill(); }
    else if (E.eye === 'happy') { g.lineWidth = 9; g.beginPath(); g.arc(e.x, ey + 8, 15 * sq, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); }
    else if (E.eye === 'squeeze') { g.lineWidth = 9; g.beginPath(); g.moveTo(e.x - 16 * sq * e.k, ey - 12); g.lineTo(e.x + 10 * sq * e.k, ey); g.lineTo(e.x - 16 * sq * e.k, ey + 12); g.stroke(); }
    else { g.fillStyle = INK; g.beginPath(); g.ellipse(e.x, ey, 14 * sq, 18, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(e.x - 4, ey - 6, 5, 0, 7); g.fill();
      if (E.eye === 'half') { g.fillStyle = BEAN_HEAD; g.fillRect(e.x - 17 * sq, ey - 22, 34 * sq, 18); g.lineWidth = 7; g.beginPath(); g.moveTo(e.x - 17 * sq, ey - 4); g.lineTo(e.x + 17 * sq, ey - 4); g.stroke(); } }
    // brow: inner/outer drop from the expression (+ = lower)
    const B = e.k > 0 && E.asym ? E.asym : E.brow, inX = e.x - e.k * 18 * sq, outX = e.x + e.k * 20 * sq, by = ey - 38;
    g.lineWidth = 13; g.beginPath(); g.moveTo(inX, by + B[0] * 0.9); g.lineTo(outX, by + B[1] * 0.9); g.stroke();
  }
  // rosy cheeks on happy faces
  if (/smile|grin|laugh|excited/.test(o.expr || '')) { g.fillStyle = 'rgba(255,120,130,.32)'; for (const k of [-1, 1]) { g.beginPath(); g.ellipse(fx + k * gap * 1.45, ey + 40, 24 * sq, 13, 0, 0, 7); g.fill(); } g.fillStyle = INK; }
  // mouth
  const mx = fx + s * 6, my = hy + 62, mw = 34 * sq, m = o.mouthOpen > 0.5 && E.mouth === 'flat' ? 'o' : E.mouth;
  g.lineWidth = 8; g.strokeStyle = INK; g.fillStyle = INK;
  if (m === 'smile') { g.beginPath(); g.arc(mx, my - 18, mw, Math.PI * 0.2, Math.PI * 0.8); g.stroke(); }
  else if (m === 'grin' || m === 'opensmile' || m === 'laugh') { const h = m === 'laugh' ? 38 : 28; g.beginPath(); g.moveTo(mx - mw - 4, my - 6); g.quadraticCurveTo(mx, my + h * 1.5, mx + mw + 4, my - 6); g.closePath(); g.fillStyle = '#5a1f1a'; g.fill(); g.stroke();
    if (m !== 'opensmile') { g.fillStyle = '#fff'; g.fillRect(mx - mw + 4, my - 4, (mw - 4) * 2, 9); } }
  else if (m === 'o') { g.fillStyle = '#5a1f1a'; g.beginPath(); g.ellipse(mx, my + 4, 15 * sq, 20, 0, 0, 7); g.fill(); g.stroke(); }
  else if (m === 'frown') { g.beginPath(); g.arc(mx, my + 22, mw * 0.9, Math.PI * 1.2, Math.PI * 1.8); g.stroke(); }
  else if (m === 'worried') { g.beginPath(); g.moveTo(mx - mw, my + 4); g.quadraticCurveTo(mx - mw / 2, my - 6, mx, my + 4); g.quadraticCurveTo(mx + mw / 2, my + 14, mx + mw, my + 2); g.stroke(); }
  else if (m === 'teeth') { g.fillStyle = '#fff'; g.beginPath(); g.roundRect(mx - mw, my - 10, mw * 2, 24, 8); g.fill(); g.stroke(); g.lineWidth = 4; for (const k of [-0.5, 0, 0.5]) { g.beginPath(); g.moveTo(mx + k * mw, my - 10); g.lineTo(mx + k * mw, my + 14); g.stroke(); } g.beginPath(); g.moveTo(mx - mw, my + 2); g.lineTo(mx + mw, my + 2); g.stroke(); }
  else if (m === 'smirk') { g.beginPath(); g.moveTo(mx - mw * 0.7, my + 4); g.quadraticCurveTo(mx + mw * 0.2, my + 8, mx + mw, my - 8); g.stroke(); }
  else if (m === 'side') { g.beginPath(); g.moveTo(mx + mw * 0.1, my + 2); g.lineTo(mx + mw, my - 2); g.stroke(); }
  else if (m === 'tight') { g.beginPath(); g.moveTo(mx - mw * 0.55, my + 2); g.lineTo(mx + mw * 0.55, my + 2); g.stroke(); }
  else { g.beginPath(); g.moveTo(mx - mw * 0.7, my + 2); g.lineTo(mx + mw * 0.7, my + 2); g.stroke(); }
  // sweat
  const sw = o.sweat || 0; if (sw > 0) { const ph = (sw * 3) % 1; for (const [dx, dy, k] of [[r * 0.82, -r * 0.35, 1], [-r * 0.8, -r * 0.2, 0.8]]) { const x = hx + dx * (dx > 0 ? 1 : 1), y = hy + dy + ph * 40 * k; g.fillStyle = '#8fd3ff'; g.strokeStyle = INK; g.lineWidth = 5;
    g.beginPath(); g.moveTo(x, y - 18 * k); g.quadraticCurveTo(x + 12 * k, y, x, y + 10 * k); g.quadraticCurveTo(x - 12 * k, y, x, y - 18 * k); g.fill(); g.stroke(); } }
}
// Ricks-Clips proportions: long thin stick legs; the bean and the head (drawn in the old design space) are scaled
// down and ride on a higher hip
const BEAN = { hip: 604, thigh: 182, shin: 180, su: 0.82, hw: 40, top: 298, bot: 730, w: 136, hy: 198 };
const B_REST = GROUND - ANKLE_UP - BEAN.hip, B_REACH = BEAN.thigh + BEAN.shin - 0.5;
function beanLegChain(s, Lg, th, drop, crouch) {
  const hw = BEAN.hw * (0.9 + 0.1 * BW), T = BEAN.thigh, S = BEAN.shin;
  const hip = [s * hw, BEAN.hip + drop + crouch, 0];
  const tgt = [s * (hw + 2 + (Lg.x || 0)), GROUND - ANKLE_UP - (Lg.up || 0), Lg.f || 0];
  let v = sub(tgt, hip), L = len(v);
  if (L > B_REACH) { v = nrm(v).map((q) => q * B_REACH); L = B_REACH; }
  const a = nrm(v), F = [s * 0.08, 0, 1]; let k = sub(F, a.map((q) => q * dot(F, a)));
  if (len(k) < 1e-3) k = [0, -1, 0]; k = nrm(k);
  const al = Math.acos(clamp((T * T + L * L - S * S) / (2 * T * L), -1, 1));
  const knee = add(hip, add(a.map((q) => q * Math.cos(al)), k.map((q) => q * Math.sin(al))), T), ank = add(hip, v);
  const fp = Lg.pitch || 0, fd = twist([0, -sinD(fp), cosD(fp)], s * 9);
  return { hip: proj(hip, th), knee: proj(knee, th), ank: proj(ank, th), toe: proj(add(ank, fd, 38), th), heel: proj(add(ank, fd, -12), th), fd, s, depth: proj(hip, th).d };
}
function bean(g, o) {
  BW = o.build || 1;
  const top = o.top || '#4a6fa5', shorts = o.shorts || o.pants || '#33363f', boots = o.boots || '#22222b';
  const E = { ...BEAN_EX.neutral, ...(BEAN_EX[o.expr || 'neutral'] || {}) };
  const th = o.turn || 0, thH = th + (o.headTurn || 0);
  // legs: long ink sticks, socks on the shins, small dark boots
  const legs = o.legs || {}, LL = legs.L || {}, LR = legs.R || {};
  let reach = B_REST; for (const Lg of [LL, LR]) if ((Lg.up || 0) < 3) { const h2 = (Lg.f || 0) ** 2 + (Lg.x || 0) ** 2; reach = Math.min(reach, Math.sqrt(Math.max(0, B_REACH * B_REACH - h2))); }
  const drop = Math.min(60, B_REST - reach), crouch = (o.crouch || 0) * BEAN.su;
  const lc = [beanLegChain(-1, LL, th, drop, crouch), beanLegChain(1, LR, th, drop, crouch)].sort((a, b) => a.depth - b.depth);
  for (const c of lc) {
    beanNoodle(g, { x: c.hip.x, y: c.hip.y }, c.knee, c.ank, 13);
    if (o.socks) { const a = lerp2(c.knee, c.ank, 0.3); beanLimb(g, [a, c.ank], 26); beanLimb(g, [a, c.ank], 13, o.socks); }
    const fx = c.toe.x - c.heel.x, fy = c.toe.y - c.heel.y, fl = Math.hypot(fx, fy), side = Math.abs(sinD(th));
    const fr = Math.abs(cosD(th)), cx = (c.toe.x + c.heel.x) / 2 + c.s * 12 * fr, cy = (c.toe.y + c.heel.y) / 2 + 3, rx = Math.max(28, fl * 0.62 + 8), rot = side > 0.25 ? Math.atan2(fy, fx) - (fx < 0 ? Math.PI : 0) : c.s * 0.22 * fr;
    g.fillStyle = boots; g.strokeStyle = INK; g.lineWidth = 7; g.beginPath(); g.ellipse(cx, cy, rx, 14, rot, 0, 7); g.fill(); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.45)'; g.lineWidth = 4; g.beginPath(); g.ellipse(cx, cy - 2, rx * 0.62, 6, rot, Math.PI * 1.15, Math.PI * 1.85); g.stroke();
  }
  // upper body rides on the hips (old design space, scaled)
  const hipY = BEAN.hip + drop + crouch, lean = (o.lean || 0) * sinD(th) + (o.sway || 0) * cosD(th), breath = (o.breathe || 0) * 3;
  g.save(); g.translate(CX + (o.shift || 0) * cosD(th), hipY); g.rotate(lean * D2R); g.scale(BEAN.su, BEAN.su); g.translate(-CX, -HIP_Y); g.translate(0, -breath * 0.3);
  const restB = { fwd: 6, out: 14, bend: 26, tw: 10, hand: 'relax' };
  const arms = { L: o.arms && o.arms.L ? asArm(o.arms.L) : asArm(restB), R: o.arms && o.arms.R ? asArm(o.arms.R) : asArm(restB) };
  if (o.propL) arms.L.prop = arms.L.prop || o.propL; if (o.propR) arms.R.prop = arms.R.prop || o.propR;
  const ch = [armChain(-1, arms.L, th, top, BEAN_ARM), armChain(1, arms.R, th, top, BEAN_ARM)];
  const drawArm = (c) => { beanNoodle(g, { x: c.sh.x, y: c.sh.y + 6 }, c.el, c.wr, 15, INK, c.hc); if (c.A.prop && c.A.hand !== 'pointer') c.A.prop(g, c.hc.x, c.hc.y, { ang: Math.atan2(c.hd.y - c.hc.y, c.hd.x - c.hc.x), turn: th, side: c.s }); beanHand(g, c); };
  const back = ch.filter((c) => (c.sh.d + c.wr.d) / 2 < -12), front = ch.filter((c) => !back.includes(c));
  back.forEach(drawArm);
  // bean body (Ricks proportions: nearly as wide as the head, ~1.4 heads tall): jersey with collar, crest and number,
  // shorts at the bottom with a waistband; soft light from the upper left, a contact shadow under the head
  const ct = cosD(th), k = (0.8 + 0.2 * Math.abs(ct)) * (0.9 + 0.1 * BW) * BW, bx = CX + 4 * sinD(th), T0 = BEAN.top, B0 = BEAN.bot, H0 = B0 - T0, w = BEAN.w * k;
  const body = () => { g.beginPath(); g.moveTo(bx, T0); g.bezierCurveTo(bx + 0.66 * w, T0 - 4, bx + 0.94 * w, T0 + 0.24 * H0, bx + w, T0 + 0.56 * H0); g.bezierCurveTo(bx + 1.03 * w, T0 + 0.86 * H0, bx + 0.76 * w, B0, bx, B0);
    g.bezierCurveTo(bx - 0.76 * w, B0, bx - 1.03 * w, T0 + 0.86 * H0, bx - w, T0 + 0.56 * H0); g.bezierCurveTo(bx - 0.94 * w, T0 + 0.24 * H0, bx - 0.66 * w, T0 - 4, bx, T0); g.closePath(); };
  const SH = T0 + 0.7 * H0;   // shirt hem / shorts waistband
  g.save(); body(); g.fillStyle = top; g.fill(); g.clip();
  // darker side panels of the kit
  g.fillStyle = shade(top, 0.82); for (const sd of [-1, 1]) { g.beginPath(); g.ellipse(bx + sd * w * (1.02 - 0.25 * Math.abs(sinD(th))), T0 + 0.48 * H0, w * 0.2, H0 * 0.42, 0, 0, 7); g.fill(); }
  g.fillStyle = shorts; g.fillRect(bx - 180, SH, 360, 140);
  g.strokeStyle = '#ffffff'; g.lineWidth = 7; g.beginPath(); g.moveTo(bx - 180, SH); g.lineTo(bx + 180, SH); g.stroke();
  for (const sd of [-1, 1]) { const ex = bx + sd * w * 0.86 * (0.5 + 0.5 * Math.abs(ct)); g.lineWidth = 6; g.beginPath(); g.moveTo(ex, SH + 6); g.lineTo(ex + sd * 6, B0); g.stroke(); }
  // fabric folds at the waist
  g.strokeStyle = 'rgba(0,0,30,.16)'; g.lineWidth = 6; g.lineCap = 'round';
  for (const [x0, y0, dx, dy] of [[-0.45, 0.56, 0.18, 0.06], [0.3, 0.6, 0.22, -0.04], [-0.1, 0.63, 0.16, 0.02]]) { g.beginPath(); g.moveTo(bx + x0 * w, T0 + y0 * H0); g.quadraticCurveTo(bx + (x0 + dx * 0.5) * w, T0 + (y0 + dy - 0.02) * H0, bx + (x0 + dx) * w, T0 + (y0 + dy) * H0); g.stroke(); }
  const lg = g.createLinearGradient(bx - w, 0, bx + w, 0);
  lg.addColorStop(0, 'rgba(255,255,255,.22)'); lg.addColorStop(0.3, 'rgba(255,255,255,0)'); lg.addColorStop(0.6, 'rgba(6,8,36,0)'); lg.addColorStop(1, 'rgba(6,8,36,.34)');
  g.fillStyle = lg; g.fillRect(bx - 180, T0 - 20, 360, H0 + 40);
  g.save(); g.translate(12, 4); body(); g.lineWidth = 16; g.strokeStyle = 'rgba(255,255,255,.22)'; g.stroke(); g.restore();
  g.save(); g.filter = 'blur(14px)'; g.fillStyle = 'rgba(6,8,36,.34)'; g.beginPath(); g.ellipse(bx + 8, T0 + 62, w * 0.95, 40, 0, 0, 7); g.fill(); g.restore();
  // collar: a white V just under the chin (the rest of the neckline hides behind the head)
  if (ct > -0.2) { const cx0 = bx + 10 * sinD(th), cw = 42 * Math.max(0.35, ct); g.fillStyle = shade(top, 0.62); g.beginPath(); g.moveTo(cx0 - cw, 338); g.lineTo(cx0, 392); g.lineTo(cx0 + cw, 338); g.closePath(); g.fill();
    g.strokeStyle = '#ffffff'; g.lineWidth = 9; g.lineJoin = 'round'; g.beginPath(); g.moveTo(cx0 - cw - 6, 332); g.lineTo(cx0, 394); g.lineTo(cx0 + cw + 6, 332); g.stroke(); }
  const crestOn = o.crest && ct > 0.3;
  if (crestOn) { const cw = 52 * ct, chh = cw * o.crest.height / o.crest.width; g.drawImage(o.crest, bx + 62 * k * ct - cw / 2 + 14 * sinD(th), 418, cw, chh); }
  if (o.logo) { g.save(); o.logo(g, bx + 8 * sinD(th) - (crestOn ? 16 * ct : 0), crestOn ? 470 : 452, Math.abs(ct) * 1.0); g.restore(); }
  g.restore(); body(); g.lineWidth = 13; g.strokeStyle = INK; g.stroke();
  front.forEach(drawArm);
  // head: a big round white head, soft lavender shade toward the bottom right
  const hx = CX + 10 * sinD(thH), hy = BEAN.hy, r = 152;
  g.beginPath(); g.arc(hx, hy, r, 0, 7);
  const hg = g.createRadialGradient(hx - r * 0.3, hy - r * 0.36, r * 0.08, hx - r * 0.12, hy - r * 0.14, r * 1.16);
  hg.addColorStop(0, '#ffffff'); hg.addColorStop(0.52, '#fbf9f6'); hg.addColorStop(0.7, '#f0ecf0'); hg.addColorStop(0.82, '#dfd9e6'); hg.addColorStop(1, '#c5bdd4');
  g.fillStyle = hg; g.fill(); g.lineWidth = 13; g.strokeStyle = INK; g.stroke();
  beanHair(g, hx, hy, r, o.hair, null, thH);
  beanFace(g, o, E, hx, hy, r, thH);
  // hands raised to the face are drawn on top of the head
  front.filter((c) => c.hc.y < 330).forEach((c) => beanHand(g, c));
  g.restore();
}
export let STYLE = 'bean';
export const setStyle = (s) => { STYLE = s; };

// ---------- the character ----------
export function person(g, o) {
  if ((o.style || STYLE) === 'bean') return bean(g, o);
  BW = o.build || 1;
  const skin = o.skin || '#e8b58f', top = o.top || '#4a6fa5', pants = o.pants || '#33363f', shoes = o.shoes || '#2a1d17';
  const E = { ...EXPR.neutral, ...(EXPR[o.expr || 'neutral'] || {}) };
  const th = o.turn || 0, thH = th + (o.headTurn || 0);
  const outfit = o.outfit || 'tee';
  // ----- legs (planted feet decide how low the hips sit: the walk's up-down bob comes from here) -----
  const legs = o.legs || {}, LL = legs.L || {}, LR = legs.R || {};
  let reach = REST_V;
  for (const Lg of [LL, LR]) if ((Lg.up || 0) < 3) { const h2 = (Lg.f || 0) ** 2 + (Lg.x || 0) ** 2; reach = Math.min(reach, Math.sqrt(Math.max(0, REACH * REACH - h2))); }
  const drop = Math.min(34, REST_V - reach), crouch = o.crouch || 0; // long running strides must not sink the whole body off the card
  const lc = [legChain(-1, LL, th, drop, crouch), legChain(1, LR, th, drop, crouch)].sort((a, b) => a.depth - b.depth);
  const robe = outfit === 'robe';
  const sideK = Math.abs(sinD(th)) > 0.35;
  const LW1 = 74 * bk(0.5), LW2 = 58 * bk(0.5);
  for (const c of lc) {
    const far = sideK && c === lc[0], dk = (col) => (far ? shade(col, 0.82) : col), legCol = dk(o.shorts ? skin : pants);
    if (o.shorts) { // bare legs are thinner than trouser legs
      for (const [lw, col] of [[LW1 - 12, INK], [LW2 - 12, legCol]]) { g.beginPath(); g.moveTo(c.hip.x, c.hip.y - 10); g.lineTo(c.knee.x, c.knee.y); g.lineTo(c.ank.x, c.ank.y); g.lineWidth = lw; g.strokeStyle = col; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(); }
    } else for (const [lw, col] of [[LW1, INK], [LW2, legCol]]) { g.beginPath(); g.moveTo(c.hip.x, c.hip.y - 10); g.lineTo(c.knee.x, c.knee.y); g.lineTo(c.ank.x, c.ank.y); g.lineWidth = lw; g.strokeStyle = col; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(); }
    if (o.socks) { const k0 = lerp2(c.knee, c.ank, 0.55); for (const [lw, col] of [[LW1 - 10, INK], [LW2 - 10, dk(o.socks)]]) { g.beginPath(); g.moveTo(k0.x, k0.y); g.lineTo(c.ank.x, c.ank.y); g.lineWidth = lw; g.strokeStyle = col; g.lineCap = 'butt'; g.stroke(); } g.lineCap = 'round'; }
    if (o.shorts) { // shorts / boxers: wide legs ending above the knee
      const e = lerp2(c.hip, c.knee, 0.5);
      for (const [lw, col] of [[LW1 + 8, INK], [LW2 + 10, dk(o.shorts)]]) { g.beginPath(); g.moveTo(c.hip.x, c.hip.y - 10); g.lineTo(e.x, e.y); g.lineWidth = lw; g.strokeStyle = col; g.lineCap = 'butt'; g.stroke(); }
      g.lineCap = 'round';
      if (o.shortsDots) { g.fillStyle = o.shortsDots; for (const t of [0.15, 0.55, 0.85]) { const p = lerp2(c.hip, e, t); g.beginPath(); g.arc(p.x + (t * 37 % 1 - 0.5) * 24, p.y, 6, 0, Math.PI * 2); g.fill(); } }
    }
    // shoe: long oval along the foot, seen end-on it becomes a wide oval
    const fx = c.toe.x - c.heel.x, fy = c.toe.y - c.heel.y, fl = Math.hypot(fx, fy), side = Math.abs(sinD(th));
    const cxs = (c.toe.x + c.heel.x) / 2 + c.s * 8 * Math.abs(cosD(th)), cys = (c.toe.y + c.heel.y) / 2 + 9;
    const rx = Math.max(38, fl * 0.62 + 12), ry = 22, rot = side > 0.25 ? Math.atan2(fy, fx) - (fx < 0 ? Math.PI : 0) : 0;
    shape(g, shoes, (g) => g.ellipse(cxs, cys, rx, ry, rot, 0, Math.PI * 2));
    if (o.sole !== false) { g.save(); g.beginPath(); g.ellipse(cxs, cys, rx, ry, rot, 0, Math.PI * 2); g.clip(); g.fillStyle = shade(shoes, 1.6); g.fillRect(cxs - rx - 2, cys + ry - 9, rx * 2 + 4, 10); g.restore();
      shape(g, null, (g) => g.ellipse(cxs, cys, rx, ry, rot, 0, Math.PI * 2)); }
  }
  // pelvis (pants) joining both legs under the shirt
  { const yP = HIP_Y + drop + crouch, w = Math.hypot(100 * bk(0.75) * cosD(th), 66 * bk(0.9) * sinD(th)); if (!robe) shape(g, o.shorts || pants, (g) => rr(g, CX - w, yP - 30, w * 2, 64, 26), 9); }
  // ----- upper body: rides on the hips (drop + crouch), leans, breathes -----
  const hipY = HIP_Y + drop + crouch, lean = (o.lean || 0) * sinD(th) + (o.sway || 0) * cosD(th);
  const breath = (o.breathe || 0) * 3;
  g.save(); g.translate(CX + (o.shift || 0) * cosD(th), hipY); g.rotate(lean * D2R); g.translate(-CX, -HIP_Y); g.translate(0, -breath * 0.3);
  // arms (split: segments behind the torso first)
  const arms = { L: asArm(o.arms && o.arms.L), R: asArm(o.arms && o.arms.R) };
  if (o.propL) arms.L.prop = arms.L.prop || o.propL; if (o.propR) arms.R.prop = arms.R.prop || o.propR;
  const ch = [armChain(-1, arms.L, th, top), armChain(1, arms.R, th, top)];
  const sleeve = o.sleeve || (outfit === 'parka' ? 'puffy' : outfit === 'tee' || outfit === 'polo' ? 'short' : outfit === 'undershirt' ? 'none' : 'long');
  const farArm = Math.abs(sinD(th)) > 0.35 ? (sinD(th) > 0 ? 1 : -1) : 0; // +1: the R arm is the far one
  const bare = (seg) => sleeve === 'none' || (sleeve === 'short' && seg === 'fore');
  const armCol = (seg, s) => { const c = bare(seg) ? skin : top; return farArm && s === farArm ? shade(c, 0.82) : c; };
  const armW = (sleeve === 'puffy' ? 46 : outfit === 'robe' ? 44 : 36) * bk(0.45);
  const segs = [];
  for (const c of ch) {
    segs.push({ d: (c.sh.d + c.el.d) / 2 - 6, draw: () => { drawArmSeg(g, c.sh, c.el, armCol('up', c.s), sleeve === 'none' ? armW - 4 : armW); if (sleeve === 'short') { for (const [lw, cc] of [[armW + 22, INK], [armW + 8, farArm && c.s === farArm ? shade(top, 0.82) : top]]) { g.beginPath(); g.moveTo(c.sh.x, c.sh.y); g.lineTo(lerp(c.sh.x, c.el.x, 0.55), lerp(c.sh.y, c.el.y, 0.55)); g.lineWidth = lw; g.strokeStyle = cc; g.lineCap = 'round'; g.stroke(); } } } });
    segs.push({ d: (c.el.d + c.wr.d) / 2, hand: true, c, draw: () => {
      drawArmSeg(g, c.el, c.wr, armCol('fore', c.s), bare('fore') ? 30 * bk(0.45) : armW);
      if (sleeve !== 'short' && sleeve !== 'none' && (outfit === 'suit' || outfit === 'shirt' && o.cuffs)) drawArmSeg(g, lerp2(c.el, c.wr, 0.9), c.wr, '#f4f1e8', armW - 6);
      if (outfit === 'robe') { const w0 = lerp2(c.el, c.wr, 0.72); shape(g, farArm && c.s === farArm ? shade(top, 0.82) : top, (g) => { const dx = c.wr.x - c.el.x, dy = c.wr.y - c.el.y, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L; g.moveTo(w0.x + nx * 22, w0.y + ny * 22); g.lineTo(c.wr.x + nx * 40 + dx / L * 6, c.wr.y + ny * 40 + dy / L * 6); g.lineTo(c.wr.x - nx * 40 + dx / L * 6, c.wr.y - ny * 40 + dy / L * 6); g.lineTo(w0.x - nx * 22, w0.y - ny * 22); g.closePath(); }, 8); }
      if (c.A.prop && c.A.hand !== 'pointer') c.A.prop(g, c.hc.x, c.hc.y, { ang: Math.atan2(c.hd.y - c.hc.y, c.hd.x - c.hc.x), turn: th, side: c.s });
      drawHand(g, c, skin, c.A.hand);
    } });
  }
  segs.sort((a, b) => a.d - b.d);
  const behind = segs.filter((s) => s.d < -12), front = segs.filter((s) => s.d >= -12);
  // hands raised to the face are drawn after the head
  const late = front.filter((s) => s.hand && s.c.hc.y < 420 && s.c.hc.d > 8), mid = front.filter((s) => !late.includes(s));
  behind.forEach((s) => s.draw());
  drawTorso(g, o, th, skin, top, pants, outfit, breath);
  mid.forEach((s) => s.draw());
  // neck
  const nx = CX - 16 * sinD(th);
  const hood = outfit === 'hoodie' && o.hood !== false, backSide = -cosD(th); // > 0: the back faces us
  if (hood && backSide <= 0.2) drawHood(g, th, top, false);
  shape(g, shade(skin, 0.86), (g) => rr(g, nx - 31, 372, 62, 66, 14));
  if (outfit === 'parka') shape(g, shade(top, 0.92), (g) => g.ellipse(CX + 6 * sinD(th), 432, 92 - 20 * Math.abs(sinD(th)), 34, 0, 0, Math.PI * 2));
  if (hood && backSide > 0.2) drawHood(g, th, top, true);
  drawHead(g, o, E, th, thH, skin);
  late.forEach((s) => s.draw());
  g.restore();
}
const lerp2 = (a, b, k) => ({ x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), d: lerp(a.d, b.d, k) });
// hoodie hood: a collar ring round the neck seen from the front, a pouch on the upper back seen from behind
function drawHood(g, th, top, back) {
  const s = sinD(th), c = cosD(th);
  if (!back) {
    const cx = CX - 34 * s, w = Math.hypot(86 * c, 64 * s) * bk(0.4);
    shape(g, shade(top, 0.9), (g) => g.ellipse(cx, 428, w, 40, 0, 0, Math.PI * 2), 9);
    shape(g, shade(top, 0.62), (g) => g.ellipse(cx + 10 * s, 424, w * 0.62, 20, 0, 0, Math.PI * 2), 0);
  } else {
    const cx = CX - 20 * s, w = (70 * Math.abs(c) + 26) * bk(0.4);
    shape(g, shade(top, 0.92), (g) => { g.moveTo(cx - w, 400); g.bezierCurveTo(cx - w - 6, 520, cx - 30, 572, cx, 574); g.bezierCurveTo(cx + 30, 572, cx + w + 6, 520, cx + w, 400); g.closePath(); }, 9);
    g.strokeStyle = shade(top, 0.62); g.lineWidth = 6; g.beginPath(); g.moveTo(cx - w * 0.62, 410); g.bezierCurveTo(cx - w * 0.6, 490, cx - 20, 520, cx, 522); g.bezierCurveTo(cx + 20, 520, cx + w * 0.6, 490, cx + w * 0.62, 410); g.stroke();
  }
}

function torsoOutline(th, out = 0) {
  const L = [], R = [];
  for (const [y] of TORSO) { const [a, c] = torsoAt(y), w = Math.hypot((a + out) * cosD(th), (c + out) * sinD(th)), chest = (y > 440 && y < 620 ? 8 : 0) * sinD(th); L.push([CX - w + chest * 0.3, y]); R.push([CX + w + chest, y]); }
  return { L, R };
}
function drawTorso(g, o, th, skin, top, pants, outfit, breath) {
  const { L, R } = torsoOutline(th, outfit === 'parka' ? 10 : 0), bottom = outfit === 'robe' ? 0 : 0;
  const path = (g) => { g.moveTo(L[0][0], L[0][1] + 8); g.quadraticCurveTo(CX, 396 - breath, R[0][0], R[0][1] + 8);
    for (let i = 1; i < R.length; i++) g.lineTo(R[i][0], R[i][1]); g.quadraticCurveTo(CX, 748 + bottom, L[L.length - 1][0], L[L.length - 1][1]);
    for (let i = L.length - 2; i >= 0; i--) g.lineTo(L[i][0], L[i][1] + (i === 0 ? 8 : 0)); g.closePath(); };
  if (outfit === 'robe') { // judge's robe: flows to the ankles over the legs (no seam line across the chest)
    const w0 = Math.hypot(120 * cosD(th), 70 * sinD(th)) * bk(0.7), w1 = Math.hypot(150 * cosD(th), 90 * sinD(th)) * bk(0.7);
    const body = (g) => { g.moveTo(CX - w0, 440); g.lineTo(CX - w1, 950); g.quadraticCurveTo(CX, 968, CX + w1, 950); g.lineTo(CX + w0, 440); };
    g.beginPath(); body(g); g.closePath(); g.fillStyle = top; g.fill();
    g.beginPath(); body(g); g.lineWidth = LW; g.strokeStyle = INK; g.lineJoin = 'round'; g.stroke();
    // a few soft folds
    g.strokeStyle = shade(top, 1.6); g.lineWidth = 5; for (const k of [-0.45, 0.1, 0.55]) { g.beginPath(); g.moveTo(CX + k * w0, 600); g.quadraticCurveTo(CX + k * w1 * 1.02, 780, CX + k * w1 * 0.96, 935); g.stroke(); }
  }
  const base = outfit === 'undershirt' ? '#f2efe6' : top;
  if (outfit === 'robe') {
    shape(g, base, path, 0);
    g.save(); g.beginPath(); g.rect(0, 0, 600, 470); g.clip(); shape(g, null, path); g.restore();
  } else shape(g, base, path);
  g.save(); g.beginPath(); path(g); g.clip();
  const vis = cosD(th) > 0.08, fc = (y, out = 0) => torsoPt(0, y, th, out);
  const fsk = Math.max(0.08, cosD(th));
  // details on the front of the body only when the front faces us
  if (outfit === 'flannel') {
    // open plaid shirt over a tee: plaid lines follow the body as it turns
    g.strokeStyle = shade(top, 0.62); g.lineWidth = 6; g.globalAlpha = 0.8;
    for (let y = 450; y < 760; y += 42) { g.beginPath(); g.moveTo(CX - 200, y); g.lineTo(CX + 200, y); g.stroke(); }
    for (let phi = -180; phi < 180; phi += 26) { const p = torsoPt(phi, 600, th); if (p.d < 0) continue; g.beginPath(); g.moveTo(p.x, 380); g.lineTo(p.x, 780); g.stroke(); }
    g.strokeStyle = shade(top, 1.25); g.lineWidth = 3; g.globalAlpha = 0.5;
    for (let y = 471; y < 760; y += 42) { g.beginPath(); g.moveTo(CX - 200, y); g.lineTo(CX + 200, y); g.stroke(); }
    g.globalAlpha = 1;
    if (vis) { // tee panel between the open fronts
      const pts = [[-22, 420], [22, 420], [26, 760], [-26, 760]].map(([ph, y]) => torsoPt(ph, y, th));
      shape(g, o.top2 || '#e9e4d6', (g) => { g.moveTo(pts[0].x, 400); g.lineTo(pts[1].x, 400); g.lineTo(pts[2].x, 760); g.lineTo(pts[3].x, 760); g.closePath(); }, 8);
      if (o.logo) o.logo(g, fc(540).x, 540, fsk);
    }
  }
  if (outfit === 'tee' || outfit === 'polo' || outfit === 'undershirt') {
    if (vis) { const c = fc(424); shape(g, shade(base, 0.8), (g) => g.ellipse(c.x, 426, 46 * fsk + 4, 22, 0, 0, Math.PI), 8);
      if (outfit === 'polo') { shape(g, shade(base, 1.08), (g) => { g.moveTo(c.x - 48 * fsk, 418); g.lineTo(c.x, 470); g.lineTo(c.x + 48 * fsk, 418); g.lineTo(c.x + 30 * fsk, 448); g.lineTo(c.x, 470); g.lineTo(c.x - 30 * fsk, 448); g.closePath(); }, 7);
        g.fillStyle = INK; for (let i = 0; i < 2; i++) { g.beginPath(); g.arc(c.x, 490 + i * 28, 5, 0, Math.PI * 2); g.fill(); } }
      if (o.logo) o.logo(g, fc(545).x, 545, fsk);
      if (o.nametag) { const p = torsoPt(-30, 520, th); if (p.d > 0) { shape(g, '#f4f1e8', (g) => rr(g, p.x - 26 * Math.max(0.3, cosD(-30 + th)), 506, 52 * Math.max(0.3, cosD(-30 + th)), 26, 5), 5); } }
    }
    if (outfit === 'undershirt') { // tank top straps
      for (const s of [-1, 1]) { const p = torsoPt(s * 40, 430, th); if (p.d > -20) shape(g, skin, (g) => g.ellipse(p.x + s * 22 * Math.abs(cosD(th)), 440, 34 * Math.max(0.3, Math.abs(cosD(th))), 40, 0, 0, Math.PI * 2), 0); }
    }
  }
  if (outfit === 'jacket' || outfit === 'suit' || outfit === 'uniform' || outfit === 'ranger') {
    if (vis) {
      const shirt = outfit === 'jacket' ? (o.top2 || '#e9e4d6') : outfit === 'ranger' ? top : '#f4f1e8';
      if (outfit !== 'ranger') { const a = torsoPt(-24, 420, th), b = torsoPt(24, 420, th), m = torsoPt(0, outfit === 'jacket' ? 640 : 560, th);
        shape(g, shirt, (g) => { g.moveTo(a.x, 410); g.lineTo(b.x, 410); g.lineTo(m.x + 4, m.y); g.lineTo(m.x - 4, m.y); g.closePath(); }, 7); }
      if (o.tie) { const t = fc(440); const w = 15 * fsk + 2; shape(g, o.tie, (g) => { g.moveTo(t.x - w, 432); g.lineTo(t.x + w, 432); g.lineTo(t.x + w * 1.4, 590); g.lineTo(t.x + (o.tieSway || 0), 622); g.lineTo(t.x - w * 1.4, 590); g.closePath(); }, 7); }
      if (outfit === 'jacket' || outfit === 'suit') { // lapels
        for (const s of [-1, 1]) { const p0 = torsoPt(s * 30, 418, th), p1 = torsoPt(s * 46, 470, th), p2 = torsoPt(s * 6, outfit === 'jacket' ? 640 : 562, th);
          shape(g, shade(top, outfit === 'jacket' ? 0.85 : 1.08), (g) => { g.moveTo(p0.x, 410); g.lineTo(p1.x, 470); g.lineTo(p2.x, p2.y); g.lineTo(torsoPt(s * 14, 430, th).x, 430); g.closePath(); }, 7); }
        if (outfit === 'jacket') { const z = fc(640); g.strokeStyle = INK; g.lineWidth = 6; g.beginPath(); g.moveTo(z.x, 640); g.lineTo(fc(745).x, 745); g.stroke(); }
        else { g.fillStyle = INK; for (let i = 0; i < 2; i++) { const b = fc(600 + i * 60); g.beginPath(); g.arc(b.x + 4, 600 + i * 60, 7, 0, Math.PI * 2); g.fill(); } }
      }
      if (outfit === 'uniform' || outfit === 'ranger') { // pockets, placket, badge
        for (const s of [-1, 1]) { const p = torsoPt(s * 42, 520, th); if (p.d > 0) shape(g, shade(top, 0.9), (g) => rr(g, p.x - 26 * Math.max(0.3, cosD(s * 42 + th)), 500, 52 * Math.max(0.3, cosD(s * 42 + th)), 54, 6), 6); }
        const pl = fc(450); g.strokeStyle = shade(top, 0.7); g.lineWidth = 6; g.beginPath(); g.moveTo(pl.x, 450); g.lineTo(fc(740).x, 740); g.stroke();
        if (outfit === 'ranger' && o.badge !== false) { const p = torsoPt(-42, 486, th); if (p.d > 0) shape(g, '#d9b24a', (g) => { g.moveTo(p.x, 470); g.bezierCurveTo(p.x + 18, 472, p.x + 18, 500, p.x, 512); g.bezierCurveTo(p.x - 18, 500, p.x - 18, 472, p.x, 470); }, 5); }
        if (outfit === 'uniform' && o.ribbons) { const p = torsoPt(-42, 486, th); if (p.d > 0) ['#c42b22', '#1f4fa0', '#e9c44a'].forEach((cc, i) => { g.fillStyle = cc; g.fillRect(p.x - 20 * Math.max(0.3, cosD(-42 + th)), 478 + i * 9, 40 * Math.max(0.3, cosD(-42 + th)), 8); }); }
      }
    }
  }
  if (outfit === 'robe' && vis) { // white shirt collar in the robe's V opening
    const a = torsoPt(-22, 416, th), b = torsoPt(22, 416, th), m = torsoPt(0, 500, th);
    shape(g, '#f4f1e8', (g) => { g.moveTo(a.x, 408); g.lineTo(b.x, 408); g.lineTo(m.x, 500); g.closePath(); }, 7);
    if (o.tie) { const t = fc(440); shape(g, o.tie, (g) => { g.moveTo(t.x - 9 * fsk - 2, 430); g.lineTo(t.x + 9 * fsk + 2, 430); g.lineTo(t.x, 492); g.closePath(); }, 5); }
  }
  if (outfit === 'hoodie') {
    // ribbed hem, kangaroo pocket, drawstrings (front only)
    g.fillStyle = shade(top, 0.86); g.fillRect(CX - 260, 712, 520, 40); g.strokeStyle = INK; g.lineWidth = 6; g.beginPath(); g.moveTo(CX - 260, 712); g.lineTo(CX + 260, 712); g.stroke();
    if (vis) {
      const p0 = torsoPt(-38, 610, th), p1 = torsoPt(38, 610, th), q0 = torsoPt(-50, 700, th), q1 = torsoPt(50, 700, th);
      shape(g, shade(top, 0.93), (g) => { g.moveTo(p0.x, 610); g.lineTo(p1.x, 610); g.lineTo(q1.x, 700); g.lineTo(q0.x, 700); g.closePath(); }, 7);
      for (const sgn of [-1, 1]) { const a = torsoPt(sgn * 12, 430, th), b = torsoPt(sgn * 13, 540, th); g.strokeStyle = '#f2efe6'; g.lineWidth = 5; g.beginPath(); g.moveTo(a.x, 432); g.lineTo(b.x, 540); g.stroke();
        shape(g, '#d9d4c6', (g) => rr(g, b.x - 5, 536, 10, 18, 4), 4); }
      if (o.logo) o.logo(g, fc(520).x, 520, fsk);
    }
  }
  if (outfit === 'shirt') { // button-up shirt: collar points, placket, buttons, optional pocket and tie
    if (vis) {
      for (const sgn of [-1, 1]) { const a = torsoPt(sgn * 10, 420, th), b = torsoPt(sgn * 34, 418, th), cpt = torsoPt(sgn * 16, 462, th);
        shape(g, shade(top, 1.08), (g) => { g.moveTo(a.x, 414); g.lineTo(b.x, 410); g.lineTo(cpt.x, 462); g.closePath(); }, 6); }
      const pl = fc(470); g.strokeStyle = shade(top, 0.72); g.lineWidth = 5; g.beginPath(); g.moveTo(pl.x, 462); g.lineTo(fc(740).x, 740); g.stroke();
      g.fillStyle = shade(top, 0.6); for (let y = 500; y < 740; y += 56) { const b = fc(y); g.beginPath(); g.arc(b.x + 9 * fsk, y, 5, 0, Math.PI * 2); g.fill(); }
      if (o.pocket !== false) { const p = torsoPt(-42, 520, th); if (p.d > 0) shape(g, shade(top, 0.95), (g) => rr(g, p.x - 24 * Math.max(0.3, cosD(-42 + th)), 504, 48 * Math.max(0.3, cosD(-42 + th)), 50, 5), 5); }
      if (o.tie) { const t = fc(440); const w = 15 * fsk + 2; shape(g, o.tie, (g) => { g.moveTo(t.x - w, 436); g.lineTo(t.x + w, 436); g.lineTo(t.x + w * 1.4, 590); g.lineTo(t.x + (o.tieSway || 0), 622); g.lineTo(t.x - w * 1.4, 590); g.closePath(); }, 7); }
      if (o.nametag) { const p = torsoPt(-36, 560, th); if (p.d > 0) shape(g, '#f4f1e8', (g) => rr(g, p.x - 26 * Math.max(0.3, cosD(-36 + th)), 548, 52 * Math.max(0.3, cosD(-36 + th)), 24, 5), 5); }
    }
  }
  if (outfit === 'parka') { // puffy quilting
    g.strokeStyle = shade(top, 0.7); g.lineWidth = 6; for (let y = 500; y < 760; y += 58) { g.beginPath(); g.moveTo(CX - 220, y); g.quadraticCurveTo(CX, y + 14, CX + 220, y); g.stroke(); }
    if (vis) { const z = fc(430); g.lineWidth = 7; g.strokeStyle = INK; g.beginPath(); g.moveTo(z.x, 430); g.lineTo(fc(745).x, 745); g.stroke(); }
  }
  if (o.badge && outfit !== 'ranger') { const p = torsoPt(-40, 520, th); if (p.d > 0) shape(g, '#d9b24a', (g) => { for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? 13 : 28; g.lineTo(p.x + Math.cos(a) * r * Math.max(0.35, cosD(-40 + th)), 520 + Math.sin(a) * r); } g.closePath(); }, 6); }
  if (o.belt || outfit === 'uniform' || outfit === 'ranger') { g.fillStyle = shade(pants, 0.6); g.fillRect(CX - 240, 700, 480, 24); g.strokeStyle = INK; g.lineWidth = 6; g.strokeRect(CX - 240, 700, 480, 24);
    if (vis) { const b = fc(712); shape(g, '#c9b06a', (g) => rr(g, b.x - 16 * fsk - 2, 702, 32 * fsk + 4, 20, 4), 5); } }
  if (outfit === 'jacket' && o.band !== false) { g.fillStyle = shade(top, 0.78); g.fillRect(CX - 260, 708, 520, 44); g.strokeStyle = INK; g.lineWidth = 6; g.beginPath(); g.moveTo(CX - 260, 708); g.lineTo(CX + 260, 708); g.stroke(); }
  g.restore();
}

// ---------- head ----------
function drawHead(g, o, E, th, thH, skin) {
  const hx = CX + 10 * sinD(th), hy = HEAD.y, tilt = ((o.headTilt || 0) + (E.tilt || 0)) * D2R, nod = o.nod || 0;
  g.save(); g.translate(hx, hy + 130); g.rotate(tilt); g.translate(-hx, -(hy + 130)); g.translate(hx, hy + nod * 1.3);
  const H = HAIR[(o.hair && o.hair.style) || 'none'] || HAIR.none, hcol = (o.hair && o.hair.col) || '#3a2a20';
  const outline = blendOutline(HEAD_F, HEAD_P, thH);
  const headPath = (g) => smooth(g, outline);
  const sF = sinD(thH);
  // hair mass behind the head
  if (H.mass) {
    const m = blendOutline(H.mass.F, H.mass.P, thH), back = -Math.sign(sF) * Math.abs(sF);
    const cutL = lerp(H.cut[0], H.cut[1], clamp(back)), cutR = lerp(H.cut[0], H.cut[1], clamp(-back));
    g.save(); g.beginPath(); g.moveTo(-400, -400); g.lineTo(400, -400); g.lineTo(400, cutR); g.lineTo(-400, cutL); g.closePath(); g.clip();
    shape(g, hcol, (g) => (H.cloud ? cloud(g, m, 17) : smooth(g, m))); g.restore();
  }
  const bunAt = H.bun ? feat(180, thH, 128) : null;
  if (bunAt && bunAt.d < 0.25) drawBun(g, bunAt, hcol);
  if (H.tufts) drawTufts(g, thH, hcol, false);
  if (H.spikes) drawSpikes(g, thH, hcol, false);
  // ears (behind the head when seen edge-on)
  const ears = [-90, 90].map((phi) => ({ phi, ...feat(phi, thH, 116) })).filter((e) => !(H.lo && table(H.lo, e.phi) > 70));
  for (const e of ears) if (e.d > -0.3 && e.d < 0.35) drawEar(g, e, skin);
  // head
  shape(g, skin, headPath);
  g.save(); g.beginPath(); headPath(g); g.clip();
  // soft shade on the side turned away from the light (light from the camera's left)
  const sh = feat(-110, thH, 150); if (sh.d > -0.6) { g.fillStyle = 'rgba(80,30,20,0.08)'; g.beginPath(); g.ellipse(sh.x * 0.9 - 40, 20, 110, 200, 0, 0, Math.PI * 2); g.fill(); }
  // cheeks
  for (const phi of [-50, 50]) { const c = feat(phi, thH, 108); if (c.d > 0.1) { g.fillStyle = 'rgba(210,90,80,0.22)'; g.beginPath(); g.ellipse(c.x, 64, 26 * Math.max(0.35, c.d), 16, 0, 0, Math.PI * 2); g.fill(); } }
  // stubble / beard area
  if (o.stubble || o.beard) {
    const cur = headCurve((phi) => table([[0, 98], [25, 96], [55, 84], [80, 58], [95, 70], [120, 400], [180, 400]], phi), thH, 130);
    if (cur.length > 1) { g.fillStyle = o.beard ? o.beard : `rgba(70,45,35,${typeof o.stubble === 'number' ? o.stubble : 0.13})`; g.beginPath(); g.moveTo(cur[0][0], 400); cur.forEach((p) => g.lineTo(p[0], p[1])); g.lineTo(cur[cur.length - 1][0], 400); g.closePath(); g.fill(); }
  }
  // hair cap on the skull (region above the hairline, below the crown line if bald on top)
  if (H.lo) {
    const shift = (H.sweep ? -14 : 0) + (H.side || 0);
    const lo = headCurve((phi) => table(H.lo, phi + shift), thH, 132);
    if (lo.length > 1) {
      const hi = H.hi ? headCurve((phi) => table(H.hi, phi), thH, 132) : null;
      g.beginPath();
      if (hi) { hi.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); for (let i = lo.length - 1; i >= 0; i--) g.lineTo(lo[i][0], lo[i][1]); g.closePath(); }
      else { g.moveTo(lo[0][0] - 60, -300); lo.forEach((p) => g.lineTo(p[0], p[1])); g.lineTo(lo[lo.length - 1][0] + 60, -300); g.closePath(); }
      g.fillStyle = hcol; g.fill();
      // hairline ink (a band only where it has some thickness, so a bald crown gets no stray lines)
      g.lineWidth = 7; g.strokeStyle = INK;
      if (hi) {
        for (const cur of [lo, hi]) { let on = false; g.beginPath(); cur.forEach((p, i) => { const thick = lo[i] && hi[i] && lo[i][1] - hi[i][1] > 3; if (thick) { on ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); on = true; } else on = false; }); g.stroke(); }
      } else { g.beginPath(); lo.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.stroke(); }
      if (H.buzz) { g.fillStyle = 'rgba(255,255,255,0.12)'; g.beginPath(); g.ellipse(-30 + 60 * sF, -110, 60, 22, -0.3, 0, Math.PI * 2); g.fill(); }
      if (H.shine || H.combed) { g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 8; g.beginPath(); g.arc(-20 + 40 * sF, -60, 80, -2.6, -1.9); g.stroke(); }
      if (H.combed) { g.strokeStyle = shade(hcol, 0.7); g.lineWidth = 4; for (const phi of [-40, -15, 15, 40]) { const p = feat(phi, thH, 120); if (p.d < 0.2) continue; const y0 = table(H.lo, phi) - 8; g.beginPath(); g.moveTo(p.x, y0); g.quadraticCurveTo(p.x * 0.8, (y0 - 150) / 2, p.x * 0.35, -146); g.stroke(); } }
      if (H.part) { const p = feat(-(H.side || 0), thH, 128); if (p.d > 0.15) { g.strokeStyle = shade(hcol, 0.55); g.lineWidth = 6; g.beginPath(); g.moveTo(p.x, -148); g.lineTo(p.x, -112 + (H.side ? 4 : 0)); g.stroke(); } }
      if (H.strands) { g.strokeStyle = shade(hcol, 0.62); g.lineWidth = 5; for (const phi of [-60, -35, -14, 14, 35, 60, 120, 150, 180, 210, 240]) { const p = feat(phi, thH, 126); if (p.d < 0.1) continue; const y0 = Math.min(150, table(H.lo, phi + shift)); g.beginPath(); g.moveTo(p.x * 0.7, -130); g.quadraticCurveTo(p.x * 1.02, (y0 - 130) / 2, p.x, y0 - 12); g.stroke(); } }
      if (H.cloud) { g.strokeStyle = shade(hcol, 0.6); g.lineWidth = 5; for (const [phi, y] of [[-50, -100], [-10, -124], [30, -108], [70, -60], [-80, -50], [130, -40], [170, -20], [210, -50]]) { const p = feat(phi, thH, 110); if (p.d < 0.15 || y > table(H.lo, phi) - 14) continue; g.beginPath(); g.arc(p.x, y, 11, 0.3, Math.PI * 1.4); g.stroke(); } }
    }
  }
  if (H.bald) { // shine on the bald crown
    g.fillStyle = 'rgba(255,255,255,0.28)'; g.beginPath(); g.ellipse(-26 + 50 * sF, -112, 44, 16, -0.35, 0, Math.PI * 2); g.fill();
  }
  g.restore();
  shape(g, null, headPath);
  if (bunAt && bunAt.d >= 0.25) drawBun(g, bunAt, hcol);
  // ears on the visible side
  for (const e of ears) if (e.d >= 0.35) drawEar(g, e, skin);
  if (H.tufts) drawTufts(g, thH, hcol, true);
  if (H.spikes) drawSpikes(g, thH, hcol, true);
  drawFace(g, o, E, thH, skin);
  if (o.hat) drawHat(g, o.hat, thH);
  // reaction FX
  if (o.sweat) { const dy = (o.sweat % 1) * 50, x = 132 * (sF >= 0 ? -1 : 1) * -1; shape(g, '#7cc4f0', (g) => { g.moveTo(x, -70 + dy); g.quadraticCurveTo(x + 18, -30 + dy, x, -18 + dy); g.quadraticCurveTo(x - 18, -30 + dy, x, -70 + dy); }, 6); }
  if (o.shockLines) { g.lineWidth = 9; g.strokeStyle = INK; g.lineCap = 'round'; for (let i = 0; i < 7; i++) { const a = -Math.PI * (0.15 + i * 0.117), r0 = 190, r1 = 190 + 40 * o.shockLines; g.beginPath(); g.moveTo(Math.cos(a) * r0, -10 + Math.sin(a) * r0); g.lineTo(Math.cos(a) * r1, -10 + Math.sin(a) * r1); g.stroke(); } }
  g.restore();
  if (o.mark) { const k = Math.min(1, o.markK ?? 1), s = 0.4 + 0.6 * k + Math.sin(k * Math.PI) * 0.25;
    g.save(); g.translate(CX + 150, 30); g.scale(s, s); shape(g, o.mark === '!' ? '#ffde3a' : '#ffffff', (g) => g.arc(0, 0, 62, 0, Math.PI * 2), 9);
    g.fillStyle = o.mark === '!' ? '#c42b22' : INK; g.font = 'bold 96px Arial Black, Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(o.mark, 0, 6); g.restore(); g.textBaseline = 'alphabetic'; }
}
// bumpy "cloud" outline through a closed smooth curve (curly hair)
function cloud(g, p, bump) {
  const n = p.length, at = (i) => p[(i + n) % n], pts = [];
  for (let i = 0; i < n; i++) { const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2);
    for (const t of [0, 0.5]) { const t2 = t * t, t3 = t2 * t; pts.push([0, 1].map((k) => 0.5 * ((2 * b[k]) + (-a[k] + c[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t2 + (-a[k] + 3 * b[k] - 3 * c[k] + d[k]) * t3))); } }
  const cx = pts.reduce((s, q) => s + q[0], 0) / pts.length, cy = pts.reduce((s, q) => s + q[1], 0) / pts.length;
  g.moveTo(pts[0][0], pts[0][1]);
  for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, dx = mx - cx, dy = my - cy, L = Math.hypot(dx, dy) || 1;
    g.quadraticCurveTo(mx + dx / L * bump, my + dy / L * bump, b[0], b[1]); }
  g.closePath();
}
function drawBun(g, f, col) {
  const x = f.x * 1.02, y = -104, r = 44;
  shape(g, col, (g) => g.ellipse(x, y, r * (0.75 + 0.25 * Math.abs(f.d)), r, 0, 0, Math.PI * 2));
  g.strokeStyle = shade(col, 0.62); g.lineWidth = 5; g.beginPath(); g.arc(x, y, r * 0.55, 0.6, 2.6); g.stroke(); g.beginPath(); g.arc(x, y, r * 0.55, 3.6, 5.4); g.stroke();
}
function drawEar(g, e, skin) {
  const w = 22 + 8 * Math.abs(e.d), x = e.x * (Math.abs(e.d) < 0.35 ? 1.0 : 1);
  shape(g, skin, (g) => g.ellipse(x, 40, w, 34, 0, 0, Math.PI * 2));
  if (e.d > 0.35) { g.strokeStyle = shade(skin, 0.7); g.lineWidth = 5; g.beginPath(); g.arc(x + 2, 40, 16, -1.2, 1.6); g.stroke(); }
}
function drawTufts(g, thH, col, front) {
  for (const phi of [-110, -85, 85, 110, 150, 180, 210]) {
    const p = feat(phi, thH, 128); if ((p.d >= 0.15) !== front) continue;
    const dir = Math.sign(p.x) || 1, k = 0.55 + 0.45 * Math.abs(Math.sin((phi + thH) * D2R));
    shape(g, col, (g) => { g.ellipse(p.x + dir * 10 * k, -34, 26 * k + 6, 30, 0, 0, Math.PI * 2); }, 7);
    shape(g, col, (g) => { g.ellipse(p.x + dir * 4 * k, 6, 22 * k + 6, 26, 0, 0, Math.PI * 2); }, 7);
  }
}
function drawSpikes(g, thH, col, front) {
  const H = [34, 46, 58, 52, 40, 30, 26, 22];
  [-150, -110, -70, -35, 0, 35, 70, 110, 150, 180].forEach((phi, i) => {
    const p = feat(phi, thH, 118); if ((p.d >= 0) !== front) return;
    const h = H[i % H.length] + 10, w = 20 + 8 * Math.abs(p.d), lean = 22 + p.x * 0.18;
    shape(g, col, (g) => { g.moveTo(p.x - w, -124); g.quadraticCurveTo(p.x - w * 0.2 + lean * 0.4, -124 - h * 0.6, p.x + lean, -136 - h); g.quadraticCurveTo(p.x + w * 0.5, -132, p.x + w, -122); g.closePath(); }, 8);
  });
}

// ---------- face ----------
function drawFace(g, o, E, thH, skin) {
  const sF = sinD(thH), gaze = o.gaze || [0, 0], blink = Math.max(0, Math.min(1, o.blink === true ? 1 : o.blink || 0));
  const browUp = o.browUp || 0; // emphasis: raise both brows
  // eyes
  const eyes = [-24, 24].map((phi) => ({ phi, s: Math.sign(phi), ...feat(phi, thH, 116) })).sort((a, b) => a.d - b.d);
  const ew = E.small ? 23 : 30, eh = E.small ? 30 : 36;
  for (const e of eyes) {
    if (e.d < 0.1) continue;
    const k = clamp(Math.pow(e.d / 0.9135, 0.7)), rx = ew * k, x = e.x, y = 4;
    shape(g, '#fffdf6', (g) => g.ellipse(x, y, rx, eh, 0, 0, Math.PI * 2), 8);
    // pupil: gaze in head space (x -1..1 = look left..right of the face direction, y -1..1 up..down)
    const px = x + clamp(gaze[0], -1, 1) * rx * 0.45 + sF * rx * 0.18, py = y + 6 + clamp(gaze[1], -1, 1) * eh * 0.32;
    g.save(); g.beginPath(); g.ellipse(x, y, rx, eh, 0, 0, Math.PI * 2); g.clip();
    g.fillStyle = INK; g.beginPath(); g.ellipse(px, py, (E.small ? 9 : 14) * Math.max(0.55, k), E.small ? 9 : 14, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(px - 4 * k, py - 5, 4, 0, Math.PI * 2); g.fill();
    // lids
    const lid = Math.max(E.lid, blink), low = blink > 0.5 ? 0 : E.low;
    g.fillStyle = shade(skin, 0.92);
    if (lid > 0) g.fillRect(x - rx - 2, y - eh - 2, rx * 2 + 4, (eh * 2 + 4) * lid);
    if (low > 0) g.fillRect(x - rx - 2, y + eh + 2 - (eh * 2 + 4) * low, rx * 2 + 4, (eh * 2 + 4) * low);
    g.restore();
    g.lineWidth = 8; g.strokeStyle = INK;
    if (lid > 0) { g.beginPath(); g.moveTo(x - rx + 2, y - eh + eh * 2 * lid); g.lineTo(x + rx - 2, y - eh + eh * 2 * lid); g.stroke(); }
    if (low > 0) { g.beginPath(); g.moveTo(x - rx + 4, y + eh - eh * 2 * low); g.quadraticCurveTo(x, y + eh - eh * 2 * low - 6, x + rx - 4, y + eh - eh * 2 * low); g.stroke(); }
    g.beginPath(); g.ellipse(x, y, rx, eh, 0, 0, Math.PI * 2); g.stroke();
    if (o.lashes) { g.lineWidth = 6; for (const k of [0, 1]) { const ax = x + e.s * rx * (0.55 + 0.3 * k), ay = y - eh * (0.82 - 0.3 * k); g.beginPath(); g.moveTo(ax, ay); g.lineTo(ax + e.s * 13 * k + e.s * 5, ay - 12 + 4 * k); g.stroke(); } }
    // brow: inner end toward the nose
    const b = (o.expr && EXPR[o.expr] && EXPR[o.expr].asym && e.s > 0) ? EXPR[o.expr].asym : E.brow;
    const inner = x - e.s * 34 * k, outer = x + e.s * 34 * k, by = y - 52 - browUp;
    g.beginPath(); g.moveTo(inner, by + b[0]); g.quadraticCurveTo(x, by - 16 + (b[0] + b[1]) * 0.35, outer, by + b[1]);
    g.lineWidth = 14; g.strokeStyle = o.browCol || INK; g.lineCap = 'round'; g.stroke();
  }
  // glasses
  if (o.glasses === 'shades') { // dark sunglasses: filled lenses with a glint
    const vis = eyes.filter((e) => e.d > 0.12);
    for (const e of vis) { const w = 50 * Math.max(0.15, Math.pow(e.d, 0.7));
      shape(g, '#16161c', (g) => { g.moveTo(e.x - w, -22); g.lineTo(e.x + w, -22); g.quadraticCurveTo(e.x + w + 2, 30, e.x + w * 0.4, 36); g.lineTo(e.x - w * 0.4, 36); g.quadraticCurveTo(e.x - w - 2, 30, e.x - w, -22); g.closePath(); }, 7);
      g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 5; g.beginPath(); g.moveTo(e.x - w * 0.5, -8); g.lineTo(e.x - w * 0.1, -14); g.stroke(); }
    g.strokeStyle = INK; g.lineWidth = 8;
    if (vis.length === 2) { const [a, b] = [...vis].sort((p, q) => p.x - q.x); g.beginPath(); g.moveTo(a.x + 50 * Math.pow(a.d, 0.7), -16); g.lineTo(b.x - 50 * Math.pow(b.d, 0.7), -16); g.stroke(); }
    const near = vis[vis.length - 1]; if (near && Math.abs(sF) > 0.3) { const ex = near.x - Math.sign(sF) * 50 * Math.pow(near.d, 0.7), ear = feat(sF > 0 ? -90 : 90, thH, 116); g.beginPath(); g.moveTo(ex, -16); g.lineTo(ear.x, 18); g.stroke(); }
  } else if (o.glasses) {
    const vis = eyes.filter((e) => e.d > 0.12), gc = typeof o.glasses === 'string' ? o.glasses : INK;
    g.lineWidth = 7; g.strokeStyle = gc;
    for (const e of vis) { g.beginPath(); g.ellipse(e.x, 4, 44 * Math.max(0.15, Math.pow(e.d, 0.7)), 42, 0, 0, Math.PI * 2); g.stroke(); }
    if (vis.length === 2) { const [a, b] = [...vis].sort((p, q) => p.x - q.x); g.beginPath(); g.moveTo(a.x + 44 * Math.pow(a.d, 0.7), 0); g.quadraticCurveTo((a.x + b.x) / 2, -8, b.x - 44 * Math.pow(b.d, 0.7), 0); g.stroke(); }
    const near = vis[vis.length - 1]; if (near && Math.abs(sF) > 0.3) { const ex = near.x - Math.sign(sF) * 44 * Math.pow(near.d, 0.7), ear = feat(sF > 0 ? -90 : 90, thH, 116); g.beginPath(); g.moveTo(ex, -2); g.lineTo(ear.x, 22); g.stroke(); }
  }
  // age lines: smile folds (1), plus a forehead line (2)
  if (o.lines) {
    g.strokeStyle = shade(skin, 0.68); g.lineWidth = 5; g.lineCap = 'round';
    for (const phi of [-36, 36]) { const p = feat(phi, thH, 112); if (p.d < 0.3) continue; const s = Math.sign(phi) * (sF * Math.sign(phi) >= 0 ? 1 : 1); g.beginPath(); g.moveTo(p.x - s * 2, 74); g.quadraticCurveTo(p.x + s * 10, 100, p.x + s * 4, 124); g.stroke(); }
    if (o.lines >= 2) { const a = feat(-28, thH, 120), b = feat(28, thH, 120); if (a.d > 0.2 || b.d > 0.2) { g.beginPath(); g.moveTo(a.d > 0.2 ? a.x : feat(0, thH, 120).x, -74); g.quadraticCurveTo((a.x + b.x) / 2, -82, b.d > 0.2 ? b.x : feat(0, thH, 120).x, -74); g.stroke(); } }
  }
  // nose
  const n = feat(0, thH, 124);
  if (n.d > -0.12) shape(g, shade(skin, 0.92), (g) => g.ellipse(n.x + sF * 8, 62, 22 + 8 * Math.abs(sF), 26, 0, 0, Math.PI * 2), 8);
  if (cosD(thH) < -0.05) return;
  if (o.moustache) { const m = feat(0, thH, 118), w = 62 * Math.max(0.35, Math.abs(cosD(thH))); shape(g, o.moustache, (g) => { g.moveTo(m.x - w, 100); g.quadraticCurveTo(m.x, 70, m.x + w, 100); g.quadraticCurveTo(m.x, 90, m.x - w, 100); }, 7); }
  // mouth
  const mf = feat(0, thH, 112), my = 112;
  g.save(); g.translate(mf.x, my); g.scale(Math.max(0.42, Math.abs(cosD(thH))), 1);
  drawMouth(g, o, E);
  g.restore();
}
function drawMouth(g, o, E) {
  const t = o.talk, open = typeof t === 'number' ? t : t ? t.open || 0 : 0, round = t && typeof t === 'object' ? t.round || 0 : 0;
  g.lineWidth = 9; g.strokeStyle = INK; g.lineCap = 'round';
  const smileK = E.mouth === 'smile' || E.mouth === 'grin' || E.mouth === 'opensmile' || E.mouth === 'laugh' ? 10 : E.mouth === 'frown' || E.mouth === 'worried' ? -8 : 0;
  if (open > 0.04) {
    const mw = (34 + smileK * 0.6) * (1 - 0.42 * round) + open * 6, mh = 6 + open * 26 * (1 + 0.2 * round);
    const path = (g) => { g.moveTo(-mw, 0); g.quadraticCurveTo(0, -6 - smileK * 0.3 - round * 6, mw, 0); g.quadraticCurveTo(0, mh * 2 + smileK * 0.4, -mw, 0); g.closePath(); };
    shape(g, '#5a1714', path, 8);
    g.save(); g.beginPath(); path(g); g.clip();
    if (round < 0.6) { g.fillStyle = '#fbfaf4'; g.fillRect(-mw, -8, mw * 2, 10 - round * 4); }
    g.fillStyle = '#d9616a'; g.beginPath(); g.ellipse(0, mh * 1.75 + smileK * 0.5, mw * 0.62, mh * 0.55, 0, 0, Math.PI * 2); g.fill(); g.restore();
    g.beginPath(); path(g); g.lineWidth = 8; g.strokeStyle = INK; g.stroke();
    return;
  }
  switch (E.mouth) {
    case 'o': shape(g, '#6b1f1c', (g) => g.ellipse(0, 4, 18, 22, 0, 0, Math.PI * 2), 8); break;
    case 'laugh': case 'opensmile': {
      const w = E.mouth === 'laugh' ? 62 : 46, h = E.mouth === 'laugh' ? 84 : 52;
      const p = (g) => { g.moveTo(-w, -10); g.quadraticCurveTo(0, -18, w, -10); g.quadraticCurveTo(w * 0.65, h - 2, 0, h); g.quadraticCurveTo(-w * 0.65, h - 2, -w, -10); g.closePath(); };
      shape(g, '#5a1714', p, 9); g.save(); g.beginPath(); p(g); g.clip(); g.fillStyle = '#fbfaf4'; g.fillRect(-w - 2, -22, w * 2 + 4, 24); g.fillStyle = '#d9616a'; g.beginPath(); g.ellipse(0, h - 12, w * 0.62, h * 0.3, 0, 0, Math.PI * 2); g.fill(); g.restore(); break; }
    case 'grin': shape(g, '#6b1f1c', (g) => { g.moveTo(-46, -6); g.quadraticCurveTo(0, 50, 46, -6); g.closePath(); }, 8); g.fillStyle = '#fff'; g.fillRect(-34, -4, 68, 10); break;
    case 'teeth': shape(g, '#fbfaf4', (g) => rr(g, -40, -12, 80, 26, 10), 8); g.lineWidth = 4; g.beginPath(); g.moveTo(-36, 1); g.lineTo(36, 1); g.stroke(); break;
    case 'worried': g.beginPath(); g.moveTo(-30, 6); g.quadraticCurveTo(-15, -6, 0, 4); g.quadraticCurveTo(15, 12, 30, 2); g.stroke(); break;
    case 'side': g.beginPath(); g.moveTo(-26, 4); g.quadraticCurveTo(4, 8, 30, -6); g.stroke(); break;
    case 'tight': g.beginPath(); g.moveTo(-26, 2); g.lineTo(26, 2); g.stroke(); break;
    case 'smirk': g.beginPath(); g.moveTo(-34, 0); g.quadraticCurveTo(16, 8, 34, -10); g.stroke(); break;
    default: { const c = { smile: 18, flat: 2, frown: -14 }[E.mouth] ?? 2; g.beginPath(); g.moveTo(-34, 0); g.quadraticCurveTo(0, c, 34, 0); g.stroke(); }
  }
}

// ---------- hats (rotationally simple, so they turn for free) ----------
function drawHat(g, hat, thH) {
  const style = typeof hat === 'string' ? hat : hat.style, col = hat.col || { ranger: '#b99a66', beanie: '#c0392b', cap: '#1f4fa0', service: '#2f3a2c' }[style] || '#444';
  const sF = sinD(thH), cF = cosD(thH);
  if (style === 'ranger') { // flat campaign hat with a pinched crown
    shape(g, col, (g) => g.ellipse(0, -112, 182, 30, 0, 0, Math.PI * 2));
    shape(g, shade(col, 0.95), (g) => { g.moveTo(-118, -118); g.bezierCurveTo(-110, -190, -40, -232, 0, -236); g.bezierCurveTo(40, -232, 110, -190, 118, -118); g.quadraticCurveTo(0, -100, -118, -118); g.closePath(); });
    g.fillStyle = '#5a3d22'; g.beginPath(); g.moveTo(-118, -118); g.quadraticCurveTo(0, -100, 118, -118); g.lineTo(116, -136); g.quadraticCurveTo(0, -120, -116, -136); g.closePath(); g.fill(); g.lineWidth = 6; g.strokeStyle = INK; g.stroke();
    g.lineWidth = 5; g.strokeStyle = shade(col, 0.7); for (const phi of [-45, 45, 135, 225]) { const p = feat(phi, thH, 60); if (p.d < 0) continue; g.beginPath(); g.moveTo(p.x * 0.4, -228); g.lineTo(p.x * 1.4, -150); g.stroke(); }
  } else if (style === 'beanie') {
    shape(g, col, (g) => { g.moveTo(-138, -60); g.bezierCurveTo(-140, -200, 140, -200, 138, -60); g.closePath(); });
    shape(g, shade(col, 0.85), (g) => rr(g, -142, -86, 284, 40, 18), 8);
    g.strokeStyle = shade(col, 0.7); g.lineWidth = 5; for (let phi = -180; phi < 180; phi += 24) { const p = feat(phi, thH, 130); if (p.d < 0.05) continue; g.beginPath(); g.moveTo(p.x, -82); g.lineTo(p.x, -50); g.stroke(); }
  } else if (style === 'cap' || style === 'capback') {
    const front = style === 'cap' ? 0 : 180, v = feat(front, thH, 150);
    if (v.d < 0) visor(); // visor behind the crown
    shape(g, col, (g) => { g.moveTo(-136, -84); g.bezierCurveTo(-138, -200, 138, -200, 136, -84); g.quadraticCurveTo(0, -70, -136, -84); g.closePath(); });
    const b = feat(0, thH, 0); shape(g, shade(col, 1.2), (g) => g.arc(b.x, -168, 9, 0, Math.PI * 2), 5);
    if (v.d >= 0) visor();
    function visor() { const rx = lerp(96, 70, Math.abs(sF)) , cx = v.x * (Math.abs(v.d) < 0.5 ? 1.05 : 0.9); shape(g, shade(col, 0.85), (g) => g.ellipse(cx, -80 + (front ? -10 : 0), rx, 18 + 10 * Math.abs(cF) * (v.d > 0 ? 1 : 0), 0, 0, Math.PI * 2), 8); }
  } else if (style === 'service') { // military peaked cap
    shape(g, col, (g) => { g.moveTo(-150, -150); g.quadraticCurveTo(0, -205, 150, -150); g.lineTo(122, -100); g.quadraticCurveTo(0, -88, -122, -100); g.closePath(); });
    g.fillStyle = '#1c1a17'; g.fillRect(-124, -112, 248, 16);
    const v = feat(0, thH, 140); if (v.d > -0.2) shape(g, '#141210', (g) => g.ellipse(v.x, -92, lerp(100, 62, Math.abs(sF)), 16, 0, 0, Math.PI * 2), 7);
    const e = feat(0, thH, 125); if (e.d > 0.2) shape(g, '#d9b24a', (g) => g.ellipse(e.x, -140, 16 * e.d + 4, 18, 0, 0, Math.PI * 2), 5);
  }
}

// ---------- props (drawn at the hand; info.ang = hand direction on screen) ----------
export const can = (col = '#1f4fa0', label = 'PEPSI') => (g, x, y) => {
  shape(g, col, (g) => rr(g, x - 20, y - 64, 40, 70, 8), 7);
  g.fillStyle = '#e8e6e0'; g.fillRect(x - 17, y - 60, 34, 6); g.fillStyle = '#c42b22'; g.fillRect(x - 17, y - 34, 34, 7);
  g.fillStyle = '#fff'; g.font = 'bold 13px Arial'; g.textAlign = 'center'; g.save(); g.translate(x + 2, y - 12); g.rotate(-Math.PI / 2); g.fillText(label, 0, 4); g.restore();
};
export const paper = (txt = '', w = 120, h = 80, col = '#f7f3e6') => (g, x, y) => {
  shape(g, col, (g) => rr(g, x - w / 2, y - h + 6, w, h, 6), 7);
  g.fillStyle = '#9aa0a8'; for (let i = 0; i < 3; i++) g.fillRect(x - w / 2 + 12, y - h + 22 + i * 15, w - 24 - (i % 2) * 22, 5);
  if (txt) { g.fillStyle = INK; g.font = 'bold 15px Arial'; g.textAlign = 'center'; g.fillText(txt, x, y - h + 18); }
};
export const envelope = (col = '#efe6cf') => (g, x, y) => { shape(g, col, (g) => rr(g, x - 64, y - 70, 128, 80, 6), 7); g.lineWidth = 6; g.strokeStyle = INK; g.beginPath(); g.moveTo(x - 64, y - 70); g.lineTo(x, y - 30); g.lineTo(x + 64, y - 70); g.stroke(); };
export const phone = (g, x, y) => { shape(g, '#2b2f35', (g) => rr(g, x - 14, y - 88, 28, 100, 8), 7); shape(g, '#7f8a7a', (g) => rr(g, x - 9, y - 76, 18, 26, 3), 4); };
export const calculator = (g, x, y) => { shape(g, '#3a3d42', (g) => rr(g, x - 34, y - 96, 68, 100, 8), 7); shape(g, '#a9c29a', (g) => rr(g, x - 26, y - 88, 52, 22, 3), 4); g.fillStyle = '#cfd3d8'; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) g.fillRect(x - 24 + c * 18, y - 58 + r * 18, 12, 12); };
export const pen = (g, x, y, info = {}) => { g.save(); g.translate(x, y); g.rotate((info.ang || 0) - Math.PI / 2 + 0.3); shape(g, '#1f3d7a', (g) => rr(g, -5, -10, 10, 70, 4), 5); g.restore(); };
export const gavel = (g, x, y, info = {}) => { g.save(); g.translate(x, y); g.rotate((info.ang || 0) - Math.PI / 2); shape(g, '#6b3f22', (g) => rr(g, -7, -10, 14, 100, 5), 5); shape(g, '#7a4a28', (g) => rr(g, -46, 82, 92, 40, 10), 7); g.restore(); };
