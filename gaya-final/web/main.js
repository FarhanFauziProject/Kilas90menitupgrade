// gaya-final "Gaji Ronaldo = berapa Aerox?" (Kilas90Menit), the Ujang version — 1080x1920. The sz-tes engine (three.js world +
// cartoon cards + ink/grade/DOF/bloom/motion-blur post) with its 2.5D rig (Ujang & Bos, sz/rig2.js); a new world (sets/bengkel.js:
// the workshop, its yard, the street, the pitch grid, the toll road), code-built bikes (gf/skuter.js), held props (gf/held.js).
import * as THREE from './lib/three.module.js';
import { bengkel, preloadTex } from './sets/bengkel.js';
import { loadModels } from './sets/models.js';
import { Toon, Fx, CARD_U } from './sz/cards.js';
import { LIGHTS } from './gf/lights.js';
import { heldProps } from './gf/held.js';
const SHOTF = new URLSearchParams(location.search).get('shotfile'), SHOTMOD = await import(SHOTF && /^[a-z0-9]+$/.test(SHOTF) ? `./shots_${SHOTF}.js` : './shots_ujang.js');   // R7/R8: validation labs
const { buildShots } = SHOTMOD, SUBS = [], END = {};
const SUBC = SHOTMOD.SUBC;

const W = 1080, H = 1920, Q = new URLSearchParams(location.search), FPS = +(Q.get('fps') || 30), LAYER = Q.get('layer') || 'full';
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true, logarithmicDepthBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.NoToneMapping;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, W / H, 0.1, 90000);
const LOG = (m) => console.log('T: ' + m);
async function fonts() { for (const [fam, file, w] of [['Montserrat', 'montserrat-latin-800-normal.woff2', '800'], ['Montserrat', 'montserrat-latin-900-normal.woff2', '900'], ['Manrope', 'manrope-800.ttf', '800'], ['Anton', 'anton.ttf', '400'], ['Permanent Marker', 'permanent-marker.ttf', '400']]) { const f = new FontFace(fam, `url(fonts/${file})`, { weight: w }); await f.load(); document.fonts.add(f); } }
const img = (src) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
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
const MSAA = +(Q.get('msaa') ?? 4);   // R9 perf A/B: MSAA on top of the 2x supersample
const rtColor = new THREE.WebGLRenderTarget(SW, SH, { samples: MSAA, type: THREE.HalfFloatType });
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
const brU = { src: { value: rtDof.texture }, nd: { value: rtNd.texture }, res: { value: new THREE.Vector2(SW, SH) }, thr: { value: 0.85 }, cardK: { value: 0.9 } };
const brScene = fs(new THREE.ShaderMaterial({ uniforms: brU, vertexShader: VS, fragmentShader: `uniform sampler2D src, nd; uniform vec2 res; uniform float thr, cardK; varying vec2 vUv;
  void main(){ vec2 p = 1./res; vec3 c = (texture2D(src, vUv+p).rgb + texture2D(src, vUv-p).rgb + texture2D(src, vUv+vec2(p.x,-p.y)).rgb + texture2D(src, vUv+vec2(-p.x,p.y)).rgb)*.25;
    float l = max(c.r, max(c.g, c.b)); vec4 n = texture2D(nd, vUv); float card = (dot(n.rgb,n.rgb) < .01 && n.a > 0.) ? cardK : 0.;
    gl_FragColor = vec4(c*max(l-thr, 0.)/max(l, 1e-3)*(1.-card), 1.); }` }));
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
  const sc = L.envCols || L.skyCols || SKY0; skyU.a.value.set(...sc[0]); skyU.b.value.set(...sc[1]); skyU.cov.value = L.sky ? (L.clouds ?? 1.0) : 1.0;
  ENV[key] = pmrem.fromScene(envScene, 0.04, 1, 40000).texture; return ENV[key];
}
const lookOf = (set, st) => { const L0 = set.userData.look, LP = (LIGHTS[st.light] || {}).look || {}; if (LAYER === 'world') return { ...L0, sat: 0, bloom: 0, tone: 0, gain: '#ffffff' }; return { ...L0, ...LP, ...(st.look || {}) }; };
// overhaul P1: the preset's fill and rim lights, placed around the camera's line of sight to what it looks at
let fillL = null, rimL = null;
function presetLights(st) {
  const P = LIGHTS[st.light], c = st.cam, T = new THREE.Vector3(...c.look), F = T.clone().sub(new THREE.Vector3(...c.pos)); F.y = 0; F.normalize();
  const R = new THREE.Vector3().crossVectors(F, new THREE.Vector3(0, 1, 0)).normalize();
  // the unit vector from the subject toward the light: az 0 = toward the camera, -90 = toward camera-left, 180 = beyond the subject
  const dirOf = (az, el) => { const a = az * Math.PI / 180, e = el * Math.PI / 180; return F.clone().multiplyScalar(-Math.cos(a)).addScaledVector(R, Math.sin(a)).multiplyScalar(Math.cos(e)).add(new THREE.Vector3(0, Math.sin(e), 0)).normalize(); };
  for (const [L, spec] of [[fillL, P && P.fill], [rimL, P && P.rim]]) { if (!spec || LAYER !== 'full') { L.visible = false; continue; }
    L.visible = true; L.color.set(spec[0]); L.intensity = spec[1]; L.target.position.copy(T); L.position.copy(T).addScaledVector(dirOf(spec[2], spec[3]), 60); L.target.updateMatrixWorld(); }
  // the drawn characters' rim: toward the rim light, in view space
  if (P && P.rim && LAYER === 'full') { const d = rimL.position.clone().sub(T).normalize().transformDirection(camera.matrixWorldInverse); CARD_U.uRimDir.value.copy(d); CARD_U.uRimCol.value.set(P.rim[0]).multiplyScalar(P.rim[1] * (P.rimCard ?? 0.5) * 0.35); }
  else CARD_U.uRimCol.value.setRGB(0, 0, 0);
  // R10 look test: B = softer directional volume, rim at half; C = cel with the environment's colour in the shadows
  { const LK = { A: 0, B: 1, C: 2 }[Q.get('look') || 'C'] ?? 0; CARD_U.uLook.value = LK; CARD_U.uRimK.value = [1, 0.5, 0.35][LK]; CARD_U.uPillow.value = [1, 1.3, 0.7][LK] * (P?.pillow ?? 1); CARD_U.uContactK.value = [1, 1, 1.45][LK];
    const env = scene.fog ? scene.fog.color.clone() : new THREE.Color(0.6, 0.7, 0.9); CARD_U.uShadeTint.value.setRGB(0.55, 0.6, 0.8).lerp(env, 0.35);
    if (!window.__sunL) scene.traverse((o) => { if (o.isDirectionalLight && o.castShadow && !window.__sunL) window.__sunL = o; });
    if (window.__sunL) { const sL = window.__sunL; CARD_U.uKeyDir.value.copy(sL.position).sub(sL.target.position).normalize().transformDirection(camera.matrixWorldInverse); }
    const gc = P?.ground ? new THREE.Color(P.ground) : new THREE.Color(0.75, 0.68, 0.58); CARD_U.uBounce.value.copy(gc).multiplyScalar(LK === 2 ? 0.1 : 0); }
}

// ---------- cast: 2D cards + effects ----------
const TOONS = {}, FXS = {};   // TOONS: the cards in play (ujangR, bosR: the rig characters), by actor id
const toon = (id) => TOONS[id] || (TOONS[id] = (() => { const t = new Toon(id.replace(/\d+$/, ''), 1.72); scene.add(t.root); scene.add(t.cs); for (const e of t.extra) scene.add(e); return t; })());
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
  hemi.color.set(L.hemi[0]); hemi.groundColor.set(L.hemi[1]); hemi.intensity = L.hemi[2];
  scene.fog.color.set(L.fog[0]); scene.fog.near = L.fog[1]; scene.fog.far = L.fog[2]; sky.visible = !!L.sky;
  const sc = L.skyCols || SKY0; skyU.a.value.set(...sc[0]); skyU.b.value.set(...sc[1]); skyU.cov.value = L.clouds ?? 1.0;
  const sl = set.userData.sun, sh0 = set.userData.sunHome; const c = st.cam;
  setCamera(c, f, st.kick);
  const acts = st.actors || [];
  for (const a of acts) { const t = toon(a.id); t.place(a.x, a.z, camera, a.y || 0); }
  const focus = st.dof?.focus ?? autoFocus(st, acts);
  const offTags = tagsHidden(set, st); for (const [k, arr] of Object.entries(set.userData.tags || {})) for (const o of arr) o.visible = !offTags.includes(k);
  for (const [k, o] of Object.entries(set.userData.props || {})) { const p = (st.props || {})[k]; o.visible = !!p; if (p && !p.on) o.userData.update(p, camera); }
  set.userData.update?.(st);
  for (const [k, o] of Object.entries(set.userData.movers || {})) { const m = (st.move || {})[k.replace('mover_', '')] || {}, h = o.userData.home;   // moving tanks: offset along the zone axes
    o.position.set(h.p.x + (m.dx || 0), h.p.y + (m.dy || 0), h.p.z + (m.dz || 0)); o.rotation.set(m.drx || 0, h.ry + (m.dry || 0), m.drz || 0, 'YXZ');
    // road wheels, sprocket and idler (nodes named wheel_*) roll with the distance moved along the tank's own length
    const wl = o.userData.wheels ??= (() => { const a = []; o.traverse((c) => { if (/^wheel_/.test(c.name)) a.push(c); }); return a; })();
    if (wl.length) { const d = (m.dx || 0) * Math.cos(h.ry) - (m.dz || 0) * Math.sin(h.ry); for (const w of wl) w.rotation.z = -d / ((w.userData.wheelR || 0.335) * o.scale.x); }
    o.updateMatrixWorld(true); moveParts(o, m.parts || {}); }
  const LPr = LIGHTS[st.light] || {};
  if (sl) { sl.color.set(st.sunCol || LPr.sunCol || set.userData.sunCol0 || (set.userData.sunCol0 = '#' + sl.color.getHexString())); sl.intensity = st.sunI ?? LPr.sunI ?? (set.userData.sunI0 ??= sl.intensity); }
  if (sl && sh0) { const d = new THREE.Vector3(...(st.sun || sh0.pos)).normalize(), wide = st.shadow?.ext ?? 16;
    const P = st.shadow?.c ? new THREE.Vector3(st.shadow.c[0], 0, st.shadow.c[1]) : new THREE.Vector3(c.look[0] * 0.6 + c.pos[0] * 0.4, 0, c.look[2] * 0.6 + c.pos[2] * 0.4);
    sl.target.position.copy(P); sl.position.copy(P.clone().addScaledVector(d, 300)); Object.assign(sl.shadow.camera, { left: -wide, right: wide, top: wide, bottom: -wide, near: 1, far: 800 });
    sl.shadow.camera.updateProjectionMatrix(); sl.target.updateMatrixWorld(); }
  sky.position.copy(camera.position);
  for (const k in TOONS) { TOONS[k].root.visible = false; TOONS[k].cs.visible = false; for (const e of TOONS[k].extra) e.visible = false; } for (const k in FXS) FXS[k].root.visible = false;
  presetLights(st);
  // rig characters may give a world heading (face, deg: 0 = toward +z, 90 = toward +x): the drawn yaw is that heading seen from the camera
  // cheat (0..1): the head's drawn angle swings that much toward the camera (staging: a face stays readable while it looks past us);
  // cheatB: the same for the body
  // rig characters may give a world heading (face, deg: 0 = toward +z, 90 = toward +x): the drawn yaw is that heading seen from the camera
  // cheat (0..1): the head's drawn angle swings that much toward the camera (staging: a face stays readable while it looks past us);
  // cheatB: the same for the body
  for (const a0 of acts) { const a = a0.face === undefined ? a0 : faceYaw(a0, camera);
    const t = toon(a.id); t.root.visible = true; t.place(a.x, a.z, camera, a.y || 0); const k = a.scale || 1; t.root.scale.set(k * (a.sx || 1), k * (a.sy || 1), 1);
    // R9: hands pinned to world points (a.handsW = {L:[x,y,z], R:[x,y,z]}) are solved into card design units after the card is placed
    if (a.handsW) { t.me.updateMatrixWorld(); a.handsAbs = {}; for (const kk in a.handsW) { const w = a.handsW[kk]; if (!w) continue; const l = t.me.worldToLocal(new THREE.Vector3(w[0], w[1], w[2]));
      a.handsAbs[kk] = [(l.x / t.wM + 0.5) * 1300 - 350, (1 - l.y / t.h) * 1000, l.z * 1000 / t.h]; } }
    // R9: the card's height on screen (output pixels) sets its canvas resolution (sz/cards.js fitRes)
    if (t.fitRes) { t.me.updateMatrixWorld(); const p0 = new THREE.Vector3(0, 0, 0).applyMatrix4(t.me.matrixWorld).project(camera), p1 = new THREE.Vector3(0, t.h, 0).applyMatrix4(t.me.matrixWorld).project(camera);
      t.fitRes(Math.abs(p1.y - p0.y) * 0.5 * H); }
    t.draw(a); if (a.contact !== false) t.ground(a, k); t.syncLayers(camera);
    // roll (deg, + = topples to the screen-right like a plank, pivoting on the right edge of the feet): the whole card turns in its own
    // plane, so nothing is clipped at the drawing's edge (a 2D lean past ~30 deg cuts the head off) and the body comes to rest on its side
    if (a.roll) { const th = a.roll * Math.PI / 180, hw = a.rollW ?? 0.24, m = t.me, right = new THREE.Vector3(1, 0, 0).applyQuaternion(m.quaternion), up = new THREE.Vector3(0, 1, 0).applyQuaternion(m.quaternion);
      const sg = Math.sign(th) || 1; m.position.addScaledVector(right, sg * hw * (1 - Math.cos(th))).addScaledVector(up, hw * Math.abs(Math.sin(th))); m.rotateZ(-th); } }   // R7: a fall to the left pivots on the left edge
  // held props (calculator, newspaper) ride on a hand of a drawn character
  for (const [k, o] of Object.entries(set.userData.props || {})) { const p = (st.props || {})[k]; if (p && p.on && TOONS[p.on]) { TOONS[p.on].root.updateMatrixWorld(); const P = TOONS[p.on].spot(p.at[0], p.at[1]).toArray(); P[2] += 0; o.userData.update({ ...p, pos: P.map((v, i) => v + ((p.off || [0, 0, 0])[i])) }, camera); } }
  for (const e of st.fx || []) { if ((e.k ?? 1) <= 0) continue; const o = fxo(e.key || e.kind, e.kind, e.size || 0.6, e.aspect || 1); o.root.visible = true; o.draw(e.k ?? 1, e.txt); o.me.userData.nd.uniforms.fd.value = focus; const P = e.on ? toon(e.on).spot(...e.at).toArray() : e.cp ? camRel(...e.cp) : e.p; o.place(...P, camera, e.s ?? 1, e.roll || 0); }
  return { set, L, acts, focus };
}
// R9 profiling (?bench=1): CPU pose prep, character canvas redraw + upload, GPU time of the scene passes and of the post
// passes (each forced to finish with a 1-pixel readback, so the numbers are real GPU time, not just command submission)
const BENCH = new URLSearchParams(location.search).has('bench'), PERF = { n: 0, pose: 0, canvas: 0, scene: 0, post: 0, upload: 0, color: 0, nd: 0 }; window.__PERF = PERF;
const _px = new Uint8Array(4); const gpuSync = () => { if (BENCH) renderer.getContext().readPixels(0, 0, 1, 1, renderer.getContext().RGBA, renderer.getContext().UNSIGNED_BYTE, _px); };
window.perfReport = () => { const n = Math.max(1, PERF.n), i = renderer.info; return { frames: PERF.n, ms_pose_cpu: PERF.pose / n, ms_canvas: PERF.canvas / n, ms_gpu_scene_passes: PERF.scene / n, ms_gpu_post: PERF.post / n,
  draw_calls_last_frame: i.render.calls, triangles_last_frame: i.render.triangles, textures: i.memory.textures, geometries: i.memory.geometries, programs: (i.programs || []).length,
  js_heap_mb: performance.memory ? performance.memory.usedJSHeapSize / 1048576 : null, canvas_px_per_frame: (window.__CANVAS_PX || 0) / n,
  // R9 split of the scene time: card texture upload (+ mips), colour pass (incl. shadow map), normal/depth pass
  ms_gpu_card_upload: PERF.upload / n, ms_gpu_color_incl_shadow: PERF.color / n, ms_gpu_nd: PERF.nd / n, ss: SS, msaa: MSAA, rt_px: rtColor.width * rtColor.height,
  top_meshes_by_triangles: (() => { const L = []; scene.traverseVisible((o) => { if (!o.isMesh || !o.geometry) return; const g = o.geometry, tri = (g.index ? g.index.count : (g.attributes.position?.count || 0)) / 3 * (o.isInstancedMesh ? o.count : 1);
    let p = o, path = []; while (p && p !== scene && path.length < 3) { path.push(p.name || p.type); p = p.parent; } L.push([Math.round(tri), path.join('<'), o.castShadow ? 'shadow' : '']); });
    L.sort((a, b) => b[0] - a[0]); return { total_visible_tris: L.reduce((a, b) => a + b[0], 0), meshes: L.length, top: L.slice(0, 15) }; })() }; };
function renderState(st, f, mbv) {
  const tA = performance.now(); window.__CANVAS_MS = window.__CANVAS_MS || 0; const c0 = window.__CANVAS_MS;
  const { L, acts, focus } = poseState(st, f);
  const tB = performance.now(); renderer.info.autoReset = false; renderer.info.reset();
  if (BENCH) { gpuSync(); const u0 = performance.now(); for (const k in TOONS) { const T = TOONS[k]; for (const tx of [T.tex, T.lay?.back?.tex, T.lay?.front?.tex]) if (tx && T.me.visible) renderer.initTexture(tx); }
    gpuSync(); PERF.upload += performance.now() - u0; }
  const tU = performance.now();
  if (window.__crowdLod) window.__crowdLod(camera);   // R9: far crowds use the light bike
  renderer.setRenderTarget(rtColor); renderer.setClearColor(0x000000, 1); renderer.clear(); renderer.render(scene, camera);
  let tCol = 0; if (BENCH) { gpuSync(); tCol = performance.now(); }
  const fog = scene.fog; scene.fog = null; renderer.shadowMap.autoUpdate = false;
  swapForNd(true); renderer.setRenderTarget(rtNd); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(scene, camera); swapForNd(false);
  scene.fog = fog; renderer.shadowMap.autoUpdate = true; if (window.__crowdLodEnd) window.__crowdLodEnd();
  gpuSync(); const tC = performance.now(); if (BENCH) { PERF.nd += tC - tCol; }
  inkU.sat.value = st.sat ?? L.sat; inkU.gain.value.set(st.gain || L.gain || '#ffffff'); inkU.fade.value = st.fade || 0; inkU.flash.value = 0; dsU.flash.value = st.flash || 0; inkU.px.value = (st.ink ?? L.ink ?? 2.4) * SS; inkU.inkFar.value = L.inkFar || 1e9; inkU.aoK.value = st.ao ?? L.ao ?? 0.42; inkU.tone.value = L.tone ?? 1; inkU.vig.value = st.vig ?? L.vig ?? 0.16; inkU.warm.value = L.warm ?? 1; inkU.inkMix.value = L.inkMix ?? 0.85; inkU.curve.value = L.curve ?? 0.18;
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
  dsU.gk.value = gk; dsU.lift.value = LAYER === 'full' ? (L.lift ?? 0.035) : 0;   // R11: a small default lift so foreground darks are not crushed dsU.liftCol.value.set(L.liftCol || '#5a4a44');
  renderer.setRenderTarget(null); renderer.render(dsScene, fsCam);
  if (BENCH) { gpuSync(); const tD = performance.now(), cm = window.__CANVAS_MS - c0; PERF.n++; PERF.canvas += cm; PERF.pose += tB - tA - cm; PERF.scene += tC - tB; PERF.color += tCol - tU; PERF.post += tD - tC; }
}

// ---------- 2D overlay: subtitles (white, lower case), end card, small logo ----------
const ov = document.createElement('canvas'); ov.width = W; ov.height = H; const g = ov.getContext('2d');
const ovT = new THREE.CanvasTexture(ov); ovT.colorSpace = THREE.SRGBColorSpace;
const ovScene = fs(new THREE.MeshBasicMaterial({ map: ovT, transparent: true, depthTest: false, toneMapped: false }));
// Kilas90Menit subtitles: big heavy capitals (like the "offside" videos), thick black outline and drop shadow, 1-2 words at a time,
// the word being spoken in yellow; y ~1372 (text 1307-1437, above the bottom 25 %), below faces and hands (a shot may move it with subY)
// R8 adaptive subtitle: a shot may place the words where its composition has room: sub = { y, x, k (scale) }
function subtitleK(t, y = 1372, x0 = W / 2, kk = 1, measure = false) {
  const i = SUBC.findIndex((c, k) => t >= c[0][1] - 0.06 && t < Math.min(c[c.length - 1][2] + 0.3, k + 1 < SUBC.length ? SUBC[k + 1][0][1] - 0.06 : 1e9)); if (i < 0) return;
  const c = SUBC[i], k0 = Math.min(1, (t - (c[0][1] - 0.06)) / 0.08), FS = 136 * kk;
  g.save(); g.font = `800 ${FS}px Manrope`; g.textBaseline = 'middle'; g.lineJoin = 'round';
  const gap = 30, ws = c.map((w) => g.measureText(w[0]).width), tot = ws.reduce((a, b) => a + b, 0) + gap * (c.length - 1), fit = Math.min(1, (Math.min(x0, W - x0) * 2 - 120) / tot), sc = (0.88 + 0.12 * k0) * fit;
  if (measure) { g.restore(); const hw = tot * sc / 2, hh = FS * 0.42 * sc + 14; return [x0 - hw - 15, y - hh, x0 + hw + 15, y + hh + 10]; }
  g.translate(x0, y); g.scale(sc, sc); let x = -tot / 2;
  c.forEach((w, j) => { const on = t >= w[1] - 0.04 && t < (j + 1 < c.length ? c[j + 1][1] - 0.04 : w[2] + 0.3);
    g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 16; g.shadowOffsetY = 10; g.lineWidth = 30; g.strokeStyle = '#0d0b0c'; g.strokeText(w[0], x, 0);
    g.shadowColor = 'transparent'; g.lineWidth = 12; g.strokeText(w[0], x, 0); g.fillStyle = on ? '#FFD84A' : '#ffffff'; g.fillText(w[0], x, 0); x += ws[j] + gap; });
  g.restore();
}
function subtitle(t, subY, sub) {
  if (SUBC) return sub ? subtitleK(t, sub.y ?? 1372, sub.x ?? W / 2, sub.k ?? 1) : subtitleK(t, subY);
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
function drawOverlay(st, t) { paintOverlay(st, t); ovT.needsUpdate = true; renderer.autoClear = false; renderer.render(ovScene, fsCam); renderer.autoClear = true; }
function paintOverlay(st, t, forBl) {
  g.clearRect(0, 0, W, H);
  if (LAYER !== 'full') { g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(0, 0, 360, 70); g.fillStyle = '#ffd84a'; g.font = '700 40px Manrope'; g.textBaseline = 'alphabetic'; g.fillText('LAYER: ' + LAYER.toUpperCase(), 18, 50); }
  else { if (forBl && st.flash) { g.fillStyle = `rgba(255,255,255,${Math.min(1, st.flash)})`; g.fillRect(0, 0, W, H); }   // impact flash (the web render flashes in the ink pass; Blender gets it from the overlay)
    if (SHOTMOD.overlay) SHOTMOD.overlay(g, st, t, W, H);   // ep-mu: an episode may draw its own titles / cards / fades under the subtitles
    if (!(st.ov || {}).noSub) subtitle(t, st.subY, st.sub); if ((st.ov || {}).end !== undefined) endCard(st.ov.end);
    // ep-mu: a small standing label (e.g. "SIMULASI FIKTIF / SATIR"), top right inside the safe zone, from frame 0
    if (SHOTMOD.LABEL && st.label !== false) { g.save(); g.font = '800 34px Manrope'; g.textAlign = 'right'; g.textBaseline = 'middle'; const tw = g.measureText(SHOTMOD.LABEL).width;
      g.fillStyle = 'rgba(12,10,12,.62)'; g.beginPath(); g.roundRect(1040 - tw - 36, 268, tw + 36, 56, 12); g.fill(); g.fillStyle = '#ffffff'; g.fillText(SHOTMOD.LABEL, 1040 - 18, 297); g.restore(); }
    if (LOGO && st.logo !== false) { g.save(); g.globalAlpha = 0.9; const s = 128; g.drawImage(LOGO, 40, 240, s, s * LOGO.height / LOGO.width); g.restore(); } }
}

// ---------- timeline + camera motion blur ----------
function shotAt(t) { let i = SHOTS.findIndex((s) => t >= s.t0 && t < s.t1); if (i < 0) i = SHOTS.length - 1; return SHOTS[i]; }
const stAt = (sh, t) => { const u = Math.min(1, Math.max(0, (t - sh.t0) / Math.max(1e-6, sh.t1 - sh.t0))); return sh.fn(u, Math.round((t - sh.t0) * 30), t); };
function screenUV(c, p) { setCamera(c, 0, null); const q = p.clone().project(camera); return [(q.x + 1) / 2, (q.y + 1) / 2]; }
function motionBlur(sh, t, st) {
  const dt = 1 / FPS; if (t - dt < sh.t0 - 1e-6 || st.mb === 0) return null; const prev = stAt(sh, t - dt);
  const fwd = new THREE.Vector3(...st.cam.look).sub(new THREE.Vector3(...st.cam.pos)).normalize(), pts = [6, 14].map((d) => new THREE.Vector3(...st.cam.pos).addScaledVector(fwd, d));
  let du = 0, dv = 0; for (const p of pts) { const a = screenUV(st.cam, p), b = screenUV(prev.cam, p); du += (b[0] - a[0]) / pts.length; dv += (b[1] - a[1]) / pts.length; }
  const px = Math.hypot(du * W, dv * H), shutter = (st.mb ?? 0.6) * Math.min(1, Math.max(0, (px - 2) / 6)); return shutter > 0.001 ? [du * shutter, dv * shutter] : null;   // R7b: fades in, no on/off judder
}
const CAMO = Q.get('cam') ? Q.get('cam').split(',').map(Number) : null;   // debug: fixed camera x,y,z,lx,ly,lz,fov for every frame
// audit-glitch: steps the timeline without rendering and lists geometric problems (see skill audit-glitch-animasi)
window.audit = (fps = 15, from = 0, to = 1e9) => {
  const out = [], rc = new THREE.Raycaster(), add0 = (rc.camera = camera), add = (t, id, kind, who, info) => out.push({ t: +t.toFixed(2), shot: id, kind, who, info });
  const solid = (o) => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return !o.userData.card && !o.userData.sky && !o.userData.fx && !o.userData.noAudit && (o.isMesh || o.isInstancedMesh) && !(o.material && o.material.transparent && !o.material.alphaTest); };
  const hit = (orig, dir, far, set) => { rc.set(orig, dir); rc.near = 0; rc.far = far; rc.firstHitOnly = true; const h = rc.intersectObject(set, true).filter((x) => solid(x.object)); return h[0] || null; };
  let prev = null;
  for (let t = Math.max(0, from); t < Math.min(TOTAL, to); t += 1 / fps) {
    const sh = shotAt(t), st = stAt(sh, t); if (st.black >= 1 || (st.title && !st.set)) { prev = null; continue; }
    const { set, acts } = poseState(st, Math.round(t * 30)); set.updateMatrixWorld(true);
    const cp = camera.position.clone(), fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
    // camera inside an object / underground: a ray forward and up meets a back face first
    for (const [nm, d] of [['maju', fwd], ['atas', new THREE.Vector3(0, 1, 0)]]) { const h = hit(cp, d, 400, set); if (h && h.face && h.face.normal.clone().transformDirection(h.object.matrixWorld).dot(d) > 0.2) add(t, sh.id, nm === 'atas' ? 'kamera di bawah/di dalam objek' : 'kamera di dalam objek', [h.object, h.object.parent].map((o) => o ? (o.name || o.type) : '').join('<') + ' ' + h.point.toArray().map((v) => v.toFixed(1)).join(','), h.distance.toFixed(2) + ' m'); }
    { const look = new THREE.Vector3(...st.cam.look), dl = look.distanceTo(cp), h = hit(cp, fwd, dl, set); if (h && h.distance < Math.min(1.0, dl * 0.25)) add(t, sh.id, 'pandangan kamera ketutup', h.object.name || h.object.parent?.name || '?', h.distance.toFixed(2) + ' m'); }
    const sb = !(st.ov || {}).noSub && SUBC ? (st.sub ? subtitleK(t, st.sub.y ?? 1372, st.sub.x ?? W / 2, st.sub.k ?? 1, true) : subtitleK(t, st.subY ?? 1372, W / 2, 1, true)) : null;
    const faces = [];
    for (const a of acts) { const T = TOONS[a.id]; if (!T || !T.root.visible) continue; T.me.updateMatrixWorld(true);
      const c = a.crouch || 0, pc = T.spot(300, 240 + c), corners = [[190, 120 + c], [410, 360 + c]].map(([x, y]) => T.spot(x, y).project(camera));
      const q = pc.clone().project(camera); if (q.z > 1 || q.z < -1 || [[190, 120 + c], [410, 360 + c]].some(([x, y]) => T.spot(x, y).applyMatrix4(camera.matrixWorldInverse).z > -camera.near)) continue;
      const bx = [Math.min(...corners.map((v) => v.x)), Math.max(...corners.map((v) => v.x)), Math.min(...corners.map((v) => v.y)), Math.max(...corners.map((v) => v.y))].map((v, i) => i < 2 ? (v + 1) / 2 * W : (1 - v) / 2 * H);
      const box = [bx[0], bx[3], bx[1], bx[2]], fw = box[2] - box[0];   // x0, y0, x1, y1 in px
      if (box[2] < 0 || box[0] > W || box[3] < 0 || box[1] > H) continue;   // off screen: not in this shot's frame
      faces.push({ id: a.id, box, fw });
      if (box[0] < -0.25 * fw || box[2] > W + 0.25 * fw || box[1] < 0) add(t, sh.id, 'muka terpotong frame', a.id, box.map(Math.round).join(','));
      if (sb && fw > 40) { const ox = Math.min(sb[2], box[2]) - Math.max(sb[0], box[0]), oy = Math.min(sb[3], box[3]) - Math.max(sb[1], box[1]); if (ox > 0.15 * fw && oy > 0.15 * fw) add(t, sh.id, 'subtitle nutup muka', a.id, 'muka ' + box.map(Math.round).join(',') + ' sub ' + sb.map(Math.round).join(',')); }
      if (fw > 40 && box[0] < 1060 && box[2] > 560 && box[3] > 260 && box[1] < 330 && st.label !== false) add(t, sh.id, 'label nutup muka', a.id, '');
      if (fw > 40 && box[0] < 180 && box[3] > 230 && box[1] < 380 && st.logo !== false) add(t, sh.id, 'logo nutup muka', a.id, '');
      // face hidden behind an object
      const d = pc.distanceTo(cp), h = hit(cp, pc.clone().sub(cp).normalize(), d - 0.25, set); if (h && fw > 30) add(t, sh.id, 'muka ketutup objek', a.id, [h.object, h.object.parent, h.object.parent?.parent].map((o) => o ? (o.name || o.type) : '').join('<') + ' ' + h.point.toArray().map((v) => v.toFixed(2)).join(',') + ' @' + h.distance.toFixed(2) + 'm');
      // something inside the body column / feet into the floor
      const top = new THREE.Vector3(a.x || 0, (a.y || 0) + T.h * (a.scale || 1) * 0.8, a.z || 0), hd = hit(top, new THREE.Vector3(0, -1, 0), 50, set);
      if (hd) { const gy = top.y - hd.distance; if (gy > (a.y || 0) + 0.45) add(t, sh.id, 'karakter nembus objek', a.id, (hd.object.name || hd.object.parent?.name || '?') + ' y' + gy.toFixed(2));
        else if (gy > (a.y || 0) + 0.06) add(t, sh.id, 'kaki masuk lantai', a.id, 'lantai y' + gy.toFixed(2) + ' kaki y' + (a.y || 0).toFixed(2));
        else if (gy < (a.y || 0) - 0.25) add(t, sh.id, 'karakter melayang', a.id, 'lantai y' + gy.toFixed(2) + ' kaki y' + (a.y || 0).toFixed(2)); } }
    for (let i = 0; i < acts.length; i++) for (let j = i + 1; j < acts.length; j++) { const A = acts[i], B = acts[j]; if (Math.hypot((A.x || 0) - (B.x || 0), (A.z || 0) - (B.z || 0)) < 0.32 && Math.abs((A.y || 0) - (B.y || 0)) < 0.5 && faces.find((f) => f.id === A.id) && faces.find((f) => f.id === B.id)) add(t, sh.id, 'karakter saling tembus', A.id + '+' + B.id, ''); }
    for (const f of faces) for (const f2 of faces) if (f.id < f2.id) { const ox = Math.min(f.box[2], f2.box[2]) - Math.max(f.box[0], f2.box[0]), oy = Math.min(f.box[3], f2.box[3]) - Math.max(f.box[1], f2.box[1]); if (ox > 0.35 * Math.min(f.fw, f2.fw) && oy > 0.35 * Math.min(f.fw, f2.fw) && Math.min(f.fw, f2.fw) > 50) add(t, sh.id, 'muka numpuk muka', f.id + '+' + f2.id, ''); }
    // jumps inside one cut
    const cur = { id: sh.id, cp, acts: Object.fromEntries(acts.map((a) => [a.id, [a.x || 0, a.y || 0, a.z || 0]])) };
    if (prev && prev.id === sh.id) { const dd = cp.distanceTo(prev.cp) * fps / 30, dl = new THREE.Vector3(...st.cam.look).distanceTo(cp); if (dd > Math.max(0.6, dl * 0.12)) add(t, sh.id, 'kamera loncat', '', dd.toFixed(2) + ' m/frame');
      for (const k in cur.acts) if (prev.acts[k]) { const v = Math.hypot(cur.acts[k][0] - prev.acts[k][0], cur.acts[k][2] - prev.acts[k][2]); if (v * fps / 30 > 0.45) add(t, sh.id, 'karakter loncat', k, v.toFixed(2) + ' m/frame'); } }
    prev = cur; if (window.__FACES) window.__FACES.push({ t: +t.toFixed(2), shot: sh.id, sub: sb && sb.map(Math.round), faces: faces.map((f) => [f.id, ...f.box.map(Math.round)]) });
  }
  return out;
};
window.renderAt = (t) => { const sh = shotAt(t), st = stAt(sh, t); if (CAMO) { st.cam = { pos: CAMO.slice(0, 3), look: CAMO.slice(3, 6), fov: CAMO[6] || 50 }; st.mb = 0; } const mb = motionBlur(sh, t, st); renderState(st, Math.round(t * 30), mb); drawOverlay(st, t); return sh.id; };

async function boot() {
  await fonts(); LOGO = await img('assets/logo_kilas.png'); LOG('fonts, logo');
  await preloadTex(); LOG('textures'); LOG('models ' + await loadModels()); const t0 = performance.now();
  // ep-mu: an episode's shot module may bring its own worlds (export async buildSets() -> { name: THREE.Group }); default = the Ujang world
  SETS = SHOTMOD.buildSets ? await SHOTMOD.buildSets() : { bengkel: bengkel() };
  if (SETS.bengkel) { const HP = heldProps(); SETS.bengkel.userData.props = HP; for (const k in HP) SETS.bengkel.add(HP[k]); } LOG('set built in ' + ((performance.now() - t0) / 1000).toFixed(1) + 's');
  for (const k in SETS) { SETS[k].visible = false; scene.add(SETS[k]); }
  hemi = new THREE.HemisphereLight('#ffffff', '#444444', 1); scene.add(hemi);
  fillL = new THREE.DirectionalLight('#ffffff', 0); rimL = new THREE.DirectionalLight('#ffffff', 0); for (const L of [fillL, rimL]) { L.castShadow = false; scene.add(L); scene.add(L.target); }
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
  skyU.sunDir.value.set(...(SETS.bengkel || Object.values(SETS)[0]).userData.sunHome.pos).normalize();
  SHOTS = buildShots(); let t = 0; for (const s of SHOTS) { s.t0 = t; t += s.dur; s.t1 = t; } TOTAL = t;
  window.SHOTS_INFO = SHOTS.map((s) => ({ id: s.id, t0: s.t0, t1: s.t1, ...(s.su !== undefined ? { su: s.su } : {}) }));   // su: where in the cut its storyboard still is taken window.TOTAL_SEC = TOTAL;
  LOG('ready ' + TOTAL.toFixed(2) + 's, ' + SHOTS.length + ' shots'); window.ready = true;
}
boot().catch((e) => { window.err = 'boot: ' + e.message; console.log('ERR ' + e.stack); });
