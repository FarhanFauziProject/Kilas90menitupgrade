// gaya-final rig: Farhan's cartoon Ronaldo + the Aerox photo-sprites as camera-facing cards in the three.js world.
// Ronaldo is composed per frame on a canvas from the cleaned pack (tools/prep_aset.py): body view without arms/head, rubber-hose arms
// drawn here ending in the pack's hands, sleeves over the arm roots, a neck, and the pack's head for the view + expression.
// Aerox: the sprite whose angle matches the camera (front, 3/4 left/right, side-left, rear). A bike + rider card for riding shots.
import * as THREE from '../lib/three.module.js';

export let META = null;
const IMG = {};
const FIX = '../assets/ronaldo/fixed/', AXF = '../assets/aerox/fixed/';
const NAMES = ['body_front', 'body_r45', 'body_back', 'sleeveL_front', 'sleeveR_front', 'sleeveL_r45', 'sleeveR_r45', 'ride_side', 'siuu_ready', 'siuu_jump', 'siuu_siuu',
  'hand_open', 'hand_point', 'hand_thumb', 'hand_fist', 'head_front_kaget',
  ...['front', 'r45'].flatMap((v) => ['neutral', 'smile', 'smug', 'shout'].map((e) => `head_${v}_${e}`))];
const AX = ['front', 'rear', 'side_left', 'tq_left', 'tq_right'];
export async function preloadRig() {
  META = await (await fetch('gf/rig_meta.json')).json();
  const one = (key, src) => new Promise((ok) => { const i = new Image(); i.onload = () => { IMG[key] = i; ok(); }; i.onerror = () => { console.log('ERR image ' + src); ok(); }; i.src = src; });
  await Promise.all([...NAMES.map((n) => one(n, FIX + n + '.png')), ...AX.map((v) => one('aerox_' + v, AXF + 'aerox_' + v + '.png'))]);
  return Object.keys(IMG).length;
}
export const img = (k) => IMG[k];

// ---------------- card plumbing (same idea as sz/cards.js) ----------------
const ndCard = (map) => new THREE.ShaderMaterial({ uniforms: { map: { value: map } }, side: THREE.DoubleSide,
  vertexShader: `#include <common>
    #include <logdepthbuf_pars_vertex>
    varying vec2 vUv; varying float vD; void main(){ vUv=uv; vec4 mv = modelViewMatrix*vec4(position,1.); vD=-mv.z; gl_Position=projectionMatrix*mv;
    #include <logdepthbuf_vertex>
    }`,
  fragmentShader: `#include <logdepthbuf_pars_fragment>
    uniform sampler2D map; varying vec2 vUv; varying float vD; void main(){
    #include <logdepthbuf_fragment>
    if(texture2D(map,vUv).a<.5) discard; gl_FragColor=vec4(0.,0.,0.,vD); }` });
export { ndCard };
function makeCard(pw, ph, wM, hM, o = {}) {
  const c = document.createElement('canvas'); c.width = pw; c.height = ph;
  const g = c.getContext('2d'); const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const geo = new THREE.PlaneGeometry(wM, hM); geo.translate(0, hM / 2 - (o.foot || 0), 0);
  const m = new THREE.MeshLambertMaterial({ map: tex, alphaTest: 0.5, side: THREE.DoubleSide, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: o.emi ?? 0.42 });
  const me = new THREE.Mesh(geo, m); me.castShadow = true; me.receiveShadow = false;
  me.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.5 });
  me.userData.card = true; me.userData.nd = ndCard(tex);
  return { c, g, tex, me };
}
// turn a card to the camera around y and lean it back part of the camera pitch (feet stay planted)
function faceCam(me, cam, tilt = 0.55, lift = 0.9) {
  const dx = cam.position.x - me.position.x, dz = cam.position.z - me.position.z, dy = cam.position.y - (me.position.y + lift);
  me.rotation.set(-Math.atan2(dy, Math.hypot(dx, dz)) * tilt, Math.atan2(dx, dz), 0, 'YXZ');
}
const wrapD = (d) => (((d + 180) % 360) + 360) % 360 - 180;
export function relYaw(face, x, z, cam) { return wrapD(face - Math.atan2(cam.position.x - x, cam.position.z - z) * 180 / Math.PI); }

// ---------------- Ronaldo ----------------
const DW = 1500, DH = 1500, RES = 1.7, FOOTY = 1440;   // design px = body-sprite px; soles at y = FOOTY, body centred at x = DW/2
const HM = 1.92;                                         // metres for 1024 design px (sprite height incl. hair); with the cartoon's short legs this puts the Aerox seat at his waist
const HANDK = { open: 0.205, point: 0.2, thumb: 0.2, fist: 0.2 };
const INK = '#151214';
const D2R = Math.PI / 180;
export class Rona {
  constructor() { const hM = HM * DH / 1024, wM = hM * DW / DH; Object.assign(this, makeCard(Math.round(DW * RES), Math.round(DH * RES), wM, hM, { foot: HM * (DH - FOOTY) / 1024 })); this.root = this.me; this.hM = hM; this.wM = wM; }
  place(x, z, cam, y = 0) { this.me.position.set(x, y, z); faceCam(this.me, cam); }
  // world point of a design-px spot on the card (for effects that sit on him)
  spot(x, y) { const v = new THREE.Vector3((x / DW - 0.5) * this.wM, (1 - y / DH) * this.hM - HM * (DH - FOOTY) / 1024, 0.05); this.me.updateMatrixWorld(); return this.me.localToWorld(v); }
  draw(s) {
    const g = this.g; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, this.c.width, this.c.height); g.setTransform(RES, 0, 0, RES, 0, 0);
    g.save(); drawRona(g, s); g.restore(); this.tex.needsUpdate = true;
  }
}
function arm(g, P, H, side, o, M, part) {
  // two-bone rubber-hose arm from shoulder P to wrist H; the elbow bows out to the character's outer side (side -1 screen-left, +1 right)
  const L = o.len ?? 232, d = Math.hypot(H[0] - P[0], H[1] - P[1]), u = [(H[0] - P[0]) / (d || 1), (H[1] - P[1]) / (d || 1)];
  const reach = Math.min(d, L * 0.995), bow = Math.sqrt(Math.max(0, (L / 2) ** 2 - (reach / 2) ** 2)) * (o.bend ?? 1);
  const n = [-u[1], u[0]], sg = (n[0] * side >= 0 ? 1 : -1) * (o.flip ? -1 : 1);
  const E = [(P[0] + H[0]) / 2 + n[0] * bow * sg, (P[1] + H[1]) / 2 + n[1] * bow * sg], C = [2 * E[0] - (P[0] + H[0]) / 2, 2 * E[1] - (P[1] + H[1]) / 2];
  if (part !== 'hand') for (const [w, col] of [[58, INK], [42, M.skin]]) { g.beginPath(); g.moveTo(...P); g.quadraticCurveTo(...C, ...H); g.lineWidth = w; g.strokeStyle = col; g.lineCap = 'round'; g.stroke(); }
  // hand: the pack's drawing, wrist on H, fingers along the forearm (+ roll); the screen-right hand is mirrored
  if (part === 'hose') return E;
  const kind = o.hand || 'open', hm = META['hand_' + kind], im = IMG['hand_' + kind]; if (!im) return E;
  const fd = [H[0] - E[0], H[1] - E[1]], k = (o.hk ?? 1) * HANDK[kind];
  g.save(); g.translate(...H); let a = Math.atan2(fd[1], fd[0]) + (o.roll || 0) * D2R;
  if (side > 0) { g.scale(-1, 1); a = Math.PI - a; }
  if (o.mirror) { g.scale(-1, 1); a = Math.PI - a; }
  g.rotate(a - Math.atan2(hm.dir[1], hm.dir[0])); g.scale(k, k); g.drawImage(im, -hm.wrist[0], -hm.wrist[1]); g.restore();
  return E;
}
// props held in the hands: the payslip and the motorbike key
function heldProp(g, p) {
  g.save(); g.translate(...p.at); g.rotate((p.rot || 0) * D2R); g.scale(p.s || 1, p.s || 1);
  if (p.kind === 'slip') {
    const w = 330, h = 400; g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(-w / 2 + 10, -h / 2 + 12, w, h);
    g.fillStyle = '#fbf8ef'; g.strokeStyle = INK; g.lineWidth = 7; g.beginPath(); g.rect(-w / 2, -h / 2, w, h); g.fill(); g.stroke();
    g.fillStyle = '#0e2a6e'; g.fillRect(-w / 2 + 4, -h / 2 + 4, w - 8, 56); g.fillStyle = '#ffd84a'; g.font = '400 40px Anton'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('SLIP GAJI', 0, -h / 2 + 33);
    g.fillStyle = '#5c5a55'; g.font = '800 22px Manrope'; g.fillText('AL NASSR · 2025–2027', 0, -h / 2 + 86);
    g.fillStyle = '#1b1a19'; g.font = '800 25px Manrope'; g.fillText('GAJI POKOK / TAHUN', 0, -h / 2 + 126);
    g.fillStyle = '#c8261d'; g.font = '400 92px Anton'; g.fillText('€208 JT', 0, -h / 2 + 196);
    g.fillStyle = '#5c5a55'; g.font = '800 24px Manrope'; g.fillText('(dilaporkan)', 0, -h / 2 + 256);
    g.strokeStyle = 'rgba(0,0,0,.22)'; g.lineWidth = 4; for (const y of [300, 332, 362]) { g.beginPath(); g.moveTo(-w / 2 + 30, -h / 2 + y); g.lineTo(w / 2 - 30, -h / 2 + y); g.stroke(); }
  }
  if (p.kind === 'key') {
    g.fillStyle = '#1d1e22'; g.strokeStyle = INK; g.lineWidth = 6; g.beginPath(); g.roundRect(-38, -70, 76, 110, 22); g.fill(); g.stroke();
    g.fillStyle = '#2f5bd8'; g.beginPath(); g.roundRect(-24, -52, 48, 30, 8); g.fill();
    g.fillStyle = '#c9ced6'; g.beginPath(); g.roundRect(-11, 38, 22, 120, 6); g.fill(); g.stroke();
    g.beginPath(); g.arc(0, -86, 22, 0, 7); g.lineWidth = 8; g.strokeStyle = '#c9ced6'; g.stroke();
  }
  g.restore();
}
function drawRona(g, s) {
  const view = s.view || 'front';
  // full-body pose sprites (SIUU sequence, back view): one image, scaled to the same height, feet on FOOTY
  if (['ready', 'jump', 'siuu', 'back'].includes(view)) {
    const key = view === 'back' ? 'body_back' : 'siuu_' + view, im = IMG[key], m = META[key]; if (!im) return;
    const k = (view === 'jump' ? 0.9 : 1.0) * (s.k || 1), sx = s.spin ?? 1;
    g.translate(DW / 2, FOOTY - (s.bob || 0)); g.rotate((s.lean || 0) * D2R); g.scale(sx * k * (s.sx || 1), k * (s.sq || 1));
    g.drawImage(im, -m.w / 2, -m.foot); return;
  }
  const mir = view === 'r45m', bv = mir ? 'r45' : view, M = META['body_' + bv], body = IMG['body_' + bv]; if (!body) return;
  const sq = s.sq ?? 1;
  g.translate(DW / 2, FOOTY - (s.bob || 0)); g.rotate((s.lean || 0) * D2R); g.scale(1 / Math.sqrt(sq), sq); if (mir) g.scale(-1, 1); g.translate(-M.w / 2, -M.h);
  const L = s.armL || {}, R = s.armR || {}, HL = L.at || M.handL, HR = R.at || M.handR;
  const backArm = bv === 'r45' ? 'R' : null;   // 3/4: the screen-right arm is the far one
  if (backArm === 'R' || R.behind) arm(g, M.pivR, HR, 1, R, M);
  if (L.behind) arm(g, M.pivL, HL, -1, L, M);
  g.drawImage(body, 0, 0);
  if (mir) for (const [x0, y0, x1, y1] of M.nums || []) { g.save(); g.translate(x0 + x1, 0); g.scale(-1, 1); g.drawImage(body, x0, y0, x1 - x0, y1 - y0, x0, y0, x1 - x0, y1 - y0); g.restore(); }   // numbers read right way round
  // neck, then head (tilt around the neck)
  const N = M.neck; g.fillStyle = M.skin; g.strokeStyle = INK; g.lineWidth = 8;
  g.beginPath(); g.moveTo(N[0] - M.neckW / 2, N[1] + 16); g.lineTo(N[0] - M.neckW / 2 + 4, N[1] - 78); g.lineTo(N[0] + M.neckW / 2 - 4, N[1] - 78); g.lineTo(N[0] + M.neckW / 2, N[1] + 16); g.closePath(); g.fill();
  g.beginPath(); g.moveTo(N[0] - M.neckW / 2, N[1] + 4); g.lineTo(N[0] - M.neckW / 2 + 4, N[1] - 78); g.moveTo(N[0] + M.neckW / 2, N[1] + 4); g.lineTo(N[0] + M.neckW / 2 - 4, N[1] - 78); g.stroke();
  g.fillStyle = 'rgba(150,80,40,.28)'; g.fillRect(N[0] - M.neckW / 2 + 6, N[1] - 10, M.neckW - 12, 20);
  const ex = s.ex || 'neutral', hk = view === 'front' && ex === 'kaget' ? 'head_front_kaget' : `head_${bv}_${ex === 'kaget' ? 'shout' : ex}`, him = IMG[hk], hm = META[hk];
  const drawFrontArms = (part) => { if (!L.behind) arm(g, M.pivL, HL, -1, L, M, part); if (backArm !== 'R' && !R.behind) arm(g, M.pivR, HR, 1, R, M, part); };
  const mid = s.hold && s.hold.mid;
  if (s.hold && s.hold.under) heldProp(g, s.hold);
  if (mid) drawFrontArms('hose'); else if (!s.armsOverHead) drawFrontArms();
  for (const sd of ['L', 'R']) { const sl = IMG[`sleeve${sd}_${bv}`]; if (sl && !(bv === 'r45' && sd === 'R')) g.drawImage(sl, 0, 0); }
  if (mid) heldProp(g, s.hold);
  if (him) { const k = M.headW / hm.w; g.save(); g.translate(N[0], N[1] - 40); g.rotate((s.head || 0) * D2R); g.translate(-N[0] + (s.hx || 0), -(N[1] - 40) + (s.hy || 0));
    g.translate(M.headAt[0] - hm.w * k / 2, M.headAt[1]); if (mir && s.headFix) { g.translate(hm.w * k, 0); g.scale(-1, 1); } g.scale(k, k); g.drawImage(him, 0, 0); g.restore(); }
  if (mid) drawFrontArms('hand');
  if (s.armsOverHead) drawFrontArms();
  if (s.hold && !s.hold.under && !mid) heldProp(g, s.hold);
  if (s.sweat) { g.fillStyle = '#8fd3ff'; g.strokeStyle = INK; g.lineWidth = 5; const x = M.neck[0] + 150, y = 120; g.beginPath(); g.moveTo(x, y - 30); g.quadraticCurveTo(x + 22, y, x, y + 16); g.quadraticCurveTo(x - 22, y, x, y - 30); g.fill(); g.stroke(); }
}

// ---------------- Aerox ----------------
const AXH = 1.08;   // metres, ground to mirror top, every view (Aerox Alpha 1,17 m, scaled 0,92 to match the cartoon's proportions)
export function aeroxView(rel) {   // rel: bike heading relative to the camera (0 = facing camera, -90 = facing screen-left)
  const a = Math.abs(rel); if (a < 22.5) return 'front'; if (a > 140) return 'rear';
  if (rel < 0) return a < 67.5 ? 'tq_left' : 'side_left';
  return a < 67.5 ? 'tq_right' : 'side_left';   // no right side view in the pack: shots keep bikes out of 70..140
}
export class Motor {
  constructor() { const pw = 1400, ph = 1560, hM = AXH * ph / 1004; Object.assign(this, makeCard(pw, ph, hM * pw / ph, hM, { emi: 0.3 })); this.root = this.me; this.hM = hM; this.view = null; }
  place(x, z, cam, y = 0) { this.me.position.set(x, y, z); faceCam(this.me, cam, 0.35, 0.5); }
  draw(st, cam) {
    const view = st.view || aeroxView(relYaw(st.face || 0, st.x, st.z, cam)); const key = 'aerox_' + view, im = IMG[key], m = META[key];
    if (!im) return; const g = this.g, W = this.c.width, H = this.c.height; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H);
    // every view: 1004 card px from the lowest tyre pixel to the mirror tops = AXH metres; tyres on the card's bottom edge
    const dh = 1004 * m.h / (m.bottom + 1 - m.top), dw = m.w * dh / m.h;
    g.save(); g.translate(W / 2 - dw / 2 + (st.dx || 0), H - 2 - dh * (m.bottom + 1) / m.h); g.drawImage(im, 0, 0, dw, dh);
    // spinning wheels (side view): cut each rim disc out and draw it back rotated, three ghost copies = spoke blur
    if (st.roll !== undefined && m.wheels) { const k = dw / m.w;
      for (const [cx, cy, r] of m.wheels) { g.save(); g.beginPath(); g.arc(cx * k, cy * k, r * k, 0, 7); g.clip(); g.clearRect((cx - r) * k, (cy - r) * k, 2 * r * k, 2 * r * k);
        for (const [da, al] of [[0, 1], [0.09, 0.45], [0.18, 0.25]]) { g.save(); g.globalAlpha = al; g.translate(cx * k, cy * k); g.rotate(st.roll / (r * k * AXH / 1004) + da); g.translate(-cx * k, -cy * k); g.drawImage(im, 0, 0, dw, dh); g.restore(); }
        g.restore(); } }
    g.restore();
    if (st.rider && view === 'side_left') this.drawRider(g, W, H, dh, dw, m, st);
    if (st.tag) drawTag(g, W, H, dh, dw, view, st.tag);
    this.tex.needsUpdate = true; this.view = view;
  }
  drawRider(g, W, H, dh, dw, m, st) {
    const r = IMG.ride_side, rm = META.ride_side; if (!r) return; const k = dh / m.h;   // card px per bike-sprite px
    g.save(); g.translate(W / 2 - dw / 2 + 640 * k, H - 2 - dh * (m.bottom + 1) / m.h + 288 * k + (st.bob || 0)); g.rotate((10 + (st.lean || 0)) * D2R); g.scale(0.95 * k, 0.95 * k);
    g.drawImage(r, -250, -592); g.restore();
  }
}
function drawTag(g, W, H, dh, dw, view, t) {   // paper price tag on a string, hanging from the left mirror
  const k = dh / 1024, ax = view === 'tq_right' ? W / 2 + dw * 0.33 : W / 2 - dw * 0.32, ay = H - dh + 70 * k, sw = Math.sin(t.sw || 0) * 0.12;
  g.save(); g.translate(ax, ay); g.rotate(sw); g.strokeStyle = '#f2efe6'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 120 * k); g.stroke();
  g.translate(0, 120 * k); g.rotate(-0.06); const w = 300 * k, h = 150 * k; g.fillStyle = '#fff6d8'; g.strokeStyle = '#151214'; g.lineWidth = 6 * k;
  g.beginPath(); g.moveTo(-w / 2 + 26 * k, 0); g.lineTo(w / 2, 0); g.lineTo(w / 2, h); g.lineTo(-w / 2 + 26 * k, h); g.lineTo(-w / 2, h / 2); g.closePath(); g.fill(); g.stroke();
  g.beginPath(); g.arc(-w / 2 + 34 * k, h / 2, 9 * k, 0, 7); g.stroke();
  g.fillStyle = '#c8261d'; g.font = `900 ${70 * k}px Anton`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t.txt || 'Rp 30,7 JT', 18 * k, h * 0.42);
  g.fillStyle = '#3b3934'; g.font = `800 ${24 * k}px Manrope`; g.fillText(t.sub || 'OTR JAKARTA', 18 * k, h * 0.8); g.restore();
}
