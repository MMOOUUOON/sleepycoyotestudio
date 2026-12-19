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
// word spans for the scroll reveal; Segmenter also splits Chinese and Japanese, which have no spaces
scrub.innerHTML = [...new Intl.Segmenter(document.documentElement.lang, { granularity: 'word' }).segment(scrub.textContent)].map(({ segment, isWordLike }) => isWordLike ? `<span class="w">${segment}</span>` : segment).join('');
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
  const dune = (x, z) => (Math.sin(x * .045) * Math.cos(z * .038) * 1.6 + Math.sin(x * .013 + z * .02) * 3) * clamp01((Math.hypot(x, z) - 12) / 40);
  const ground = new THREE.PlaneGeometry(900, 900, 160, 160); ground.rotateX(-Math.PI / 2);
  const gp = ground.attributes.position;
  for (let i = 0; i < gp.count; i++) {
    const x = gp.getX(i), z = gp.getZ(i), d = Math.hypot(x, z);
    gp.setY(i, dune(x, z));
  }
  ground.computeVertexNormals();
  const groundMesh = new THREE.Mesh(ground, new THREE.MeshStandardMaterial({ color: '#5b3427', roughness: 1, flatShading: true }));
  scene.add(groundMesh);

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
  const pupWrap = new THREE.Group();
  let mixer, sleepAct, stirAct, nextStir = 18;
  const stir = () => { if (!stirAct || stirAct.isRunning()) return; stirAct.reset().play(); sleepAct.crossFadeTo(stirAct, .6, false); };
  const lanternLight = new THREE.PointLight('#ffa552', 5, 7, 1.6);

  Promise.all([load('/assets/models/mesa.glb'), load('/assets/models/airship.glb'), load('/assets/models/coyote-rig.glb'), load('/assets/models/plants.glb'), load('/assets/models/rose.glb'), load('/assets/models/saguaro.glb'), load('/assets/models/pear.glb'), load('/assets/models/lantern.glb')])
    .then(([m, a, c, pl, fl, sg, pp, ln]) => {
      mesa = fit(m.scene, MESA_H);
      scene.add(mesa);
      // far buttes = big clones of his mesa out in the fog, so they read as a soft backdrop (owner 12-05: the near red clones sat behind the text)
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * Math.PI * 2 + rnd(-.12, .12), r = rnd(75, 140), c2 = mesa.clone();
        c2.scale.multiplyScalar(rnd(3, 7)); c2.position.set(Math.cos(a) * r, -.5, Math.sin(a) * r - 20); c2.rotation.y = rnd(0, 6.3); scene.add(c2);
      }
      // Little-Prince staging (owner 12-06: "한두개만.. 어린왕자의 여우와 장미꽃처럼"): one rose by the pup
      const blades = pl.scene.children.filter(o => o.name.startsWith('Stylized_Grass'));
      for (const b of blades) b.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.color.set('#7fa64a'); o.material.flatShading = true; } });
      fl.scene.traverse(o => { if (o.isMesh) { o.material.emissive.set('#ffffff'); o.material.emissiveMap = o.material.map; o.material.emissiveIntensity = .3; } }); // holds its red at night
      mesa.updateMatrixWorld(true);
      const ray = new THREE.Raycaster(), down = new THREE.Vector3(0, -1, 0);
      const drop = (src, x, z, s, r) => {
        ray.set(new THREE.Vector3(x, 20, z), down);
        const hit = mesa && ray.intersectObject(mesa, true)[0]; if (!hit) return;
        const p = src.clone(); p.position.copy(hit.point); p.rotation.y = r; p.scale.setScalar(s); scene.add(p);
      };
      const rose = new THREE.Group(); rose.add(fit(fl.scene, .85)); // wrapped: drop() sets the clone's scale, the fit lives inside
      drop(rose, .95, .3, 1, .3); // grass round the pup and the rose (owner 12-06: "주변에 풀 좀 심어줘"), BagaPie blades only
      for (const [x, z, s] of [[1.05, .45, 1.2], [.8, .15, .9], [1.15, -.1, 1], [-.95, .3, 1.1], [-1.1, -.15, .9], [-.7, .65, .8], [-.4, -.75, 1], [.45, -.7, .9], [.25, .8, .7]]) drop(blades[Math.abs(Math.round(x * 7 + z * 3)) % blades.length], x, z, s * 1.6, rnd(0, 6.3));
      const named = Object.fromEntries(pl.scene.children.map(o => [o.name, o])); // before the stones below get re-parented
      // stones (owner 12-06: "돌맹이도 넣고 꾸며줘 스케일 잘 맞게"): BagaPie rocks, each fitted to 1 unit tall so the drop scale is its height in metres-ish (the pup is 1.35)
      const stone = pl.scene.children.filter(o => /Stylized_(small_)?Rock/.test(o.name)).map(o => { o.traverse(m => { if (m.isMesh) { m.material = m.material.clone(); m.material.color.set('#8a5444'); m.material.flatShading = true; } }); o.position.set(0, 0, 0); const g = new THREE.Group(); g.add(fit(o, 1)); return g; });
      for (const [x, z, h, k] of [[1.2, .15, .28, 0], [.75, .6, .09, 4], [.6, .5, .06, 4], [-1.15, .45, .2, 1], [-.85, .7, .07, 4], [-1.05, -.45, .32, 2], [.2, -.85, .14, 3], [.55, -.8, .07, 4]]) drop(stone[k % stone.length], x, z, h, rnd(0, 6.3));
      // Moon garden. Two windblown banks leave a winding approach to the den.
      const banks = [[-3.6, .45, 2.2, 1.45, .34], [3.85, -1.3, 2.4, 1.8, .43],
        [2.5, 2.15, 1.65, 1.1, .2], [-5.9, 4.7, 2, 1.1, .22], [6.2, -4.2, 2, 1.3, .26]];
      const sandHeight = (x, z) => .012 + banks.reduce((h, [cx, cz, w, d, rise]) =>
        h + rise * Math.exp(-(((x - cx) / w) ** 2 + ((z - cz) / d) ** 2)), 0);

      // Paint wind streaks, footprints and soft contact shadows into one sand texture.
      const sand = document.createElement('canvas'); sand.width = sand.height = 1024;
      const ink = sand.getContext('2d');
      ink.translate(512, 512); ink.scale(1024 / 22, 1024 / 22);
      const wash = (x, z, w, d, color, turn = 0) => {
        ink.save(); ink.translate(x, z); ink.rotate(turn); ink.scale(w, d);
        const fade = ink.createRadialGradient(0, 0, 0, 0, 0, 1);
        fade.addColorStop(0, color); fade.addColorStop(1, color.slice(0, 7) + '00');
        ink.fillStyle = fade; ink.fillRect(-1, -1, 2, 2); ink.restore();
      };
      wash(0, 0, 10.8, 9.7, '#d68659');
      for (const [x, z, w, d] of banks) wash(x, z, w * 2, d * 2, '#d08a65df', -.25);
      // Tapered arcs follow the lee edges of the banks.
      for (const [x, z, scale, turn] of [[-4.8, 1.4, 1.2, .18], [3.3, 2.9, 1, -.35],
        [4, -2.1, 1.4, -.52], [-5.6, 5.2, .85, -.2], [-1.1, 4, .6, .2], [4.1, 6.8, 1.05, -.35]]) {
        ink.save(); ink.translate(x, z); ink.rotate(turn); ink.scale(scale, scale);
        for (const [offset, color] of [[0, '#f3aa7566'], [.16, '#7c423a55'], [.35, '#ffc58157']]) {
          ink.translate(.25, offset); ink.scale(.87, .92); ink.fillStyle = color;
          ink.beginPath(); ink.moveTo(-2.7, -.95);
          ink.bezierCurveTo(-1.7, .38, .2, .14, 2.7, -.24);
          ink.bezierCurveTo(.3, .32, -1.85, .5, -2.7, -.95); ink.fill();
        }
        ink.restore();
      }
      // Alternating little paw prints turn in towards the shelter of the rock.
      const trail = [[3.65, 8.4], [3.1, 7.8], [2.4, 7.25], [1.72, 6.82], [.96, 6.46],
        [.22, 6.12], [-.42, 5.68], [-.89, 5.12], [-1.08, 4.44], [-.94, 3.77], [-.61, 3.14], [-.22, 2.62]];
      trail.forEach(([x, z], i) => {
        const [nx, nz] = trail[i + 1] || [0, 2];
        ink.globalAlpha = Math.min(1, (i + .2) / 4);
        wash(x, z, 1.65, 1.2, '#ecaa7166');
        ink.save(); ink.translate(x, z); ink.rotate(Math.atan2(nx - x, z - nz));
        ink.translate(i % 2 ? .15 : -.15, 0);
        for (const [u, v, r] of [[0, .035, .112], [-.118, -.07, .045], [-.044, -.13, .05], [.044, -.13, .05], [.118, -.07, .045]]) {
          ink.fillStyle = '#ffca905e'; ink.beginPath(); ink.arc(u, v + .028, r, 0, Math.PI * 2); ink.fill();
          ink.fillStyle = '#67352ec9'; ink.beginPath(); ink.arc(u, v, r, 0, Math.PI * 2); ink.fill();
        }
        ink.restore();
      });
      ink.globalAlpha = 1;
      wash(-.2, 1, 3.65, 3.25, '#311c30');
      wash(0, 0, 3.15, 3.15, '#301627');

      // Batch the sculpted parts by shape. A shaded root and a lighter tip give
      // each leaf and cactus pad depth even on its side away from the moon.
      const pads = [], stones = [], leaves = [], petals = [], freckles = [], lights = [];
      const part = (batch, color, x, y, z, w, h, d, yaw = 0, tilt = 0, pitch = 0) => {
        const t = new THREE.Object3D();
        t.position.set(x, y, z); t.scale.set(w, h, d); t.rotation.set(pitch, yaw, tilt, 'YXZ');
        t.updateMatrix(); batch.push([t.matrix, color]);
      };
      const bloom = (x, y, z, r) => {
        for (let i = 0; i < 5; i++) {
          const a = i * Math.PI * .4;
          part(petals, i % 2 ? '#ff9966' : '#ff7276', x + Math.sin(a) * r * .56, y, z + Math.cos(a) * r * .56,
            r * .5, r * .32, r * .78, a, 0, -.82 + .29 * Math.cos(a));
        }
        part(petals, '#ffdf8e', x, y + r * .38, z, r * .46, r * .44, r * .46);
        lights.push(x, y + r * .48, z);
      };
      // Jointed prickly pears, with a few salmon-coloured flowers on the new growth.
      const pear = (x, z, s, yaw, branching) => {
        const y = sandHeight(x, z), cos = Math.cos(yaw), sin = Math.sin(yaw);
        wash(x, z + .24, s * 1.2, s * .72, '#26182b');
        const paddle = (u, v, depth, w, h, tilt, color, flower = 0) => {
          const cx = x + s * (u * cos + depth * sin), cy = y + s * v;
          const cz = z + s * (depth * cos - u * sin);
          part(pads, color, cx, cy, cz, w * s, h * s, w * s * .48, yaw, tilt);
          const spot = (a, b, d) => {
            const dx = (a * w * Math.cos(tilt) - b * h * Math.sin(tilt)) * s;
            const dy = (a * w * Math.sin(tilt) + b * h * Math.cos(tilt)) * s;
            return [cx + cos * dx + sin * d, cy + dy, cz - sin * dx + cos * d];
          };
          for (const [a, b] of [[0, .64], [-.44, .29], [.44, .29], [0, -.04], [-.44, -.38], [.44, -.38]]) {
            const r = w * s * .074;
            part(freckles, '#f5d68b', ...spot(a, b, w * s * .48 * Math.sqrt(1 - a * a - b * b)), r, r * 1.35, r);
          }
          if (flower) bloom(...spot(0, 1, 0), flower * s);
        };
        paddle(0, .46, 0, .43, .63, .13, '#438474');
        if (branching) {
          paddle(-.46, 1.08, -.02, .35, .54, .65, '#60a184');
          paddle(-.78, 1.73, 0, .26, .4, .12, '#96b879', .16);
          paddle(.19, 1.4, -.08, .42, .65, -.32, '#529e88');
          paddle(.36, 2.26, -.06, .31, .47, .08, '#83ba89', .2);
          paddle(.81, 1.92, -.03, .23, .35, -.76, '#91b576');
          paddle(.55, .78, .21, .31, .48, -.87, '#78b484', .135);
        } else {
          paddle(-.36, 1.27, -.1, .45, .64, .42, '#5fa884');
          paddle(-.94, 1.57, -.04, .25, .4, 1.08, '#87b77a');
          paddle(-.45, 2.03, -.12, .27, .4, -.3, '#8cbd8a', .22);
          paddle(.45, .84, .08, .36, .54, -.63, '#659f79', .14);
        }
      };
      pear(3.55, -1.65, .91, .12, true);
      pear(-3.43, -.1, .73, -.26, false);
      pear(6.45, -4.3, .42, .68, false);

      // Folded, arching agave leaves. Outer leaves fan out low over the stones.
      const blade = new THREE.SphereGeometry(1, 6, 6), bp = blade.attributes.position;
      for (let i = 0; i < bp.count; i++) {
        const t = (bp.getY(i) + 1) / 2;
        bp.setXYZ(i, bp.getX(i) * (1.4 - t), t, bp.getZ(i) * .24 + t * t * 1.6);
      }
      blade.computeVertexNormals();
      const agave = (x, z, s, turn, gold = false) => {
        wash(x, z + .12, s * 1.25, s * .75, '#2a1930');
        const colors = gold ? ['#bc743d', '#e7a655', '#ffcf77'] : ['#458883', '#68aea2', '#a5cfad'];
        const y = sandHeight(x, z) - .04;
        for (let i = 0; i < 13; i++) {
          const k = i < 7 ? 0 : i < 11 ? 1 : 2, a = turn + i * 2.4;
          const h = s * (.76 + Math.sin(5 * a) * .1 + k * .12);
          part(leaves, colors[k], x, y, z, h * (gold ? .075 : .18), h, h * .26, a, 0, .56 - k * .4);
        }
      };
      for (const v of [
        [-4.78, .28, .66, 1], [-4.47, .85, .39, 2, true], [-2.98, 1.04, 1, .7],
        [-2.13, 1.95, .5, 2.5], [-1.83, 2.28, .32, 0, true], [-6.83, -2.9, .55, 1],
        [2.98, -.35, .56, 0, true], [4.64, -1.1, 1.06, 2], [5.24, -1.54, .55, 1],
        [2.05, 2.04, .84, 1.4], [2.81, 2.45, .42, .7, true], [3.67, 1.89, .48, 0],
        [7.03, -4.1, .68, .2], [-5.7, 4.83, .83, .1], [-5.08, 4.68, .42, 1, true],
        [4.55, 4.48, .44, .8], [-3.99, -.25, .71, 1], [3.59, -.73, .52, .5],
      ]) agave(...v);

      // Low, overlapping shelves of weathered sandstone.
      for (const [x, z, r, turn] of [[-4, .96, .73, .3], [-2.33, 1.58, .43, -.5], [-6.1, -2.7, .59, .7],
        [4.1, -.28, .88, -.42], [5.42, -3.4, .52, .7], [2.97, 1.94, .55, .2],
        [1.16, 2.55, .27, -.5], [-6.47, 4.6, .74, -.19], [4.85, 4.6, .36, .7]]) {
        wash(x, z + .16, r * 2.3, r * 1.32, '#30192ae0', turn);
        for (const [u, v, size, color] of [[0, 0, 1, '#98615a'], [-.87, .38, .53, '#bc795c'],
          [.83, .57, .36, '#ce8763'], [1.46, .46, .16, '#ecab70'], [-1.47, .65, .21, '#99605a']]) {
          const dx = x + r * (u * Math.cos(turn) - v * Math.sin(turn)), dz = z + r * (v * Math.cos(turn) + u * Math.sin(turn));
          const w = size * r;
          part(stones, color, dx, sandHeight(dx, dz) + w * .13, dz, w, w * (.51 + turn * .23), w * .74, -turn, turn * .38, u * .31);
        }
      }
      for (const [x, z, r] of [[-3.68, 1.5, .14], [-3.42, 1.58, .1], [-3.57, 1.73, .08],
        [1.72, 2.6, .14], [1.95, 2.73, .1], [4.87, .26, .13], [-5.54, 5.22, .13]]) {
        wash(x, z, .57, .46, '#ff943880');
        bloom(x, sandHeight(x, z) + r * .48, z, r);
      }

      const bank = new THREE.PlaneGeometry(22, 22, 80, 80).rotateX(-Math.PI / 2);
      const verts = bank.attributes.position;
      for (let i = 0; i < verts.count; i++) verts.setY(i, sandHeight(verts.getX(i), verts.getZ(i)));
      bank.computeVertexNormals();
      const sandMap = new THREE.CanvasTexture(sand); sandMap.colorSpace = THREE.SRGBColorSpace;
      scene.add(new THREE.Mesh(bank, new THREE.MeshStandardMaterial({ map: sandMap, transparent: true, depthWrite: false, roughness: 1 })));

      const batch = (parts, geo, glow = false) => {
        const pos = geo.attributes.position, colors = [];
        for (let i = 0; i < pos.count; i++) {
          const t = geo === blade ? pos.getY(i) : (pos.getY(i) + 1) / 2;
          const shade = glow ? .58 + .62 * t : .31 + .99 * t;
          colors.push(shade, shade, shade);
        }
        geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
        const mat = glow ? new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }) :
          new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .84, flatShading: parts === stones });
        const mesh = new THREE.InstancedMesh(geo, mat, parts.length);
        parts.forEach(([matrix, color], i) => {
          mesh.setMatrixAt(i, matrix); mesh.setColorAt(i, new THREE.Color(color));
        });
        scene.add(mesh);
      };
      batch(pads, new THREE.SphereGeometry(1, 14, 10));
      batch(freckles, new THREE.IcosahedronGeometry(1));
      batch(leaves, blade);
      batch(stones, new THREE.DodecahedronGeometry(1));
      batch(petals, new THREE.SphereGeometry(1, 8, 6), true);
      const pollen = new THREE.BufferGeometry();
      pollen.setAttribute('position', new THREE.Float32BufferAttribute(lights, 3));
      scene.add(new THREE.Points(pollen, new THREE.PointsMaterial({ map: flies.material.map, color: '#ffb650',
        size: 1.32, transparent: true, opacity: .32, depthWrite: false, blending: THREE.AdditiveBlending })));
      // a little lantern keeping watch beside him, with its own warm light
      const lantern = new THREE.Group(); lantern.add(fit(ln.scene, .55)); drop(lantern, -.8, .45, 1, .4);
      lanternLight.position.set(-.8, MESA_TOP + .35, .45); scene.add(lanternLight);
      // rigged coyote (owner 12-12: "아예 분리해서 모션"): Blender bones for body, head, both ears and a 4-bone tail; clips Sleep (8 s loop) and Stir (5.5 s snuggle; the head pivots on the chin so nothing stretches)
      c.scene.traverse(o => { if (o.isSkinnedMesh) o.frustumCulled = false; });
      mixer = new THREE.AnimationMixer(c.scene);
      const clip = n => mixer.clipAction(THREE.AnimationClip.findByName(c.animations, n));
      sleepAct = clip('Sleep').play(); stirAct = clip('Stir'); stirAct.setLoop(THREE.LoopOnce, 1);
      mixer.addEventListener('finished', () => { sleepAct.reset().play(); stirAct.crossFadeTo(sleepAct, .8, false); });
      const pup = fit(c.scene, 1.35);
      pupWrap.add(pup); pupWrap.rotation.y = Math.PI + 1.05; pupWrap.position.set(0, MESA_TOP - .05, 0); scene.add(pupWrap);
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
    if (atEnd && !finale.classList.contains('show') && !calm) stir(); // reaching the end wakes him for a moment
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
      z.visible = !calm && !!mesa;
      z.position.set(sleeperHead.x + .15 + ph * .5, sleeperHead.y + ph * 1.1, sleeperHead.z + Math.sin(ph * 6 + k) * .1);
      const s = (.12 + ph * .22); z.scale.set(s, s, s);
      z.material.opacity = Math.sin(ph * Math.PI) * .9;
    });


    if (mixer && !calm) { mixer.update(dt); if (t > nextStir) { stir(); nextStir = t + 25 + Math.random() * 20; } } // now and then he snuggles into his paws
    lanternLight.intensity = calm ? 5 : 5 + Math.sin(t * 7.3) * .25 + Math.sin(t * 13.1) * .15; // soft flicker
    flies.rotation.y = Math.sin(t * .1) * .3; flies.material.opacity = calm ? .6 : .55 + Math.sin(t * 2.3) * .35;

    renderer.render(scene, camera);
    requestAnimationFrame(tick);
  };
  tick();
}
