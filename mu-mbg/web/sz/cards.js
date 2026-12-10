// 2D cartoon cards in the 3D world (Segment Zero look, our own characters): round white heads, dark ink,
// stick limbs, ball hands, costume shapes with stitching. Drawn on a canvas every frame, shown as a camera-facing
// card that takes the scene light and casts a silhouette shadow. Effects / markers are unlit cards.
import * as THREE from '../lib/three.module.js';
import { drawRig, UJANG, BOS, PETUGAS, PEMAIN, drawPemain, STEWARD, ANAK } from './rig2.js';

export const DW = 1300, DH = 1000, OFF = 350;  // design units (character drawn centred at x = 300 + OFF; wide so big swings and flails never clip); soles at y = 975
const RES = 1.6;                              // canvas px per design unit
const INK = '#1c1517', SKIN = '#fbf7f0', SKIN2 = '#e6ded3';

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

function makeCard(wDesign, hDesign, heightM, lit) {
  const c = document.createElement('canvas'); c.width = Math.round(wDesign * RES); c.height = Math.round(hDesign * RES);
  const g = c.getContext('2d'); const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const wM = heightM * wDesign / hDesign;
  const geo = new THREE.PlaneGeometry(wM, heightM); geo.translate(0, heightM / 2, 0);
  const m = lit
    ? new THREE.MeshLambertMaterial({ map: tex, alphaTest: 0.5, side: THREE.DoubleSide, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 0.42 })
    : new THREE.MeshBasicMaterial({ map: tex, alphaTest: 0.5, side: THREE.DoubleSide, toneMapped: false });
  const me = new THREE.Mesh(geo, m); me.castShadow = !!lit; me.receiveShadow = !!lit;
  me.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.5 });
  me.userData.card = true; me.userData.nd = ndCard(tex);
  return { c, g, tex, me, wM };
}
// turn the card to the camera around y, and lean it back part of the camera's pitch (feet stay planted) so a high camera
// does not squash the drawing
function faceCam(me, cam, tilt = 0.6) { const dx = cam.position.x - me.position.x, dz = cam.position.z - me.position.z, dy = cam.position.y - (me.position.y + 0.86);
  me.rotation.set(-Math.atan2(dy, Math.hypot(dx, dz)) * tilt, Math.atan2(dx, dz), 0, 'YXZ'); }
// effects are graphics, not world: in the depth pass they sit exactly at the focus distance so DOF never blurs them
const ndFx = (map) => new THREE.ShaderMaterial({ uniforms: { map: { value: map }, fd: { value: 5 } }, side: THREE.DoubleSide, depthTest: false, depthWrite: false,
  vertexShader: `#include <common>
    #include <logdepthbuf_pars_vertex>
    varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    #include <logdepthbuf_vertex>
    }`,
  fragmentShader: `#include <logdepthbuf_pars_fragment>
    uniform sampler2D map; uniform float fd; varying vec2 vUv; void main(){
    #include <logdepthbuf_fragment>
    if(texture2D(map,vUv).a<.5) discard; gl_FragColor=vec4(0.,0.,0.,fd); }` });

// ---------------- drawing helpers ----------------
const P = (g, pts, close = true) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); if (close) g.closePath(); };
const LW = 0.9;
function inked(g, fill, lw = 7, path) { path(); if (fill) { g.fillStyle = fill; g.fill(); } g.lineWidth = lw * LW; g.strokeStyle = INK; g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke(); }
function stitch(g, path, col = 'rgba(255,255,255,.55)', lw = 3) { g.save(); g.setLineDash([11, 8]); g.lineWidth = lw; g.strokeStyle = col; path(); g.stroke(); g.restore(); }
function limb(g, a, b, c, lw = 10, col = INK) { g.beginPath(); g.moveTo(...a); if (c) g.quadraticCurveTo(...c, ...b); else g.lineTo(...b); g.lineWidth = lw * 0.85; g.strokeStyle = col; g.lineCap = 'round'; g.stroke(); }
function hand(g, x, y, r = 25) { inked(g, SKIN, 6, () => { g.beginPath(); g.arc(x, y, r, 0, 7); }); g.fillStyle = 'rgba(0,0,0,.08)'; g.beginPath(); g.arc(x + 5, y + 6, r * 0.62, 0, 7); g.fill(); }
function shoe(g, x, y, dir, col, roll = 0) { g.save(); if (roll) { g.translate(x, y - 9); g.rotate(roll); g.translate(-x, -(y - 9)); } inked(g, col, 6, () => { g.beginPath(); g.roundRect(x - 26 + dir * 8, y - 22, 52, 26, [14, 14, 6, 6]); }); g.restore(); }

// ---------------- faces ----------------
export function drawFace(g, ex, cx, cy, R, blink = 0) {
  g.save(); g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = INK; g.fillStyle = INK;
  const eL = cx - R * 0.33, eR = cx + R * 0.3, ey = cy - R * 0.06, d = R * 0.085;
  const dot = (x, y, r = d) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  const lid = (x, y, w, k) => { g.lineWidth = 6; g.beginPath(); g.moveTo(x - w, y - k); g.lineTo(x + w, y - k * 0.6); g.stroke(); };
  const closed = (x, y) => { g.lineWidth = 6; g.beginPath(); g.arc(x, y - 4, d * 1.3, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke(); };
  if (blink > 0.5 && ex !== 'effort' && ex !== 'happy') { closed(eL, ey); closed(eR, ey); }
  else if (ex === 'smug') { dot(eL, ey + 4); dot(eR, ey + 4); g.fillStyle = SKIN; g.fillRect(eL - d * 1.6, ey - d * 2.2, d * 3.2, d * 2.0); g.fillRect(eR - d * 1.6, ey - d * 2.2, d * 3.2, d * 2.0); g.fillStyle = INK;
    lid(eL, ey + 1, d * 1.6, 0); lid(eR, ey + 1, d * 1.6, 0); g.lineWidth = 5; g.beginPath(); g.moveTo(eR - d * 1.6, ey - d * 3.4); g.quadraticCurveTo(eR, ey - d * 4.6, eR + d * 1.8, ey - d * 3.2); g.stroke();
    g.lineWidth = 6; g.beginPath(); g.moveTo(cx - R * 0.22, cy + R * 0.38); g.quadraticCurveTo(cx + R * 0.05, cy + R * 0.5, cx + R * 0.3, cy + R * 0.26); g.stroke(); }
  else if (ex === 'effort') { g.lineWidth = 7; for (const [x, s] of [[eL, 1], [eR, -1]]) { g.beginPath(); g.moveTo(x - s * d * 1.6, ey - d * 1.5); g.lineTo(x + s * d * 0.9, ey); g.lineTo(x - s * d * 1.6, ey + d * 1.5); g.stroke(); }
    inked(g, '#ffffff', 5, () => { g.beginPath(); g.roundRect(cx - R * 0.3, cy + R * 0.26, R * 0.6, R * 0.22, 8); }); g.lineWidth = 3; g.beginPath(); for (let i = 1; i < 4; i++) { g.moveTo(cx - R * 0.3 + i * R * 0.15, cy + R * 0.26); g.lineTo(cx - R * 0.3 + i * R * 0.15, cy + R * 0.48); } g.moveTo(cx - R * 0.3, cy + R * 0.37); g.lineTo(cx + R * 0.3, cy + R * 0.37); g.stroke();
    sweat(g, cx + R * 0.62, cy - R * 0.36, R * 0.13); }
  else if (ex === 'shock') { for (const x of [eL, eR]) { inked(g, '#ffffff', 5, () => { g.beginPath(); g.ellipse(x, ey, d * 2.1, d * 2.5, 0, 0, 7); }); g.fillStyle = INK; dot(x, ey + 2, d * 0.75); }
    g.lineWidth = 5; g.beginPath(); g.moveTo(eL - d * 2, ey - d * 4); g.lineTo(eL + d * 1.6, ey - d * 4.6); g.moveTo(eR - d * 1.6, ey - d * 4.6); g.lineTo(eR + d * 2, ey - d * 4); g.stroke();
    inked(g, '#3a1416', 5, () => { g.beginPath(); g.ellipse(cx, cy + R * 0.42, R * 0.13, R * 0.17, 0, 0, 7); }); sweat(g, cx - R * 0.66, cy - R * 0.3, R * 0.13); }
  else if (ex === 'happy') { g.lineWidth = 7; for (const x of [eL, eR]) { g.beginPath(); g.arc(x, ey + 6, d * 1.5, 1.15 * Math.PI, 1.85 * Math.PI); g.stroke(); }
    inked(g, '#3a1416', 5, () => { g.beginPath(); g.moveTo(cx - R * 0.28, cy + R * 0.24); g.quadraticCurveTo(cx, cy + R * 0.66, cx + R * 0.28, cy + R * 0.24); g.closePath(); });
    g.fillStyle = '#e36a6a'; g.beginPath(); g.ellipse(cx, cy + R * 0.42, R * 0.11, R * 0.06, 0, 0, 7); g.fill(); }
  else if (ex === 'tired') { dot(eL, ey + 3); dot(eR, ey + 3); g.fillStyle = SKIN; g.fillRect(eL - d * 1.6, ey - d * 2.3, d * 3.2, d * 2.2); g.fillRect(eR - d * 1.6, ey - d * 2.3, d * 3.2, d * 2.2); lid(eL, ey + 1, d * 1.5, -2); lid(eR, ey + 1, d * 1.5, 2);
    g.lineWidth = 6; g.beginPath(); g.moveTo(cx - R * 0.16, cy + R * 0.38); g.lineTo(cx + R * 0.16, cy + R * 0.36); g.stroke(); }
  else { dot(eL, ey); dot(eR, ey); g.lineWidth = 6; g.beginPath(); g.moveTo(cx - R * 0.17, cy + R * 0.34); g.quadraticCurveTo(cx, cy + R * 0.42, cx + R * 0.17, cy + R * 0.34); g.stroke(); }
  g.restore();
}
function sweat(g, x, y, s) { inked(g, '#8fd3ff', 4, () => { g.beginPath(); g.moveTo(x, y - s * 1.4); g.quadraticCurveTo(x + s, y, x, y + s * 0.7); g.quadraticCurveTo(x - s, y, x, y - s * 1.4); }); }
function head(g, cx, cy, R) {
  inked(g, SKIN, 7.5, () => { g.beginPath(); g.ellipse(cx, cy, R, R * 0.97, 0, 0, 7); });
  const gr = g.createRadialGradient(cx - R * 0.35, cy - R * 0.4, R * 0.2, cx, cy, R * 1.05); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(120,100,90,.16)');
  g.fillStyle = gr; g.beginPath(); g.ellipse(cx, cy, R - 3, R * 0.97 - 3, 0, 0, 7); g.fill();
}

// ---------------- characters ----------------
// pose: { ex, blink, armL:[x,y], armR:[x,y] (hand positions, design units), tool:'wrench'|'hammer'|null, toolAng, legs:[dxL,dxR], lean }
export const CHARS = {
  ujangR(g, s) { drawRig(g, UJANG, s); },   // the 2.5D rig (turns, hand poses, visemes): sz/rig2.js
  bosR(g, s) { drawRig(g, BOS, s); },
  petugasR(g, s) { drawRig(g, PETUGAS, s); },   // generic kitchen staff (petugasR1, petugasR2 ...)
  pemainR(g, s) { drawPemain(g, s); },
  satpamR(g, s) { drawRig(g, STEWARD, s); },
  anakR(g, s) { drawRig(g, ANAK, s); },   // a schoolkid in uniform (anakR1 ...)   // stadium steward in a hi-vis vest (satpamR1 ...)   // footballer in a plain red kit + hairnet (pemainR1 ...)
  ujang(g, s) {   // mechanic: backwards red cap, navy coverall with name patch, oil smudge
    const cx = 300, hy = 230, R = 112, R_ = rig(g, s), c = R_.crouch;
    // legs: rubber-hose trousers from the hips (they sink when he crouches) to the feet (which can lift and step)
    for (const [x0, ft, sg] of [[262, R_.fl, -1], [338, R_.fr, 1]]) {
      const hip = [x0, 646 + c], ank = [x0 + ft[0], 935 - ft[1]], kn = knee(hip, ank, 290, s.kneeDir || sg * (R_.kneeOut || 1));
      hose(g, hip, kn, ank, 46, '#30486f'); stitch(g, () => { g.beginPath(); g.moveTo(hip[0] + sg * 12, hip[1] + 14); g.quadraticCurveTo(kn[0] + sg * 12, kn[1], ank[0] + sg * 11, ank[1] - 12); }, 'rgba(255,255,255,.4)', 2.5);
      inked(g, '#273c5e', 5, () => { g.beginPath(); g.roundRect(ank[0] - 25, ank[1] - 22, 50, 22, 5); });
      shoe(g, ank[0], ank[1] + 40, s.shoeDir || sg, '#5b3a26', ft[2] || 0); }
    torso(g, R_, 300, 650 + c, () => {
      const shL = [222, 400], shR = [378, 400], hl = s.armL || [190, 600], hr = s.armR || [410, 600];
      arm(g, shL, hl, -1, s.elbL); arm(g, shR, hr, 1, s.elbR);
      const body = () => { g.beginPath(); g.moveTo(224, 360); g.lineTo(376, 360); g.quadraticCurveTo(392, 360, 392, 380); g.lineTo(396, 640); g.quadraticCurveTo(396, 662, 372, 662); g.lineTo(228, 662); g.quadraticCurveTo(204, 662, 204, 640); g.lineTo(208, 380); g.quadraticCurveTo(208, 360, 224, 360); g.closePath(); };
      inked(g, '#36507e', 7.5, body);
      g.save(); body(); g.clip(); const sh = g.createLinearGradient(200, 0, 400, 0); sh.addColorStop(0, 'rgba(255,255,255,.08)'); sh.addColorStop(1, 'rgba(0,0,30,.22)'); g.fillStyle = sh; g.fillRect(200, 350, 200, 320);
      g.fillStyle = 'rgba(20,16,14,.35)'; g.beginPath(); g.ellipse(348, 610, 30, 16, 0.4, 0, 7); g.fill(); g.beginPath(); g.ellipse(232, 470, 14, 9, -0.3, 0, 7); g.fill(); g.restore();
      stitch(g, () => { g.beginPath(); g.moveTo(300, 372); g.lineTo(300, 650); });
      stitch(g, () => { g.beginPath(); g.roundRect(218, 372, 164, 278, 14); });
      inked(g, '#2c4268', 5, () => { g.beginPath(); g.roundRect(318, 420, 56, 50, 6); }); stitch(g, () => { g.beginPath(); g.roundRect(324, 426, 44, 38, 4); }, 'rgba(255,255,255,.5)', 2.5);
      inked(g, '#f4efe4', 4, () => { g.beginPath(); g.roundRect(232, 418, 60, 24, 4); }); g.fillStyle = '#c0392b'; g.font = '900 15px Montserrat'; g.textAlign = 'center'; g.fillText('UJANG', 262, 436);
      inked(g, '#c94a3c', 4, () => { g.beginPath(); g.moveTo(380, 520); g.lineTo(400, 512); g.lineTo(404, 560); g.lineTo(384, 566); g.closePath(); });
      inked(g, '#2a3a5c', 6, () => { g.beginPath(); g.roundRect(212, 536, 176, 22, 6); }); inked(g, '#d9a23a', 4, () => { g.beginPath(); g.roundRect(286, 534, 28, 26, 5); });
      inked(g, '#36507e', 6, () => { P(g, [[252, 352], [300, 392], [348, 352], [330, 344], [300, 370], [270, 344]]); });
      headGroup(g, R_, cx, hy, () => {
        head(g, cx, hy, R);
        g.save(); g.translate(cx, hy - R * 0.5); g.rotate((R_.capLag || 0) * Math.PI / 180); g.translate(-cx, -(hy - R * 0.5));
        inked(g, '#d23b2f', 7, () => { g.beginPath(); g.moveTo(cx - R * 0.98, hy - R * 0.18); g.bezierCurveTo(cx - R * 0.95, hy - R * 1.18, cx + R * 0.95, hy - R * 1.18, cx + R * 0.98, hy - R * 0.2); g.quadraticCurveTo(cx, hy - R * 0.34, cx - R * 0.98, hy - R * 0.18); });
        g.save(); g.translate(cx - R * 0.92, hy - R * 0.2); g.rotate((R_.capLag || 0) * 2.2 * Math.PI / 180); g.translate(-(cx - R * 0.92), -(hy - R * 0.2));
        inked(g, '#b02e25', 6, () => { g.beginPath(); g.moveTo(cx - R * 0.9, hy - R * 0.26); g.quadraticCurveTo(cx - R * 1.45, hy - R * 0.22, cx - R * 1.5, hy - R * 0.02); g.quadraticCurveTo(cx - R * 1.2, hy - R * 0.06, cx - R * 0.94, hy - R * 0.12); }); g.restore();
        stitch(g, () => { g.beginPath(); g.moveTo(cx, hy - R * 0.98); g.lineTo(cx, hy - R * 0.32); }, 'rgba(255,255,255,.55)'); g.restore();
        g.fillStyle = 'rgba(20,16,14,.28)'; g.beginPath(); g.ellipse(cx + R * 0.52, hy + R * 0.2, R * 0.16, R * 0.09, 0.3, 0, 7); g.fill();
        drawFace(g, s.ex || 'neutral', cx + 4 + (R_.look || 0) * 14, hy + 8 + (s.lookY || 0) * 14, R, s.blink || 0);
        if (s.sweat) sweat(g, cx + R * 0.86, hy - R * 0.36, 16);
      });
      if (s.trail) s.trail.forEach(([x, y, a], i) => { g.save(); g.globalAlpha = 0.12 + 0.22 * (i + 1) / s.trail.length; tool(g, s.tool, [x, y], a, true); g.restore(); });
      tool(g, s.tool, s.toolSide === 'L' ? hl : hr, s.toolAng ?? -0.6); hand(g, ...hl); hand(g, ...hr);
    });
  },
  bos(g, s) {   // boss: slick side-parted hair, thin moustache, cream suit, red tie, gold chain + watch, shades on the head
    const cx = 300, hy = 228, R = 110, R_ = rig(g, s), c = R_.crouch;
    for (const [x0, ft, sg] of [[276, R_.fl, -1], [324, R_.fr, 1]]) {
      const hip = [x0, 700 + c], ank = [x0 + ft[0] - sg * 8, 952 - ft[1]], kn = knee(hip, ank, 252, s.kneeDir || sg * (R_.kneeOut || 1));
      g.beginPath(); g.moveTo(...hip); g.quadraticCurveTo(...kn, ...ank); g.lineWidth = 11 * 0.85; g.strokeStyle = '#3a3330'; g.lineCap = 'round'; g.stroke();
      shoe(g, ank[0], ank[1] + 23, s.shoeDir || sg, '#1d1a1a', ft[2] || 0); }
    torso(g, R_, 300, 700 + c, () => {
      const shL = [220, 395], shR = [380, 395], hl = s.armL || [196, 610], hr = s.armR || [404, 610];
      arm(g, shL, hl, -1, s.elbL); arm(g, shR, hr, 1, s.elbR);
      const coat = () => { g.beginPath(); g.moveTo(222, 356); g.lineTo(378, 356); g.quadraticCurveTo(394, 358, 394, 378); g.lineTo(402, 690); g.quadraticCurveTo(402, 712, 380, 712); g.lineTo(220, 712); g.quadraticCurveTo(198, 712, 198, 690); g.lineTo(206, 378); g.quadraticCurveTo(206, 358, 222, 356); g.closePath(); };
      inked(g, '#e9dcc0', 7.5, coat);
      g.save(); coat(); g.clip(); const sh = g.createLinearGradient(200, 0, 400, 0); sh.addColorStop(0, 'rgba(255,255,255,.12)'); sh.addColorStop(1, 'rgba(60,40,10,.22)'); g.fillStyle = sh; g.fillRect(196, 350, 210, 370); g.restore();
      inked(g, '#ffffff', 5, () => { P(g, [[262, 356], [300, 470], [338, 356]]); });
      inked(g, '#c0392b', 5, () => { P(g, [[292, 372], [308, 372], [314, 452], [300, 474], [286, 452]]); });
      inked(g, '#e9dcc0', 6, () => { P(g, [[256, 356], [300, 480], [270, 520], [226, 380]]); }); inked(g, '#e9dcc0', 6, () => { P(g, [[344, 356], [300, 480], [330, 520], [374, 380]]); });
      for (const y of [540, 600]) inked(g, '#c9a23a', 4, () => { g.beginPath(); g.arc(300, y, 9, 0, 7); });
      stitch(g, () => { g.beginPath(); g.moveTo(214, 690); g.lineTo(386, 690); }, 'rgba(120,90,40,.55)');
      inked(g, '#d8b0a8', 4, () => { g.beginPath(); g.roundRect(330, 410, 40, 10, 3); });
      g.strokeStyle = '#e8b830'; g.lineWidth = 5; g.beginPath(); g.arc(300, 362, 34, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke();
      headGroup(g, R_, cx, hy, () => {
        head(g, cx, hy, R);
        inked(g, '#2a1d18', 6.5, () => { g.beginPath(); g.moveTo(cx - R * 0.98, hy - R * 0.05);
          g.bezierCurveTo(cx - R * 1.05, hy - R * 0.75, cx - R * 0.55, hy - R * 1.12, cx - R * 0.05, hy - R * 1.08);
          g.bezierCurveTo(cx + R * 0.45, hy - R * 1.32, cx + R * 1.08, hy - R * 1.18, cx + R * 0.98, hy - R * 0.62);
          g.quadraticCurveTo(cx + R * 0.92, hy - R * 0.4, cx + R * 0.9, hy - R * 0.28);
          g.quadraticCurveTo(cx + R * 0.62, hy - R * 0.72, cx - R * 0.2, hy - R * 0.62);
          g.quadraticCurveTo(cx - R * 0.66, hy - R * 0.55, cx - R * 0.86, hy - R * 0.1); g.closePath(); });
        g.strokeStyle = 'rgba(255,255,255,.28)'; g.lineWidth = 4; g.beginPath(); g.moveTo(cx - R * 0.1, hy - R * 1.0); g.quadraticCurveTo(cx + R * 0.4, hy - R * 1.16, cx + R * 0.78, hy - R * 0.9); g.stroke();
        g.beginPath(); g.moveTo(cx - R * 0.55, hy - R * 0.86); g.quadraticCurveTo(cx - R * 0.3, hy - R * 0.98, cx - R * 0.12, hy - R * 0.94); g.stroke();
        g.strokeStyle = '#120c0a'; g.lineWidth = 3; g.beginPath(); g.moveTo(cx - R * 0.3, hy - R * 0.62); g.quadraticCurveTo(cx - R * 0.28, hy - R * 0.9, cx - R * 0.18, hy - R * 1.05); g.stroke();
        drawFace(g, s.ex || 'smug', cx + 2 + (R_.look || 0) * 14, hy + 10 + (s.lookY || 0) * 14, R, s.blink || 0);
        if (s.ex !== 'shock') { g.fillStyle = '#1e1716'; g.beginPath(); g.moveTo(cx - R * 0.28, hy + R * 0.33); g.quadraticCurveTo(cx, hy + R * 0.2, cx + R * 0.3, hy + R * 0.3); g.quadraticCurveTo(cx, hy + R * 0.28, cx - R * 0.28, hy + R * 0.33); g.fill(); }
        if (s.sweat) sweat(g, cx + R * 0.86, hy - R * 0.36, 16);
      });
      tool(g, s.tool, hr, s.toolAng ?? 0); hand(g, ...hl); hand(g, ...hr);
      inked(g, '#e8b830', 4, () => { g.beginPath(); g.roundRect(hl[0] - 14, hl[1] - 44, 28, 16, 4); });
    });
  },
};
// ---------------- rig: squash/stretch + lean around the feet, crouch, torso tilt, head tilt/bob, rubber-hose limbs ----------------
// pose extras: sq (1 = rest, <1 squashed, >1 stretched; volume kept), crouch (design units the hips sink), torso (deg), head (deg),
// headX/headY (offset), capLag (deg), look (-1..1 eyes left/right), feet:[[dx,lift],[dx,lift]] (or legacy legs:[dxL,dxR]), elbL/elbR (bend)
function rig(g, s) {
  const sq = s.sq ?? 1, sx = 1 / Math.sqrt(sq), lean = s.lean || 0;
  g.translate(300, 975); g.rotate(lean * Math.PI / 180); g.scale(sx, sq); g.translate(-300, -975);
  const lx = s.legs || [0, 0], f = s.feet || [[lx[0], 0], [lx[1], 0]];
  return { crouch: s.crouch || 0, torso: s.torso || 0, head: s.head || 0, headX: s.headX || 0, headY: s.headY || 0, capLag: s.capLag || 0, look: s.look || 0, fl: f[0], fr: f[1], kneeOut: s.kneeOut };
}
function torso(g, R_, px, py, draw) { g.save(); g.translate(0, R_.crouch); g.translate(px, py - R_.crouch); g.rotate(R_.torso * Math.PI / 180); g.translate(-px, -(py - R_.crouch)); draw(); g.restore(); }
function headGroup(g, R_, cx, hy, draw) { g.save(); const ny = hy + 112; g.translate(R_.headX, R_.headY); g.translate(cx, ny); g.rotate(R_.head * Math.PI / 180); g.translate(-cx, -ny); draw(); g.restore(); }
// knee (or elbow) of a two-bone limb of total length L: bows outward (side = -1 left, +1 right) when the limb is compressed
function knee(a, b, L, side) { const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, d = Math.hypot(b[0] - a[0], b[1] - a[1]), bow = d < L ? Math.sqrt(L * L - d * d) / 2 : 0;
  const nx = (b[1] - a[1]) / (d || 1), ny = -(b[0] - a[0]) / (d || 1), sgn = (nx >= 0 ? 1 : -1) * (Math.sign(side) || 1), k = bow * sgn * Math.abs(side); return [mx + nx * k, my + ny * k]; }
function hose(g, a, k, b, w, col) { for (const [lw, c] of [[w + 11, INK], [w, col]]) { g.beginPath(); g.moveTo(...a); g.quadraticCurveTo(...k, ...b); g.lineWidth = lw; g.strokeStyle = c; g.lineCap = 'round'; g.stroke(); } }
function arm(g, sh, hd, side, bend) { const d = Math.hypot(hd[0] - sh[0], hd[1] - sh[1]), L = 250, bow = (d < L ? Math.sqrt(L * L - d * d) / 2 : 0) * (bend ?? 1) + 14;
  const mx = (sh[0] + hd[0]) / 2, my = (sh[1] + hd[1]) / 2, nx = (hd[1] - sh[1]) / (d || 1), ny = -(hd[0] - sh[0]) / (d || 1), sg = (nx * side >= 0 ? 1 : -1);
  limb(g, sh, hd, [mx + nx * bow * sg, my + ny * bow * sg], 10); }
export function tool(g, kind, at, ang, ghost, st) {
  if (!kind) return; g.save(); g.translate(at[0], at[1]); g.rotate(ang);
  if (ghost) { g.fillStyle = '#e8e4dc'; g.beginPath(); g.roundRect(-46, -200, 92, 40, 8); g.fill(); g.fillStyle = '#b08a60'; g.fillRect(-7, -165, 14, 120); g.restore(); return; }
  if (kind === 'wrench') { inked(g, '#b9c0c8', 5, () => { g.beginPath(); g.roundRect(-9, -150, 18, 150, 8); }); inked(g, '#b9c0c8', 5, () => { g.beginPath(); g.arc(0, -158, 26, 0.35 * Math.PI, 2.65 * Math.PI); g.lineTo(0, -150); g.closePath(); });
    g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(-3, -140, 4, 120); }
  if (kind === 'spanner') {   // a mechanic's combination spanner: open jaw at the far end, ring at the near end, steel with a shine
    const steel = '#a7b0ba', ink = 5.5;
    inked(g, steel, ink, () => { g.beginPath(); g.roundRect(-10, -150, 20, 168, 9); });
    inked(g, steel, ink, () => { g.beginPath(); g.moveTo(-12, -146); g.lineTo(-30, -176); g.quadraticCurveTo(-36, -200, -18, -210); g.lineTo(-8, -184); g.lineTo(8, -184); g.lineTo(18, -210); g.quadraticCurveTo(36, -200, 30, -176); g.lineTo(12, -146); g.closePath(); });
    inked(g, steel, ink, () => { g.beginPath(); g.arc(0, 26, 21, 0, 7); }); g.fillStyle = '#4a4f57'; g.beginPath(); g.arc(0, 26, 10, 0, 7); g.fill();
    g.fillStyle = 'rgba(255,255,255,.6)'; g.fillRect(-4, -136, 5, 128); }
  if (kind === 'hammer') { inked(g, '#9c6b3e', 5, () => { g.beginPath(); g.roundRect(-8, -170, 16, 170, 6); }); inked(g, '#8f969e', 6, () => { g.beginPath(); g.roundRect(-46, -200, 92, 40, 8); }); }
  if (kind === 'slip') {   // a pay slip held up by its lower edge (draw with toolAng 0 so it stands upright)
    inked(g, '#f7f2e6', 5, () => { g.beginPath(); g.roundRect(-92, -150, 184, 124, 6); });
    g.fillStyle = '#1d3f8a'; g.fillRect(-89, -147, 178, 30); g.fillStyle = '#ffffff'; g.font = '900 21px Montserrat'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('SLIP GAJI', 0, -131);
    g.fillStyle = '#1d3f8a'; g.font = '900 25px Montserrat'; g.fillText('Rp5.075.356', 0, -86); g.fillStyle = '#555'; g.font = '800 13px Manrope'; g.fillText('UMK KOTA BANDUNG 2027', 0, -56);
    g.fillStyle = '#3a3a3a'; g.fillRect(-70, -104, 90, 5); }
  if (kind === 'bowl') {   // a melamine bowl of seblak held up in the palm (side view): rim, red broth heaped with kerupuk
    inked(g, '#d0502a', 4, () => { g.beginPath(); g.ellipse(0, -64, 74, 18, 0, Math.PI, 0); g.closePath(); });
    for (const [x, y, c] of [[-40, -78, '#f2d27a'], [-8, -86, '#f6e2a6'], [26, -80, '#f2d27a'], [48, -70, '#e9c060'], [8, -72, '#d0473a']]) inked(g, c, 3, () => { g.beginPath(); g.ellipse(x, y, 17, 9, 0.3, 0, 7); });
    inked(g, '#f6f1e6', 5, () => { g.beginPath(); g.moveTo(-80, -64); g.quadraticCurveTo(-74, 4, 0, 6); g.quadraticCurveTo(74, 4, 80, -64); g.closePath(); });
    g.fillStyle = '#2f6fbf'; g.fillRect(-62, -26, 124, 7); for (const x of [-48, -16, 16, 48]) { g.fillStyle = '#d23b2f'; g.beginPath(); g.arc(x, -44, 7, 0, 7); g.fill(); } }
  if (kind === 'ompreng') {   // a stainless MBG food tray held up, tilted to the viewer: rice, chicken, vegetables, tempe, banana in five compartments
    inked(g, '#cfd5db', 5, () => { g.beginPath(); g.roundRect(-110, -150, 220, 150, 16); });
    const cell = (x, y, w, h, c) => { g.fillStyle = '#aab1b8'; g.beginPath(); g.roundRect(x, y, w, h, 10); g.fill(); g.fillStyle = c; g.beginPath(); g.roundRect(x + 4, y + 4, w - 8, h - 8, 8); g.fill(); };
    cell(-100, -140, 96, 130, '#f6f2e8'); cell(4, -140, 96, 62, '#9a5a24'); cell(4, -72, 46, 62, '#4f9a33'); cell(54, -72, 46, 28, '#c99a52'); cell(54, -40, 46, 30, '#f0d860');
    g.fillStyle = '#c47a34'; for (const x of [22, 52, 80]) { g.beginPath(); g.ellipse(x, -110, 13, 10, 0.4, 0, 7); g.fill(); }
    g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(-104, -146, 208, 5); }
  if (kind === 'fan') {   // a woven bamboo hand fan
    inked(g, '#9c6b3e', 4, () => { g.beginPath(); g.roundRect(-6, -70, 12, 72, 4); });
    inked(g, '#e8c98a', 5, () => { g.beginPath(); g.moveTo(0, -60); g.quadraticCurveTo(-80, -90, -64, -170); g.quadraticCurveTo(0, -200, 64, -170); g.quadraticCurveTo(80, -90, 0, -60); g.closePath(); });
    g.strokeStyle = 'rgba(120,80,30,.45)'; g.lineWidth = 3; for (let i = -3; i <= 3; i++) { g.beginPath(); g.moveTo(0, -64); g.lineTo(i * 20, -184); g.stroke(); } }
  if (kind === 'phone2') {   // a phone held up, screen to the viewer: the resale listing
    inked(g, '#1c1c20', 5, () => { g.beginPath(); g.roundRect(-46, -170, 92, 172, 14); }); g.fillStyle = '#ffffff'; g.beginPath(); g.roundRect(-38, -158, 76, 148, 8); g.fill();
    g.fillStyle = '#c8231a'; g.font = '900 17px Montserrat'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('US$595.000', 0, -112); g.fillStyle = '#333'; g.font = '800 11px Manrope'; g.fillText('JUAL-ULANG', 0, -138);
    g.fillStyle = '#2fb24a'; g.beginPath(); g.roundRect(-28, -48, 56, 20, 8); g.fill(); }
  if (kind === 'marker') { inked(g, '#1d4fd0', 4.5, () => { g.beginPath(); g.roundRect(-9, -96, 18, 96, 6); }); inked(g, '#f4f4f4', 4, () => { g.beginPath(); g.roundRect(-9, -60, 18, 30, 3); }); inked(g, '#1d4fd0', 3.5, () => { g.beginPath(); g.moveTo(-6, -96); g.lineTo(0, -114); g.lineTo(6, -96); g.closePath(); }); }
  if (kind === 'apar') {   // a red fire extinguisher held by its handle, body hanging below the hand, the black hose aimed up (spraying from -y)
    inked(g, '#d0231c', 5, () => { g.beginPath(); g.roundRect(-30, 18, 60, 170, 22); }); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(-18, 34, 8, 130);
    inked(g, '#f1f1ee', 3, () => { g.beginPath(); g.roundRect(-24, 82, 48, 44, 4); }); g.fillStyle = '#d0231c'; g.font = '900 14px sans-serif'; g.textAlign = 'center'; g.fillText('APAR', 0, 110);
    inked(g, '#2a2a2c', 5, () => { g.beginPath(); g.roundRect(-14, -4, 28, 26, 5); }); inked(g, '#7a7f86', 4, () => { g.beginPath(); g.roundRect(-34, -14, 60, 12, 5); });
    g.strokeStyle = '#1c1c1e'; g.lineWidth = 11; g.lineCap = 'round'; g.beginPath(); g.moveTo(10, 4); g.bezierCurveTo(60, 30, 70, -60, 20, -120); g.stroke();
    inked(g, '#1c1c1e', 4, () => { g.beginPath(); g.moveTo(10, -112); g.lineTo(30, -128); g.lineTo(22, -160); g.lineTo(8, -158); g.closePath(); });
    // contact marks for the foam: the nozzle's mouth and a point further along its aim (canvas pixels, like the rig's hand / foot marks)
    if (st) { const T = g.getTransform(), m = (x, y) => { const q = T.transformPoint(new DOMPoint(x, y)); return [q.x, q.y]; }; (st._j || (st._j = {})).nozzle = m(15, -160); st._j.nozzleAim = m(10, -260); } }
  if (kind === 'sutil') {   // a long wok spatula (sodet)
    inked(g, '#8a5a32', 5, () => { g.beginPath(); g.roundRect(-8, -120, 16, 120, 6); }); inked(g, '#c3c8ce', 5, () => { g.beginPath(); g.roundRect(-30, -200, 60, 80, 10); }); }
  if (kind === 'phone') { inked(g, '#2b2b30', 5, () => { g.beginPath(); g.roundRect(-20, -70, 40, 70, 8); }); g.fillStyle = '#6fb6ff'; g.fillRect(-13, -62, 26, 50); }
  g.restore();
}

export class Toon {
  constructor(kind, heightM = 1.72) { this.kind = kind; Object.assign(this, makeCard(DW, DH, heightM, true)); this.root = this.me; this.h = heightM; }
  draw(s) { const g = this.g; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, this.c.width, this.c.height); g.setTransform(RES, 0, 0, RES, OFF * RES, 0); CHARS[this.kind](g, s); this.tex.needsUpdate = true; }
  // world point of a spot on the drawing (design units), a little in front of the card
  spot(x, y, cam) { const v = new THREE.Vector3(((x + OFF) / DW - 0.5) * this.wM, (1 - y / DH) * this.h, 0.04); this.me.updateMatrixWorld(); return this.me.localToWorld(v); }
  spotPx(px, py) { return this.spot(px / RES - OFF, py / RES); }   // the same, from canvas pixels (rig contact marks)
  place(x, z, cam, y = 0) { this.me.position.set(x, y, z); faceCam(this.me, cam); }
}

// ---------------- effects & markers (unlit cards) ----------------
const FX = {
  burst(g, w, h, k) { const cx = w / 2, cy = h / 2, n = 11, r0 = w * 0.16, r1 = w * 0.46 * (0.7 + 0.3 * k);
    const star = () => { g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = i * Math.PI / n + 0.2, r = i % 2 ? r0 * (0.9 + 0.2 * Math.sin(i * 3.1)) : r1 * (0.8 + 0.2 * Math.cos(i * 1.7)); g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } g.closePath(); };
    g.lineJoin = 'round'; star(); g.fillStyle = '#ffffff'; g.fill(); g.lineWidth = w * 0.022; g.strokeStyle = '#2a2224'; g.stroke(); },
  arc(g, w, h, k) { g.lineCap = 'round'; const sweep = Math.PI * (0.25 + 0.75 * k); g.lineWidth = w * 0.07; g.strokeStyle = '#2a2224'; g.beginPath(); g.arc(w / 2, h / 2, w * 0.38, -Math.PI * 0.95, -Math.PI * 0.95 + sweep); g.stroke(); g.lineWidth = w * 0.045; g.strokeStyle = '#ffffff'; g.stroke(); },
  check(g, w, h) { const path = () => { g.beginPath(); g.moveTo(w * 0.14, h * 0.55); g.lineTo(w * 0.4, h * 0.8); g.lineTo(w * 0.88, h * 0.2); }; g.lineCap = 'round'; g.lineJoin = 'round';
    path(); g.lineWidth = w * 0.2; g.strokeStyle = '#1d2a1c'; g.stroke(); path(); g.lineWidth = w * 0.13; g.strokeStyle = '#2fb24a'; g.stroke(); },
  cross(g, w, h) { const path = () => { g.beginPath(); g.moveTo(w * 0.2, h * 0.2); g.lineTo(w * 0.8, h * 0.8); g.moveTo(w * 0.8, h * 0.2); g.lineTo(w * 0.2, h * 0.8); }; g.lineCap = 'round';
    path(); g.lineWidth = w * 0.2; g.strokeStyle = '#3a1414'; g.stroke(); path(); g.lineWidth = w * 0.13; g.strokeStyle = '#ff5a4e'; g.stroke(); },
  num(g, w, h, k, txt) { g.font = `900 ${h * 0.78}px Montserrat`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = h * 0.09; g.strokeStyle = '#2b2c33'; g.strokeText(txt, w / 2, h * 0.54); g.fillStyle = '#d9dde3'; g.fillText(txt, w / 2, h * 0.54);
    g.fillStyle = 'rgba(255,255,255,.55)'; g.save(); g.beginPath(); g.rect(0, 0, w, h * 0.42); g.clip(); g.fillText(txt, w / 2, h * 0.54); g.restore(); },
  puff(g, w, h, k) { const a = Math.sin(Math.PI * Math.min(1, k)); if (a <= 0.02) return; const R0 = w * 0.11 * (0.5 + 0.9 * k) * a;
    for (const [dx, dy, r] of [[-0.24, 0.02, 1], [0.24, 0.02, 1], [-0.1, -0.08, 1.2], [0.1, -0.06, 1.1], [0, 0.04, 0.9]]) { const x = w / 2 + dx * w * (0.6 + 0.8 * k), y = h * 0.7 + dy * h - k * h * 0.08;
      g.beginPath(); g.arc(x, y, R0 * r, 0, 7); g.fillStyle = '#ffffff'; g.fill(); g.lineWidth = w * 0.012; g.strokeStyle = '#8a8580'; g.stroke(); } },
  // big comic dust cloud for impacts: overlapping white blobs, grey underside, thin outline; grows and thins out
  smoke(g, w, h, k) { const a = 1 - Math.pow(Math.max(0, k - 0.45) / 0.55, 1.5); if (a <= 0.02) return; const rr = (i) => 0.5 + 0.5 * Math.sin(i * 12.9898 + 4.1);
    const blobs = []; for (let i = 0; i < 9; i++) { const ang = i * 0.7 + rr(i) * 0.6, dist = w * (0.06 + 0.26 * k) * (0.5 + 0.7 * rr(i + 3)), R0 = w * (0.1 + 0.07 * rr(i + 7)) * (0.55 + 0.6 * Math.min(1, k * 1.6));
      blobs.push([w / 2 + Math.cos(ang) * dist * 1.25, h * 0.58 + Math.sin(ang) * dist * 0.7 - k * h * 0.06, R0]); }
    g.globalAlpha = a; for (const [x, y, R0] of blobs) { g.beginPath(); g.arc(x, y, R0 + w * 0.012, 0, 7); g.fillStyle = '#8f8a84'; g.fill(); }
    for (const [x, y, R0] of blobs) { g.beginPath(); g.arc(x, y, R0, 0, 7); g.fillStyle = '#f4f1ec'; g.fill(); }
    for (const [x, y, R0] of blobs) { const gr = g.createRadialGradient(x - R0 * 0.3, y - R0 * 0.35, R0 * 0.1, x, y, R0); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.65, 'rgba(255,255,255,.0)'); gr.addColorStop(1, 'rgba(160,150,140,.35)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, R0, 0, 7); g.fill(); }
    g.globalAlpha = 1; },
  // dust kicked out sideways along the ground by a landing (feet, a crate): small puffs on a flat ellipse that spread and fade
  ring(g, w, h, k) { const a = 0.9 * (1 - Math.pow(k, 1.4)); if (a <= 0.02) return; const rr = (i) => 0.5 + 0.5 * Math.sin(i * 7.31 + 1.7); g.globalAlpha = a;
    const pts = []; for (let i = 0; i < 11; i++) { const ang = Math.PI * (i / 10), spread = 0.14 + 0.32 * Math.pow(k, 0.5); pts.push([w / 2 + Math.cos(ang) * w * spread * (0.85 + 0.3 * rr(i)), h * 0.86 - Math.sin(ang) * h * 0.08 * (0.6 + k) - k * h * 0.06 * rr(i + 2), w * (0.04 + 0.035 * rr(i + 5)) * (0.7 + 0.9 * k)]); }
    for (const [x, y, r] of pts) { g.beginPath(); g.arc(x, y, r + w * 0.007, 0, 7); g.fillStyle = '#7d6f62'; g.fill(); }
    for (const [x, y, r] of pts) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = '#bba893'; g.fill(); g.beginPath(); g.arc(x - r * 0.25, y - r * 0.3, r * 0.5, 0, 7); g.fillStyle = 'rgba(222,210,194,.75)'; g.fill(); }
    g.globalAlpha = 1; },
  // soft dust from a landing in dry mud: see-through light-brown puffs with soft edges that billow out low and fade (drawn blended)
  softdust(g, w, h, k) { const a = 0.95 * (1 - Math.pow(k, 1.25)); if (a <= 0.02) return; const rr = (i) => 0.5 + 0.5 * Math.sin(i * 7.31 + 1.7);
    for (let i = 0; i < 11; i++) { const side = i % 2 ? 1 : -1, sp = (0.05 + 0.36 * Math.pow(k, 0.6)) * (0.35 + 0.8 * rr(i)), x = w / 2 + side * w * sp * (i < 3 ? 0.35 : 1),
        y = h * (0.88 - (0.1 + 0.3 * rr(i + 3)) * Math.pow(k, 0.8)), R = w * (0.08 + 0.12 * Math.pow(k, 0.7)) * (0.6 + 0.6 * rr(i + 5));
      const gr = g.createRadialGradient(x, y, 0, x, y, R); gr.addColorStop(0, `rgba(178,152,120,${0.5 * a})`); gr.addColorStop(0.5, `rgba(168,140,108,${0.3 * a})`); gr.addColorStop(1, 'rgba(160,132,100,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill(); } },
  // steam off the heat press: white see-through puffs that rise and spread (drawn blended)
  steam(g, w, h, k) { const a = 0.85 * (1 - Math.pow(k, 1.4)); if (a <= 0.02) return; const rr = (i) => 0.5 + 0.5 * Math.sin(i * 5.17 + 0.9);
    for (let i = 0; i < 12; i++) { const x = w * (0.2 + 0.6 * rr(i)) + (rr(i + 4) - 0.5) * w * 0.3 * k, y = h * (0.85 - (0.15 + 0.6 * rr(i + 2)) * Math.pow(k, 0.7)), R = w * (0.07 + 0.1 * Math.pow(k, 0.6)) * (0.6 + 0.6 * rr(i + 7));
      const gr = g.createRadialGradient(x, y, 0, x, y, R); gr.addColorStop(0, `rgba(255,255,255,${0.55 * a})`); gr.addColorStop(0.55, `rgba(245,245,245,${0.3 * a})`); gr.addColorStop(1, 'rgba(240,240,240,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill(); } },
  // dirt kicked up by tracks / a heavy landing: a loose brown-grey cloud that rises, spreads and thins
  dirt(g, w, h, k) { const a = 0.75 * (1 - Math.pow(Math.max(0, k - 0.25) / 0.75, 1.3)); if (a <= 0.02) return; const rr = (i) => 0.5 + 0.5 * Math.sin(i * 12.9898 + 4.1);
    g.globalAlpha = a; const bl = []; for (let i = 0; i < 10; i++) { const ang = i * 0.66 + rr(i) * 0.5, dist = w * (0.05 + 0.25 * k) * (0.5 + 0.7 * rr(i + 3)), R0 = w * (0.07 + 0.06 * rr(i + 7)) * (0.6 + 0.7 * Math.min(1, k * 1.5));
      bl.push([w / 2 + Math.cos(ang) * dist * 1.3, h * 0.7 + Math.sin(ang) * dist * 0.5 - k * h * 0.12, R0]); }
    for (const [x, y, R0] of bl) { g.beginPath(); g.arc(x, y, R0 + w * 0.008, 0, 7); g.fillStyle = '#6a5a4b'; g.fill(); }
    for (const [x, y, R0] of bl) { g.beginPath(); g.arc(x, y, R0, 0, 7); g.fillStyle = '#a8957f'; g.fill(); g.beginPath(); g.arc(x - R0 * 0.3, y - R0 * 0.3, R0 * 0.55, 0, 7); g.fillStyle = 'rgba(200,186,168,.7)'; g.fill(); }
    g.globalAlpha = 1; },
  exhaust(g, w, h, k) { const a = 0.95 * (1 - Math.pow(k, 1.6)); if (a <= 0.02) return; const rr = (i) => 0.5 + 0.5 * Math.sin(i * 9.17 + 2.3); g.globalAlpha = a;
    const bl = []; for (let i = 0; i < 9; i++) { const ang = i * 0.7 + rr(i) * 0.8, dist = w * (0.03 + 0.2 * Math.pow(k, 0.6)) * (0.4 + 0.8 * rr(i + 2)), R0 = w * (0.06 + 0.05 * rr(i + 5)) * (0.5 + 1.1 * Math.pow(k, 0.5));
      bl.push([w * 0.45 + Math.cos(ang) * dist * 1.1 - k * w * 0.08, h * 0.62 + Math.sin(ang) * dist * 0.8 - k * h * 0.22, R0]); }
    for (const [x, y, R0] of bl) { g.beginPath(); g.arc(x, y, R0 + w * 0.01, 0, 7); g.fillStyle = '#26221f'; g.fill(); }
    for (const [x, y, R0] of bl) { g.beginPath(); g.arc(x, y, R0, 0, 7); g.fillStyle = '#55504b'; g.fill(); g.beginPath(); g.arc(x - R0 * 0.28, y - R0 * 0.3, R0 * 0.5, 0, 7); g.fillStyle = 'rgba(120,114,108,.7)'; g.fill(); }
    g.globalAlpha = 1; },
  spark(g, w, h, k) { g.lineCap = 'round'; for (let i = 0; i < 9; i++) { const a = i * 0.7 + 0.3, r0 = w * 0.1 + k * w * 0.2, r1 = r0 + w * 0.14 * (1 - k); g.strokeStyle = i % 2 ? '#ffd65a' : '#ffffff'; g.lineWidth = w * 0.025; g.beginPath(); g.moveTo(w / 2 + Math.cos(a) * r0, h / 2 + Math.sin(a) * r0); g.lineTo(w / 2 + Math.cos(a) * r1, h / 2 + Math.sin(a) * r1); g.stroke(); } },
};
export class Fx {
  constructor(kind, sizeM, aspect = 1) { this.kind = kind; const px = 256; Object.assign(this, makeCard(px, px * aspect, sizeM * aspect, false)); this.root = this.me; this.size = sizeM; this.me.geometry.translate(0, -sizeM * aspect / 2, 0);
    this.me.material.depthTest = false; this.me.material.depthWrite = false; this.me.renderOrder = kind === 'smoke' ? 19 : 20; this.me.castShadow = false; this.me.userData.nd = ndFx(this.tex); this.me.userData.fx = true;
    if (kind === 'softdust' || kind === 'steam') { this.me.material.alphaTest = 0; this.me.material.transparent = true; this.me.material.needsUpdate = true; }   // see-through, blended
  }
  draw(k = 1, txt) { const g = this.g, w = this.c.width, h = this.c.height; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); FX[this.kind](g, w, h, k, txt); this.tex.needsUpdate = true; }
  place(x, y, z, cam, s = 1, roll = 0) { this.me.position.set(x, y, z); this.me.quaternion.copy(cam.quaternion); this.me.rotateZ(roll); this.me.scale.setScalar(Math.max(1e-3, s)); }
}
