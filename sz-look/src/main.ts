// sz-look runner (R3): the Strasbourg lab world rendered through the template's post chain (ink -> lens blur -> bloom,
// tone map, grade). window.renderAt(t): shot = framing floor(t); inside a shot the three sheet stills are day / golden / night.
import * as THREE from "three";
import { EffectComposer, RenderPass, EffectPass, BloomEffect, ToneMappingEffect, ToneMappingMode, BlendFunction } from "postprocessing";
import { InkPass, noInkFallback } from "./bridge/ink";
import { LensBlur } from "./bridge/lensblur";
import { GradeEffect, GRADES, GRADE_STRENGTH, gradeFor } from "./bridge/grade";
import { Stras, FRAMINGS, LightName } from "./stras";
import { CUTS, cutAt, EP_DUR } from "./episode";
import { GLTFExporter } from "three/examples/jsm/exporters/GLTFExporter.js";
import { SU } from "./bridge/cast";

const W = 1080, H = 1920;
const canvas = document.getElementById("c") as HTMLCanvasElement;
const w = window as any;
try {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, stencil: false, powerPreference: "high-performance", preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.NoToneMapping;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(40, W / H, 0.2, 1500);
  const world = new Stras(); scene.add(world.root);
  const composer = new EffectComposer(renderer, { multisampling: 4, frameBufferType: THREE.HalfFloatType });
  composer.addPass(new RenderPass(scene, cam));
  const ink = new InkPass(scene, cam), lens = new LensBlur({ maxCoC: 24, nearScale: 1.2 });
  const bloom = new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.5, luminanceThreshold: 1.0, luminanceSmoothing: 0.2, mipmapBlur: true, levels: 6, radius: 0.6 });
  const tone = new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }), grade = new GradeEffect(GRADES.day, GRADE_STRENGTH.day);
  composer.addPass(ink); composer.addPass(new EffectPass(cam, lens.pre)); composer.addPass(new EffectPass(cam, lens.main)); composer.addPass(new EffectPass(cam, bloom, tone, grade));
  composer.setSize(W, H, false);
  const qp = new URLSearchParams(location.search), MO = qp.get("mo") !== null ? Number(qp.get("mo")) : -1, MDUR = Number(qp.get("dur") ?? 10), MT0 = Number(qp.get("t0") ?? 0), EP = qp.get("ep") === "1";
  const FIDX = (n: string) => { const i = FRAMINGS.findIndex((f) => f.name === n); if (i < 0) throw new Error("framing tidak ada: " + n); return i; };
  // episode mode: t = seconds of the VO; each cut picks its framing, light, acting clock and dolly
  const epAt = (t: number) => { const r = cutAt(t); return { i: FIDX(r.c.f), light: r.c.light, tau: r.tau, push: r.push }; };
  w.SHOTS_INFO = EP ? CUTS.map((c, k) => ({ id: k + 1, t0: c.t0, t1: c.t1, name: c.f + " | " + c.vo })) : MO >= 0 ? [{ id: 1, t0: 0, t1: MDUR, name: FRAMINGS[MO].name }] : FRAMINGS.map((f, i) => ({ id: i + 1, t0: i, t1: i + 1, name: f.name }));
  w.TOTAL_SEC = EP ? EP_DUR : MO >= 0 ? MDUR : FRAMINGS.length;
  const fwd = new THREE.Vector3();
  w.renderAt = (t: number) => {
    if (EP) { const e = epAt(t), r = world.update(e.i, e.light, e.push, cam, scene, e.tau); noInkFallback(world.root); cam.getWorldDirection(fwd);
      lens.focus = Math.max(0.3, r.focus.clone().sub(cam.position).dot(fwd)); lens.cInf = r.cInf; gradeFor(grade, e.light); composer.render(); return CUTS.indexOf(cutAt(t).c) + 1; }
    const i = MO >= 0 ? MO : Math.min(FRAMINGS.length - 1, Math.max(0, Math.floor(t))), u = MO >= 0 ? 0.15 : Math.min(0.999, Math.max(0, t - i));
    const light: LightName = (["day", "golden", "night"] as const)[Math.floor(u * 3)];
    const r = world.update(i, light, MO >= 0 ? 0 : u, cam, scene, MO >= 0 ? MT0 + t : undefined);
    noInkFallback(world.root);
    cam.getWorldDirection(fwd);
    lens.focus = Math.max(0.3, r.focus.clone().sub(cam.position).dot(fwd)); lens.cInf = r.cInf;
    gradeFor(grade, light);
    composer.render();
    return i + 1;
  };
  // ---- Blender path (same contract as sz-tes/blender): world GLB once, camera + cards per frame, empty overlay ----
  const lightAt0 = (t: number) => { const i = Math.min(FRAMINGS.length - 1, Math.max(0, Math.floor(t))), u = Math.min(0.999, Math.max(0, t - i)); return { i, u, light: (["day", "golden", "night"] as const)[Math.floor(u * 3)] as LightName }; };
  // Hybrid 4 motion previews: one framing, day light, the acting clock runs from t0
  const lightAt = (t: number) => EP ? (() => { const e = epAt(t); return { i: e.i, u: e.push, light: e.light, tau: e.tau }; })() : MO >= 0 ? { i: MO, u: 0.15, light: "day" as LightName, tau: MT0 + t } : { ...lightAt0(t), tau: undefined as number | undefined };
  const b64 = (buf: ArrayBuffer) => { let s = ""; const u8 = new Uint8Array(buf); for (let k = 0; k < u8.length; k += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(k, k + 0x8000) as any); return btoa(s); };
  w.blInfo = () => ({ total: w.TOTAL_SEC, tags: [], sun: [40, 60, 30], shots: w.SHOTS_INFO, lanterns: world.lanternPos });
  w.blScene = async () => {
    world.update(0, "day", 0, cam, scene); world.glowForExport(true);
    const off: THREE.Object3D[] = [], cards = new Set(world.cardMeshes());
    world.root.traverse((o: any) => { const m = o.material, fogless = m && (Array.isArray(m) ? m.some((x: any) => x.fog === false) : m.fog === false);
      if (o.visible && (o.isLight || fogless || cards.has(o))) { o.visible = false; off.push(o); } });
    const glb = (await new GLTFExporter().parseAsync(world.root, { binary: true, onlyVisible: true, maxTextureSize: 2048 })) as ArrayBuffer;
    for (const o of off) o.visible = true;
    return b64(glb);
  };
  w.blFrame = (t: number) => {
    const { i, u, light, tau } = lightAt(t), r = world.update(i, light, MO >= 0 ? 0 : u, cam, scene, tau);   // (episode: u carries the dolly)
    cam.getWorldDirection(fwd);
    const sun = world.lastSun.clone().multiplyScalar(100).toArray();
    return { t, shot: EP ? CUTS.indexOf(cutAt(t).c) + 1 : MO >= 0 ? 1 : i + 1, hide: [], watch: null, movers: world.movers(),
      cam: { pos: cam.position.toArray(), quat: cam.quaternion.toArray(), fov: cam.fov, focus: Math.max(0.3, r.focus.clone().sub(cam.position).dot(fwd)), cinf: r.cInf, mb: 0 },
      actors: world.lastCards.map((c) => ({ id: c.id, pos: [c.mesh.position.x, c.mesh.position.y - 25 * SU * c.mesh.scale.y, c.mesh.position.z], quat: c.mesh.quaternion.toArray(), scale: c.mesh.scale.toArray(), w: 600 * SU, h: 1000 * SU, png: c.canvas.toDataURL("image/png") })),
      bl: { env: light === "day" ? "noon" : light === "golden" ? "dusk" : "night", sun, sky: null, expo: null, sat: null } };
  };
  const blank = document.createElement("canvas"); blank.width = W; blank.height = H;
  w.blOverlay = () => blank.toDataURL("image/png");
  w.ready = true;
} catch (e: any) { w.err = String((e && e.stack) || e); }
