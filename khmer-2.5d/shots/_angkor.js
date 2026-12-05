// Shared set: Angkor at night, burning.
import { THREE, water, ground, platform, prasat, sugarPalm, fire, moon, embers } from '../web/kit.js';
export function angkorNight(scene) {
  ground(scene, '#2e2a1f');
  scene.add(new THREE.HemisphereLight('#6a6aa8', '#2a1a10', 0.9));
  const key = new THREE.DirectionalLight('#9fb0ff', 1.2); key.position.set(-30, 50, 20); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, far: 150 });
  scene.add(key);
  platform(scene, { z: -40, w: 44, d: 22, h: 2 }); platform(scene, { z: -42, w: 30, d: 14, h: 4, color: '#84735a' });
  prasat(scene, { z: -42, s: 2.2 }).position.y = 4;
  [[-9, -38], [9, -38], [-9, -47], [9, -47]].forEach(([x, z]) => { prasat(scene, { x, z, s: 1.4 }).position.y = 4; });
  [[-16, -26], [-12, -24], [14, -27], [18, -22], [-24, -12], [22, -10], [-30, -30], [30, -34]].forEach(([x, z], i) => sugarPalm(scene, { x, z, s: 1 + (i % 3) * 0.15 }));
  fire(scene, { x: -14, y: 2, z: -33, s: 1.6 }); fire(scene, { x: 12, y: 2, z: -31, s: 2 }); fire(scene, { x: 2, y: 4, z: -30, s: 1.2 });
  fire(scene, { x: -26, z: -20, s: 1.3 }); fire(scene, { x: 26, z: -24, s: 1.5 });
  const moat = water(scene, '#1a2240', 0.05, 400); moat.scale.set(1, 0.03, 1); moat.position.z = -22;
  [[-4.2, 14, 1.2], [4.6, 11, 1.4], [-6, 2, 1.1]].forEach(([x, z, s]) => sugarPalm(scene, { x, z, s, trunk: '#120c10', leaf: '#120f16' }));
  moon(scene, { x: 18, y: 52, z: -130 });
  embers(scene, { y0: 0, area: 50 });
}
