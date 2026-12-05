// Things the cartoon characters hold that must stay sharp and readable (drawn in the world at full resolution, not inside the
// character card): Ujang's calculator and Bos's newspaper. Each is a Group with userData.update(p, camera): p.pos (world point,
// usually a hand: main.js resolves { on: actor id, at: [x, y] design units } to it), p.s scale, p.yaw / pitch / roll (rad) on top
// of facing the camera, p.txt (calculator display).
import * as THREE from '../lib/three.module.js';
import { canvasTex, redraw } from '../sets/util.js';
import { drawJersey } from '../sets/bengkel.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
function facing(G, p, cam) {
  G.position.set(...p.pos); G.quaternion.copy(cam.quaternion); G.rotateY(p.yaw || 0); G.rotateX(p.pitch || 0); G.rotateZ(p.roll || 0);
  G.scale.setScalar(Math.max(1e-3, p.s ?? 1)); G.updateMatrixWorld(true);
}
export function calculator() {
  const G = new THREE.Group(); G.name = 'calc'; G.visible = false;
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.165, 0.018), new THREE.MeshStandardMaterial({ color: '#2b2e35', roughness: 0.55 })); body.castShadow = true; G.add(body);
  const keys = canvasTex(256, 300, (g, w, h) => { g.fillStyle = '#2b2e35'; g.fillRect(0, 0, w, h);
    for (let j = 0; j < 5; j++) for (let i = 0; i < 4; i++) { g.fillStyle = i === 3 ? '#e2742b' : j === 0 ? '#8a8f99' : '#e9e7e2'; g.beginPath(); g.roundRect(14 + i * 60, 16 + j * 56, 48, 42, 8); g.fill(); } });
  const kp = new THREE.Mesh(new THREE.PlaneGeometry(0.088, 0.1), new THREE.MeshStandardMaterial({ map: keys, roughness: 0.5 })); kp.position.set(0, -0.026, 0.0095); G.add(kp);
  let txt = null; const draw = (g, w, h) => { g.fillStyle = '#b9c8a3'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(0, 0, w, 10);
    g.fillStyle = '#1d2418'; g.font = `400 ${txt && txt.length > 13 ? 74 : 96}px Anton`; g.textAlign = 'right'; g.textBaseline = 'middle'; g.fillText(txt || '0', w - 20, h / 2 + 6); };
  const tex = canvasTex(768, 200, draw);
  const disp = new THREE.Mesh(new THREE.PlaneGeometry(0.088, 0.0229), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.3, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 0.35 }));
  disp.position.set(0, 0.052, 0.0095); disp.userData.text = true; G.add(disp);
  G.userData.update = (p, cam) => { facing(G, p, cam); if (p.txt !== txt) { txt = p.txt; redraw(disp, draw); } };
  return G;
}
export function newspaper() {
  const G = new THREE.Group(); G.name = 'koran'; G.visible = false;
  const tex = canvasTex(1100, 800, (g, w, h) => { g.fillStyle = '#efe9db'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#1c1c1c'; g.font = '400 92px Anton'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('KABAR BOLA', w / 2, 70); g.fillRect(40, 122, w - 80, 6);
    g.font = '400 30px Anton'; g.fillStyle = '#555'; g.fillText('SABTU, 5 DESEMBER 2026', w / 2, 150);
    g.fillStyle = '#b0201c'; g.font = '400 84px Anton'; g.fillText('GAJI RONALDO', w / 2, 230); g.fillStyle = '#111'; g.font = '400 112px Anton'; g.fillText('€208 JUTA/TAHUN', w / 2, 350);
    g.font = '400 40px Anton'; g.fillStyle = '#444'; g.fillText('(DILAPORKAN, BELUM BONUS)', w / 2, 435);
    g.save(); g.translate(60, 470); drawJersey(g, 380, 300, { bg: '#d9d2c2' }); g.restore();
    g.fillStyle = '#9a958a'; for (let i = 0; i < 9; i++) { g.fillRect(480, 480 + i * 32, 560 - (i % 3) * 40, 12); }
  });
  const geo = new THREE.PlaneGeometry(0.46, 0.335, 12, 1); const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setZ(i, -0.025 * Math.cos(x / 0.23 * Math.PI / 2) + 0.02); } geo.computeVertexNormals();
  const page = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, side: THREE.DoubleSide, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 0.12 })); page.castShadow = true; page.userData.text = true; G.add(page);
  G.userData.update = (p, cam) => facing(G, p, cam);
  return G;
}
export function heldProps() { return { calc: calculator(), koran: newspaper() }; }
