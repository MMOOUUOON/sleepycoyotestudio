// Sleepy Coyote Studio: scroll-driven night desert scene (three.js).
// Build: npm run build  ->  assets/app.js
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

const $ = s => document.querySelector(s);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp01 = v => Math.min(1, Math.max(0, v));
const smooth = t => t * t * (3 - 2 * t);
const easeOutBack = t => 1 + 2.7 * Math.pow(t - 1, 3) + 1.7 * Math.pow(t - 1, 2);
$('#year').textContent = new Date().getFullYear();

// ---------- manifesto words light up with scroll (works without WebGL) ----------
const scrub = $('#scrub');
scrub.innerHTML = scrub.textContent.split(' ').map(w => `<span class="w">${w}</span>`).join(' ');
const words = [...scrub.querySelectorAll('.w')];
const progressOf = el => { const r = el.getBoundingClientRect(); return clamp01(-r.top / (r.height - innerHeight)); };

// ---------- renderer ----------
const canvas = $('#scene');
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); }
catch { document.body.classList.add('loaded'); $('#finale-inner').classList.add('show'); }

if (renderer) {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.localClippingEnabled = true;
  canvas.style.background = 'none';

  const scene = new THREE.Scene();
  const fogColor = new THREE.Color('#141c2b');
  scene.fog = new THREE.FogExp2(fogColor, 0.012);
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 900);

  // sky dome: navy top, dusty rose horizon
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(500, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color('#070c18') }, mid: { value: new THREE.Color('#1b2540') }, low: { value: new THREE.Color('#5a3a3f') } },
    vertexShader: 'varying vec3 p; void main(){ p = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: 'uniform vec3 top,mid,low; varying vec3 p; void main(){ float h=p.y; vec3 c=mix(low,mid,smoothstep(-.02,.18,h)); c=mix(c,top,smoothstep(.18,.7,h)); gl_FragColor=vec4(c,1.); }',
  })));

  // stars
  const starGeo = new THREE.BufferGeometry(), sp = [];
  for (let i = 0; i < 2500; i++) {
    const t = Math.random() * Math.PI * 2, y = 0.05 + Math.random() * 0.95, r = Math.sqrt(1 - y * y);
    sp.push(Math.cos(t) * r * 420, y * 420, Math.sin(t) * r * 420);
  }
  starGeo.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
  const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: '#ffe9c9', size: 1.3, sizeAttenuation: false, fog: false, transparent: true, opacity: .85 }));
  scene.add(stars);

  // moon + glow (glow texture is a plain radial gradient)
  const moonPos = new THREE.Vector3(10, 26, -130);
  const moon = new THREE.Mesh(new THREE.SphereGeometry(7, 48, 24), new THREE.MeshBasicMaterial({ color: '#efe0c4', fog: false }));
  moon.position.copy(moonPos); scene.add(moon);
  const g = document.createElement('canvas'); g.width = g.height = 256;
  const gx = g.getContext('2d'), grad = gx.createRadialGradient(128, 128, 0, 128, 128, 128);
  grad.addColorStop(0, 'rgba(255,230,190,.55)'); grad.addColorStop(.25, 'rgba(255,210,170,.18)'); grad.addColorStop(1, 'rgba(255,200,160,0)');
  gx.fillStyle = grad; gx.fillRect(0, 0, 256, 256);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(g), blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  glow.scale.set(80, 80, 1); glow.position.copy(moonPos); scene.add(glow);

  // light
  scene.add(new THREE.HemisphereLight('#8ea3d6', '#4a2a22', 1.1));
  const moonLight = new THREE.DirectionalLight('#cdd8ff', 2.2); moonLight.position.copy(moonPos).normalize().multiplyScalar(30); scene.add(moonLight);
  const fill = new THREE.DirectionalLight('#ffd9c0', .9); fill.position.set(-4, 10, 30); scene.add(fill);
  const rim = new THREE.DirectionalLight('#ff9a6a', .7); rim.position.set(20, 6, 18); scene.add(rim);

  // desert floor with soft dunes
  const ground = new THREE.PlaneGeometry(900, 900, 160, 160); ground.rotateX(-Math.PI / 2);
  const gp = ground.attributes.position;
  for (let i = 0; i < gp.count; i++) {
    const x = gp.getX(i), z = gp.getZ(i), d = Math.hypot(x, z);
    gp.setY(i, (Math.sin(x * .045) * Math.cos(z * .038) * 1.6 + Math.sin(x * .013 + z * .02) * 3) * clamp01((d - 12) / 40));
  }
  ground.computeVertexNormals();
  scene.add(new THREE.Mesh(ground, new THREE.MeshStandardMaterial({ color: '#5b3427', roughness: 1, flatShading: true })));

  // far buttes
  const butteMat = new THREE.MeshStandardMaterial({ color: '#a4583c', roughness: 1, flatShading: true });
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + Math.random() * .3, r = 120 + Math.random() * 140, h = 6 + Math.random() * 14, w = 14 + Math.random() * 22;
    const b = new THREE.Mesh(new THREE.CylinderGeometry(w * .8, w, h, 7), butteMat);
    b.position.set(Math.cos(a) * r, h / 2 - 1, Math.sin(a) * r - 20); b.rotation.y = Math.random() * 3; scene.add(b);
  }

  // dust motes
  const dustGeo = new THREE.BufferGeometry(), dp = [];
  for (let i = 0; i < 400; i++) dp.push((Math.random() - .5) * 60, Math.random() * 14, (Math.random() - .5) * 60);
  dustGeo.setAttribute('position', new THREE.Float32BufferAttribute(dp, 3));
  const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: '#f2c9a5', size: .07, transparent: true, opacity: .55, depthWrite: false }));
  scene.add(dust);

  // "z z z" sprites
  const zc = document.createElement('canvas'); zc.width = zc.height = 128;
  const zx = zc.getContext('2d'); zx.fillStyle = '#f6e4bf'; zx.font = '700 96px Anton, Impact, sans-serif'; zx.textAlign = 'center'; zx.textBaseline = 'middle'; zx.fillText('z', 64, 70);
  const zTex = new THREE.CanvasTexture(zc);
  const zzz = [0, 1, 2].map(() => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: zTex, transparent: true, depthWrite: false })); scene.add(s); return s; });

  // puff of dust when he wakes
  const puffGeo = new THREE.BufferGeometry(), puffN = 120, puffVel = [];
  puffGeo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(puffN * 3), 3));
  const puff = new THREE.Points(puffGeo, new THREE.PointsMaterial({ color: '#f0c49c', size: .12, transparent: true, opacity: 0, depthWrite: false }));
  scene.add(puff);

  // ---------- models ----------
  const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
  const load = url => new Promise((res, rej) => loader.load(url, res, undefined, rej));
  const fit = (obj, height) => {
    const box = new THREE.Box3().setFromObject(obj), size = box.getSize(new THREE.Vector3());
    obj.scale.multiplyScalar(height / size.y);
    const b2 = new THREE.Box3().setFromObject(obj), c = b2.getCenter(new THREE.Vector3());
    obj.position.x -= c.x; obj.position.z -= c.z; obj.position.y -= b2.min.y;
    return obj;
  };

  const MESA_H = 4, MESA_TOP = MESA_H * 0.66; // the rock's flat top, in world units
  const clipPlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 99); // keeps y < constant
  // rock-coloured lid that hides the cut once the sleeper melts away
  const cap = new THREE.Mesh(new THREE.CircleGeometry(1.7, 32).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#b65a3e', roughness: 1 })); cap.visible = false;
  let mesa, airship, coyote, mixer, walk, sleeperHead = new THREE.Vector3(0, MESA_TOP + .55, 0);

  Promise.all([load('assets/models/mesa.glb'), load('assets/models/airship.glb'), load('assets/models/coyote_rig.glb'), load('assets/models/coyote_walk.glb')])
    .then(([m, a, c, w]) => {
      mesa = fit(m.scene, MESA_H);
      mesa.traverse(o => { if (o.isMesh) { o.material.clippingPlanes = [clipPlane]; o.material.color.set('#e6cfc4'); o.material.side = THREE.DoubleSide; } });
      const top = new THREE.Box3().setFromObject(mesa);
      sleeperHead.set((top.min.x + top.max.x) / 2 + .2, MESA_TOP + .7, (top.min.z + top.max.z) / 2);
      scene.add(mesa);
      cap.position.set(sleeperHead.x - .2, MESA_TOP + .03, sleeperHead.z); scene.add(cap);

      airship = fit(a.scene, 3.6); const shipWrap = new THREE.Group(); shipWrap.add(airship); airship = shipWrap;
      airship.position.set(-60, 9, -6); scene.add(airship);

      coyote = fit(c.scene, 0.95); const cWrap = new THREE.Group(); cWrap.add(coyote); coyote = cWrap;
      coyote.position.set(0, MESA_TOP - .02, 0); coyote.visible = false; scene.add(coyote);
      mixer = new THREE.AnimationMixer(c.scene);
      walk = mixer.clipAction(w.animations[0]);
      document.body.classList.add('loaded');
    })
    .catch(err => { console.error(err); document.body.classList.add('loaded'); });

  // ---------- camera choreography: one keyframe per section ----------
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const keys = [
    { el: '#top',    pos: V(-1.5, 3.6, 17), look: V(-4.2, 3.2, 0) },
    { el: '#about',  pos: V(-5.5, 4.6, 8), look: V(-3.6, 3.1, 0) },
    { el: '#games',  pos: V(2, 6.5, 16),   look: V(5.5, 8.5, -6) },
    { el: '#tools',  pos: V(0, 12, 24),    look: V(0, 4, 0) },
    { el: '#finale', pos: V(2.2, 3.6, 7.2), look: V(0, 3.0, 0) },
  ].map(k => ({ ...k, node: $(k.el) }));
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
    camera.fov = w < 700 ? 55 : 38; camera.updateProjectionMatrix(); measure();
  };
  addEventListener('resize', resize); resize();
  addEventListener('load', measure);

  // ---------- finale: wake up + walk ----------
  const finale = $('#finale-inner');
  let wakeT = -1; // seconds since wake started, -1 = asleep
  const wake = () => { if (wakeT < 0 && coyote) { wakeT = 0; resetPuff(); } };
  const sleep = () => {
    wakeT = -1; finale.classList.remove('show');
    if (coyote) { coyote.visible = false; coyote.position.set(0, MESA_TOP - .02, 0); walk.stop(); }
    clipPlane.constant = 99; puff.material.opacity = 0; cap.visible = false;
  };
  const resetPuff = () => {
    const p = puffGeo.attributes.position; puffVel.length = 0;
    for (let i = 0; i < puffN; i++) {
      p.setXYZ(i, sleeperHead.x + (Math.random() - .5) * .6, MESA_TOP + .2 + Math.random() * .3, sleeperHead.z + (Math.random() - .5) * .6);
      puffVel.push(new THREE.Vector3((Math.random() - .5) * 1.6, Math.random() * 1.4 + .3, (Math.random() - .5) * 1.6));
    }
    p.needsUpdate = true;
  };
  $('#replay').addEventListener('click', () => { sleep(); setTimeout(wake, 400); });

  // ---------- loop ----------
  const clock = new THREE.Clock();
  const tick = () => {
    const dt = Math.min(clock.getDelta(), .05), t = clock.elapsedTime, y = scrollY;

    // words
    const mp = progressOf($('#about'));
    words.forEach((w, i) => w.classList.toggle('on', mp * words.length * 1.15 > i));

    // camera between the two surrounding stops
    let i = 0; while (i < stops.length - 2 && y > stops[i + 1]) i++;
    const f = smooth(clamp01((y - stops[i]) / Math.max(1, stops[i + 1] - stops[i])));
    wantPos.lerpVectors(keys[i].pos, keys[i + 1].pos, f);
    wantLook.lerpVectors(keys[i].look, keys[i + 1].look, f);
    if (!calm) { wantPos.x += pointer.x * .8; wantPos.y -= pointer.y * .5; }

    // finale camera push while he walks
    if (wakeT >= 0) { const k = smooth(clamp01((wakeT - .5) / 5)); const tall = camera.aspect < 1; wantPos.lerp(tall ? V(0, 3.6, 8.5) : V(-1.4, 3.3, 5.4), k); wantLook.lerp(tall ? V(0, 4.3, 1) : V(-1.7, 3.1, 1), k); }
    const a = calm ? 1 : 1 - Math.pow(.0015, dt);
    camPos.lerp(wantPos, a); camLook.lerp(wantLook, a);
    camera.position.copy(camPos); camera.lookAt(camLook);

    stars.rotation.y = t * .004;
    dust.rotation.y = t * .02;

    // airship crosses the sky while the Gearheart section is on screen
    if (airship) {
      const gp2 = progressOf($('#games'));
      const s = smooth(gp2);
      airship.position.set(THREE.MathUtils.lerp(-30, 6.5, smooth(clamp01(gp2 * 4))) + s * 3, 7.6 + Math.sin(t * .9) * .25, -4);
      airship.rotation.set(Math.sin(t * .7) * .03, -.5 + s * 1.1, Math.sin(t * .9) * .04);
      airship.visible = gp2 > 0 && gp2 < 1;
    }

    // sleeping: zzz rise from his head
    zzz.forEach((z, k) => {
      const ph = ((t * .35 + k / 3) % 1);
      const show = wakeT < 0 && !calm;
      z.visible = show;
      z.position.set(sleeperHead.x + .15 + ph * .5, sleeperHead.y + ph * 1.1, sleeperHead.z + Math.sin(ph * 6 + k) * .1);
      const s = (.12 + ph * .22); z.scale.set(s, s, s);
      z.material.opacity = Math.sin(ph * Math.PI) * .9;
    });

    // reaching the bottom wakes him; leaving it puts him back to sleep
    const max = document.documentElement.scrollHeight - innerHeight;
    if (coyote) { if (y >= max - 4) wake(); else if (y < max - innerHeight * .6 && wakeT >= 0) sleep(); }

    if (wakeT >= 0 && coyote) {
      wakeT += dt;
      // the sleeper melts away top-down, the puff blooms
      clipPlane.constant = calm ? MESA_TOP + .03 : THREE.MathUtils.lerp(MESA_TOP + 1.4, MESA_TOP + .03, smooth(clamp01(wakeT / 1.1)));
      cap.visible = clipPlane.constant < MESA_TOP + 1.3;
      const pa = puffGeo.attributes.position;
      for (let n = 0; n < puffN; n++) { const v = puffVel[n]; pa.setXYZ(n, pa.getX(n) + v.x * dt, pa.getY(n) + v.y * dt, pa.getZ(n) + v.z * dt); v.y -= dt * .8; v.multiplyScalar(1 - dt * 1.2); }
      pa.needsUpdate = true;
      puff.material.opacity = calm ? 0 : Math.max(0, .9 - wakeT * .45);

      // he pops up, stretches, walks to the front edge and stops
      const pop = clamp01((wakeT - .6) / .7);
      coyote.visible = pop > 0 || calm;
      const sc = calm ? 1 : easeOutBack(pop);
      coyote.scale.set(sc, sc * (1 + Math.sin(clamp01((wakeT - 1.2) / .8) * Math.PI) * .08), sc);
      const walkT = clamp01((wakeT - 2) / 3.2);
      if (wakeT > 2 && !walk.isRunning() && walkT < 1 && !calm) walk.reset().play();
      if (walkT >= 1 && walk.isRunning()) walk.fadeOut(.4);
      coyote.rotation.y = THREE.MathUtils.lerp(-.69, -1.55, smooth(clamp01((wakeT - 5) / .9)));
      coyote.position.set(-.3 + smooth(walkT) * .6, MESA_TOP - .02, smooth(walkT) * 1.15);
      if (wakeT > 2.4 || calm) finale.classList.add('show');
    }
    if (mixer) mixer.update(dt);

    renderer.render(scene, camera);
    requestAnimationFrame(tick);
  };
  tick();
}
