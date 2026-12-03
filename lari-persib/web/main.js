// "1 Laga Persib = Lari Sampai Mana?" — 1080x1920, Fortune Folly engine (toon sets, cut-out cast, ink post) adapted to vertical.
import * as THREE from './lib/three.module.js';
import * as P from './paint.js';
import * as C from './cast2.js';
import * as SL from './sets_lari.js';
import * as D from './dress.js';
import { act } from './acting.js';
import { buildShots } from './shots_lari.js';

const W = 1080, H = 1920, Q = new URLSearchParams(location.search), FPS = +(Q.get('fps') || 30);
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true, logarithmicDepthBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.NoToneMapping;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, W / H, 0.1, 40000);
const LOG = (m) => console.log('T: ' + m);

async function fonts() {
  for (const [fam, file, w] of [['Anton', 'anton.ttf', '400'], ['Manrope', 'manrope-800.ttf', '800'], ['Big Shoulders', 'bigshoulders-900.ttf', '900']]) {
    const f = new FontFace(fam, `url(fonts/${file})`, { weight: w }); await f.load(); document.fonts.add(f);
  }
}
const img = (src) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });

let SETS = {}, hemi, sky, skyU, cards = [], SHOTS = [], TOTAL = 0, WORDS = [], LOGO = null, PERSIB = null;
const SKY0 = [[0.98, 0.72, 0.45], [0.36, 0.52, 0.82]];

// ---------- ink normal-depth (from the Fortune Folly kit) ----------
const ndMat = new THREE.ShaderMaterial({
  vertexShader: `#include <common>
    #include <logdepthbuf_pars_vertex>
    varying vec3 vN; varying float vD; void main(){ vec4 p = vec4(position,1.); vec3 nn = normal;
    #ifdef USE_INSTANCING
      p = instanceMatrix * p; nn = mat3(instanceMatrix) * nn;
    #endif
    vN = normalize(normalMatrix*nn); vec4 mv = modelViewMatrix*p; vD = -mv.z; gl_Position = projectionMatrix*mv;
    #include <logdepthbuf_vertex>
    }`,
  fragmentShader: `#include <logdepthbuf_pars_fragment>
    varying vec3 vN; varying float vD; void main(){
    #include <logdepthbuf_fragment>
    vec3 n = normalize(vN); if(!gl_FrontFacing) n = -n; gl_FragColor = vec4(n*.5+.5, vD); }`, side: THREE.DoubleSide });
const cardNd = (map) => new THREE.ShaderMaterial({ uniforms: { map: { value: map } },
  vertexShader: `#include <common>
    #include <logdepthbuf_pars_vertex>
    varying vec2 vUv; varying float vD; void main(){ vUv=uv; vec4 mv = modelViewMatrix*vec4(position,1.); vD=-mv.z; gl_Position=projectionMatrix*mv;
    #include <logdepthbuf_vertex>
    }`,
  fragmentShader: `#include <logdepthbuf_pars_fragment>
    uniform sampler2D map; varying vec2 vUv; varying float vD; void main(){
    #include <logdepthbuf_fragment>
    if(texture2D(map,vUv).a<.5) discard; gl_FragColor=vec4(0.,0.,0.,vD); }`, side: THREE.DoubleSide });
const solid = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); solid.needsUpdate = true; const noInkNd = cardNd(solid);

// ---------- character cards ----------
const CW = 1350, CH = 1950, CM = 1.85, PADX = 150, PADY = 300;
const cardGeo = new THREE.PlaneGeometry(CM * 0.9, CM * 1.3); cardGeo.translate(0, CM * 0.63, 0);
const blobTex = P.tex(P.radial('20,14,30', 0.55));
class Card {
  constructor() {
    this.c = document.createElement('canvas'); this.c.width = CW; this.c.height = CH; this.g = this.c.getContext('2d');
    this.t = new THREE.CanvasTexture(this.c); this.t.colorSpace = THREE.SRGBColorSpace; this.t.anisotropy = 8;
    this.mat = new THREE.MeshBasicMaterial({ map: this.t, transparent: true, alphaTest: 0.02, side: THREE.DoubleSide, fog: false });
    this.mesh = new THREE.Mesh(cardGeo, this.mat); this.mesh.userData.nd = cardNd(this.t); this.mesh.castShadow = true;
    this.blob = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false }));
    this.blob.rotation.x = -Math.PI / 2; this.blob.userData.ndSkip = true; scene.add(this.mesh, this.blob); this.key = '';
  }
  draw(key, a) { if (key === this.key) return; this.key = key; const g = this.g; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, CW, CH); g.setTransform(1.5, 0, 0, 1.5, PADX * 1.5, PADY * 1.5); C.person(g, a.o); this.t.needsUpdate = true; }
}
const keyOf = (a) => JSON.stringify(a.o, (k, v) => (typeof v === 'function' ? (v.id || v.name || String(v).length) : typeof v === 'number' ? Math.round(v * 50) / 50 : v));

// ---------- post: ink + grade + depth of field ----------
// supersampled: everything is drawn at SSx the output size and box-filtered down at the end (smooth ink lines, coastlines, edges)
const SS = +(Q.get('ss') || 2), SW = W * SS, SH = H * SS;
const rtColor = new THREE.WebGLRenderTarget(SW, SH, { samples: 4, type: THREE.HalfFloatType });
const rtNd = new THREE.WebGLRenderTarget(SW, SH, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
const rtInk = new THREE.WebGLRenderTarget(SW, SH, { type: THREE.HalfFloatType });
const rtDof = new THREE.WebGLRenderTarget(SW, SH, { type: THREE.HalfFloatType });
const BW = Math.round(W / 2), BH = Math.round(H / 2);
const rtB1 = new THREE.WebGLRenderTarget(BW, BH, { type: THREE.HalfFloatType }), rtB2 = new THREE.WebGLRenderTarget(BW, BH, { type: THREE.HalfFloatType });
const fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), fsGeo = new THREE.PlaneGeometry(2, 2);
const fs = (mat) => { const s = new THREE.Scene(); s.add(new THREE.Mesh(fsGeo, mat)); return s; };
const VS = `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`;
const inkU = { col: { value: rtColor.texture }, nd: { value: rtNd.texture }, res: { value: new THREE.Vector2(SW, SH) }, px: { value: 2.0 * SS }, sat: { value: 1.1 }, vig: { value: 0.22 }, gain: { value: new THREE.Color('#ffffff') }, fade: { value: 0 }, flash: { value: 0 }, kmin: { value: 1.0 }, ss: { value: SS }, inkFar: { value: 1e9 }, aoK: { value: 0.42 }, aoR: { value: 22 * SS }, tone: { value: 1 } };
const inkScene = fs(new THREE.ShaderMaterial({ uniforms: inkU, vertexShader: VS, fragmentShader: `uniform sampler2D col, nd; uniform vec2 res; uniform float px, sat, vig, fade, flash, kmin, ss, inkFar, aoK, aoR, tone; uniform vec3 gain; varying vec2 vUv;
  float edgeAt(vec2 uv, float r){ if (r < .5) return 0.; vec4 c = texture2D(nd, uv); if (dot(c.rgb,c.rgb) < .01) return 0.; float d = c.a; vec3 n = c.rgb*2.-1.; float e = 0.; float rr = r*clamp(7./d,kmin,1.3); float q = rr/(2.*ss);
    for (int i=0;i<16;i++){ float a = float(i)*.785398 + (i>7?.39:0.); float k = i>7?.5:1.; vec2 o = vec2(cos(a),sin(a))*rr*k/res; vec4 s = texture2D(nd, uv+o); float ds = s.a; bool card = dot(s.rgb,s.rgb) < .01;
      if (card && ds > 0.) continue; if (card) ds = 1e6; vec3 ns = s.rgb*2.-1.;
      float rel = (ds-d)/d; float de = smoothstep(.006*q,.02*q,rel); if (!card && dot(n,ns) > .97) de *= smoothstep(.08,.2,rel); e = max(e, de); if (!card && abs(ds-d)/d < .06) e = max(e, smoothstep(.88,.72,dot(n,ns))*.9); }
    return e * (1. - smoothstep(inkFar*.6, inkFar, d)); }
  float aoAt(vec2 uv){ vec4 c = texture2D(nd, uv); if (dot(c.rgb,c.rgb) < .01) return 0.; float d = c.a; float occ = 0., ws = 0.;
    for (int i=0;i<16;i++){ float fi = float(i); float r = aoR*sqrt((fi+.5)/16.); float an = fi*2.39996; vec2 o = vec2(cos(an),sin(an))*r/res;
      vec4 s = texture2D(nd, uv+o); if (dot(s.rgb,s.rgb) < .01) continue; float rel = (d - s.a)/d;
      occ += smoothstep(.003,.025,rel)*(1.-smoothstep(.10,.28,rel)); ws += 1.; }
    return ws > 0. ? occ/16. * (1. - smoothstep(inkFar*.6, inkFar, d)) : 0.; }
  void main(){ vec3 c = texture2D(col, vUv).rgb; float ao = aoAt(vUv); c *= 1. - aoK*smoothstep(0.,.6,ao);
    float e = edgeAt(vUv, px); c = mix(c, vec3(.014,.01,.012), e);
    { vec3 g = pow(max(c, 0.), vec3(1./2.2)); float lu = dot(g, vec3(.299,.587,.114));
      g = mix(g, g*g*(3.-2.*g), .20*tone);
      g += (vec3(.035,.012,-.03)*smoothstep(.45,1.,lu) + vec3(-.02,.0,.035)*(1.-smoothstep(.0,.45,lu)))*tone;
      c = pow(max(g, 0.), vec3(2.2)); }
    float l = dot(c, vec3(.299,.587,.114)); c = mix(vec3(l), c, sat); c *= gain; vec2 q = vUv-.5; c *= 1. - vig*dot(q,q)*2.4; c = mix(c, vec3(1.), flash); c *= 1. - fade; gl_FragColor = vec4(c,1.); }` }));
const dofU = { src: { value: rtInk.texture }, nd: { value: rtNd.texture }, res: { value: new THREE.Vector2(SW, SH) }, focus: { value: 5 }, cinf: { value: 0 } };
const dofScene = fs(new THREE.ShaderMaterial({ uniforms: dofU, vertexShader: VS, fragmentShader: `uniform sampler2D src, nd; uniform vec2 res; uniform float focus, cinf; varying vec2 vUv;
  float coc(vec2 uv){ float d = texture2D(nd, uv).a; if (d <= 0.) d = 2000.; float k = 1.-focus/d; return k>0. ? cinf*k : min(-k*cinf, cinf*1.4); }
  void main(){ float c0 = coc(vUv); if (cinf < .5 || c0 < .6) { gl_FragColor = vec4(texture2D(src, vUv).rgb,1.); return; }
    vec3 acc = vec3(0.); float ws = 0.; for (int i=0;i<40;i++){ float fi=float(i); float r = sqrt((fi+.5)/40.); float a = fi*2.39996; vec2 o = vec2(cos(a),sin(a))*r*c0/res; float cs = coc(vUv+o); float w = smoothstep(r*c0-1.5, r*c0+.5, cs+.5); acc += texture2D(src, vUv+o).rgb*w; ws += w; }
    gl_FragColor = vec4(acc/max(ws,1e-3),1.); }` }));
dofScene.children[0].material.toneMapped = false;
// downsample SSxSS -> 1: tent filter over the source texels (bilinear taps), then sRGB out
// bloom: bright parts of the frame, blurred at half output size, added back before tone mapping
const brU = { src: { value: rtDof.texture }, res: { value: new THREE.Vector2(SW, SH) }, thr: { value: 0.85 } };
const brScene = fs(new THREE.ShaderMaterial({ uniforms: brU, vertexShader: VS, fragmentShader: `uniform sampler2D src; uniform vec2 res; uniform float thr; varying vec2 vUv;
  void main(){ vec2 p = 1./res; vec3 c = (texture2D(src, vUv+p).rgb + texture2D(src, vUv-p).rgb + texture2D(src, vUv+vec2(p.x,-p.y)).rgb + texture2D(src, vUv+vec2(-p.x,p.y)).rgb)*.25;
    float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c*max(l-thr, 0.)/max(l, 1e-3), 1.); }` }));
const blU = { src: { value: rtB1.texture }, dir: { value: new THREE.Vector2(1, 0) }, res: { value: new THREE.Vector2(BW, BH) } };
const blScene = fs(new THREE.ShaderMaterial({ uniforms: blU, vertexShader: VS, fragmentShader: `uniform sampler2D src; uniform vec2 dir, res; varying vec2 vUv;
  void main(){ vec2 o = dir/res; vec3 c = texture2D(src, vUv).rgb*.2270;
    c += (texture2D(src, vUv+o*1.385).rgb + texture2D(src, vUv-o*1.385).rgb)*.3162; c += (texture2D(src, vUv+o*3.231).rgb + texture2D(src, vUv-o*3.231).rgb)*.0703;
    gl_FragColor = vec4(c, 1.); }` }));
const dsU = { src: { value: rtDof.texture }, bloom: { value: rtB1.texture }, res: { value: new THREE.Vector2(SW, SH) }, bk: { value: 0.35 }, expo: { value: 1.0 }, tm: { value: 1.0 } };
const dsScene = fs(new THREE.ShaderMaterial({ uniforms: dsU, vertexShader: VS, fragmentShader: `uniform sampler2D src, bloom; uniform vec2 res; uniform float bk, expo, tm; varying vec2 vUv;
  vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14), 0., 1.); }
  void main(){ vec2 p = 1./res; vec3 c = texture2D(src, vUv).rgb*.4;
    c += (texture2D(src, vUv+vec2(p.x,p.y)).rgb + texture2D(src, vUv+vec2(-p.x,p.y)).rgb + texture2D(src, vUv+vec2(p.x,-p.y)).rgb + texture2D(src, vUv+vec2(-p.x,-p.y)).rgb)*.15;
    c += texture2D(bloom, vUv).rgb*bk;
    c = mix(c, aces(c*expo), tm);
    gl_FragColor = linearToOutputTexel(vec4(c,1.)); }` }));
dsScene.children[0].material.toneMapped = false;

const swapForNd = (on) => scene.traverse((o) => {
  if (o.isSprite) { if (on) { o.userData.vis0 = o.visible; o.visible = false; } else if (o.userData.vis0 !== undefined) { o.visible = o.userData.vis0; delete o.userData.vis0; } return; }
  if (!o.isMesh && !o.isPoints && !o.isLine) return;
  if (on) { o.userData.mat0 = o.material; if (o.userData.ndSkip || o.userData.sky || o.isPoints || o.isLine) { o.userData.vis0 = o.visible; o.visible = false; return; } o.material = o.userData.nd || (o.userData.noInk ? noInkNd : ndMat); }
  else { o.material = o.userData.mat0; if (o.userData.vis0 !== undefined) { o.visible = o.userData.vis0; delete o.userData.vis0; } }
});

function autoFocus(st, acts) {
  const inv = camera.matrixWorldInverse, vis = [];
  for (const a of acts || []) { const s = a.s || 1, h = new THREE.Vector3(a.x, (a.y || 0) + 1.45 * s, a.z), p = h.clone().project(camera); if (Math.abs(p.x) < 0.9 && Math.abs(p.y) < 0.98 && p.z < 1) vis.push(-h.applyMatrix4(inv).z); }
  if (vis.length) return Math.max(0.3, Math.min(...vis));
  return Math.max(0.3, -new THREE.Vector3(...st.cam.look).applyMatrix4(inv).z);
}
const ENV = {}; let pmrem = null, envScene = null;
function envFor(key, L) {
  if (ENV[key]) return ENV[key];
  if (!pmrem) { pmrem = new THREE.PMREMGenerator(renderer); envScene = new THREE.Scene(); const s2 = new THREE.Mesh(sky.geometry, sky.material); envScene.add(s2); }
  const sc = L.envCols || L.skyCols || SKY0; skyU.a.value.set(...sc[0]); skyU.b.value.set(...sc[1]); skyU.cov.value = L.sky ? (L.clouds ?? 1.0) : 1.0;
  ENV[key] = pmrem.fromScene(envScene, 0.04, 1, 40000).texture; return ENV[key];
}
function renderState(st, f) {
  for (const k in SETS) SETS[k].visible = k === st.set;
  const set = SETS[st.set], L = set.userData.look;
  scene.environment = L.env === false ? null : envFor(st.set, L);
  hemi.color.set(L.hemi[0]); hemi.groundColor.set(L.hemi[1]); hemi.intensity = L.hemi[2];
  scene.fog.color.set(L.fog[0]); scene.fog.near = L.fog[1]; scene.fog.far = L.fog[2]; sky.visible = !!L.sky;
  const sc = L.skyCols || SKY0; skyU.a.value.set(...sc[0]); skyU.b.value.set(...sc[1]); skyU.cov.value = L.clouds ?? 1.0;
  if (set.update) set.update(st.state || {}, f);
  const c = st.cam; camera.position.set(...c.pos);
  const sl = set.userData.sun, sh0 = set.userData.sunHome;
  if (sl && sh0) { const tight = (st.actors || []).some((a) => !a.s || a.s < 3) && c.pos[1] < 12, d = new THREE.Vector3(...sh0.pos).normalize();
    const P = tight ? new THREE.Vector3(c.look[0] * 0.6 + c.pos[0] * 0.4, 0, c.look[2] * 0.6 + c.pos[2] * 0.4) : new THREE.Vector3(0, 0, 0), ext = tight ? 24 : sh0.ext;
    sl.target.position.copy(P); sl.position.copy(tight ? P.clone().addScaledVector(d, 300) : new THREE.Vector3(...sh0.pos)); Object.assign(sl.shadow.camera, { left: -ext, right: ext, top: ext, bottom: -ext, near: 1, far: tight ? 700 : sh0.far });
    sl.shadow.camera.updateProjectionMatrix(); sl.target.updateMatrixWorld(); }
  if (st.shake) { const d = Math.hypot(c.pos[0] - c.look[0], c.pos[1] - c.look[1], c.pos[2] - c.look[2]), amp = st.shake * Math.min(0.06, 0.014 * d); camera.position.add(new THREE.Vector3(Math.sin(f * 1.3) * amp, Math.sin(f * 1.7 + 1) * amp * 0.8, 0)); }
  camera.up.set(0, 1, 0); camera.lookAt(...c.look); camera.rotateZ((c.roll || 0) * Math.PI / 180);
  camera.fov = c.fov || 40; camera.near = c.near || 0.1; camera.far = c.far || 40000; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); D.faceCamera(set, camera);
  sky.position.copy(camera.position);
  cards.forEach((cd) => { cd.mesh.visible = cd.blob.visible = false; });
  const acts = (st.actors || []).map((a, i) => act(a, i, f, st.actors, st, camera.position));
  acts.forEach((a, i) => {
    const cd = cards[i] || (cards[i] = new Card());
    cd.draw(keyOf(a), a); cd.mesh.visible = true; const s = a.s || 1; cd.mesh.scale.set(s, s, s); cd.mat.color.setRGB(...(L.charTint || [1, 1, 1]));
    const gy = a.y === undefined ? (set.userData.groundY || 0) : 0; cd.mesh.position.set(a.x, (a.y || 0) + gy + 0.012 * s + (a.bob || 0), a.z); cd.mesh.rotation.set(0, Math.atan2(camera.position.x - a.x, camera.position.z - a.z), 0);
    cd.blob.visible = a.blob !== false; cd.blob.position.set(a.x, (a.y || 0) + gy + 0.015 * s, a.z); cd.blob.scale.set(0.9 * s, 0.5 * s, 1);
  });
  renderer.setRenderTarget(rtColor); renderer.setClearColor(0x000000, 1); renderer.clear(); renderer.render(scene, camera);
  const fog = scene.fog; scene.fog = null; renderer.shadowMap.autoUpdate = false;
  swapForNd(true); renderer.setRenderTarget(rtNd); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(scene, camera); swapForNd(false);
  scene.fog = fog; renderer.shadowMap.autoUpdate = true;
  inkU.sat.value = L.sat; inkU.gain.value.set(st.gain || L.gain); inkU.fade.value = st.fade || 0; inkU.flash.value = st.flash || 0; inkU.px.value = (st.ink ?? L.ink ?? 3.3) * SS; inkU.inkFar.value = L.inkFar || 1e9; inkU.aoK.value = st.ao ?? L.ao ?? 0.42; inkU.tone.value = L.tone ?? 1;
  renderer.setRenderTarget(rtInk); renderer.render(inkScene, fsCam);
  dofU.focus.value = st.dof?.lock ? st.dof.focus : autoFocus(st, acts); dofU.cinf.value = (st.dof?.cinf ?? 0) * SS;
  renderer.setRenderTarget(rtDof); renderer.render(dofScene, fsCam);
  renderer.setRenderTarget(rtB1); renderer.render(brScene, fsCam);
  for (let k = 0; k < 2; k++) { blU.src.value = rtB1.texture; blU.dir.value.set(1 + k * 1.5, 0); renderer.setRenderTarget(rtB2); renderer.render(blScene, fsCam);
    blU.src.value = rtB2.texture; blU.dir.value.set(0, 1 + k * 1.5); renderer.setRenderTarget(rtB1); renderer.render(blScene, fsCam); }
  dsU.bk.value = L.bloom ?? 0.35; dsU.expo.value = L.expo ?? 1.0; dsU.tm.value = L.tm ?? 1.0;
  renderer.setRenderTarget(null); renderer.render(dsScene, fsCam);
  // labels (layer 1) drawn last, crisp and untouched by blur/tone mapping
  camera.layers.set(1); renderer.autoClear = false; renderer.render(scene, camera); renderer.autoClear = true; camera.layers.set(0);
  return acts;
}

// ---------- 2D overlay: cover title, pop labels, counters, subtitles, logo, poll ----------
const ov = document.createElement('canvas'); ov.width = W; ov.height = H; const g = ov.getContext('2d');
const ovT = new THREE.CanvasTexture(ov); ovT.colorSpace = THREE.SRGBColorSpace;
const ovScene = fs(new THREE.MeshBasicMaterial({ map: ovT, transparent: true, depthTest: false, toneMapped: false }));
const INK = '#1c120e', YEL = '#ffd23a', BLUE = '#1f4fa8';
const popK = (k) => (k < 0.14 ? 0.3 + 0.85 * Math.sin((k / 0.14) * Math.PI / 2) * 1.0 + (k > 0.1 ? 0 : 0) : k < 0.22 ? 1.15 - 0.15 * ((k - 0.14) / 0.08) : 1);
function pill(text, x, y, o = {}) {
  const size = o.size || 96, k = o.k ?? 1, a = Math.min(1, k / 0.05, o.fadeOut ? (1 - k) / 0.08 : 1), sc = o.noPop ? 1 : popK(k); if (a <= 0) return;
  g.save(); g.globalAlpha = Math.max(0, a); g.translate(x, y); g.scale(sc, sc); g.rotate(o.tilt ?? -0.035);
  g.font = `900 ${size}px Anton`; g.textAlign = 'center'; g.textBaseline = 'middle'; const tw = g.measureText(text).width; const bh = size * 1.32;
  g.fillStyle = o.bg || YEL; g.strokeStyle = INK; g.lineWidth = 12; g.beginPath(); g.roundRect(-tw / 2 - 40, -bh / 2, tw + 80, bh, 24); g.fill(); g.stroke();
  g.fillStyle = o.fg || INK; g.fillText(text, 0, 6);
  if (o.sub) { g.font = `900 ${o.subSize || 46}px Anton`; const sw = g.measureText(o.sub).width; g.fillStyle = INK; g.beginPath(); g.roundRect(-sw / 2 - 26, bh / 2 + 10, sw + 52, (o.subSize || 46) * 1.45, 14); g.fill(); g.fillStyle = '#ffffff'; g.fillText(o.sub, 0, bh / 2 + 10 + (o.subSize || 46) * 0.75); }
  g.restore();
}
function subtitle(t) {
  // 3-word chunks from the narration timing; active word yellow; Kilas90Menit offside style
  let chunk = null; for (const c of WORDS) if (t >= c.s && t < c.e) { chunk = c; break; } if (!chunk) return;
  g.save(); g.font = '800 88px Manrope'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  const ws = chunk.w.map((w) => w.w.toUpperCase()), widths = ws.map((w) => g.measureText(w).width), sp = 24, tot = widths.reduce((a, b) => a + b, 0) + sp * (ws.length - 1);
  let x = W / 2 - tot / 2; const y = 1230, k = Math.min(1, (t - chunk.s) / 0.08), sc = 0.85 + 0.15 * k;
  g.translate(W / 2, y); g.scale(sc, sc); g.translate(-W / 2, -y);
  ws.forEach((w, i) => { const act = t >= chunk.w[i].s && t < (chunk.w[i + 1]?.s ?? chunk.e); g.lineWidth = 18; g.strokeStyle = '#000'; g.strokeText(w, x, y); g.fillStyle = act ? '#FFD84A' : '#ffffff'; g.fillText(w, x, y); x += widths[i] + sp; });
  g.restore();
}
function counter(c) { // big km meter, e.g. { v: 9.2, unit: 'KM', x, y, label }
  g.save(); g.translate(c.x ?? W / 2, c.y ?? 420); const sc = popK(c.k ?? 1); g.scale(sc, sc); g.rotate(c.tilt ?? 0.02);
  const txt = c.text ?? (c.v.toLocaleString('id-ID', { minimumFractionDigits: c.dec ?? 0, maximumFractionDigits: c.dec ?? 0 }) + ' ' + (c.unit || 'KM'));
  g.font = `900 ${c.size || 150}px Anton`; g.textAlign = 'center'; g.textBaseline = 'middle'; const tw = g.measureText(txt).width, bh = (c.size || 150) * 1.25;
  g.fillStyle = c.bg || INK; g.strokeStyle = c.bg ? INK : YEL; g.lineWidth = 10; g.beginPath(); g.roundRect(-tw / 2 - 44, -bh / 2, tw + 88, bh, 26); g.fill(); g.stroke();
  g.fillStyle = c.fg || YEL; g.fillText(txt, 0, 8);
  if (c.label) { g.font = '900 50px Anton'; const lw = g.measureText(c.label).width; g.fillStyle = '#ffffff'; g.strokeStyle = INK; g.lineWidth = 8; g.beginPath(); g.roundRect(-lw / 2 - 24, -bh / 2 - 74, lw + 48, 66, 14); g.fill(); g.stroke(); g.fillStyle = INK; g.fillText(c.label, 0, -bh / 2 - 40); }
  g.restore();
}
function cover(k) { // frame-0 hook: question at the top, safe zone
  const a = Math.min(1, (1 - k) / 0.15 + 0.0); g.save(); g.globalAlpha = Math.max(0, Math.min(1, a));
  pill('1 LAGA PERSIB', W / 2, 330, { size: 110, bg: BLUE, fg: '#ffffff', tilt: -0.04, noPop: true });
  pill('= LARI SAMPAI MANA?', W / 2, 500, { size: 96, tilt: 0.03, noPop: true });
  g.restore();
}
function poll(k, sel) {
  const items = [['A', 'GELANDANG'], ['B', 'BEK SAYAP'], ['C', 'STRIKER']];
  g.save(); g.globalAlpha = Math.min(1, k / 0.05);
  pill('SIAPA PALING CAPEK?', W / 2, 300, { size: 84, k: k * 2, tilt: -0.03 });
  items.forEach(([l, t], i) => { const kk = Math.max(0, Math.min(1, (k - 0.12 - i * 0.08) / 0.5)); if (kk <= 0) return; const y = 470 + i * 150, sc = popK(kk); g.save(); g.translate(W / 2, y); g.scale(sc, sc);
    g.fillStyle = '#ffffff'; g.strokeStyle = INK; g.lineWidth = 10; g.beginPath(); g.roundRect(-380, -58, 760, 116, 22); g.fill(); g.stroke();
    g.fillStyle = BLUE; g.beginPath(); g.roundRect(-380, -58, 130, 116, [22, 0, 0, 22]); g.fill(); g.stroke(); g.fillStyle = '#fff'; g.font = '900 76px Anton'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(l, -315, 6);
    g.fillStyle = INK; g.textAlign = 'left'; g.fillText(t, -220, 6); g.restore(); });
  g.restore();
}
function follow(k) { const kk = Math.max(0, Math.min(1, k)); if (kk <= 0) return; g.save(); g.translate(W / 2 + 70, 1060); g.scale(popK(kk), popK(kk));
  g.fillStyle = '#e2342b'; g.strokeStyle = INK; g.lineWidth = 10; g.beginPath(); g.roundRect(-200, -62, 400, 124, 62); g.fill(); g.stroke(); g.fillStyle = '#fff'; g.font = '900 74px Anton'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('+ FOLLOW', 0, 6);
  if (LOGO) { const s = 170; g.drawImage(LOGO, -200 - 30 - s, -s * LOGO.height / LOGO.width / 2, s, s * LOGO.height / LOGO.width); } g.restore(); }
function source(text, y = 1490) { g.save(); g.font = '700 30px Manrope'; g.textAlign = 'center'; g.textBaseline = 'middle'; const tw = g.measureText(text).width; g.fillStyle = 'rgba(12,16,28,.78)'; g.beginPath(); g.roundRect(W / 2 - tw / 2 - 20, y - 24, tw + 40, 48, 12); g.fill(); g.fillStyle = '#e9eef6'; g.fillText(text, W / 2, y + 1); g.restore(); }
function drawOverlay(st, t, shot) {
  g.clearRect(0, 0, W, H);
  const o = st.ov || {};
  if (o.cover !== undefined) cover(o.cover);
  for (const p of o.pills || []) pill(p.text, p.x ?? W / 2, p.y ?? 420, p);
  for (const c of o.counters || []) counter(c);
  if (o.poll !== undefined) poll(o.poll);
  if (o.follow !== undefined) follow(o.follow);
  if (o.source) source(o.source, o.sourceY);
  if (!o.noSub) subtitle(t);
  if (LOGO && !o.noLogo) { g.save(); g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 14; const s = 128; g.drawImage(LOGO, 92 - s / 2, 118 - s * LOGO.height / LOGO.width / 2, s, s * LOGO.height / LOGO.width); g.restore(); }
  ovT.needsUpdate = true; renderer.autoClear = false; renderer.render(ovScene, fsCam); renderer.autoClear = true;
}

// ---------- timeline ----------
function shotAt(t) { let i = SHOTS.findIndex((s) => t >= s.t0 && t < s.t1); if (i < 0) i = SHOTS.length - 1; return SHOTS[i]; }
window.renderAt = (t) => {
  const sh = shotAt(t), u = Math.min(1, Math.max(0, (t - sh.t0) / Math.max(1e-6, sh.t1 - sh.t0))), lf = Math.round((t - sh.t0) * 30);
  const st = sh.fn(u, lf, t); renderState(st, Math.round(t * 30)); drawOverlay(st, t, sh); return sh.id;
};

async function boot() {
  await fonts(); LOGO = await img('assets/logo_kilas.png'); PERSIB = await img('assets/persib.png'); LOG('fonts, logos');
  const DATA = await (await fetch('peta.json')).json();
  try { const ws = await (await fetch('words.json')).json(); WORDS = chunkWords(ws); } catch (e) { WORDS = []; }
  const TM = await (await fetch('terrain/terrain.json')).json(), TER = {};
  for (const k of ['java', 'indo']) TER[k] = { meta: TM[k], h: new Float32Array(await (await fetch(`terrain/${k}_h.bin`)).arrayBuffer()), col: await img(`terrain/${k}_col.png`), sea: k === 'indo' ? await img('terrain/indo_sea.png') : null };
  SETS = { gbla: SL.gbla(), peta: SL.peta(DATA, TER), ganti: SL.ganti() }; window.SETS = SETS; window.CARDS = () => cards;
  for (const k in SETS) { SETS[k].visible = false; scene.add(SETS[k]); }
  hemi = new THREE.HemisphereLight('#ffffff', '#444444', 1); scene.add(hemi);
  scene.fog = new THREE.Fog('#c9b9a6', 22, 70);
  skyU = { a: { value: new THREE.Vector3(...SKY0[0]) }, b: { value: new THREE.Vector3(...SKY0[1]) }, cov: { value: 0.56 }, sunDir: { value: new THREE.Vector3(-0.45, 0.62, 0.64).normalize() } };
  sky = new THREE.Mesh(new THREE.SphereGeometry(30000, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: skyU, fog: false,
    vertexShader: `#include <common>
      #include <logdepthbuf_pars_vertex>
      varying vec3 vP; void main(){ vP=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      #include <logdepthbuf_vertex>
      }`,
    fragmentShader: `#include <logdepthbuf_pars_fragment>
      uniform vec3 a, b, sunDir; uniform float cov; varying vec3 vP;
      float h31(vec3 p){ p = fract(p*.3183099+.1); p *= 17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
      float vn(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.-2.*f);
        return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
                   mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }
      float fbm(vec2 p){ float s = 0., w = .5; vec3 q = vec3(p, 1.7); for (int i = 0; i < 6; i++){ s += w*vn(q); q = q*2.03 + vec3(1.7,9.2,3.1); w *= .5; } return s; }
      void main(){
      #include <logdepthbuf_fragment>
      vec3 d = normalize(vP); float h = d.y;
      vec3 col = mix(a, b, smoothstep(-.02,.35,h));
      col = mix(col, vec3(.93,.95,.97), (1.-smoothstep(0.,.10,abs(h)))*.55);            // bright haze at the horizon
      col += vec3(1.,.93,.78)*pow(max(dot(d,sunDir),0.),24.)*.35;                    // sun glow
      if (cov < 1. && h > -.01) {
        vec2 uv = d.xz/(h+.10)*1.35;
        float n = fbm(uv), n2 = fbm(uv + sunDir.xz*.10);
        float m = smoothstep(cov, cov+.16, n)*smoothstep(.0,.10,h);
        float lit = clamp(.72 + (n2-n)*-3.2, .45, 1.08);
        vec3 cc = mix(vec3(.60,.65,.74), vec3(1.,.985,.96), lit);
        cc = mix(cc, col, smoothstep(.05,.0,h)*.6);
        col = mix(col, cc, m*.95);
      }
      gl_FragColor = vec4(pow(col, vec3(2.2)), 1.); }` }));
  sky.userData.sky = true; sky.renderOrder = -1; scene.add(sky);
  SHOTS = buildShots({ C, PLACES: SL.PLACES, proj: SL.proj, oval: SL.oval, PERSIB, hXZ: SL.hXZ }); let t = 0; for (const s of SHOTS) { s.t0 = t; t += s.dur; s.t1 = t; } TOTAL = t;
  window.SHOTS_INFO = SHOTS.map((s) => ({ id: s.id, t0: s.t0, t1: s.t1 })); window.TOTAL_SEC = TOTAL;
  // compile everything once
  for (const s of SHOTS.filter((x, i, a) => a.findIndex((y) => y.fn(0.5, 15, 0).set === x.fn(0.5, 15, 0).set) === i)) window.renderAt((s.t0 + s.t1) / 2);
  LOG('ready ' + TOTAL.toFixed(2) + 's, ' + SHOTS.length + ' shots'); window.ready = true;
}
function chunkWords(ws) { // groups of max 3 words, broken at punctuation; each chunk shown until the next starts (max +0.6 s)
  const out = []; let cur = [];
  const push = () => { if (!cur.length) return; out.push({ w: cur.map((x) => ({ w: x.w.replace(/[.,?!:]/g, ''), s: x.s })), s: cur[0].s, e: cur[cur.length - 1].e }); cur = []; };
  ws.forEach((w) => { const len = cur.reduce((a, x) => a + x.w.length + 1, 0); if (cur.length && len + w.w.length > 19) push(); cur.push(w); if (cur.length === 3 || /[.,?!:]$/.test(w.w)) push(); }); push();
  out.forEach((c, i) => { const n = out[i + 1]; c.e = n ? Math.min(n.s, c.e + 0.6) : c.e + 0.6; });
  return out;
}
boot().catch((e) => { window.err = 'boot: ' + e.message; console.log('ERR ' + e.stack); });
