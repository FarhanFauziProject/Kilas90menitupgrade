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

const INK = '#1c1517', SKIN = '#fbf7f0', D2R = Math.PI / 180, LW = 0.9;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const wrap = (a) => ((((a + 180) % 360) + 360) % 360) - 180;
function inked(g, fill, lw, path) { path(); if (fill) { g.fillStyle = fill; g.fill(); } g.lineWidth = lw * LW; g.strokeStyle = INK; g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke(); }
function stitch(g, path, col = 'rgba(255,255,255,.55)', lw = 3) { g.save(); g.setLineDash([11, 8]); g.lineWidth = lw; g.strokeStyle = col; path(); g.stroke(); g.restore(); }
function drop(g, x, y, s) { inked(g, '#8fd3ff', 4, () => { g.beginPath(); g.moveTo(x, y - s * 1.4); g.quadraticCurveTo(x + s, y, x, y + s * 0.7); g.quadraticCurveTo(x - s, y, x, y - s * 1.4); }); }

// contact points: where a hand or a shoe was actually drawn (canvas pixels, after lean / squash), for props that must touch them (main.js: props with on / at)
function mark(g, s, key, x, y) { const p = g.getTransform().transformPoint(new DOMPoint(x, y)); (s._j || (s._j = {}))[key] = [p.x, p.y]; }
// ---------- projection ----------
const view = (yaw) => { const r = yaw * D2R; return { c: Math.cos(r), s: Math.sin(r), yaw }; };
const pj = (V, [x, y, z]) => [300 + x * V.c + z * V.s, 975 - y, -x * V.s + z * V.c];   // screen x, screen y, depth (+ toward the camera)
// bend point of a two-bone rubber-hose limb of length L from a to b, bowing toward the preferred screen direction pref
function bend(a, b, L, pref) { const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, bow = d < L ? Math.sqrt(L * L - d * d) / 2 : 0;
  let nx = -dy / d, ny = dx / d; if (nx * pref[0] + ny * pref[1] < 0) { nx = -nx; ny = -ny; } return [(a[0] + b[0]) / 2 + nx * bow, (a[1] + b[1]) / 2 + ny * bow]; }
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
    if (kind === 'point') { parts.push(Lc(() => cap(r * 0.3, r * 0.3, r * 1.12, r * 0.4, 0.02))); parts.push(Lc(() => cap(r * 0.0, r * 0.62, r * 0.5, r * 0.36, 0.42))); }
    if (kind !== 'poke' && kind !== 'thumb') for (const yy of kind === 'point' ? [-0.12, -0.5] : [0.3, -0.06, -0.42]) lines.push(Lc(() => { g.moveTo(r * 0.38, yy * r - r * 0.15); g.quadraticCurveTo(r * 0.86, yy * r, r * 0.38, yy * r + r * 0.15); }));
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
};
export const VISEMES = ['X', 'A', 'E', 'I', 'O', 'U', 'M', 'F', 'L', 'S', 'K'];
function eye(g, style, d, side, look, blink) {
  const lx = (look[0] || 0) * d * 0.9, ly = (look[1] || 0) * d * 0.7, dot = (x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  g.fillStyle = INK; g.strokeStyle = INK; g.lineCap = 'round'; g.lineJoin = 'round';
  if (blink > 0.5 && style !== 'happy' && style !== 'squint') style = 'closed';
  if (style === 'closed') { g.lineWidth = 6; g.beginPath(); g.arc(0, -4, d * 1.3, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke(); }
  else if (style === 'happy') { g.lineWidth = 7; g.beginPath(); g.arc(0, 6, d * 1.5, 1.15 * Math.PI, 1.85 * Math.PI); g.stroke(); }
  else if (style === 'squint') { g.lineWidth = 7; g.beginPath(); g.moveTo(side * d * 1.6, -d * 1.5); g.lineTo(-side * d * 0.9, 0); g.lineTo(side * d * 1.6, d * 1.5); g.stroke(); }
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
    case 'O2': inked(g, dark, 5, () => { g.beginPath(); g.ellipse(0, m * 0.1, m * 0.42, m * 0.56, 0, 0, 7); }); break;
    case 'teeth': inked(g, '#ffffff', 5, () => { g.beginPath(); g.roundRect(-m, -m * 0.12, m * 2, m * 0.72, 8); }); g.beginPath(); for (let i = 1; i < 4; i++) { g.moveTo(-m + i * m * 0.5, -m * 0.12); g.lineTo(-m + i * m * 0.5, m * 0.6); } g.moveTo(-m, m * 0.24); g.lineTo(m, m * 0.24); line(3); break;
    case 'wavy': g.beginPath(); g.moveTo(-m * 0.55, m * 0.05); for (let i = 1; i <= 4; i++) g.lineTo(-m * 0.55 + i * m * 0.275, m * (i % 2 ? -0.1 : 0.12)); line(5.5); break;
    default: g.beginPath(); g.moveTo(-m * 0.52, 0); g.quadraticCurveTo(0, m * 0.24, m * 0.52, 0); line(6);   // 'X' rest
  }
}
function face(g, H, D, s) {
  ear(g, H);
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
  const gr = g.createRadialGradient(H.x - H.R * 0.35, H.y - H.R * 0.4, H.R * 0.2, H.x, H.y, H.R * 1.05); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(120,100,90,.16)');
  g.fillStyle = gr; g.beginPath(); g.ellipse(H.x, H.y, H.R - 3, H.R * 0.97 - 3, 0, 0, 7); g.fill();
}
// a small nose shows on the silhouette as the head turns away from the camera
function nose(g, H) { const turn = Math.abs(H.s); if (turn < 0.3) return; const x = H.x + H.R * H.s * (0.62 + 0.36 * turn * turn * turn), y = sph({ x: H.x, y: H.y, R: H.R, c: 1, s: 0, n: H.n }, 0, -9)[1], dir = Math.sign(H.s) * Math.sign(H.c || 1), k = clamp((turn - 0.3) / 0.5);
  const nx = x + dir * H.R * 0.12 * k; inked(g, SKIN, 5, () => { g.beginPath(); g.moveTo(x - dir * 4, y - H.R * 0.12); g.quadraticCurveTo(nx + dir * H.R * 0.06, y - H.R * 0.02, x - dir * 2, y + H.R * 0.1); }); }

// ---------- one pose -> one drawing ----------
export function drawRig(g, D, s) {
  const yaw = wrap(s.yaw || 0), V = view(yaw), sq = s.sq ?? 1, lean = (s.lean || 0) + (s.leanF || 0) * V.s, c = s.crouch || 0;
  g.save(); g.translate(300, 975); g.rotate(lean * D2R); g.scale(1 / Math.sqrt(sq), sq); g.translate(-300, -975);
  const fwd = Math.abs(V.s) < 0.35 ? 0 : V.s;   // which way the toes / knees point on screen (0 = toward the camera)
  // ----- legs (always behind the torso; the far leg first) -----
  const legs = ['L', 'R'].map((k) => { const sd = k === 'L' ? -1 : 1, f = (s.feet && s.feet[k]) || (D.stance && D.stance[k]) || [0, 0, 0, 0];
    const hip = pj(V, [sd * D.hipX, D.hipY - c, 0]), ank = pj(V, [sd * D.hipX + f[0], D.ankleY + f[1], f[2]]);
    return { k, sd, hip, ank, roll: f[3] || 0, depth: (hip[2] + ank[2]) / 2 }; }).sort((a, b) => a.depth - b.depth);
  // a leg lifted high (a kick, a knee up) is drawn after the torso, so the thigh, knee, shin and boot are never hidden behind the body
  const drawLegs = (Ls) => { for (const L of Ls) { const pref = fwd ? [fwd, 0] : [L.sd, 0.15], kn = bend(L.hip, L.ank, D.legL, pref);
    D.drawLeg(g, L.hip, kn, L.ank, L, s); (D.boot || shoe)(g, L.ank[0], L.ank[1] + D.shoeDrop, fwd || L.sd * 0.35, D.shoeCol, L.roll); mark(g, s, 'foot' + L.k, L.ank[0], L.ank[1] + D.shoeDrop); } };
  const lifted = legs.filter((L) => L.hip[1] - L.ank[1] > -(D.legL * 0.62) && (s.feet && s.feet[L.k] && s.feet[L.k][1] > 160));
  drawLegs(legs.filter((L) => !lifted.includes(L)));
  // ----- upper body: tilts about the hips, sinks with the crouch -----
  const px = 300, py = 975 - (D.hipY - c); g.save(); g.translate(px, py); g.rotate((s.torso || 0) * D2R); g.translate(-px, -py);
  const arms = ['L', 'R'].map((k) => { const sd = k === 'L' ? -1 : 1, t = (s.hands && s.hands[k]) || [sd * D.handX, D.handY, 8];
    const sh = pj(V, [sd * D.shoulderX, D.shoulderY - c, -6]), hd = pj(V, [t[0], t[1] - c, t[2]]);
    return { k, sd, sh, hd, depth: Math.max(sh[2], hd[2]), pose: (s.hand && s.hand[k]) || 'mitten', rot: ((s.handRot && s.handRot[k]) || 0) * D2R }; });
  // elbows: hanging or forward arms bend back and down (or out, seen from the front); a hand raised above the shoulder lifts the elbow out to the side
  const elbowPref = (A) => (A.hd[1] < A.sh[1] - 40 ? [Math.sign(A.sh[0] - 300) || A.sd, 0.15] : fwd ? [-fwd * 0.6, 0.4] : [A.sd, 0.1]);
  const drawArm = (A) => { const el = bend(A.sh, A.hd, D.armL, elbowPref(A)); D.drawArm(g, A.sh, el, A.hd, A, s); };
  const drawHand = (A) => { const el = bend(A.sh, A.hd, D.armL, elbowPref(A)), ang = Math.atan2(A.hd[1] - el[1], A.hd[0] - el[0]) + A.rot;
    const hang = s.handDir && s.handDir[A.k] !== undefined ? s.handDir[A.k] * D2R : ang;   // an explicit direction also keeps a pointing finger drawn as given
    // a tool in the fist: toolRel turns it from the forearm's line (pi/2 = carries straight on past the fist), toolAng is absolute
    if (s.tool && (s.toolHand || 'R') === A.k) { if (s.trail) s.trail.forEach(([x, y, a], i) => { g.save(); g.globalAlpha = 0.12 + 0.22 * (i + 1) / s.trail.length; drawTool(g, s.tool, [x, y], a, true); g.restore(); }); g.save(); g.translate(A.hd[0], A.hd[1]); g.scale(s.toolScale || 1, s.toolScale || 1); drawTool(g, s.tool, [0, 0], s.toolRel !== undefined ? hang + s.toolRel : (s.toolAng ?? -0.6), false, s); g.restore(); }
    let kind = A.pose; if (kind === 'point' && !(s.handDir && s.handDir[A.k] !== undefined)) { const fl = Math.hypot(A.hd[0] - A.sh[0], A.hd[1] - A.sh[1]), dz = A.hd[2] - A.sh[2]; if (dz > 1.25 * fl) kind = 'poke'; else if (-dz > 1.25 * fl) kind = 'fist'; }
    mark(g, s, 'hand' + A.k, A.hd[0], A.hd[1]); hand(g, kind, A.hd[0], A.hd[1], hang, A.sd < 0 ? Math.cos(hang) > 0 : Math.cos(hang) < 0, D.handR, A.sd); if (D.drawWrist) D.drawWrist(g, A, hang); };
  const back = arms.filter((A) => A.depth <= 14).sort((a, b) => a.depth - b.depth), front = arms.filter((A) => A.depth > 14).sort((a, b) => a.depth - b.depth);
  for (const A of back) { drawArm(A); if (A.hd[2] < -10) drawHand(A); }
  if (D.drawNeck) D.drawNeck(g, V, c);
  drawTorso(g, D, V, s, c);
  if (lifted.length) { g.save(); g.translate(px, py); g.rotate(-(s.torso || 0) * D2R); g.translate(-px, -py); drawLegs(lifted); g.restore(); }
  // ----- head: tilts about the neck; turns by yaw + headYaw -----
  const hy = wrap(yaw + (s.headYaw || 0)), HV = view(hy), hx = 300 + (s.headX || 0), hyy = 975 - (D.headY - c) + (s.headY || 0);
  const H = { x: hx, y: hyy, R: D.R, c: HV.c, s: HV.s, n: (s.headNod || 0) * D2R, yaw: hy };
  g.save(); const ny = hyy + D.R; g.translate(hx, ny); g.rotate((s.head || 0) * D2R); g.translate(-hx, -ny);
  if (D.drawHeadBack) D.drawHeadBack(g, H, s);
  ball(g, H);
  { const E0 = D.face || {}; mark(g, s, 'mouth', H.x + faceX(H, 1), sph({ x: H.x, y: H.y, R: H.R, c: 1, s: 0, n: H.n }, 0, E0.mouthEl ?? -24)[1]); mark(g, s, 'head', H.x, H.y); }
  if (Math.abs(hy) < 100) { g.save(); g.beginPath(); g.ellipse(H.x, H.y, H.R - 2, H.R * 0.97 - 2, 0, 0, 7); g.clip(); face(g, H, D, s); g.restore(); if (D.nose) nose(g, H); }
  if (D.drawHeadFront) D.drawHeadFront(g, H, s);
  g.restore();
  for (const A of back) if (A.hd[2] >= -10) drawHand(A);
  for (const A of front) { drawArm(A); drawHand(A); }
  g.restore(); g.restore();
}
function drawTorso(g, D, V, s, c) {
  const T = D.torso, Wp = T.W * Math.abs(V.c) + T.Dp * Math.abs(V.s), top = 975 - (T.y1 - c), bot = 975 - (T.y0 - c), tw = T.taper || 6;
  const body = () => { g.beginPath(); g.moveTo(300 - Wp / 2 + 16, top); g.lineTo(300 + Wp / 2 - 16, top); g.quadraticCurveTo(300 + Wp / 2, top, 300 + Wp / 2, top + 20);
    g.lineTo(300 + Wp / 2 + tw, bot - 22); g.quadraticCurveTo(300 + Wp / 2 + tw, bot, 300 + Wp / 2 - 22, bot); g.lineTo(300 - Wp / 2 + 22, bot); g.quadraticCurveTo(300 - Wp / 2 - tw, bot, 300 - Wp / 2 - tw, bot - 22);
    g.lineTo(300 - Wp / 2, top + 20); g.quadraticCurveTo(300 - Wp / 2, top, 300 - Wp / 2 + 16, top); g.closePath(); };
  inked(g, T.col, 7.5, body);
  g.save(); body(); g.clip();
  const sh = g.createLinearGradient(300 - Wp / 2, 0, 300 + Wp / 2, 0); sh.addColorStop(0, 'rgba(255,255,255,.08)'); sh.addColorStop(1, T.shade || 'rgba(0,0,30,.22)'); g.fillStyle = sh; g.fillRect(300 - Wp / 2 - 10, top - 10, Wp + 20, bot - top + 20);
  const visSide = -Math.sign(V.s);   // the body side (+-x) facing the camera
  if (Math.abs(V.s) > 0.08) { const x0 = 300 + visSide * (T.W / 2) * V.c - (T.Dp / 2) * Math.abs(V.s), x1 = 300 + visSide * (T.W / 2) * V.c + (T.Dp / 2) * Math.abs(V.s);
    g.fillStyle = 'rgba(10,10,30,.10)'; g.fillRect(Math.min(x0, x1), top - 10, Math.abs(x1 - x0), bot - top + 20);
    if (T.side) { g.save(); g.translate((x0 + x1) / 2, c); g.scale(Math.abs(V.s), 1); T.side(g, s, visSide); g.restore(); } }
  if (V.c > 0.06) { g.save(); g.translate(300 + (T.Dp / 2) * V.s, c); g.scale(V.c, 1); T.front(g, s); g.restore(); }
  if (V.c < -0.06 && T.back) { g.save(); g.translate(300 - (T.Dp / 2) * V.s, c); g.scale(V.c, 1); T.back(g, s); g.restore(); }
  g.restore();
  if (T.over) { g.save(); g.translate(300 + (T.Dp / 2) * V.s, c); g.scale(Math.max(0.01, V.c), 1); if (V.c > 0.06) T.over(g, s); g.restore(); }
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
  torso: { W: 192, Dp: 158, y0: 313, y1: 615, col: '#36507e', front: ujangFront, back: ujangBack, side: ujangSide, over: ujangCollar },
  drawLeg(g, hip, kn, ank) { hose(g, hip, kn, ank, 46, '#30486f'); stitch(g, () => { g.beginPath(); g.moveTo(hip[0], hip[1] + 14); g.quadraticCurveTo(kn[0], kn[1], ank[0], ank[1] - 12); }, 'rgba(255,255,255,.35)', 2.5);
    inked(g, '#273c5e', 5, () => { g.beginPath(); g.roundRect(ank[0] - 25, ank[1] - 22, 50, 22, 5); }); },
  drawArm(g, sh, el, hd) { hose(g, sh, el, hd, 27, '#36507e', 10); stitch(g, () => { g.beginPath(); g.moveTo(sh[0], sh[1]); g.quadraticCurveTo(el[0], el[1], hd[0], hd[1]); }, 'rgba(255,255,255,.28)', 2.2); },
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
// the boss's red supporter scarf (s.scarf: on; s.scarfDrop 0..1: it slides down his chest and off)
const bosScarf = (g, s) => { if (!s.scarf) return; const d = (s.scarfDrop || 0) * 260; g.save(); g.globalAlpha = 1 - Math.max(0, (s.scarfDrop || 0) - 0.85) / 0.15;
  inked(g, '#c8101e', 6, () => { g.beginPath(); g.roundRect(-74, 336 + d, 148, 44, 20); }); inked(g, '#c8101e', 6, () => { g.beginPath(); g.roundRect(18, 356 + d, 46, 170 - d * 0.3, 10); });
  g.fillStyle = '#ffffff'; for (const y of [470, 500]) g.fillRect(20, y + d * 0.7, 42, 9); g.restore(); };
export const BOS = {
  R: 110, headY: 734, hipY: 285, hipX: 33, stance: { L: [-6, 0, 22, 0], R: [6, 0, -22, 0] }, legL: 252, ankleY: 38, shoeDrop: 38, shoeCol: '#1d1a1a', shoulderX: 86, shoulderY: 582, armL: 250, handX: 104, handY: 365, handR: 25, nose: true,
  face: { mouthEl: -26, mustache: (g, R, s) => { if ((s.ex || 'smug') === 'shock') return; g.fillStyle = '#1e1716'; g.beginPath(); g.moveTo(-R * 0.28, R * 0.06); g.quadraticCurveTo(0, -R * 0.07, R * 0.3, R * 0.03); g.quadraticCurveTo(0, R * 0.01, -R * 0.28, R * 0.06); g.fill(); } },
  ex: 'smug',
  torso: { W: 196, Dp: 162, y0: 263, y1: 619, col: '#e9dcc0', shade: 'rgba(60,40,10,.22)', taper: 8, front: bosFront, back: bosBack, side: bosSide, over: bosScarf },
  drawLeg(g, hip, kn, ank) { hose(g, hip, kn, ank, 38, '#4a3b33', 10); inked(g, '#3e3129', 4.5, () => { g.beginPath(); g.roundRect(ank[0] - 21, ank[1] - 16, 42, 16, 4); }); },
  drawArm(g, sh, el, hd) { hose(g, sh, el, hd, 28, '#e9dcc0', 10); },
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

// kitchen staff (generic, for the background of the MBG kitchen): white coat over a navy shirt, a blue hairnet dome, no cap
const petFront = (g, s) => { inked(g, '#0f2347', 5, () => { g.beginPath(); g.moveTo(-34, 352); g.lineTo(0, 420); g.lineTo(34, 352); g.closePath(); });
  for (const y of [470, 540, 600]) inked(g, '#d9dde2', 3, () => { g.beginPath(); g.arc(0, y, 7, 0, 7); }); inked(g, '#0f2347', 3, () => { g.beginPath(); g.roundRect(28, 430, 46, 12, 3); }); };
const petBack = (g, s) => stitch(g, () => { g.beginPath(); g.moveTo(0, 380); g.lineTo(0, 700); }, 'rgba(90,100,120,.35)');
const netLine = () => 18;
export const PETUGAS = { ...UJANG, face: {},
  torso: { ...UJANG.torso, col: '#f3f4f2', shade: 'rgba(40,60,90,.16)', front: petFront, back: petBack, side: petBack, over: null },
  drawLeg(g, hip, kn, ank) { hose(g, hip, kn, ank, 44, '#2b3442'); inked(g, '#1d1f24', 5, () => { g.beginPath(); g.roundRect(ank[0] - 25, ank[1] - 22, 50, 22, 5); }); },
  drawArm(g, sh, el, hd) { hose(g, sh, el, hd, 27, '#f3f4f2', 10); },
  drawWrist(g, A, ang) { g.save(); g.translate(A.hd[0], A.hd[1]); g.rotate(ang); inked(g, '#cfd6dd', 4, () => { g.beginPath(); g.roundRect(-38, -15, 12, 30, 4); }); g.restore(); },
  drawHeadBack() {},
  drawHeadFront(g, H, s) { aboveLine(g, H, netLine, 1.05); g.fillStyle = '#bcd7f2'; g.fill(); g.lineWidth = 6 * LW; g.strokeStyle = INK; g.lineJoin = 'round'; g.stroke();
    g.save(); aboveLine(g, H, netLine, 1.05); g.clip(); g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 2.5; for (let i = -6; i <= 6; i++) { g.beginPath(); g.moveTo(H.x + i * 22, H.y - H.R * 1.3); g.lineTo(H.x + i * 22 + 60, H.y); g.stroke(); } g.restore(); },
};
// footballers forced into hairnets (poll option C): a red home kit read as Manchester United's without the club's own artwork:
// white-trimmed collar, short sleeves with black/white cuffs, a small shield crest (a red devil's trident on a yellow-edged
// shield, our own simplified mark), white shorts, black socks with a red/white top band, black boots with a white sole.
// Three builds so the three players read apart in silhouette: #10 slim, #9 stocky, #4 tall.
const KIT = '#d3101f', KIT_D = 'rgba(70,0,0,.24)';
const pemFront = (g, s) => { const T = (s._D || {}).torso || UJANG.torso, top = 975 - T.y1, sx = T.W / 192;
  inked(g, '#1a1a1a', 4, () => { g.beginPath(); g.moveTo(-40, top - 6); g.lineTo(0, top + 40); g.lineTo(40, top - 6); g.lineTo(28, top - 12); g.lineTo(0, top + 22); g.lineTo(-28, top - 12); g.closePath(); });
  inked(g, '#ffffff', 3, () => { g.beginPath(); g.moveTo(-28, top - 8); g.lineTo(0, top + 26); g.lineTo(28, top - 8); g.lineTo(22, top - 10); g.lineTo(0, top + 16); g.lineTo(-22, top - 10); g.closePath(); });
  // crest on the left chest (screen right), number on the right chest
  const cx = 46 * sx, cy = top + 62; inked(g, '#f4c430', 4, () => { g.beginPath(); g.moveTo(cx - 19, cy - 20); g.lineTo(cx + 19, cy - 20); g.lineTo(cx + 19, cy + 4); g.quadraticCurveTo(cx + 19, cy + 22, cx, cy + 28); g.quadraticCurveTo(cx - 19, cy + 22, cx - 19, cy + 4); g.closePath(); });
  g.fillStyle = '#d3101f'; g.beginPath(); g.moveTo(cx - 14, cy - 15); g.lineTo(cx + 14, cy - 15); g.lineTo(cx + 14, cy + 3); g.quadraticCurveTo(cx + 14, cy + 17, cx, cy + 22); g.quadraticCurveTo(cx - 14, cy + 17, cx - 14, cy + 3); g.closePath(); g.fill();
  g.strokeStyle = '#1a1a1a'; g.lineWidth = 3.5; g.lineCap = 'round'; g.beginPath(); g.moveTo(cx, cy - 11); g.lineTo(cx, cy + 16); g.moveTo(cx - 8, cy - 10); g.lineTo(cx - 8, cy - 2); g.quadraticCurveTo(cx, cy + 4, cx + 8, cy - 2); g.lineTo(cx + 8, cy - 10); g.stroke();
  g.font = '900 40px Montserrat'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 6; g.strokeStyle = '#1a1a1a'; g.strokeText(String(s.num || 7), -48 * sx, top + 66); g.fillStyle = '#ffffff'; g.fillText(String(s.num || 7), -48 * sx, top + 66);
  g.fillStyle = 'rgba(0,0,0,.16)'; g.fillRect(-T.W / 2, 975 - T.y0 - 26, T.W, 26); };
const pemBack = (g, s) => { const T = (s._D || {}).torso || UJANG.torso, top = 975 - T.y1; g.scale(-1, 1); g.font = '900 120px Montserrat'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineWidth = 10; g.strokeStyle = '#1a1a1a'; g.strokeText(String(s.num || 7), 0, top + 150); g.fillStyle = '#ffffff'; g.fillText(String(s.num || 7), 0, top + 150); };
const pemSide = (g, s, sd) => { const T = (s._D || {}).torso || UJANG.torso; g.fillStyle = '#1a1a1a'; g.fillRect(-10, 975 - T.y1 + 40, 20, T.y1 - T.y0 - 60); g.fillStyle = '#ffffff'; g.fillRect(-3, 975 - T.y1 + 40, 6, T.y1 - T.y0 - 60); };
const along = (a, k, b, u) => { const v = 1 - u; return [v * v * a[0] + 2 * v * u * k[0] + u * u * b[0], v * v * a[1] + 2 * v * u * k[1] + u * u * b[1]]; };
function pemLeg(g, hip, kn, ank) {
  const p = (u) => along(hip, kn, ank, u), kp = p(0.5);
  hose(g, hip, kn, ank, 40, SKIN);                                                                // bare leg: thigh and knee in skin
  hose(g, p(0.58), p(0.79), ank, 42, '#141414', 10);                                              // sock from below the knee
  hose(g, p(0.58), p(0.62), p(0.66), 44, '#d3101f', 0); hose(g, p(0.63), p(0.645), p(0.66), 44, '#ffffff', 0);   // red / white top band
  g.strokeStyle = 'rgba(120,70,50,.45)'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.arc(kp[0], kp[1], 9, 0.2, 2.6); g.stroke();   // knee crease
  hose(g, hip, p(0.12), p(0.25), 62, '#f6f6f3', 10); }                                           // shorts leg over the thigh top
function pemBoot(g, x, y, fwd, col, roll = 0) {
  const L = 44 + 22 * Math.abs(fwd), off = 12 * fwd; g.save(); if (roll) { g.translate(x, y - 9); g.rotate(roll * Math.sign(fwd || 1)); g.translate(-x, -(y - 9)); }
  inked(g, '#111111', 6, () => { g.beginPath(); g.roundRect(x - L / 2 + off, y - 24, L, 24, fwd > 0.3 ? [8, 18, 4, 4] : fwd < -0.3 ? [18, 8, 4, 4] : [14, 14, 4, 4]); });
  g.fillStyle = '#f2f2f2'; g.fillRect(x - L / 2 + off + 4, y - 6, L - 8, 5);
  g.fillStyle = '#9a9a9a'; for (const k of [-0.3, 0, 0.3]) { g.fillRect(x + off + k * L - 3, y - 1, 6, 6); } g.restore(); }
const pemArm = (g, sh, el, hd) => { hose(g, sh, el, hd, 26, SKIN, 10); const s1 = along(sh, el, hd, 0.4), s0 = along(sh, el, hd, 0.2);
  hose(g, sh, s0, s1, 42, KIT, 12); const c0 = along(sh, el, hd, 0.33); hose(g, c0, along(sh, el, hd, 0.365), s1, 43, '#151515', 0); };   // short red sleeve, black cuff
const PEM0 = { ...PETUGAS, shoeCol: '#111', boot: pemBoot,
  torso: { ...UJANG.torso, col: KIT, shade: KIT_D, front: pemFront, back: pemBack, side: pemSide, over: null },
  drawLeg: pemLeg, drawArm: pemArm, drawWrist() {},
  drawNeck(g, V, c) { inked(g, SKIN, 6, () => { g.beginPath(); g.roundRect(300 - 24, 975 - (650 - c), 48, 50, 10); }); } };
// builds: rise = height added above the hips (and to the legs), w = torso width
const build = ({ w = 192, dp = 158, rise = 0, leg = 0, R = 112 }) => ({ ...PEM0, R, hipY: 329 + leg, legL: 290 + leg, headY: 732 + leg + rise, shoulderY: 578 + leg + rise, shoulderX: 84 + (w - 192) / 2,
  torso: { ...PEM0.torso, W: w, Dp: dp, y0: 313 + leg, y1: 615 + leg + rise } });
export const PEMAIN = build({});
export const PEMAIN_BY = { 10: build({ w: 168, dp: 140, leg: 22, rise: 6, R: 106 }), 9: build({ w: 226, dp: 176, leg: -26, rise: -8, R: 116 }), 4: build({ w: 204, dp: 164, leg: 40, rise: 18, R: 110 }) };
export function drawPemain(g, s) { const D = PEMAIN_BY[s.num] || PEMAIN; s._D = D; drawRig(g, D, s); }

// a stadium steward: hi-vis yellow vest with silver bands over a navy jacket, dark trousers, a navy beanie
const stwFront = (g, s) => { g.fillStyle = '#c9ced4'; for (const y of [520, 600]) { g.fillRect(-120, y, 240, 22); } inked(g, '#0f2347', 4, () => { g.beginPath(); g.moveTo(-30, 352); g.lineTo(0, 400); g.lineTo(30, 352); g.closePath(); });
  g.fillStyle = '#1a1a1a'; g.font = '900 34px Montserrat'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('STEWARD', 0, 466); };
const stwBack = (g, s) => { g.fillStyle = '#c9ced4'; for (const y of [520, 600]) g.fillRect(-120, y, 240, 22); g.fillStyle = '#1a1a1a'; g.font = '900 40px Montserrat'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('STEWARD', 0, 440); };
export const STEWARD = { ...PETUGAS,
  torso: { ...UJANG.torso, col: '#e4ef3a', shade: 'rgba(80,90,0,.2)', front: stwFront, back: stwBack, side: (g) => {}, over: null },
  drawLeg(g, hip, kn, ank) { hose(g, hip, kn, ank, 44, '#1f2633'); inked(g, '#111', 5, () => { g.beginPath(); g.roundRect(ank[0] - 25, ank[1] - 22, 50, 22, 5); }); },
  drawArm(g, sh, el, hd) { hose(g, sh, el, hd, 27, '#1c2a4a', 10); },
  drawWrist() {},
  drawHeadFront(g, H, s) { const el = s.capEl ?? 4; aboveLine(g, H, () => el, 1.06); g.fillStyle = '#1c2a4a'; g.fill(); g.lineWidth = 6 * LW; g.strokeStyle = INK; g.lineJoin = 'round'; g.stroke();
    g.save(); aboveLine(g, H, () => el, 1.06); g.clip(); g.strokeStyle = 'rgba(255,255,255,.14)'; g.lineWidth = 3; for (let i = -8; i <= 8; i++) { g.beginPath(); g.moveTo(H.x + i * 18, H.y - H.R * 1.3); g.lineTo(H.x + i * 18, H.y); g.stroke(); } g.restore(); },
};

// a schoolkid (S20): white shirt with a red-white badge, red shorts, short black hair (the boss's hair shape); drawn at scale ~0.75
const anakFront = (g) => { inked(g, '#c8231a', 4, () => { g.beginPath(); g.roundRect(-70, 430, 34, 22, 4); }); g.fillStyle = '#fff'; g.fillRect(-70, 441, 34, 11); };
export const ANAK = { ...PETUGAS, face: {},
  torso: { ...PETUGAS.torso, col: '#fbfbf8', shade: 'rgba(40,60,90,.14)', front: anakFront, back: (g) => {}, side: (g) => {}, over: null },
  drawLeg(g, hip, kn, ank) { hose(g, hip, kn, ank, 42, '#c8231a'); inked(g, '#1d1f24', 5, () => { g.beginPath(); g.roundRect(ank[0] - 24, ank[1] - 20, 48, 20, 5); }); },
  drawArm(g, sh, el, hd) { hose(g, sh, el, hd, 26, '#fbfbf8', 10); },
  drawWrist() {}, drawHeadFront: BOS.drawHeadFront,
};
