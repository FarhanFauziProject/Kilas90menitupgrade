// sz-look runner: the claude-animated-shorts template (MIT) without Remotion/R3F, rendered by render.py through Playwright.
// window.renderAt(t) poses the world for time t (s), renders the post chain into canvas#c and returns the shot id.
import * as THREE from "three";
import { EffectComposer, RenderPass, EffectPass, BloomEffect, ToneMappingEffect, ToneMappingMode, BlendFunction } from "postprocessing";
import { World, loadKit } from "./bridge/world";
import { InkPass, noInkFallback } from "./bridge/ink";
import { LensBlur } from "./bridge/lensblur";
import { GradeEffect, GRADES, GRADE_STRENGTH, gradeFor } from "./bridge/grade";
import { SHOTS, dofAt } from "./bridge/story";
import { Lamps } from "./lamps";

const W = 1080, H = 1920;
const canvas = document.getElementById("c") as HTMLCanvasElement;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, stencil: false, powerPreference: "high-performance", preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NoToneMapping;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
const cam = new THREE.PerspectiveCamera(40, W / H, 0.2, 1500);

const w = window as any;
// R1 look lab: the same framings under day / golden / night, 1 s of sheet time per lab shot (render.py samples 3 stills each).
// base = template shot whose cameras, cast and DOF are reused; light overrides that shot's light for the lab frame.
type Lab = { base: number; light: "day" | "golden" | "night"; name: string };
const LAB: Lab[] = [
  { base: 14, light: "day", name: "quay day" }, { base: 14, light: "golden", name: "quay golden" }, { base: 14, light: "night", name: "quay night" },
  { base: 2, light: "day", name: "town wide day" }, { base: 2, light: "golden", name: "town wide golden" }, { base: 2, light: "night", name: "town wide night" },
  { base: 5, light: "day", name: "faces MS day" }, { base: 5, light: "golden", name: "faces MS golden" }, { base: 5, light: "night", name: "faces MS night" },
  { base: 9, light: "day", name: "river day" }, { base: 9, light: "night", name: "river night" }, { base: 12, light: "golden", name: "park golden" },
];
w.SHOTS_INFO = LAB.map((l, i) => ({ id: i + 1, t0: i, t1: i + 1, name: l.name }));
w.TOTAL_SEC = LAB.length;

loadKit().then((kit) => {
  const world = new World(kit);
  scene.add(world.root);
  const lamps = new Lamps(); scene.add(lamps.root);
  const composer = new EffectComposer(renderer, { multisampling: 4, frameBufferType: THREE.HalfFloatType });
  composer.addPass(new RenderPass(scene, cam));
  const ink = new InkPass(scene, cam);
  const lens = new LensBlur({ maxCoC: 24, nearScale: 1.2 });
  const bloom = new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.5, luminanceThreshold: 1.0, luminanceSmoothing: 0.2, mipmapBlur: true, levels: 6, radius: 0.6 });
  const tone = new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL });
  const grade = new GradeEffect(GRADES.day, GRADE_STRENGTH.day);
  composer.addPass(ink);
  composer.addPass(new EffectPass(cam, lens.pre));
  composer.addPass(new EffectPass(cam, lens.main));
  composer.addPass(new EffectPass(cam, bloom, tone, grade));
  composer.setSize(W, H, false);
  const fwd = new THREE.Vector3(), fpt = new THREE.Vector3();
  w.renderAt = (t: number) => {
    const i = Math.min(LAB.length - 1, Math.max(0, Math.floor(t))), u = Math.min(1, Math.max(0, t - i));
    const lab = LAB[i], s = SHOTS[lab.base - 1];
    const f = Math.round(s.a + 8 + (s.b - s.a - 16) * u);
    const keep = s.light;
    s.light = lab.light; // the world, cast and grade all read the shot's light
    lamps.set(lab.light === "night");
    const target = world.update(s.id, f, cam, scene);
    noInkFallback(world.root);
    const d = dofAt(f);
    cam.getWorldDirection(fwd);
    if (d.focus) fpt.set(...d.focus(f)); else fpt.copy(target);
    lens.focus = Math.max(0.3, fpt.sub(cam.position).dot(fwd));
    lens.cInf = d.cInf;
    gradeFor(grade, s.light);
    composer.render();
    s.light = keep;
    return i + 1;
  };
  w.ready = true;
}).catch((e) => { w.err = String(e && e.stack || e); });
