// 2D cartoon cards in the 3D world (Segment Zero look, our own characters): round white heads, dark ink,
// stick limbs, ball hands, costume shapes with stitching. Drawn on a canvas every frame, shown as a camera-facing
// card that takes the scene light and casts a silhouette shadow. Effects / markers are unlit cards.
import * as THREE from '../lib/three.module.js';
import { drawRig, UJANG, BOS } from './rig2.js';

export const DW = 1300, DH = 1000, OFF = 350;  // design units (character drawn centred at x = 300 + OFF; wide so big swings and flails never clip); soles at y = 975
const RES = 1.6;                              // canvas px per design unit
// R9 perf A/B (?cardtex=flip): the canvas is drawn upside down and uploaded with flipY off, so the browser can copy the
// canvas straight to the texture instead of flipping it on the way (the texture ends up identical)
const CARD_NOFLIP = typeof location !== 'undefined' && new URLSearchParams(location.search).get('cardtex') === 'flip';
const CARD_FIXRES = typeof location !== 'undefined' && new URLSearchParams(location.search).get('cardtex') === 'fixed';   // A/B: the R8 fixed 1.6
const INK = '#2b2125', SKIN = '#fbf7f0', SKIN2 = '#e6ded3';

// ---------- the lit character card (overhaul P0: a drawn character that lives in the 3D light) ----------
// The drawing stays a 2D illustration, but the card is lit like a rounded object:
//  * pillow normals: the gradient of the drawing's blurred alpha (two mip levels) bends the card's normal outward near the
//    silhouette, so the light that falls on the world also wraps around the character (lit side / shadow side follow the sun);
//  * 3-tone cel bands instead of smooth Lambert (core shadow, half tone, lit), so it still reads as an illustration;
//  * a rim light on the silhouette edge that faces the shot's rim / key light (strongest when back-lit);
//  * a firmer outer outline: the silhouette is dilated a few pixels in ink, so the outer line is heavier than the inner details.
// CARD_U is shared by every character card; main.js sets the rim light per frame (view space) and the strengths per preset.
export const CARD_U = { uRimDir: { value: new THREE.Vector3(0, 0, -1) }, uRimCol: { value: new THREE.Color(0, 0, 0) }, uPillow: { value: 1.0 }, uOut: { value: 3.6 },
  uInk: { value: new THREE.Color('#2b2125').convertSRGBToLinear() }, uEmis: { value: 0.12 },
  // R10 integration A/B test (?look=): 0 A = R9 treatment, 1 B = soft directional shading + restrained rim,
  // 2 C = art-directed 2-tone cel, the shadow side tinted by the environment (sky / ambient colour), ground bounce, deeper contact shadow
  uLook: { value: 0 }, uShadeTint: { value: new THREE.Color(0.55, 0.6, 0.78) }, uBounce: { value: new THREE.Color(0, 0, 0) }, uRimK: { value: 1 }, uContactK: { value: 1 }, uKeyDir: { value: new THREE.Vector3(0, 0, 1) } };
// R7: line weight varies with the light: heavier on the side away from the key / rim light, thinner on the lit side
const OUTLINE_GLSL = `uniform vec3 uRimDir; float cardDilate(sampler2D m, vec2 uv, vec2 tx, float r){ float a = 0.; vec2 L2 = normalize(uRimDir.xy + 1e-4);
  for (int i = 0; i < 12; i++){ float an = float(i)*.5236; vec2 dir = vec2(cos(an), sin(an)); vec2 o = dir*r*(1. + .45*dot(dir, L2))*tx;
    a = max(a, texture2D(m, uv + o).a); a = max(a, texture2D(m, uv + o*.55).a); } return a; }`;
const ndCard = (map, tx) => new THREE.ShaderMaterial({ uniforms: { map: { value: map }, tx: { value: tx }, uOut: CARD_U.uOut, uRimDir: CARD_U.uRimDir }, side: THREE.DoubleSide,
  vertexShader: `#include <common>
    #include <logdepthbuf_pars_vertex>
    varying vec2 vUv; varying float vD; void main(){ vUv=uv; vec4 mv = modelViewMatrix*vec4(position,1.); vD=-mv.z; gl_Position=projectionMatrix*mv;
    #include <logdepthbuf_vertex>
    }`,
  fragmentShader: `#include <logdepthbuf_pars_fragment>
    uniform sampler2D map; uniform vec2 tx; uniform float uOut; varying vec2 vUv; varying float vD; ${OUTLINE_GLSL} void main(){
    #include <logdepthbuf_fragment>
    if(texture2D(map,vUv).a<.5 && cardDilate(map, vUv, tx, uOut) < .5) discard; gl_FragColor=vec4(0.,0.,0.,vD); }` });

function litCardMaterial(tex, tx, lodB) {
  const m = new THREE.MeshLambertMaterial({ map: tex, alphaTest: 0.5, side: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, CARD_U, { uTx: { value: tx }, uLodB: lodB });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vTx; varying vec3 vTy;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvTx = normalize(normalMatrix*vec3(1.,0.,0.)); vTy = normalize(normalMatrix*vec3(0.,1.,0.));');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vTx; varying vec3 vTy; uniform vec3 uRimCol, uInk; uniform float uPillow, uOut, uEmis, uLodB, uLook, uRimK; uniform vec3 uShadeTint, uBounce, uKeyDir; uniform vec2 uTx; ${OUTLINE_GLSL}`)
      // 3-tone cel bands (raw N.L, so the core shadow sits a little past the terminator)
      .replace('#include <lights_lambert_pars_fragment>', `varying vec3 vViewPosition;
        struct LambertMaterial { vec3 diffuseColor; float specularStrength; };
        void RE_Direct_Lambert( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
          float d = dot( geometryNormal, directLight.direction );
          vec3 band = vec3(.58 + .34*smoothstep(.02,.16,d) + .08*smoothstep(.62,.7,d));
          if (uLook > .5 && uLook < 1.5) band = vec3(.7 + .3*smoothstep(-.2,.6,d));
          if (uLook > 1.5) band = mix(uShadeTint*.62, vec3(1.03), smoothstep(.03,.09,d));
          reflectedLight.directDiffuse += band * directLight.color * BRDF_Lambert( material.diffuseColor ); }
        void RE_IndirectDiffuse_Lambert( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
          reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor ); }
        #define RE_Direct RE_Direct_Lambert
        #define RE_IndirectDiffuse RE_IndirectDiffuse_Lambert`)
      // the heavier outer outline: outside the drawing but within uOut px of it -> ink
      .replace('#include <map_fragment>', `#include <map_fragment>
        float cardInk = 0.;
        if (diffuseColor.a < .5 && cardDilate(map, vMapUv, uTx, uOut) > .5) { diffuseColor = vec4(uInk, 1.); cardInk = 1.; }`)
      // pillow normal from the blurred silhouette (coarse = body volume, fine = edge roll)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        vec2 cardG = vec2(0.), cardGf = vec2(0.);
        { vec2 a = vec2(uTx.x*56., 0.), b = vec2(0., uTx.y*56.), c = vec2(uTx.x*14., 0.), e = vec2(0., uTx.y*14.);
          cardG = vec2(textureLod(map, vMapUv+a, 5.5+uLodB).a - textureLod(map, vMapUv-a, 5.5+uLodB).a, textureLod(map, vMapUv+b, 5.5+uLodB).a - textureLod(map, vMapUv-b, 5.5+uLodB).a)
                + .7*vec2(textureLod(map, vMapUv+c, 3.5+uLodB).a - textureLod(map, vMapUv-c, 3.5+uLodB).a, textureLod(map, vMapUv+e, 3.5+uLodB).a - textureLod(map, vMapUv-e, 3.5+uLodB).a);
          cardGf = .7*vec2(textureLod(map, vMapUv+c, 3.5+uLodB).a - textureLod(map, vMapUv-c, 3.5+uLodB).a, textureLod(map, vMapUv+e, 3.5+uLodB).a - textureLod(map, vMapUv-e, 3.5+uLodB).a);
          cardG = (cardG - .7*cardGf) * .55 + cardGf;   // r2: body-scale lean kept small, the edge roll carries the shape
          // R10 B/C: a FORM shadow painted from the silhouette: the side of the body (coarse blur) turned away from the key
          // light goes into shade, like a drawn cel shadow (B soft and light, C a crisp band tinted by the environment)
          if (uLook > .5 && cardInk < .5) { vec2 nOut = -cardG; float gl = length(nOut); vec2 kd = normalize(uKeyDir.xy + 1e-4);
            float away = -dot(nOut / (gl + 1e-4), kd) * smoothstep(.04, .22, gl) * (.55 + .45 * smoothstep(-.3, .5, -uKeyDir.z));
            if (uLook < 1.5) diffuseColor.rgb *= mix(1., .84, smoothstep(-.1, .55, away));
            else diffuseColor.rgb *= mix(vec3(1.), uShadeTint * .78, smoothstep(.16, .24, away)); }
          cardG *= uPillow * (1. - cardInk);
          normal = normalize(normal - (normalize(vTx)*cardG.x + normalize(vTy)*cardG.y)); }`)
      // rim on the silhouette edge facing the rim light; a little self light so the drawing never sinks into mud
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>
        { vec2 h = vec2(uTx.x*12., 0.), v = vec2(0., uTx.y*12.);   // the rim: a thin band just inside the outline
          vec2 gR = vec2(textureLod(map, vMapUv+h, 3.+uLodB).a - textureLod(map, vMapUv-h, 3.+uLodB).a, textureLod(map, vMapUv+v, 3.+uLodB).a - textureLod(map, vMapUv-v, 3.+uLodB).a);
          // r5 showed the rim landing ON the drawn ink line (a light line between two dark ones = a sticker border):
          // the rim now only lifts the fill colours, never the ink
          float fillK = smoothstep(.06, .22, dot(diffuseColor.rgb, vec3(.299, .587, .114)));
          vec2 n2 = -gR; float edge = smoothstep(.2, .5, length(gR)) * fillK; vec3 L = normalize(uRimDir);
          float face = max(0., dot(normalize(n2 + 1e-5), normalize(L.xy + 1e-5)));
          float back = .35 + .65*smoothstep(-.2, .6, -L.z);
          totalEmissiveRadiance += uRimCol * uRimK * edge * smoothstep(.15, .7, face) * back * (1. - cardInk);
          totalEmissiveRadiance += diffuseColor.rgb * uBounce * smoothstep(.2, -.8, dot(normal, normalize(vTy))) * (1. - cardInk);   // C: light bounced up from the ground
          totalEmissiveRadiance += diffuseColor.rgb * uEmis * (1. - cardInk); }`)
      .replace('#include <opaque_fragment>', `#include <opaque_fragment>
        if (cardInk > .5) gl_FragColor = vec4(uInk, 1.);`);
  };
  m.customProgramCacheKey = () => 'litCard4';
  return m;
}

function makeCard(wDesign, hDesign, heightM, lit) {
  const c = document.createElement('canvas'); c.width = Math.round(wDesign * RES); c.height = Math.round(hDesign * RES);
  const g = c.getContext('2d'); const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; if (CARD_NOFLIP) tex.flipY = false;
  const tx = new THREE.Vector2(1 / c.width, 1 / c.height);
  const wM = heightM * wDesign / hDesign;
  const geo = new THREE.PlaneGeometry(wM, heightM); geo.translate(0, heightM / 2, 0);
  const lodB = { value: 0 };   // R9: mip bias so the pillow / rim blur stays the same size in UV when the canvas resolution changes
  const m = lit ? litCardMaterial(tex, tx, lodB) : new THREE.MeshBasicMaterial({ map: tex, alphaTest: 0.5, side: THREE.DoubleSide, toneMapped: false });
  const me = new THREE.Mesh(geo, m); me.castShadow = !!lit; me.receiveShadow = !!lit;
  me.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.5 });
  me.userData.card = true; me.userData.nd = lit ? ndCard(tex, tx) : ndCardPlain(tex);
  return { c, g, tex, me, wM, tx, res: RES, lodB };
}
const ndCardPlain = (map) => new THREE.ShaderMaterial({ uniforms: { map: { value: map } }, side: THREE.DoubleSide,
  vertexShader: `#include <common>
    #include <logdepthbuf_pars_vertex>
    varying vec2 vUv; varying float vD; void main(){ vUv=uv; vec4 mv = modelViewMatrix*vec4(position,1.); vD=-mv.z; gl_Position=projectionMatrix*mv;
    #include <logdepthbuf_vertex>
    }`,
  fragmentShader: `#include <logdepthbuf_pars_fragment>
    uniform sampler2D map; varying vec2 vUv; varying float vD; void main(){
    #include <logdepthbuf_fragment>
    if(texture2D(map,vUv).a<.5) discard; gl_FragColor=vec4(0.,0.,0.,vD); }` });

// ---------- contact shadow: a soft dark pool on the ground under the feet (the sun shadow of a flat card is thin or absent) ----------
let CS_TEX = null;
function contactTex() {
  if (CS_TEX) return CS_TEX; const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  let gr = g.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, 'rgba(0,0,0,.42)'); gr.addColorStop(0.5, 'rgba(0,0,0,.2)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  gr = g.createRadialGradient(128, 128, 0, 128, 128, 52); gr.addColorStop(0, 'rgba(0,0,0,.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)');   // the dark core right under the soles
  g.save(); g.translate(128, 128); g.scale(1.6, 0.8); g.translate(-128, -128); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); g.restore();
  CS_TEX = new THREE.CanvasTexture(c); return CS_TEX;
}
function contactShadow() {
  const m = new THREE.MeshBasicMaterial({ map: contactTex(), color: '#14100e', transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, toneMapped: false });
  const geo = new THREE.PlaneGeometry(1, 1); geo.rotateX(-Math.PI / 2);
  const me = new THREE.Mesh(geo, m); me.renderOrder = 2; me.castShadow = me.receiveShadow = false; me.userData.ndSkip = true; return me;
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
export function tool(g, kind, at, ang, ghost) {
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
  if (kind === 'chalk') { inked(g, '#f6f3ea', 4, () => { g.beginPath(); g.roundRect(-7, -46, 14, 46, 5); }); g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(-7, -14, 14, 14); }
  if (kind === 'phone') { inked(g, '#2b2b30', 5, () => { g.beginPath(); g.roundRect(-20, -70, 40, 70, 8); }); g.fillStyle = '#6fb6ff'; g.fillRect(-13, -62, 26, 50); }
  g.restore();
}

export class Toon {
  constructor(kind, heightM = 1.72) { this.kind = kind; Object.assign(this, makeCard(DW, DH, heightM, true)); this.root = this.me; this.h = heightM; this.cs = contactShadow(); this.cs.visible = false;
    // R8 2.5D layers: a back card (legs, far arm) and a front card (near arm) at real depths around the body card
    this.lay = { back: makeCard(DW, DH, heightM, true), front: makeCard(DW, DH, heightM, true) }; this.extra = [this.lay.back.me, this.lay.front.me]; for (const e of this.extra) e.visible = false; this.layered = false; }
  // depth of each layer toward the camera (m) and the per-frame fit: each layer moves along the ray from the camera to the
  // card's foot point and shrinks by (d - off) / d, so in the picture every joint lines up exactly with the body card
  syncLayers(cam) { if (!this.layered) { for (const e of this.extra) e.visible = false; return; }
    const o = this.me.position, dir = new THREE.Vector3().subVectors(cam.position, o), d = dir.length(); dir.normalize();
    for (const [k, off] of [['back', -0.09], ['front', 0.16]]) { const m = this.lay[k].me; m.visible = this.me.visible; m.position.copy(o).addScaledVector(dir, off); m.quaternion.copy(this.me.quaternion);
      m.scale.copy(this.me.scale).multiplyScalar((d - off) / d); } }
  // the contact pool under the feet: on the ground (gy, default the actor's y), turned with the card, wider when lying down,
  // smaller and fainter the higher the feet are above the ground
  ground(a, k = 1) { const gy = a.gy ?? (a.y || 0), up = Math.max(0, (a.y || 0) - gy), f = Math.exp(-up * 2.2), lie = Math.min(1, Math.abs(a.roll || 0) / 80);
    const ry = this.me.rotation.y, sd = Math.sign(a.roll || 1) * 0.8 * lie * k;   // a body lying down: the pool slides under it
    this.cs.visible = true; this.cs.position.set(a.x + Math.cos(ry) * sd, gy + 0.006, a.z - Math.sin(ry) * sd); this.cs.rotation.set(0, ry, 0);
    this.cs.scale.set(k * (0.78 + 1.0 * lie) * (0.7 + 0.3 * f), 1, k * (0.42 + 0.12 * lie) * (0.7 + 0.3 * f)); this.cs.material.opacity = Math.min(1, (0.35 + 0.65 * f) * CARD_U.uContactK.value); }
  draw(s) { const _t0 = performance.now(); this.layered = !!s.layers;
    const paint = (C, layer) => { const g = C.g; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, C.c.width, C.c.height); const R = C.res; if (CARD_NOFLIP) g.setTransform(R, 0, 0, -R, OFF * R, C.c.height); else g.setTransform(R, 0, 0, R, OFF * R, 0); g.__base = g.getTransform(); CHARS[this.kind](g, layer ? { ...s, _layer: layer } : s); C.tex.needsUpdate = true; };
    paint(this, this.layered ? 'mid' : null); if (this.layered) { paint(this.lay.back, 'back'); paint(this.lay.front, 'front'); }
    if (typeof window !== 'undefined') { window.__CANVAS_MS = (window.__CANVAS_MS || 0) + performance.now() - _t0; window.__CANVAS_PX = (window.__CANVAS_PX || 0) + this.c.width * this.c.height * (this.layered ? 3 : 1); } }
  // R9 perf + quality: the canvas resolution follows the card's size on screen (outPx = the card's full height in OUTPUT
  // pixels): ~1.15 canvas px per output px, in steps so the canvas is rarely re-made. Wide shots stop paying for detail
  // nobody sees; close-ups get MORE detail than the fixed 1.6 (which was softer than the output there).
  fitRes(outPx) { if (CARD_FIXRES) return; const want = (outPx * 1.15) / DH, steps = [0.8, 1.0, 1.25, 1.6];
    const r = steps.find((v) => v >= want) ?? steps[steps.length - 1];   // r9e: capped at the R8 1.6 (above it the upload cost ~14 ms per Mpx outweighed the gain)
    for (const C of [this, ...(this.lay ? [this.lay.back, this.lay.front] : [])]) { if (C.res === r) continue;
      C.res = r; C.c.width = Math.round(DW * r); C.c.height = Math.round(DH * r); C.lodB.value = Math.log2(r / RES); C.tex.dispose(); C.tex.needsUpdate = true; } }   // tx stays at the 1.6 texel: outline and offsets keep their size in UV
  // world point of a spot on the drawing (design units), a little in front of the card
  spot(x, y, cam) { const v = new THREE.Vector3(((x + OFF) / DW - 0.5) * this.wM, (1 - y / DH) * this.h, 0.04); this.me.updateMatrixWorld(); return this.me.localToWorld(v); }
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

  // gaya-final: paper price tag (txt "main|sub"), sways via the card roll
  tag(g, w, h, k, txt) { const [a, b] = (txt || 'Rp 30,7 JT|OTR JAKARTA').split('|'); const x0 = w * 0.06, y0 = h * 0.12, W = w * 0.88, H = h * 0.76;
    g.fillStyle = 'rgba(0,0,0,.22)'; g.beginPath(); g.moveTo(x0 + W * 0.12 + 8, y0 + 10); g.lineTo(x0 + W + 8, y0 + 10); g.lineTo(x0 + W + 8, y0 + H + 10); g.lineTo(x0 + W * 0.12 + 8, y0 + H + 10); g.lineTo(x0 + 8, y0 + H / 2 + 10); g.closePath(); g.fill();
    g.fillStyle = '#fff6d8'; g.strokeStyle = '#151214'; g.lineWidth = w * 0.012; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(x0 + W * 0.12, y0); g.lineTo(x0 + W, y0); g.lineTo(x0 + W, y0 + H); g.lineTo(x0 + W * 0.12, y0 + H); g.lineTo(x0, y0 + H / 2); g.closePath(); g.fill(); g.stroke();
    g.beginPath(); g.arc(x0 + W * 0.1, y0 + H / 2, H * 0.07, 0, 7); g.stroke();
    g.fillStyle = '#c8261d'; g.font = `400 ${H * 0.42}px Anton`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(a, x0 + W * 0.56, y0 + H * 0.4, W * 0.8);
    g.fillStyle = '#3b3934'; g.font = `800 ${H * 0.16}px Manrope`; g.fillText(b || '', x0 + W * 0.57, y0 + H * 0.8); },
  // gaya-final: a comment bubble with an avatar, a line being typed (k = typing progress) and a blinking cursor
  comment(g, w, h, k, txt) { const x0 = w * 0.04, y0 = h * 0.08, W = w * 0.92, H = h * 0.62, r = H * 0.22;
    g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.roundRect(x0 + 10, y0 + 12, W, H, r); g.fill();
    g.fillStyle = '#ffffff'; g.strokeStyle = '#151214'; g.lineWidth = w * 0.012; g.beginPath(); g.roundRect(x0, y0, W, H, r); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(x0 + W * 0.18, y0 + H - 2); g.lineTo(x0 + W * 0.12, y0 + H + h * 0.2); g.lineTo(x0 + W * 0.32, y0 + H - 2); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#ffffff'; g.fillRect(x0 + W * 0.17, y0 + H - w * 0.012, W * 0.16, w * 0.024);
    g.fillStyle = '#2f5bd8'; g.beginPath(); g.arc(x0 + H * 0.42, y0 + H / 2, H * 0.26, 0, 7); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x0 + H * 0.42, y0 + H * 0.42, H * 0.09, 0, 7); g.fill(); g.beginPath(); g.ellipse(x0 + H * 0.42, y0 + H * 0.66, H * 0.15, H * 0.09, 0, Math.PI, 0); g.fill();
    const full = txt || 'setahun = ... aerox?', n = Math.max(0, Math.min(full.length, Math.round(full.length * k))), s = full.slice(0, n);
    g.fillStyle = '#7b7f87'; g.font = `800 ${H * 0.17}px Manrope`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText('kamu', x0 + H * 0.82, y0 + H * 0.3);
    g.fillStyle = '#151214'; g.font = `800 ${H * 0.25}px Manrope`; g.fillText(s, x0 + H * 0.82, y0 + H * 0.64);
    if (Math.floor(k * 9) % 2 === 0 || n < full.length) { const tw = g.measureText(s).width; g.fillStyle = '#2f5bd8'; g.fillRect(x0 + H * 0.84 + tw, y0 + H * 0.5, H * 0.04, H * 0.28); } },
  spark(g, w, h, k) { g.lineCap = 'round'; for (let i = 0; i < 9; i++) { const a = i * 0.7 + 0.3, r0 = w * 0.1 + k * w * 0.2, r1 = r0 + w * 0.14 * (1 - k); g.strokeStyle = i % 2 ? '#ffd65a' : '#ffffff'; g.lineWidth = w * 0.025; g.beginPath(); g.moveTo(w / 2 + Math.cos(a) * r0, h / 2 + Math.sin(a) * r0); g.lineTo(w / 2 + Math.cos(a) * r1, h / 2 + Math.sin(a) * r1); g.stroke(); } },
};
export class Fx {
  constructor(kind, sizeM, aspect = 1) { this.kind = kind; const px = (kind === 'tag' || kind === 'comment') ? 1024 : 256; Object.assign(this, makeCard(px, px * aspect, sizeM * aspect, false)); this.root = this.me; this.size = sizeM; this.me.geometry.translate(0, -sizeM * aspect / 2, 0);
    this.me.material.depthTest = false; this.me.material.depthWrite = false; this.me.renderOrder = kind === 'smoke' ? 19 : 20; this.me.castShadow = false; this.me.userData.nd = ndFx(this.tex); this.me.userData.fx = true;
    if (kind === 'softdust') { this.me.material.alphaTest = 0; this.me.material.transparent = true; this.me.material.needsUpdate = true; }   // see-through, blended
  }
  draw(k = 1, txt) { const g = this.g, w = this.c.width, h = this.c.height; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); FX[this.kind](g, w, h, k, txt); this.tex.needsUpdate = true; }
  place(x, y, z, cam, s = 1, roll = 0) { this.me.position.set(x, y, z); this.me.quaternion.copy(cam.quaternion); this.me.rotateZ(roll); this.me.scale.setScalar(Math.max(1e-3, s)); }
}
