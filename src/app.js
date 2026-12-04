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
  const groundMesh = new THREE.Mesh(ground, new THREE.MeshStandardMaterial({ color: '#5b3427', roughness: 1, flatShading: true }));
  scene.add(groundMesh);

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

  // ---------- far silhouettes (past the fog, so drawn without it) + soft round fireflies ----------
  const rnd = (a, b) => a + Math.random() * (b - a);
  const farMat = new THREE.MeshBasicMaterial({ color: '#2a2133', fog: false });
  for (let i = 0; i < 22; i++) {
    const a = rnd(-Math.PI, .2), r = rnd(300, 380), h = rnd(10, 34), w = rnd(18, 46);
    const b = new THREE.Mesh(new THREE.CylinderGeometry(w * rnd(.55, .85), w, h, 6), farMat);
    b.position.set(Math.cos(a) * r, h / 2 - 2, Math.sin(a) * r); b.rotation.y = rnd(0, 3); scene.add(b);
  }
  const fc = document.createElement('canvas'); fc.width = fc.height = 64;
  const fx = fc.getContext('2d'), fg = fx.createRadialGradient(32, 32, 0, 32, 32, 32);
  fg.addColorStop(0, 'rgba(255,255,255,1)'); fg.addColorStop(.35, 'rgba(255,255,255,.45)'); fg.addColorStop(1, 'rgba(255,255,255,0)');
  fx.fillStyle = fg; fx.fillRect(0, 0, 64, 64);
  const flyGeo = new THREE.BufferGeometry(), fp = [], fcol = [], tint = ['#ffd27a', '#ffb36b', '#d8f08a', '#ffe7a8'].map(c => new THREE.Color(c));
  for (let i = 0; i < 70; i++) { fp.push(rnd(-14, 14), rnd(.4, 6), rnd(-10, 12)); const c = tint[i % tint.length]; fcol.push(c.r, c.g, c.b); }
  flyGeo.setAttribute('position', new THREE.Float32BufferAttribute(fp, 3));
  flyGeo.setAttribute('color', new THREE.Float32BufferAttribute(fcol, 3));
  const flies = new THREE.Points(flyGeo, new THREE.PointsMaterial({ map: new THREE.CanvasTexture(fc), vertexColors: true, size: .22, transparent: true, opacity: .9, depthWrite: false, blending: THREE.AdditiveBlending }));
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

  const MESA_H = 2.7, MESA_TOP = MESA_H; // the rock's flat top is its highest point, in world units
  let mesa, airship, props = [], sleeperHead = new THREE.Vector3(0, MESA_TOP + .55, 0);
  const pupWrap = new THREE.Group(), EYE = { x: -.25, gap: .17, y: .48, z: .6, yaw: .3, w: 1.2, h: 1.15 }; let eyes = [], wakeT = -1;

  Promise.all([load('assets/models/mesa.glb'), load('assets/models/airship.glb'), load('assets/models/coyote.glb'), load('assets/models/plants.glb')])
    .then(([m, a, c, pl]) => {
      mesa = fit(m.scene, MESA_H);
      scene.add(mesa);
      // BagaPie stylized grass / plants / cacti (owner's Blender library), coloured here, dropped onto the rock or the ground
      // a few more mesas like his, smaller and bigger, out on the plain behind (clones: no extra download)
      for (const [x, z, s, r] of [[-15, -12, .8, 1], [-26, -30, 1.5, 2.5], [14, -16, 1.1, 4], [27, -34, 1.8, .5], [-6, -36, 1.2, 3.3], [8, -48, 2.2, 5.2], [-40, -52, 2.4, 1.8]]) {
        const c2 = mesa.clone(); c2.scale.multiplyScalar(s); c2.position.set(x, -.1, z); c2.rotation.y = r; scene.add(c2);
      }
      const tint = { Stylized_Plant_004: '#7fa64a', 'Stylized_Plant_004.001': '#f2c45a', Stylized_Cactus_003: '#5f8f45', Stylized_small_Rock_001: '#9a5a45' };
      pl.scene.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.color.set(tint[o.material.name] || '#7fa64a'); o.material.flatShading = true; } });
      const kinds = n => pl.scene.children.filter(o => o.name.startsWith(n));
      const blades = kinds('Stylized_Grass'), flowers = kinds('Stylized_Plant'), cacti = kinds('Stylized_Cactus'), rocks = kinds('Stylized_Rock'), pebble = kinds('Stylized_small_Rock')[0];
      const tuft = i => i % 5 === 4 ? flowers[i % flowers.length] : blades[i % blades.length]; // mostly blades, one flower in five
      mesa.updateMatrixWorld(true);
      const ray = new THREE.Raycaster(), down = new THREE.Vector3(0, -1, 0);
      const drop = (src, x, z, s) => {
        ray.set(new THREE.Vector3(x, 20, z), down);
        const hit = ray.intersectObjects([mesa, groundMesh], true)[0]; if (!hit) return;
        const p = src.clone(); p.position.copy(hit.point); p.rotation.set(0, rnd(0, 6.3), 0); p.scale.setScalar(s); scene.add(p);
      };
      // clumps, not a sprinkle: a few on the rock's rim behind the pup, more hugging the rock's foot; the near ground (toward the camera, +z) stays bare
      const clump = (cx, cz, n, spread, s) => { for (let i = 0; i < n; i++) drop(tuft(i), cx + rnd(-spread, spread), cz + rnd(-spread, spread), s * rnd(.8, 1.15)); };
      for (const a of [2.2, 3.3, 4.4, 5.5, .2]) clump(Math.cos(a) * 1.5, Math.sin(a) * 1.5 - .2, 5, .25, 1.1); // rim
      for (let k = 0; k < 14; k++) { const a = -Math.PI + k / 14 * 6.3 + rnd(-.15, .15), r = rnd(2.7, 3.6); clump(Math.cos(a) * r, Math.sin(a) * r, 7, .45, 1.6); } // the rock's foot
      for (const [x, z] of [[-7, -3], [-11, 1], [7, -5], [10, -1], [-4, -8], [4, -10]]) clump(x, z, 9, .9, 1.5); // a few patches further out
      for (const [x, z, s] of [[-5.2, -1.5, .8], [-6.4, -.4, .55], [4.6, -3, .7], [8.5, -6, .9]]) drop(cacti[(x * 7 & 3) % cacti.length], x, z, s); // cacti to the sides, out of the text
      for (let k = 0; k < 9; k++) { const a = rnd(0, 6.3), r = rnd(2.9, 4); drop(k % 3 ? pebble : rocks[k % rocks.length], Math.cos(a) * r, Math.sin(a) * r, rnd(.25, .45)); } // stones at the rock's foot
      for (let k = 0; k < 16; k++) { const a = rnd(-Math.PI, .3), r = rnd(5, 16); drop(k % 2 ? pebble : rocks[k % rocks.length], Math.cos(a) * r, Math.sin(a) * r, rnd(.3, .9)); } // and out on the plain
      const pup = fit(c.scene, 1.35);
      pupWrap.add(pup); pupWrap.rotation.y = Math.PI + 1.05; pupWrap.position.set(0, MESA_TOP - .05, 0); scene.add(pupWrap);
      // eyes for waking up: toy-like white + pupil + glint, in a holder that scales open / shut (the model's own eyes are painted closed)
      const face = new THREE.Group(); face.rotation.y = -pupWrap.rotation.y - .09; pupWrap.add(face); // face frame: x = screen right, z = toward the camera
      const eyeGeo =new THREE.SphereGeometry(1, 20, 14), white = new THREE.MeshBasicMaterial({ color: '#fff8ec' }), dark = new THREE.MeshBasicMaterial({ color: '#2a1a14' });
      eyes = [-1, 1].map(sx => {
        const e = new THREE.Group(), lid = new THREE.Group(); e.add(lid);
        const w = new THREE.Mesh(eyeGeo, white); w.scale.set(.075, .07, .03);
        const p = new THREE.Mesh(eyeGeo, dark); p.scale.set(.045, .05, .02); p.position.z = .015;
        const gl = new THREE.Mesh(eyeGeo, white); gl.scale.setScalar(.012); gl.position.set(.015, .018, .03);
        lid.add(w, p, gl); e.position.set(EYE.x + EYE.gap * sx, EYE.y, EYE.z); e.rotation.y = sx * EYE.yaw; e.visible = false; face.add(e); return { e, lid };
      });
      sleeperHead.set(pupWrap.position.x - .3, MESA_TOP + .9, pupWrap.position.z + .4);

      props = ['PropL', 'PropR'].map(n => a.scene.getObjectByName(n)).filter(Boolean);
      airship = fit(a.scene, 4.6); const shipWrap = new THREE.Group(); shipWrap.add(airship); airship.rotation.y = -Math.PI / 2; airship = shipWrap; // nose to the left, the way it leaves
      airship.position.set(-60, 9, -6); scene.add(airship);
      document.body.classList.add('loaded');
    })
    .catch(err => { console.error(err); document.body.classList.add('loaded'); });

  // ---------- camera choreography: one keyframe per section ----------
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const keys = [
    { el: '#top',    pos: V(-1.5, 3.6, 17), look: V(-4.2, 3.2, 0), tpos: V(1, 5, 17), tlook: V(.6, 6.2, 0) },
    { el: '#about',  pos: V(-5.5, 4.6, 8), look: V(-3.6, 3.1, 0), tpos: V(-1.5, 5, 10), tlook: V(.2, 5.5, 0) },
    { el: '#games',  pos: V(2, 6.5, 16),   look: V(5.5, 8.5, -6), tpos: V(4, 6, 16), tlook: V(6.5, 5, -4) },
    { el: '#tools',  pos: V(0, 12, 24),    look: V(0, 4, 0) },
    { el: '#finale', pos: V(2.2, 3.6, 7.2), look: V(0, 3.0, 0), tpos: V(0, 4.4, 10), tlook: V(0, 5.6, 1) },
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
    // the moon sits just under the headline's right end in the first view (never behind the words): aim it through that screen point
    const lines = [...document.querySelectorAll('#hero-title span')].map(s => { const rg = document.createRange(); rg.selectNodeContents(s); return rg.getBoundingClientRect(); }); // each line's inked box
    const tl = camera.aspect < 1, c = camera.clone();
    c.position.copy(tl ? keys[0].tpos : keys[0].pos); c.lookAt(tl ? keys[0].tlook : keys[0].look); c.updateMatrixWorld();
    const D = 135, rPx = 7 / D / Math.tan(THREE.MathUtils.degToRad(c.fov / 2)) * h / 2;
    const r = lines.find(l => l.right + rPx * 2.6 < w), last = lines[lines.length - 1]; // the highest line with room on its right; none: under the last line
    const sx = r ? r.right + rPx * 1.4 : last.left + last.width * .75, sy = scrollY + (r ? (r.top + r.bottom) / 2 : last.bottom + rPx * 1.25);
    const dir = new THREE.Vector3(sx / w * 2 - 1, 1 - sy / h * 2, .5).unproject(c).sub(c.position).normalize();
    moon.position.copy(c.position).addScaledVector(dir, D); glow.position.copy(moon.position);
  };
  addEventListener('resize', resize); resize();
  addEventListener('load', resize); // fonts in: the headline's box is final

  const finale = $('#finale-inner'); let endT = 0;

  // at the end, a tap on the sleeper wakes him for a moment (eyes open, a blink, drowsy, back to sleep)
  const tapRay = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const onPup = e => { if (endT <= 0 || !eyes.length) return false; ndc.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); tapRay.setFromCamera(ndc, camera); return tapRay.intersectObject(pupWrap, true).length > 0; };
  addEventListener('pointerdown', e => { if (wakeT < 0 && onPup(e)) wakeT = 0; });
  addEventListener('pointermove', e => { document.documentElement.style.cursor = onPup(e) ? 'pointer' : ''; });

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
    const tl = camera.aspect < 1, P = k => tl && k.tpos || k.pos, L = k => tl && k.tlook || k.look; // phones get their own framing
    wantPos.lerpVectors(P(keys[i]), P(keys[i + 1]), f);
    wantLook.lerpVectors(L(keys[i]), L(keys[i + 1]), f);
    if (!calm) { wantPos.x += pointer.x * .8; wantPos.y -= pointer.y * .5; }

    // at the bottom: a slow push in on the sleeper, the closing words fade in
    const max = document.documentElement.scrollHeight - innerHeight, atEnd = y >= max - innerHeight * .25;
    finale.classList.toggle('show', atEnd);
    endT = atEnd ? endT + dt : 0;
    if (endT > 0) { const k = smooth(clamp01(endT / 6)) * .6; const tall = camera.aspect < 1; wantPos.lerp(tall ? V(0, 4.2, 8.5) : V(-1.4, 3.3, 5.4), k); wantLook.lerp(tall ? V(0, 5.4, 1) : V(-1.7, 3.1, 1), k); }
    const a = calm ? 1 : 1 - Math.pow(.0015, dt);
    camPos.lerp(wantPos, a); camLook.lerp(wantLook, a);
    camera.position.copy(camPos); camera.lookAt(camLook);

    stars.rotation.y = t * .004;
    dust.rotation.y = t * .02;

    // airship crosses the sky while the Gearheart section is on screen
    if (airship) {
      const gp2 = progressOf($('#games'));
      const s = smooth(gp2);
      // drifts in out of the far haze on the right, bobs a while, then sails off up and away to the left
      const k = calm ? 1 : 1 - Math.pow(1 - clamp01(gp2 / .35), 3), q = calm ? 0 : Math.pow(clamp01((gp2 - .68) / .32), 2);
      airship.position.set(THREE.MathUtils.lerp(22, 6.5, k) + s * 1.5 - q * 46, THREE.MathUtils.lerp(15, 7.6, k) + q * 16 + Math.sin(t * .9) * .45 + Math.sin(t * .37) * .2, THREE.MathUtils.lerp(-90, -4, k) - q * 80);
      airship.rotation.set(Math.sin(t * .7) * .06, THREE.MathUtils.lerp(-1.4, -.5, k) + s * .6 + q * 1.4, Math.sin(t * .9 + 1) * .07 + (1 - k) * .12 - q * .12);
      airship.visible = gp2 > 0 && gp2 < 1;
      for (const p of props) p.rotation.x += dt * (calm ? 2 : 9 + q * 10); // propellers turn, faster as it leaves
    }

    // sleeping: zzz rise from his head
    zzz.forEach((z, k) => {
      const ph = ((t * .35 + k / 3) % 1);
      z.visible = !calm && !!mesa && wakeT < 0;
      z.position.set(sleeperHead.x + .15 + ph * .5, sleeperHead.y + ph * 1.1, sleeperHead.z + Math.sin(ph * 6 + k) * .1);
      const s = (.12 + ph * .22); z.scale.set(s, s, s);
      z.material.opacity = Math.sin(ph * Math.PI) * .9;
    });

    if (wakeT >= 0) {
      const T = wakeT += dt, droop = .5 + .14 * Math.sin((T - 1.2) * 2.4) - (T - 1.2) * .06; // half-shut, nodding, sinking
      const open = T < .25 ? T / .25 : T < 1.2 ? (T > .8 && T < .92 ? 0 : 1) : T < 4.2 ? droop : Math.max(0, droop * (1 - (T - 4.2) / .5));
      for (const { e, lid } of eyes) { e.visible = open > .02; lid.scale.set(EYE.w, Math.max(open, .001) * EYE.h, 1); }
      pupWrap.position.y = MESA_TOP - .05 + (T < .4 ? Math.sin(T / .4 * Math.PI) * .08 : 0);
      pupWrap.rotation.z = T > 1.2 && T < 4.7 ? Math.sin((T - 1.2) * 1.6) * .04 * Math.sin((T - 1.2) / 3.5 * Math.PI) : 0;
      if (T > 4.8) { wakeT = -1; pupWrap.position.y = MESA_TOP - .05; }
    }

    flies.rotation.y = Math.sin(t * .1) * .3; flies.material.opacity = calm ? .6 : .55 + Math.sin(t * 2.3) * .35;

    renderer.render(scene, camera);
    requestAnimationFrame(tick);
  };
  tick();
}
