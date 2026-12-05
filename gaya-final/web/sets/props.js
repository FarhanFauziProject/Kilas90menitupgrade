// Callout props: oversized 3D objects that float in front of the camera for one beat (Segment Zero's "giant pocket watch" move).
import * as THREE from '../lib/three.module.js';
import { canvasTex, redraw } from './util.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

// stopwatch counting minutes: chrome case, crown + loop, two pushers, cream face 0-60 with "10" in red,
// red sector that fills as the hand sweeps. update({d, r, u, s, min, yaw, pitch, roll}, camera)
export function stopwatch() {
  const G = new THREE.Group(); G.name = 'watch'; G.visible = false;
  const chrome = new THREE.MeshStandardMaterial({ color: '#dfe4ea', metalness: 0.9, roughness: 0.24 });
  const dark = new THREE.MeshStandardMaterial({ color: '#2b2c33', roughness: 0.5 });
  const add = (geo, m, x = 0, y = 0, z = 0) => { const me = new THREE.Mesh(geo, m); me.position.set(x, y, z); me.castShadow = false; me.receiveShadow = false; G.add(me); return me; };
  const R = 0.3;
  add(new THREE.CylinderGeometry(R, R, 0.09, 72).rotateX(Math.PI / 2), chrome);
  add(new THREE.TorusGeometry(R - 0.012, 0.026, 18, 72), chrome, 0, 0, 0.045);
  add(new THREE.CylinderGeometry(0.04, 0.04, 0.07, 20), chrome, 0, R + 0.03, 0);
  add(new THREE.CylinderGeometry(0.068, 0.068, 0.07, 28), chrome, 0, R + 0.09, 0);
  add(new THREE.TorusGeometry(0.075, 0.018, 12, 36), chrome, 0, R + 0.19, 0);
  for (const s of [-1, 1]) { const a = s * 0.75; const p = add(new THREE.CylinderGeometry(0.028, 0.028, 0.07, 16), chrome, Math.sin(a) * (R + 0.03), Math.cos(a) * (R + 0.03), 0); p.rotation.z = -a; }

  let minNow = -1;
  const drawFace = (g, w, h) => {
    const cx = w / 2, cy = h / 2, r = w * 0.5;
    const gr = g.createRadialGradient(cx, cy * 0.8, r * 0.1, cx, cy, r); gr.addColorStop(0, '#fffdf7'); gr.addColorStop(1, '#ede3cf');
    g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill();
    if (minNow > 0.01) { g.fillStyle = 'rgba(255,96,80,.5)'; g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, r * 0.93, -Math.PI / 2, -Math.PI / 2 + (minNow / 60) * Math.PI * 2); g.closePath(); g.fill(); }
    g.lineCap = 'round';
    for (let i = 0; i < 60; i++) { const a = (i / 60) * Math.PI * 2 - Math.PI / 2, major = i % 5 === 0, r0 = r * (major ? 0.79 : 0.86), r1 = r * 0.93;
      g.strokeStyle = '#2b2c33'; g.lineWidth = major ? 13 : 5; g.beginPath(); g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); g.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); g.stroke(); }
    g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let i = 1; i <= 12; i++) { const v = i * 5, a = (i / 12) * Math.PI * 2 - Math.PI / 2, rr = r * 0.63, hot = v === 10;
      g.font = `900 ${hot ? 128 : 92}px Montserrat`; g.lineJoin = 'round';
      if (hot) { g.lineWidth = 14; g.strokeStyle = '#fffdf7'; g.strokeText(String(v), cx + Math.cos(a) * rr, cy + Math.sin(a) * rr + 5); }
      g.fillStyle = hot ? '#d8342c' : '#2b2c33'; g.fillText(String(v), cx + Math.cos(a) * rr, cy + Math.sin(a) * rr + 5); }
    g.font = '800 50px Montserrat'; g.fillStyle = '#77726c'; g.fillText('MENIT', cx, cy - r * 0.3);
  };
  const tex = canvasTex(1024, 1024, drawFace);
  const faceM = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 0.22 });
  const face = add(new THREE.CircleGeometry(R - 0.03, 72), faceM, 0, 0, 0.046); face.userData.text = true;
  // main hand: tapered red blade with a tail, on a pivot at the centre
  const hs = new THREE.Shape(); hs.moveTo(-0.016, -0.05); hs.lineTo(0.016, -0.05); hs.lineTo(0.009, 0.2); hs.lineTo(0, 0.225); hs.lineTo(-0.009, 0.2); hs.closePath();
  const hand = add(new THREE.ExtrudeGeometry(hs, { depth: 0.008, bevelEnabled: false }), new THREE.MeshStandardMaterial({ color: '#d8342c', roughness: 0.4 }), 0, 0, 0.05);
  add(new THREE.CylinderGeometry(0.024, 0.024, 0.02, 24).rotateX(Math.PI / 2), dark, 0, 0, 0.062);

  G.userData.facePNG = () => tex.image.toDataURL('image/png');
  const q = new THREE.Quaternion();
  G.userData.update = (p, cam) => {
    q.copy(cam.quaternion);
    const P = cam.position.clone().addScaledVector(V(0, 0, -1).applyQuaternion(q), p.d).addScaledVector(V(1, 0, 0).applyQuaternion(q), p.r || 0).addScaledVector(V(0, 1, 0).applyQuaternion(q), p.u || 0);
    G.position.copy(P); G.quaternion.copy(q); G.rotateY(p.yaw ?? -0.35); G.rotateX(p.pitch ?? 0.1); G.rotateZ(p.roll || 0);
    G.scale.setScalar(Math.max(1e-3, p.s ?? 1)); G.updateMatrixWorld(true);
    hand.rotation.z = -((p.min || 0) / 60) * Math.PI * 2;
    if (Math.abs((p.min || 0) - minNow) > 0.02) { minNow = p.min || 0; redraw(face, drawFace); }
  };
  return G;
}
