// Open comparison world, built entirely in three.js (no photographs shown):
// physical sky (three.js Sky), one procedural cumulus layer at ~1.1 km that reads as clouds overhead from the ground
// and as a cloud sea with gaps from above, procedural landscape ground, a Merdeka-square park with trees around Monas.
import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { MONAS, BURJ } from './landmarks.js';

// sun behind-right of the camera row (cameras mostly stand at +z looking toward -z), mid-afternoon height
export const PLAIN_SUN = new THREE.Vector3(0.52, 0.6, 0.6).normalize();
export const CLOUD_Y = 1100;

const NOISE = `
  float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float vn(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(h21(i), h21(i + vec2(1, 0)), u.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), u.x), u.y); }
  float fbm(vec2 p){ float s = 0.0, a = 0.5; mat2 m = mat2(1.6, 1.2, -1.2, 1.6); for (int i = 0; i < 6; i++){ s += a * vn(p); p = m * p; a *= 0.5; } return s; }
`;

function cloudLayer(sun) {
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false,
    uniforms: { uT: { value: 0 }, uSun: { value: sun.clone() }, uCam: { value: new THREE.Vector3() }, uCov: { value: 0.53 }, uBright: { value: 2.2 }, uHaze: { value: new THREE.Color('#b7c6d6') } },
    vertexShader: '#include <common>\n#include <logdepthbuf_pars_vertex>\nvarying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w;\n#include <logdepthbuf_vertex>\n}',
    fragmentShader: `#include <logdepthbuf_pars_fragment>
      uniform float uT, uCov, uBright; uniform vec3 uSun, uCam, uHaze; varying vec3 vW;
      ${NOISE}
      float dens(vec2 p){ vec2 q = p / 900.0 + vec2(uT * 0.004, 0.0); vec2 w = vec2(fbm(q * 0.7 + 3.1), fbm(q * 0.7 + 7.7));
        float n = fbm(q + w * 0.6) * 0.75 + fbm(q * 3.1 + w) * 0.25; return smoothstep(uCov, uCov + 0.17, n); }
      void main(){
        #include <logdepthbuf_fragment>
        float d = dens(vW.xz); if (d < 0.004) discard;
        float dl = dens(vW.xz + normalize(uSun.xz) * 140.0);
        float lit = clamp(0.55 + (d - dl) * 1.6, 0.0, 1.0);
        bool above = uCam.y > vW.y;
        vec3 top = mix(vec3(0.70, 0.74, 0.82), vec3(1.0, 0.985, 0.96), lit);
        vec3 bot = mix(vec3(0.56, 0.60, 0.67), vec3(0.86, 0.88, 0.92), (1.0 - d) * 0.8 + lit * 0.2);
        vec3 col = (above ? top : bot) * uBright;
        float dist = length(vW - uCam); float fade = 1.0 - smoothstep(9000.0, 26000.0, dist);
        col = mix(uHaze * uBright * 0.9, col, smoothstep(26000.0, 6000.0, dist) * 0.7 + 0.3);
        gl_FragColor = vec4(col, d * fade * (above ? 0.97 : 0.92));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(60000, 60000).rotateX(-Math.PI / 2), mat); m.position.y = CLOUD_Y; m.renderOrder = 3;
  return m;
}

function groundMaterial(grass) {
  const gm = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.96, map: grass });
  gm.onBeforeCompile = (sh) => {
    sh.uniforms.uMon = { value: new THREE.Vector2(MONAS.x, MONAS.z) };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWg;').replace('#include <project_vertex>', '#include <project_vertex>\nvWg = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWg; uniform vec2 uMon;\n' + NOISE)
      .replace('#include <map_fragment>', `
        vec2 p = vWg.xz; float dc = length(vWg - cameraPosition);
        // landscape: fields and scrub at 300 m, patches at 40 m, tree clumps; detail from the lawn texture near the camera
        float f1 = fbm(p / 380.0), f2 = fbm(p / 45.0 + 9.0), f3 = fbm(p / 11.0 + 3.0);
        vec3 lawn = vec3(0.23, 0.33, 0.11), dry = vec3(0.40, 0.38, 0.2), dark = vec3(0.10, 0.17, 0.07);
        vec3 col = mix(lawn, dry, smoothstep(0.45, 0.7, f1) * 0.7);
        col = mix(col, lawn * 1.15, smoothstep(0.4, 0.65, f2) * 0.4);
        col = mix(col, dark, smoothstep(0.6, 0.72, fbm(p / 28.0 + 21.0)) * 0.85);
        col *= 0.85 + 0.3 * f3;
        vec3 tx = texture2D(map, p * 0.45).rgb; float near = 1.0 - smoothstep(25.0, 120.0, dc);
        col = mix(col, col * tx * 2.3, near * 0.8);
        // Merdeka square (Monas park): mown lawn, paved plaza 160 m, eight 12 m paths, ring road at the park edge
        vec2 m = p - uMon; vec2 am = abs(m); float sq = max(am.x, am.y);
        if (sq < 400.0) { col = mix(col, vec3(0.2, 0.32, 0.1) * (0.9 + 0.2 * f3), 0.75);
          float tr = smoothstep(0.52, 0.64, fbm(p / 14.0 + 5.0)) * step(95.0, sq); col = mix(col, vec3(0.08, 0.14, 0.05) * (0.8 + 0.4 * fbm(p / 2.5)), tr * 0.6);
          float paved = 1.0 - step(80.0, sq);
          float ang = atan(m.y, m.x); float r = length(m); float sect = abs(fract(ang / 0.7853982 + 0.5) - 0.5) * 0.7853982 * r;
          paved = max(paved, (1.0 - step(6.0, sect)) * step(80.0, r));
          col = mix(col, vec3(0.6, 0.58, 0.55) * (0.92 + 0.1 * f3), paved); }
        float edge = abs(sq - 418.0); col = mix(col, vec3(0.2, 0.2, 0.21), 1.0 - step(14.0, edge));
        diffuseColor.rgb = col * 0.55;`);
  };
  return gm;
}

function trees(rnd) { // Merdeka-square trees: trunk + clustered canopy, instanced
  const canopy = new THREE.IcosahedronGeometry(1, 2); const p = canopy.attributes.position;
  for (let i = 0; i < p.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(p, i); const k = 1 + 0.22 * Math.sin(v.x * 5.1 + v.y * 3.3) * Math.cos(v.z * 4.7); v.multiplyScalar(k); v.y *= 0.72; p.setXYZ(i, v.x, v.y, v.z); }
  canopy.computeVertexNormals();
  const cm = new THREE.MeshStandardMaterial({ color: '#2f4a1c', roughness: 0.9, flatShading: false });
  const tm = new THREE.MeshStandardMaterial({ color: '#4a3b2c', roughness: 0.9 });
  const N = 520, C = new THREE.InstancedMesh(canopy, cm, N), T = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.25, 0.4, 1, 6).translate(0, 0.5, 0), tm, N);
  C.castShadow = C.receiveShadow = T.castShadow = true;
  const o = new THREE.Object3D(), col = new THREE.Color(); let n = 0;
  while (n < N) {
    const x = (rnd() * 2 - 1) * 390, z = (rnd() * 2 - 1) * 390, r = Math.hypot(x, z), sq = Math.max(Math.abs(x), Math.abs(z));
    if (sq < 95) continue; const wx = MONAS.x + x, wz = MONAS.z + z; if (Math.abs(wz) < 45 && wx > -40 && wx < 200) continue; if (Math.hypot(wx - BURJ.x, wz - BURJ.z) < 110) continue; const ang = Math.atan2(z, x); const sect = Math.abs(((ang / 0.7853982 + 0.5) % 1 + 1) % 1 - 0.5) * 0.7853982 * r; if (sect < 11) continue;
    const s = 5 + rnd() * 4, h = 4 + rnd() * 5;
    o.position.set(MONAS.x + x, h, MONAS.z + z); o.scale.set(s, s, s); o.rotation.y = rnd() * 6.28; o.updateMatrix(); C.setMatrixAt(n, o.matrix);
    col.setHSL(0.24 + rnd() * 0.06, 0.45, 0.6 + rnd() * 0.35); C.setColorAt(n, col);
    o.position.y = 0; o.scale.set(1, h + 1, 1); o.updateMatrix(); T.setMatrixAt(n, o.matrix); n++;
  }
  return [C, T];
}

export async function buildPlain(scene, renderer) {
  const G = new THREE.Group(); G.visible = false; scene.add(G);
  const sky = new Sky(); sky.scale.setScalar(400000); const u = sky.material.uniforms;
  u.turbidity.value = 3.2; u.rayleigh.value = 1.1; u.mieCoefficient.value = 0.004; u.mieDirectionalG.value = 0.8; u.sunPosition.value.copy(PLAIN_SUN).multiplyScalar(1000);
  u.cloudCoverage.value = 0.22; u.cloudDensity.value = 0.3; u.cloudElevation.value = 0.65;
  sky.material.depthWrite = false; sky.renderOrder = -10; G.add(sky);
  const envScene = new THREE.Scene(); const sky2 = new Sky(); sky2.scale.setScalar(1000);
  for (const k of ['turbidity', 'rayleigh', 'mieCoefficient', 'mieDirectionalG', 'cloudCoverage', 'cloudDensity', 'cloudElevation']) sky2.material.uniforms[k].value = u[k].value;
  sky2.material.uniforms.sunPosition.value.copy(PLAIN_SUN).multiplyScalar(1000); envScene.add(sky2);
  const g2 = new THREE.Mesh(new THREE.CircleGeometry(900, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#3d4a2a' })); g2.position.y = -5; envScene.add(g2);
  const env = new THREE.PMREMGenerator(renderer).fromScene(envScene, 0.02).texture;
  const gt = await new THREE.TextureLoader().loadAsync('assets/env/grass.jpg'); gt.colorSpace = THREE.SRGBColorSpace; gt.wrapS = gt.wrapT = THREE.RepeatWrapping; gt.anisotropy = 16;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(80000, 80000).rotateX(-Math.PI / 2), groundMaterial(gt)); ground.receiveShadow = true; G.add(ground);
  let s = 77; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const clouds = cloudLayer(PLAIN_SUN); G.add(clouds);
  const fog = new THREE.FogExp2('#9fb2c6', 0.00007);
  const P = { group: G, env, fog, clouds };
  P.update = (t, cam) => { clouds.material.uniforms.uT.value = t; clouds.material.uniforms.uCov.value = THREE.MathUtils.lerp(0.54, 0.43, THREE.MathUtils.smoothstep(cam.position.y, CLOUD_Y - 150, CLOUD_Y + 250)); clouds.material.uniforms.uCam.value.copy(cam.position); };
  return P;
}
