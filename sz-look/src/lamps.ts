// sz-look R2: street lamps for night shots. Post + glowing lantern (HDR, bloom) + a warm light pool on the ground
// (additive decal, the "window light pools" of the reference) + a short-range point light so nearby cards warm up.
import * as THREE from "three";
import { NOINK } from "./bridge/ink";
import { D0 } from "./bridge/story";

const poolTex = (() => {
  const c = document.createElement("canvas"); c.width = c.height = 256;
  const g = c.getContext("2d")!, r = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  r.addColorStop(0, "rgba(255,190,110,0.85)"); r.addColorStop(0.35, "rgba(255,160,80,0.45)"); r.addColorStop(1, "rgba(255,140,60,0)");
  g.fillStyle = r; g.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
})();

const SPOTS: [number, number][] = [[-11, -29.4], [0.8, -29.4], [9.5, -29.4], [-8, 29.4], [6, 29.4], [64, -71.5], [76.5, -80.5]];

export class Lamps {
  readonly root = new THREE.Group();
  private lights: THREE.PointLight[] = [];
  constructor() {
    const postM = new THREE.MeshLambertMaterial({ color: "#2a2f3a" });
    const glassM = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 2.1, 1.1), toneMapped: false });
    const poolM = new THREE.MeshBasicMaterial({ map: poolTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
    for (const [x, z] of SPOTS) {
      const g = new THREE.Group(); g.position.set(x, D0, z);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 3.2, 10), postM); post.position.y = 1.6; g.add(post);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.25, 4), postM); cap.position.y = 3.62; cap.rotation.y = Math.PI / 4; g.add(cap);
      const glass = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.38, 0.3), glassM); glass.position.y = 3.3; g.add(glass);
      const pool = new THREE.Mesh(new THREE.PlaneGeometry(7, 7), poolM); pool.rotation.x = -Math.PI / 2; pool.position.y = 0.03; pool.layers.set(NOINK); g.add(pool);
      const L = new THREE.PointLight("#ffb36b", 0, 9, 2); L.position.y = 3.1; g.add(L); this.lights.push(L);
      this.root.add(g);
    }
  }
  set(night: boolean) {
    this.root.visible = night;
    for (const l of this.lights) l.intensity = night ? 28 : 0;
  }
}
