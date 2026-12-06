// Khmer 2.5D kit: lit low-poly 3D sets + flat round-head 2D characters on cards.
import * as THREE from './three.module.js';

export { THREE };
export const W = 1080, H = 1920;

// ---------- renderer / scene ----------
export function setup({ sky = ['#0b1030', '#3a1f4a', '#c0502a'], fog = '#2a1a33', fogNear = 30, fogFar = 140 } = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(W, H);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  document.getElementById('stage').appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  scene.background = gradientTexture(sky);
  scene.fog = new THREE.Fog(fog, fogNear, fogFar);
  const camera = new THREE.PerspectiveCamera(35, W / H, 0.1, 500);
  if (STYLE === 'novel') novelPass(renderer);
  return { renderer, scene, camera };
}

// ---------- "graphic novel" look (user's reference, Dec 2026): ink edges, muted painted colour, paper/brush grain ----------
export let STYLE = new URLSearchParams(location.search).get('style') || 'novel';
function novelPass(renderer) {
  const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 });
  rt.depthTexture = new THREE.DepthTexture(W, H);
  const mat = new THREE.ShaderMaterial({
    uniforms: { tC: { value: rt.texture }, tD: { value: rt.depthTexture }, res: { value: new THREE.Vector2(W, H) }, near: { value: 0.1 }, far: { value: 500 }, expo: { value: 1.1 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `
      uniform sampler2D tC, tD; uniform vec2 res; uniform float near, far, expo; varying vec2 vUv;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
        return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
      float fbm(vec2 p){ float v = 0., a = .5; for (int i = 0; i < 5; i++){ v += a*noise(p); p *= 2.03; a *= .5; } return v; }
      float lin(float d){ float z = d*2.-1.; return 2.*near*far/(far+near-z*(far-near)); }
      vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14), 0., 1.); }
      vec3 tone(vec2 uv){ return pow(aces(texture2D(tC, uv).rgb*expo), vec3(1./2.2)); }
      float lum(vec3 c){ return dot(c, vec3(.299,.587,.114)); }
      void main(){
        vec2 px = 1./res;
        float dz = lin(texture2D(tD, vUv).r);
        // painted wobble: small brushy displacement, stronger far away (backgrounds), none on near characters
        float far01 = smoothstep(15., 80., dz);
        vec2 w = (vec2(fbm(vUv*vec2(40.,70.)), fbm(vUv*vec2(40.,70.)+7.3)) - .5) * px * (1.5 + 5.*far01);
        vec2 uv = vUv + w;
        vec3 c = tone(uv);
        // ink: colour + depth edges (Sobel), thinner and lighter with distance
        float gx = 0., gy = 0., dx = 0., dy = 0.;
        for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) {
          vec2 o = vec2(float(i), float(j)) * px * 1.3;
          float l = lum(tone(uv + o)); float d = lin(texture2D(tD, uv + o).r);
          float kx = float(i) * (j == 0 ? 2. : 1.), ky = float(j) * (i == 0 ? 2. : 1.);
          gx += l*kx; gy += l*ky; dx += d*kx; dy += d*ky; }
        float e = smoothstep(.22, .55, length(vec2(gx, gy))) * .8 + smoothstep(.5, 1.5, length(vec2(dx, dy)) / max(dz, 1.) * 8.) ;
        e = clamp(e, 0., 1.) * mix(.95, .45, far01);
        // muted grade: desaturate, cool grey-violet shadows, warm soft highlights, lifted blacks
        float L = lum(c);
        c = mix(c, vec3(L), .2);
        c = mix(c * vec3(.84, .86, .98), c * vec3(1.02, 1.0, .97), smoothstep(.2, .8, L));
        c = (c - .5) * 1.12 + .5;
        c = mix(vec3(.04, .035, .05), vec3(.97, .96, .93), clamp(c, 0., 1.));
        // flat-ish colour with a little volume: soft posterize of value
        float L2 = lum(c); float q = floor(L2 * 6. + .5) / 6.; c *= mix(1., (q + .02) / (L2 + .02), .35);
        // paper + brush grain
        float g = fbm(vUv * vec2(260., 460.)) - .5, b = fbm(vUv * vec2(6., 10.) + 3.) - .5;
        c *= 1. + g * .10 + b * .12;
        c = mix(c, vec3(.14, .09, .07), e);
        gl_FragColor = vec4(c, 1.);
      }`,
    depthTest: false, depthWrite: false, toneMapped: false,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat), qs = new THREE.Scene(), qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); qs.add(quad);
  const orig = renderer.render.bind(renderer), painted = new WeakSet();
  renderer.render = (scene, camera) => {
    if (!painted.has(scene)) { painted.add(scene); paintScene(scene); }
    mat.uniforms.near.value = camera.near; mat.uniforms.far.value = camera.far; mat.uniforms.expo.value = renderer.toneMappingExposure;
    renderer.setRenderTarget(rt); orig(scene, camera); renderer.setRenderTarget(null); orig(qs, qc);
  };
}

export function gradientTexture(stops) {
  const c = document.createElement('canvas'); c.width = 4; c.height = 512;
  const g = c.getContext('2d'); const gr = g.createLinearGradient(0, 0, 0, 512);
  stops.forEach((s, i) => gr.addColorStop(i / (stops.length - 1), s));
  g.fillStyle = gr; g.fillRect(0, 0, 4, 512);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

const flat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.9, ...extra });
const shade = (m) => { m.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); return m; };

// ---------- sets ----------
export function ground(scene, color = '#3b3524', size = 400) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), flat(color));
  m.rotation.x = -Math.PI / 2; m.receiveShadow = true; scene.add(m); return m;
}

export function water(scene, color = '#1c2c4a', y = 0.02, size = 400) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size, 60, 60),
    new THREE.MeshStandardMaterial({ color, roughness: 0.15, metalness: 0.4, flatShading: true }));
  m.rotation.x = -Math.PI / 2; m.position.y = y; m.receiveShadow = true; scene.add(m);
  const base = m.geometry.attributes.position.array.slice();
  m.userData.tick = (t) => {
    const p = m.geometry.attributes.position.array;
    for (let i = 0; i < p.length; i += 3) p[i + 2] = Math.sin(base[i] * 0.3 + t * 1.5) * 0.12 + Math.cos(base[i + 1] * 0.25 + t) * 0.1;
    m.geometry.attributes.position.needsUpdate = true; m.geometry.computeVertexNormals();
  };
  return m;
}

// Khmer temple tower (prasat): stacked square tiers with a lotus-bud top.
export function prasat(scene, { x = 0, z = 0, s = 1, color = '#8d7c63' } = {}) {
  const g = new THREE.Group(); const mat = flat(color);
  let y = 0; const tiers = [[3.2, 1.2], [2.8, 2.6], [2.3, 1.0], [2.0, 1.0], [1.6, 0.9], [1.25, 0.8], [0.9, 0.7]];
  tiers.forEach(([w, h]) => {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.62, w * 0.7, h, 4, 1), mat);
    b.rotation.y = Math.PI / 4; b.position.y = y + h / 2; g.add(b); y += h;
  });
  const bud = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.6, 8), mat); bud.position.y = y + 0.8; g.add(bud);
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.6, 0.1), flat('#1a1410')); door.position.set(0, 2.0, 1.98); g.add(door);
  g.position.set(x, 0, z); g.scale.setScalar(s); scene.add(shade(g)); return g;
}

export function platform(scene, { x = 0, z = 0, w = 20, d = 12, h = 1.2, color = '#7a6a54' } = {}) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), flat(color));
  m.position.set(x, h / 2, z); scene.add(shade(m)); return m;
}

export function sugarPalm(scene, { x = 0, z = 0, s = 1, trunk = '#3a2a1e', leaf = '#2f4a2a' } = {}) {
  const g = new THREE.Group();
  const t = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.22, 7, 6), flat(trunk)); t.position.y = 3.5; g.add(t);
  for (let i = 0; i < 9; i++) {
    const f = new THREE.Mesh(new THREE.ConeGeometry(1.4, 0.15, 6, 1), flat(leaf, { side: THREE.DoubleSide }));
    f.position.y = 7.1; f.rotation.set(0.5 + (i % 3) * 0.25, (i / 9) * Math.PI * 2, 0); g.add(f);
  }
  if (STYLE === 'novel') {   // painted palm crown on a billboard: fronds radiating, inked
    g.children.slice(1).forEach(c => g.remove(c));
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: palmTexture(leaf), transparent: true, alphaTest: 0.3 })); sp.position.y = 7.1; sp.scale.set(5.2, 4.2, 1); g.add(sp);
  } else { const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(1.1, 0), flat(leaf)); crown.position.y = 7.2; g.add(crown); }
  g.position.set(x, 0, z); g.scale.setScalar(s); scene.add(shade(g)); return g;
}

// Fire: flickering point light + glowing flame cones + rising smoke cards.
export function fire(scene, { x = 0, y = 0, z = 0, s = 1, light = true } = {}) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s);
  const flames = [];
  [['#ffd25a', 0.6, 2.2], ['#ff8a2a', 0.9, 1.6], ['#e5401f', 1.2, 1.1]].forEach(([c, r, h], i) => {
    const f = new THREE.Mesh(new THREE.ConeGeometry(r, h * 1.4, 6), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.9, fog: false }));
    f.position.y = h * 0.7; f.renderOrder = 3 - i; g.add(f); flames.push(f);
  });
  let pl = null;
  if (light) { pl = new THREE.PointLight('#ff7a30', 60, 30, 1.6); pl.position.y = 2; g.add(pl); }
  const smoke = [];
  const sTex = puffTexture();
  for (let i = 0; i < 10; i++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: sTex, color: '#6a5a66', transparent: true, depthWrite: false }));
    sp.userData.o = i / 10; g.add(sp); smoke.push(sp);
  }
  g.userData.tick = (t) => {
    flames.forEach((f, i) => { f.scale.set(1 + Math.sin(t * 13 + i) * 0.08, 1 + Math.sin(t * 9 + i * 2) * 0.18, 1); f.rotation.y = t * (1 + i); });
    if (pl) pl.intensity = 60 + Math.sin(t * 17) * 10 + Math.sin(t * 7.3) * 8;
    smoke.forEach(sp => { const k = (sp.userData.o + t * 0.12) % 1; sp.position.set(Math.sin(k * 6 + sp.userData.o * 9) * 1.2 + k * 3, 2 + k * 14, 0); sp.scale.setScalar(2 + k * 7); sp.material.opacity = 0.7 * Math.sin(k * Math.PI); });
  };
  scene.add(g); return g;
}

function puffTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c);
}

export function moon(scene, { x = -20, y = 45, z = -120, r = 5 } = {}) {
  const m = new THREE.Mesh(new THREE.CircleGeometry(r, 48), new THREE.MeshBasicMaterial({ color: '#fff3d6', fog: false }));
  m.position.set(x, y, z); scene.add(m);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTexture(), color: '#ffe9b8', transparent: true, opacity: 0.35, fog: false, depthWrite: false }));
  halo.scale.setScalar(r * 6); halo.position.copy(m.position); halo.position.z -= 1; scene.add(halo); return m;
}

export function embers(scene, { n = 120, area = 30, y0 = 0, color = '#ffb040' } = {}) {
  const geo = new THREE.BufferGeometry(); const p = new Float32Array(n * 3); const seed = [];
  for (let i = 0; i < n; i++) seed.push([Math.random() * area - area / 2, Math.random(), Math.random() * area - area / 2 - 10]);
  geo.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color, size: 0.18, transparent: true, opacity: 0.9, fog: false }));
  pts.userData.tick = (t) => { seed.forEach(([x, o, z], i) => { const k = (o + t * 0.08) % 1; p[i * 3] = x + Math.sin(t + i) * 0.8; p[i * 3 + 1] = y0 + k * 25; p[i * 3 + 2] = z; }); geo.attributes.position.needsUpdate = true; };
  scene.add(pts); return pts;
}

// ---------- 2D round-head characters on cards ----------
// Original design: big round head, dot eyes, thick brows, simple body. Drawn in code on a canvas.
export const PALETTE = {
  skin: '#c68a5c', skinShade: '#a86f45', ink: '#2a1b14', hair: '#1d1410',
  khmerSampot: '#b23a2a', chamSampot: '#2f5a7a', gold: '#e8b33a', white: '#f4ead8',
};

export function character(scene, opts = {}) {
  const o = { x: 0, z: 0, h: 3.2, facing: 1, role: 'prince', brows: 'determined', mouth: 'flat', look: 0, ...opts };
  const c = document.createElement('canvas'); c.width = 512; c.height = 1024;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  // Characters stay flat (unlit) like 2D cut-outs; `tint` matches them to the scene light.
  const mat = new THREE.MeshBasicMaterial({ map: tex, color: o.tint || '#ffffff', transparent: true, alphaTest: 0.5, side: THREE.DoubleSide, fog: false });
  const card = new THREE.Mesh(new THREE.PlaneGeometry(o.h / 2, o.h), mat);
  card.position.set(o.x, o.h / 2, o.z); card.castShadow = true;
  card.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.5 });
  scene.add(card);
  // soft contact shadow
  const blob = new THREE.Mesh(new THREE.CircleGeometry(o.h * 0.22, 24), new THREE.MeshBasicMaterial({ map: puffTexture(), color: '#000', transparent: true, opacity: 0.55, depthWrite: false }));
  blob.rotation.x = -Math.PI / 2; blob.position.set(o.x, 0.03, o.z); scene.add(blob);
  const ch = { card, blob, opts: o, draw: (state = {}) => { drawCharacter(c.getContext('2d'), { ...o, ...state }); tex.needsUpdate = true; } };
  ch.draw();
  ch.face = (camera) => { card.lookAt(camera.position.x, card.position.y, camera.position.z); };
  return ch;
}

function drawCharacter(g, o) {
  const P = PALETTE; g.clearRect(0, 0, 512, 1024); g.save();
  if (o.facing < 0) { g.translate(512, 0); g.scale(-1, 1); }
  g.lineJoin = 'round'; g.lineCap = 'round'; g.strokeStyle = P.ink; g.lineWidth = 12;
  const cx = 256, bob = o.bob || 0;
  const sampot = o.role === 'cham' ? P.chamSampot : P.khmerSampot;
  // legs
  g.fillStyle = P.skin;
  [[-50, 0], [50, 0]].forEach(([dx]) => { rrect(g, cx + dx - 28, 760, 56, 230, 26); g.fill(); g.stroke(); });
  // feet
  [[-60], [60]].forEach(([dx]) => { g.beginPath(); g.ellipse(cx + dx + 12, 990, 44, 20, 0, 0, Math.PI * 2); g.fill(); g.stroke(); });
  // torso (bare chest)
  g.fillStyle = P.skin; rrect(g, cx - 110, 470 + bob, 220, 320, 90); g.fill(); g.stroke();
  // sampot
  g.fillStyle = sampot; g.beginPath(); g.moveTo(cx - 118, 700); g.lineTo(cx + 118, 700); g.lineTo(cx + 105, 860); g.lineTo(cx + 20, 880); g.lineTo(cx, 830); g.lineTo(cx - 20, 880); g.lineTo(cx - 105, 860); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = P.gold; g.fillRect(cx - 118, 700, 236, 22); g.strokeRect(cx - 118, 700, 236, 22);
  // arms
  g.fillStyle = P.skin;
  const armL = o.armL ?? 0.15, armR = o.armR ?? -0.15;
  arm(g, cx - 105, 520 + bob, armL, P); arm(g, cx + 105, 520 + bob, armR, P, true);
  // collar
  if (o.role !== 'villager') { g.fillStyle = P.gold; g.beginPath(); g.ellipse(cx, 492 + bob, 100, 44, 0, 0, Math.PI); g.fill(); g.stroke(); }
  // head
  const hx = cx + (o.look || 0) * 10, hy = 280 + bob;
  // earlobes
  g.fillStyle = P.skin;
  [-1, 1].forEach(s => { g.beginPath(); g.ellipse(hx + s * 165, hy + 30, 28, 52, 0, 0, Math.PI * 2); g.fill(); g.stroke(); if (o.role === 'prince' || o.role === 'king') { g.fillStyle = P.gold; g.beginPath(); g.arc(hx + s * 165, hy + 78, 14, 0, Math.PI * 2); g.fill(); g.stroke(); g.fillStyle = P.skin; } });
  g.beginPath(); g.arc(hx, hy, 170, 0, Math.PI * 2); g.fill(); g.stroke();
  // shade on lower head (one light side)
  g.save(); g.beginPath(); g.arc(hx, hy, 164, 0, Math.PI * 2); g.clip(); g.fillStyle = P.skinShade; g.globalAlpha = 0.35; g.beginPath(); g.arc(hx + 70, hy + 60, 170, 0, Math.PI * 2); g.fill(); g.restore();
  // hair / headwear
  g.fillStyle = P.hair;
  if (o.role === 'cham') { // flower-petal headdress, original simplification
    g.fillStyle = P.chamSampot; for (let i = -3; i <= 3; i++) { g.beginPath(); g.ellipse(hx + i * 40, hy - 175, 22, 60, i * 0.18, 0, Math.PI * 2); g.fill(); g.stroke(); }
    g.fillStyle = P.gold; rrect(g, hx - 150, hy - 150, 300, 40, 18); g.fill(); g.stroke();
  } else if (o.role === 'king') {
    g.beginPath(); g.arc(hx, hy - 20, 168, Math.PI * 1.05, Math.PI * 1.95); g.closePath(); g.fill();
    g.fillStyle = P.gold; g.beginPath(); g.moveTo(hx - 120, hy - 120); g.lineTo(hx - 90, hy - 230); g.lineTo(hx - 40, hy - 160); g.lineTo(hx, hy - 290); g.lineTo(hx + 40, hy - 160); g.lineTo(hx + 90, hy - 230); g.lineTo(hx + 120, hy - 120); g.closePath(); g.fill(); g.stroke();
  } else {
    g.beginPath(); g.arc(hx, hy - 10, 172, Math.PI * 1.02, Math.PI * 1.98); g.quadraticCurveTo(hx + 60, hy - 90, hx - 168, hy - 30); g.closePath(); g.fill(); g.stroke();
    if (o.role === 'prince') { g.beginPath(); g.arc(hx, hy - 190, 40, 0, Math.PI * 2); g.fill(); g.stroke(); g.fillStyle = P.gold; g.fillRect(hx - 44, hy - 160, 88, 14); }
  }
  // face
  const ey = hy + 20, ex = 62;
  g.fillStyle = P.ink;
  const blink = o.blink ? 0.15 : 1;
  [-1, 1].forEach(s => { g.beginPath(); g.ellipse(hx + s * ex + (o.look || 0) * 14, ey, 17, 24 * blink, 0, 0, Math.PI * 2); g.fill(); });
  g.lineWidth = 14;
  const browTilt = { determined: 22, sad: -18, neutral: 0, surprised: -6 }[o.brows] ?? 0;
  const browY = o.brows === 'surprised' ? ey - 70 : ey - 48;
  [-1, 1].forEach(s => { g.beginPath(); g.moveTo(hx + s * (ex + 38), browY - browTilt * 0.5); g.lineTo(hx + s * (ex - 30), browY + browTilt * 0.5); g.stroke(); });
  g.lineWidth = 10;
  g.beginPath();
  if (o.mouth === 'smile') g.arc(hx, ey + 60, 40, 0.15 * Math.PI, 0.85 * Math.PI);
  else if (o.mouth === 'open') { g.ellipse(hx, ey + 78, 22, 28, 0, 0, Math.PI * 2); g.fill(); }
  else if (o.mouth === 'frown') g.arc(hx, ey + 110, 36, 1.2 * Math.PI, 1.8 * Math.PI);
  else { g.moveTo(hx - 30, ey + 82); g.lineTo(hx + 30, ey + 78); }
  g.stroke();
  g.restore();
}

function arm(g, x, y, a, P, right = false) {
  g.save(); g.translate(x, y); g.rotate(a);
  rrect(g, -28, 0, 56, 250, 26); g.fill(); g.stroke();
  g.beginPath(); g.arc(0, 260, 34, 0, Math.PI * 2); g.fill(); g.stroke();
  g.fillStyle = P.gold; g.fillRect(-30, 190, 60, 14); g.restore();
}

function rrect(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }

// ---------- helpers ----------
export const ease = (t) => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
export const clamp01 = (t) => Math.max(0, Math.min(1, t));
export const lerp = (a, b, t) => a + (b - a) * t;
export function ticks(scene, t) { scene.traverse(o => o.userData.tick && o.userData.tick(t)); }

// Khmer caption chunks: [{t0, t1, text, hl?}] — hl wraps a word in a yellow box.
export function captions(list) {
  const el = document.getElementById('cap');
  return (t) => {
    const c = list.find(c => t >= c.t0 && t < c.t1);
    if (!c) { el.innerHTML = ''; return; }
    const k = clamp01((t - c.t0) / 0.12);
    el.style.transform = `translateX(-50%) scale(${0.85 + 0.15 * ease(k)})`;
    el.innerHTML = c.hl ? `<span class="hl">${c.text}</span>` : c.text;
  };
}

// Painted surfaces: give every untextured lit material a brushy, mottled texture (sized to the object) so sets read as painted, not CG.
let PAINT_CANVAS = null;
function paintCanvas() {
  if (PAINT_CANVAS) return PAINT_CANVAS;
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d');
  g.fillStyle = '#dcdcdc'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2200; i++) {                       // soft brush dabs
    const x = Math.random() * 512, y = Math.random() * 512, r = 6 + Math.random() * 28, v = 200 + Math.random() * 55;
    g.globalAlpha = 0.10 + Math.random() * 0.12; g.fillStyle = `rgb(${v},${v},${v - 4})`;
    g.beginPath(); g.ellipse(x, y, r, r * (0.3 + Math.random() * 0.4), Math.random() * 3, 0, Math.PI * 2); g.fill();
  }
  for (let i = 0; i < 260; i++) {                        // darker strokes / cracks
    const x = Math.random() * 512, y = Math.random() * 512; g.globalAlpha = 0.12 + Math.random() * 0.15; g.strokeStyle = '#7a7470'; g.lineWidth = 1 + Math.random() * 2.5;
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.random() * 30 - 15, y + Math.random() * 20, x + Math.random() * 50 - 25, y + Math.random() * 30 - 15); g.stroke();
  }
  g.globalAlpha = 1; PAINT_CANVAS = c; return c;
}
function paintScene(scene) {
  scene.traverse(o => {
    if (!o.isMesh || !o.material || Array.isArray(o.material)) return;
    const m = o.material; if (m.map || !(m.isMeshToonMaterial || m.isMeshStandardMaterial)) return;
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    const sz = new THREE.Vector3(); o.geometry.boundingBox.getSize(sz); const ws = o.getWorldScale(new THREE.Vector3());
    const span = Math.max(sz.x * ws.x, sz.y * ws.y, sz.z * ws.z, 1);
    const t = new THREE.CanvasTexture(paintCanvas()); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.repeat.set(span / 9, span / 9); t.anisotropy = 8;
    m.map = t; m.color.multiplyScalar(1.1); m.needsUpdate = true;
  });
}

const PALMS = {};
function palmTexture(leaf) {
  if (PALMS[leaf]) return PALMS[leaf];
  const c = document.createElement('canvas'); c.width = 512; c.height = 420; const g = c.getContext('2d'), cx = 256, cy = 230;
  const col = new THREE.Color(leaf), dark = col.clone().multiplyScalar(0.6).getStyle(), light = col.clone().lerp(new THREE.Color('#c8d080'), 0.25).getStyle();
  for (let i = 0; i < 26; i++) {
    const a = -Math.PI * 1.05 + (i / 25) * Math.PI * 1.1 + (Math.random() - 0.5) * 0.12, L = 150 + Math.random() * 70;
    g.save(); g.translate(cx, cy); g.rotate(a);
    g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(L * 0.5, -26, L, 8 + Math.sin(a) * 30); g.quadraticCurveTo(L * 0.5, 26, 0, 0);
    g.fillStyle = i % 3 ? col.getStyle() : (i % 2 ? dark : light); g.fill(); g.lineWidth = 4; g.strokeStyle = '#1e130e'; g.stroke();
    g.beginPath(); g.moveTo(10, 0); g.quadraticCurveTo(L * 0.5, -2, L - 10, 6 + Math.sin(a) * 28); g.lineWidth = 2; g.strokeStyle = dark; g.stroke(); g.restore();
  }
  g.beginPath(); g.ellipse(cx, cy + 6, 26, 20, 0, 0, Math.PI * 2); g.fillStyle = '#4a3420'; g.fill(); g.lineWidth = 4; g.strokeStyle = '#1e130e'; g.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; PALMS[leaf] = t; return t;
}
