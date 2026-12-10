// "Klub MU = Berapa Dapur MBG?" (Kilas90Menit, gaya terkunci, engine of gaji-umr) — 1080x1920. three.js world + 2D cartoon cards + ink/grade/DOF/bloom/motion-blur post.
import * as THREE from './lib/three.module.js';
import { preloadTex, gang } from './sets/gang.js';
import { dapur, kota, stadion, ASET_MODELS, ASET_TEX, ASET_HDRI } from './sets/dapur.js';
import { loadAset, hdri } from './sets/aset.js';
import { Toon, Fx } from './sz/cards.js';
const SHOTMOD = await import('./' + (new URLSearchParams(location.search).get('shots') || 'shots') + '.js');   // ?shots=shots_hero: the hero-frame stills
const { buildShots, SUBS, END } = SHOTMOD, SUBC = SHOTMOD.SUBC || null;

const W = 1080, H = 1920, Q = new URLSearchParams(location.search), FPS = +(Q.get('fps') || 30), LAYER = Q.get('layer') || 'full';
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true, logarithmicDepthBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.NoToneMapping;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, W / H, 0.1, 90000);
const LOG = (m) => console.log('T: ' + m);
async function fonts() { for (const [fam, file, w] of [['Montserrat', 'montserrat-latin-800-normal.woff2', '800'], ['Montserrat', 'montserrat-latin-900-normal.woff2', '900'], ['Manrope', 'manrope-800.ttf', '800']]) { const f = new FontFace(fam, `url(fonts/${file})`, { weight: w }); await f.load(); document.fonts.add(f); } }
const img = (src) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
const PINS = new Map();   // pinned contact points, see poseState
const NOSUB = new URLSearchParams(location.search).has('nosub');   // readability check: the frame without subtitles
let SETS = {}, hemi, sky, skyU, SHOTS = [], TOTAL = 0, LOGO = null;
const SKY0 = [[0.83, 0.9, 0.98], [0.33, 0.56, 0.9]];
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
const rtDof = new THREE.WebGLRenderTarget(SW, SH, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
const BW = Math.round(W / 2), BH = Math.round(H / 2);
const rtB1 = new THREE.WebGLRenderTarget(BW, BH, { type: THREE.HalfFloatType }), rtB2 = new THREE.WebGLRenderTarget(BW, BH, { type: THREE.HalfFloatType });
const GW = Math.round(W / 4), GH = Math.round(H / 4);   // soft "Orton" glow of the whole picture (the dreamy Segment Zero haze)
const rtG1 = new THREE.WebGLRenderTarget(GW, GH, { type: THREE.HalfFloatType }), rtG2 = new THREE.WebGLRenderTarget(GW, GH, { type: THREE.HalfFloatType });
const fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), fsGeo = new THREE.PlaneGeometry(2, 2);
const fs = (mat) => { const s = new THREE.Scene(); s.add(new THREE.Mesh(fsGeo, mat)); return s; };
const VS = `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`;
const inkU = { col: { value: rtColor.texture }, nd: { value: rtNd.texture }, res: { value: new THREE.Vector2(SW, SH) }, px: { value: 2.0 * SS }, sat: { value: 1.1 }, vig: { value: 0.22 }, gain: { value: new THREE.Color('#ffffff') }, fade: { value: 0 }, flash: { value: 0 }, kmin: { value: 1.0 }, ss: { value: SS }, inkFar: { value: 1e9 }, aoK: { value: 0.42 }, aoR: { value: 22 * SS }, tone: { value: 1 }, warm: { value: 1 }, inkMix: { value: 0.85 }, curve: { value: 0.18 } };
const inkScene = fs(new THREE.ShaderMaterial({ uniforms: inkU, vertexShader: VS, fragmentShader: `uniform sampler2D col, nd; uniform vec2 res; uniform float px, sat, vig, fade, flash, kmin, ss, inkFar, aoK, aoR, tone, warm, inkMix, curve; uniform vec3 gain; varying vec2 vUv;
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
    float e = edgeAt(vUv, px); c = mix(c, vec3(.03,.018,.014), e*inkMix);
    { vec3 g = pow(max(c, 0.), vec3(1./2.2)); float lu = dot(g, vec3(.299,.587,.114));
      g = mix(g, g*g*(3.-2.*g), curve*tone);
      g += (vec3(.045,.02,-.03)*smoothstep(.45,1.,lu) + vec3(-.04,-.006,.065)*(1.-smoothstep(.05,.55,lu)))*tone*warm;   // warm sun, cool blue shadows
      c = pow(max(g, 0.), vec3(2.2)); }
    float l = dot(c, vec3(.299,.587,.114)); c = mix(vec3(l), c, sat); c *= gain; vec2 q = vUv-.5; c *= 1. - vig*dot(q,q)*2.4; c *= 1. - fade; gl_FragColor = vec4(c,1.); }` }));
const dofU = { src: { value: rtInk.texture }, nd: { value: rtNd.texture }, res: { value: new THREE.Vector2(SW, SH) }, focus: { value: 5 }, cinf: { value: 0 }, cmax: { value: 60 } };
// gather DOF: 64-tap golden-angle disc, rotated per pixel (noise instead of rings), near blur a bit stronger than far
const dofScene = fs(new THREE.ShaderMaterial({ uniforms: dofU, vertexShader: VS, fragmentShader: `uniform sampler2D src, nd; uniform vec2 res; uniform float focus, cinf, cmax; varying vec2 vUv;
  float coc(vec2 uv){ float d = texture2D(nd, uv).a; if (d <= 0.) d = 20000.; float k = 1.-focus/d; return min(k>0. ? cinf*k : -k*cinf*1.2, cmax); }
  float ign(vec2 p){ return fract(52.9829189*fract(dot(p, vec2(.06711056,.00583715)))); }
  void main(){ float c0 = coc(vUv); if (cinf < .5 || c0 < .6) { gl_FragColor = vec4(texture2D(src, vUv).rgb,1.); return; }
    float rot = ign(gl_FragCoord.xy)*6.2832; vec3 acc = vec3(0.); float ws = 0.;
    for (int i=0;i<64;i++){ float fi=float(i); float r = sqrt((fi+.5)/64.); float a = fi*2.39996 + rot; vec2 o = vec2(cos(a),sin(a))*r*c0/res; float cs = coc(vUv+o); float w = smoothstep(r*c0-1.5, r*c0+.5, cs+.5); acc += texture2D(src, vUv+o).rgb*w; ws += w; }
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
const gdU = { src: { value: rtDof.texture }, lod: { value: 2.5 } };
const gdScene = fs(new THREE.ShaderMaterial({ uniforms: gdU, vertexShader: VS, fragmentShader: `uniform sampler2D src; uniform float lod; varying vec2 vUv;
  void main(){ gl_FragColor = vec4(textureLod(src, vUv, lod).rgb, 1.); }` }));
const dsU = { src: { value: rtDof.texture }, bloom: { value: rtB1.texture }, glow: { value: rtG1.texture }, res: { value: new THREE.Vector2(SW, SH) }, bk: { value: 0.35 }, expo: { value: 1.0 }, tm: { value: 1.0 }, mbv: { value: new THREE.Vector2(0, 0) },
  gk: { value: 0 }, lift: { value: 0 }, liftCol: { value: new THREE.Color('#5a4a44') }, flash: { value: 0 } };
const dsScene = fs(new THREE.ShaderMaterial({ uniforms: dsU, vertexShader: VS, fragmentShader: `uniform sampler2D src, bloom, glow; uniform vec2 res, mbv; uniform float bk, expo, tm, gk, lift, flash; uniform vec3 liftCol; varying vec2 vUv;
  vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14), 0., 1.); }
  void main(){ vec2 p = 1./res; vec3 c;
    if (dot(mbv, mbv) > 1e-9) { c = vec3(0.); for (int i = 0; i < 16; i++) { float k = float(i)/15. - .5; c += textureLod(src, vUv + mbv*k, 0.).rgb; } c /= 16.; }
    else { c = textureLod(src, vUv, 0.).rgb*.4;
    c += (textureLod(src, vUv+vec2(p.x,p.y), 0.).rgb + textureLod(src, vUv+vec2(-p.x,p.y), 0.).rgb + textureLod(src, vUv+vec2(p.x,-p.y), 0.).rgb + textureLod(src, vUv+vec2(-p.x,-p.y), 0.).rgb)*.15; }
    c += texture2D(bloom, vUv).rgb*bk;
    c = mix(c, aces(c*expo), tm);
    vec3 gl = texture2D(glow, vUv).rgb; gl = mix(gl, aces(gl*expo), tm);
    c = 1. - (1. - c)*(1. - gl*gk);                                   // screen: soft glow over everything
    vec3 d = pow(max(c, 0.), vec3(1./2.2)); d = d*(1. - lift) + liftCol*lift; d = mix(d, vec3(1.), flash); c = pow(max(d, 0.), vec3(2.2));   // lifted, milky blacks; impact flash in display space
    gl_FragColor = linearToOutputTexel(vec4(c,1.)); }` }));
for (const s of [dofScene, dsScene, gdScene]) s.children[0].material.toneMapped = false;

const swapForNd = (on) => scene.traverse((o) => {
  if (o.isSprite) { if (on) { o.userData.vis0 = o.visible; o.visible = false; } else if (o.userData.vis0 !== undefined) { o.visible = o.userData.vis0; delete o.userData.vis0; } return; }
  if (!o.isMesh && !o.isPoints && !o.isLine) return;
  if (on) { o.userData.mat0 = o.material; if (o.userData.ndSkip || o.userData.outline || o.userData.sky || o.isPoints || o.isLine || (o.material && o.material.transparent && !o.material.alphaTest)) { o.userData.vis0 = o.visible; o.visible = false; return; }
    const m = o.material; o.material = o.userData.card ? o.userData.nd : (m && m.alphaTest > 0 && m.map) ? (o.userData.nd || (o.userData.nd = ndCut(m.map))) : ndMat; }
  else { o.material = o.userData.mat0; if (o.userData.vis0 !== undefined) { o.visible = o.userData.vis0; delete o.userData.vis0; } }
});

const ENV = {}; let pmrem = null, envScene = null;
function envFor(key, L) {
  if (ENV[key]) return ENV[key];
  if (!pmrem) { pmrem = new THREE.PMREMGenerator(renderer); envScene = new THREE.Scene(); envScene.add(new THREE.Mesh(sky.geometry, sky.material)); }
  if (L.hdri && hdri(L.hdri)) return (ENV[key] = pmrem.fromEquirectangular(hdri(L.hdri)).texture);   // a real HDRI from the asset library (aset3d/hdri)
  const sc = L.envCols || L.skyCols || SKY0; skyU.a.value.set(...sc[0]); skyU.b.value.set(...sc[1]); skyU.cov.value = L.sky ? (L.clouds ?? 1.0) : 1.0;
  ENV[key] = pmrem.fromScene(envScene, 0.04, 1, 40000).texture; return ENV[key];
}
const lookOf = (set, st) => { const L0 = set.userData.look; if (LAYER === 'world') return { ...L0, sat: 0, bloom: 0, tone: 0, gain: '#ffffff' }; return { ...L0, ...(st.look || {}) }; };

// ---------- cast: 2D cards + effects ----------
const TOONS = {}, FXS = {};
const toon = (id) => TOONS[id] || (TOONS[id] = (() => { const t = new Toon(id.replace(/\d+$/, ''), 1.72); scene.add(t.root); return t; })());
const fxo = (key, kind, size, aspect) => FXS[key] || (FXS[key] = (() => { const f = new Fx(kind, size, aspect); scene.add(f.root); return f; })());

function autoFocus(st, acts) {
  const inv = camera.matrixWorldInverse, vis = [];
  for (const a of acts || []) { const h = new THREE.Vector3(a.x || 0, 1.45, a.z || 0), p = h.clone().project(camera); if (Math.abs(p.x) < 0.9 && Math.abs(p.y) < 0.98 && p.z < 1) vis.push(-h.applyMatrix4(inv).z); }
  if (vis.length) return Math.max(0.3, Math.min(...vis));
  return Math.max(0.3, -new THREE.Vector3(...st.cam.look).applyMatrix4(inv).z);
}
function setCamera(c, f, kick) {
  camera.position.set(...c.pos); camera.up.set(0, 1, 0); camera.lookAt(...c.look); camera.rotateZ((c.roll || 0) * Math.PI / 180);
  camera.fov = c.fov || 40; camera.near = c.near || 0.05; camera.far = c.far || 90000; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  if (kick && f >= kick.f && f < kick.f + 8) { const n = f - kick.f, a = (kick.amp || 0.03) * (n % 2 ? -1 : 1) * (1 - n / 8); camera.translateX(a); camera.translateY(-a * 0.7); camera.updateMatrixWorld(); }
}
// a mover's named child (e.g. the crate's lid): { world: { x, y, z, rx, ry, rz } } places it in world space, { hide: true } hides it;
// a part a shot does not name goes back to where the model put it
function moveParts(o, parts) {
  const moved = o.userData.movedParts ??= new Set();
  for (const nm of [...moved]) if (!parts[nm]) { const c = o.getObjectByName(nm), h = c.userData.home; c.position.copy(h.p); c.quaternion.copy(h.q); c.scale.copy(h.s); c.visible = true; moved.delete(nm); }
  for (const [nm, p] of Object.entries(parts)) { const c = o.getObjectByName(nm); if (!c) continue;
    c.userData.home ??= { p: c.position.clone(), q: c.quaternion.clone(), s: c.scale.clone() }; moved.add(nm); c.visible = !p.hide;
    if (p.world) { const W = p.world, M = new THREE.Matrix4().compose(new THREE.Vector3(W.x, W.y, W.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(W.rx || 0, W.ry || 0, W.rz || 0, 'YXZ')), new THREE.Vector3().setScalar(o.scale.x));
      c.parent.updateMatrixWorld(true); M.premultiply(c.parent.matrixWorld.clone().invert()); M.decompose(c.position, c.quaternion, c.scale); }
    c.updateMatrixWorld(true); }
}
const wrapD = (d) => (((d + 180) % 360) + 360) % 360 - 180;
function faceYaw(a, cam) { const y0 = wrapD(a.face - Math.atan2(cam.position.x - a.x, cam.position.z - a.z) * 180 / Math.PI), yaw = y0 * (1 - (a.cheatB || 0));
  const hy = wrapD(y0 + (a.headYaw || 0)) * (1 - (a.cheat || 0)) + (a.headAdd || 0); return { ...a, yaw, headYaw: hy - yaw }; }   // headAdd: a turn on top (a head shake)
// a point fixed to the camera: right, up (metres at that distance), distance in front
function camRel(r, u, d) { const q = camera.quaternion, P = camera.position.clone(); P.addScaledVector(new THREE.Vector3(0, 0, -1).applyQuaternion(q), d);
  P.addScaledVector(new THREE.Vector3(1, 0, 0).applyQuaternion(q), r); P.addScaledVector(new THREE.Vector3(0, 1, 0).applyQuaternion(q), u); return P.toArray(); }
// tags hidden this moment: 'hide' switches a tag off; tags listed in set.userData.tagsOff are off unless the shot lists them in 'show'
const tagsHidden = (set, st) => Object.keys(set.userData.tags || {}).filter((k) => ((set.userData.tagsOff || []).includes(k) ? !(st.show || []).includes(k) : (st.hide || []).includes(k)));
// place camera, props, tags, actors and effects for one moment (no GPU work); shared by the renderer and the Blender export
function poseState(st, f) {
  for (const k in SETS) SETS[k].visible = k === st.set;
  const set = SETS[st.set]; const L = lookOf(set, st);
  scene.environment = L.env === false ? null : envFor(st.set + ':' + JSON.stringify(st.look || {}) + ':' + LAYER, L);
  scene.environmentIntensity = L.envI ?? 1;   // the HDRI's share of the light (lower = more contrast from the key)
  hemi.color.set(L.hemi[0]); hemi.groundColor.set(L.hemi[1]); hemi.intensity = L.hemi[2];
  scene.fog.color.set(L.fog[0]); scene.fog.near = L.fog[1]; scene.fog.far = L.fog[2]; sky.visible = !!L.sky;
  const sc = L.skyCols || SKY0; skyU.a.value.set(...sc[0]); skyU.b.value.set(...sc[1]); skyU.cov.value = L.clouds ?? 1.0;
  const sl = set.userData.sun, sh0 = set.userData.sunHome; const c = st.cam;
  // pinned contacts: a prop may need where a hand / shoe WAS at another moment (pin: [t, actor, mark]), e.g. a drumstick flying off the foot
  // that kicked it at t. That moment is posed off-screen once (its own camera), cached, and the frame is posed afresh below
  const pinList = []; for (const p of Object.values(st.props || {})) if (p) { if (p.pin) pinList.push(p.pin); if (p.arc) for (const e of [p.arc.a, p.arc.b]) if (e && typeof e[1] === 'string') pinList.push(e); }
  for (const pin of pinList) if (!PINS.has(pin.join('|'))) { const p = { pin }; const [T, id, key] = p.pin, st2 = stAt(shotAt(T), T), a0 = (st2.actors || []).find((q) => q.id === id);
    if (!a0) { PINS.set(p.pin.join('|'), null); continue; } setCamera(st2.cam, 0, null); const a = a0.face === undefined ? a0 : faceYaw(a0, camera), t = toon(id); t.draw(a);
    t.place(a.x, a.z, camera, a.y || 0); if (a.roll) t.root.rotateZ(a.roll * Math.PI / 180); const k = a.scale || 1; t.root.scale.set(k * (a.sx || 1), k * (a.sy || 1), 1); t.root.updateMatrixWorld();
    PINS.set(p.pin.join('|'), a._j && a._j[key] ? t.spotPx(...a._j[key]).toArray() : null); }
  setCamera(c, f, st.kick);
  const acts = st.actors || [];
  for (const a of acts) { const t = toon(a.id); t.place(a.x, a.z, camera, a.y || 0); }
  const focus = st.dof?.focus ?? autoFocus(st, acts);
  const offTags = tagsHidden(set, st); for (const [k, arr] of Object.entries(set.userData.tags || {})) for (const o of arr) o.visible = !offTags.includes(k);
  for (const [k, o] of Object.entries(set.userData.props || {})) { let p = (st.props || {})[k]; o.visible = !!p; if (p && p.pin) { const w = PINS.get(p.pin.join('|')), off = p.off || [0, 0, 0]; if (w) p = { ...p, p: [w[0] + off[0], w[1] + off[1], w[2] + off[2]] }; }
      // arc: from a to b (each a world point or a pin [t, actor, mark]), k = 0..1 along it, h = peak height above the chord (a toss)
      if (p && p.arc) { const at = (e) => (typeof e[1] === 'string' ? PINS.get(e.join('|')) : e), A = at(p.arc.a), B = at(p.arc.b), k = p.arc.k ?? 0, h = p.arc.h ?? 0.4, off = p.off || [0, 0, 0];
        if (A && B) p = { ...p, p: [0, 1, 2].map((i) => A[i] + (B[i] - A[i]) * k + off[i] + (i === 1 ? 4 * h * k * (1 - k) : 0)) }; } if (p) o.userData.update(p, camera); }
  for (const [k, o] of Object.entries(set.userData.movers || {})) { const m = (st.move || {})[k.replace('mover_', '')] || {}, h = o.userData.home;   // moving tanks: offset along the zone axes
    o.position.set(h.p.x + (m.dx || 0), h.p.y + (m.dy || 0), h.p.z + (m.dz || 0)); o.rotation.set(m.drx || 0, h.ry + (m.dry || 0), m.drz || 0, 'YXZ');
    // road wheels, sprocket and idler (nodes named wheel_*) roll with the distance moved along the tank's own length
    const wl = o.userData.wheels ??= (() => { const a = []; o.traverse((c) => { if (/^wheel_/.test(c.name)) a.push(c); }); return a; })();
    if (wl.length) { const d = (m.dx || 0) * Math.cos(h.ry) - (m.dz || 0) * Math.sin(h.ry); for (const w of wl) w.rotation.z = -d / ((w.userData.wheelR || 0.335) * o.scale.x); }
    o.updateMatrixWorld(true); moveParts(o, m.parts || {}); }
  if (sl) { sl.color.set(st.sunCol || set.userData.sunCol0 || (set.userData.sunCol0 = '#' + sl.color.getHexString())); sl.intensity = st.sunI ?? (set.userData.sunI0 ??= sl.intensity); }
  if (sl && sh0) { const d = new THREE.Vector3(...(st.sun || sh0.pos)).normalize(), wide = st.shadow?.ext ?? 16;
    const P = st.shadow?.c ? new THREE.Vector3(st.shadow.c[0], 0, st.shadow.c[1]) : new THREE.Vector3(c.look[0] * 0.6 + c.pos[0] * 0.4, 0, c.look[2] * 0.6 + c.pos[2] * 0.4);
    sl.target.position.copy(P); sl.position.copy(P.clone().addScaledVector(d, 300)); Object.assign(sl.shadow.camera, { left: -wide, right: wide, top: wide, bottom: -wide, near: 1, far: 800 });
    sl.shadow.camera.updateProjectionMatrix(); sl.target.updateMatrixWorld(); }
  sky.position.copy(camera.position);
  for (const k in TOONS) TOONS[k].root.visible = false; for (const k in FXS) FXS[k].root.visible = false;
  // rig characters may give a world heading (face, deg: 0 = toward +z, 90 = toward +x): the drawn yaw is that heading seen from the camera
  // cheat (0..1): the head's drawn angle swings that much toward the camera (staging: a face stays readable while it looks past us);
  // cheatB: the same for the body
  // lookProp: the eyes follow where a prop was actually placed this frame (its rendered position on screen, not a guess): { lookProp: 'ayamBola', lookGain }
  const lookProp = (a) => { const o = (set.userData.props || {})[a.lookProp]; if (!o || !o.visible) return a.look;
    const P = o.getWorldPosition(new THREE.Vector3()).project(camera), H = new THREE.Vector3(a.x, (a.y || 0) + 1.72 * (a.scale || 1) * 0.74, a.z).project(camera);
    const dx = (P.x - H.x) * camera.aspect, dy = -(P.y - H.y), L = Math.hypot(dx, dy) || 1, m = Math.min(1, L * (a.lookGain ?? 5)); return [dx / L * m, dy / L * m]; };
  for (const a00 of acts) { const a0 = a00.lookProp ? Object.assign(a00, { look: lookProp(a00) }) : a00, a = a0.face === undefined ? a0 : faceYaw(a0, camera);
    const t = toon(a.id); t.root.visible = true; t.draw(a); a0._j = a._j; t.place(a.x, a.z, camera, a.y || 0); if (a.roll) t.root.rotateZ(a.roll * Math.PI / 180); const k = a.scale || 1; t.root.scale.set(k * (a.sx || 1), k * (a.sy || 1), 1); }   // roll: whole body in the picture plane (slips, falls)
  // contact: a prop with { on: actor id, at: 'footR' | 'handL' ..., off: [x, y, z] metres } sits where that hand or shoe was drawn this frame
  for (const [k, o] of Object.entries(set.userData.props || {})) { const p = (st.props || {})[k], a = p && p.on && acts.find((q) => q.id === p.on);
    if (a && a._j && a._j[p.at]) { const w = toon(a.id).spotPx(...a._j[p.at]), off = p.off || [0, 0, 0]; o.userData.update({ ...p, p: [w.x + off[0], w.y + off[1], w.z + off[2]] }, camera); } }
  // contact with another prop as it was placed this frame: { onProp: 'payung', anchor: 'top', off } (e.g. a tray landing on the rendered canopy)
  for (const [k, o] of Object.entries(set.userData.props || {})) { const p = (st.props || {})[k], q = p && p.onProp && set.userData.props[p.onProp];
    if (q) { q.updateMatrixWorld(true); const w = q.userData.anchor?.[p.anchor] || q.getWorldPosition(new THREE.Vector3()), off = p.off || [0, 0, 0]; o.userData.update({ ...p, p: [w.x + off[0], w.y + off[1], w.z + off[2]] }, camera); } }
  for (const e of st.fx || []) { if ((e.k ?? 1) <= 0) continue; const o = fxo(e.key || e.kind, e.kind, e.size || 0.6, e.aspect || 1); o.root.visible = true; o.me.material.depthTest = !!e.depth;   // depth: smoke that stays behind the people in front of it
    o.draw(e.k ?? 1, e.txt); o.me.userData.nd.uniforms.fd.value = focus; const P = e.on ? toon(e.on).spot(...e.at, camera).toArray() : e.cp ? camRel(...e.cp) : e.p; o.place(...P, camera, e.s ?? 1, e.roll || 0); }
  return { set, L, acts, focus };
}
function renderState(st, f, mbv) {
  const { L, acts, focus } = poseState(st, f);
  renderer.setRenderTarget(rtColor); renderer.setClearColor(0x000000, 1); renderer.clear(); renderer.render(scene, camera);
  const fog = scene.fog; scene.fog = null; renderer.shadowMap.autoUpdate = false;
  swapForNd(true); renderer.setRenderTarget(rtNd); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(scene, camera); swapForNd(false);
  scene.fog = fog; renderer.shadowMap.autoUpdate = true;
  inkU.sat.value = st.sat ?? L.sat; inkU.gain.value.set(st.gain || L.gain || '#ffffff'); inkU.fade.value = st.fade || 0; inkU.flash.value = 0; dsU.flash.value = st.flash || 0; inkU.px.value = (st.ink ?? L.ink ?? 2.4) * SS; inkU.inkFar.value = L.inkFar || 1e9; inkU.aoK.value = st.ao ?? L.ao ?? 0.42; inkU.tone.value = L.tone ?? 1; inkU.vig.value = st.vig ?? 0.16; inkU.inkMix.value = L.inkMix ?? 0.85; inkU.curve.value = L.curve ?? 0.18;
  renderer.setRenderTarget(rtInk); renderer.render(inkScene, fsCam);
  dofU.focus.value = focus; dofU.cinf.value = (LAYER === 'full' ? (st.dof?.cinf ?? 0) : 0) * SS; dofU.cmax.value = (st.dof?.cmax ?? 40) * SS;
  renderer.setRenderTarget(rtDof); renderer.render(dofScene, fsCam);
  renderer.setRenderTarget(rtB1); renderer.render(brScene, fsCam);
  blU.res.value.set(BW, BH);
  for (let k = 0; k < 2; k++) { blU.src.value = rtB1.texture; blU.dir.value.set(1 + k * 1.5, 0); renderer.setRenderTarget(rtB2); renderer.render(blScene, fsCam);
    blU.src.value = rtB2.texture; blU.dir.value.set(0, 1 + k * 1.5); renderer.setRenderTarget(rtB1); renderer.render(blScene, fsCam); }
  const gk = LAYER === 'full' ? (st.glow ?? L.glow ?? 0) : 0;
  if (gk > 0) { renderer.setRenderTarget(rtG1); renderer.render(gdScene, fsCam); blU.res.value.set(GW, GH);
    for (let k = 0; k < 3; k++) { blU.src.value = rtG1.texture; blU.dir.value.set(1 + k * 2, 0); renderer.setRenderTarget(rtG2); renderer.render(blScene, fsCam);
      blU.src.value = rtG2.texture; blU.dir.value.set(0, 1 + k * 2); renderer.setRenderTarget(rtG1); renderer.render(blScene, fsCam); } }
  dsU.bk.value = L.bloom ?? 0.3; dsU.expo.value = L.expo ?? 1.0; dsU.tm.value = L.tm ?? 1.0; dsU.mbv.value.set(mbv ? mbv[0] : 0, mbv ? mbv[1] : 0);
  dsU.gk.value = gk; dsU.lift.value = LAYER === 'full' ? (L.lift ?? 0) : 0; dsU.liftCol.value.set(L.liftCol || '#5a4a44');
  renderer.setRenderTarget(null); renderer.render(dsScene, fsCam);
}

// ---------- 2D overlay: subtitles (white, lower case), end card, small logo ----------
const ov = document.createElement('canvas'); ov.width = W; ov.height = H; const g = ov.getContext('2d');
const ovT = new THREE.CanvasTexture(ov); ovT.colorSpace = THREE.SRGBColorSpace;
const ovScene = fs(new THREE.MeshBasicMaterial({ map: ovT, transparent: true, depthTest: false, toneMapped: false }));
// Kilas90Menit subtitles: big heavy capitals (like the "offside" videos), thick black outline and drop shadow, 1-2 words at a time,
// the word being spoken in yellow; y ~1230 inside the safe zone (a shot may move it with subY, e.g. below a close-up face)
function subtitleK(t, y = 1372) {
  const i = SUBC.findIndex((c, k) => t >= c[0][1] - 0.06 && t < Math.min(c[c.length - 1][2] + 0.3, k + 1 < SUBC.length ? SUBC[k + 1][0][1] - 0.06 : 1e9)); if (i < 0) return;
  const c = SUBC[i], k0 = Math.min(1, (t - (c[0][1] - 0.06)) / 0.08), FS = 136;
  g.save(); g.font = `800 ${FS}px Manrope`; g.textBaseline = 'middle'; g.lineJoin = 'round';
  const gap = 30, ws = c.map((w) => g.measureText(w[0]).width), tot = ws.reduce((a, b) => a + b, 0) + gap * (c.length - 1), fit = Math.min(1, 960 / tot), sc = (0.88 + 0.12 * k0) * fit;
  g.translate(W / 2, y); g.scale(sc, sc); let x = -tot / 2;
  c.forEach((w, j) => { const on = t >= w[1] - 0.04 && t < (j + 1 < c.length ? c[j + 1][1] - 0.04 : w[2] + 0.3);
    g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 16; g.shadowOffsetY = 10; g.lineWidth = 30; g.strokeStyle = '#0d0b0c'; g.strokeText(w[0], x, 0);
    g.shadowColor = 'transparent'; g.lineWidth = 12; g.strokeText(w[0], x, 0); g.fillStyle = on ? '#FFD84A' : '#ffffff'; g.fillText(w[0], x, 0); x += ws[j] + gap; });
  g.restore();
}
function subtitle(t, subY) {
  if (SUBC) return subtitleK(t, subY);
  const s = SUBS.find((x) => t >= x[0] && t < x[1]); if (!s) return;
  g.save(); g.font = '800 78px Montserrat'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  const y = 1300; g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = 14; g.shadowOffsetY = 4; g.lineWidth = 7; g.strokeStyle = '#141014'; g.strokeText(s[2], W / 2, y);
  g.shadowColor = 'transparent'; g.fillStyle = '#ffffff'; g.fillText(s[2], W / 2, y); g.restore();
}
function endCard(k) {
  if (k <= 0) return; const a = Math.min(1, k / 0.12), sc = k < 0.14 ? 0.6 + 0.5 * Math.sin((k / 0.14) * Math.PI / 2) : k < 0.24 ? 1.1 - 0.1 * ((k - 0.14) / 0.1) : 1;
  g.save(); g.globalAlpha = a; g.translate(W / 2, 520); g.scale(sc, sc); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  g.font = '900 112px Montserrat'; g.lineWidth = 16; g.strokeStyle = '#141014'; g.strokeText(END.top, 0, -190); g.fillStyle = '#ffffff'; g.fillText(END.top, 0, -190);
  g.font = '900 300px Montserrat'; g.lineWidth = 26; g.strokeText(END.big, 0, 0); const gr = g.createLinearGradient(0, -120, 0, 120); gr.addColorStop(0, '#ffc85a'); gr.addColorStop(1, '#f39a2c'); g.fillStyle = gr; g.fillText(END.big, 0, 0);
  g.font = '800 50px Montserrat'; g.lineWidth = 10; for (const [i, line] of END.sub.entries()) { g.strokeText(line, 0, 175 + i * 62); g.fillStyle = '#ffffff'; g.fillText(line, 0, 175 + i * 62); }
  g.restore();
}
function pollCard(k) {
  if (k <= 0) return; const a = Math.min(1, k / 0.15), sc = 0.85 + 0.15 * Math.min(1, k / 0.2);
  g.save(); g.globalAlpha = a; g.translate(W / 2, 500); g.scale(sc, sc); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  g.fillStyle = 'rgba(20,16,20,.82)'; g.beginPath(); g.roundRect(-430, -105, 860, 210, 34); g.fill();
  g.font = '900 96px Montserrat'; g.lineWidth = 16; g.strokeStyle = '#141014'; g.strokeText(END.top, 0, -30); g.fillStyle = '#FFD84A'; g.fillText(END.top, 0, -30);
  g.font = '800 46px Montserrat'; g.fillStyle = '#ffffff'; g.fillText(END.sub[0], 0, 58); g.restore();
}
function drawOverlay(st, t) { paintOverlay(st, t); ovT.needsUpdate = true; renderer.autoClear = false; renderer.render(ovScene, fsCam); renderer.autoClear = true; }
function paintOverlay(st, t, forBl) {
  g.clearRect(0, 0, W, H);
  if (LAYER !== 'full') { g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(0, 0, 360, 70); g.fillStyle = '#ffd84a'; g.font = '700 40px Manrope'; g.textBaseline = 'alphabetic'; g.fillText('LAYER: ' + LAYER.toUpperCase(), 18, 50); }
  else { if (forBl && st.flash) { g.fillStyle = `rgba(255,255,255,${Math.min(1, st.flash)})`; g.fillRect(0, 0, W, H); }   // impact flash (the web render flashes in the ink pass; Blender gets it from the overlay)
    if (!(st.ov || {}).noSub && !NOSUB) subtitle(t, st.subY); if ((st.ov || {}).end !== undefined) endCard(st.ov.end);
    if (LOGO && !(st.ov || {}).noLogo) { g.save(); g.globalAlpha = 0.9; const s = 128; g.drawImage(LOGO, 96 - s / 2, 240 - s * LOGO.height / LOGO.width / 2, s, s * LOGO.height / LOGO.width); g.restore(); }
    if ((st.ov || {}).poll !== undefined) pollCard(st.ov.poll); }
}

// ---------- timeline + camera motion blur ----------
function shotAt(t) { let i = SHOTS.findIndex((s) => t >= s.t0 && t < s.t1); if (i < 0) i = SHOTS.length - 1; return SHOTS[i]; }
const stAt = (sh, t) => { const u = Math.min(1, Math.max(0, (t - sh.t0) / Math.max(1e-6, sh.t1 - sh.t0))); return sh.fn(u, Math.round((t - sh.t0) * 30), t); };
function screenUV(c, p) { setCamera(c, 0, null); const q = p.clone().project(camera); return [(q.x + 1) / 2, (q.y + 1) / 2]; }
function motionBlur(sh, t, st) {
  const dt = 1 / FPS; if (t - dt < sh.t0 - 1e-6 || st.mb === 0) return null; const prev = stAt(sh, t - dt);
  const fwd = new THREE.Vector3(...st.cam.look).sub(new THREE.Vector3(...st.cam.pos)).normalize(), pts = [6, 14].map((d) => new THREE.Vector3(...st.cam.pos).addScaledVector(fwd, d));
  let du = 0, dv = 0; for (const p of pts) { const a = screenUV(st.cam, p), b = screenUV(prev.cam, p); du += (b[0] - a[0]) / pts.length; dv += (b[1] - a[1]) / pts.length; }
  const shutter = st.mb ?? 0.6, px = Math.hypot(du * W, dv * H); return px > 6 ? [du * shutter, dv * shutter] : null;
}
// ---------- Blender export: world as GLB, per frame the camera/cards/stopwatch as JSON + PNG, effects + text as a PNG overlay ----------
const b64 = (buf) => { let s = ''; const u = new Uint8Array(buf); for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
window.blInfo = () => { const S = SETS[stAt(SHOTS[0], SHOTS[0].t0).set] || SETS.gang, L = S.userData.look, sun = S.userData.sunHome || { pos: [38, 62, 30] };
  return { total: TOTAL, tags: Object.keys(S.userData.tags || {}), sun: sun.pos, sunColor: '#' + S.userData.sun.color.getHexString(), sunI: S.userData.sun.intensity, look: L, shots: window.SHOTS_INFO, card: { w: TOONS.ujang ? TOONS.ujang.wM : 1.72 * 0.9, h: 1.72 } }; };
window.blScene = async () => {
  const { GLTFExporter } = await import('./lib/GLTFExporter.js');
  const used = [...new Set(SHOTS.map((sh) => stAt(sh, sh.t0 + 0.5 * (sh.t1 - sh.t0)).set))], S = new THREE.Group(), off = [];
  for (const k of used) { SETS[k].visible = true; S.add(SETS[k]); }
  S.traverse((o) => { const fogless = o.material && o.material.fog === false; if (o.visible && (o.isLight || fogless || o.name === 'watch')) { o.visible = false; off.push(o); } });
  for (const k of used) for (const arr of Object.values(SETS[k].userData.tags || {})) for (const o of arr) o.visible = true;
  const glb = await new GLTFExporter().parseAsync(S, { binary: true, onlyVisible: true, maxTextureSize: 2048 });
  for (const o of off) o.visible = true; for (const k of used) scene.add(SETS[k]); return b64(glb); };
window.blFrame = (t) => {
  const sh = shotAt(t), st = stAt(sh, t), f = Math.round(t * 30), { set, acts, focus } = poseState(st, f);
  const out = { t, shot: sh.id, cam: { pos: camera.position.toArray(), quat: camera.quaternion.toArray(), fov: camera.fov, focus, cinf: st.dof?.cinf ?? 0, mb: st.mb ?? 0.6 }, actors: [], hide: tagsHidden(set, st), watch: null,
    movers: Object.fromEntries(Object.entries(set.userData.movers || {}).map(([k, o]) => { const q = o.getWorldQuaternion(new THREE.Quaternion()), e = new THREE.Euler().setFromQuaternion(q, 'YXZ'); const wh = (o.userData.wheels || []).length ? Object.fromEntries(o.userData.wheels.map((w) => [w.name, +w.rotation.z.toFixed(5)])) : undefined; return [k, { pos: o.getWorldPosition(new THREE.Vector3()).toArray(), ry: e.y, quat: q.toArray(), wheels: wh }]; })),
    bl: { env: st.bl?.env || 'noon', sun: st.sun || (set.userData.sunHome || {}).pos || null, sky: st.bl?.sky ?? null, expo: st.bl?.expo ?? null, sat: st.bl?.sat ?? null } };
  for (const a of acts) { const tn = toon(a.id); tn.root.updateMatrixWorld(); out.actors.push({ id: a.id, pos: tn.root.position.toArray(), quat: tn.root.quaternion.toArray(), scale: tn.root.scale.toArray(), w: tn.wM, h: tn.h, png: tn.c.toDataURL('image/png') }); }
  const wp = (st.props || {}).watch; if (wp) { const Wt = set.userData.props.watch; out.watch = { pos: Wt.position.toArray(), quat: Wt.quaternion.toArray(), scale: Wt.scale.x, min: wp.min || 0, png: Wt.userData.facePNG() }; }
  return out; };
let blR = null, blC = null;
window.blOverlay = (t) => {
  const sh = shotAt(t), st = stAt(sh, t); poseState(st, Math.round(t * 30));
  if (!blR) { const cv = document.createElement('canvas'); cv.width = W; cv.height = H; blR = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: true, premultipliedAlpha: false, preserveDrawingBuffer: true });
    blR.setPixelRatio(1); blR.setSize(W, H, false); blR.outputColorSpace = THREE.SRGBColorSpace; blC = document.createElement('canvas'); blC.width = W; blC.height = H; }
  const keep = []; const off = (o) => { keep.push([o, o.visible]); o.visible = false; };
  for (const k in SETS) off(SETS[k]); for (const k in TOONS) off(TOONS[k].root); off(sky);
  blR.setClearColor(0x000000, 0); blR.clear(); blR.render(scene, camera); for (const [o, v] of keep) o.visible = v;
  paintOverlay(st, t, true); const c2 = blC.getContext('2d'); c2.clearRect(0, 0, W, H); c2.drawImage(blR.domElement, 0, 0); c2.drawImage(ov, 0, 0); return blC.toDataURL('image/png'); };

// ---------- glitch audit (no render): steps the timeline, checks camera, faces, cropping, subtitles, jumps ----------
window.audit = (fps = 30) => {
  const out = [], boxes = [], rc = new THREE.Raycaster(), V3 = THREE.Vector3; let prev = null;
  for (const k in SETS) SETS[k].updateMatrixWorld(true);
  for (const k in SETS) SETS[k].traverse((o) => { if (o.isMesh && !o.userData.card && !o.userData.fx && !o.userData.sky) { const b = new THREE.Box3().setFromObject(o), sz = b.getSize(new V3()); if (Math.max(sz.x, sz.y, sz.z) < 30 && Math.min(sz.x, sz.y, sz.z) > 0.02) boxes.push([b, o]); } });
  const subOn = (t) => SUBC && SUBC.some((c, k) => t >= c[0][1] - 0.06 && t < Math.min(c[c.length - 1][2] + 0.3, k + 1 < SUBC.length ? SUBC[k + 1][0][1] - 0.06 : 1e9));
  for (let f = 0; f <= Math.floor(TOTAL * fps); f++) {
    const t = f / fps, sh = shotAt(t), st = stAt(sh, t); poseState(st, Math.round(t * 30)); scene.updateMatrixWorld(true);
    const P = camera.position.clone(), add = (kind, who) => out.push({ t: +t.toFixed(2), shot: sh.id, kind, who });
    for (const [b, o] of boxes) if (o.visible && b.containsPoint(P)) { let v = true; o.traverseAncestors((a) => { if (!a.visible) v = false; }); if (v) add('kamera di dalam objek', (o.name || o.geometry.type) + ' @' + b.getCenter(new V3()).toArray().map((v) => v.toFixed(2)).join(',') + ' size ' + b.getSize(new V3()).toArray().map((v) => v.toFixed(2)).join(',') + ' par ' + (o.parent && o.parent.name)); }
    const acts = (st.actors || []);
    for (const a of acts) { const tn = TOONS[a.id], sc = (a.scale || 1), h = tn.h * sc, head = new V3(a.x, (a.y || 0) + h * 0.732, a.z), top = new V3(a.x, (a.y || 0) + h * 0.85, a.z), foot = new V3(a.x, (a.y || 0) + 0.05, a.z);
      const ph = head.clone().project(camera), pt = top.clone().project(camera), pf = foot.clone().project(camera);
      const inF = (p) => Math.abs(p.x) < 1 && Math.abs(p.y) < 1 && p.z < 1;
      if (!inF(ph)) { if (inF(pf) || Math.abs(ph.x) < 1.3) add('muka di luar frame / terpotong', a.id); continue; }
      if (pt.y > 1.02) add('kepala terpotong atas', a.id);
      if (Math.abs(ph.x) > 0.8) add('tokoh di tepi frame', a.id);
      const sy = (1 - ph.y) / 2 * 1920; if (subOn(t) && !(st.ov || {}).noSub && Math.abs(sy - (st.subY || 1372)) < 150) add('subtitle nutup muka', a.id + ' y' + Math.round(sy / 50) * 50);
      rc.set(P, head.clone().sub(P).normalize()); rc.far = head.distanceTo(P) - 0.25; const hit = rc.intersectObjects(boxes.map((x) => x[1]).filter((o) => o.visible), false).find((h) => { let v = true; h.object.traverseAncestors((q) => { if (!q.visible) v = false; }); return v && !h.object.material.transparent; });
      if (hit) add('muka ketutup objek', a.id + ' <- ' + (hit.object.name || hit.object.geometry.type)); }
    for (let i = 0; i < acts.length; i++) for (let j = i + 1; j < acts.length; j++) if (Math.hypot(acts[i].x - acts[j].x, acts[i].z - acts[j].z) < 0.55) add('karakter saling tembus', acts[i].id + '+' + acts[j].id);
    if (prev && prev.id === sh.id) { if (P.distanceTo(prev.P) > 0.35 * Math.max(1, (st.cam.look ? P.distanceTo(new THREE.Vector3(...st.cam.look)) : 5) / 5)) add('kamera loncat', ''); for (const a of acts) { const q = prev.acts[a.id]; if (q && Math.hypot(a.x - q[0], a.z - q[1], (a.y || 0) - q[2]) > 0.3) add('karakter loncat', a.id); } }
    prev = { id: sh.id, P, acts: Object.fromEntries(acts.map((a) => [a.id, [a.x, a.z, a.y || 0]])) };
  }
  return out;
};
window.renderAt = (t) => { const sh = shotAt(t), st = stAt(sh, t); const mb = motionBlur(sh, t, st); renderState(st, Math.round(t * 30), mb); drawOverlay(st, t); return sh.id; };

async function boot() {
  await fonts(); LOGO = await img('assets/logo_kilas.png'); LOG('fonts, logo');
  await preloadTex(); await loadAset(ASET_MODELS, ASET_TEX, ASET_HDRI, ['logo/bgn_2024.png']); LOG('textures, aset3d'); const t0 = performance.now(); SETS = { dapur: dapur(), kota: kota(), stadion: stadion() }; LOG('sets built in ' + ((performance.now() - t0) / 1000).toFixed(1) + 's');
  if (SHOTMOD.augment) await SHOTMOD.augment(SETS);   // a shot file may add its own props / sets (shots_hero.js)
  for (const k in SETS) { SETS[k].visible = false; scene.add(SETS[k]); }
  hemi = new THREE.HemisphereLight('#ffffff', '#444444', 1); scene.add(hemi);
  scene.fog = new THREE.Fog('#c9b9a6', 22, 70);
  skyU = { a: { value: new THREE.Vector3(...SKY0[0]) }, b: { value: new THREE.Vector3(...SKY0[1]) }, cov: { value: 0.56 }, sunDir: { value: new THREE.Vector3(0.45, 0.62, 0.35).normalize() } };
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
  SHOTS = buildShots(); let t = 0; for (const s of SHOTS) { s.t0 = t; t += s.dur; s.t1 = t; } TOTAL = t;
  window.SHOTS_INFO = SHOTS.map((s) => ({ id: s.id, t0: s.t0, t1: s.t1 })); window.TOTAL_SEC = TOTAL;
  LOG('ready ' + TOTAL.toFixed(2) + 's, ' + SHOTS.length + ' shots'); window.ready = true;
}
boot().catch((e) => { window.err = 'boot: ' + e.message; console.log('ERR ' + e.stack); });
