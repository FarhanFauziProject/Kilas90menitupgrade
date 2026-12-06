// Serious 2.5D rig for the cartoon cards (our own characters, Segment Zero-like look).
// A character is a simple 3D body: a box torso, a sphere head, hips and shoulders. It is turned to the camera by `yaw` and
// drawn part by part in 2D: face features, cap and hair ride on the head sphere; costume details ride on the torso's front
// and back faces; limbs are rubber hoses between projected joints (they bow when the reach is short); hands take poses;
// the mouth takes visemes for lip-sync. Draw order follows depth, so a near arm passes in front and a far one behind.
//
// Body space (design units, ~581 per metre): x = screen-right when the character faces the camera, y = up from the soles,
// z = toward the camera. yaw (deg): 0 faces the camera, +90 faces screen-right, +-180 shows the back.
// Hands and feet named L / R are the ones on screen-left / screen-right when the character faces the camera.
//
// pose (all optional): yaw, headYaw, headNod (deg, + looks down), head (deg, tilt), headX, headY, sq, lean, crouch,
//   torso (deg, upper-body tilt about the hips), hands: { L: [x, y, z], R } (upper-body space, standing height),
//   hand: { L: 'mitten'|'fist'|'point'|'thumb'|'open'|'grip', R }, handRot: { L, R } (deg),
//   feet: { L: [dx, lift, dz, roll], R } (dx sideways from the hip, dz forward along the facing), ex (preset), eyes, brows,
//   mouth (shape / viseme), talk (viseme while speaking), look: [x, y] (-1..1), blink (0..1), sweat, capLag (deg),
//   tool, toolHand ('L' | 'R'), toolAng (rad, on screen), trail: [[x, y, ang]...] (ghost copies of the tool)
import { tool as drawTool } from './cards.js';

// R7: the ink is a warm very dark brown, not black (outlines read softer next to the lit 3D world)
const INK = '#2b2125', SKIN0 = '#fbf7f0', D2R = Math.PI / 180, LW = 0.9;
let SKIN = SKIN0;   // ep-mu: per-character skin (D.skin); Ujang & Bos keep the default
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const wrap = (a) => ((((a + 180) % 360) + 360) % 360) - 180;
function inked(g, fill, lw, path) { path(); if (fill) { g.fillStyle = fill; g.fill(); } g.lineWidth = lw * LW; g.strokeStyle = INK; g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke(); }
// overhaul: stitching is a quiet texture, not a pattern that fights the silhouette (alpha and width cut to ~55 %)
function stitch(g, path, col = 'rgba(255,255,255,.55)', lw = 2.2) { const k = /rgba\(([^)]*),\s*([\d.]+)\)$/.exec(col); if (k) col = `rgba(${k[1]},${(+k[2] * 0.55).toFixed(3)})`;
  g.save(); g.setLineDash([10, 9]); g.lineWidth = Math.min(lw, 2.2); g.strokeStyle = col; path(); g.stroke(); g.restore(); }
function drop(g, x, y, s) { inked(g, '#8fd3ff', 4, () => { g.beginPath(); g.moveTo(x, y - s * 1.4); g.quadraticCurveTo(x + s, y, x, y + s * 0.7); g.quadraticCurveTo(x - s, y, x, y - s * 1.4); }); }

// ---------- projection ----------
const view = (yaw) => { const r = yaw * D2R; return { c: Math.cos(r), s: Math.sin(r), yaw }; };
const pj = (V, [x, y, z]) => [300 + x * V.c + z * V.s, 975 - y, -x * V.s + z * V.c];   // screen x, screen y, depth (+ toward the camera)
// bend point of a two-bone rubber-hose limb of length L from a to b, bowing toward the preferred screen direction pref
function bend(a, b, L, pref) { const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, bow = d < L ? Math.sqrt(L * L - d * d) / 2 : 0;
  let nx = -dy / d, ny = dx / d; if (nx * pref[0] + ny * pref[1] < 0) { nx = -nx; ny = -ny; } return [(a[0] + b[0]) / 2 + nx * bow, (a[1] + b[1]) / 2 + ny * bow]; }
// R7: an organic limb instead of a constant hose: thick at the root (shoulder, hip), thin at the wrist / ankle, a slight
// swell at the bend (muscle / cloth gathering at the elbow or knee), round ends; one ink line around the whole shape
function limbT(g, a, k, b, w0, w1, col, ink = 9) {
  const N = 20, L = [], Rr = [], at = (t) => [(1 - t) * (1 - t) * a[0] + 2 * (1 - t) * t * k[0] + t * t * b[0], (1 - t) * (1 - t) * a[1] + 2 * (1 - t) * t * k[1] + t * t * b[1]];
  const dv = (t) => [2 * (1 - t) * (k[0] - a[0]) + 2 * t * (b[0] - k[0]), 2 * (1 - t) * (k[1] - a[1]) + 2 * t * (b[1] - k[1])];
  const bendK = Math.min(1, Math.hypot(k[0] - (a[0] + b[0]) / 2, k[1] - (a[1] + b[1]) / 2) / 60);   // how bent: the swell grows with the bend
  for (let i = 0; i <= N; i++) { const t = i / N, p = at(t), d = dv(t), l = Math.hypot(d[0], d[1]) || 1, n = [-d[1] / l, d[0] / l];
    const w = ((1 - t) * w0 + t * w1) * (1 + 0.1 * bendK * Math.exp(-Math.pow((t - 0.5) / 0.16, 2))) / 2; L.push([p[0] + n[0] * w, p[1] + n[1] * w]); Rr.push([p[0] - n[0] * w, p[1] - n[1] * w]); }
  const d0 = dv(0.001), d1 = dv(0.999), a0 = Math.atan2(d0[1], d0[0]), a1 = Math.atan2(d1[1], d1[0]);
  const path = () => { g.beginPath(); L.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.arc(b[0], b[1], w1 / 2, a1 + Math.PI / 2, a1 - Math.PI / 2, true);
    for (let i = N; i >= 0; i--) g.lineTo(...Rr[i]); g.arc(a[0], a[1], w0 / 2, a0 - Math.PI / 2, a0 + Math.PI / 2, true); g.closePath(); };
  g.save(); g.lineJoin = 'round'; path(); if (ink) { g.lineWidth = ink; g.strokeStyle = INK; g.stroke(); } g.fillStyle = col; g.fill();
  // a soft shade along the underside of the limb (form, not a hard line)
  g.clip(); g.strokeStyle = 'rgba(20,20,40,.10)'; g.lineWidth = (w0 + w1) * 0.22; g.beginPath(); Rr.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); g.restore(); }
function hose(g, a, k, b, w, col, ink = 11) { for (const [lw, c] of ink ? [[w + ink, INK], [w, col]] : [[w, col]]) { g.beginPath(); g.moveTo(a[0], a[1]); g.quadraticCurveTo(k[0], k[1], b[0], b[1]); g.lineWidth = lw; g.strokeStyle = c; g.lineCap = 'round'; g.stroke(); } }

// ---------- hands: drawn at the wrist; local +x = along the forearm (fingers), +y = thumb side ----------
// gesture hands are cartoon gloves built from a few capsules (palm, fingers, thumb) under one outline: every part is stroked
// with a double-width ink line first, then all are filled, so the silhouette reads as one hand
export const HANDS = ['mitten', 'fist', 'point', 'thumb', 'open', 'grip', 'poke'];
function hand(g, kind, x, y, ang, flip, r0 = 25, side = 1) {
  if (kind === 'mitten') { inked(g, SKIN, 6, () => { g.beginPath(); g.arc(x, y, r0, 0, 7); }); g.fillStyle = 'rgba(0,0,0,.08)'; g.beginPath(); g.arc(x + 5, y + 6, r0 * 0.62, 0, 7); g.fill(); return; }
  const r = r0 * 1.32, Lc = (fn) => () => { g.save(); g.translate(x, y); g.rotate(ang); if (flip) g.scale(1, -1); g.beginPath(); fn(); g.restore(); };
  const Sc = (fn) => () => { g.save(); g.translate(x, y); g.beginPath(); fn(); g.restore(); };   // screen-aligned (a thumb that always points up)
  const cap = (x0, y0, len, w, a) => { const c = Math.cos(a), s = Math.sin(a), hw = w / 2, ex = x0 + c * len, ey = y0 + s * len;
    g.moveTo(x0 - s * hw, y0 + c * hw); g.arc(ex, ey, hw, a + Math.PI / 2, a - Math.PI / 2, true); g.arc(x0, y0, hw, a - Math.PI / 2, a + Math.PI / 2, true); g.closePath(); };
  const ell = (cx, cy, rx, ry) => g.ellipse(cx, cy, rx, ry, 0, 0, 7);
  const parts = [], lines = [];
  if (kind === 'open') {
    parts.push(Lc(() => ell(r * 0.05, 0, r * 0.74, r * 0.8)));
    const F = [[0.34, 0.2, 0.92], [0.02, 0.05, 1.04], [-0.3, -0.1, 0.96], [-0.58, -0.27, 0.76]];
    for (const [fy, fa, fl] of F) parts.push(Lc(() => cap(r * 0.36, r * fy, r * fl, r * 0.37, fa)));
    parts.push(Lc(() => cap(r * 0.02, r * 0.5, r * 0.66, r * 0.4, 1.0)));
    for (const [gy, ga] of [[0.18, 0.12], [-0.14, -0.02], [-0.44, -0.18]]) lines.push(Lc(() => { g.moveTo(r * 0.62, r * gy); g.lineTo(r * 0.62 + Math.cos(ga) * r * 0.5, r * gy + Math.sin(ga) * r * 0.5); }));
  } else if (kind === 'point' || kind === 'thumb' || kind === 'fist' || kind === 'grip' || kind === 'poke') {
    if (kind === 'thumb') { const m = side < 0 ? -1 : 1;   // thumbs-up, always upright: a tall fist, the thumb from its inner top corner, curled fingers stacked on the outer side
      parts.push(Sc(() => g.roundRect(-r * 0.62, -r * 0.48, r * 1.24, r * 1.26, r * 0.42))); parts.push(Sc(() => cap(-m * r * 0.2, -r * 0.36, r * 0.94, r * 0.5, -Math.PI / 2 - m * 0.12)));
      for (const yy of [-0.1, 0.22, 0.52]) lines.push(Sc(() => { g.moveTo(m * r * 0.04, yy * r); g.quadraticCurveTo(m * r * 0.4, yy * r - r * 0.12, m * r * 0.64, yy * r); })); }
    else parts.push(Lc(() => ell(0, 0, r * 0.84, r * 0.8)));
    // overhaul: the index finger leaves the fist from its thumb-side edge, and the thumb lies folded across the curled fingers
    // under it, so the silhouette is lopsided like a real pointing hand (a finger from the middle of the fist read as a rude gesture)
    if (kind === 'point') { parts.push(Lc(() => cap(r * 0.28, r * 0.5, r * 1.18, r * 0.42, -0.04))); lines.push(Lc(() => { g.moveTo(-r * 0.3, r * 0.5); g.quadraticCurveTo(r * 0.28, r * 0.46, r * 0.5, r * 0.14); })); }
    if (kind !== 'poke' && kind !== 'thumb') for (const yy of kind === 'point' ? [-0.02, -0.38] : [0.3, -0.06, -0.42]) lines.push(Lc(() => { g.moveTo(r * 0.38, yy * r - r * 0.15); g.quadraticCurveTo(r * 0.86, yy * r, r * 0.38, yy * r + r * 0.15); }));
  }
  g.save(); g.lineJoin = 'round'; g.lineCap = 'round'; g.strokeStyle = INK; g.lineWidth = 12 * LW; for (const p of parts) { p(); g.stroke(); }
  g.fillStyle = SKIN; for (const p of parts) { p(); g.fill(); }
  g.fillStyle = 'rgba(0,0,0,.07)'; g.beginPath(); g.ellipse(x + r * 0.1, y + r * 0.16, r * 0.5, r * 0.46, 0, 0, 7); g.fill();
  g.lineWidth = 3.2; for (const p of lines) { p(); g.stroke(); }
  if (kind === 'poke') { inked(g, SKIN, 5.5, () => { g.beginPath(); g.arc(x, y - r * 0.08, r * 0.44, 0, 7); }); inked(g, '#f3e6dc', 3, () => { g.beginPath(); g.ellipse(x, y - r * 0.2, r * 0.2, r * 0.15, 0, 0, 7); }); }
  g.restore();
}

// ---------- shoes: the toe points the way the character faces (fwd -1..1 on screen); a front view shows short, splayed shoes ----------
function shoe(g, x, y, fwd, col, roll = 0) {
  const L = 36 + 22 * Math.abs(fwd), off = 12 * fwd;
  g.save(); if (roll) { g.translate(x, y - 9); g.rotate(roll * Math.sign(fwd || 1)); g.translate(-x, -(y - 9)); }
  inked(g, col, 6, () => { g.beginPath(); g.roundRect(x - L / 2 + off, y - 22, L, 26, fwd > 0.3 ? [10, 16, 6, 6] : fwd < -0.3 ? [16, 10, 6, 6] : [14, 14, 6, 6]); });
  g.restore();
}

// ---------- head sphere: features are decals on the sphere, turned by the head's yaw and nod ----------
// H: { x, y (screen centre), R, c, s (cos / sin of the head yaw), n (nod, rad) }
function sph(H, az, el, rad = 1) { const a = az * D2R, e = el * D2R, x0 = Math.sin(a) * Math.cos(e), y0 = Math.sin(e), z0 = Math.cos(a) * Math.cos(e);
  const x1 = x0 * H.c + z0 * H.s, z1 = -x0 * H.s + z0 * H.c, y2 = y0 * Math.cos(H.n) - z1 * Math.sin(H.n), z2 = y0 * Math.sin(H.n) + z1 * Math.cos(H.n);
  return [H.x + H.R * rad * x1, H.y - H.R * rad * y2, z2]; }
// a 3D point given directly in head space (unit = R): x right, y up, z toward the camera at yaw 0
function hpt(H, x, y, z) { const x1 = x * H.c + z * H.s, z1 = -x * H.s + z * H.c, y2 = y * Math.cos(H.n) - z1 * Math.sin(H.n), z2 = y * Math.sin(H.n) + z1 * Math.cos(H.n);
  return [H.x + H.R * x1, H.y - H.R * y2, z2]; }
// the face is one group that slides across the head as it turns (a cartoon turn): the eyes keep their spacing and the
// features never pile up against the rim; past ~60 deg the far eye goes behind the nose. Heights come from the head's nod.
const faceX = (H, front = 0) => { const a = Math.abs(H.s); return H.R * H.s * (0.75 - 0.15 * a + front * 0.25 * a * a * a); };   // front: the mouth reaches the profile edge
function decal(g, H, az, el, draw) { const a = Math.abs(H.s), far = az !== 0 && Math.sign(az) === -Math.sign(H.s);
  if (Math.abs(H.yaw) > 98 || (far && Math.abs(H.yaw) > 62)) return;
  const y = sph({ x: H.x, y: H.y, R: H.R, c: 1, s: 0, n: H.n }, az, el)[1], x = H.x + faceX(H, az === 0 ? 1 : 0) + H.R * Math.sin(az * D2R) * Math.cos(el * D2R) * (1 - 0.22 * a) * (far ? 1 - 0.3 * a : 1);
  g.save(); g.translate(x, y); g.scale(1 - 0.18 * a, 1); draw(g, 1); g.restore(); }
// an ear on the side of the head that turns toward us (fills the back of a three-quarter head); hair or a cap band covers its top
function ear(g, H) { if (Math.abs(H.s) < 0.2 || Math.abs(H.yaw) > 100) return; const sd = -Math.sign(H.s), x = H.x + sd * H.R * H.c * 0.98, y = sph({ x: H.x, y: H.y, R: H.R, c: 1, s: 0, n: H.n }, 0, -4)[1];
  const rx = H.R * (0.07 + 0.08 * Math.abs(H.s)), ry = H.R * 0.21;
  inked(g, SKIN, 5.5, () => { g.beginPath(); g.ellipse(x, y, rx, ry, sd * 0.12, 0, 7); });
  g.strokeStyle = 'rgba(120,70,50,.55)'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.ellipse(x - sd * rx * 0.12, y, rx * 0.5, ry * 0.58, sd * 0.12, -0.5 * Math.PI, 0.6 * Math.PI, sd > 0); g.stroke(); }
// the part of the head disc above a line drawn around the sphere (cap band, hairline): el(az) in degrees; rad > 1 puffs it out
function aboveLine(g, H, elOf, rad = 1.03, dome) {
  const pts = []; for (let az = -180; az <= 180; az += 4) { const p = sph(H, az, elOf(az), rad); if (p[2] > -0.02) pts.push(p); }
  const D = dome ? { x: H.x + (dome.dx || 0) * H.R, y: H.y + (dome.dy || 0) * H.R, rx: H.R * dome.rx, ry: H.R * dome.ry } : { x: H.x, y: H.y, rx: H.R * rad, ry: H.R * rad };
  if (pts.length < 2) { g.beginPath(); g.ellipse(D.x, D.y, D.rx, D.ry, 0, 0, 7); return; }
  pts.sort((a, b) => a[0] - b[0]); const ang = (p) => Math.atan2((p[1] - D.y) / D.ry, (p[0] - D.x) / D.rx), a0 = ang(pts[pts.length - 1]), a1 = ang(pts[0]);
  g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
  let e = a1; while (e > a0) e -= 2 * Math.PI; g.ellipse(D.x, D.y, D.rx, D.ry, 0, a0, e, true); g.closePath();
}

// ---------- faces ----------
// expression presets; any of eyes / brows / mouth can be overridden in the pose, and `talk` swaps the mouth for a viseme
export const EX = {
  neutral: { eyes: 'dot', mouth: 'X' }, talk: { eyes: 'dot', brows: { tilt: 0, raise: 0.25 }, mouth: 'X' },
  happy: { eyes: 'happy', mouth: 'grin' }, laugh: { eyes: 'happy', brows: { tilt: -0.3, raise: 0.6 }, mouth: 'laugh' },
  smug: { eyes: 'half', brows: { tilt: 0, raise: 0.1, one: 0.7 }, mouth: 'smirk' }, shock: { eyes: 'wide', brows: { tilt: -0.4, raise: 1 }, mouth: 'O2' },
  effort: { eyes: 'squint', mouth: 'teeth', sweat: true }, tired: { eyes: 'half', mouth: 'flat' },
  angry: { eyes: 'angry', brows: { tilt: 1, raise: -0.2 }, mouth: 'frown' }, sad: { eyes: 'sad', brows: { tilt: -1, raise: 0.3 }, mouth: 'frown' },
  confused: { eyes: 'dot', brows: { tilt: 0.5, raise: 0.5, one: 1 }, mouth: 'wavy' }, scared: { eyes: 'wide', brows: { tilt: -1, raise: 0.8 }, mouth: 'wavy', sweat: true },
  // R7: more extreme, funnier faces
  dumbfounded: { eyes: 'tiny', brows: { tilt: -0.5, raise: 1.4 }, mouth: 'jaw' }, grimace: { eyes: 'squint', brows: { tilt: 0.8, raise: 0.1 }, mouth: 'teeth', sweat: true },
  evil: { eyes: 'half', brows: { tilt: 1.1, raise: -0.1 }, mouth: 'grin' }, bawl: { eyes: 'squint', brows: { tilt: -1, raise: 0.6 }, mouth: 'laugh', sweat: true },
};
export const VISEMES = ['X', 'A', 'E', 'I', 'O', 'U', 'M', 'F', 'L', 'S', 'K'];
function eye(g, style, d, side, look, blink) {
  const lx = (look[0] || 0) * d * 0.9, ly = (look[1] || 0) * d * 0.7, dot = (x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  g.fillStyle = INK; g.strokeStyle = INK; g.lineCap = 'round'; g.lineJoin = 'round';
  if (blink > 0.5 && style !== 'happy' && style !== 'squint') style = 'closed';
  if (style === 'closed') { g.lineWidth = 6; g.beginPath(); g.arc(0, -4, d * 1.3, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke(); }
  else if (style === 'happy') { g.lineWidth = 7; g.beginPath(); g.arc(0, 6, d * 1.5, 1.15 * Math.PI, 1.85 * Math.PI); g.stroke(); }
  else if (style === 'squint') { g.lineWidth = 7; g.beginPath(); g.moveTo(side * d * 1.6, -d * 1.5); g.lineTo(-side * d * 0.9, 0); g.lineTo(side * d * 1.6, d * 1.5); g.stroke(); }
  else if (style === 'tiny') { inked(g, '#ffffff', 5, () => { g.beginPath(); g.ellipse(0, 0, d * 2.5, d * 2.9, 0, 0, 7); }); g.fillStyle = INK; dot(lx * 1.2, ly * 1.2, d * 0.38); }
  else if (style === 'wide') { inked(g, '#ffffff', 5, () => { g.beginPath(); g.ellipse(0, 0, d * 2.1, d * 2.5, 0, 0, 7); }); g.fillStyle = INK; dot(lx * 1.2, 2 + ly * 1.4, d * 0.75); }
  else if (style === 'half' || style === 'angry' || style === 'sad') {
    const k = style === 'angry' ? -side * 0.5 : style === 'sad' ? side * 0.5 : 0, ly0 = (x) => d * (0.05 + k * x / (d * 1.7));   // the lid line
    g.save(); g.beginPath(); g.moveTo(-d * 3, ly0(-d * 3)); g.lineTo(d * 3, ly0(d * 3)); g.lineTo(d * 3, d * 4); g.lineTo(-d * 3, d * 4); g.closePath(); g.clip();   // the pupil shows only under the lid
    dot(lx, 3 + ly * 0.5, d); g.restore();
    g.lineWidth = 6; g.strokeStyle = INK; g.beginPath(); g.moveTo(-d * 1.6, d * (0.1 - k)); g.lineTo(d * 1.6, d * (0.1 + k)); g.stroke(); }
  else dot(lx, ly, d);
}
function brow(g, d, side, b, raised) { const tilt = b.tilt || 0, up = (b.raise || 0) + raised;
  g.lineWidth = 5.5; g.strokeStyle = INK; g.lineCap = 'round'; g.beginPath();
  g.moveTo(-side * d * 1.5, -d * (3.4 + up * 1.4) + tilt * d * 0.9); g.quadraticCurveTo(0, -d * (4.1 + up * 1.4), side * d * 1.7, -d * (3.5 + up * 1.4) - tilt * d * 0.5); g.stroke(); }
function mouth(g, shape, m) {
  const dark = '#3a1416', red = '#e36a6a', line = (lw = 6) => { g.lineWidth = lw; g.strokeStyle = INK; g.lineCap = 'round'; g.stroke(); };
  const hole = (rx, ry, oy = 0) => inked(g, dark, 5, () => { g.beginPath(); g.ellipse(0, oy, rx, ry, 0, 0, 7); });
  const teethTop = (rx, ry, oy = 0) => { g.save(); g.beginPath(); g.ellipse(0, oy, rx, ry, 0, 0, 7); g.clip(); g.fillStyle = '#ffffff'; g.fillRect(-rx, oy - ry, rx * 2, ry * 0.55); g.restore(); };
  const tongue = (rx, ry, oy = 0) => { g.save(); g.beginPath(); g.ellipse(0, oy, rx, ry, 0, 0, 7); g.clip(); g.fillStyle = red; g.beginPath(); g.ellipse(0, oy + ry * 0.75, rx * 0.6, ry * 0.5, 0, 0, 7); g.fill(); g.restore(); };
  switch (shape) {
    case 'A': hole(m * 0.5, m * 0.46, m * 0.1); teethTop(m * 0.5, m * 0.46, m * 0.1); tongue(m * 0.5, m * 0.46, m * 0.1); inked(g, null, 5, () => { g.beginPath(); g.ellipse(0, m * 0.1, m * 0.5, m * 0.46, 0, 0, 7); }); break;
    case 'E': hole(m * 0.62, m * 0.28, m * 0.05); teethTop(m * 0.62, m * 0.28, m * 0.05); inked(g, null, 5, () => { g.beginPath(); g.ellipse(0, m * 0.05, m * 0.62, m * 0.28, 0, 0, 7); }); break;
    case 'I': inked(g, '#ffffff', 5, () => { g.beginPath(); g.roundRect(-m * 0.55, -m * 0.12, m * 1.1, m * 0.3, m * 0.14); }); g.beginPath(); g.moveTo(-m * 0.5, m * 0.03); g.lineTo(m * 0.5, m * 0.03); line(2.5); break;
    case 'O': hole(m * 0.32, m * 0.4, m * 0.08); break;
    case 'U': hole(m * 0.2, m * 0.24, m * 0.06); inked(g, null, 4, () => { g.beginPath(); g.ellipse(0, m * 0.06, m * 0.3, m * 0.33, 0, 0, 7); }); break;
    case 'M': g.beginPath(); g.moveTo(-m * 0.38, m * 0.02); g.quadraticCurveTo(0, m * 0.1, m * 0.38, m * 0.02); line(7.5); break;
    case 'F': inked(g, '#ffffff', 4, () => { g.beginPath(); g.roundRect(-m * 0.34, -m * 0.06, m * 0.68, m * 0.16, 4); }); g.beginPath(); g.moveTo(-m * 0.4, m * 0.16); g.quadraticCurveTo(0, m * 0.32, m * 0.4, m * 0.16); line(5); break;
    case 'L': hole(m * 0.4, m * 0.3, m * 0.06); g.save(); g.beginPath(); g.ellipse(0, m * 0.06, m * 0.4, m * 0.3, 0, 0, 7); g.clip(); g.fillStyle = red; g.beginPath(); g.ellipse(0, -m * 0.16, m * 0.2, m * 0.13, 0, 0, 7); g.fill(); g.restore(); break;
    case 'S': inked(g, '#ffffff', 5, () => { g.beginPath(); g.roundRect(-m * 0.42, -m * 0.08, m * 0.84, m * 0.22, m * 0.1); }); g.beginPath(); g.moveTo(-m * 0.38, m * 0.03); g.lineTo(m * 0.38, m * 0.03); line(2.5); break;
    case 'K': hole(m * 0.42, m * 0.3, m * 0.06); tongue(m * 0.42, m * 0.3, m * 0.06); break;
    case 'grin': inked(g, dark, 5, () => { g.beginPath(); g.moveTo(-m * 0.92, -m * 0.12); g.quadraticCurveTo(0, m * 1.4, m * 0.92, -m * 0.12); g.closePath(); }); g.fillStyle = red; g.beginPath(); g.ellipse(0, m * 0.6, m * 0.36, m * 0.2, 0, 0, 7); g.fill(); break;
    case 'laugh': inked(g, dark, 5, () => { g.beginPath(); g.moveTo(-m * 1.0, -m * 0.2); g.quadraticCurveTo(0, m * 1.8, m * 1.0, -m * 0.2); g.closePath(); }); g.save(); g.beginPath(); g.moveTo(-m * 1.0, -m * 0.2); g.quadraticCurveTo(0, m * 1.8, m * 1.0, -m * 0.2); g.closePath(); g.clip();
      g.fillStyle = '#ffffff'; g.fillRect(-m, -m * 0.25, m * 2, m * 0.22); g.fillStyle = red; g.beginPath(); g.ellipse(0, m * 0.85, m * 0.45, m * 0.26, 0, 0, 7); g.fill(); g.restore(); break;
    case 'smirk': g.beginPath(); g.moveTo(-m * 0.72, m * 0.12); g.quadraticCurveTo(m * 0.18, m * 0.45, m * 0.98, -m * 0.2); line(6); break;
    case 'smile': g.beginPath(); g.moveTo(-m * 0.6, -m * 0.05); g.quadraticCurveTo(0, m * 0.5, m * 0.6, -m * 0.05); line(6); break;
    case 'frown': g.beginPath(); g.moveTo(-m * 0.5, m * 0.18); g.quadraticCurveTo(0, -m * 0.22, m * 0.5, m * 0.18); line(6); break;
    case 'flat': g.beginPath(); g.moveTo(-m * 0.5, m * 0.04); g.lineTo(m * 0.5, -m * 0.02); line(6); break;
    case 'jaw': inked(g, '#3a1416', 5, () => { g.beginPath(); g.roundRect(-m * 0.42, -m * 0.1, m * 0.84, m * 1.6, m * 0.4); }); g.save(); g.beginPath(); g.roundRect(-m * 0.42, -m * 0.1, m * 0.84, m * 1.6, m * 0.4); g.clip(); g.fillStyle = '#e36a6a'; g.beginPath(); g.ellipse(0, m * 1.3, m * 0.32, m * 0.3, 0, 0, 7); g.fill(); g.restore(); break;
    case 'O2': inked(g, dark, 5, () => { g.beginPath(); g.ellipse(0, m * 0.1, m * 0.42, m * 0.56, 0, 0, 7); }); break;
    case 'teeth': inked(g, '#ffffff', 5, () => { g.beginPath(); g.roundRect(-m, -m * 0.12, m * 2, m * 0.72, 8); }); g.beginPath(); for (let i = 1; i < 4; i++) { g.moveTo(-m + i * m * 0.5, -m * 0.12); g.lineTo(-m + i * m * 0.5, m * 0.6); } g.moveTo(-m, m * 0.24); g.lineTo(m, m * 0.24); line(3); break;
    case 'wavy': g.beginPath(); g.moveTo(-m * 0.55, m * 0.05); for (let i = 1; i <= 4; i++) g.lineTo(-m * 0.55 + i * m * 0.275, m * (i % 2 ? -0.1 : 0.12)); line(5.5); break;
    default: g.beginPath(); g.moveTo(-m * 0.52, 0); g.quadraticCurveTo(0, m * 0.24, m * 0.52, 0); line(6);   // 'X' rest
  }
}
// R8: a parametric face. s.fx = { open (eye opening 0 shut .. 0.5 dot .. 1 wide white eye .. 1.3 saucer), pupil (0.4..1.2),
// browRaise (-0.5..1.6), browTilt (-1..1), mouthOpen (0..1.2), mouthWide (0..1), smile (-1..1), squint (0..1) }.
// Every value is continuous, so a surprise grows: eyes first, brows, then the jaw drops (sz/motion.js times the parts).
function eyeP(g, d, side, look, F, blink) {
  const o = Math.max(0, (F.open ?? 0.5) * (1 - (blink || 0))), lx = (look[0] || 0) * d * 0.9, ly = (look[1] || 0) * d * 0.7, sq = F.squint || 0;
  g.fillStyle = INK; g.strokeStyle = INK; g.lineCap = 'round';
  if (o < 0.12) { g.lineWidth = 6; g.beginPath(); g.arc(0, -4 + sq * 6, d * 1.3, 0.15 * Math.PI, 0.85 * Math.PI, sq > 0.5); g.stroke(); return; }
  const w = Math.max(0, (o - 0.45) / 0.55);   // 0 = a plain dot eye, 1 = a wide white eye
  if (w > 0.02) { const rx = d * (1.0 + 1.25 * w), ry = d * (1.15 + 1.45 * w) * (1 - 0.45 * sq);
    inked(g, '#ffffff', 5 * Math.min(1, w * 3), () => { g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, 7); }); }
  const pr = d * (w > 0.02 ? 0.62 * (F.pupil ?? 1) : Math.min(1, o / 0.45)) * (1 + 0.15 * (1 - w)), squash = Math.min(1, o / 0.3);
  g.fillStyle = INK; g.beginPath(); g.ellipse(lx * (1 + 0.3 * w), ly * (1 + 0.5 * w), pr, pr * squash, 0, 0, 7); g.fill();
  // R10: an upper lid (F.lid 0..1, F.lidTilt -1..1 = inner corner down/up): half-lidded = suspicious, smug, tired, embarrassed
  const lid = Math.min(0.95, F.lid || 0); if (lid > 0.02) { const rx = w > 0.02 ? d * (1.0 + 1.25 * w) : d * 1.25, ry = w > 0.02 ? d * (1.15 + 1.45 * w) * (1 - 0.45 * sq) : d * 1.2, tl = (F.lidTilt || 0) * side;
    const yl = -ry + 2 * ry * lid; g.save(); g.beginPath(); g.ellipse(0, 0, rx + 3, ry + 3, 0, 0, 7); g.clip();
    g.fillStyle = SKIN; g.beginPath(); g.moveTo(-rx - 6, -ry - 8); g.lineTo(rx + 6, -ry - 8); g.lineTo(rx + 6, yl - tl * ry * 0.35); g.lineTo(-rx - 6, yl + tl * ry * 0.35); g.closePath(); g.fill(); g.restore();
    g.lineWidth = 5.5; g.strokeStyle = INK; g.lineCap = 'round'; g.beginPath(); g.moveTo(-rx * 0.95, yl + tl * ry * 0.33); g.lineTo(rx * 0.95, yl - tl * ry * 0.33); g.stroke(); } }
function mouthP(g, m, F) {
  if (F.skew) { g.translate(F.skew * m * 0.18, 0); g.rotate(-F.skew * 0.22); }   // R10: a lopsided smirk / grimace
  if (F.teeth > 0.05) { const x = m * (0.35 + 0.65 * (F.mouthWide ?? 0.7)), h = m * (0.22 + 0.25 * F.teeth), cy = -(F.smile || 0) * m * 0.15;   // R10: gritted teeth
    inked(g, '#ffffff', 5, () => { g.beginPath(); g.roundRect(-x, cy - h / 2, 2 * x, h, h * 0.45); });
    g.lineWidth = 3; g.strokeStyle = INK; g.beginPath(); g.moveTo(-x + 4, cy); g.lineTo(x - 4, cy); for (const k of [-0.5, 0, 0.5]) { g.moveTo(k * x, cy - h / 2 + 3); g.lineTo(k * x, cy + h / 2 - 3); } g.stroke(); return; }
  const op = Math.max(0, F.mouthOpen || 0), wd = 0.35 + 0.65 * (F.mouthWide ?? 0.5), sm = F.smile || 0, x = m * wd, cy = -sm * m * 0.22;
  const top = () => { g.moveTo(-x, cy); g.quadraticCurveTo(0, -op * m * 0.25 + sm * m * 0.12, x, cy); }, bot = (k) => g.quadraticCurveTo(0, op * m * 1.35 * k + sm * m * 0.55 + m * 0.06, -x, cy);
  if (op < 0.05) { g.beginPath(); g.moveTo(-x, cy); g.quadraticCurveTo(0, sm * m * 0.5 + m * 0.06, x, cy); g.lineWidth = 6; g.strokeStyle = INK; g.lineCap = 'round'; g.stroke(); return; }
  const shape = () => { g.beginPath(); top(); bot(1); g.closePath(); };
  inked(g, '#3a1416', 5, shape); g.save(); shape(); g.clip();
  g.fillStyle = '#e36a6a'; g.beginPath(); g.ellipse(0, op * m * 0.95 + sm * m * 0.3, x * 0.55, m * 0.32 * Math.min(1, op * 1.6), 0, 0, 7); g.fill();
  if (sm > 0.2) { g.fillStyle = '#ffffff'; g.fillRect(-x, cy - m * 0.4, x * 2, m * 0.4 + op * m * 0.12); }
  g.restore(); }
function face(g, H, D, s) {
  ear(g, H);
  if (s.fx) { const F = s.fx, d = H.R * 0.085, m = H.R * 0.34, E = D.face || {}, eAz = E.eyeAz ?? 20, eEl = E.eyeEl ?? 0, mEl = E.mouthEl ?? -24, look = s.look || [0, 0];
    const br = { tilt: F.browTilt || 0, raise: F.browRaise || 0 };
    for (const side of [-1, 1]) { decal(g, H, side * eAz, eEl, (gg) => eyeP(gg, d, side, look, F, s.blink || 0)); decal(g, H, side * eAz, eEl, (gg) => brow(gg, d, side, br, side === 1 ? (F.browOne || 0) : 0)); }
    if (F.blush > 0.02) for (const side of [-1, 1]) decal(g, H, side * (eAz + 12), eEl - 17, (gg) => { gg.fillStyle = `rgba(236,110,110,${(0.5 * F.blush).toFixed(3)})`; gg.beginPath(); gg.ellipse(0, 0, d * 2.6, d * 1.3, 0, 0, 7); gg.fill();
      gg.strokeStyle = `rgba(200,70,70,${(0.6 * F.blush).toFixed(3)})`; gg.lineWidth = 3; gg.beginPath(); for (const k of [-1, 0, 1]) { gg.moveTo(k * d * 1.1 - d * 0.4, d * 0.5); gg.lineTo(k * d * 1.1 + d * 0.4, -d * 0.5); } gg.stroke(); });
    if (E.mustache) decal(g, H, 0, mEl + 11, (gg) => E.mustache(gg, H.R, s));
    decal(g, H, 0, mEl - (F.mouthOpen || 0) * 4, (gg) => mouthP(gg, m, F));
    if (s.sweat) { const q = sph(H, 62, 32); if (q[2] > 0) drop(g, q[0], q[1], 16); } return; }
  const p = EX[s.ex || D.ex || 'neutral'] || EX.neutral, eyes = s.eyes || p.eyes, br = s.brows || p.brows, look = s.look || [0, 0];
  const d = H.R * 0.085, m = H.R * (s.talk ? 0.44 : 0.3), E = D.face || {}, eAz = E.eyeAz ?? 20, eEl = E.eyeEl ?? 0, mEl = E.mouthEl ?? -24;
  for (const side of [-1, 1]) {
    decal(g, H, side * eAz, eEl, (gg) => eye(gg, eyes, d, side, look, s.blink || 0));
    if (br) decal(g, H, side * eAz, eEl, (gg) => brow(gg, d, side, br, br.one && side === 1 ? br.one : 0));
  }
  if (E.mustache) decal(g, H, 0, mEl + 11, (gg) => E.mustache(gg, H.R, s));
  const mo = s.talk ? clamp(s.mouthOpen ?? 1, 0.35, 1.4) : 1;   // a talking mouth opens with the loudness of the voice
  if (!(E.mustache && (s.talk || s.mouth || p.mouth) === 'X' && E.hideRestMouth)) decal(g, H, 0, mEl, (gg) => { gg.scale(1, mo); mouth(gg, s.talk || s.mouth || p.mouth, m); });
  if (E.smudge) decal(g, H, E.smudge[0], E.smudge[1], (gg) => { gg.fillStyle = 'rgba(20,16,14,.28)'; gg.beginPath(); gg.ellipse(0, 0, H.R * 0.16, H.R * 0.09, 0.3, 0, 7); gg.fill(); });
  if (s.sweat || p.sweat) { const q = sph(H, 62, 32); if (q[2] > 0) drop(g, q[0], q[1], 16); }
}
function ball(g, H) {
  inked(g, SKIN, 7.5, () => { g.beginPath(); g.ellipse(H.x, H.y, H.R, H.R * 0.97, 0, 0, 7); });
  const gr = g.createRadialGradient(H.x - H.R * 0.35, H.y - H.R * 0.4, H.R * 0.2, H.x, H.y, H.R * 1.05); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(120,100,90,.07)');
  g.fillStyle = gr; g.beginPath(); g.ellipse(H.x, H.y, H.R - 3, H.R * 0.97 - 3, 0, 0, 7); g.fill();
}
// a small nose shows on the silhouette as the head turns away from the camera
function nose(g, H) { const turn = Math.abs(H.s); if (turn < 0.3) return; const x = H.x + H.R * H.s * (0.62 + 0.36 * turn * turn * turn), y = sph({ x: H.x, y: H.y, R: H.R, c: 1, s: 0, n: H.n }, 0, -9)[1], dir = Math.sign(H.s) * Math.sign(H.c || 1), k = clamp((turn - 0.3) / 0.5);
  const nx = x + dir * H.R * 0.12 * k; inked(g, SKIN, 5, () => { g.beginPath(); g.moveTo(x - dir * 4, y - H.R * 0.12); g.quadraticCurveTo(nx + dir * H.R * 0.06, y - H.R * 0.02, x - dir * 2, y + H.R * 0.1); }); }

// ---------- one pose -> one drawing ----------
export function drawRig(g, D, s) {
  SKIN = D.skin || SKIN0;
  const yaw = wrap(s.yaw || 0), V = view(yaw), sq = s.sq ?? 1, lean = (s.lean || 0) + (s.leanF || 0) * V.s, c = s.crouch || 0;
  g.save(); g.translate(300, 975); g.rotate(lean * D2R); g.scale(1 / Math.sqrt(sq), sq); g.translate(-300, -975);
  const fwd = Math.abs(V.s) < 0.35 ? 0 : V.s;   // which way the toes / knees point on screen (0 = toward the camera)
  // ----- legs (always behind the torso; the far leg first) -----
  const legs = ['L', 'R'].map((k) => { const sd = k === 'L' ? -1 : 1, f = (s.feet && s.feet[k]) || (D.stance && D.stance[k]) || [0, 0, 0, 0];
    const hip = pj(V, [sd * D.hipX, D.hipY - c + sd * (s.hips || 0) * 1.6, 0]), ank = pj(V, [sd * D.hipX + f[0], D.ankleY + f[1], f[2]]);
    return { k, sd, hip, ank, roll: f[3] || 0, depth: (hip[2] + ank[2]) / 2 }; }).sort((a, b) => a.depth - b.depth);
  // R8 layered rendering (2.5D): s._layer = 'back' (legs, far arm) | 'mid' (torso, neck, head) | 'front' (near arm); unset = all
  const LY = (k) => !s._layer || s._layer === k;
  // R8: sitting / squatting low (hips near the ground): the knees must bend UP, never through the floor
  const RC = s.rig === 'C';   // R9 rig C: segmented, deformable torso + correct leg occlusion + world-space hand targets
  const drawLegL = (L) => { const pref = c > 120 ? [(fwd || L.sd) * 0.5, -1] : fwd ? [fwd, 0] : [L.sd, 0.15], kn = bend(L.hip, L.ank, D.legL, pref);
    D.drawLeg(g, L.hip, kn, L.ank, L, s); shoe(g, L.ank[0], L.ank[1] + D.shoeDrop, fwd || L.sd * 0.35, D.shoeCol, L.roll); };
  // a leg whose foot comes toward the camera (sitting facing us, a kick at the lens) is in FRONT of the body
  const legFront = (L) => RC && L.ank[2] - L.hip[2] > 60;
  if (LY('back')) for (const L of legs) if (!legFront(L)) drawLegL(L);
  // ----- upper body: tilts about the hips, sinks with the crouch -----
  // R7: the upper body turns about the hips by torso + the counter-tilt of the shoulders against the hips (weight shift)
  const px = 300 + (s.hipShift || 0), py = 975 - (D.hipY - c), aC = ((s.torso || 0) - (s.shoulders ?? -(s.hips || 0) * 0.6)) * D2R;
  const SP = RC ? spineC(D, s, c, px, py, aC) : null;   // rig C: the chest rides the end of a bending spine
  const chestFrame = SP ? () => { g.translate(SP.chest[0], SP.chest[1]); g.rotate(aC); g.translate(-px, -(py - SP.dA)); } : () => { g.translate(px, py); g.rotate(aC); g.translate(-px, -py); };
  g.save(); chestFrame();
  // world-space hand targets (R9): s.handsAbs[k] = [x, y, depth] in card design units, already solved from a world point by
  // main.js; here it is brought into the current (lean, squash, chest) frame, so the hand lands exactly on the object
  const absToLocal = (p) => { const m = g.getTransform().inverse(), d = g.__base ? g.__base.transformPoint(new DOMPoint(p[0], p[1])) : new DOMPoint((p[0] + 350) * 1.6, p[1] * 1.6), q = m.transformPoint(d); return [q.x, q.y]; };
  const arms = ['L', 'R'].map((k) => { const sd = k === 'L' ? -1 : 1, t = (s.hands && s.hands[k]) || [sd * D.handX, D.handY, 8];
    const sh = pj(V, [sd * D.shoulderX, D.shoulderY - c + (s.shrug || 0) * (1 + sd * (s.shrugTilt || 0)), -6]);
    let hd = pj(V, [t[0], t[1] - c, t[2]]); const ab = s.handsAbs && s.handsAbs[k];
    if (ab) { const q = absToLocal(ab), w = s.handsAbsW?.[k] ?? 1; hd = [hd[0] + (q[0] - hd[0]) * w, hd[1] + (q[1] - hd[1]) * w, hd[2] + ((ab[2] ?? hd[2]) - hd[2]) * w];
      // an arm cannot stretch: if the target is out of reach the hand stops at full reach on the line to it
      const dx = hd[0] - sh[0], dy = hd[1] - sh[1], dd = Math.hypot(dx, dy), mx = D.armL * 0.98; if (dd > mx) { hd = [sh[0] + dx / dd * mx, sh[1] + dy / dd * mx, hd[2]]; } }
    return { k, sd, sh, hd, depth: Math.max(sh[2], hd[2]), pose: (s.hand && s.hand[k]) || 'mitten', rot: ((s.handRot && s.handRot[k]) || 0) * D2R }; });
  // elbows: hanging or forward arms bend back and down (or out, seen from the front); a hand raised above the shoulder lifts the elbow out to the side
  const elbowPref = (A) => (A.hd[1] < A.sh[1] - 40 ? [Math.sign(A.sh[0] - 300) || A.sd, 0.15] : fwd ? [-fwd * 0.6, 0.4] : [A.sd, 0.1]);
  const drawArm = (A) => { const el = bend(A.sh, A.hd, D.armL, elbowPref(A)); D.drawArm(g, A.sh, el, A.hd, A, s); };
  const drawHand = (A) => { const el = bend(A.sh, A.hd, D.armL, elbowPref(A)), ang = Math.atan2(A.hd[1] - el[1], A.hd[0] - el[0]) + A.rot;
    const hang = s.handDir && s.handDir[A.k] !== undefined ? s.handDir[A.k] * D2R : ang;   // an explicit direction also keeps a pointing finger drawn as given
    // a tool in the fist: toolRel turns it from the forearm's line (pi/2 = carries straight on past the fist), toolAng is absolute
    if (s.tool && (s.toolHand || 'R') === A.k) { if (s.trail) s.trail.forEach(([x, y, a], i) => { g.save(); g.globalAlpha = 0.12 + 0.22 * (i + 1) / s.trail.length; drawTool(g, s.tool, [x, y], a, true); g.restore(); }); g.save(); g.translate(A.hd[0], A.hd[1]); g.scale(s.toolScale || 1, s.toolScale || 1); drawTool(g, s.tool, [0, 0], s.toolRel !== undefined ? hang + s.toolRel : (s.toolAng ?? -0.6)); g.restore(); }
    let kind = A.pose; if (kind === 'point' && !(s.handDir && s.handDir[A.k] !== undefined)) { const fl = Math.hypot(A.hd[0] - A.sh[0], A.hd[1] - A.sh[1]), dz = A.hd[2] - A.sh[2]; if (dz > 1.25 * fl) kind = 'poke'; else if (-dz > 1.25 * fl) kind = 'fist'; }
    hand(g, kind, A.hd[0], A.hd[1], hang, A.sd < 0 ? Math.cos(hang) > 0 : Math.cos(hang) < 0, D.handR, A.sd); if (D.drawWrist) D.drawWrist(g, A, hang); };
  const back = arms.filter((A) => A.depth <= 14).sort((a, b) => a.depth - b.depth), front = arms.filter((A) => A.depth > 14).sort((a, b) => a.depth - b.depth);
  if (LY('back')) for (const A of back) { drawArm(A); if (A.hd[2] < -10) drawHand(A); }
  if (LY('mid')) { if (D.drawNeck) D.drawNeck(g, V, c);
    if (!RC) drawTorso(g, D, V, s, c);
    else { g.restore(); drawTorsoC(g, D, V, s, c, SP); g.save(); chestFrame(); } }
  if (RC && LY('back')) { g.restore(); for (const L of legs) if (legFront(L)) drawLegL(L); g.save(); chestFrame(); }
  // ----- head: tilts about the neck; turns by yaw + headYaw -----
  const hy = wrap(yaw + (s.headYaw || 0)), HV = view(hy), hx = 300 + (s.headX || 0), hyy = 975 - (D.headY - c) + (s.headY || 0) + (s.shrug || 0) * 0.35;
  const H = { x: hx, y: hyy, R: D.R, c: HV.c, s: HV.s, n: (s.headNod || 0) * D2R, yaw: hy };
  g.save(); const ny = hyy + D.R; g.translate(hx, ny); g.rotate((s.head || 0) * D2R); g.translate(-hx, -ny);
  if (LY('mid')) {
  if (D.drawHeadBack) D.drawHeadBack(g, H, s);
  ball(g, H);
  if (Math.abs(hy) < 100) { g.save(); g.beginPath(); g.ellipse(H.x, H.y, H.R - 2, H.R * 0.97 - 2, 0, 0, 7); g.clip(); face(g, H, D, s); g.restore(); if (D.nose) nose(g, H); }
  if (D.drawHeadFront) D.drawHeadFront(g, H, s);
  }
  g.restore();
  if (LY('mid')) for (const A of back) if (A.hd[2] >= -10) drawHand(A);
  if (LY('front')) for (const A of front) { drawArm(A); drawHand(A); }
  g.restore(); g.restore();
}
// ---------- R9 rig C: the torso as pelvis + abdomen + chest on a bending spine ----------
// The standing torso outline is sampled to a polygon and every vertex is moved by a bend deformer: below the hips it turns
// with the pelvis (aP, from the hip hike), above the abdomen with the chest (aC, the same frame the arms and head hang in),
// and in between the angle blends smoothly, plus an optional sideways bow of the spine (s.spine, design units) for a strong
// line of action. The jacket details are drawn in three bands (pelvis / abdomen / chest), each in its own segment frame,
// clipped to the bent outline, so belt, pockets and collar ride their own body part.
function torsoOutline(D, V, c) {
  const T = D.torso, Wp = T.W * Math.abs(V.c) + T.Dp * Math.abs(V.s), top = 975 - (T.y1 - c), bot = 975 - (T.y0 - c), tw = T.taper || 6;
  const w = Wp / 2, rS = Math.min(52, Wp * 0.27), hh = bot - top, wst = T.waist ?? 8, hem = w + tw, P = [];
  const q = (a, b, k, n) => { for (let i = 1; i <= n; i++) { const t = i / n, u = 1 - t; P.push([u * u * a[0] + 2 * u * t * b[0] + t * t * k[0], u * u * a[1] + 2 * u * t * b[1] + t * t * k[1]]); } };
  const cb = (a, b, e, k, n) => { for (let i = 1; i <= n; i++) { const t = i / n, u = 1 - t; P.push([u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * e[0] + t * t * t * k[0], u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * e[1] + t * t * t * k[1]]); } };
  let p0 = [300 - w + rS, top]; P.push(p0);
  q(p0, [300, top - 6], [300 + w - rS, top], 8); q([300 + w - rS, top], [300 + w + 2, top + 2], [300 + w + 3, top + rS], 6);
  cb([300 + w + 3, top + rS], [300 + w + 7, top + hh * 0.42], [300 + w - wst, top + hh * 0.62], [300 + hem, bot - 26], 24);
  q([300 + hem, bot - 26], [300 + hem + 1, bot + 2], [300 + hem - 30, bot + 1], 6); q([300 + hem - 30, bot + 1], [300, bot + 9], [300 - hem + 30, bot + 1], 10);
  q([300 - hem + 30, bot + 1], [300 - hem - 1, bot + 2], [300 - hem, bot - 26], 6);
  cb([300 - hem, bot - 26], [300 - w + wst, top + hh * 0.62], [300 - w - 7, top + hh * 0.42], [300 - w - 3, top + rS], 24);
  q([300 - w - 3, top + rS], [300 - w - 2, top + 2], p0, 6);
  return { P, top, bot };
}
// r9c: the torso is skinned along a spine CURVE, not rotated about one pivot: the centre line leaves the hips at the pelvis
// angle, turns smoothly through the abdomen to the chest angle (optionally bowed sideways, s.spine) and every outline point
// keeps its distance from that line (the width never swells, r9b read as a sack). Above the abdomen the mapping is exactly
// the rigid chest transform the arms, neck and head use, so nothing detaches.
function spineC(D, s, c, px, py, aC) {
  const T = D.torso, top = 975 - (T.y1 - c), Ls = Math.max(60, py - top), dP = Ls * 0.12, dA = Ls * 0.66;
  const aP = Math.max(-0.14, Math.min(0.14, -Math.atan2((s.hips || 0) * 1.6, D.hipX) * 0.3)) + (s.pelvis || 0) * D2R, bow = (s.spine || 0) * 0.6;
  // R10: cloth is not bone: the jacket below the belt only follows half the pelvis tilt and hangs (the r9 hem flared when
  // pelvis and chest opposed), and the bend is spread over a longer abdomen so the outer side never balloons
  const aH = aP * 0.45;
  const th = (d) => { if (d <= 0) return aH; if (d <= dP) return aH + (aP - aH) * (d / dP); if (d >= dA) return aC; const k = (d - dP) / (dA - dP); return aP + (aC - aP) * k * k * (3 - 2 * k); };
  const bw = (d) => (d <= dP || d >= dA ? 0 : bow * Math.sin(Math.PI * (d - dP) / (dA - dP)));
  // integrate the centre line upward from the hips in 2-unit steps
  const st = 2, C = [[px, py]]; for (let d = 0; d < dA; d += st) { const a = th(d + st / 2), q = C[C.length - 1]; C.push([q[0] + Math.sin(a) * st, q[1] - Math.cos(a) * st]); }
  const at = (d) => { if (d <= 0) return [px + Math.sin(aH) * d, py - Math.cos(aH) * d]; if (d >= dA) { const e = C[C.length - 1], k = d - (C.length - 1) * st; return [e[0] + Math.sin(aC) * k, e[1] - Math.cos(aC) * k]; }
    const i = Math.floor(d / st), f = d / st - i, a0 = C[i], a1 = C[Math.min(C.length - 1, i + 1)]; return [a0[0] + (a1[0] - a0[0]) * f, a0[1] + (a1[1] - a0[1]) * f]; };
  const chest = at(dA);
  const map = (x, y) => { const d = py - y, a = th(d), q = at(d), u = x - px + bw(d); return [q[0] + Math.cos(a) * u, q[1] + Math.sin(a) * u]; };
  // a rigid frame for a band centred at distance d (decals ride their own segment)
  const frame = (g, d) => { const q = at(d), a = th(d), b = bw(d); g.translate(q[0] + Math.cos(a) * b, q[1] + Math.sin(a) * b); g.rotate(a); g.translate(-px, -(py - d)); };
  return { map, frame, chest, dP, dA, Ls, aP, px, py };
}
function drawTorsoC(g, D, V, s, c, SP) {
  const { P } = torsoOutline(D, V, c), poly = P.map(([x, y]) => SP.map(x, y));
  const path = () => { g.beginPath(); poly.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); };
  g.fillStyle = D.torso.col; path(); g.fill();
  // bands in standing coordinates, each drawn in its own segment frame and clipped to the bent outline
  const { py, dP, dA } = SP, bands = [[py - dP * 0.5, py - dP, 2000, dP * 0.5], [py - (dP + dA) / 2, py - dA, py - dP, (dP + dA) / 2], [py - dA, -2000, py - dA, dA]];
  for (const [, y0, y1, d] of bands) { g.save(); path(); g.clip(); SP.frame(g, d); g.beginPath(); g.rect(-500, y0 - 4, 1600, y1 - y0 + 8); g.clip(); drawTorso(g, D, V, s, c, true); g.restore(); }
  g.save(); g.lineWidth = 8 * LW; g.strokeStyle = INK; g.lineJoin = 'round'; g.lineCap = 'round'; path(); g.stroke(); g.restore();
  if (D.torso.over) { g.save(); SP.frame(g, SP.dA); g.translate(300 + (D.torso.Dp / 2) * V.s, c); g.scale(Math.max(0.01, V.c), 1); if (V.c > 0.06) D.torso.over(g, s); g.restore(); }
}
function drawTorso(g, D, V, s, c, innerOnly = false) {
  const T = D.torso, Wp = T.W * Math.abs(V.c) + T.Dp * Math.abs(V.s), top = 975 - (T.y1 - c), bot = 975 - (T.y0 - c), tw = T.taper || 6;
  // overhaul: a soft bean, not a board: rounded shoulders, sides that swell a little and come in at the waist, a curved hem
  const w = Wp / 2, rS = Math.min(52, Wp * 0.27), hh = bot - top, wst = T.waist ?? 8, hem = w + tw;
  const body = () => { g.beginPath(); g.moveTo(300 - w + rS, top); g.quadraticCurveTo(300, top - 6, 300 + w - rS, top);
    g.quadraticCurveTo(300 + w + 2, top + 2, 300 + w + 3, top + rS);
    g.bezierCurveTo(300 + w + 7, top + hh * 0.42, 300 + w - wst, top + hh * 0.62, 300 + hem, bot - 26);
    g.quadraticCurveTo(300 + hem + 1, bot + 2, 300 + hem - 30, bot + 1); g.quadraticCurveTo(300, bot + 9, 300 - hem + 30, bot + 1);
    g.quadraticCurveTo(300 - hem - 1, bot + 2, 300 - hem, bot - 26);
    g.bezierCurveTo(300 - w + wst, top + hh * 0.62, 300 - w - 7, top + hh * 0.42, 300 - w - 3, top + rS);
    g.quadraticCurveTo(300 - w - 2, top + 2, 300 - w + rS, top); g.closePath(); };
  if (!innerOnly) inked(g, T.col, 8, body); else { g.fillStyle = T.col; body(); g.fill(); }
  g.save(); body(); g.clip();
  const sh = g.createLinearGradient(300 - Wp / 2, 0, 300 + Wp / 2, 0); sh.addColorStop(0, 'rgba(255,255,255,.04)'); sh.addColorStop(1, T.shadeLite || 'rgba(0,0,30,.07)'); g.fillStyle = sh; g.fillRect(300 - Wp / 2 - 10, top - 10, Wp + 20, bot - top + 20);
  const visSide = -Math.sign(V.s);   // the body side (+-x) facing the camera
  if (Math.abs(V.s) > 0.08) { const x0 = 300 + visSide * (T.W / 2) * V.c - (T.Dp / 2) * Math.abs(V.s), x1 = 300 + visSide * (T.W / 2) * V.c + (T.Dp / 2) * Math.abs(V.s);
    g.fillStyle = 'rgba(10,10,30,.10)'; g.fillRect(Math.min(x0, x1), top - 10, Math.abs(x1 - x0), bot - top + 20);
    if (T.side) { g.save(); g.translate((x0 + x1) / 2, c); g.scale(Math.abs(V.s), 1); T.side(g, s, visSide); g.restore(); } }
  if (V.c > 0.06) { g.save(); g.translate(300 + (T.Dp / 2) * V.s, c); g.scale(V.c, 1); T.front(g, s); g.restore(); }
  if (V.c < -0.06 && T.back) { g.save(); g.translate(300 - (T.Dp / 2) * V.s, c); g.scale(V.c, 1); T.back(g, s); g.restore(); }
  g.restore();
  if (T.over && !innerOnly) { g.save(); g.translate(300 + (T.Dp / 2) * V.s, c); g.scale(Math.max(0.01, V.c), 1); if (V.c > 0.06) T.over(g, s); g.restore(); }
}

// ---------- characters ----------
const ujangFront = (g, s) => {   // denim jacket, front face (x relative to the centre; y as drawn standing)
  stitch(g, () => { g.beginPath(); g.moveTo(0, 372); g.lineTo(0, 650); });
  stitch(g, () => { g.beginPath(); g.roundRect(-82, 372, 164, 278, 14); });
  inked(g, '#2c4268', 5, () => { g.beginPath(); g.roundRect(18, 420, 56, 50, 6); }); stitch(g, () => { g.beginPath(); g.roundRect(24, 426, 44, 38, 4); }, 'rgba(255,255,255,.5)', 2.5);
  inked(g, '#f4efe4', 4, () => { g.beginPath(); g.roundRect(-68, 418, 60, 24, 4); }); g.fillStyle = '#c0392b'; g.font = '900 15px Montserrat'; g.textAlign = 'center'; g.fillText('UJANG', -38, 436);
  g.fillStyle = 'rgba(20,16,14,.35)'; g.beginPath(); g.ellipse(48, 610, 30, 16, 0.4, 0, 7); g.fill(); g.beginPath(); g.ellipse(-68, 470, 14, 9, -0.3, 0, 7); g.fill();
  inked(g, '#2a3a5c', 6, () => { g.beginPath(); g.roundRect(-110, 536, 220, 22, 6); }); inked(g, '#d9a23a', 4, () => { g.beginPath(); g.roundRect(-14, 534, 28, 26, 5); });
};
const ujangBack = (g, s) => {   // back of the jacket: yoke seam, centre seam, belt, back pocket with the red rag
  stitch(g, () => { g.beginPath(); g.moveTo(-90, 420); g.quadraticCurveTo(0, 446, 90, 420); });
  stitch(g, () => { g.beginPath(); g.moveTo(0, 440); g.lineTo(0, 650); });
  inked(g, '#2a3a5c', 6, () => { g.beginPath(); g.roundRect(-110, 536, 220, 22, 6); });
  inked(g, '#2c4268', 5, () => { g.beginPath(); g.roundRect(-74, 574, 50, 46, 6); });
  inked(g, '#c94a3c', 4, () => { g.beginPath(); g.moveTo(-66, 572); g.lineTo(-42, 568); g.lineTo(-38, 624); g.lineTo(-60, 630); g.closePath(); });
};
const ujangSide = (g, s) => { stitch(g, () => { g.beginPath(); g.moveTo(0, 380); g.lineTo(0, 650); }); inked(g, '#2a3a5c', 6, () => { g.beginPath(); g.rect(-70, 536, 140, 22); }); };
const ujangCollar = (g, s) => inked(g, '#36507e', 6, () => { g.beginPath(); g.moveTo(-48, 352); g.lineTo(0, 392); g.lineTo(48, 352); g.lineTo(30, 344); g.lineTo(0, 370); g.lineTo(-30, 344); g.closePath(); });
// backwards red cap: the dome covers the head above a band; the brim sticks out behind-left; a stitch runs over the crown
function capBand(az) { const a = Math.abs(az); return 24 - 18 * clamp((a - 40) / 120); }
function capBrim(H, s) { const az = (-128 + (s.capLag || 0) * 0.6) * D2R, h = Math.sin(14 * D2R), u = [Math.sin(az), 0, Math.cos(az)], w = [Math.cos(az), 0, -Math.sin(az)];
  const outline = (dy) => { const pts = [];
    for (let i = 0; i <= 12; i++) { const ph = Math.PI * i / 12, r0 = 0.92, ex = 0.58 * Math.sin(ph), sp = 0.62 * Math.cos(ph); pts.push(hpt(H, u[0] * (r0 + ex) + w[0] * sp, h - 0.42 * ex - 0.5 * sp * sp + dy, u[2] * (r0 + ex) + w[2] * sp)); }
    for (let i = 12; i >= 0; i--) { const ph = Math.PI * i / 12, sp = 0.62 * Math.cos(ph); pts.push(hpt(H, u[0] * 0.8 + w[0] * sp, h - 0.5 * sp * sp + dy, u[2] * 0.8 + w[2] * sp)); }
    return pts; };
  const depth = hpt(H, u[0] * 1.2, h, u[2] * 1.2)[2]; return { top: outline(0), bot: outline(-0.1), depth }; }
function drawBrim(g, B) {   // slab: underside and rim band first (darker), the top surface over them, one ink outline around all
  const poly = (pts) => () => { g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); };
  const parts = [poly(B.bot)]; for (let i = 0; i < 12; i++) parts.push(poly([B.top[i], B.top[i + 1], B.bot[i + 1], B.bot[i]]));
  g.save(); g.lineJoin = 'round'; g.strokeStyle = INK; g.lineWidth = 11 * LW; for (const p of parts.concat([poly(B.top)])) { p(); g.stroke(); }
  g.fillStyle = '#86201a'; for (const p of parts) { p(); g.fill(); } g.fillStyle = '#b52f26'; poly(B.top)(); g.fill();
  g.lineWidth = 3; g.strokeStyle = 'rgba(28,21,23,.55)'; poly(B.top)(); g.stroke(); g.restore(); }
export const UJANG = {
  R: 112, headY: 732, hipY: 329, hipX: 38, stance: { L: [-4, 0, 24, 0], R: [4, 0, -20, 0] }, legL: 290, ankleY: 40, shoeDrop: 40, shoeCol: '#5b3a26', shoulderX: 84, shoulderY: 578, armL: 250, handX: 110, handY: 375, handR: 25, nose: true,
  face: { smudge: [34, -16] },
  torso: { W: 192, Dp: 158, y0: 313, y1: 615, col: '#36507e', waist: 12, front: ujangFront, back: ujangBack, side: ujangSide, over: ujangCollar },
  drawLeg(g, hip, kn, ank) { limbT(g, hip, kn, ank, 54, 40, '#30486f', 10); stitch(g, () => { g.beginPath(); g.moveTo(hip[0], hip[1] + 14); g.quadraticCurveTo(kn[0], kn[1], ank[0], ank[1] - 12); }, 'rgba(255,255,255,.3)', 2.2);
    inked(g, '#273c5e', 5, () => { g.beginPath(); g.roundRect(ank[0] - 25, ank[1] - 22, 50, 22, 5); }); },
  drawArm(g, sh, el, hd) { limbT(g, sh, el, hd, 34, 24, '#36507e', 9); },
  drawWrist(g, A, ang) { g.save(); g.translate(A.hd[0], A.hd[1]); g.rotate(ang); inked(g, '#2c4268', 4.5, () => { g.beginPath(); g.roundRect(-40, -16, 15, 32, 5); }); g.restore(); },
  drawNeck(g, V, c) { inked(g, SKIN, 6, () => { g.beginPath(); g.roundRect(300 - 26, 975 - (650 - c), 52, 50, 10); }); },
  drawHeadBack(g, H, s) { const B = capBrim(H, s); if (B.depth < 0) drawBrim(g, B); },
  drawHeadFront(g, H, s) {
    g.save(); g.translate(H.x, H.y - H.R * 0.5); g.rotate((s.capLag || 0) * D2R); g.translate(-H.x, -(H.y - H.R * 0.5));
    aboveLine(g, H, capBand, 1.035); g.fillStyle = '#d23b2f'; g.fill(); g.lineWidth = 7 * LW; g.strokeStyle = INK; g.lineJoin = 'round'; g.stroke();
    stitch(g, () => { g.beginPath(); for (let el = 26; el <= 90; el += 4) { const p = sph(H, 0, el, 1.035); if (p[2] < 0) continue; g.lineTo(p[0], p[1]); } }, 'rgba(255,255,255,.55)');
    const t = sph(H, 0, 90, 1.04); inked(g, '#b02e25', 4, () => { g.beginPath(); g.arc(t[0], t[1], 7, 0, 7); });
    g.restore(); const B = capBrim(H, s); if (B.depth >= 0) drawBrim(g, B);
  },
};
// boss: side-parted hair, thin moustache, cream suit, red tie, gold watch
const bosFront = (g, s) => {
  inked(g, '#ffffff', 5, () => { g.beginPath(); g.moveTo(-38, 356); g.lineTo(0, 470); g.lineTo(38, 356); g.closePath(); });
  inked(g, '#c0392b', 5, () => { g.beginPath(); g.moveTo(-8, 372); g.lineTo(8, 372); g.lineTo(14, 452); g.lineTo(0, 474); g.lineTo(-14, 452); g.closePath(); });
  inked(g, '#e9dcc0', 6, () => { g.beginPath(); g.moveTo(-44, 356); g.lineTo(0, 480); g.lineTo(-30, 520); g.lineTo(-74, 380); g.closePath(); });
  inked(g, '#e9dcc0', 6, () => { g.beginPath(); g.moveTo(44, 356); g.lineTo(0, 480); g.lineTo(30, 520); g.lineTo(74, 380); g.closePath(); });
  for (const y of [540, 600]) inked(g, '#c9a23a', 4, () => { g.beginPath(); g.arc(0, y, 9, 0, 7); });
  stitch(g, () => { g.beginPath(); g.moveTo(-86, 690); g.lineTo(86, 690); }, 'rgba(120,90,40,.55)');
  inked(g, '#d8b0a8', 4, () => { g.beginPath(); g.roundRect(30, 410, 40, 10, 3); });
  g.strokeStyle = '#e8b830'; g.lineWidth = 5; g.beginPath(); g.arc(0, 362, 34, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke();
};
const bosBack = (g, s) => { stitch(g, () => { g.beginPath(); g.moveTo(0, 380); g.lineTo(0, 700); }, 'rgba(120,90,40,.55)'); stitch(g, () => { g.beginPath(); g.moveTo(-86, 690); g.lineTo(86, 690); }, 'rgba(120,90,40,.55)');
  g.strokeStyle = 'rgba(90,70,40,.35)'; g.lineWidth = 4; g.beginPath(); g.moveTo(-60, 370); g.quadraticCurveTo(0, 392, 60, 370); g.stroke(); };
const bosSide = (g, s) => { stitch(g, () => { g.beginPath(); g.moveTo(0, 380); g.lineTo(0, 700); }, 'rgba(120,90,40,.45)'); inked(g, '#e9dcc0', 4, () => { g.beginPath(); g.roundRect(-36, 560, 72, 14, 4); }); };
function hairLine(az) { const a = Math.abs(az);
  if (a < 62) return 30 + 9 * Math.cos(az * D2R * 2.2) * (az > 0 ? 1 : 0.55) - (az < -18 && az > -44 ? 6 : 0);   // fringe swept to his left, part at -30
  if (a < 100) return 30 - 38 * (a - 62) / 38;                                                                   // temples down to the sideburns
  return -8 - 30 * clamp((a - 100) / 50); }
export const BOS = {
  R: 110, headY: 734, hipY: 285, hipX: 33, stance: { L: [-6, 0, 22, 0], R: [6, 0, -22, 0] }, legL: 252, ankleY: 38, shoeDrop: 38, shoeCol: '#1d1a1a', shoulderX: 86, shoulderY: 582, armL: 250, handX: 104, handY: 365, handR: 25, nose: true,
  face: { mouthEl: -26, mustache: (g, R, s) => { if ((s.ex || 'smug') === 'shock') return; g.fillStyle = '#1e1716'; g.beginPath(); g.moveTo(-R * 0.28, R * 0.06); g.quadraticCurveTo(0, -R * 0.07, R * 0.3, R * 0.03); g.quadraticCurveTo(0, R * 0.01, -R * 0.28, R * 0.06); g.fill(); } },
  ex: 'smug',
  torso: { W: 196, Dp: 162, y0: 263, y1: 619, col: '#e9dcc0', shade: 'rgba(60,40,10,.22)', taper: 16, waist: 22, front: bosFront, back: bosBack, side: bosSide },
  drawLeg(g, hip, kn, ank) { limbT(g, hip, kn, ank, 44, 32, '#4a3b33', 9); inked(g, '#3e3129', 4.5, () => { g.beginPath(); g.roundRect(ank[0] - 21, ank[1] - 16, 42, 16, 4); }); },
  drawArm(g, sh, el, hd) { limbT(g, sh, el, hd, 35, 25, '#e9dcc0', 9); },
  drawWrist(g, A, ang) { g.save(); g.translate(A.hd[0], A.hd[1]); g.rotate(ang); inked(g, '#ffffff', 4, () => { g.beginPath(); g.roundRect(-38, -15, 12, 30, 4); });
    if (A.k === 'L') inked(g, '#e8b830', 4, () => { g.beginPath(); g.roundRect(-48, -13, 10, 26, 3); }); g.restore(); },
  drawHeadFront(g, H, s) {
    const dome = { dx: 0.06 * H.c - 0.1 * H.s, dy: -0.1, rx: 1.06, ry: 1.12 };
    aboveLine(g, H, hairLine, 1.06, dome); g.fillStyle = '#2a1d18'; g.fill(); g.lineWidth = 6.5 * LW; g.strokeStyle = INK; g.lineJoin = 'round'; g.stroke();
    g.save(); aboveLine(g, H, hairLine, 1.06, dome); g.clip(); g.strokeStyle = 'rgba(255,255,255,.28)'; g.lineWidth = 4;
    for (const [a0, a1, el] of [[-20, 50, 62], [-60, -25, 55]]) { g.beginPath(); let started = false; for (let az = a0; az <= a1; az += 5) { const p = sph(H, az, el, 1.03); if (p[2] < 0.05) continue; started ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); started = true; } g.stroke(); }
    g.strokeStyle = '#120c0a'; g.lineWidth = 3; g.beginPath(); let st = false; for (let el = 30; el <= 80; el += 5) { const p = sph(H, -30, el, 1.04); if (p[2] < 0.05) continue; st ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); st = true; } g.stroke(); g.restore();
  },
};

// ---------- lip-sync: Indonesian spelling is phonetic, so letters map straight to mouth shapes ----------
// words: [{ w, s, e }] (seconds). returns (t) => viseme ('X' at rest)
const LET = { a: 'A', i: 'I', u: 'U', e: 'E', o: 'O', m: 'M', b: 'M', p: 'M', f: 'F', v: 'F', w: 'U', l: 'L', r: 'L', k: 'K', g: 'K', h: 'K', q: 'K', x: 'K' };
export function lipsync(words, opt = {}) {
  const keys = [], minHold = opt.minHold ?? 0.055;
  for (let i = 0; i < words.length; i++) { const W = words[i], txt = (W.w || '').toLowerCase().replace(/[^a-zéè]/g, '').replace(/ng/g, 'k').replace(/ny/g, 's');
    if (!txt) continue; const segs = [...txt].map((ch) => ({ v: LET[ch] || ('aiueoéè'.includes(ch) ? 'E' : 'S'), w: 'aiueoéè'.includes(ch) ? 2 : 1 }));
    const tot = segs.reduce((a, b) => a + b.w, 0), dur = Math.max(0.05, W.e - W.s); let t = W.s;
    for (const sg of segs) { const d = dur * sg.w / tot; if (keys.length && keys[keys.length - 1].v === sg.v) { t += d; continue; } keys.push({ t, v: sg.v }); t += d; }
    const next = words[i + 1]; if (!next || next.s - W.e > 0.12) keys.push({ t: W.e, v: 'X' }); }
  const clean = []; for (const k of keys) { if (clean.length && k.t - clean[clean.length - 1].t < minHold) { if ('AEIOU'.includes(k.v)) clean[clean.length - 1].v = k.v; continue; } clean.push({ ...k }); }
  return (t) => { let v = 'X'; for (const k of clean) { if (k.t <= t) v = k.v; else break; } return v; };
}
// a walk for the rig: feet move along the facing direction (body z), planted on the ground; hands swing against them
// dist = metres walked, stride = metres per step; returns { feet, hands, crouch, sq, torso, head, capLag, f }
export function walk3(dist, D, o = {}) {
  const stride = o.stride ?? 0.42, S = stride * 581, lift = o.lift ?? 50, end = o.end ?? Infinity, ph = Math.min(dist, end) / stride, closeFrom = end / stride - 0.5;
  const io = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2), toe = (r) => 26 * Math.sin(Math.abs(r)), feet = {};
  ['L', 'R'].forEach((k, j) => { const p = (ph + j) % 2;
    if (p < 1) { const r = p < 0.14 ? -0.32 * (1 - p / 0.14) : p > 0.7 ? 0.5 * (p - 0.7) / 0.3 : 0; feet[k] = [0, toe(r), S * (0.5 - p), r]; }
    else if (ph > closeFrom) { const q = clamp((ph - closeFrom) / 0.5), e = io(q), r = 0.5 * (1 - e); feet[k] = [0, lift * 0.55 * Math.sin(Math.PI * q) + toe(r) * (1 - q), S * (-0.5 + 0.5 * e), r]; }
    else { const q = p - 1, e = io(q), r = 0.5 - 0.82 * e; feet[k] = [0, lift * Math.sin(Math.PI * q) + toe(r) * (1 - Math.sin(Math.PI * q)), S * (-0.5 + 2 * e - q), r]; } });
  const f = ph % 1, run = ph > closeFrom ? 1 - clamp((ph - closeFrom) / 0.5) : 1, cc = Math.cos(2 * Math.PI * (f - 0.14)), arm = -Math.cos(Math.PI * (ph - 0.15)) * run;
  const hands = { L: [-D.handX + 6, D.handY + 14 * Math.abs(arm), 8 + 70 * arm], R: [D.handX - 6, D.handY + 14 * Math.abs(arm), 8 - 70 * arm] };
  return { feet, hands, crouch: 26 * cc * run, sq: 1 - 0.03 * cc * run, torso: 0, head: 3 * Math.sin(2 * Math.PI * (f - 0.3)) * run, capLag: -8 * Math.sin(2 * Math.PI * (f - 0.42)) * run, f, arm };
}

function shades(g, H) {   // sunglasses: two dark lenses on the eye line and a bridge (only when the face is toward us)
  const P = [-1, 1].map((sd) => sph(H, sd * 20, 1, 1.03)); if (P[0][2] < 0.15 && P[1][2] < 0.15) return;
  g.save(); g.lineWidth = 5; g.strokeStyle = INK; g.beginPath(); g.moveTo(P[0][0], P[0][1]); g.lineTo(P[1][0], P[1][1]); g.stroke();
  for (const p of P) { if (p[2] < 0.15) continue; g.fillStyle = '#16181d'; g.beginPath(); g.ellipse(p[0], p[1], H.R * 0.2, H.R * 0.14, 0, 0, 7); g.fill(); g.stroke();
    g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.ellipse(p[0] - H.R * 0.07, p[1] - H.R * 0.04, H.R * 0.06, H.R * 0.03, -0.5, 0, 7); g.fill(); } g.restore(); }
// ---------- ep-mu: a configurable cast on the same rig C (footballers in any kit, people in suits) ----------
// skin: any tone (D.skin); hair: 'crop' | 'buzz' | 'curly' | 'side' | 'bald'; kit = { shirt, trim, shorts, socks, boots, num, crest }
const midP = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const HAIR = {
  crop: { line: (az) => { const a = Math.abs(az); return a < 70 ? 30 + 7 * Math.cos(az * D2R * 2) : a < 105 ? 30 - 42 * (a - 70) / 35 : -12 - 26 * clamp((a - 105) / 60); }, dome: { dx: 0, dy: -0.07, rx: 1.05, ry: 1.08 } },
  buzz: { line: (az) => { const a = Math.abs(az); return a < 70 ? 36 : a < 105 ? 36 - 40 * (a - 70) / 35 : -4 - 26 * clamp((a - 105) / 60); }, dome: { dx: 0, dy: -0.03, rx: 1.02, ry: 1.03 } },
  curly: { line: (az) => { const a = Math.abs(az); return a < 70 ? 26 + 6 * Math.cos(az * D2R * 3) : a < 105 ? 26 - 40 * (a - 70) / 35 : -14 - 24 * clamp((a - 105) / 60); }, dome: { dx: 0, dy: -0.12, rx: 1.12, ry: 1.15 }, curls: true },
  side: { line: (az) => { const a = Math.abs(az); if (a < 62) return 30 + 9 * Math.cos(az * D2R * 2.2) * (az > 0 ? 1 : 0.55) - (az < -18 && az > -44 ? 6 : 0); if (a < 100) return 30 - 38 * (a - 62) / 38; return -8 - 30 * clamp((a - 100) / 50); }, dome: { dx: 0, dy: -0.1, rx: 1.06, ry: 1.12 } },
};
function hairDraw(g, H, style, col) {
  const S = HAIR[style]; if (!S) return; const dome = { ...S.dome, dx: (S.dome.dx || 0) + 0.06 * H.c - 0.1 * H.s };
  aboveLine(g, H, S.line, 1.05, dome); g.fillStyle = col; g.fill(); g.lineWidth = 6.5 * LW; g.strokeStyle = INK; g.lineJoin = 'round'; g.stroke();
  g.save(); aboveLine(g, H, S.line, 1.05, dome); g.clip();
  if (S.curls) { g.strokeStyle = 'rgba(255,255,255,.16)'; g.lineWidth = 3; for (let el = 40; el <= 90; el += 12) for (let az = -170; az <= 170; az += 17) { const p = sph(H, az + (el % 24 ? 8 : 0), el, 1.06); if (p[2] < 0.05) continue; g.beginPath(); g.arc(p[0], p[1], 7, 0.2, 2.6); g.stroke(); } }
  else { g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = 4; for (const [a0, a1, el] of [[-30, 40, 64], [-50, -10, 52]]) { g.beginPath(); let st = false; for (let az = a0; az <= a1; az += 5) { const p = sph(H, az, el, 1.04); if (p[2] < 0.05) continue; st ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); st = true; } g.stroke(); } }
  g.restore();
}
export function pemain(o = {}) {
  const K = { shirt: '#d61f26', trim: '#ffffff', shorts: '#ffffff', socks: '#1b1b1f', boots: '#141416', num: 7, crest: '#f4c430', sleeve: null, ...o.kit };
  const front = (g, st = {}) => {
    inked(g, K.trim, 5, () => { g.beginPath(); g.moveTo(-46, 350); g.lineTo(0, 408); g.lineTo(46, 350); g.lineTo(30, 344); g.lineTo(0, 382); g.lineTo(-30, 344); g.closePath(); });
    inked(g, K.crest, 4, () => { g.beginPath(); g.moveTo(30, 418); g.lineTo(64, 418); g.lineTo(64, 444); g.quadraticCurveTo(47, 462, 30, 444); g.closePath(); });
    if (o.stripes) { g.save(); g.globalAlpha = 0.18; g.fillStyle = K.trim; for (const x of [-70, -30, 10, 50]) g.fillRect(x, 400, 16, 290); g.restore(); }
    stitch(g, () => { g.beginPath(); g.moveTo(-90, 688); g.lineTo(90, 688); }, 'rgba(0,0,0,.35)');
    if (st.medal) { g.save(); g.globalAlpha = Math.min(1, st.medal); g.lineWidth = 16; g.strokeStyle = '#1f4fbf'; g.beginPath(); g.moveTo(-40, 352); g.lineTo(0, 470); g.lineTo(40, 352); g.stroke();
      inked(g, '#f2c230', 5, () => { g.beginPath(); g.arc(0, 500, 34, 0, 7); }); inked(g, '#ffe27a', 3, () => { g.beginPath(); g.arc(0, 500, 20, 0, 7); }); g.restore(); }
  };
  const back = (g) => {
    g.save(); g.font = '400 150px Anton'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 10; g.strokeStyle = INK;
    g.strokeText(String(K.num), 0, 540); g.fillStyle = K.trim; g.fillText(String(K.num), 0, 540); g.restore();
    inked(g, K.trim, 4, () => { g.beginPath(); g.moveTo(-40, 352); g.quadraticCurveTo(0, 372, 40, 352); g.lineTo(40, 344); g.quadraticCurveTo(0, 362, -40, 344); g.closePath(); });
  };
  const side = (g) => stitch(g, () => { g.beginPath(); g.moveTo(0, 380); g.lineTo(0, 690); }, 'rgba(0,0,0,.3)');
  return {
    R: 108, headY: 742, hipY: 332, hipX: 36, stance: { L: [-4, 0, 22, 0], R: [4, 0, -18, 0] }, legL: 292, ankleY: 40, shoeDrop: 36, shoeCol: K.boots,
    shoulderX: 84, shoulderY: 582, armL: 252, handX: 106, handY: 380, handR: 24, nose: true, skin: o.skin || '#f2d5bd', ex: o.ex || 'neutral',
    face: { ...(o.face || {}) },
    torso: { W: 188, Dp: 150, y0: 300, y1: 618, col: K.shirt, waist: 10, taper: 6, front, back, side },
    drawLeg(g, hip, kn, ank) {
      limbT(g, hip, kn, ank, 42, 30, SKIN, 9);
      const s0 = midP(kn, ank, 0.16); limbT(g, s0, midP(s0, ank, 0.5), ank, 40, 33, K.socks, 8);
      const a = midP(hip, kn, -0.06), b = midP(hip, kn, 0.52); limbT(g, a, midP(a, b, 0.5), b, 66, 58, K.shorts, 9);
    },
    drawArm(g, sh, el, hd) { limbT(g, sh, el, hd, 30, 22, SKIN, 9); const b = midP(sh, el, 0.62); limbT(g, midP(sh, el, -0.05), midP(sh, b, 0.5), b, 48, 42, K.sleeve || K.shirt, 9); },
    drawNeck(g, V, c) { inked(g, SKIN, 6, () => { g.beginPath(); g.roundRect(300 - 25, 975 - (650 - c), 50, 46, 10); }); },
    drawHeadFront(g, H, st = {}) { hairDraw(g, H, o.hair || 'crop', o.hairCol || '#2a1d18'); if (st.shades) shades(g, H); },
  };
}
export function jas(o = {}) {   // a person in a suit (manager, board), a coat over a tracksuit (coach), a reporter's shirt
  const C = { suit: '#232a3a', shirt: '#ffffff', tie: '#b3161c', trousers: null, shoes: '#18151a', ...o };
  const front = (g) => {
    inked(g, C.shirt, 5, () => { g.beginPath(); g.moveTo(-38, 356); g.lineTo(0, 470); g.lineTo(38, 356); g.closePath(); });
    if (C.tie) inked(g, C.tie, 5, () => { g.beginPath(); g.moveTo(-8, 372); g.lineTo(8, 372); g.lineTo(14, 452); g.lineTo(0, 474); g.lineTo(-14, 452); g.closePath(); });
    if (!C.open) for (const sd of [-1, 1]) inked(g, C.suit, 6, () => { g.beginPath(); g.moveTo(sd * 44, 356); g.lineTo(0, 480); g.lineTo(sd * 30, 520); g.lineTo(sd * 74, 380); g.closePath(); });
    if (C.badge) inked(g, C.badge, 4, () => { g.beginPath(); g.arc(-52, 430, 13, 0, 7); });
    stitch(g, () => { g.beginPath(); g.moveTo(-86, 690); g.lineTo(86, 690); }, 'rgba(0,0,0,.35)');
  };
  const back = (g) => stitch(g, () => { g.beginPath(); g.moveTo(0, 380); g.lineTo(0, 700); }, 'rgba(0,0,0,.3)');
  return {
    R: 110, headY: 736, hipY: 300, hipX: 34, stance: { L: [-6, 0, 22, 0], R: [6, 0, -22, 0] }, legL: 266, ankleY: 38, shoeDrop: 38, shoeCol: C.shoes,
    shoulderX: 86, shoulderY: 582, armL: 250, handX: 104, handY: 368, handR: 25, nose: true, skin: o.skin || '#f2d5bd', ex: o.ex || 'neutral',
    face: { ...(o.face || {}) },
    torso: { W: 198, Dp: 160, y0: 275, y1: 619, col: C.suit, shade: 'rgba(0,0,0,.18)', taper: 14, waist: 18, front, back, side: back },
    drawLeg(g, hip, kn, ank) { limbT(g, hip, kn, ank, 46, 34, C.trousers || C.suit, 9); },
    drawArm(g, sh, el, hd) { limbT(g, sh, el, hd, 36, 26, C.suit, 9); },
    drawWrist(g, A, ang) { g.save(); g.translate(A.hd[0], A.hd[1]); g.rotate(ang); inked(g, C.shirt, 4, () => { g.beginPath(); g.roundRect(-38, -15, 12, 30, 4); }); g.restore(); },
    drawNeck(g, V, c) { inked(g, SKIN, 6, () => { g.beginPath(); g.roundRect(300 - 26, 975 - (650 - c), 52, 48, 10); }); },
    drawHeadFront(g, H) { hairDraw(g, H, o.hair || 'side', o.hairCol || '#2a1d18'); if (o.glasses) { for (const sd of [-1, 1]) { const p = sph(H, sd * 20, 0, 1.02); if (p[2] < 0.1) continue; g.lineWidth = 4; g.strokeStyle = INK; g.beginPath(); g.ellipse(p[0], p[1], H.R * 0.17, H.R * 0.13, 0, 0, 7); g.stroke(); } } },
  };
}
