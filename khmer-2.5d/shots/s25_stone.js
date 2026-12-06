// Line: millions of sandstone blocks came by canal from Phnom Kulen. Rafts with blocks, workers poling, the Kulen hills behind.
import { THREE, setup, ticks, captions, water, sugarPalm, clamp01 } from '../web/kit.js';
import { hero } from '../web/hero.js';
import { lights, hills, smooth } from './_day.js';
export let duration = 5;
export default function (cfg = {}) {
  if (cfg.dur) duration = cfg.dur;
  const { renderer, scene, camera } = setup({ sky: ['#4f7fb0', '#9cc0d8', '#f2d9a8'], fog: '#c8c8a8', fogNear: 30, fogFar: 180 });
  lights(scene);
  water(scene, '#4a6a5a', 0.02, 400);
  const bank = new THREE.MeshToonMaterial({ color: '#8f9a4a' });
  [-1, 1].forEach(s => { const b = new THREE.Mesh(new THREE.BoxGeometry(100, 1, 300), bank); b.position.set(s * 57, 0.3, -60); b.receiveShadow = true; scene.add(b); });
  hills(scene, { z: -150, color: '#4a6a4a', h: 30, n: 8 });
  for (let i = 0; i < 16; i++) sugarPalm(scene, { x: (i % 2 ? 1 : -1) * (9 + (i % 3) * 3), z: 10 - i * 9, s: 1.3, trunk: '#5a4a3a', leaf: '#4c6a3a' });
  const rafts = [];
  const sand = new THREE.MeshToonMaterial({ color: '#c4a478' }), bamboo = new THREE.MeshToonMaterial({ color: '#b89a52' });
  for (let r = 0; r < 4; r++) {
    const g = new THREE.Group();
    const deck = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.35, 7), bamboo); deck.position.y = 0.2; g.add(deck);
    for (let i = 0; i < 6; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.7, 1.5), sand); b.position.set((i % 2 ? 0.6 : -0.6), 0.72 + (i > 3 ? 0.7 : 0), -2 + Math.floor(i / 2) * 1.6); b.castShadow = true; g.add(b); }
    g.position.set((r % 2 ? 1.6 : -1.6), 0, -8 - r * 16); scene.add(g);
    const w = hero(scene, { role: 'worker', x: 0, z: 0, h: 2.6, poleAng: 0.35 + (r % 2) * 0.2, armR: [0.4, 2.6], flip: r % 2 === 1 });
    rafts.push({ g, w, z0: g.position.z });
  }
  const cap = captions(cfg.caps || []); document.getElementById('cap').style.top = '1620px';
  return (t) => {
    const k = smooth(clamp01(t / duration));
    rafts.forEach(({ g, w, z0 }, i) => { g.position.z = z0 + t * 1.6; g.position.y = Math.sin(t * 1.5 + i) * 0.05; w.card.position.set(g.position.x + 0.9, 0.35 + 1.3, g.position.z + 3); });
    camera.fov = 46; camera.updateProjectionMatrix();
    camera.position.set(5 - 3 * k, 4.5 + 1.5 * k, 10); camera.lookAt(0, 1.5, -18);
    rafts.forEach(r => r.w.face(camera));
    cap(t); ticks(scene, t); renderer.render(scene, camera);
  };
}
