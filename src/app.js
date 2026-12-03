// Sleepy Coyote Studio: scroll-driven night desert scene (three.js).
// Build: npm run build  ->  assets/app.js
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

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

  // ---------- fuller background: mid buttes, cacti, rocks, fireflies ----------
  const rnd = (a, b) => a + Math.random() * (b - a);
  const midMat = new THREE.MeshStandardMaterial({ color: '#8f4a34', roughness: 1, flatShading: true });
  for (let i = 0; i < 14; i++) { // a nearer ring of mesas, left out of the camera's front corridor
    const a = rnd(-Math.PI, 0) + (i % 2 ? .2 : -.2), r = rnd(38, 85), h = rnd(4, 11), w = rnd(5, 11);
    const b = new THREE.Mesh(new THREE.CylinderGeometry(w * .75, w, h, 6), midMat);
    b.position.set(Math.cos(a) * r, h / 2 - .6, Math.sin(a) * r - 10); b.rotation.y = rnd(0, 3); scene.add(b);
  }
  const cactusMat = new THREE.MeshStandardMaterial({ color: '#3f5a3a', roughness: .9, flatShading: true });
  const cactus = s => {
    const c = new THREE.Group(), arm = (x, y, h) => {
      const up = new THREE.Mesh(new THREE.CapsuleGeometry(.16 * s, h, 3, 8), cactusMat); up.position.set(x, y + h / 2, 0); c.add(up);
      const el = new THREE.Mesh(new THREE.CapsuleGeometry(.14 * s, Math.abs(x) * .7, 3, 8), cactusMat); el.rotation.z = Math.PI / 2; el.position.set(x / 2, y, 0); c.add(el);
    };
    const trunk = new THREE.Mesh(new THREE.CapsuleGeometry(.26 * s, 2.4 * s, 4, 10), cactusMat); trunk.position.y = 1.4 * s; c.add(trunk);
    arm(.55 * s, rnd(.9, 1.3) * s, rnd(.6, 1) * s); if (Math.random() < .7) arm(-.5 * s, rnd(1.1, 1.6) * s, rnd(.5, .9) * s);
    return c;
  };
  const place = (o, minR, maxR) => {
    do { const a = rnd(0, Math.PI * 2), r = rnd(minR, maxR); o.position.set(Math.cos(a) * r, -.1, Math.sin(a) * r); }
    while (o.position.z > 0 && Math.abs(o.position.x + 2) < 12); // keep the camera's view of the mesa clear
    o.rotation.y = rnd(0, 6); scene.add(o); return o; };
  for (let i = 0; i < 26; i++) place(cactus(rnd(.7, 1.4)), 7, 45);
  const rockMat = new THREE.MeshStandardMaterial({ color: '#7a4232', roughness: 1, flatShading: true });
  for (let i = 0; i < 60; i++) { const s = rnd(.2, 1.1), r = place(new THREE.Mesh(new THREE.DodecahedronGeometry(s, 0), rockMat), 4, 40); r.scale.y = rnd(.5, .9); r.position.y = s * .2; }
  const flyGeo = new THREE.BufferGeometry(), fp = [];
  for (let i = 0; i < 90; i++) fp.push(rnd(-14, 14), rnd(.4, 6), rnd(-10, 12));
  flyGeo.setAttribute('position', new THREE.Float32BufferAttribute(fp, 3));
  const flies = new THREE.Points(flyGeo, new THREE.PointsMaterial({ color: '#ffc874', size: .09, transparent: true, opacity: .9, depthWrite: false, blending: THREE.AdditiveBlending }));
  scene.add(flies);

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
  let mesa, airship, sleeperHead = new THREE.Vector3(0, MESA_TOP + .55, 0);

  Promise.all([load('assets/models/mesa.glb'), load('assets/models/airship.glb')])
    .then(([m, a]) => {
      mesa = fit(m.scene, MESA_H);
      mesa.traverse(o => { if (o.isMesh) o.material.color.set('#e6cfc4'); });
      const top = new THREE.Box3().setFromObject(mesa);
      sleeperHead.set((top.min.x + top.max.x) / 2 + .2, MESA_TOP + .7, (top.min.z + top.max.z) / 2);
      scene.add(mesa);

      airship = fit(a.scene, 3.6); const shipWrap = new THREE.Group(); shipWrap.add(airship); airship = shipWrap;
      airship.position.set(-60, 9, -6); scene.add(airship);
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

  const finale = $('#finale-inner'); let endT = 0;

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

    // at the bottom: a slow push in on the sleeper, the closing words fade in
    const max = document.documentElement.scrollHeight - innerHeight, atEnd = y >= max - innerHeight * .25;
    finale.classList.toggle('show', atEnd);
    endT = atEnd ? endT + dt : 0;
    if (endT > 0) { const k = smooth(clamp01(endT / 6)) * .6; const tall = camera.aspect < 1; wantPos.lerp(tall ? V(0, 3.6, 8.5) : V(-1.4, 3.3, 5.4), k); wantLook.lerp(tall ? V(0, 4.3, 1) : V(-1.7, 3.1, 1), k); }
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
      z.visible = !calm && !!mesa;
      z.position.set(sleeperHead.x + .15 + ph * .5, sleeperHead.y + ph * 1.1, sleeperHead.z + Math.sin(ph * 6 + k) * .1);
      const s = (.12 + ph * .22); z.scale.set(s, s, s);
      z.material.opacity = Math.sin(ph * Math.PI) * .9;
    });

    flies.rotation.y = Math.sin(t * .1) * .3; flies.material.opacity = calm ? .6 : .55 + Math.sin(t * 2.3) * .35;

    renderer.render(scene, camera);
    requestAnimationFrame(tick);
  };
  tick();
}
