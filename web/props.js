// Real scanned props (Poly Haven, CC0). Loaded if present; the film still renders without them.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { byKey } from './stacks.js';
export async function loadProps(scene) {
  const P = { ball: null };
  try {
    const g = await new GLTFLoader().loadAsync('assets/models/football/football.gltf'); const m = g.scene;
    const box = new THREE.Box3().setFromObject(m), size = box.getSize(new THREE.Vector3()); const s = 0.22 / Math.max(size.x, size.y, size.z); m.scale.setScalar(s);
    const b2 = new THREE.Box3().setFromObject(m); m.position.set(byKey['1961'].x + 0.55 - (b2.min.x + b2.max.x) / 2, -b2.min.y + 0.0, 0.3 - (b2.min.z + b2.max.z) / 2);
    m.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); m.visible = false; scene.add(m); P.ball = m;
  } catch (e) { console.log('T: no ball model (' + String(e).slice(0, 60) + ')'); }
  P.setVisible = (sw) => { if (P.ball) P.ball.visible = sw('ball'); };
  return P;
}
