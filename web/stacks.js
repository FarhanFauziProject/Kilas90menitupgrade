// Stacks of brass pieces: 1 piece = £1,000, 1 cm thick. Every 10th piece is dark gunmetal (the ruler).
import * as THREE from 'three';
import { canvas, texFrom, hash, rng } from './util.js';

export const UNIT_H = 0.01, COIN_H = 0.0093, R = 0.20, PLINTH_H = 0.12, PL = 0.8, BASE_Y = PLINTH_H;
export const STACKS = [
  { key: '1905', x: -2.4, n: 1, fee: '£1.000', player: 'Alf Common', from: 'sunderland', to: 'middlesbrough', height: '1 cm' },
  { key: '1928', x: -0.8, n: 11, fee: '£10.890', player: 'David Jack', from: 'bolton', to: 'arsenal', height: '10,9 cm' },
  { key: '1961', x: 0.8, n: 152, fee: '£152.000', player: 'Luis Suárez (Spanyol)', from: 'barcelona', to: 'inter', height: '1,52 m' },
  { key: '1973', x: 2.4, n: 922, fee: '£922.000', player: 'Johan Cruyff', from: 'ajax', to: 'barcelona', height: '9,22 m' },
  { key: '1984', x: 4.4, n: 5000, fee: '£5 juta', player: 'Diego Maradona', from: 'barcelona', to: 'napoli', height: '50 m' },
  { key: '1999', x: 6.0, n: 32000, fee: '£32 juta', player: 'Christian Vieri', from: 'lazio', to: 'inter', height: '320 m' },
  { key: '2009', x: 7.6, n: 80000, fee: '£80 juta', player: 'Cristiano Ronaldo', from: 'manutd', to: 'realmadrid', height: '800 m' },
  { key: '2017', x: 9.2, n: 200000, fee: '€222 juta', fee2: '£200 juta', player: 'Neymar', from: 'barcelona', to: 'psg', height: '2.000 m' },
];
export const byKey = Object.fromEntries(STACKS.map((s) => [s.key, s]));
export const topY = (n) => BASE_Y + n * UNIT_H;

export const GHOST_X = (k) => 30 + k * 26;
export const SHARED_PIX = { value: 0.001 };
const SMALL_MAX = 1200, K_TOP = 70, F_FALL = 48;

function knurlNormal() {
  const c = canvas(2048, 8), g = c.getContext('2d'), id = g.createImageData(2048, 8);
  for (let x = 0; x < 2048; x++) { const a = (x / 2048) * 6.2832 * 160; const nx = Math.sin(a) * 0.55; const nz = Math.sqrt(1 - nx * nx);
    for (let y = 0; y < 8; y++) { const k = (y * 2048 + x) * 4; id.data[k] = (nx * 0.5 + 0.5) * 255; id.data[k + 1] = 128; id.data[k + 2] = nz * 255; id.data[k + 3] = 255; } }
  g.putImageData(id, 0, 0); const t = texFrom(c, { srgb: false }); t.wrapS = THREE.RepeatWrapping; return t;
}
function faceMaps() { // engraved top face: colour + roughness
  const S = 1024, c = canvas(S, S), g = c.getContext('2d'), rr = canvas(S, S), gr = rr.getContext('2d');
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, S, S); gr.fillStyle = '#5a5a5a'; gr.fillRect(0, 0, S, S);
  const ring = (rad, w, col, rough) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.arc(S / 2, S / 2, rad, 0, 6.2832); g.stroke(); gr.strokeStyle = rough; gr.lineWidth = w; gr.beginPath(); gr.arc(S / 2, S / 2, rad, 0, 6.2832); gr.stroke(); };
  ring(S * 0.47, 10, '#9a8a6a', '#a0a0a0'); ring(S * 0.43, 3, '#a89676', '#909090');
  for (let i = 0; i < 120; i++) { const a = (i / 120) * 6.2832; g.strokeStyle = '#b5a27f'; g.lineWidth = 3; g.beginPath(); g.moveTo(S / 2 + Math.cos(a) * S * 0.435, S / 2 + Math.sin(a) * S * 0.435); g.lineTo(S / 2 + Math.cos(a) * S * 0.455, S / 2 + Math.sin(a) * S * 0.455); g.stroke(); }
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#8f7e5f'; g.font = '700 230px Anton'; g.fillText('£1.000', S / 2, S / 2 + 10);
  gr.fillStyle = '#b0b0b0'; gr.font = '700 230px Anton'; gr.textAlign = 'center'; gr.textBaseline = 'middle'; gr.fillText('£1.000', S / 2, S / 2 + 10);
  g.fillStyle = '#9d8c6c'; g.font = '700 46px JBM'; g.fillText('1 KEPING', S / 2, S / 2 + 190);
  return { map: texFrom(c, { aniso: 16 }), rough: texFrom(rr, { srgb: false, aniso: 16 }) };
}

function bandMaterial(baseHex, rulerHex) { // column shader: per-piece bands, ruler every 10th, knurled edge
  const m = new THREE.MeshStandardMaterial({ color: baseHex, metalness: 1, roughness: 0.3, envMapIntensity: 1.0 });
  m.userData.uHeight = { value: 1 }; m.userData.uPix = SHARED_PIX;
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uHeight = m.userData.uHeight; sh.uniforms.uPix = m.userData.uPix; sh.uniforms.uRuler = { value: new THREE.Color(rulerHex) };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uHeight; uniform float uPix; varying float vH; varying float vAng; varying vec3 vTanV;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        { vec4 ax = modelViewMatrix * vec4(0.0, position.y, 0.0, 1.0); float wpx = uPix * max(-ax.z, 0.0); float rr = length(position.xz);
          transformed.xz *= max(1.0, (7.0 * wpx) / max(rr, 1e-4)); }`)
      .replace('#include <project_vertex>', `#include <project_vertex>
        vH = position.y * uHeight; vAng = atan(position.z, position.x);
        vTanV = normalize(normalMatrix * normalize(vec3(-position.z, 0.0, position.x)));`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
        uniform vec3 uRuler; varying float vH; varying float vAng; varying vec3 vTanV;
        float h11(float p){ p = fract(p * 0.1031); p *= p + 33.33; p *= p + p; return fract(p); }`)
      .replace('#include <map_fragment>', `#include <map_fragment>
        float ci = floor(vH / ${UNIT_H.toFixed(4)}); float fr = fract(vH / ${UNIT_H.toFixed(4)});
        float hv = h11(ci + 17.0);
        float isR = step(8.5, mod(ci, 10.0));
        float fw = fwidth(vH / ${UNIT_H.toFixed(4)});
        float aa = clamp(1.0 - (fw - 0.25) * 1.2, 0.0, 1.0);
        vec3 brass = diffuseColor.rgb; vec3 rul = uRuler;
        vec3 piece = mix(brass, rul, isR) * (0.93 + 0.14 * hv);
        vec3 avg = mix(brass, rul, 0.1);
        float gap = smoothstep(0.0, 0.05, fr) * smoothstep(1.0, 0.93, fr);
        diffuseColor.rgb = mix(avg, piece * mix(0.25, 1.0, gap), aa);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance += mix(brass, rul, 0.1) * 0.55 * (1.0 - aa);`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = mix(0.34, mix(0.33, 0.6, isR) * mix(1.6, 1.0, gap), aa);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        float kn = sin(vAng * 160.0) * 0.5 * aa * clamp(1.0 - fwidth(vAng * 160.0) * 0.5, 0.0, 1.0);
        normal = normalize(normal + vTanV * kn);`);
  };
  return m;
}

// eases and their inverse (by bisection)
const easeOutCubic = (x) => 1 - (1 - x) ** 3, easeInOut = (x) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);
const invert = (f, y) => { let a = 0, b = 1; for (let i = 0; i < 32; i++) { const m = (a + b) / 2; if (f(m) < y) a = m; else b = m; } return (a + b) / 2; };
const eOutQuint = (x) => 1 - (1 - x) ** 5;

export class Stacks {
  constructor(scene) {
    this.scene = scene; this.items = [];
    const face = faceMaps(), knurl = knurlNormal();
    const side = new THREE.MeshStandardMaterial({ color: '#d19a3a', metalness: 1, roughness: 0.3, normalMap: knurl, normalScale: new THREE.Vector2(0.6, 0.6) });
    const top = new THREE.MeshStandardMaterial({ color: '#d19a3a', metalness: 1, roughness: 1, map: face.map, roughnessMap: face.rough });
    const sideR = new THREE.MeshStandardMaterial({ color: '#5d554c', metalness: 1, roughness: 0.38, normalMap: knurl, normalScale: new THREE.Vector2(0.6, 0.6) });
    const topR = new THREE.MeshStandardMaterial({ color: '#5d554c', metalness: 1, roughness: 1, map: face.map, roughnessMap: face.rough });
    knurl.repeat.set(1, 1);
    const coinGeo = new THREE.CylinderGeometry(R, R, COIN_H, 96, 1);
    this.mats = { side, top, sideR, topR };
    const stoneC = (() => { const c = canvas(512, 512), g = c.getContext('2d'), r = rng(8); g.fillStyle = '#1e1a16'; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 14000; i++) { const v = 26 + r() * 40; g.fillStyle = `rgba(${v + 6},${v + 5},${v},0.55)`; g.fillRect(r() * 512, r() * 512, 1 + r(), 1 + r()); } return c; })();
    const stone = new THREE.MeshStandardMaterial({ map: texFrom(stoneC), roughness: 0.62, metalness: 0.0 });

    for (const s of STACKS) {
      const it = { s, grp: new THREE.Group() }; it.grp.position.set(s.x, 0, 0); this.scene.add(it.grp);
      // plinth: top with brass inlay ring + ticks, front face with the engraved year
      const topC = canvas(1024, 1024), tg = topC.getContext('2d'); tg.drawImage(stoneC, 0, 0, 1024, 1024);
      tg.strokeStyle = '#c9a65c'; tg.lineWidth = 7; tg.beginPath(); tg.arc(512, 512, 512 * ((R + 0.035) / (PL / 2)), 0, 6.2832); tg.stroke();
      for (let i = 0; i < 40; i++) { const a = (i / 40) * 6.2832, r0 = 512 * ((R + 0.055) / (PL / 2)), r1 = 512 * ((i % 10 ? R + 0.075 : R + 0.11) / (PL / 2)); tg.lineWidth = i % 10 ? 3 : 6; tg.beginPath(); tg.moveTo(512 + Math.cos(a) * r0, 512 + Math.sin(a) * r0); tg.lineTo(512 + Math.cos(a) * r1, 512 + Math.sin(a) * r1); tg.stroke(); }
      const frontC = canvas(2048, Math.round(2048 * PLINTH_H / PL)), fg = frontC.getContext('2d'); fg.drawImage(stoneC, 0, 0, 2048, frontC.height);
      fg.font = `700 ${Math.round(frontC.height * 0.62)}px JBM`; fg.textAlign = 'center'; fg.textBaseline = 'middle';
      fg.fillStyle = 'rgba(0,0,0,0.65)'; fg.fillText(s.key, 1024 + 3, frontC.height * 0.53 + 4); fg.fillStyle = '#cfab60'; fg.fillText(s.key, 1024, frontC.height * 0.52);
      const topMat = new THREE.MeshStandardMaterial({ map: texFrom(topC, { aniso: 16 }), roughness: 0.55, metalness: 0.15 });
      const frontMat = new THREE.MeshStandardMaterial({ map: texFrom(frontC, { aniso: 16 }), roughness: 0.6, metalness: 0.1 });
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(PL, PLINTH_H, PL).translate(0, PLINTH_H / 2, 0), [stone, stone, topMat, stone, frontMat, stone]);
      plinth.castShadow = plinth.receiveShadow = true; it.grp.add(plinth);

      const cap = s.n <= SMALL_MAX ? s.n + 2 : K_TOP + F_FALL + 2;
      it.brass = new THREE.InstancedMesh(coinGeo, [side, top, top], cap); it.ruler = new THREE.InstancedMesh(coinGeo, [sideR, topR, topR], Math.ceil(cap / 10) + 8);
      for (const m of [it.brass, it.ruler]) { m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(m.instanceMatrix.count * 3).fill(1), 3); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.count = 0; it.grp.add(m); }
      if (s.n > SMALL_MAX) {
        it.colMat = bandMaterial('#d19a3a', '#5d554c');
        it.col = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 1, 128, 1, true).translate(0, 0.5, 0), it.colMat);
        it.col.position.y = BASE_Y; it.col.castShadow = it.col.receiveShadow = true; it.col.visible = false; it.grp.add(it.col);
      }
      this.items.push(it);
    }
    // the 1997 mark on the 1999 tower (Ronaldo, £19.5m -> 195 m)
    const red = new THREE.MeshBasicMaterial({ color: '#ff3b2f', transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false });
    const redRing = new THREE.MeshStandardMaterial({ color: '#e4372b', emissive: '#a0180f', roughness: 0.4 });
    this.fa = new THREE.Group(); this.fa.position.set(byKey['1905'].x, BASE_Y + 0.0035, 0);
    { const d = new THREE.Mesh(new THREE.RingGeometry(0.0, R + 0.12, 96).rotateX(-Math.PI / 2), red); this.fa.add(d); const t = new THREE.Mesh(new THREE.TorusGeometry(R + 0.12, 0.004, 8, 96).rotateX(Math.PI / 2), redRing); this.fa.add(t); }
    this.fa.visible = false; scene.add(this.fa);
    this.old = new THREE.Group(); this.old.position.set(byKey['1905'].x, BASE_Y + 0.0052, 0);
    { const wm = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false }); const d = new THREE.Mesh(new THREE.RingGeometry(R + 0.004, R + 0.1, 96).rotateX(-Math.PI / 2), wm); this.old.add(d);
      const t = new THREE.Mesh(new THREE.TorusGeometry(R + 0.1, 0.0035, 8, 96).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffffff' })); this.old.add(t); }
    this.old.visible = false; scene.add(this.old);
    this.clegg = new THREE.Group(); this.clegg.position.set(byKey['1928'].x, BASE_Y + 10 * UNIT_H, 0);
    { const d = new THREE.Mesh(new THREE.RingGeometry(R + 0.005, R + 0.14, 96).rotateX(-Math.PI / 2), red); this.clegg.add(d); const t = new THREE.Mesh(new THREE.TorusGeometry(R + 0.14, 0.004, 8, 96).rotateX(Math.PI / 2), redRing); this.clegg.add(t); }
    this.clegg.visible = false; scene.add(this.clegg);
    this.ghosts = new THREE.Group(); const gm = bandMaterial('#cfd6dc', '#8b949c');
    for (let k = 0; k < 6; k++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 1, 32, 1).translate(0, 0.5, 0), gm); c.scale.y = 900; c.position.y = BASE_Y; gm.userData.uHeight.value = 900; c.position.x = GHOST_X(k); this.ghosts.add(c); }
    const band = new THREE.Mesh(new THREE.BoxGeometry(GHOST_X(5) - GHOST_X(0) + 30, 2.4, 2.4), new THREE.MeshBasicMaterial({ color: '#ff3b2f', fog: false })); band.position.set((GHOST_X(0) + GHOST_X(5)) / 2, 900 + BASE_Y, 0); this.ghosts.add(band);
    this.ghosts.visible = false; scene.add(this.ghosts);
    this.mark = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.14, 16, 96).rotateX(Math.PI / 2), redRing);
    this.mark.position.set(byKey['1999'].x, BASE_Y + 19500 * UNIT_H, 0); this.mark.visible = false; scene.add(this.mark);
    this._m = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._e = new THREE.Euler(); this._c = new THREE.Color(); this._v = new THREE.Vector3(); this._sc = new THREE.Vector3(1, 1, 1);
  }

  // plan: { key: {t0, t1, mode:'drop'|'feed'|'rocket'} } in seconds; override: { key: count } (for flash-forward shots)
  setPlan(plan) { this.plan = plan; }
  count(key, t) {
    const p = this.plan[key], n = byKey[key].n; if (!p) return 0;
    if (t <= p.t0) return 0; if (t >= p.t1) return n;
    const u = (t - p.t0) / (p.t1 - p.t0); return n * (p.mode === 'rocket' || n > 3000 ? easeInOut(u) : easeOutCubic(u));
  }
  landTime(key, i) { const p = this.plan[key], n = byKey[key].n; const f = p.mode === 'rocket' || n > 3000 ? easeInOut : easeOutCubic; return p.t0 + invert(f, (i + 1) / n) * (p.t1 - p.t0); }
  height(key, t, override) { const c = override && key in override ? override[key] : this.count(key, t); return Math.floor(c) * UNIT_H; }

  update(t, override) {
    const m = this._m, q = this._q, e = this._e, col = this._c, v = this._v, sc = this._sc;
    for (const it of this.items) {
      const s = it.s, n = s.n;
      const ov = override && s.key in override; const cf = ov ? override[s.key] : this.count(s.key, t); const landed = Math.min(n, Math.floor(cf + 1e-6));
      let nb = 0, nr = 0;
      const put = (i, yOff, yawOff, scale = 1) => {
        const jx = (hash(i, 1) - 0.5) * 0.006, jz = (hash(i, 2) - 0.5) * 0.006, yaw = hash(i, 3) * 6.2832 + yawOff;
        if (s.key === '1905' && i === 0) { e.set(0, Math.PI * 0.5 - 0.15 + yawOff, 0); v.set(0, BASE_Y + COIN_H / 2 + yOff, 0); } else { e.set(0, yaw, 0); v.set(jx, BASE_Y + i * UNIT_H + COIN_H / 2 + yOff, jz); }
        q.setFromEuler(e); sc.set(scale, 1, scale); m.compose(v, q, sc);
        const isR = i % 10 === 9; const k = 0.93 + 0.14 * hash(i, 4); col.setRGB(k, k, k);
        if (isR) { it.ruler.setMatrixAt(nr, m); it.ruler.setColorAt(nr, col); nr++; } else { it.brass.setMatrixAt(nb, m); it.brass.setColorAt(nb, col); nb++; }
      };
      const p = this.plan[s.key];
      const i0 = n <= SMALL_MAX ? 0 : Math.max(0, landed - K_TOP);
      for (let i = i0; i < landed; i++) put(i, 0, 0);
      // pieces in the air
      if (!ov && p && landed < n && t > p.t0 - 0.6) {
        const rate = n / Math.max(0.05, p.t1 - p.t0);
        if (p.mode === 'drop') { // single heavy piece: gravity fall + one damped bounce
          const tl = this.landTime(s.key, landed), fallT = 0.42, h0 = 0.75;
          const dt = tl - t; if (dt < fallT) { const y = h0 * (dt / fallT) ** 2; put(landed, Math.max(0, y), dt * 1.5); }
        } else if (rate * 0.25 < F_FALL) { // feed: each piece drops a few cm with a quintic ease-out and an unwinding yaw
          const D = THREE.MathUtils.clamp(14 / rate, 0.1, 0.32), drop = n < 200 ? 0.22 : 0.4;
          for (let i = landed; i < Math.min(n, landed + F_FALL); i++) { const tl = this.landTime(s.key, i); const a = (tl - t) / D; if (a >= 1) break; const pr = eOutQuint(1 - a); put(i, drop * (1 - pr), (1 - pr) * 1.4); }
        } else { // stream: too many per frame to time one by one; show a falling column above the top
          const drop = Math.min(6, 0.5 + rate * 0.00006);
          for (let j = 0; j < F_FALL; j++) { const i = landed + j; if (i >= n) break; const f = j / F_FALL; put(i, drop * f * f * 3, f * 2.0); }
        }
      }
      // after a 1905 landing: tiny settle bounce
      if (!ov && s.key === '1905' && p && t > p.t1 && t < p.t1 + 0.35) { const a = (t - p.t1) / 0.35; const y = Math.sin(a * Math.PI) * 0.012 * (1 - a); it.brass.getMatrixAt(0, m); m.decompose(v, q, sc); v.y += y; m.compose(v, q, sc); it.brass.setMatrixAt(0, m); }
      it.brass.count = nb; it.ruler.count = nr; it.brass.instanceMatrix.needsUpdate = it.ruler.instanceMatrix.needsUpdate = true;
      if (it.brass.instanceColor) it.brass.instanceColor.needsUpdate = true; if (it.ruler.instanceColor) it.ruler.instanceColor.needsUpdate = true;
      if (it.col) { const ch = i0 * UNIT_H; it.col.visible = ch > 0; it.col.scale.y = Math.max(ch, 1e-4); it.colMat.userData.uHeight.value = Math.max(ch, 1e-4); }
      if (s.key === '1999') this.mark.visible = landed >= 19500 && !(override && override.__hideMark);
    }
  }
}
