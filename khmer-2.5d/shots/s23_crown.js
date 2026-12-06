// Line: in 1113 he took the throne and reunited the kingdom. Crowned king on a stepped throne, parasols, nobles and soldiers either side, petals.
import { THREE, setup, ticks, captions, prasat, platform, clamp01 } from '../web/kit.js';
import { hero, card, drawBanner, drawParasol, queen } from '../web/hero.js';
import { lights, grass, glow, smooth } from './_day.js';
export let duration = 5;
export default function (cfg = {}) {
  if (cfg.dur) duration = cfg.dur;
  const { renderer, scene, camera } = setup({ sky: ['#4f7fb0', '#b8d0e0', '#ffe2a8'], fog: '#e8d4a8', fogNear: 30, fogFar: 140 });
  lights(scene, { sunI: 2.4 });
  grass(scene, '#b8a070');
  const carpet = new THREE.Mesh(new THREE.PlaneGeometry(3, 40), new THREE.MeshToonMaterial({ color: '#9b2a20' })); carpet.rotation.x = -Math.PI / 2; carpet.position.set(0, 0.02, 4); scene.add(carpet);
  platform(scene, { z: -6, w: 10, d: 6, h: 0.8, color: '#a08a68' }); platform(scene, { z: -7, w: 7, d: 4, h: 1.6, color: '#b89a6e' });
  prasat(scene, { z: -24, s: 2.2, color: '#a8926e' }); [-11, 11].forEach(x => prasat(scene, { x, z: -22, s: 1.4, color: '#a8926e' }));
  const cards = [];
  const king = hero(scene, { role: 'prince', pose: 'stand', x: -0.9, y: 1.6, z: -6.6, h: 4.2, mustache: true }); cards.push(king);
  cards.push(queen(scene, { x: 1.1, y: 1.6, z: -6.5, h: 3.8, look: -0.4 }));
  [-3.2, 3.2].forEach(x => cards.push(card(scene, (g) => drawParasol(g, { tiers: 5 }), { x, y: 0.8, z: -6.8, h: 7, aspect: 0.4, res: 1200 })));
  [-1, 1].forEach(s => { for (let i = 0; i < 5; i++) cards.push(hero(scene, { role: 'soldier', x: s * (3 + (i % 2) * 2.4), z: -1 + i * 2.6, h: 3.3, weapon: 'spear', flip: s > 0, shield: false })); });
  [-1, 1].forEach(s => { for (let i = 0; i < 3; i++) cards.push(card(scene, (g) => drawBanner(g, i % 2 ? '#2a4a9a' : '#d4a03a'), { x: s * 8, z: -4 + i * 5, h: 7, aspect: 0.22, res: 1200 })); });
  const halo = glow(scene, { x: 0, y: 5.4, z: -7.2, s: 9, color: '#ffe080', opacity: 0.0 });
  // falling petals
  const pg = new THREE.BufferGeometry(); const N = 160, pp = new Float32Array(N * 3), seed = []; for (let i = 0; i < N; i++) seed.push([Math.random() * 20 - 10, Math.random(), Math.random() * 14 - 8]);
  pg.setAttribute('position', new THREE.BufferAttribute(pp, 3)); const petals = new THREE.Points(pg, new THREE.PointsMaterial({ color: '#ffd04a', size: 0.14 })); scene.add(petals);
  const cap = captions(cfg.caps || []); document.getElementById('cap').style.top = '1620px';
  return (t) => {
    const k = smooth(clamp01(t / duration));
    seed.forEach(([x, o, z], i) => { const q = (o + t * 0.12) % 1; pp[i * 3] = x + Math.sin(t * 2 + i) * 0.4; pp[i * 3 + 1] = 12 - q * 12; pp[i * 3 + 2] = z; }); pg.attributes.position.needsUpdate = true;
    halo.material.opacity = 0.5 * clamp01(t / 1.2);
    camera.fov = 44; camera.updateProjectionMatrix();
    camera.position.set(0, 2.4 + 1.6 * k, 16 - 6 * k); camera.lookAt(0, 4.2, -6);
    cards.forEach(c => c.face(camera));
    cap(t); ticks(scene, t); renderer.render(scene, camera);
  };
}
