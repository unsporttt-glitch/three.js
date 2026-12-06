// Suryavarman II episode: the king and the Khmer army (spears, swords, bows; no cavalry). Copy of s10_army with the king's look.
import { THREE, setup, ticks, sugarPalm, captions } from '../web/kit.js';
import { hero, card, drawWallShield, drawBanner } from '../web/hero.js';
export let duration = 3;
export default function (cfg = {}) {
  if (cfg.dur) duration = cfg.dur;
  const raiseAt = cfg.raiseAt ?? 0.9;
  const { renderer, scene, camera } = setup({ sky: ['#4f7fb0', '#9cc0d8', '#f2d9a8'], fog: '#d8c9a6', fogNear: 30, fogFar: 140 });
  renderer.toneMappingExposure = 1.0;
  scene.add(new THREE.HemisphereLight('#fff2d8', '#6b5a3a', 1.6));
  const sun = new THREE.DirectionalLight('#ffe2b0', 2.2); sun.position.set(-20, 30, 20); sun.castShadow = true; scene.add(sun);
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshToonMaterial({ color: '#8f9a4a' })); grass.rotation.x = -Math.PI / 2; grass.receiveShadow = true; scene.add(grass);
  const path = new THREE.Mesh(new THREE.PlaneGeometry(6, 200), new THREE.MeshToonMaterial({ color: '#b89a6a' })); path.rotation.x = -Math.PI / 2; path.position.set(-3, 0.01, -40); scene.add(path);
  for (let i = 0; i < 18; i++) sugarPalm(scene, { x: -90 + i * 11, z: -70 - (i % 3) * 6, s: 1.3 + (i % 4) * 0.15, trunk: '#5a4a3a', leaf: '#4c6a3a' });
  const cards = [];
  // banners behind the ranks
  for (let i = 0; i < 6; i++) cards.push(card(scene, (g) => drawBanner(g, i % 2 ? '#b8862e' : '#9b2a20'), { x: -14 + i * 5.5, z: -18, h: 7, aspect: 0.22, res: 1400 }));
  // three ranks of soldiers with tall shields in front of the back rank
  for (let r = 0; r < 3; r++) for (let i = 0; i < 9; i++) {
    const x = -13 + i * 3.1 + (r % 2) * 1.5, z = -4 - r * 3.4;
    cards.push(hero(scene, { role: 'soldier', x, z, h: 3.5, weapon: ['sword', 'spear', 'bow'][(i + r) % 3], mustache: (i * 7 + r) % 3 === 0, shield: (i + r) % 2 === 0, tint: r ? '#f2e6d6' : '#ffffff' }));
    if (r === 2) cards.push(card(scene, drawWallShield, { x: x + 0.6, z: z + 1.2, h: 3.2, aspect: 0.3, res: 1024 }));
  }
  const prince = hero(scene, { role: 'prince', pose: 'stand', x: 1.2, z: 3.2, h: 4.6, mustache: true }); let raised = false;
  cards.push(prince);
  const cap = captions(cfg.caps || [{ t0: 0, t1: 1.4, text: 'ព្រះអង្គប្រមូល' }, { t0: 1.4, t1: 9, text: 'ទ័ពខ្មែរ' }]); document.getElementById('cap').style.top = '1620px';
  return (t) => {
    camera.fov = 42; camera.updateProjectionMatrix();
    if (t > raiseAt && !raised) { prince.draw({ pose: 'raise', mouth: 'shout' }); raised = true; }
    const k = Math.min(1, t / duration), e = k * k * (3 - 2 * k);
    camera.position.set(2.5 - 1.2 * e, 1.6 + 0.5 * e, 14.5 - 2.5 * e); camera.lookAt(0.5, 3.6, 0);
    cards.forEach(c => c.face(camera));
    cap(t); ticks(scene, t); renderer.render(scene, camera);
  };
}
