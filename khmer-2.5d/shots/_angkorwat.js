// Shared set: Angkor Wat (moat, causeway, west gate, three terraces, five lotus-bud towers). Built from simple toon-lit shapes.
import { THREE, water, sugarPalm } from '../web/kit.js';
const mat = (c) => new THREE.MeshToonMaterial({ color: c });
function box(g, w, h, d, x, y, z, c) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c)); m.position.set(x, y + h / 2, z); m.castShadow = m.receiveShadow = true; g.add(m); return m; }
// lotus-bud (corncob) tower
export function awTower(g, { x = 0, y = 0, z = 0, s = 1, color = '#9c8a6a' } = {}) {
  const pts = [];
  for (let i = 0; i <= 24; i++) { const k = i / 24; const r = (1 - Math.pow(k, 1.6)) * (1 + 0.35 * Math.sin(k * Math.PI * 0.9)) * 1.6 + (i % 2 ? -0.08 : 0.08) * (1 - k); pts.push(new THREE.Vector2(Math.max(0.02, r), k * 9)); }
  const t = new THREE.Mesh(new THREE.LatheGeometry(pts, 8), mat(color)); t.castShadow = true;
  const base = new THREE.Mesh(new THREE.BoxGeometry(3.6, 3, 3.6), mat(color)); base.position.y = 1.5; base.castShadow = true;
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.8, 0.1), mat('#2a2018')); door.position.set(0, 0.9, 1.81);
  const grp = new THREE.Group(); t.position.y = 3; grp.add(base, t, door); grp.position.set(x, y, z); grp.scale.setScalar(s); g.add(grp); return grp;
}
export function angkorWat(scene, { z = -60, s = 1, color = '#9c8a6a', moat = '#3d6a8a', palms = true, gate = false } = {}) {
  const g = new THREE.Group(); const dark = '#7e6e54';
  box(g, 40, 2, 34, 0, 0, 0, dark);                 // 1st terrace (gallery of bas-reliefs)
  box(g, 28, 3, 24, 0, 2, 0, color);                // 2nd
  box(g, 18, 4, 16, 0, 5, 0, dark);                 // 3rd (Bakan)
  [[-12, 1, 0, 1.1], [12, 1, 0, 1.1]].forEach(([x]) => box(g, 3, 2.6, 30, x * 1.6, 0, 0, color)); // gallery roofs hint
  awTower(g, { y: 9, s: 1.35, color });             // central tower
  [[-6.5, -5.5], [6.5, -5.5], [-6.5, 5.5], [6.5, 5.5]].forEach(([x, zz]) => awTower(g, { x, y: 9, z: zz, s: 0.95, color }));
  // stairs on the front
  for (let i = 0; i < 6; i++) box(g, 3, 0.4, 1, 0, i * 1.5, 17 - i * 0.9, color);
  g.position.z = z; g.scale.setScalar(s); scene.add(g);
  // causeway + west gate + moat
  box(scene, 4, 0.5, 60, 0, 0, z + 17 * s + 30, '#a8987a');
  if (gate) { const gg = new THREE.Group(); box(gg, 30, 3, 2, 0, 0, 0, dark); awTower(gg, { y: 3, s: 0.6, color }); [-9, 9].forEach(x => awTower(gg, { x, y: 3, s: 0.45, color })); gg.position.z = z + 17 * s + 62; scene.add(gg); }
  const w = water(scene, moat, 0.05, 400); w.scale.set(1, 1, 1);
  const lawn = new THREE.Mesh(new THREE.PlaneGeometry(100 * s, 84 * s), mat('#8f9a4a')); lawn.rotation.x = -Math.PI / 2; lawn.position.set(0, 0.08, z); scene.add(lawn);
  if (palms) [[-26, 10], [-30, -10], [26, 8], [32, -12], [-20, 28], [22, 30], [-40, 20], [40, 22]].forEach(([x, zz], i) => sugarPalm(scene, { x: x * s, z: z + zz * s, s: 1.4 * s + (i % 3) * 0.1, trunk: '#4a3a2a', leaf: '#3e5a30' }));
  return g;
}
export function sunDisk(scene, { x = 0, y = 30, z = -200, r = 9, color = '#ffd890' } = {}) {
  const m = new THREE.Mesh(new THREE.CircleGeometry(r, 48), new THREE.MeshBasicMaterial({ color, fog: false })); m.position.set(x, y, z); scene.add(m); return m;
}
