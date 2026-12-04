// chars.js — 3D bean characters in the Ricks Clips / Segment Zero style (built for "Laga Paling Brutal").
// Big round head (face drawn on a canvas cap), bean body with the kit painted on, very thin black stick limbs,
// small black ball hands, small dark oval shoes, bold black outlines (inverted hull). Units: metres, +z = forward.
import * as THREE from './lib/three.module.js';
import * as M from './motion.js';

export const INK = '#1c120e';
const { clamp, lerp } = M;
const D2R = Math.PI / 180;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

// ---------- proportions (from the approved concept images) ----------
export const PR = {
  headR: 0.27, headY: 1.46,                      // head centre (standing), top at ~1.73 m: big head like the concept art
  bodyBot: 0.56, bodyTop: 1.22, bodyR: 0.235,     // bean body (shirt + shorts)
  hipY: 0.62, hipX: 0.1, thigh: 0.29, shin: 0.28, ankle: 0.06,
  shY: 1.05, shX: 0.205, upper: 0.285, fore: 0.27,
  limbR: 0.014, handR: 0.047,
};
const OUT_W = 0.019;   // outline thickness (m)

// ---------- shared materials ----------
const matCache = {};
export let CLAY = false;          // layer 1: everything clay grey
export const setClay = (v) => { CLAY = v; };
const TOON = (() => { const d = new Uint8Array([210, 210, 210, 255, 232, 232, 232, 255, 247, 247, 247, 255, 255, 255, 255, 255]); const t = new THREE.DataTexture(d, 4, 1); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
export const toon = (o = {}) => new THREE.MeshPhysicalMaterial({roughness: 0.46, metalness: 0, clearcoat: 0.28, clearcoatRoughness: 0.48, ...o});
const std = (color, o = {}) => { const k = color + JSON.stringify(o); if (!matCache[k]) matCache[k] = toon({color,...o}); return matCache[k]; };
const inkMat = new THREE.MeshBasicMaterial({ color: INK });
const mkOutline = (w) => { const m = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide });
  m.onBeforeCompile = (sh) => { sh.uniforms.ow = { value: w }; sh.vertexShader = 'uniform float ow;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  transformed += normalize(normal) * ow / max(length(modelMatrix[0].xyz), 1e-4);'); };
  m.customProgramCacheKey = () => 'outlineHull' + w; return m; };
const outlineMat = mkOutline(OUT_W), outlineThin = mkOutline(0.0035);
// an ink outline around a mesh (shares its geometry)
function hull(mesh, thin) { const h = new THREE.Mesh(mesh.geometry, thin ? outlineThin : outlineMat); h.userData.outline = true; h.castShadow = false; h.receiveShadow = false; mesh.add(h); return h; }

// ---------- geometry ----------
const G = {};
G.head = new THREE.SphereGeometry(PR.headR, 48, 32);
// face cap: front part of a slightly bigger sphere, the canvas face maps onto it
G.face = new THREE.SphereGeometry(PR.headR * 1.004, 48, 32, Math.PI / 2 - 0.95, 1.9, Math.PI / 2 - 0.95, 1.9);
G.body = (() => { const pts = [[0, 0], [0.14, 0.005], [0.222, 0.045], [0.256, 0.12], [0.26, 0.21], [0.248, 0.33], [0.222, 0.45], [0.184, 0.55], [0.115, 0.628], [0, 0.66]].map(([r, y]) => new THREE.Vector2(r, PR.bodyBot + y));
  const curve = new THREE.SplineCurve(pts); const smooth = curve.getPoints(100).map(v => new THREE.Vector2(Math.max(0,v.x),v.y)); const g = new THREE.LatheGeometry(smooth, 96, Math.PI, Math.PI * 2), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setY(i, (p.getY(i) - PR.bodyBot) / (PR.bodyTop - PR.bodyBot)); uv.needsUpdate = true; return g; })();
G.limb = (() => { const g = new THREE.CylinderGeometry(1, 1, 1, 10, 1, true); g.translate(0, 0.5, 0); return g; })();
G.ball = new THREE.SphereGeometry(1, 16, 12);
G.shoe = (() => { const g = new THREE.SphereGeometry(1, 20, 14); g.scale(0.068, 0.048, 0.118); g.translate(0, 0.042, 0.045); return g; })();
G.sock = (() => { const g = new THREE.CylinderGeometry(1, 1, 1, 14, 1, false); g.translate(0, 0.5, 0); return g; })();

// ---------- faces (canvas, cached per expression state) ----------
const EX = {
  neutral: { eye: 'dot', brow: [0, 0], mouth: 'flat' }, smile: { eye: 'dot', brow: [-6, -4], mouth: 'smile' }, grin: { eye: 'happy', brow: [-8, -6], mouth: 'grin' },
  smug: { eye: 'dot', brow: [16, -6], mouth: 'smirk' }, stern: { eye: 'dot', brow: [20, -8], mouth: 'frown' }, angry: { eye: 'dot', brow: [24, -8], mouth: 'shout' },
  shout: { eye: 'dot', brow: [26, -10], mouth: 'shout' }, shock: { eye: 'big', brow: [-22, -16], mouth: 'o' }, worried: { eye: 'dot', brow: [-16, 8], mouth: 'worried' },
  wince: { eye: 'squeeze', brow: [14, 0], mouth: 'shout' }, determined: { eye: 'dot', brow: [20, -8], mouth: 'smirk' }, thinking: { eye: 'dot', brow: [4, 2], asym: [-12, -10], mouth: 'side' },
  sulk: { eye: 'dot', brow: [16, -2], mouth: 'frown' }, whistle: { eye: 'dot', brow: [-10, -6], mouth: 'whistle' }, idea: { eye: 'big', brow: [-20, -14], mouth: 'opensmile' },
  cheer: { eye: 'happy', brow: [-10, -8], mouth: 'shout' }, tired: { eye: 'half', brow: [-6, 8], mouth: 'flat' },
};
const faceCache = new Map();
function faceTex(st) {
  const key = JSON.stringify(st); if (faceCache.has(key)) return faceCache.get(key);
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d');
  const E = { ...EX.neutral, ...(EX[st.expr] || {}) }, cx = 256 + (st.gx || 0) * 16, ey = 276, gap = 72;
  g.lineCap = 'round'; g.lineJoin = 'round'; g.fillStyle = INK; g.strokeStyle = INK;
  // cheeks first (under everything)
  { const warm = /smile|grin|cheer|idea|smug|determined/.test(st.expr || ''); g.fillStyle = warm ? 'rgba(255,105,105,.42)' : 'rgba(255,115,110,.30)'; for (const k of [-1, 1]) { g.beginPath(); g.ellipse(cx + k * 172, ey + 70, 46, 30, 0, 0, 7); g.fill(); } }
  const blink = st.blink > 0.5;
  for (const k of [-1, 1]) {
    const x = cx + k * gap;
    g.fillStyle = INK; g.strokeStyle = INK;
    if (blink && E.eye !== 'big') { g.lineWidth = 13; g.beginPath(); g.moveTo(x - 22, ey + 2); g.quadraticCurveTo(x, ey + 14, x + 22, ey + 2); g.stroke(); }
    else if (E.eye === 'big') { g.fillStyle = '#fff'; g.lineWidth = 10; g.beginPath(); g.ellipse(x, ey, 40, 46, 0, 0, 7); g.fill(); g.stroke(); g.fillStyle = INK; g.beginPath(); g.arc(x + (st.gx || 0) * 10, ey + 6, 17, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x - 5 + (st.gx || 0) * 10, ey - 2, 6, 0, 7); g.fill(); }
    else if (E.eye === 'happy') { g.lineWidth = 15; g.beginPath(); g.arc(x, ey + 14, 25, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); }
    else if (E.eye === 'squeeze') { g.lineWidth = 15; g.beginPath(); g.moveTo(x - 26 * k, ey - 20); g.lineTo(x + 18 * k, ey); g.lineTo(x - 26 * k, ey + 20); g.stroke(); }
    else { g.beginPath(); g.ellipse(x, ey, 25, 43, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x - 10, ey - 15, 11, 0, 7); g.fill();
      if (E.eye === 'half') { g.fillStyle = st.skin || '#f2c299'; g.fillRect(x - 34, ey - 44, 68, 36); g.lineWidth = 13; g.strokeStyle = INK; g.beginPath(); g.moveTo(x - 33, ey - 8); g.lineTo(x + 33, ey - 8); g.stroke(); } }
    const B = k > 0 && E.asym ? E.asym : E.brow, inX = x - k * 42, outX = x + k * 46, by = ey - 80 - (st.browUp || 0);
    g.lineWidth = 57; g.strokeStyle = INK; g.beginPath(); g.moveTo(inX, by + B[0] * 1.35); g.lineTo(outX, by + B[1] * 1.35); g.stroke();
  }
  const mx = cx + 2, my = ey + 112, mw = 58, m = (st.mouthOpen || 0) > 0.5 && E.mouth === 'flat' ? 'o' : E.mouth;
  g.lineWidth = 12; g.strokeStyle = INK; g.fillStyle = INK;
  if (m === 'smile') { g.beginPath(); g.arc(mx, my - 28, mw, Math.PI * 0.22, Math.PI * 0.78); g.stroke(); }
  else if (m === 'grin' || m === 'opensmile') { g.beginPath(); g.moveTo(mx - mw - 8, my - 10); g.quadraticCurveTo(mx, my + 62, mx + mw + 8, my - 10); g.closePath(); g.fillStyle = '#8a2a24'; g.fill(); g.stroke(); if (m === 'grin') { g.fillStyle = '#fff'; g.fillRect(mx - mw + 4, my - 8, (mw - 4) * 2, 13); } }
  else if (m === 'shout') { g.beginPath(); g.ellipse(mx, my + 10, 62, 49, 0, 0, 7); g.fillStyle = '#8a2a24'; g.fill(); g.stroke(); g.fillStyle = '#e8706a'; g.beginPath(); g.ellipse(mx, my + 30, 22, 12, 0, 0, 7); g.fill(); }
  else if (m === 'o') { g.fillStyle = '#8a2a24'; g.beginPath(); g.ellipse(mx, my + 8, 20, 28, 0, 0, 7); g.fill(); g.stroke(); }
  else if (m === 'whistle') { g.beginPath(); g.arc(mx, my, 13, 0, 7); g.stroke(); }
  else if (m === 'frown') { g.beginPath(); g.arc(mx, my + 34, mw * 0.85, Math.PI * 1.22, Math.PI * 1.78); g.stroke(); }
  else if (m === 'worried') { g.beginPath(); g.moveTo(mx - mw, my + 4); g.quadraticCurveTo(mx - mw / 2, my - 12, mx, my + 4); g.quadraticCurveTo(mx + mw / 2, my + 20, mx + mw, my + 2); g.stroke(); }
  else if (m === 'teeth') { g.fillStyle = '#fff'; g.beginPath(); g.roundRect(mx - mw, my - 16, mw * 2, 34, 10); g.fill(); g.stroke(); g.lineWidth = 5; for (const k of [-0.5, 0, 0.5]) { g.beginPath(); g.moveTo(mx + k * mw, my - 16); g.lineTo(mx + k * mw, my + 18); g.stroke(); } }
  else if (m === 'smirk') { g.beginPath(); g.moveTo(mx - mw * 0.7, my + 6); g.quadraticCurveTo(mx + mw * 0.2, my + 12, mx + mw, my - 14); g.stroke(); }
  else if (m === 'side') { g.beginPath(); g.moveTo(mx + mw * 0.1, my + 2); g.lineTo(mx + mw, my - 3); g.stroke(); }
  else if (m === 'tight') { g.beginPath(); g.moveTo(mx - mw * 0.55, my + 2); g.lineTo(mx + mw * 0.55, my + 2); g.stroke(); }
  else { g.beginPath(); g.moveTo(mx - mw * 0.6, my + 2); g.quadraticCurveTo(mx, my + 10, mx + mw * 0.6, my + 2); g.stroke(); }
  if (st.moustache) { g.fillStyle = st.hairCol || '#2a1b14'; g.beginPath(); g.ellipse(mx - 34, my - 30, 40, 16, 0.15, 0, 7); g.ellipse(mx + 34, my - 30, 40, 16, -0.15, 0, 7); g.fill(); }
  if (st.nose) { g.lineWidth = 11; g.strokeStyle = INK; g.beginPath(); g.moveTo(cx + 2, ey + 20); g.quadraticCurveTo(cx + 34, ey + 44, cx + 8, ey + 64); g.stroke(); g.fillStyle = 'rgba(200,50,60,.45)'; g.beginPath(); g.arc(cx + 14, ey + 46, 25, 0, 7); g.fill(); }
  const sw = st.sweat || 0; if (sw > 0) { const ph = (sw * 3) % 1; for (const [dx, dy, k] of [[170, -80, 1], [-170, -50, 0.8]]) { const x = cx + dx, y = ey + dy + ph * 50 * k; g.fillStyle = '#8fd3ff'; g.strokeStyle = INK; g.lineWidth = 6;
    g.beginPath(); g.moveTo(x, y - 28 * k); g.quadraticCurveTo(x + 19 * k, y, x, y + 17 * k); g.quadraticCurveTo(x - 19 * k, y, x, y - 28 * k); g.fill(); g.stroke(); } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; faceCache.set(key, t); return t;
}

// ---------- kit texture on the bean (u: 0 = back, .5 = front; v: 0 = bottom) ----------
const kitCache = new Map();
function kitTex(o) {
  const key = JSON.stringify([o.top, o.shorts, o.collar, o.num, o.crest, o.belt, o.buttons, o.tie, o.armband, o.pocket, o.strap, o.badgeW]); if (kitCache.has(key)) return kitCache.get(key);
  const W = 1024, H = 512, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  const vy = (v) => H * (1 - v);  // v (0 bottom .. 1 top) -> canvas y
  g.fillStyle = o.top || '#c8302c'; g.fillRect(0, 0, W, H);
  const sh = o.shortsTop ?? 0.27; g.fillStyle = o.shorts || '#1f3f9a'; g.fillRect(0, vy(sh), W, H - vy(sh));
  // soft fabric shading bands
  g.fillStyle = INK; g.fillRect(0, vy(sh)-2, W, 5);
  if (o.belt) { g.fillStyle = o.belt; g.fillRect(0, vy(sh + 0.03), W, vy(sh) - vy(sh + 0.03)); g.fillStyle = '#d4a531'; g.fillRect(W / 2 - 18, vy(sh + 0.035), 36, vy(sh) - vy(sh + 0.035) + 4); }
  if (o.collar) { g.strokeStyle = o.collar; g.lineWidth = 26; g.lineJoin = 'round'; g.beginPath(); g.moveTo(W / 2 - 70, vy(0.97)); g.lineTo(W / 2, vy(0.84)); g.lineTo(W / 2 + 70, vy(0.97)); g.stroke();
    g.fillStyle = o.collar; g.beginPath(); g.moveTo(W / 2 - 110, vy(0.99)); g.lineTo(W / 2 - 20, vy(0.9)); g.lineTo(W / 2 - 60, vy(0.86)); g.closePath(); g.fill(); g.beginPath(); g.moveTo(W / 2 + 110, vy(0.99)); g.lineTo(W / 2 + 20, vy(0.9)); g.lineTo(W / 2 + 60, vy(0.86)); g.closePath(); g.fill(); }
  if (o.tie) { g.fillStyle = o.tie; g.beginPath(); g.moveTo(W / 2 - 12, vy(0.9)); g.lineTo(W / 2 + 12, vy(0.9)); g.lineTo(W / 2 + 18, vy(0.6)); g.lineTo(W / 2, vy(0.55)); g.lineTo(W / 2 - 18, vy(0.6)); g.closePath(); g.fill(); }
  if (o.buttons) { g.fillStyle = o.buttons; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(W / 2, vy(0.8 - i * 0.13), 9, 0, 7); g.fill(); } }
  if (o.pocket) { g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 5; for (const sx of [-1, 1]) g.strokeRect(W / 2 + sx * 110 - 40, vy(0.78), 80, 60); }
  if (o.crest === 'chile') { const x = W / 2 + 75, y = vy(0.74); g.fillStyle = '#fff'; g.fillRect(x - 30, y - 20, 60, 40); g.fillStyle = '#d52b1e'; g.fillRect(x - 30, y, 60, 20); g.fillStyle = '#0039a6'; g.fillRect(x - 30, y - 20, 24, 20); g.fillStyle = '#fff'; g.beginPath(); g.arc(x - 18, y - 10, 5, 0, 7); g.fill(); g.strokeStyle = INK; g.lineWidth = 3; g.strokeRect(x - 30, y - 20, 60, 40); }
  if (o.crest === 'italia') { const x = W / 2 + 75, y = vy(0.73); g.save(); g.beginPath(); g.moveTo(x - 30, y - 30); g.lineTo(x + 30, y - 30); g.lineTo(x + 30, y + 8); g.quadraticCurveTo(x, y + 40, x - 30, y + 8); g.closePath(); g.clip();
    g.fillStyle = '#009246'; g.fillRect(x - 30, y - 30, 20, 80); g.fillStyle = '#fff'; g.fillRect(x - 10, y - 30, 20, 80); g.fillStyle = '#ce2b37'; g.fillRect(x + 10, y - 30, 20, 80); g.restore();
    g.strokeStyle = '#d4a531'; g.lineWidth = 5; g.beginPath(); g.moveTo(x - 30, y - 30); g.lineTo(x + 30, y - 30); g.lineTo(x + 30, y + 8); g.quadraticCurveTo(x, y + 40, x - 30, y + 8); g.closePath(); g.stroke(); }
  if (o.badge) { const x = W / 2 + 75, y = vy(0.74); g.fillStyle = '#d4a531'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 11 : 26; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.fill(); }
  if (o.strap) { g.strokeStyle = o.strap; g.lineWidth = 38; g.lineCap = 'butt'; g.beginPath(); g.moveTo(W * 0.36, vy(0.99)); g.lineTo(W * 0.66, vy(0.3)); g.stroke(); g.strokeStyle = 'rgba(0,0,0,.3)'; g.lineWidth = 4; g.beginPath(); g.moveTo(W * 0.36 - 17, vy(0.99)); g.lineTo(W * 0.66 - 17, vy(0.3)); g.moveTo(W * 0.36 + 17, vy(0.99)); g.lineTo(W * 0.66 + 17, vy(0.3)); g.stroke(); }
  if (o.belt) { g.fillStyle = '#d4a531'; g.fillRect(W / 2 - 26, vy((o.shortsTop ?? 0.27) + 0.045), 52, 30); g.fillStyle = o.belt; g.fillRect(W / 2 - 14, vy((o.shortsTop ?? 0.27) + 0.035), 28, 16); }
  if (o.badgeW) { const x = W / 2 + 75, y = vy(0.76); g.fillStyle = '#f2f2f2'; g.beginPath(); g.moveTo(x - 26, y - 26); g.lineTo(x + 26, y - 26); g.lineTo(x + 26, y + 10); g.lineTo(x, y + 30); g.lineTo(x - 26, y + 10); g.closePath(); g.fill(); g.strokeStyle = INK; g.lineWidth = 4; g.stroke(); }
  if (o.num) { g.font = '900 150px Anton, Arial Black'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 12; g.strokeStyle = INK; g.fillStyle = o.numCol || '#fff';
    for (const x of [0, W]) { g.strokeText(String(o.num), x, vy(0.62)); g.fillText(String(o.num), x, vy(0.62)); } }
  if (o.armband) { g.fillStyle = '#ffd23a'; g.fillRect(W * 0.72, vy(0.86), 110, 46); g.fillStyle = INK; g.font = '900 40px Anton'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('C', W * 0.72 + 55, vy(0.86) + 24); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; kitCache.set(key, t); return t;
}

// ---------- hair & hats ----------
const hairCache = new Map();
function hairTex(col, notch) {
  const key = col + ':' + notch; if (hairCache.has(key)) return hairCache.get(key);
  const W = 1024, H = 256, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'), base = new THREE.Color(col);
  const shade = (k) => '#' + base.clone().multiplyScalar(k).getHexString(), lite = (k) => '#' + base.clone().lerp(new THREE.Color('#ffffff'), k).getHexString();
  g.fillStyle = col; g.fillRect(0, 0, W, H);
  const px = notch === null || notch === undefined ? W * 0.5 : (notch + Math.PI) / (Math.PI * 2) * W;     // where the part sits (u)
  // soft highlight on the front of the crown + mostly darker combed strands (subtle, like the drawn sheet)
  const hg = g.createRadialGradient(W * 0.5, H * 0.42, 10, W * 0.5, H * 0.42, W * 0.22); hg.addColorStop(0, lite(0.22)); hg.addColorStop(1, 'rgba(0,0,0,0)');
  g.globalAlpha = 0.5; g.fillStyle = hg; g.fillRect(0, 0, W, H); g.globalAlpha = 1;
  const r = (n) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };
  for (let i = 0; i < 220; i++) { const x0 = r(i) * W, y0 = r(i + 7) * H * 0.95, len = 30 + r(i + 3) * 90, dir = x0 > px ? 1 : -1, light = r(i + 11) > 0.78;
    g.strokeStyle = light ? lite(0.2) : shade(0.6); g.globalAlpha = light ? 0.22 : 0.3; g.lineWidth = 2 + r(i + 9) * 2.5;
    g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(x0 + dir * len * 0.6, y0 + len * 0.25, x0 + dir * len, y0 + len * 0.6); g.stroke(); }
  g.globalAlpha = 1;
  if (notch !== null && notch !== undefined) { g.strokeStyle = shade(0.45); g.lineWidth = 7; g.beginPath(); g.moveTo(px, H); g.quadraticCurveTo(px + 6, H * 0.5, px - 10, 0); g.stroke(); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; hairCache.set(key, t); return t;
}
function buildHair(o) {
  const grp = new THREE.Group(), col = o.hairCol || '#2a1b14', m = std(col, { roughness: 0.38 }), R = PR.headR;
  const add = (geo, mat = m, outline = true) => { const me = new THREE.Mesh(geo, mat); me.castShadow = true; grp.add(me); if (outline) hull(me); return me; };
  const st = o.hair || 'short', blob = (rx, ry, rz) => { const g = new THREE.SphereGeometry(1, 24, 14); g.scale(rx, ry, rz); return g; };
  // one smooth hair shell: a sphere a bit bigger than the head, cut along a drawn hairline (high at the forehead, lower at the sides, low at the nape)
  const shellCut = (front = 0.22, part = 0.1, scale = [1.07, 1.1, 1.07], lift = 0.035, mat = m, notch = -0.55) => {
    // parametric shell from the crown down to a smooth drawn hairline H(azimuth): low fringe at the front, a side-part notch, down to the ears, low at the nape
    const NA = 120, NT = 30, pos = [], idx = [];
    const H = (ph) => -0.05 + (front + 0.06) * Math.cos(ph) - 0.01 * Math.cos(2 * ph) + part * Math.sin(ph) * Math.max(0, Math.cos(ph)) + (notch !== null ? 0.13 * Math.exp(-(((ph - notch) / 0.16) ** 2)) : 0);
    const uv = []; for (let j = 0; j <= NT; j++) for (let i = 0; i <= NA; i++) { const ph = i / NA * Math.PI * 2 - Math.PI, t = Math.sin(j / NT * Math.PI / 2), y = 1 - (1 - H(ph)) * t, r = Math.sqrt(Math.max(0, 1 - y * y)); pos.push(Math.sin(ph) * r, y, Math.cos(ph) * r); uv.push(i / NA, 1 - j / NT); }
    for (let j = 0; j < NT; j++) for (let i = 0; i < NA; i++) { const a2 = j * (NA + 1) + i, b2 = a2 + 1, c2 = a2 + NA + 1, d2 = c2 + 1; idx.push(a2, c2, b2, b2, c2, d2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    g.scale(R * scale[0], R * scale[1], R * scale[2]); g.translate(0, R * lift, -R * 0.01);
    const mm = mat.clone(); mm.side = THREE.DoubleSide; mm.map = hairTex(col, notch); mm.color = new THREE.Color('#ffffff'); const me = new THREE.Mesh(g, mm); me.castShadow = true; grp.add(me); hull(me); return me; };
  if (st === 'curly') { const mc = std(col, { roughness: 0.85, clearcoat: 0 }); shellCut(0.24, 0.0, [1.1, 1.12, 1.1], 0.04, mc, null);   // curls: matte + thin inner lines (glossy balls read as grapes)
    const n = 42; for (let i = 0; i < n; i++) { const y = 1 - (i + 0.5) / n * 1.8, rr = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.39996; const p = V(Math.cos(a) * rr, y, Math.sin(a) * rr);
      const ph = Math.atan2(p.x, p.z), h = -0.08 + 0.42 * Math.cos(ph); if (p.y < h) continue;
      const b = add(new THREE.SphereGeometry(R * (0.31 + 0.035 * ((i * 7) % 3)), 32, 20), mc, false); hull(b, true); b.position.copy(p.multiplyScalar(R * 1.15)).add(V(0, R * 0.05, 0)); } }
  else if (st === 'slick') { shellCut(0.26, 0.14, [1.08, 1.17, 1.08], 0.06, m, -0.5);                                                       // swept with volume (Maschio)
    const sw = add(blob(R * 0.7, R * 0.34, R * 0.5)); sw.position.set(R * 0.08, R * 0.96, R * 0.42); sw.rotation.set(0.45, 0.1, -0.2); }
  else if (st === 'quiff') { shellCut(0.3, 0.06, [1.07, 1.1, 1.07], 0.04, m, -0.45);                                                       // tall pompadour (David)
    const q = add(blob(R * 0.66, R * 0.46, R * 0.5)); q.position.set(R * 0.02, R * 1.06, R * 0.36); q.rotation.set(0.35, 0, -0.12); }
  else if (st === 'messy') { shellCut(0.2, 0.0, [1.07, 1.1, 1.07], 0.035, m, null);                                                       // short with a spiky fringe (Ferrini)
    }
  else if (st === 'short') { shellCut(0.24, 0.14, [1.07, 1.11, 1.07], 0.04, m, -0.55);                                                      // side-parted (Chile player, Aston)
    }
  else if (st === 'bald') { }
  if (o.hat === 'police') { const hm = std(o.hatCol || '#5d6b2e', { roughness: 0.7 });
    const band = add(new THREE.CylinderGeometry(R * 1.04, R * 1.0, R * 0.34, 36), hm); band.position.set(0, R * 0.8, -R * 0.02); band.rotation.x = -0.1;
    const crown = add(blob(R * 1.36, R * 0.34, R * 1.3), hm); crown.position.set(0, R * 1.08, -R * 0.08); crown.rotation.x = -0.14;
    const visor = add(blob(R * 0.82, R * 0.05, R * 0.5), std('#1a1a1a', { roughness: 0.3 })); visor.position.set(0, R * 0.64, R * 0.78); visor.rotation.x = 0.42;
    const em = add(new THREE.SphereGeometry(R * 0.17, 16, 10), std('#e8c34a', { roughness: 0.3, metalness: 0.4 }), true); em.position.set(0, R * 1.0, R * 1.02); }
  if (o.hat === 'fedora') { const hm = std(o.hatCol || '#5a4a3a', { roughness: 0.8 }); const brim = add(new THREE.CylinderGeometry(R * 1.6, R * 1.6, 0.018, 36), hm); brim.position.y = R * 0.7; brim.rotation.x = -0.08;
    const crown = add(new THREE.CylinderGeometry(R * 0.86, R * 0.98, R * 0.62, 32), hm); crown.position.y = R * 1.0; const band = add(new THREE.CylinderGeometry(R * 0.99, R * 0.99, R * 0.13, 32), std('#2a1b14'), false); band.position.y = R * 0.78; }
  if (o.hat === 'flatcap') { const hm = std(o.hatCol || '#6b5a48', { roughness: 0.85 }); const cap = add(new THREE.SphereGeometry(R * 1.08, 28, 12, 0, Math.PI * 2, 0, 1.0), hm); cap.scale.set(1, 0.62, 1.05); cap.position.y = R * 0.35;
    const peak = add(new THREE.CylinderGeometry(R * 0.7, R * 0.7, 0.014, 20, 1, false, -Math.PI / 2 - 0.8, 1.6), hm); peak.position.set(0, R * 0.62, R * 0.45); peak.rotation.x = 0.2; }
  return grp;
}

// ---------- the character ----------
const BONE = (r) => { const m = new THREE.Mesh(G.limb, inkMat); m.scale.set(r, 1, r); m.castShadow = true; return m; };
const BALL = (r, mat = inkMat) => { const m = new THREE.Mesh(G.ball, mat); m.scale.setScalar(r); m.castShadow = true; return m; };
// ---------- paper puppet (2.5D): Farhan's ChatGPT drawings on cards; limbs, shoes and faces stay in code ----------
// profile face (the drawing faces right; mirrored by the card when the character looks left)
const faceSideCache = new Map();
function faceSideTex(st) {
  const key = JSON.stringify(st); if (faceSideCache.has(key)) return faceSideCache.get(key);
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d');
  const E = { ...EX.neutral, ...(EX[st.expr] || {}) }, cx = 256, ey = 276, ex = cx + 110, mx = cx + 175, my = ey + 112;
  g.lineCap = 'round'; g.lineJoin = 'round';
  { const warm = /smile|grin|cheer|idea|smug|determined/.test(st.expr || ''); g.fillStyle = warm ? 'rgba(255,105,105,.42)' : 'rgba(255,115,110,.30)'; g.beginPath(); g.ellipse(cx + 55, ey + 70, 42, 28, 0, 0, 7); g.fill(); }
  g.fillStyle = INK; g.strokeStyle = INK;
  if (st.blink > 0.5 && E.eye !== 'big') { g.lineWidth = 13; g.beginPath(); g.moveTo(ex - 18, ey + 2); g.quadraticCurveTo(ex, ey + 12, ex + 16, ey + 2); g.stroke(); }
  else if (E.eye === 'big') { g.fillStyle = '#fff'; g.lineWidth = 10; g.beginPath(); g.ellipse(ex, ey, 30, 44, 0, 0, 7); g.fill(); g.stroke(); g.fillStyle = INK; g.beginPath(); g.arc(ex + 9, ey + 6, 15, 0, 7); g.fill(); }
  else if (E.eye === 'happy') { g.lineWidth = 15; g.beginPath(); g.arc(ex, ey + 14, 21, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); }
  else if (E.eye === 'squeeze') { g.lineWidth = 15; g.beginPath(); g.moveTo(ex - 22, ey - 18); g.lineTo(ex + 14, ey); g.lineTo(ex - 22, ey + 18); g.stroke(); }
  else { g.beginPath(); g.ellipse(ex, ey, 19, 41, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(ex - 6, ey - 15, 9, 0, 7); g.fill(); }
  const B = E.brow, by = ey - 80 - (st.browUp || 0);
  g.lineWidth = 50; g.strokeStyle = INK; g.beginPath(); g.moveTo(ex + 38, by + B[0] * 1.35); g.lineTo(ex - 42, by + B[1] * 1.35); g.stroke();
  const m = (st.mouthOpen || 0) > 0.5 && E.mouth === 'flat' ? 'o' : E.mouth;
  g.lineWidth = 12; g.strokeStyle = INK;
  if (/shout|teeth|^o$|grin|opensmile/.test(m)) { g.fillStyle = '#8a2a24'; g.beginPath(); g.ellipse(mx - 4, my + 8, m === 'o' ? 14 : 24, m === 'o' ? 24 : 34, 0, 0, 7); g.fill(); g.stroke(); }
  else if (/smile|smirk/.test(m)) { g.beginPath(); g.moveTo(mx - 36, my - 2); g.quadraticCurveTo(mx - 8, my + 18, mx + 14, my - 12); g.stroke(); }
  else if (/frown/.test(m)) { g.beginPath(); g.moveTo(mx - 36, my + 10); g.quadraticCurveTo(mx - 10, my - 12, mx + 14, my + 8); g.stroke(); }
  else if (m === 'whistle') { g.beginPath(); g.arc(mx + 4, my, 12, 0, 7); g.stroke(); }
  else { g.beginPath(); g.moveTo(mx - 32, my + 2); g.lineTo(mx + 12, my + 2); g.stroke(); }
  if (st.moustache) { g.fillStyle = st.hairCol || '#2a1b14'; g.beginPath(); g.ellipse(mx - 8, my - 30, 34, 14, -0.1, 0, 7); g.fill(); }
  if (st.nose) { g.fillStyle = 'rgba(200,50,60,.5)'; g.beginPath(); g.arc(cx + 196, ey + 44, 24, 0, 7); g.fill(); g.lineWidth = 10; g.beginPath(); g.moveTo(cx + 186, ey + 22); g.quadraticCurveTo(cx + 214, ey + 42, cx + 192, ey + 64); g.stroke(); }
  const sw = st.sweat || 0; if (sw > 0) { const y = ey - 70 + ((sw * 3) % 1) * 50; g.fillStyle = '#8fd3ff'; g.lineWidth = 6; g.beginPath(); g.moveTo(cx - 40, y - 28); g.quadraticCurveTo(cx - 21, y, cx - 40, y + 17); g.quadraticCurveTo(cx - 59, y, cx - 40, y - 28); g.fill(); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; faceSideCache.set(key, t); return t;
}
export const PUPPETS = {};
export async function loadPuppet(id, base) {
  const meta = await (await fetch(base + 'meta.json')).json(), TL = new THREE.TextureLoader(), tex = {};
  await Promise.all(Object.entries(meta.pieces).map(async ([k, v]) => { const t = await TL.loadAsync(base + v.file); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; tex[k] = t; }));
  return (PUPPETS[id] = { id, meta, tex });
}
const PUP_VIEW = (deg) => (deg < 22.5 ? 'front' : deg < 67.5 ? 'q' : deg < 135 ? 'side' : 'back');

export class Bean {
  constructor(o = {}) {
    this.o = o; const root = this.root = new THREE.Group(); root.userData.bean = this;
    // torso pivot at the hips (lean / crouch), the head on a neck pivot
    this.torso = new THREE.Group(); root.add(this.torso); this.tin = new THREE.Group(); this.torso.add(this.tin);
    const bodyMat = toon({ map: kitTex(o) });
    this.body = new THREE.Mesh(G.body, bodyMat); this.body.castShadow = true; this.body.receiveShadow = true; this.tin.add(this.body); hull(this.body);
    this.neck = new THREE.Group(); this.neck.position.y = PR.headY; this.tin.add(this.neck);
    this.skin = o.skin || '#ffd1aa';
    this.head = new THREE.Mesh(G.head, std(this.skin, { roughness: 0.55 })); this.head.castShadow = true; this.neck.add(this.head); hull(this.head);
    this.faceMat = new THREE.MeshBasicMaterial({ map: faceTex({ expr: 'neutral' }), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
    this.face = new THREE.Mesh(G.face, this.faceMat); this.face.userData.ndSkip = true; this.neck.add(this.face);
    this.hair = buildHair(o); this.neck.add(this.hair);
    // limbs: thigh, shin, upper arm, forearm; joint balls; hands; shoes; socks
    this.bones = {}; for (const k of ['thighL', 'thighR', 'shinL', 'shinR', 'upL', 'upR', 'foreL', 'foreR']) { this.bones[k] = BONE(PR.limbR); root.add(this.bones[k]); }
    this.joints = {}; for (const k of ['kneeL', 'kneeR', 'elbL', 'elbR']) { this.joints[k] = BALL(PR.limbR); root.add(this.joints[k]); }
    this.hands = { L: BALL(PR.handR), R: BALL(PR.handR) }; root.add(this.hands.L, this.hands.R);
    const shoeM = std(o.shoes || '#4a2c1a', { roughness: 0.45 });
    this.shoes = { L: new THREE.Mesh(G.shoe, shoeM), R: new THREE.Mesh(G.shoe, shoeM) }; for (const s of ['L', 'R']) { this.shoes[s].castShadow = true; root.add(this.shoes[s]); hull(this.shoes[s]); }
    this.socks = {}; if (o.socks) { const sm = std(o.socks, { roughness: 0.8 }); for (const s of ['L', 'R']) { const m = new THREE.Mesh(G.sock, sm); m.castShadow = true; root.add(m); hull(m, true); this.socks[s] = m; } }
    this.props = { L: null, R: null };
    const top = toon({ map: null, color: o.sleeve || o.top || '#c8302c' });
    this.sleeves = {}; if (o.legacySleeves) for (const s of ['L', 'R']) { const g = new THREE.CylinderGeometry(0.058, 0.078, 0.13, 16, 1, false); g.translate(0, 0.065, 0); const sl = new THREE.Mesh(g, top); sl.castShadow = true; root.add(sl); hull(sl, true); this.sleeves[s] = sl; }
    if (o.legacyCollar && o.collar) { const cm = toon({ color: o.collar }); const ring = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.03, 10, 28), cm); ring.rotation.x = Math.PI / 2 + 0.18; ring.position.set(0, PR.bodyTop - 0.035, 0.015); this.tin.add(ring); hull(ring, true);
      for (const sx of [-1, 1]) { const f = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.11, 3), cm); f.position.set(sx * 0.055, PR.bodyTop - 0.085, 0.165); f.rotation.set(-0.5, 0, Math.PI + sx * 0.5); f.scale.set(1, 1, 0.35); this.tin.add(f); hull(f, true); } }
    if (o.legacyShorts && o.shorts && !o.noShortsLegs) { const sm2 = toon({ color: o.shorts }); for (const sx of [-1, 1]) { const g = new THREE.CylinderGeometry(0.085, 0.095, 0.08, 16); const sh = new THREE.Mesh(g, sm2); sh.position.set(sx * PR.hipX, PR.bodyBot + 0.015, 0); sh.castShadow = true; this.tin.add(sh); hull(sh, true); } }
    this.neck.scale.set(1.04, 1.04, 1.04);
    if (o.scarf) { const st = document.createElement('canvas'); st.width = 256; st.height = 64; const sg = st.getContext('2d'); sg.fillStyle = o.scarf; sg.fillRect(0, 0, 256, 64); sg.fillStyle = '#f4efe6'; for (let i = 0; i < 8; i++) sg.fillRect(i * 32 + 8, 0, 10, 64);
      const tx = new THREE.CanvasTexture(st); tx.colorSpace = THREE.SRGBColorSpace; tx.wrapS = THREE.RepeatWrapping; const sm = new THREE.MeshStandardMaterial({ map: tx, roughness: 0.9 });
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.042, 10, 28), sm); ring.rotation.x = Math.PI / 2 + 0.15; ring.position.set(0, PR.bodyTop - 0.05, 0.01); ring.castShadow = true; this.tin.add(ring); hull(ring, true);
      for (const [x, len, rz] of [[0.07, 0.36, 0.06], [0.13, 0.28, -0.1]]) { const tail = new THREE.Mesh(new THREE.BoxGeometry(0.085, len, 0.03), sm); tail.position.set(x, PR.bodyTop - 0.1 - len / 2, 0.225); tail.rotation.set(-0.12, 0, rz); tail.castShadow = true; this.tin.add(tail); hull(tail, true); } }
    if (o.whistle) { const curve = new THREE.CatmullRomCurve3([V(-0.15, PR.bodyTop - 0.02, 0.06), V(-0.1, PR.bodyTop - 0.16, 0.2), V(0, PR.bodyTop - 0.26, 0.245), V(0.1, PR.bodyTop - 0.16, 0.2), V(0.15, PR.bodyTop - 0.02, 0.06)]);
      const cord = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.006, 6, false), inkMat); this.tin.add(cord);
      const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.06, 12), std('#c9ccd1', { metalness: 0.85, roughness: 0.25 })); wh.rotation.z = Math.PI / 2; wh.position.set(0.02, PR.bodyTop - 0.29, 0.255); wh.castShadow = true; this.tin.add(wh); hull(wh, true); }
    root.traverse((m) => { if (m.isMesh && !m.userData.outline) m.userData.char = true; });
    this.faceKey = '';
    if (o.puppet && PUPPETS[o.puppet]) this.makePuppet(PUPPETS[o.puppet]);
  }
  // paper puppet: hide the 3D body, head, hair and torso extras (the drawing has them), add a body card and a head card + face card
  makePuppet(P) {
    const M = P.meta.pieces, mpp = 0.53 / M.body_front.w;                 // metres per sheet pixel: the front body = bean width
    for (const c of this.tin.children) if (c !== this.neck) c.visible = false;
    for (const c of this.neck.children) c.visible = false;
    this.neck.scale.set(1, 1, 1);
    const card = () => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ alphaTest: 0.5, side: THREE.DoubleSide })); m.castShadow = true; m.userData.char = true; m.userData.puppetCard = true; return m; };
    this.pb = new THREE.Group(); this.tin.add(this.pb); this.pbCard = card(); this.pb.add(this.pbCard);
    this.ph = new THREE.Group(); this.neck.add(this.ph); this.phCard = card(); this.ph.add(this.phCard);
    this.pfMat = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 });
    this.pf = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), this.pfMat); this.pf.userData.ndSkip = true; this.pf.userData.isFace = true; this.ph.add(this.pf);
    this.pup = { P, mpp, bodyTop: PR.bodyBot + 0.01 + M.body_front.h * mpp };
  }
  // turn the cards to the camera and pick the drawing for that angle (front / 3-4 / side / back; 3-4 and side are mirrored for the left side)
  billboard(cam) {
    if (!this.pup) return;
    const { P, mpp, bodyTop } = this.pup, M = P.meta.pieces, cw = new THREE.Vector3(); cam.getWorldPosition(cw);
    const aim = (grp) => { const c = grp.parent.worldToLocal(cw.clone()), a = Math.atan2(c.x, c.z); grp.rotation.set(0, a, 0); const v = PUP_VIEW(Math.abs(a) / D2R); return { v, mir: (v === 'q' || v === 'side') && a > 0 ? -1 : 1 }; };
    const put = (mesh, tex) => { if (mesh.material.map !== tex) { mesh.material.map = tex; mesh.material.needsUpdate = true; } };
    const b = aim(this.pb), bm = M['body_' + b.v];
    put(this.pbCard, P.tex['body_' + b.v]); this.pbCard.scale.set(bm.w * mpp * b.mir, bm.h * mpp, 1); this.pbCard.position.set(0, PR.bodyBot + 0.01 + bm.h * mpp / 2, 0.05);
    const h = aim(this.ph), hm = M['head_' + h.v], fm = M.head_front, fs = fm.skin || [0, 0, fm.w, fm.h], sk = h.v !== 'back' ? hm.skin : null;
    const chinPx = sk ? sk[3] : hm.h - (fm.h - fs[3]);
    const anc = h.v === 'front' && sk ? (sk[0] + sk[2]) / 2 : h.v === 'q' && sk ? ((sk[0] + sk[2]) / 2 + hm.w / 2) / 2 : hm.w / 2;
    const chinY = bodyTop - 0.035 - PR.headY;                                  // neck space: the chin rests on the collar
    put(this.phCard, P.tex['head_' + h.v]); this.phCard.scale.set(hm.w * mpp * h.mir, hm.h * mpp, 1); this.phCard.position.set((hm.w / 2 - anc) * mpp * h.mir, chinY + (chinPx - hm.h / 2) * mpp, 0.06);
    const R = (fs[2] - fs[0]) * mpp / 2, F = 2 * R * 0.84, st = this.faceSt || { expr: 'neutral' };
    this.pf.visible = h.v !== 'back';
    if (this.pf.visible) { put(this.pf, h.v === 'side' ? faceSideTex(st) : faceTex(st));
      const off = h.v === 'front' ? 0 : h.v === 'q' ? 0.3 * R : 0.25 * R, sx = h.v === 'q' ? 0.78 : 1;
      this.pf.scale.set(F * sx * h.mir, F, 1); this.pf.position.set(off * h.mir, chinY + R * 0.98, 0.066); }
  }
  setFace(st) { const key = JSON.stringify(st); if (key === this.faceKey) return; this.faceKey = key; if (this.pup) { this.faceSt = st; return; } this.face.material.map = faceTex(st); this.face.material.needsUpdate = true; }
  // place a limb cylinder between two world points
  static seg(m, a, b) { const d = b.clone().sub(a), L = d.length(); m.position.copy(a); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.divideScalar(Math.max(L, 1e-6))); m.scale.y = Math.max(L, 1e-4); }
  // pose: { x, y, z, yaw, lean, sway, crouch, headTurn, headTilt, nod, legs:{L,R:{f,x,up,pitch}}, arms:{L,R:{ik:[x,y,z], pole:[..]}}, expr, ... }
  pose(p) {
    const r = this.root, o = this.o; r.position.set(p.x || 0, (p.y || 0) + (p.bob || 0), p.z || 0); r.rotation.set((p.pitch || 0) * D2R, (p.yaw || 0) * D2R, (p.rollB || 0) * D2R, 'YXZ'); r.scale.setScalar(p.scale || 1);
    const crouch = p.crouch || 0, lean = (p.lean || 0) * D2R, sway = (p.sway || 0) * D2R, shift = p.shift || 0;
    const legs = p.legs || {}, hipY = PR.hipY - crouch;
    // hips drop a little when a planted foot is far away (keeps the feet on the floor)
    let drop = 0; const reach = PR.thigh + PR.shin - 0.004;
    for (const s of ['L', 'R']) { const Lg = legs[s] || {}; if ((Lg.up || 0) < 0.03) { const h2 = (Lg.f || 0) ** 2 + (Lg.x || 0) ** 2, need = Math.sqrt(Math.max(0, reach * reach - h2)); drop = Math.max(drop, (hipY - PR.ankle) - need); } }
    drop = clamp(drop, 0, 0.16);
    const hy = hipY - drop;
    // torso pivots at the hips (lean forward/back, sway sideways, twist)
    this.torso.position.set(shift, hy, 0); this.torso.rotation.set(lean, (p.twist || 0) * D2R, -sway, 'YXZ'); this.tin.position.set(0, -PR.hipY, 0);
    this.torso.updateMatrix(); this.tin.updateMatrix(); const Mt = this.torso.matrix.clone().multiply(this.tin.matrix);
    this.neck.rotation.set(((p.headTilt || 0) * 0.3 + (p.nod || 0)) * D2R, (p.headTurn || 0) * D2R, (p.headRoll ?? (p.headTilt || 0) * 0.6) * D2R);
    // legs: 2-bone IK in the character's local space, knee bends forward
    for (const s of ['L', 'R']) {
      const sg = s === 'L' ? 1 : -1, Lg = legs[s] || {};
      const hip = V(sg * PR.hipX, PR.hipY, 0).applyMatrix4(Mt);                     // follows the pelvis
      const tgt = V(sg * (PR.hipX + 0.01 + (Lg.x || 0)), PR.ankle + (Lg.up || 0), Lg.f || 0);
      const { knee, end } = ik2(hip, tgt, PR.thigh, PR.shin, V(sg * 0.12 + (Lg.kx || 0), Lg.ky || 0, Lg.back ? -1 : 1), Lg.up > 0.3 ? 1.6 : 1);
      Bean.seg(this.bones['thigh' + s], hip, knee); Bean.seg(this.bones['shin' + s], knee, end); this.joints['knee' + s].position.copy(knee);
      const sh = this.shoes[s]; sh.position.copy(end).add(V(0, -PR.ankle + 0.005, 0)); sh.rotation.set((Lg.pitch || 0) * D2R, sg * 0.18 + (Lg.toe || 0) * D2R, 0);
      if (this.socks[s]) { const a = knee.clone().lerp(end, 0.42); const sk = this.socks[s]; Bean.seg(sk, a, end); sk.scale.x = sk.scale.z = 0.024; }
    }
    // arms: IK to a hand target in torso space (so they follow the lean)
    const tw = (v) => v.clone().applyMatrix4(Mt);
    const arms = p.arms || {};
    for (const s of ['L', 'R']) {
      const sg = s === 'L' ? 1 : -1, A = arms[s] || REST(sg);
      const sh = V(sg * PR.shX, PR.shY, 0.0);
      const T = A.ik ? V(...A.ik) : V(sg * 0.31, 0.52, 0.03);
      const { knee: elb, end: wr } = ik2(sh, T, PR.upper, PR.fore, V(...(A.pole || [sg * 0.6, -0.3, -0.5])), A.stretch ?? 1.7);
      const S = tw(sh), E = tw(elb), Wr = tw(wr);
      Bean.seg(this.bones['up' + s], S, E); Bean.seg(this.bones['fore' + s], E, Wr); this.joints['elb' + s].position.copy(E);
      if (this.sleeves[s]) { const sl = this.sleeves[s], dir = E.clone().sub(S).normalize(); sl.position.copy(S).addScaledVector(dir, -0.035); sl.quaternion.setFromUnitVectors(V(0, 1, 0), dir); }
      this.hands[s].position.copy(Wr); this.hands[s].scale.setScalar(PR.handR * (A.fist ? 1.15 : 1));
      if (this.props[s] !== (A.prop || null)) { if (this.props[s]) this.root.remove(this.props[s].obj); this.props[s] = A.prop || null; if (A.prop) this.root.add(A.prop.obj); }
      if (A.prop) { const pr = A.prop.obj; pr.position.copy(Wr); const dir = Wr.clone().sub(E).normalize(); pr.quaternion.setFromUnitVectors(V(0, 1, 0), dir); if (A.spin) pr.rotateY(A.spin * D2R); }
    }
    r.updateMatrixWorld(true);
    this.setFace({ expr: p.expr || 'neutral', blink: p.blink || 0, mouthOpen: p.mouthOpen || 0, sweat: p.sweat ? Math.round(p.sweat * 20) / 20 : 0, gx: p.gaze || 0, browUp: p.browUp || 0, moustache: o.moustache, hairCol: o.hairCol, nose: p.nose, skin: this.skin });
  }
}
// rest arm: hands hang a little away from the body
export const REST = (sg) => ({ ik: [sg * 0.31, 0.52, 0.03], pole: [sg * 0.8, -0.1, -0.5] });
// two-bone IK: start a, target t, bone lengths l1, l2, pole direction (where the middle joint bends to)
export function ik2(a, t, l1, l2, pole, stretch = 1) {
  const d = t.clone().sub(a); let L = d.length();
  if (stretch > 1 && L > l1 + l2) { const k = Math.min(stretch, L / (l1 + l2)); l1 *= k; l2 *= k; }     // rubber-hose: thin limbs may stretch
  const maxL = l1 + l2 - 1e-4, minL = Math.abs(l1 - l2) + 1e-3; L = clamp(L, minL, maxL);
  const dir = d.normalize(); let k = pole.clone().sub(dir.clone().multiplyScalar(pole.dot(dir))); if (k.lengthSq() < 1e-8) k = V(0, 0, 1); k.normalize();
  const al = Math.acos(clamp((l1 * l1 + L * L - l2 * l2) / (2 * l1 * L), -1, 1));
  const knee = a.clone().add(dir.clone().multiplyScalar(Math.cos(al) * l1)).add(k.multiplyScalar(Math.sin(al) * l1));
  return { knee, end: a.clone().add(dir.multiplyScalar(L)) };
}

// ---------- arm poses (hand targets in torso space, metres; +x = character's left, +z = forward) ----------
export const POSE = {
  rest: (sg) => REST(sg),
  hips: (sg) => ({ ik: [sg * 0.22, 0.86, -0.02], pole: [sg, 0.1, -0.6] }),
  point: (sg, up = 0) => ({ ik: [sg * 0.34, 1.12 + up * 0.2, 0.42], pole: [sg, -0.5, -0.2] }),
  pointSide: (sg, up = 0) => ({ ik: [sg * 0.62, 1.18 + up * 0.15, 0.12], pole: [0, -1, -0.3] }),
  cheer: (sg) => ({ ik: [sg * 0.36, 1.78, 0.05], pole: [sg, 0, -0.4], fist: true }),
  punch: (sg, k = 1) => ({ ik: [sg * lerp(0.2, 0.06, k), lerp(1.0, 1.36, k), lerp(0.1, 0.58, k)], pole: [sg, -0.4, -0.5], fist: true }),
  guard: (sg) => ({ ik: [sg * 0.15, 1.27, 0.3], pole: [sg, -0.6, -0.2], fist: true }),
  cross: (sg) => ({ ik: [-sg * 0.1, 0.98, 0.22], pole: [sg, -0.4, 0.2] }),
  facepalm: (sg) => ({ ik: [sg * 0.08, 1.48, 0.27], pole: [sg, -0.6, 0.2] }),
  headSides: (sg) => ({ ik: [sg * 0.28, 1.5, 0.05], pole: [sg, -0.3, -0.2] }),
  whistle: (sg) => ({ ik: [sg * 0.07, 1.31, 0.31], pole: [sg, -0.7, 0.1], fist: true }),
  holdUp: (sg) => ({ ik: [sg * 0.2, 1.95, 0.12], pole: [sg, -0.2, -0.3] }),
  hold: (sg) => ({ ik: [sg * 0.16, 1.0, 0.3], pole: [sg, -0.4, -0.3] }),
  grabbed: (sg) => ({ ik: [sg * 0.44, 1.02, 0.0], pole: [0, -1, -0.2] }),
  type: (sg, ph = 0) => ({ ik: [sg * (0.12 + 0.02 * Math.sin(ph * 1.7 + sg)), 0.96 + 0.025 * Math.max(0, Math.sin(ph * 2.3 + sg)), 0.36], pole: [sg, -0.5, -0.3] }),
  wheel: (sg) => ({ ik: [sg * 0.16, 1.02, 0.38], pole: [sg, -0.5, -0.2] }),
  thinkChin: (sg) => ({ ik: [sg * 0.06, 1.235, 0.24], pole: [sg, -0.7, 0.2], fist: true }),
  knees: (sg) => ({ ik: [sg * 0.12, 0.5, 0.34], pole: [sg, 0.2, -0.5] }),
};
// running / walking: arms pump against the legs (from motion.walk's arm swing)
export function swingArms(w, k = 1) { const o = {}; for (const s of ['L', 'R']) { const sg = s === 'L' ? 1 : -1, a = w.arms[s], sw = (a.fwd - 4) / 24; o[s] = { ik: [sg * 0.2, lerp(0.72, 0.98, Math.max(0, sw) * k + 0.2 * k), 0.06 + sw * 0.32 * k], pole: [sg * 0.5, -0.2, -0.8], fist: k > 0.5 }; } return o; }
// metres-based gait (motion.walk works in metres already)
export function gaitPose(w, extra = {}) { return { x: w.x, z: w.z, yaw: w.yaw, legs: w.legs, lean: w.lean, shift: (w.shift || 0) * 0.004, arms: swingArms(w, w.vrel > 0.6 ? 1 : 0.6), headTurn: w.headTurn, ...extra }; }

// ---------- props ----------
const cvTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const printMat = (t, o = {}) => new THREE.MeshStandardMaterial({ map: t, alphaTest: 0.5, roughness: 0.7, side: THREE.DoubleSide, ...o });
let _ballTex = null;
function ballTex() { if (_ballTex) return _ballTex; _ballTex = cvTex(512, 256, (g, w, h) => { g.fillStyle = '#9a5a2a'; g.fillRect(0, 0, w, h); const r = (n) => (Math.sin(n * 91.7) * 43758.5) % 1; for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(60,30,10,${0.05 + Math.abs(r(i)) * 0.1})`; g.fillRect(Math.abs(r(i + 3)) * w, Math.abs(r(i + 7)) * h, 3, 3); }
  g.strokeStyle = '#3a1f0c'; g.lineWidth = 5; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(i * w / 6, 0); g.bezierCurveTo(i * w / 6 + 40, h * 0.3, i * w / 6 - 40, h * 0.7, i * w / 6, h); g.stroke(); } g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke();
  g.strokeStyle = '#e9dcc0'; g.lineWidth = 3; for (let k = 0; k < 6; k++) { g.beginPath(); g.moveTo(w * 0.47, h * 0.42 + k * 6); g.lineTo(w * 0.53, h * 0.42 + k * 6); g.stroke(); } }); return _ballTex; }
export function watchFace(sec) { return cvTex(512, 512, (g, w, h) => { g.clearRect(0, 0, w, h); const R = w / 2 - 6; g.fillStyle = '#f4efe2'; g.beginPath(); g.arc(w / 2, h / 2, R, 0, 7); g.fill(); g.lineWidth = 12; g.strokeStyle = '#2a2420'; g.stroke();
  g.fillStyle = '#2a2420'; for (let i = 0; i < 60; i++) { const a = i / 60 * Math.PI * 2, rr = R - 18; g.save(); g.translate(w / 2 + Math.sin(a) * rr, h / 2 - Math.cos(a) * rr); g.rotate(a); g.fillRect(-2.5, -(i % 5 ? 7 : 16), 5, i % 5 ? 14 : 32); g.restore(); }
  g.font = '900 46px Anton'; g.textAlign = 'center'; g.textBaseline = 'middle'; for (let i = 1; i <= 12; i++) { const a = i / 12 * Math.PI * 2; g.fillText(String(i * 5), w / 2 + Math.sin(a) * (R - 70), h / 2 - Math.cos(a) * (R - 70)); }
  const a = sec / 60 * Math.PI * 2; g.strokeStyle = '#c8302c'; g.lineWidth = 10; g.lineCap = 'round'; g.beginPath(); g.moveTo(w / 2 - Math.sin(a) * 40, h / 2 + Math.cos(a) * 40); g.lineTo(w / 2 + Math.sin(a) * (R - 40), h / 2 - Math.cos(a) * (R - 40)); g.stroke();
  g.fillStyle = '#c8302c'; g.beginPath(); g.arc(w / 2, h / 2, 16, 0, 7); g.fill(); }); }
export function paperTex(head = 'SANTIAGO') { return cvTex(800, 1040, (g, w, h) => { g.fillStyle = '#efe8d6'; g.fillRect(0, 0, w, h); g.fillStyle = '#1d1a17'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = '900 96px Big Shoulders, Anton'; g.fillText('LA CRONACA', w / 2, 70); g.fillRect(30, 125, w - 60, 6); g.font = '700 22px Manrope'; g.fillText('ROMA  ·  1962', w / 2, 150); g.fillRect(30, 168, w - 60, 3);
  g.font = '900 150px Anton'; g.fillText(head, w / 2, 270); g.fillStyle = '#6a6258'; g.fillRect(40, 360, w * 0.55, 300);
  g.fillStyle = '#3a342e'; for (let col = 0; col < 3; col++) for (let i = 0; i < 26; i++) { const x0 = col < 2 ? w * 0.62 + 0 : 40 + col * 0; if (col < 1) { g.fillRect(w * 0.62, 360 + i * 12, w * 0.33 - (i % 7 === 6 ? 60 : 0), 5); } else { g.fillRect(40 + (col - 1) * (w - 80) / 2, 690 + i * 12, (w - 120) / 2 - (i % 8 === 7 ? 70 : 0), 5); } void x0; } }); }
export function prop(kind) {
  const g = new THREE.Group(); const add = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m; };
  if (kind === 'whistle') { add(new THREE.CylinderGeometry(0.018, 0.018, 0.05, 12), std('#c9ccd1', { metalness: 0.8, roughness: 0.25 }), 0, 0.03, 0).rotation.z = Math.PI / 2; }
  if (kind === 'yellowCard' || kind === 'redCard') { const m = add(new THREE.BoxGeometry(0.075, 0.105, 0.004), new THREE.MeshStandardMaterial({ color: kind === 'yellowCard' ? '#ffd21f' : '#e0242b', roughness: 0.4, emissive: kind === 'yellowCard' ? '#3a2c00' : '#3a0000' }), 0, 0.07, 0); hull(m, true); }
  if (kind === 'bigYellow' || kind === 'bigRed') { const m = add(new THREE.BoxGeometry(0.75, 1.05, 0.02), new THREE.MeshStandardMaterial({ color: kind === 'bigYellow' ? '#ffd21f' : '#e0242b', roughness: 0.35, emissive: kind === 'bigYellow' ? '#4a3800' : '#4a0000' }), 0, 0, 0); hull(m); }
  if (kind === 'stopwatch') { const b = add(new THREE.CylinderGeometry(0.05, 0.05, 0.022, 40), std('#c9ccd1', { metalness: 0.85, roughness: 0.25 }), 0, 0, 0); b.rotation.x = Math.PI / 2; hull(b, true);
    add(new THREE.CylinderGeometry(0.009, 0.009, 0.022, 12), std('#c9ccd1', { metalness: 0.8 }), 0, 0.06, 0); add(new THREE.TorusGeometry(0.014, 0.004, 8, 16), std('#c9ccd1', { metalness: 0.8 }), 0, 0.078, 0);
    const face = add(new THREE.CircleGeometry(0.044, 40), printMat(watchFace(12)), 0, 0, 0.0115); face.userData.text = true; g.userData.face = face; }
  if (kind === 'pen') { add(new THREE.CylinderGeometry(0.006, 0.006, 0.13, 8), std('#1a1a1a'), 0, 0.05, 0); }
  if (kind === 'notebook') { add(new THREE.BoxGeometry(0.1, 0.14, 0.012), std('#e9e2cf'), 0, 0.06, 0); }
  if (kind === 'glove') { const m = add(new THREE.SphereGeometry(0.085, 20, 14), std('#c0262a', { roughness: 0.35 }), 0, 0.02, 0.01); m.scale.set(1, 1.1, 1.2); hull(m); add(new THREE.CylinderGeometry(0.045, 0.05, 0.06, 12), std('#f2efe8'), 0, -0.06, 0); }
  if (kind === 'ball') { const m = add(new THREE.SphereGeometry(0.11, 32, 20), new THREE.MeshStandardMaterial({ map: ballTex(), roughness: 0.55 }), 0, 0, 0); hull(m, true); }
  if (kind === 'newspaper') { const m = add(new THREE.PlaneGeometry(0.56, 0.73, 8, 1), printMat(paperTex()), 0, 0, 0); const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, -0.05 * Math.cos(p.getX(i) / 0.28 * Math.PI / 2)); m.geometry.computeVertexNormals(); m.userData.text = true; }
  if (kind === 'flag') { add(new THREE.CylinderGeometry(0.006, 0.006, 0.6, 6), std('#d8cfbf'), 0, 0.3, 0); add(new THREE.PlaneGeometry(0.36, 0.24), new THREE.MeshStandardMaterial({ map: chileFlagTex(), side: THREE.DoubleSide, roughness: 0.8 }), 0.18, 0.48, 0); }
  if (kind === 'bulb') { add(new THREE.SphereGeometry(0.12, 20, 14), new THREE.MeshStandardMaterial({ color: '#fff6c8', emissive: '#ffe27a', emissiveIntensity: 2 }), 0, 0, 0); add(new THREE.CylinderGeometry(0.05, 0.05, 0.08, 12), std('#9a9a9a', { metalness: 0.7 }), 0, -0.13, 0); }
  return { obj: g, kind };
}
let _flag = null; export function chileFlagTex() { if (_flag) return _flag; const c = document.createElement('canvas'); c.width = 300; c.height = 200; const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, 300, 100); g.fillStyle = '#d52b1e'; g.fillRect(0, 100, 300, 100); g.fillStyle = '#0039a6'; g.fillRect(0, 0, 100, 100); g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 12 : 30; g.lineTo(50 + Math.cos(a) * r, 50 + Math.sin(a) * r); } g.fill();
  _flag = new THREE.CanvasTexture(c); _flag.colorSpace = THREE.SRGBColorSpace; return _flag; }

// ---------- cast (kits from 1962: Chile red/blue/white, Italy blue/white/blue) ----------
export const KIT = {
  chile: { top: '#e0412e', shorts: '#2446b0', socks: '#f2efe8', collar: '#ffffff', crest: 'chile', shortsTop: 0.32 },
  italia: { top: '#2a5ad2', shorts: '#f6efe2', socks: '#1f45a0', collar: '#ffffff', crest: 'italia', shortsTop: 0.31 },
  wasit: { shortsTop: 0.31, top: '#1c1c20', shorts: '#16161a', socks: '#16161a', collar: '#f2f2f2', badgeW: true, whistle: true },
  polisi: { top: '#64702f', shorts: '#57622a', socks: '#4e5826', belt: '#5a3a1e', buttons: '#d4a531', strap: '#6a4424', shoes: '#2a1a10', shortsTop: 0.2 },
};
