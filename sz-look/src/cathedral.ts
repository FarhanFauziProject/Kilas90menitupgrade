// Hybrid 3: Strasbourg Cathedral west front as modular Gothic geometry (no painted facade, no stacked cones).
// Built from architectural references (three-storey west front divided by four buttresses, three recessed gabled
// portals, rose window, free-standing "harp" mullion screens, apostle gallery, belfry, platform, single north tower:
// open octagon with four openwork stair turrets and a stepped openwork spire). Proportions follow the real building
// (front 51.5 m wide, platform 66 m, spire 142 m) scaled to a 31-unit-wide front.
// Local space: x right, y up, front faces +z, wall face at z = 6, ground y = 0.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

type G = THREE.BufferGeometry;
const clean = (q: G) => { const o = q.index ? q.toNonIndexed() : q; for (const k of Object.keys(o.attributes)) if (k !== "position" && k !== "normal" && k !== "uv") o.deleteAttribute(k); return o; };
const TAU = Math.PI * 2;

/** pointed arch outline (w wide, h high, foot at y0) */
const lancet = <T extends THREE.Path>(p: T, cx: number, y0: number, w: number, h: number): T => {
  const hs = Math.max(h - w * 1.05, h * 0.45), k = y0 + hs + (h - hs) * 0.62;
  p.moveTo(cx - w / 2, y0); p.lineTo(cx - w / 2, y0 + hs); p.quadraticCurveTo(cx - w / 2, k, cx, y0 + h); p.quadraticCurveTo(cx + w / 2, k, cx + w / 2, y0 + hs); p.lineTo(cx + w / 2, y0); p.closePath(); return p;
};
const circ = (cx: number, cy: number, r: number) => { const p = new THREE.Path(); p.absarc(cx, cy, r, 0, TAU, true); return p; };
const rect = (x0: number, y0: number, w: number, h: number) => { const p = new THREE.Path(); p.moveTo(x0, y0); p.lineTo(x0 + w, y0); p.lineTo(x0 + w, y0 + h); p.lineTo(x0, y0 + h); p.closePath(); return p; };
const ext = (sh: THREE.Shape, depth: number, z: number, seg = 8) => { const e = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false, curveSegments: seg }); e.translate(0, 0, z); return e; };

export function buildCathedral(stoneM: THREE.Material, glassM: THREE.Material, doorM: THREE.Material, leadM: THREE.Material) {
  const S: G[] = [], GL: G[] = [], DR: G[] = [], LD: G[] = [];
  const box = (x: number, y: number, z: number, a: number, b: number, c: number, to = S) => { const q = new THREE.BoxGeometry(a, b, c); q.translate(x, y, z); to.push(q); return q; };
  const pyr = (x: number, y: number, z: number, r: number, h: number, n = 4) => { const q = new THREE.ConeGeometry(r, h, n); q.rotateY(Math.PI / n); q.translate(x, y + h / 2, z); S.push(q); };
  /** a small Gothic pinnacle: square shaft, four gablets, crocketed pyramid */
  const pinnacle = (x: number, y: number, z: number, w: number, h: number) => {
    const sh = h * 0.5; box(x, y + sh / 2, z, w, sh, w); box(x, y + sh + 0.06, z, w * 1.3, 0.12, w * 1.3);
    pyr(x, y + sh + 0.1, z, w * 0.78, h * 0.5);
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) pyr(x + dx * w * 0.5, y + sh * 0.72, z + dz * w * 0.5, w * 0.3, h * 0.2);
  };
  /** window tracery inside a lancet opening: n lights + oculi */
  const tracery = (cx: number, y0: number, w: number, h: number, z: number, n: number, d = 0.32) => {
    const sh = lancet(new THREE.Shape(), cx, y0, w + 0.3, h + 0.15), m = 0.17, lw = (w - (n + 1) * m) / n, lh = h * (n > 2 ? 0.62 : 0.66);
    for (let i = 0; i < n; i++) sh.holes.push(lancet(new THREE.Path(), cx - w / 2 + m + lw / 2 + i * (lw + m), y0 + 0.12, lw, lh));
    if (n > 2) { sh.holes.push(circ(cx, y0 + h * 0.775, w * 0.165)); for (const s of [-1, 1]) sh.holes.push(circ(cx + s * w * 0.25, y0 + h * 0.675, w * 0.085)); }
    else sh.holes.push(circ(cx, y0 + h * 0.775, w * 0.19));
    S.push(ext(sh, d, z));
  };
  /** Hybrid 4: openwork tracery panel standing on the edge p1-p2, leaning in by `lean` rad toward (cx, cz) */
  const tracePanel = (p1: THREE.Vector3, p2: THREE.Vector3, h: number, lean: number, cx: number, cz: number, d = 0.12, lights = 2) => {
    const w = p1.distanceTo(p2) * 0.9; if (w < 0.25) return;
    const sh = lancet(new THREE.Shape(), 0, 0, w, h), m = 0.09, lw = (w - (lights + 1) * m) / lights;
    for (let i = 0; i < lights; i++) sh.holes.push(lancet(new THREE.Path(), -w / 2 + m + lw / 2 + i * (lw + m), 0.12, lw, h * 0.6));
    if (h > w * 1.1) sh.holes.push(circ(0, h * 0.8, Math.min(w * 0.2, h * 0.09)));
    const g = new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: false, curveSegments: 6 }); g.translate(0, 0, -d / 2);
    const mid = p1.clone().add(p2).multiplyScalar(0.5), xA = p2.clone().sub(p1).normalize(), n0 = new THREE.Vector3(mid.x - cx, 0, mid.z - cz).normalize();
    const yA = new THREE.Vector3(0, Math.cos(lean), 0).addScaledVector(n0, -Math.sin(lean)), zA = new THREE.Vector3().crossVectors(xA, yA).normalize();
    if (zA.dot(n0) < 0) xA.negate(), zA.negate();
    g.applyMatrix4(new THREE.Matrix4().makeBasis(xA, yA, zA).setPosition(mid)); S.push(g);
  };
  const glass = (cx: number, y0: number, w: number, h: number, z: number) => { const q = new THREE.PlaneGeometry(w, h); q.translate(cx, y0 + h / 2, z); GL.push(q); };

  const ZF = 6, WT = 2.6, ZB = ZF - WT;          // wall face, wall thickness, back of the wall
  const BX = [-15.6, -5.6, 5.6, 15.6], SC = 10.6; // buttress axes, side-bay centre
  const Y1 = 13.6, Y2 = 27, Y3 = 40;             // storey lines, platform
  // ---- the wall: one slab with every opening cut through it ----
  const wall = new THREE.Shape(); wall.moveTo(-15.6, 0); wall.lineTo(15.6, 0); wall.lineTo(15.6, Y3); wall.lineTo(-15.6, Y3); wall.closePath();
  const PORT: [number, number, number][] = [[-SC, 5.0, 8.2], [0, 6.6, 10.0], [SC, 5.0, 8.2]];
  for (const [cx, w, h] of PORT) wall.holes.push(lancet(new THREE.Path(), cx, 0, w, h));
  const RY = 20.5, RR = 4.25; wall.holes.push(circ(0, RY, RR));
  for (const s of [-1, 1]) wall.holes.push(lancet(new THREE.Path(), s * SC, Y1 + 1.5, 4.4, 10.4));
  for (const s of [-1, 1]) for (const dx of [-1.55, 1.55]) wall.holes.push(lancet(new THREE.Path(), s * SC + dx, Y2 + 2.0, 2.0, 9.6));
  for (const dx of [-1.75, 1.75]) wall.holes.push(lancet(new THREE.Path(), dx, Y2 + 4.6, 2.3, 7.4));
  for (let i = 0; i < 9; i++) wall.holes.push(lancet(new THREE.Path(), -3.6 + i * 0.9, Y2 + 0.9, 0.56, 2.6));
  S.push(ext(wall, WT, ZB, 12));
  box(0, Y3 / 2, ZB - 4.7, 31.2, Y3, 9.4);        // the body behind the wall
  // ---- portals: stepped archivolts, tympanum, doors, gable, pinnacles ----
  for (const [cx, w, h] of PORT) {
    for (let k = 1; k <= 4; k++) { const sh = lancet(new THREE.Shape(), cx, 0, w + 0.02, h + 0.02); sh.holes.push(lancet(new THREE.Path(), cx, 0, w - k * 0.52, h - k * 0.3)); S.push(ext(sh, 0.5, ZF - 0.25 - k * 0.5, 12)); }
    const iw = w - 4 * 0.52, ih = h - 1.2, dw = iw / 2 - 0.32, dh = ih * 0.56, zd = ZB + 0.25;
    const tw = lancet(new THREE.Shape(), cx, 0, iw + 0.4, ih + 0.3); for (const s of [-1, 1]) tw.holes.push(rect(cx + s * (dw / 2 + 0.16) - dw / 2, 0, dw, dh)); S.push(ext(tw, 0.35, zd, 12));
    for (const s of [-1, 1]) { const q = new THREE.PlaneGeometry(dw + 0.1, dh + 0.1); q.translate(cx + s * (dw / 2 + 0.16), dh / 2, zd + 0.08); DR.push(q); }
    box(cx, dh + 0.22, zd + 0.42, iw, 0.34, 0.24); for (const yy of [0.34, 0.6]) box(cx, dh + (ih - dh) * yy, zd + 0.4, iw * (1 - yy * 0.75), 0.14, 0.16);  // lintel and tympanum registers
    box(cx, dh / 2, zd + 0.5, 0.3, dh, 0.34); const st = new THREE.CylinderGeometry(0.2, 0.26, dh * 0.42, 8); st.translate(cx, dh * 0.62, zd + 0.78); S.push(st);       // trumeau and its statue
    // Hybrid 4: tympanum in three registers of simplified figures, Christ in a mandorla at the top
    const fig = (x: number, y: number, z: number, h: number) => { const b = new THREE.CylinderGeometry(h * 0.16, h * 0.24, h * 0.72, 7); b.translate(x, y + h * 0.36, z); S.push(b); const hd = new THREE.SphereGeometry(h * 0.13, 7, 5); hd.translate(x, y + h * 0.84, z); S.push(hd); };
    const regs: [number, number, number][] = [[dh + 0.4, dh + (ih - dh) * 0.34 - 0.05, 1.0], [dh + (ih - dh) * 0.34 + 0.12, dh + (ih - dh) * 0.6 - 0.05, 1 - 0.34 * 0.75]];
    for (const [ya, yb, wf] of regs) { const n = Math.max(3, Math.floor(iw * wf / 0.42)); for (let i = 0; i < n; i++) fig(cx - iw * wf * 0.42 + (i + 0.5) * (iw * wf * 0.84 / n), ya, zd + 0.42, (yb - ya) * 0.92); }
    { const yc = dh + (ih - dh) * 0.6 + 0.15, hc2 = (ih - dh) * 0.27; fig(cx, yc, zd + 0.46, hc2 * 0.8); const mand = new THREE.TorusGeometry(hc2 * 0.42, 0.05, 5, 20); mand.scale(0.75, 1.15, 1); mand.translate(cx, yc + hc2 * 0.45, zd + 0.44); S.push(mand);
      for (const s2 of [-1, 1]) fig(cx + s2 * hc2 * 0.55, yc, zd + 0.42, hc2 * 0.55); }
    // statuettes set into the archivolt rings, one every ~0.55 m along each ring
    for (let k = 1; k <= 4; k++) { const ring = lancet(new THREE.Path(), cx, 0, w - k * 0.52 + 0.26, h - k * 0.3 + 0.15), pts = ring.getSpacedPoints(60), zk = ZF + 0.25 - k * 0.5 + 0.07;
      for (let j = 0; j < pts.length; j += 1) { const q = pts[j]; if (q.y < 1.0 || j % 2) continue; const sg = new THREE.CylinderGeometry(0.07, 0.1, 0.34, 6); sg.translate(q.x, q.y, zk); S.push(sg); const hd = new THREE.SphereGeometry(0.07, 6, 4); hd.translate(q.x, q.y + 0.22, zk); S.push(hd); } }
    // gable (Wimperg) standing proud of the wall, pierced by an oculus
    const gb = h * 0.66, ga = h + w * 0.82, gw = w / 2 + 0.75, gs = new THREE.Shape(), hs = Math.max(h - w * 1.05, h * 0.45), kk = hs + (h - hs) * 0.62, arc: [number, number][] = [];
    for (let i = 0; i <= 24; i++) { const t = i / 24, x = -(w / 2) * (1 - t) * (1 - t) - (w / 2) * 2 * t * (1 - t), y = hs * (1 - t) * (1 - t) + kk * 2 * t * (1 - t) + h * t * t; if (y >= gb) arc.push([x, y]); }   // the arch above the gable foot
    gs.moveTo(cx - gw, gb); gs.lineTo(cx, ga); gs.lineTo(cx + gw, gb); for (const [x, y] of arc) gs.lineTo(cx - x, y); for (const [x, y] of arc.slice().reverse()) gs.lineTo(cx + x, y); gs.closePath();
    const oy = h + (ga - h) * 0.33, or = w * 0.1; gs.holes.push(circ(cx, oy, or)); for (let i = 0; i < 3; i++) gs.holes.push(circ(cx + Math.sin(i * TAU / 3) * or * 1.75, oy + Math.cos(i * TAU / 3) * or * 1.75, or * 0.55));
    S.push(ext(gs, 0.55, ZF, 12)); { const b = new THREE.Shape(); b.moveTo(cx - gw - 0.2, gb); b.lineTo(cx, ga + 0.3); b.lineTo(cx + gw + 0.2, gb); b.lineTo(cx + gw - 0.25, gb); b.lineTo(cx, ga - 0.35); b.lineTo(cx - gw + 0.25, gb); b.closePath(); S.push(ext(b, 0.3, ZF + 0.55, 4)); }   // raised gable moulding
    const L = Math.hypot(gw, ga - gb); for (const s of [-1, 1]) for (let t = 0.14; t < 0.95; t += 0.13) pyr(cx + s * gw * (1 - t), gb + (ga - gb) * t + 0.1, ZF + 0.3, 0.2, 0.55);   // crockets
    void L; pinnacle(cx, ga - 0.2, ZF + 0.3, 0.42, 2.4);
    for (const s of [-1, 1]) pinnacle(cx + s * (w / 2 + 0.95), 0, ZF + 0.45, 0.7, gb + 5.2);
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const c = new THREE.CylinderGeometry(0.13, 0.13, h * 0.5, 6); c.translate(cx + s * (w / 2 - 0.3 - k * 0.5), h * 0.25, ZF - 0.4 - k * 0.5); S.push(c); }   // jamb shafts
  }
  // ---- rose window: 16 petals, rim of small oculi, glass behind ----
  { const sh = new THREE.Shape(); sh.absarc(0, RY, RR + 0.2, 0, TAU, false);
    const rot = (pts: THREE.Vector2[], a: number, r0: number) => pts.map((q) => { const x = q.x, y = q.y + r0; return new THREE.Vector2(Math.cos(a) * y - Math.sin(a) * x, RY + Math.sin(a) * y + Math.cos(a) * x); });
    for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU - Math.PI / 2;
      const lp = lancet(new THREE.Path(), 0, 0, 0.44, 1.75).getPoints(6), q = new THREE.Path(); const R2 = rot(lp, a - Math.PI / 2, 1.38); q.setFromPoints(R2); q.closePath(); sh.holes.push(q);   // radiating light
      const c = (rr: number, da: number, rad: number) => { const t = a + da; sh.holes.push(circ(Math.cos(t) * rr, RY + Math.sin(t) * rr, rad)); };
      c(3.5, 0, 0.17); c(3.36, 0.065, 0.11); c(3.36, -0.065, 0.11);                                          // trefoil head
      c(3.95, TAU / 32, 0.13); }                                                                             // outer ring of oculi
    sh.holes.push(circ(0, RY, 0.7)); for (let i = 0; i < 8; i++) { const t = i * TAU / 8; sh.holes.push(circ(Math.cos(t) * 1.03, RY + Math.sin(t) * 1.03, 0.15)); }   // cusped centre
    S.push(ext(sh, 0.36, ZF - 1.0, 10));
    const ring2 = new THREE.TorusGeometry(1.2, 0.07, 6, 32); ring2.translate(0, RY, ZF - 0.62); S.push(ring2); const ring3 = new THREE.TorusGeometry(3.22, 0.07, 6, 48); ring3.translate(0, RY, ZF - 0.62); S.push(ring3);
    const ring = new THREE.TorusGeometry(RR + 0.3, 0.26, 8, 40); ring.translate(0, RY, ZF + 0.05); S.push(ring);
    const q = new THREE.CircleGeometry(RR + 0.1, 40); q.translate(0, RY, ZF - 1.25); GL.push(q);
    // square frame with pierced spandrels around the rose
    const fr = new THREE.Shape(); fr.moveTo(-4.6, RY - 4.9); fr.lineTo(4.6, RY - 4.9); fr.lineTo(4.6, RY + 4.9); fr.lineTo(-4.6, RY + 4.9); fr.closePath(); fr.holes.push(circ(0, RY, RR + 0.12));
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) fr.holes.push(circ(sx * 3.95, RY + sy * 4.25, 0.42)); S.push(ext(fr, 0.3, ZF + 0.02, 10)); }
  // ---- side-bay windows and the free-standing harp screens in front of them ----
  for (const s of [-1, 1]) { tracery(s * SC, Y1 + 1.5, 4.4, 10.4, ZF - 1.3, 4); glass(s * SC, Y1 + 1.5, 4.6, 10.6, ZF - 1.5);
    for (const dx of [-1.55, 1.55]) { tracery(s * SC + dx, Y2 + 2.0, 2.0, 9.6, ZF - 1.3, 2); glass(s * SC + dx, Y2 + 2.0, 2.2, 9.8, ZF - 1.6); }
    const x0 = s * SC - 3.75, n = 13, pitch = 7.5 / (n - 1), top = Y2 - 0.9, zs = ZF + 1.25;
    for (let i = 0; i < n; i++) box(x0 + i * pitch, (Y1 + 0.6 + top) / 2, zs, 0.13, top - Y1 - 0.6, 0.18);
    const ar = new THREE.Shape(); ar.moveTo(x0 - 0.07, top - 1.5); ar.lineTo(x0 + 7.57, top - 1.5); ar.lineTo(x0 + 7.57, top + 0.25); ar.lineTo(x0 - 0.07, top + 0.25); ar.closePath();
    for (let i = 0; i < n - 1; i++) ar.holes.push(lancet(new THREE.Path(), x0 + (i + 0.5) * pitch, top - 1.52, pitch - 0.13, 1.45)); S.push(ext(ar, 0.18, zs - 0.09, 6));
    box(s * SC, (Y1 + top) / 2 + 0.6, zs, 7.6, 0.12, 0.2); }
  for (const dx of [-1.75, 1.75]) { tracery(dx, Y2 + 4.6, 2.3, 7.4, ZF - 1.2, 2); const q = new THREE.PlaneGeometry(2.5, 7.6); q.translate(dx, Y2 + 4.6 + 3.8, ZF - 1.7); DR.push(q); }   // belfry louvres
  for (let i = 0; i < 9; i++) { const st = new THREE.CylinderGeometry(0.15, 0.19, 1.7, 6); st.translate(-3.6 + i * 0.9, Y2 + 1.8, ZF - 0.5); S.push(st); }                          // apostle gallery
  const blind = (xa: number, xb: number, ya: number, yb: number, pitch: number, z = ZF) => { const n = Math.max(1, Math.round((xb - xa) / pitch)), pw = (xb - xa) / n, sh = new THREE.Shape(); sh.moveTo(xa, ya); sh.lineTo(xb, ya); sh.lineTo(xb, yb); sh.lineTo(xa, yb); sh.closePath();
    for (let i = 0; i < n; i++) sh.holes.push(lancet(new THREE.Path(), xa + (i + 0.5) * pw, ya + 0.14, pw - 0.16, yb - ya - 0.28)); S.push(ext(sh, 0.16, z, 6)); };
  for (const s of [-1, 1]) { blind(s * SC - 3.9, s * SC + 3.9, Y2 + 0.35, Y2 + 1.8, 0.65);                    // under the tower windows
    for (const e of [-1, 1]) blind(s * SC + e * 3.35 - 0.5, s * SC + e * 3.35 + 0.5, Y2 + 2.2, Y3 - 1.2, 0.5);     // beside them
    for (const e of [-1, 1]) blind(s * SC + e * 3.25 - 0.6, s * SC + e * 3.25 + 0.6, 0.6, 7.2, 0.6); }              // portal flanks
  for (const e of [-1, 1]) { blind(e * 3.95 - 0.6, e * 3.95 + 0.6, 0.6, 8.6, 0.6); blind(e * 3.6 - 0.95, e * 3.6 + 0.95, Y2 + 4.2, Y3 - 1.2, 0.48); }
  blind(-4.5, 4.5, Y3 - 1.25, Y3 - 0.15, 0.6); for (const s of [-1, 1]) blind(s * SC - 3.9, s * SC + 3.9, Y3 - 1.25, Y3 - 0.15, 0.6);
  // ---- cornices with pierced parapets ----
  const parapet = (xa: number, xb: number, y: number, z: number) => { const w = xb - xa, n = Math.max(1, Math.round(w / 0.85)), sh = new THREE.Shape(); sh.moveTo(xa, y); sh.lineTo(xb, y); sh.lineTo(xb, y + 1.15); sh.lineTo(xa, y + 1.15); sh.closePath();
    for (let i = 0; i < n; i++) sh.holes.push(circ(xa + (i + 0.5) * (w / n), y + 0.55, 0.26)); S.push(ext(sh, 0.2, z, 8)); box((xa + xb) / 2, y + 1.2, z + 0.1, w, 0.14, 0.34); };
  for (const y of [Y1, Y2, Y3]) { for (let b = 0; b < 3; b++) { const xa = BX[b] + 1.0, xb = BX[b + 1] - 1.0;
      if (y === Y1 && b === 1) { for (const [pa, pb] of [[xa, -2.6], [2.6, xb]]) { box((pa + pb) / 2, y - 0.25, ZF + 0.5, pb - pa, 0.5, 1.2); parapet(pa, pb, y, ZF + 0.9); } continue; }   // the centre gable breaks through
      box((xa + xb) / 2, y - 0.25, ZF + 0.5, xb - xa, 0.5, 1.2); if (!(y === Y1 && b !== 1)) parapet(xa, xb, y, ZF + 0.9); } }
  // ---- buttresses: four stages that step back, each with a canopied niche and a statue ----
  for (const x of BX) {
    const st: [number, number, number, number][] = [[0, Y1, 2.4, 3.3], [Y1, Y2, 2.0, 2.5], [Y2, Y3, 1.6, 1.7]];
    st.forEach(([ya, yb, w, d], k) => { box(x, (ya + yb) / 2, ZF + d / 2, w, yb - ya, d);
      const zf = ZF + d, ny = ya + (yb - ya) * 0.42, nh = (yb - ya) * 0.4, fr = lancet(new THREE.Shape(), x, ny, w * 0.8, nh); fr.holes.push(lancet(new THREE.Path(), x, ny + 0.12, w * 0.58, nh - 0.3)); S.push(ext(fr, 0.22, zf, 8));
      const fig = new THREE.CylinderGeometry(0.16, 0.24, nh * 0.55, 6); fig.translate(x, ny + 0.2 + nh * 0.28, zf + 0.12); S.push(fig); const hd = new THREE.SphereGeometry(0.17, 6, 5); hd.translate(x, ny + 0.3 + nh * 0.6, zf + 0.12); S.push(hd);
      box(x, ny - 0.1, zf + 0.15, w * 0.9, 0.2, 0.4);
      const nd = k < 2 ? st[k + 1][3] : 0.6; pinnacle(x, yb, ZF + (d + nd) / 2 + 0.1, Math.min(0.75, (d - nd) * 0.8 + 0.25), 3.4);          // canopy on each set-back
      box(x, ya + 0.5, ZF + d / 2 + 0.06, w + 0.25, 1.0, d + 0.12); });
    pinnacle(x, Y3, ZF + 0.5, 1.05, 6.6);
  }
  // ---- platform top: low attic behind the parapet, the watchman's lodge on the south side ----
  box(0, Y3 + 0.2, ZB - 4.7 + 1.3, 31.2, 0.4, 12);
  box(SC, Y3 + 1.9, -1, 4.2, 3, 3.6); { const r = new THREE.ConeGeometry(3.2, 2.2, 4); r.rotateY(Math.PI / 4); r.translate(SC, Y3 + 4.5, -1); LD.push(r); }
  // ---- north tower: open octagon, four openwork stair turrets ----
  const TX = -SC, TZ = -0.6, R = 4.75, AP = R * Math.cos(Math.PI / 8), FW = 2 * R * Math.sin(Math.PI / 8), OH = 21.5, YO = Y3 + 0.4;
  const place = (q: G, a: number, r: number, y: number) => { q.rotateY(a); q.translate(TX + Math.sin(a) * r, y, TZ + Math.cos(a) * r); S.push(q); };
  box(TX, YO + 0.3, TZ, 10.6, 0.6, 10.6);
  for (let k = 0; k < 8; k++) { const a = k * TAU / 8;
    const sh = new THREE.Shape(); sh.moveTo(-FW / 2, 0); sh.lineTo(FW / 2, 0); sh.lineTo(FW / 2, OH); sh.lineTo(-FW / 2, OH); sh.closePath(); sh.holes.push(lancet(new THREE.Path(), 0, 1.6, 2.25, OH - 3.4));
    place(ext(sh, 0.7, -0.35, 10), a, AP, YO + 0.6);
    const tr = lancet(new THREE.Shape(), 0, 1.6, 2.4, OH - 3.3), lw = 0.93; for (const s of [-1, 1]) tr.holes.push(lancet(new THREE.Path(), s * 0.56, 1.7, lw, (OH - 3.4) * 0.7)); tr.holes.push(circ(0, 1.6 + (OH - 3.4) * 0.82, 0.5));
    place(ext(tr, 0.22, -0.11, 8), a, AP, YO + 0.6);
    const tb = new THREE.BoxGeometry(2.3, 0.22, 0.24); place(tb, a, AP, YO + 0.6 + 1.6 + (OH - 3.4) * 0.36);                         // transom
    const gs = new THREE.Shape(); gs.moveTo(-FW / 2, 0); gs.lineTo(FW / 2, 0); gs.lineTo(0, 3.0); gs.closePath(); gs.holes.push(circ(0, 1.0, 0.42)); place(ext(gs, 0.3, -0.15, 8), a, AP + 0.2, YO + 0.6 + OH);   // gablet over every face
    const av = a + TAU / 16, px = TX + Math.sin(av) * (R + 0.15), pz = TZ + Math.cos(av) * (R + 0.15);
    const pier = new THREE.CylinderGeometry(0.42, 0.5, OH, 6); pier.translate(px, YO + 0.6 + OH / 2, pz); S.push(pier); pinnacle(px, YO + 0.6 + OH, pz, 0.62, 4.6);
    const cor = new THREE.BoxGeometry(FW + 0.5, 0.5, 1.0); place(cor, a, AP + 0.1, YO + 0.6 + OH); }
  for (let t = 0; t < 4; t++) { const a = TAU / 8 + t * TAU / 4, cx = TX + Math.sin(a) * 6.55, cz2 = TZ + Math.cos(a) * 6.55, r = 1.12, H = OH + 1.5;
    for (let i = 0; i < 6; i++) { const b = i * TAU / 6, b2 = (i + 1) * TAU / 6, x1 = cx + Math.cos(b) * r, z1 = cz2 + Math.sin(b) * r, x2 = cx + Math.cos(b2) * r, z2 = cz2 + Math.sin(b2) * r;
      box(x1, YO + H / 2, z1, 0.22, H, 0.22);
      for (let y = 0; y <= H + 0.01; y += H / 8) { const bar = new THREE.BoxGeometry(Math.hypot(x2 - x1, z2 - z1), 0.14, 0.12); bar.rotateY(-Math.atan2(z2 - z1, x2 - x1)); bar.translate((x1 + x2) / 2, YO + y, (z1 + z2) / 2); S.push(bar);
        if (y < H - 0.1) tracePanel(new THREE.Vector3(x1, YO + y + 0.07, z1), new THREE.Vector3(x2, YO + y + 0.07, z2), H / 8 - 0.1, 0, cx, cz2, 0.07, 1); }   // open arcades around the winding stair
      pinnacle(x1, YO + H, z1, 0.26, 1.7); }
    const core = new THREE.CylinderGeometry(0.2, 0.2, H, 6); core.translate(cx, YO + H / 2, cz2); S.push(core);
    const nd = new THREE.CylinderGeometry(0.05, 0.5, 5.2, 6); nd.translate(cx, YO + H + 2.6, cz2); S.push(nd);
    for (const y of [5, 12, 19]) { const br = new THREE.BoxGeometry(0.3, 0.3, 2.0); br.rotateY(a); br.translate(TX + Math.sin(a) * 5.3, YO + y, TZ + Math.cos(a) * 5.3); S.push(br); } }
  // ---- the spire: six stepped tiers of open lanterns, ribs, lantern, crown, cross ----
  { const y0 = YO + 0.6 + OH + 0.4, TH = 3.0, NT = 6, rad = (t: number) => 4.35 - t * 0.6;
    const beam = (a: THREE.Vector3, b: THREE.Vector3, w: number) => { const d = b.clone().sub(a), q = new THREE.BoxGeometry(w, d.length(), w); q.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize())); const m = a.clone().add(b).multiplyScalar(0.5); q.translate(m.x, m.y, m.z); S.push(q); };
    const V = (r: number, k: number, y: number) => new THREE.Vector3(TX + Math.sin(k * TAU / 8 + TAU / 16) * r, y, TZ + Math.cos(k * TAU / 8 + TAU / 16) * r);
    for (let t = 0; t < NT; t++) { const r = rad(t), rn = rad(t + 1), y = y0 + t * TH;
      for (let k = 0; k < 8; k++) { const p = V(r, k, y), p2 = V(r, k + 1, y);
        beam(p, p2, 0.24); beam(V(r, k, y + 1.9), V(r, k + 1, y + 1.9), 0.16);                                                    // ring beams
        const lw = 0.3; for (const [dx, dz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) box(p.x + dx * lw, y + 1.25, p.z + dz * lw, 0.11, 2.5, 0.11);   // corner lantern: four posts
        box(p.x, y + 2.5, p.z, 0.86, 0.14, 0.86); pyr(p.x, y + 2.55, p.z, 0.5, 1.5);
        beam(V(r, k, y + 2.5), V(rn, k, y + TH), 0.2);                                                                              // rib up to the next tier
        tracePanel(V(r, k, y + 0.2), V(r, k + 1, y + 0.2), TH * 0.62, Math.atan2(r - rn, TH), TX, TZ, 0.12, t < 3 ? 3 : 2);                // openwork tracery screen on this face
        tracePanel(V(r * 0.62, k, y), V(r * 0.62, k + 1, y), TH * 0.9, Math.atan2(r - rn, TH) * 0.62, TX, TZ, 0.1, 2); } }                   // inner screen seen through the outer
    const yt = y0 + NT * TH, rt = rad(NT);
    for (let k = 0; k < 8; k++) { beam(V(rt, k, yt), V(rt, k, yt + 3.2), 0.17); beam(V(rt, k, yt), V(rt, k + 1, yt), 0.2); beam(V(rt, k, yt + 3.2), V(rt, k + 1, yt + 3.2), 0.2); beam(V(rt, k, yt + 3.2), V(rt + 0.45, k, yt + 4.1), 0.15); beam(V(rt + 0.45, k, yt + 4.1), V(rt + 0.45, k + 1, yt + 4.1), 0.15); beam(V(rt + 0.45, k, yt + 4.1), V(0.14, k, yt + 8.2), 0.15); }
    const sp = new THREE.CylinderGeometry(0.06, 0.2, 2.4, 6); sp.translate(TX, yt + 9.2, TZ); S.push(sp); const kn = new THREE.SphereGeometry(0.32, 8, 6); kn.translate(TX, yt + 8.3, TZ); S.push(kn);
    box(TX, yt + 10.9, TZ, 0.13, 1.5, 0.13); box(TX, yt + 11.1, TZ, 0.9, 0.13, 0.13); }
  // ---- nave behind ----
  box(0, 15, ZB - 9.4 - 30, 20, 30, 60); { const sh = new THREE.Shape(); sh.moveTo(-10.4, 30); sh.lineTo(10.4, 30); sh.lineTo(0, 39); sh.closePath(); const e = ext(sh, 60, ZB - 9.4 - 60, 4); LD.push(e); }

  const g = new THREE.Group(); g.name = "cathedral";
  for (const [list, mat, nm] of [[S, stoneM, "cath_stone"], [GL, glassM, "cath_glass"], [DR, doorM, "cath_door"], [LD, leadM, "cath_lead"]] as const) {
    if (!list.length) continue; const m = new THREE.Mesh(mergeGeometries(list.map(clean))!, mat); m.name = nm; m.castShadow = m.receiveShadow = true; g.add(m); }
  return g;
}
