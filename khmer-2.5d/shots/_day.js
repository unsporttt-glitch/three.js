// Shared helpers for daytime / dawn / night scenes of the Suryavarman II episode.
import { THREE } from '../web/kit.js';
export function lights(scene, { sky = '#fff2d8', gnd = '#6b5a3a', hemi = 1.6, sun = '#ffe2b0', sunI = 2.2, pos = [-20, 30, 20] } = {}) {
  scene.add(new THREE.HemisphereLight(sky, gnd, hemi));
  const d = new THREE.DirectionalLight(sun, sunI); d.position.set(...pos); d.castShadow = true;
  d.shadow.mapSize.set(2048, 2048); Object.assign(d.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, far: 150 }); scene.add(d); return d;
}
export function grass(scene, color = '#8f9a4a') {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshToonMaterial({ color })); m.rotation.x = -Math.PI / 2; m.receiveShadow = true; scene.add(m); return m;
}
export function hills(scene, { z = -120, color = '#5d7a4a', n = 7, h = 18 } = {}) {
  for (let i = 0; i < n; i++) { const m = new THREE.Mesh(new THREE.ConeGeometry(18 + (i % 3) * 6, h + (i % 2) * 8, 6), new THREE.MeshToonMaterial({ color })); m.position.set(-90 + i * 30, (h + (i % 2) * 8) / 2 - 2, z - (i % 2) * 10); scene.add(m); }
}
export function stars(scene, n = 300) {
  const p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { p[i * 3] = Math.random() * 300 - 150; p[i * 3 + 1] = 20 + Math.random() * 120; p[i * 3 + 2] = -150; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const pts = new THREE.Points(g, new THREE.PointsMaterial({ color: '#fff6d8', size: 0.6, fog: false })); scene.add(pts); return pts;
}
export function dust(scene, { n = 40, area = 30, z = 0, color = '#c8aa7a' } = {}) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const gg = c.getContext('2d'); const r = gg.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(1, 'rgba(255,255,255,0)'); gg.fillStyle = r; gg.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c); const grp = new THREE.Group(); const sp = [];
  for (let i = 0; i < n; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color, transparent: true, depthWrite: false, opacity: 0.5 })); s.userData.o = [Math.random() * area - area / 2, Math.random(), Math.random() * 8 - 4]; grp.add(s); sp.push(s); }
  grp.userData.tick = (t) => sp.forEach(s => { const [x, o, zz] = s.userData.o; const k = (o + t * 0.15) % 1; s.position.set(x + k * 4, 0.5 + k * 4, z + zz); s.scale.setScalar(3 + k * 6); s.material.opacity = 0.16 * Math.sin(k * Math.PI); });
  scene.add(grp); return grp;
}
export function glow(scene, { x = 0, y = 0, z = 0, s = 10, color = '#ffd76a', opacity = 0.6 } = {}) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const gg = c.getContext('2d'); const r = gg.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(1, 'rgba(255,255,255,0)'); gg.fillStyle = r; gg.fillRect(0, 0, 128, 128);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), color, transparent: true, opacity, depthWrite: false, fog: false, blending: THREE.AdditiveBlending })); sp.position.set(x, y, z); sp.scale.setScalar(s); scene.add(sp); return sp;
}
export const smooth = (k) => k * k * (3 - 2 * k);
