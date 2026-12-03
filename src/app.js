// Sleepy Coyote Studio: scroll-driven night desk scene (three.js). Models: tools/blender/*.py
// Build: npm run build  ->  assets/app.js
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const $ = s => document.querySelector(s);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp01 = v => Math.min(1, Math.max(0, v));
const smooth = t => t * t * (3 - 2 * t);
$('#year').textContent = new Date().getFullYear();

// ---------- manifesto words light up with scroll (works without WebGL) ----------
const scrub = $('#scrub');
scrub.innerHTML = scrub.textContent.split(' ').map(w => `<span class="w">${w}</span>`).join(' ');
const words = [...scrub.querySelectorAll('.w')];
const progressOf = el => { const r = el.getBoundingClientRect(); return clamp01(-r.top / (r.height - innerHeight)); };

// ---------- reveal-on-enter for blocks marked .reveal ----------
const io = new IntersectionObserver(es => es.forEach(e => e.isIntersecting && e.target.classList.add('in')), { threshold: .2 });
document.querySelectorAll('.reveal').forEach(el => io.observe(el));

const canvas = $('#scene');
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); }
catch { document.body.classList.add('loaded'); $('#finale-inner').classList.add('show'); }

if (renderer) {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  canvas.style.background = 'none';

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#121a2c');
  const camera = new THREE.PerspectiveCamera(38, 1, 0.02, 50);

  // ---------- light: warm desk lamp, cool moon through the window, soft screen glow ----------
  scene.add(new THREE.HemisphereLight('#9fb2e6', '#3a2a24', 1.3));
  const lamp = new THREE.PointLight('#ffc27a', 5, 4, 1.6); lamp.position.set(-.72, 1.08, -.06);
  lamp.castShadow = true; lamp.shadow.mapSize.set(1024, 1024); lamp.shadow.bias = -.002; lamp.shadow.radius = 6; scene.add(lamp);
  const moon = new THREE.DirectionalLight('#9db4ff', 1.6); moon.position.set(-1.2, 2.6, -2.2); scene.add(moon);
  const screenGlow = new THREE.PointLight('#8fc0ff', .9, 1.6, 1.5); screenGlow.position.set(.35, 1.05, -.05); scene.add(screenGlow);
  const front = new THREE.DirectionalLight('#ffe6d2', .55); front.position.set(.5, 1.6, 3); scene.add(front);

  // ---------- canvas textures: night sky for the window, pictures for the monitor ----------
  const canvasTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
  const skyTex = canvasTex(512, 456, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#0b1433'); g.addColorStop(1, '#33427a'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 140; i++) { x.fillStyle = `rgba(255,240,215,${Math.random() * .8 + .2})`; x.fillRect(Math.random() * w, Math.random() * h * .8, 1.6, 1.6); }
    const m = x.createRadialGradient(360, 120, 0, 360, 120, 120); m.addColorStop(0, 'rgba(255,236,200,.5)'); m.addColorStop(1, 'rgba(255,236,200,0)');
    x.fillStyle = m; x.fillRect(0, 0, w, h); x.fillStyle = '#fbefd5'; x.beginPath(); x.arc(360, 120, 38, 0, 7); x.fill();
    x.fillStyle = '#1c2140'; x.beginPath(); x.moveTo(0, h); for (let i = 0; i <= 8; i++) x.lineTo(i * w / 8, h - 40 - Math.random() * 50); x.lineTo(w, h); x.fill();
  });
  const img = src => new Promise(res => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });
  const screenCanvas = document.createElement('canvas'); screenCanvas.width = 1024; screenCanvas.height = 578;
  const sx = screenCanvas.getContext('2d'), screenTex = new THREE.CanvasTexture(screenCanvas); screenTex.colorSpace = THREE.SRGBColorSpace; screenTex.flipY = false;
  let shots = [], logo = null, screenMode = '';
  Promise.all([img('assets/sc-logo.webp'), ...['01_titan', '03_summon', '02_airship', '07_defense'].map(n => img(`assets/gearheart-v3-${n}.webp`))])
    .then(([l, ...s]) => { logo = l; shots = s.filter(Boolean); screenMode = ''; });
  const drawScreen = (mode, t) => {
    const w = 1024, h = 578;
    if (mode === 'logo') {
      if (screenMode === 'logo') return;
      const g = sx.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#16213d'); g.addColorStop(1, '#2d3d6e'); sx.fillStyle = g; sx.fillRect(0, 0, w, h);
      if (logo) { const lw = 420, lh = lw * logo.height / logo.width; sx.drawImage(logo, (w - lw) / 2, (h - lh) / 2, lw, lh); }
    } else {
      // Gearheart: four phone shots sliding sideways
      sx.fillStyle = '#1a1424'; sx.fillRect(0, 0, w, h);
      const cw = 230, ch = cw * 16 / 9, off = (t * 40) % (cw + 24);
      for (let k = -1; k < 6; k++) { const s = shots[(k + 8) % shots.length]; if (s) sx.drawImage(s, k * (cw + 24) - off + 20, (h - ch) / 2 + 150, cw, ch); }
      const g = sx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(26,20,36,.95)'); g.addColorStop(.35, 'rgba(26,20,36,0)'); sx.fillStyle = g; sx.fillRect(0, 0, w, h);
      sx.fillStyle = '#ffd39a'; sx.font = '400 92px Anton, Impact, sans-serif'; sx.fillText('GEARHEART', 40, 120);
    }
    screenMode = mode; screenTex.needsUpdate = true;
  };

  // ---------- models ----------
  const loader = new GLTFLoader();
  const load = url => new Promise((res, rej) => loader.load(url, res, undefined, rej));
  let cub, mixer, acts = {}, sleepHead = new THREE.Vector3(-.14, .93, .06);
  const CUB_POS = new THREE.Vector3(-.2, .815, .04), CUB_SCALE = .42;

  Promise.all([load('assets/models/desk.glb'), load('assets/models/cub.glb')]).then(([d, c]) => {
    d.scene.traverse(o => {
      if (!o.isMesh) return;
      o.receiveShadow = true; o.castShadow = !/Wall|Glass|Screen/.test(o.name);
      if (o.name.startsWith('Screen')) o.material = new THREE.MeshBasicMaterial({ map: screenTex, toneMapped: false });
      if (o.name.startsWith('WindowGlass')) o.material = new THREE.MeshBasicMaterial({ map: skyTex });
    });
    scene.add(d.scene);
    cub = c.scene; cub.scale.setScalar(CUB_SCALE); cub.position.copy(CUB_POS); cub.rotation.y = -.35;
    cub.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    scene.add(cub);
    mixer = new THREE.AnimationMixer(cub);
    for (const a of c.animations) acts[a.name] = mixer.clipAction(a);
    acts.Wake.setLoop(THREE.LoopOnce); acts.Wake.clampWhenFinished = true;
    acts.Sleep.play();
    mixer.addEventListener('finished', e => { if (e.action === acts.Wake) { acts.Idle.reset().play(); acts.Wake.crossFadeTo(acts.Idle, .3, false); } });
    document.body.classList.add('loaded');
  }).catch(err => { console.error(err); document.body.classList.add('loaded'); });

  // "z z z" over the sleeper
  const zTex = canvasTex(128, 128, x => { x.fillStyle = '#fff1d6'; x.font = '400 100px Anton, Impact, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('z', 64, 70); });
  const zzz = [0, 1, 2].map(() => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: zTex, transparent: true, depthWrite: false })); scene.add(s); return s; });
  // steam over the mug + dust floating in the lamp light
  const soft = canvasTex(64, 64, (x) => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,.7)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); });
  const steam = [0, 1, 2, 3].map(() => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft, transparent: true, depthWrite: false, color: '#dfe6ff' })); scene.add(s); return s; });
  const dustGeo = new THREE.BufferGeometry(), dp = [];
  for (let i = 0; i < 160; i++) dp.push(-.72 + (Math.random() - .5) * 1.2, .8 + Math.random() * .7, (Math.random() - .5) * .8);
  dustGeo.setAttribute('position', new THREE.Float32BufferAttribute(dp, 3));
  const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: '#ffd9a8', size: .006, transparent: true, opacity: .7, depthWrite: false }));
  scene.add(dust);

  // ---------- camera choreography: one keyframe per section ----------
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const keys = [
    { el: '#top',    pos: V(-.5, 1.1, 1.45),  look: V(-.8, .97, 0) },
    { el: '#about',  pos: V(-.02, 1.0, .9),   look: V(-.62, .92, -.05) },
    { el: '#games',  pos: V(.12, 1.12, .78),   look: V(.02, 1.07, -.28) },
    { el: '#tools',  pos: V(0, 2.1, 2.6),      look: V(0, .95, 0) },
    { el: '#finale', pos: V(.1, 1.08, 1.3),    look: V(-.55, .95, 0) },
  ].map(k => ({ ...k, node: $(k.el) }));
  const tallKeys = [V(-.2, 1.25, 2.1), V(-.2, 1.15, 1.4), V(.35, 1.2, 1.2), V(0, 2.4, 3.2), V(-.2, 1.25, 1.8)];
  const tallLook = [V(-.2, 1.1, 0), V(-.2, 1.05, 0), V(.35, 1.2, -.28), V(0, .95, 0), V(-.2, 1.12, 0)];
  let stops = [];
  const measure = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    stops = keys.map((k, i) => i === keys.length - 1 ? max : Math.min(max, k.node.offsetTop + (k.node.offsetHeight - innerHeight) * .5));
    stops[0] = 0;
  };
  const camPos = keys[0].pos.clone(), camLook = keys[0].look.clone(), wantPos = new THREE.Vector3(), wantLook = new THREE.Vector3();
  const pointer = new THREE.Vector2();
  addEventListener('pointermove', e => pointer.set(e.clientX / innerWidth - .5, e.clientY / innerHeight - .5));

  const resize = () => {
    const w = innerWidth, h = innerHeight;
    renderer.setSize(w, h, false); camera.aspect = w / h;
    camera.fov = w < 700 ? 50 : 36; camera.updateProjectionMatrix(); measure();
  };
  addEventListener('resize', resize); resize();
  addEventListener('load', measure);

  // ---------- finale: he wakes up ----------
  const finale = $('#finale-inner');
  const ft = $('#finale-title span'); let n = 0;
  ft.innerHTML = ft.textContent.split(' ').map(w => `<span class="wd">${[...w].map(ch => `<span class="c">${ch}</span>`).join('')}</span>`).join(' ');
  ft.querySelectorAll('.c').forEach(c => c.style.transitionDelay = `.${n++ * 45 + 200}ms`);
  let wakeT = -1;
  const wake = () => { if (wakeT < 0 && cub) { wakeT = 0; acts.Sleep.fadeOut(.2); acts.Wake.reset().fadeIn(.2).play(); } };
  const sleep = () => {
    wakeT = -1; finale.classList.remove('show');
    if (cub) { mixer.stopAllAction(); acts.Sleep.reset().play(); cub.rotation.y = -.35; }
  };
  $('#replay').addEventListener('click', () => { sleep(); setTimeout(wake, 400); });

  // ---------- loop ----------
  const clock = new THREE.Clock();
  const tick = () => {
    const dt = Math.min(clock.getDelta(), .05), t = clock.elapsedTime, y = scrollY;
    const mq = $('.track'); if (mq) mq.style.transform = `translateX(${-((y * .35) % (mq.scrollWidth / 2))}px)`;
    const mp = progressOf($('#about'));
    words.forEach((w, i) => w.classList.toggle('on', mp * words.length * 1.15 > i));

    let i = 0; while (i < stops.length - 2 && y > stops[i + 1]) i++;
    const f = smooth(clamp01((y - stops[i]) / Math.max(1, stops[i + 1] - stops[i])));
    const tall = camera.aspect < .9;
    if (tall) { wantPos.lerpVectors(tallKeys[i], tallKeys[i + 1], f); wantLook.lerpVectors(tallLook[i], tallLook[i + 1], f); }
    else { wantPos.lerpVectors(keys[i].pos, keys[i + 1].pos, f); wantLook.lerpVectors(keys[i].look, keys[i + 1].look, f); }
    if (!calm) { wantPos.x += pointer.x * .12; wantPos.y -= pointer.y * .07; }
    if (wakeT >= 0) { const k = smooth(clamp01((wakeT - .3) / 4)); wantPos.lerp(tall ? V(-.2, 1.12, 1.5) : V(.02, 1.0, 1.0), k); wantLook.lerp(tall ? V(-.2, 1.34, 0) : V(-.5, .93, 0), k); }
    const a = calm ? 1 : 1 - Math.pow(.002, dt);
    camPos.lerp(wantPos, a); camLook.lerp(wantLook, a);
    camera.position.copy(camPos); camera.lookAt(camLook);

    // monitor: logo, or Gearheart while that section is on screen
    const gp = progressOf($('#games')), onGames = gp > 0 && gp < 1;
    drawScreen(onGames ? 'game' : 'logo', t);
    lamp.intensity = 5 + Math.sin(t * 2.1) * .08;

    zzz.forEach((z, k) => {
      const ph = (t * .3 + k / 3) % 1;
      z.visible = wakeT < 0 && !calm;
      z.position.set(sleepHead.x + .03 + ph * .12, sleepHead.y + ph * .28, sleepHead.z + Math.sin(ph * 6 + k) * .02);
      z.scale.setScalar(.025 + ph * .05); z.material.opacity = Math.sin(ph * Math.PI) * .95;
    });
    steam.forEach((s, k) => {
      const ph = (t * .18 + k / 4) % 1;
      s.position.set(.82 + Math.sin(ph * 5 + k) * .02, .88 + ph * .25, -.1); s.scale.setScalar(.05 + ph * .09);
      s.material.opacity = Math.sin(ph * Math.PI) * .22; s.visible = !calm;
    });
    dust.rotation.y = t * .03; dust.position.y = Math.sin(t * .4) * .02;

    const max = document.documentElement.scrollHeight - innerHeight;
    if (cub) { if (y >= max - 4) wake(); else if (y < max - innerHeight * .6 && wakeT >= 0) sleep(); }
    if (wakeT >= 0 && cub) {
      wakeT += dt;
      if (wakeT > 2.2 || calm) finale.classList.add('show');
      // once he's up he turns to the camera, then follows the pointer a little
      const face = smooth(clamp01((wakeT - 3) / 1)), wantY = -.35 + face * (.35 + pointer.x * .6);
      cub.rotation.y += (wantY - cub.rotation.y) * Math.min(1, dt * 4);
    }
    if (mixer) mixer.update(calm ? 0 : dt);
    if (calm && wakeT >= 0 && acts.Idle && !acts.Idle.isRunning()) { mixer.stopAllAction(); acts.Idle.play(); mixer.update(0); }

    renderer.render(scene, camera);
    requestAnimationFrame(tick);
  };
  tick();
}
