// Real environment: Poly Haven "stadium_01" (CC0), a 360-degree photograph of a football stadium near sunset.
// The lower half of the photo is projected onto a flat ground, so the stacks stand on the real pitch under the real light.
import * as THREE from 'three';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { GroundedSkybox } from 'three/addons/objects/GroundedSkybox.js';

export const CAPTURE_H = 1.6, SKY_R = 140, ROT = Math.PI / 2;
const SUN_U = 0.352, SUN_EL = THREE.MathUtils.degToRad(15.1);
const a0 = 2 * Math.PI * SUN_U;
export const SUN_DIR = new THREE.Vector3(-Math.cos(a0) * Math.cos(SUN_EL), Math.sin(SUN_EL), -Math.sin(a0) * Math.cos(SUN_EL)).applyAxisAngle(new THREE.Vector3(0, 1, 0), ROT).normalize();

export async function buildStage(scene, renderer) {
  const hdr = await new HDRLoader().loadAsync('assets/env/stadium_01_2k.hdr'); hdr.mapping = THREE.EquirectangularReflectionMapping;
  scene.environment = hdr; scene.environmentRotation.set(0, ROT, 0); scene.environmentIntensity = 0.85;
  const jpg = await new THREE.TextureLoader().loadAsync('assets/env/stadium_01_8k.jpg'); jpg.colorSpace = THREE.SRGBColorSpace; jpg.anisotropy = 16; jpg.wrapS = THREE.RepeatWrapping;
  const sky = new GroundedSkybox(jpg, CAPTURE_H, SKY_R, 192); sky.position.y = CAPTURE_H; sky.rotation.y = ROT; sky.renderOrder = -10;
  // the photo is already tone-mapped; undo the renderer's Reinhard curve here so the final picture shows the photo as it is
  sky.material = new THREE.ShaderMaterial({ uniforms: { map: { value: jpg }, uExp: { value: 1 } }, depthWrite: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform sampler2D map; uniform float uExp; varying vec2 vUv; void main(){ vec3 c = min(texture2D(map, vUv).rgb, vec3(0.985)); gl_FragColor = vec4(c / (1.0 - c) / uExp, 1.0); }' });
  scene.add(sky);
  // near ground: a real scanned lawn texture (ambientCG Grass005, CC0), tinted to the pitch's own colour and faded out, because the panorama is soft straight under the camera
  const gt = await new THREE.TextureLoader().loadAsync('assets/env/grass.jpg'); gt.colorSpace = THREE.SRGBColorSpace; gt.wrapS = gt.wrapT = THREE.RepeatWrapping; gt.anisotropy = 16;
  const patch = new THREE.Mesh(new THREE.CircleGeometry(14, 96).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { map: { value: gt }, uExp: { value: 1 }, uTint: { value: new THREE.Vector3(0.62, 0.9, 0.62) } },
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform sampler2D map; uniform float uExp; uniform vec3 uTint; varying vec3 vP;
      void main(){ vec3 a = texture2D(map, vP.xz * 0.55).rgb; vec3 b = texture2D(map, vP.xz * 0.061 + 0.37).rgb; float lum = dot(b, vec3(0.33));
        vec3 c = a * uTint * (0.78 + 1.1 * lum); c = min(c, vec3(0.97));
        float r = length(vP.xz); float al = 1.0 - smoothstep(5.0, 13.0, r);
        gl_FragColor = vec4(c / (1.0 - c) / uExp, al); }` }));
  patch.position.y = 0.0015; patch.renderOrder = -8; scene.add(patch);
  const sun = new THREE.DirectionalLight('#ffd9a8', 1.9); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); scene.add(sun, sun.target);
  const catcher = new THREE.Mesh(new THREE.PlaneGeometry(600, 600).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: 0.42, depthWrite: false })); catcher.position.y = 0.003; catcher.receiveShadow = true; catcher.renderOrder = -5; scene.add(catcher);
  const S = { sky, sun, catcher, patch };
  S.setExposure = (e) => { sky.material.uniforms.uExp.value = e; patch.material.uniforms.uExp.value = e; };
  S.sunDir = SUN_DIR.clone();
  S.fitShadow = (center, radius) => { sun.target.position.copy(center); sun.position.copy(center).addScaledVector(S.sunDir, radius * 4 + 5);
    const c = sun.shadow.camera; c.left = -radius; c.right = radius; c.top = radius; c.bottom = -radius; c.near = 0.1; c.far = radius * 8 + 10; c.updateProjectionMatrix(); sun.shadow.normalBias = radius * 0.0006; sun.shadow.bias = -0.00005; };
  return S;
}
