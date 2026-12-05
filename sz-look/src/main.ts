// sz-look runner (R3): the Strasbourg lab world rendered through the template's post chain (ink -> lens blur -> bloom,
// tone map, grade). window.renderAt(t): shot = framing floor(t); inside a shot the three sheet stills are day / golden / night.
import * as THREE from "three";
import { EffectComposer, RenderPass, EffectPass, BloomEffect, ToneMappingEffect, ToneMappingMode, BlendFunction } from "postprocessing";
import { InkPass, noInkFallback } from "./bridge/ink";
import { LensBlur } from "./bridge/lensblur";
import { GradeEffect, GRADES, GRADE_STRENGTH, gradeFor } from "./bridge/grade";
import { Stras, FRAMINGS, LightName } from "./stras";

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
  w.SHOTS_INFO = FRAMINGS.map((f, i) => ({ id: i + 1, t0: i, t1: i + 1, name: f.name }));
  w.TOTAL_SEC = FRAMINGS.length;
  const fwd = new THREE.Vector3();
  w.renderAt = (t: number) => {
    const i = Math.min(FRAMINGS.length - 1, Math.max(0, Math.floor(t))), u = Math.min(0.999, Math.max(0, t - i));
    const light: LightName = (["day", "golden", "night"] as const)[Math.floor(u * 3)];
    const r = world.update(i, light, u, cam, scene);
    noInkFallback(world.root);
    cam.getWorldDirection(fwd);
    lens.focus = Math.max(0.3, r.focus.clone().sub(cam.position).dot(fwd)); lens.cInf = r.cInf;
    gradeFor(grade, light);
    composer.render();
    return i + 1;
  };
  w.ready = true;
} catch (e: any) { w.err = String((e && e.stack) || e); }
