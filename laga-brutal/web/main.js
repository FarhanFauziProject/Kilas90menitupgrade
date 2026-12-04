// "Laga Paling Brutal" (Battle of Santiago 1962) — 1080x1920. three.js sets + 3D bean characters + ink/grade/DOF/bloom post.
// ?layer=world|paint|chars|light|color|full  (the 6 review layers; world = clay)
import * as THREE from './lib/three.module.js';
import * as CH from './chars.js';
import * as SS_ from './sets/stadion.js';
import * as SK from './sets/kecil.js';
import { buildShots, buildModelShots, CAST } from './shots.js';

const W = 1080, H = 1920, Q = new URLSearchParams(location.search), FPS = +(Q.get('fps') || 30), LAYER = Q.get('layer') || 'full';
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true, logarithmicDepthBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.NoToneMapping;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, W / H, 0.1, 90000);
const LOG = (m) => console.log('T: ' + m);

async function fonts() { for (const [fam, file, w] of [['Anton', 'anton.ttf', '400'], ['Manrope', 'manrope-800.ttf', '800'], ['Big Shoulders', 'bigshoulders-900.ttf', '900']]) { const f = new FontFace(fam, `url(fonts/${file})`, { weight: w }); await f.load(); document.fonts.add(f); } }
const img = (src) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });

let SETS = {}, hemi, sky, skyU, SHOTS = [], TOTAL = 0, WORDS = [], LOGO = null;
const SKY0 = [[0.98, 0.72, 0.45], [0.36, 0.52, 0.82]];

// ---------- normal+depth pass (ink edges, SSAO, DOF) ----------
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
// alpha-tested text planes keep their cut-out in the nd pass
const ndCut = (map) => new THREE.ShaderMaterial({ uniforms: { map: { value: map } },
  vertexShader: `#include <common>
    #include <logdepthbuf_pars_vertex>
    varying vec2 vUv; varying vec3 vN; varying float vD; void main(){ vUv=uv; vN = normalize(normalMatrix*normal); vec4 mv = modelViewMatrix*vec4(position,1.); vD=-mv.z; gl_Position=projectionMatrix*mv;
    #include <logdepthbuf_vertex>
    }`,
  fragmentShader: `#include <logdepthbuf_pars_fragment>
    uniform sampler2D map; varying vec2 vUv; varying vec3 vN; varying float vD; void main(){
    #include <logdepthbuf_fragment>
    if(texture2D(map,vUv).a<.5) discard; vec3 n = normalize(vN); if(!gl_FrontFacing) n = -n; gl_FragColor=vec4(n*.5+.5, vD); }`, side: THREE.DoubleSide });

// ---------- post: ink + grade + depth of field + bloom ----------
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
const inkU = { col: { value: rtColor.texture }, nd: { value: rtNd.texture }, res: { value: new THREE.Vector2(SW, SH) }, px: { value: 2.0 * SS }, sat: { value: 1.1 }, vig: { value: 0.22 }, gain: { value: new THREE.Color('#ffffff') }, fade: { value: 0 }, flash: { value: 0 }, kmin: { value: 1.0 }, ss: { value: SS }, inkFar: { value: 1e9 }, aoK: { value: 0.42 }, aoR: { value: 22 * SS }, tone: { value: 1 }, warm: { value: 1 } };
const inkScene = fs(new THREE.ShaderMaterial({ uniforms: inkU, vertexShader: VS, fragmentShader: `uniform sampler2D col, nd; uniform vec2 res; uniform float px, sat, vig, fade, flash, kmin, ss, inkFar, aoK, aoR, tone, warm; uniform vec3 gain; varying vec2 vUv;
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
    float e = edgeAt(vUv, px); c = mix(c, vec3(.03,.018,.014), e*.85);
    { vec3 g = pow(max(c, 0.), vec3(1./2.2)); float lu = dot(g, vec3(.299,.587,.114));
      g = mix(g, g*g*(3.-2.*g), .18*tone);
      g += (vec3(.035,.014,-.03)*smoothstep(.45,1.,lu) + vec3(-.02,.0,.035)*(1.-smoothstep(.0,.45,lu)))*tone*warm;
      c = pow(max(g, 0.), vec3(2.2)); }
    float l = dot(c, vec3(.299,.587,.114)); c = mix(vec3(l), c, sat); c *= gain; vec2 q = vUv-.5; c *= 1. - vig*dot(q,q)*2.4; c = mix(c, vec3(1.), flash); c *= 1. - fade; gl_FragColor = vec4(c,1.); }` }));
const dofU = { src: { value: rtInk.texture }, nd: { value: rtNd.texture }, res: { value: new THREE.Vector2(SW, SH) }, focus: { value: 5 }, cinf: { value: 0 } };
const dofScene = fs(new THREE.ShaderMaterial({ uniforms: dofU, vertexShader: VS, fragmentShader: `uniform sampler2D src, nd; uniform vec2 res; uniform float focus, cinf; varying vec2 vUv;
  float coc(vec2 uv){ float d = texture2D(nd, uv).a; if (d <= 0.) d = 20000.; float k = 1.-focus/d; return k>0. ? cinf*k : min(-k*cinf, cinf*1.4); }
  void main(){ float c0 = coc(vUv); if (cinf < .5 || c0 < .6) { gl_FragColor = vec4(texture2D(src, vUv).rgb,1.); return; }
    vec3 acc = vec3(0.); float ws = 0.; for (int i=0;i<40;i++){ float fi=float(i); float r = sqrt((fi+.5)/40.); float a = fi*2.39996; vec2 o = vec2(cos(a),sin(a))*r*c0/res; float cs = coc(vUv+o); float w = smoothstep(r*c0-1.5, r*c0+.5, cs+.5); acc += texture2D(src, vUv+o).rgb*w; ws += w; }
    gl_FragColor = vec4(acc/max(ws,1e-3),1.); }` }));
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
for (const s of [dofScene, dsScene]) s.children[0].material.toneMapped = false;

const swapForNd = (on) => scene.traverse((o) => {
  if (o.isSprite) { if (on) { o.userData.vis0 = o.visible; o.visible = false; } else if (o.userData.vis0 !== undefined) { o.visible = o.userData.vis0; delete o.userData.vis0; } return; }
  if (!o.isMesh && !o.isPoints && !o.isLine) return;
  if (on) { o.userData.mat0 = o.material; if (o.userData.ndSkip || o.userData.outline || o.userData.sky || o.isPoints || o.isLine || (o.material && o.material.transparent && !o.material.alphaTest)) { o.userData.vis0 = o.visible; o.visible = false; return; }
    const m = o.material; o.material = (m && m.alphaTest > 0 && m.map) ? (o.userData.nd || (o.userData.nd = ndCut(m.map))) : ndMat; }
  else { o.material = o.userData.mat0; if (o.userData.vis0 !== undefined) { o.visible = o.userData.vis0; delete o.userData.vis0; } }
});

const ENV = {}; let pmrem = null, envScene = null;
function envFor(key, L) {
  if (ENV[key]) return ENV[key];
  if (!pmrem) { pmrem = new THREE.PMREMGenerator(renderer); envScene = new THREE.Scene(); envScene.add(new THREE.Mesh(sky.geometry, sky.material)); }
  const sc = L.envCols || L.skyCols || SKY0; skyU.a.value.set(...sc[0]); skyU.b.value.set(...sc[1]); skyU.cov.value = L.sky ? (L.clouds ?? 1.0) : 1.0;
  ENV[key] = pmrem.fromScene(envScene, 0.04, 1, 40000).texture; return ENV[key];
}
// ---------- review layers ----------
const CLAY = new THREE.MeshStandardMaterial({ color: '#e2dfda', roughness: 0.9, metalness: 0 }), CLAY2 = new THREE.MeshStandardMaterial({ color: '#e2dfda', roughness: 0.9, metalness: 0, side: THREE.DoubleSide });
const CLAYI = new THREE.MeshStandardMaterial({ color: '#e2dfda', roughness: 0.9, metalness: 0 });  // instanced (colours dropped)
function layerize(root) {
  if (root.userData.layered || LAYER !== 'world') return; root.userData.layered = true;
  root.traverse((o) => {
    if (o.isSprite) { o.visible = false; return; }
    if (o.isLight && !o.isDirectionalLight && !o.isHemisphereLight) { o.intensity = 0; return; }
    if (!o.isMesh) return; const m = o.material; if (!m) return;
    if (o.userData.outline || o.userData.ink || o.userData.isFace) return;                 // character line work + faces stay (faces show which way they look)
    if (!Array.isArray(m) && (m.blending === THREE.AdditiveBlending || (m.transparent && !m.alphaTest))) { o.visible = false; return; }
    if (!Array.isArray(m) && m.alphaTest > 0 && m.map) return;                              // in-world text keeps its print
    if (o.isInstancedMesh) { o.instanceColor = null; o.material = CLAYI; return; }
    o.material = (!Array.isArray(m) && m.side === THREE.DoubleSide) ? CLAY2 : CLAY;
  });
}
const lookOf = (set, st) => { const L0 = (set.userData.looks && set.userData.looks[st.look || 'day']) || set.userData.look;
  if (LAYER === 'world') return { ...L0, sat: 0, bloom: 0, expo: 1.0, skyCols: [[0.66, 0.67, 0.7], [0.44, 0.46, 0.51]], envCols: [[0.9, 0.9, 0.9], [0.5, 0.5, 0.52]], clouds: 0, hemi: ['#ffffff', '#8a8a8a', 0.6], tone: 0, gain: '#ffffff', fog: ['#a9abb1', L0.fog[1], L0.fog[2] * 1.6], sky: true, env: true, sun: L0.sun ? { ...L0.sun, color: '#ffffff', i: Math.max(1.6, L0.sun.i) } : null, worldSun: true, lamps: 0 };
  if (LAYER === 'paint') return { ...L0, bloom: 0, tone: 0, hemi: ['#ffffff', '#9a9a9a', 0.95], gain: '#ffffff' };
  if (LAYER === 'chars' || LAYER === 'light') return { ...L0, tone: 0, gain: '#ffffff', sat: 1.0 };
  return L0; };

// ---------- characters ----------
const BEANS = {}, OBJS = {};
function bean(id) {
  if (BEANS[id]) return BEANS[id];
  const spec = CAST[id] || CAST[id.replace(/\d+$/, '')] || {}; const b = new CH.Bean(spec); b.id = id; b.propCache = {};
  b.root.traverse((o) => { if (o.isMesh && o.material && o.material.type === 'MeshBasicMaterial' && !o.userData.outline && o !== b.face) o.userData.ink = true; });
  b.face.userData.isFace = true; scene.add(b.root); layerize(b.root); BEANS[id] = b; return b;
}
function resolveProps(b, a) { if (!a.arms) return a; const arms = {}; for (const s of ['L', 'R']) { const A = a.arms[s]; if (!A) continue; if (typeof A.prop === 'string') { const k = A.prop + s; if (!b.propCache[k]) { b.propCache[k] = CH.prop(A.prop); layerize(b.propCache[k].obj); } arms[s] = { ...A, prop: b.propCache[k] }; } else arms[s] = A; } return { ...a, arms }; }

function autoFocus(st, acts) {
  const inv = camera.matrixWorldInverse, vis = [];
  for (const a of acts || []) { const h = new THREE.Vector3(a.x || 0, (a.y || 0) + 1.45, a.z || 0), p = h.clone().project(camera); if (Math.abs(p.x) < 0.9 && Math.abs(p.y) < 0.98 && p.z < 1) vis.push(-h.applyMatrix4(inv).z); }
  if (vis.length) return Math.max(0.3, Math.min(...vis));
  return Math.max(0.3, -new THREE.Vector3(...st.cam.look).applyMatrix4(inv).z);
}
// ---------- demo: Farhan's 2.5D cut-outs (?sprites=1) instead of the 3D beans ----------
let SPR_TEX = [];
const SPRITES = Q.get('sprites') ? {} : null, SPR_SZ = [[189, 475], [171, 449], [176, 461], [170, 455], [172, 470], [172, 449], [177, 489], [250, 472]];
const sprIdx = (id) => /^sanchez/.test(id) ? 0 : /^maschio/.test(id) ? 2 : /^ferrini/.test(id) ? 3 : /^david/.test(id) ? 4 : /^aston/.test(id) ? 5 : /^polisi/.test(id) ? 6 : /^fan/.test(id) ? 7 : /^chile/.test(id) ? 1 : /^italia/.test(id) ? 3 : -1;
function sprite(id, n) { const key = id + '#' + n; if (SPRITES[key]) return SPRITES[key]; const i = sprIdx(id), [w, h] = SPR_SZ[i], K = 262;
  const tex = SPR_TEX[i];
  const g = new THREE.PlaneGeometry(w / K, h / K); g.translate(0, h / K / 2, 0);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: tex, alphaTest: 0.5, side: THREE.DoubleSide })); scene.add(m); SPRITES[key] = m; return m; }
function renderState(st, f) {
  for (const k in SETS) SETS[k].visible = k === st.set;
  const set = SETS[st.set]; layerize(set);
  const L = lookOf(set, st);
  scene.environment = L.env === false ? null : envFor(st.set + ':' + (st.look || 'day') + ':' + LAYER, L);
  hemi.color.set(L.hemi[0]); hemi.groundColor.set(L.hemi[1]); hemi.intensity = L.hemi[2];
  scene.fog.color.set(L.fog[0]); scene.fog.near = L.fog[1]; scene.fog.far = L.fog[2]; sky.visible = !!L.sky;
  const sc = L.skyCols || SKY0; skyU.a.value.set(...sc[0]); skyU.b.value.set(...sc[1]); skyU.cov.value = L.clouds ?? 1.0;
  const sl = set.userData.sun, sh0 = set.userData.sunHome;
  if (sl) { const S = L.sun || set.userData.sun0; sl.color.set(LAYER === 'world' ? '#ffffff' : S.color); sl.intensity = LAYER === 'world' ? Math.max(1.6, S.i) : S.i; sh0.cur = S.pos; }
  if (set.update) set.update({ ...(st.state || {}), lamps: L.lamps ?? (st.state || {}).lamps }, f);
  const CO = Q.get('cam'); if (CO) { const v = CO.split(',').map(Number); st.cam = { pos: v.slice(0, 3), look: v.slice(3, 6), fov: v[6] || 40 }; }
  const c = st.cam; camera.position.set(...c.pos);
  if (sl && sh0) { const d = new THREE.Vector3(...(sh0.cur || sh0.pos)).normalize(), wide = st.shadow?.ext ?? (c.pos[1] > 30 ? sh0.ext : 26);
    const P = st.shadow?.c ? new THREE.Vector3(st.shadow.c[0], 0, st.shadow.c[1]) : new THREE.Vector3(c.look[0] * 0.6 + c.pos[0] * 0.4, 0, c.look[2] * 0.6 + c.pos[2] * 0.4);
    if (c.pos[1] > 30 && !st.shadow) P.set(0, 0, 0);
    sl.target.position.copy(P); sl.position.copy(P.clone().addScaledVector(d, Math.max(300, wide * 3))); Object.assign(sl.shadow.camera, { left: -wide, right: wide, top: wide, bottom: -wide, near: 1, far: Math.max(700, wide * 6) });
    sl.shadow.camera.updateProjectionMatrix(); sl.target.updateMatrixWorld(); }
  if (st.shake) { const dd = Math.hypot(c.pos[0] - c.look[0], c.pos[1] - c.look[1], c.pos[2] - c.look[2]), amp = st.shake * Math.min(0.06, 0.014 * dd); camera.position.add(new THREE.Vector3(Math.sin(f * 1.3) * amp, Math.sin(f * 1.7 + 1) * amp * 0.8, 0)); }
  camera.up.set(0, 1, 0); camera.lookAt(...c.look); camera.rotateZ((c.roll || 0) * Math.PI / 180);
  camera.fov = c.fov || 40; camera.near = c.near || 0.1; camera.far = c.far || 90000; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  sky.position.copy(camera.position);
  for (const k in BEANS) BEANS[k].root.visible = false;
  for (const k in OBJS) OBJS[k].visible = false;
  const cnt = {}; for (const ob of st.objs || []) { const n = cnt[ob.kind] = (cnt[ob.kind] || 0) + 1, key = ob.kind + n; let o = OBJS[key]; if (!o) { o = OBJS[key] = CH.prop(ob.kind).obj; scene.add(o); layerize(o); }
    o.visible = true; o.position.set(ob.x, ob.y, ob.z); o.rotation.set((ob.rx || 0) * Math.PI / 180, (ob.ry || 0) * Math.PI / 180, (ob.rz || 0) * Math.PI / 180, 'YXZ'); o.scale.setScalar(ob.s || 1); }
  const acts = st.actors || [];
  if (SPRITES) for (const k in SPRITES) SPRITES[k].visible = false;
  const used = {};
  for (const a of acts) { if (SPRITES && sprIdx(a.id) >= 0) { const n = used[a.id] = (used[a.id] || 0) + 1, sp = sprite(a.id, n); sp.visible = true; sp.position.set(a.x || 0, a.y || 0, a.z || 0); sp.scale.setScalar(a.scale || 1);
      sp.rotation.set(0, Math.atan2(camera.position.x - sp.position.x, camera.position.z - sp.position.z), 0); continue; }
    const b = bean(a.id); b.root.visible = true; b.pose(resolveProps(b, a)); if (b.pup) b.billboard(camera); }
  renderer.setRenderTarget(rtColor); renderer.setClearColor(0x000000, 1); renderer.clear(); renderer.render(scene, camera);
  const fog = scene.fog; scene.fog = null; renderer.shadowMap.autoUpdate = false;
  swapForNd(true); renderer.setRenderTarget(rtNd); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(scene, camera); swapForNd(false);
  scene.fog = fog; renderer.shadowMap.autoUpdate = true;
  inkU.sat.value = L.sat; inkU.gain.value.set(st.gain || L.gain || '#ffffff'); inkU.fade.value = st.fade || 0; inkU.flash.value = st.flash || 0; inkU.px.value = (st.ink ?? L.ink ?? 2.4) * SS; inkU.inkFar.value = L.inkFar || 1e9; inkU.aoK.value = st.ao ?? L.ao ?? 0.42; inkU.tone.value = L.tone ?? 1; inkU.vig.value = LAYER === 'world' ? 0 : (st.vig ?? 0.22);
  renderer.setRenderTarget(rtInk); renderer.render(inkScene, fsCam);
  dofU.focus.value = st.dof?.lock ? st.dof.focus : autoFocus(st, acts); dofU.cinf.value = ((LAYER === 'full' || LAYER === 'color') ? (st.dof?.cinf ?? 0) : 0) * SS;
  renderer.setRenderTarget(rtDof); renderer.render(dofScene, fsCam);
  renderer.setRenderTarget(rtB1); renderer.render(brScene, fsCam);
  for (let k = 0; k < 2; k++) { blU.src.value = rtB1.texture; blU.dir.value.set(1 + k * 1.5, 0); renderer.setRenderTarget(rtB2); renderer.render(blScene, fsCam);
    blU.src.value = rtB2.texture; blU.dir.value.set(0, 1 + k * 1.5); renderer.setRenderTarget(rtB1); renderer.render(blScene, fsCam); }
  dsU.bk.value = L.bloom ?? 0.35; dsU.expo.value = L.expo ?? 1.0; dsU.tm.value = L.tm ?? 1.0;
  renderer.setRenderTarget(null); renderer.render(dsScene, fsCam);
  return acts;
}

// ---------- 2D overlay: cover title, pop labels, counters, subtitles, logo, poll ----------
const ov = document.createElement('canvas'); ov.width = W; ov.height = H; const g = ov.getContext('2d');
const ovT = new THREE.CanvasTexture(ov); ovT.colorSpace = THREE.SRGBColorSpace;
const ovScene = fs(new THREE.MeshBasicMaterial({ map: ovT, transparent: true, depthTest: false, toneMapped: false }));
const INK = '#1c120e', YEL = '#ffd23a', RED = '#d8322a';
const popK = (k) => (k < 0.14 ? 0.3 + 0.85 * Math.sin((k / 0.14) * Math.PI / 2) : k < 0.22 ? 1.15 - 0.15 * ((k - 0.14) / 0.08) : 1);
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
  let chunk = null; for (const c of WORDS) if (t >= c.s && t < c.e) { chunk = c; break; } if (!chunk) return;
  g.save(); g.font = '800 88px Manrope'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  const ws = chunk.w.map((w) => w.w.toUpperCase()), widths = ws.map((w) => g.measureText(w).width), sp = 24, tot = widths.reduce((a, b) => a + b, 0) + sp * (ws.length - 1);
  let x = W / 2 - tot / 2; const y = 1230, k = Math.min(1, (t - chunk.s) / 0.08), sc = 0.85 + 0.15 * k;
  g.translate(W / 2, y); g.scale(sc, sc); g.translate(-W / 2, -y);
  ws.forEach((w, i) => { const act = t >= chunk.w[i].s && t < (chunk.w[i + 1]?.s ?? chunk.e); g.lineWidth = 18; g.strokeStyle = '#000'; g.strokeText(w, x, y); g.fillStyle = act ? '#FFD84A' : '#ffffff'; g.fillText(w, x, y); x += widths[i] + sp; });
  g.restore();
}
function counter(c) {
  g.save(); g.translate(c.x ?? W / 2, c.y ?? 420); const sc = popK(c.k ?? 1); g.scale(sc, sc); g.rotate(c.tilt ?? 0.02);
  const txt = c.text ?? String(c.v);
  g.font = `900 ${c.size || 150}px Anton`; g.textAlign = 'center'; g.textBaseline = 'middle'; const tw = g.measureText(txt).width, bh = (c.size || 150) * 1.25;
  g.fillStyle = c.bg || INK; g.strokeStyle = c.bg ? INK : YEL; g.lineWidth = 10; g.beginPath(); g.roundRect(-tw / 2 - 44, -bh / 2, tw + 88, bh, 26); g.fill(); g.stroke();
  g.fillStyle = c.fg || YEL; g.fillText(txt, 0, 8);
  if (c.label) { g.font = '900 50px Anton'; const lw = g.measureText(c.label).width; g.fillStyle = '#ffffff'; g.strokeStyle = INK; g.lineWidth = 8; g.beginPath(); g.roundRect(-lw / 2 - 24, -bh / 2 - 74, lw + 48, 66, 14); g.fill(); g.stroke(); g.fillStyle = INK; g.fillText(c.label, 0, -bh / 2 - 40); }
  g.restore();
}
function cover(k) { const a = Math.max(0, Math.min(1, (1 - k) / 0.15)); g.save(); g.globalAlpha = a;
  pill('LAGA PALING BRUTAL', W / 2, 330, { size: 104, bg: RED, fg: '#ffffff', tilt: -0.04, noPop: true });
  pill('PELANGGARAN DI DETIK 12', W / 2, 500, { size: 70, tilt: 0.03, noPop: true }); g.restore(); }
function poll(k) {
  const items = [['A', 'FERRINI'], ['B', 'SANCHEZ'], ['C', 'DAVID']];
  g.save(); g.globalAlpha = Math.min(1, k / 0.05);
  pill('SIAPA PALING PANTAS KARTU MERAH?', W / 2, 300, { size: 62, k: k * 2, tilt: -0.03, bg: RED, fg: '#fff' });
  items.forEach(([l, t], i) => { const kk = Math.max(0, Math.min(1, (k - 0.12 - i * 0.08) / 0.5)); if (kk <= 0) return; const y = 470 + i * 150, sc = popK(kk); g.save(); g.translate(W / 2, y); g.scale(sc, sc);
    g.fillStyle = '#ffffff'; g.strokeStyle = INK; g.lineWidth = 10; g.beginPath(); g.roundRect(-380, -58, 760, 116, 22); g.fill(); g.stroke();
    g.fillStyle = RED; g.beginPath(); g.roundRect(-380, -58, 130, 116, [22, 0, 0, 22]); g.fill(); g.stroke(); g.fillStyle = '#fff'; g.font = '900 76px Anton'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(l, -315, 6);
    g.fillStyle = INK; g.textAlign = 'left'; g.fillText(t, -220, 6); g.restore(); });
  g.restore();
}
function follow(k) { const kk = Math.max(0, Math.min(1, k)); if (kk <= 0) return; g.save(); g.translate(W / 2 + 70, 1060); g.scale(popK(kk), popK(kk));
  g.fillStyle = RED; g.strokeStyle = INK; g.lineWidth = 10; g.beginPath(); g.roundRect(-200, -62, 400, 124, 62); g.fill(); g.stroke(); g.fillStyle = '#fff'; g.font = '900 74px Anton'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('+ FOLLOW', 0, 6);
  if (LOGO) { const s = 170; g.drawImage(LOGO, -200 - 30 - s, -s * LOGO.height / LOGO.width / 2, s, s * LOGO.height / LOGO.width); } g.restore(); }
function drawOverlay(st, t, sh) {
  g.clearRect(0, 0, W, H);
  if (LAYER !== 'full' && LAYER !== 'camera') { g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(0, 0, 360, 70); g.fillStyle = '#ffd84a'; g.font = '700 40px Manrope, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText('LAYER: ' + LAYER.toUpperCase(), 18, 50);
    ovT.needsUpdate = true; renderer.autoClear = false; renderer.render(ovScene, fsCam); renderer.autoClear = true; return; }
  const o = st.ov || {};
  if (o.cover !== undefined) cover(o.cover);
  for (const p of o.pills || []) pill(p.text, p.x ?? W / 2, p.y ?? 420, p);
  for (const c of o.counters || []) counter(c);
  if (o.poll !== undefined) poll(o.poll);
  if (o.follow !== undefined) follow(o.follow);
  if (!o.noSub) subtitle(t);
  if (LOGO && !o.noLogo) { g.save(); g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 14; const s = 128; g.drawImage(LOGO, 92 - s / 2, 118 - s * LOGO.height / LOGO.width / 2, s, s * LOGO.height / LOGO.width); g.restore(); }
  ovT.needsUpdate = true; renderer.autoClear = false; renderer.render(ovScene, fsCam); renderer.autoClear = true;
}

// ---------- subtitle-safe framing: per cut, dolly out a little and/or tilt so no face sits under the subtitle, poll or FOLLOW boxes ----------
const FIX = {};
function keepOut(sh, st) {
  const B = [], o = st.ov || {};
  if (!o.noSub && WORDS.some((c) => c.e > sh.t0 && c.s < sh.t1)) B.push([1160, 1300, 110, 970]);
  if ((o.poll || 0) > 0) B.push([250, 845, 140, 940]);
  if ((o.follow || 0) > 0) B.push([975, 1145, 250, 900]);
  return B;
}
function camFix(sh) {
  if (FIX[sh.id]) return FIX[sh.id];
  const probes = [];
  for (const u of [0.2, 0.5, 0.8]) {
    const t = sh.t0 + u * (sh.t1 - sh.t0), st = sh.fn(u, Math.round(u * (sh.t1 - sh.t0) * 30), t), B = keepOut(sh, st), heads = [];
    if (st.fix) return (FIX[sh.id] = { k: 1, t: 0, ...st.fix });                       // hand-set framing for cuts whose subject is not a face
    if (!B.length || !st.cam) continue;
    for (const a of st.actors || []) { if (SPRITES && sprIdx(a.id) >= 0) continue; const b = bean(a.id); b.pose(resolveProps(b, a)); const c = new THREE.Vector3(); b.neck.getWorldPosition(c); heads.push({ c, s: 0.28 * (a.scale || 1) }); }
    if (heads.length) probes.push({ cam: st.cam, B, heads });
  }
  const proj = (cm, k, tt, h) => { const look = new THREE.Vector3(...cm.look), pos = new THREE.Vector3(...cm.pos), d = pos.distanceTo(look);
    pos.sub(look).multiplyScalar(k).add(look); look.y -= tt * d;
    camera.position.copy(pos); camera.up.set(0, 1, 0); camera.lookAt(look); camera.rotateZ((cm.roll || 0) * Math.PI / 180); camera.fov = cm.fov || 40; camera.near = cm.near || 0.1; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    const upv = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
    return h.map(({ c, s }) => { const p = c.clone().project(camera), q = c.clone().addScaledVector(upv, s).project(camera); return { x: (p.x + 1) / 2 * W, y: (1 - p.y) / 2 * H, r: Math.abs(q.y - p.y) / 2 * H, ok: p.z > -1 && p.z < 1 }; }); };
  const cost = (k, tt) => { let e = 0;
    for (const P of probes) for (const f of proj(P.cam, k, tt, P.heads)) { if (!f.ok || f.r < 55 || f.x < 0 || f.x > W || f.y < -f.r || f.y > H + f.r) continue;
      for (const [y0, y1, x0, x1] of P.B) if (f.x + f.r > x0 && f.x - f.r < x1) e += Math.max(0, Math.min(y1, f.y + f.r) - Math.max(y0, f.y - f.r)) * f.r / 100;
      const top = f.y - 1.25 * f.r; if (top < 230 && f.y + f.r > 230) e += (230 - top) * 2.0 * f.r / 100; if (f.y < 150) e += (150 - f.y) * 3 * f.r / 100; }
    return e; };
  let best = { k: 1, t: 0, e: probes.length ? cost(1, 0) : 0 };
  if (best.e > 0) { const e0 = best.e; best.e = 1e9;
    for (const k of [1, 1.12, 1.25, 1.4, 1.6, 1.8]) for (let i = -15; i <= 15; i++) { const tt = i * 0.02, e = cost(k, tt) + (k - 1) * 40 + Math.abs(tt) * 60; if (e < best.e) best = { k, t: tt, e }; }
    LOG(`framing ${sh.id}: overlap ${e0.toFixed(0)} -> k ${best.k} tilt ${best.t.toFixed(2)}`); }
  return (FIX[sh.id] = best);
}
function applyFix(st, fx) { if (!fx || (fx.k === 1 && fx.t === 0) || !st.cam || Q.get('cam')) return st;
  const c = st.cam, look = new THREE.Vector3(...c.look), pos = new THREE.Vector3(...c.pos), d = pos.distanceTo(look); pos.sub(look).multiplyScalar(fx.k).add(look); look.y -= fx.t * d;
  st.cam = { ...c, pos: pos.toArray(), look: look.toArray() }; return st; }

// ---------- timeline ----------
function shotAt(t) { let i = SHOTS.findIndex((s) => t >= s.t0 && t < s.t1); if (i < 0) i = SHOTS.length - 1; return SHOTS[i]; }
window.renderAt = (t) => {
  const sh = shotAt(t), u = Math.min(1, Math.max(0, (t - sh.t0) / Math.max(1e-6, sh.t1 - sh.t0))), lf = Math.round((t - sh.t0) * 30);
  const fx = camFix(sh), st = applyFix(sh.fn(u, lf, t), fx); renderState(st, Math.round(t * 30)); drawOverlay(st, t, sh); return sh.id;
};

async function boot() {
  await fonts(); LOGO = await img('assets/logo_kilas.png'); LOG('fonts, logo');
  for (const pair of (Q.get('boneka') || '').split(',').filter(Boolean)) { const [cid, dir] = pair.split(':'); await CH.loadPuppet(dir || cid, 'boneka/' + (dir || cid) + '/'); if (CAST[cid]) CAST[cid].puppet = dir || cid; LOG('boneka ' + cid); }
  try { const ws = await (await fetch('words.json')).json(); WORDS = chunkWords(ws); } catch (e) { WORDS = []; }
  const t0 = performance.now();
  SETS = Q.get('model') ? { studio: SK.studio() } : { stadion: SS_.stadion(), meksiko: SS_.stadion({ variant: 'mex' }), roma: SK.roma(), ruang: SK.ruang(), london: SK.london(), ring: SK.ring(), studio: SK.studio() }; window.SETS = SETS; window.BEANS = BEANS;
  LOG('sets built in ' + ((performance.now() - t0) / 1000).toFixed(1) + 's');
  for (const k in SETS) { SETS[k].visible = false; scene.add(SETS[k]); const sl = SETS[k].userData.sun; if (sl) SETS[k].userData.sun0 = { pos: SETS[k].userData.sunHome.pos, color: '#' + sl.color.getHexString(), i: sl.intensity }; }
  hemi = new THREE.HemisphereLight('#ffffff', '#444444', 1); scene.add(hemi);
  scene.fog = new THREE.Fog('#c9b9a6', 22, 70);
  skyU = { a: { value: new THREE.Vector3(...SKY0[0]) }, b: { value: new THREE.Vector3(...SKY0[1]) }, cov: { value: 0.56 }, sunDir: { value: new THREE.Vector3(-0.55, 0.45, -0.7).normalize() } };
  sky = new THREE.Mesh(new THREE.SphereGeometry(60000, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: skyU, fog: false,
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
      col = mix(col, vec3(.93,.95,.97)*mix(a,vec3(1.),.5), (1.-smoothstep(0.,.10,abs(h)))*.45);
      col += vec3(1.,.93,.78)*pow(max(dot(d,sunDir),0.),24.)*.35;
      if (cov < 1. && h > -.01) {
        vec2 uv = d.xz/(h+.10)*1.35;
        float n = fbm(uv), n2 = fbm(uv + sunDir.xz*.10);
        float m = smoothstep(cov, cov+.16, n)*smoothstep(.0,.10,h);
        float lit = clamp(.72 + (n2-n)*-3.2, .45, 1.08);
        vec3 cc = mix(vec3(.60,.65,.74)*mix(a,vec3(1.),.6), vec3(1.,.985,.96)*mix(a,vec3(1.),.7), lit);
        cc = mix(cc, col, smoothstep(.05,.0,h)*.6);
        col = mix(col, cc, m*.95);
      }
      gl_FragColor = vec4(pow(col, vec3(2.2)), 1.); }` }));
  sky.userData.sky = true; sky.renderOrder = -1; scene.add(sky);
  SHOTS = Q.get('model') ? buildModelShots() : buildShots({ CH, ST: SS_, SETS }); let t = 0; for (const s of SHOTS) { s.t0 = t; t += s.dur; s.t1 = t; } TOTAL = t;
  window.SHOTS_INFO = SHOTS.map((s) => ({ id: s.id, t0: s.t0, t1: s.t1 })); window.TOTAL_SEC = TOTAL;
  if (SPRITES) { const TL = new THREE.TextureLoader(); SPR_TEX = await Promise.all(SPR_SZ.map((_, i) => TL.loadAsync('sprites/' + i + '.png'))); for (const t of SPR_TEX) { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; } }
  LOG('ready ' + TOTAL.toFixed(2) + 's, ' + SHOTS.length + ' shots'); window.ready = true;
}
function chunkWords(ws) {
  const out = []; let cur = [];
  const push = () => { if (!cur.length) return; out.push({ w: cur.map((x) => ({ w: x.w.replace(/[.,?!:]/g, '').replace(/\.\.\.$/, ''), s: x.s })), s: cur[0].s, e: cur[cur.length - 1].e }); cur = []; };
  ws.forEach((w) => { const len = cur.reduce((a, x) => a + x.w.length + 1, 0); if (cur.length && len + w.w.length > 19) push(); cur.push(w); if (cur.length === 3 || /[.,?!:]$/.test(w.w)) push(); }); push();
  out.forEach((c, i) => { const n = out[i + 1]; c.e = n ? Math.min(n.s, c.e + 0.6) : c.e + 0.6; });
  return out;
}
boot().catch((e) => { window.err = 'boot: ' + e.message; console.log('ERR ' + e.stack); });
