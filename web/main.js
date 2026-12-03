import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { buildStage, SUN_DIR } from './stage.js';
import { Stacks, byKey, BASE_Y, UNIT_H, SHARED_PIX } from './stacks.js';
import { Overlay, loadLogos } from './overlay.js';
import { SHOTS, TOTAL_SEC, PLAN, OVERLAYS, subtitleCues } from './shots.js';
import { buildPlain, PLAIN_SUN } from './plain.js';
import { buildLandmarks } from './landmarks.js';
import { loadProps } from './props.js';

const W = 1080, H = 1920, EXPOSURE = 1.0, PLAIN_EXP = +(new URLSearchParams(location.search).get('pexp') || 0.55);
const QS = new URLSearchParams(location.search);
const FPS = +(QS.get('fps') || 30), LITE = QS.get('lite') === '1';
const T0 = performance.now(); const LOG = (m) => console.log('T: ' + m + ' ' + ((performance.now() - T0) / 1000).toFixed(1) + 's');

async function boot() {
  await Promise.all(['500 40px Inter', '700 40px Inter', '800 40px Inter', '900 40px Inter', '500 30px JBM', '700 30px JBM', '400 80px Anton'].map((f) => document.fonts.load(f)));
  const logos = await loadLogos(['sunderland', 'middlesbrough', 'bolton', 'arsenal', 'barcelona', 'inter', 'ajax', 'napoli', 'lazio', 'manutd', 'realmadrid', 'psg']);
  LOG('fonts, logos');

  const glc = document.getElementById('gl'), out = document.getElementById('c'), ovc = document.getElementById('ov');
  const renderer = new THREE.WebGLRenderer({ canvas: glc, antialias: false, preserveDrawingBuffer: true, logarithmicDepthBuffer: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ReinhardToneMapping; renderer.toneMappingExposure = EXPOSURE;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, W / H, 0.01, 60000);
  const stage = await buildStage(scene, renderer); stage.setExposure(EXPOSURE); LOG('stadium');
  const stacks = new Stacks(scene); stacks.setPlan(PLAN);
  const props = await loadProps(scene);
  const plain = await buildPlain(scene, renderer); const marks = buildLandmarks(scene); LOG('stacks, props, field, landmarks');
  const stadiumEnv = scene.environment;
  let world = '';
  const setWorld = (w) => { if (w === world) return; world = w; const pl = w === 'plain';
    stage.sky.visible = stage.patch.visible = stage.catcher.visible = !pl; plain.group.visible = pl;
    scene.environment = pl ? plain.env : stadiumEnv; scene.environmentRotation.set(0, pl ? 0 : Math.PI / 2, 0); scene.environmentIntensity = pl ? 0.45 : 0.85;
    scene.fog = pl ? plain.fog : null; stage.sunDir.copy(pl ? PLAIN_SUN : SUN_DIR); stage.sun.intensity = pl ? 3.2 : 1.9; stage.sun.color.set(pl ? '#fff1de' : '#ffd9a8');
    renderer.toneMapping = pl ? THREE.ACESFilmicToneMapping : THREE.ReinhardToneMapping; renderer.toneMappingExposure = pl ? PLAIN_EXP : EXPOSURE; };

  const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: LITE ? 0 : 4 });
  const composer = new EffectComposer(renderer, rt); composer.setPixelRatio(1); composer.setSize(W, H);
  composer.addPass(new RenderPass(scene, camera));
  const bokeh = new BokehPass(scene, camera, { focus: 1, aperture: 0.002, maxblur: 0.01 }); composer.addPass(bokeh);
  composer.addPass(new OutputPass());
  const finish = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, uTime: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform sampler2D tDiffuse; uniform float uTime; varying vec2 vUv;
      void main(){ vec4 c = texture2D(tDiffuse, vUv); vec2 d = vUv - 0.5; d.x *= ${(W / H).toFixed(4)};
        float v = smoothstep(0.78, 0.22, length(d) * 1.15); c.rgb *= mix(0.82, 1.0, v);
        float n = fract(sin(dot(vUv * vec2(${W}.0, ${H}.0) + uTime * 61.7, vec2(12.9898, 78.233))) * 43758.5453);
        c.rgb += (n - 0.5) * 0.02; gl_FragColor = c; }` });
  composer.addPass(finish);

  const ov = new Overlay(ovc, logos), g2 = out.getContext('2d');
  const cues = subtitleCues();
  const v3 = new THREE.Vector3();
  const project3 = (p) => { v3.set(p[0], p[1], p[2]).project(camera); const on = v3.z < 1 && Math.abs(v3.x) < 1.05 && Math.abs(v3.y) < 1.05; return { x: (v3.x * 0.5 + 0.5) * W, y: (-v3.y * 0.5 + 0.5) * H, on }; };
  const fmtMoney = (v) => (v < 1e6 ? '£' + Math.round(v).toLocaleString('id-ID') : '£' + (v / 1e6).toFixed(1).replace('.', ',') + ' juta');
  const fmtH = (h) => (h < 1 ? (h * 100).toFixed(1).replace('.', ',') + ' cm' : h < 10 ? h.toFixed(2).replace('.', ',') + ' m' : h < 100 ? h.toFixed(1).replace('.', ',') + ' m' : Math.round(h).toLocaleString('id-ID') + ' m');
  const shotAt = (t) => { for (const s of SHOTS) if (t < s.t1) return s; return SHOTS[SHOTS.length - 1]; };

  function renderAt(t) {
    const shot = shotAt(t), u = Math.min(1, Math.max(0, (t - shot.t0) / shot.dur)), over = shot.over || null;
    const count = (k) => (over && k in over ? over[k] : stacks.count(k, t));
    const Hf = (k) => BASE_Y + Math.floor(count(k) + 1e-6) * UNIT_H, Mf = (k) => Math.floor(count(k) + 1e-6) * UNIT_H;
    const rect = null;
    g2.setTransform(1, 0, 0, 1, 0, 0);
    {
      setWorld(shot.world || 'stadium');
      const c = shot.cam(u, Hf);
      camera.position.set(...c.pos); camera.lookAt(...c.tgt); camera.fov = c.fov; const dist = camera.position.distanceTo(v3.set(...c.tgt));
      camera.near = Math.min(2, Math.max(0.003, dist * 0.004)); camera.far = 60000; camera.updateProjectionMatrix();
      stage.fitShadow(v3.set(...c.sh[0]).clone(), c.sh[1]);
      const sw = (k) => !!(shot.show && shot.show.includes(k));
      stacks.fa.visible = sw('fa'); stacks.old.visible = sw('old'); stacks.clegg.visible = sw('clegg'); stacks.ghosts.visible = false; props.setVisible(sw);
      SHARED_PIX.value = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) / H;
      stacks.update(t, over); stacks.ghosts.visible = sw('ghosts'); marks.monas.visible = sw('monas'); marks.burj.visible = sw('burj');
      stacks.mark.visible = stacks.mark.visible && sw('mark'); stacks.mark.scale.setScalar(Math.max(1, 40 * SHARED_PIX.value * camera.position.distanceTo(stacks.mark.position) / 2.2));
      if (world === 'plain') plain.update(t, camera);
      bokeh.enabled = !!c.dof && !LITE; if (c.dof) { bokeh.uniforms.focus.value = c.dof.focus ?? dist; bokeh.uniforms.aperture.value = c.dof.ap; bokeh.uniforms.maxblur.value = c.dof.max; }
      finish.uniforms.uTime.value = t;
      composer.render();
      g2.drawImage(glc, 0, 0);
    }
    const anchor = (o) => (o.anc ? project3(o.anc(Hf)) : null);

    ov.clear(); ov.tagMinY = OVERLAYS.some((o) => o.type === 'quote' && t >= o.t0 && t <= o.t1) ? 700 : 480;
    for (const o of OVERLAYS) {
      if (t < o.t0 - 0.01 || t > o.t1 + 0.01) continue;
      const a = o.instant ? ov.env(t, o.t0 - 1, o.t1) : ov.env(t, o.t0, o.t1); const anc = anchor(o);
      if (o.type === 'mini') ov.mini(o, a, anc);
      else if (o.type === 'reading' || o.type === 'strip') {
        const s = o.custom || o.base; let fee = s.fee, tag = s.tag || s.height, extra = null;
        if (o.count && o.base) { const n = Math.floor(count(o.base.key) + 1e-6); if (n < o.base.n) { fee = fmtMoney(n * 1000); tag = fmtH(n * UNIT_H); } else { fee = o.base.fee; tag = o.base.height; } }
        if (o.base && o.base.fee2) extra = `= ${o.base.fee2} · 200.000 keping`;
        const spec = { kit: o.custom ? '1997' : s.key, year: o.custom ? s.year : s.key, from: s.from, to: s.to, name: s.player || s.name, fee, tag, extra, x: o.x, y: o.y };
        if (o.type === 'strip') ov.strip(spec, a); else ov.reading(spec, a, anc);
      } else if (o.type === 'quote') ov.quote(o, a);
      else if (o.type === 'stamp') ov.stamp(o, o.t0, t);
      else if (o.type === 'verdict') ov.verdict(o, a, o.t0, t);
      else if (o.type === 'cta') ov.cta(a, o.t0, t);
      else if (o.type === 'poll') ov.poll(o, a, o.t0, t);
      else if (o.type === 'title') ov.title(o, a);
      else if (o.type === 'source') ov.source(o.text, a);
      else if (o.type === 'tag') ov.tag(o.text, anc, a, o.side);
      else if (o.type === 'bracket' && !rect) ov.bracket(project3(o.top), project3(o.bot), o.label, a);
      else if (o.type === 'top3') { const k = o.key, m = Mf(k), n = Math.floor(count(k) + 1e-6); const sc = project3([byKey[k].x, BASE_Y + m, 0]); sc.y = Math.max(sc.y, 40);
        ov.toplabel(sc, n >= byKey[k].n ? byKey[k].height : fmtH(m), n >= byKey[k].n ? (byKey[k].fee2 || byKey[k].fee) : fmtMoney(n * 1000), a); }
      else if (o.type === 'level3') { const p = project3(o.a), q = project3(o.b), g = ov.g; const k = Math.min(1, a * 1.4); g.save(); g.globalAlpha = a; g.strokeStyle = '#ff3b2f'; g.lineWidth = 5; g.setLineDash([16, 9]); g.shadowColor = 'rgba(0,0,0,0.45)'; g.shadowBlur = 6;
        g.beginPath(); g.moveTo(p.x - (q.x - p.x) * 0.08, p.y - (q.y - p.y) * 0.08); g.lineTo(p.x + (q.x - p.x) * 1.08 * k, p.y + (q.y - p.y) * 1.08 * k); g.stroke(); g.restore(); }
    }
    for (const q of cues) if (t >= q.t0 && t < q.t1) ov.subtitle(q.text, q.t0, t);
    if (shot.id !== 'S31' && !OVERLAYS.some((o) => o.type === 'cta' && t >= o.t0 && t <= o.t1)) ov.brandCorner(1);
    g2.drawImage(ovc, 0, 0);
    return shot.id;
  }

  window.renderAt = renderAt;
  window.renderFrame = (f) => renderAt(f / FPS);
  window.FPS = FPS; window.TOTAL = Math.round(TOTAL_SEC * FPS); window.TOTAL_SEC = TOTAL_SEC;
  window.SHOTS_INFO = SHOTS.map((s) => ({ id: s.id, t0: s.t0, t1: s.t1, plate: false }));
  LOG('pre-render'); renderAt(0); LOG('first frame');
  window.ready = true;
}
boot().catch((e) => { window.err = String(e && e.stack || e); console.log('ERR ' + window.err); });
