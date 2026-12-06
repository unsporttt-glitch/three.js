// Line: the kingdom torn by war between royal relatives. Two Khmer armies face each other at dusk, blue/gold vs dark red banners.
import { THREE, setup, ticks, captions, sugarPalm, fire } from '../web/kit.js';
import { hero, card, drawBanner } from '../web/hero.js';
import { lights, grass, hills, dust, smooth } from './_day.js';
export let duration = 5;
export default function (cfg = {}) {
  if (cfg.dur) duration = cfg.dur;
  const { renderer, scene, camera } = setup({ sky: ['#3a2a4a', '#a8503a', '#f0a060'], fog: '#b87050', fogNear: 30, fogFar: 150 });
  lights(scene, { sky: '#ffc8a0', gnd: '#4a2a2a', hemi: 1.3, sun: '#ff9a5a', sunI: 1.8, pos: [0, 15, -40] });
  grass(scene, '#7a7040'); hills(scene, { color: '#5a4a50' });
  for (let i = 0; i < 12; i++) sugarPalm(scene, { x: -70 + i * 13, z: -60 - (i % 3) * 8, s: 1.3, trunk: '#3a2a2a', leaf: '#3a3a30' });
  const cards = [];
  [-1, 1].forEach(side => {
    const bc = side < 0 ? ['#2a4a9a', '#d4a03a'] : ['#6a1018', '#2a1a1a'];
    for (let i = 0; i < 4; i++) cards.push(card(scene, (g) => drawBanner(g, bc[i % 2]), { x: side * (3.5 + i * 2.2), z: -8 - i * 4, h: 7, aspect: 0.22, res: 1200 }));
    for (let r = 0; r < 2; r++) for (let i = 0; i < 5; i++) cards.push(hero(scene, { role: 'soldier', x: side * (1.4 + i * 1.3 + r * 0.7), z: -2 - i * 3 - r * 1.5, h: 3.4, weapon: ['spear', 'sword', 'bow'][(i + r) % 3], flip: side > 0, mustache: i % 2 === 0, shield: true, tint: r ? '#e8d6c6' : '#ffffff' }));
  });
  dust(scene, { z: -4, area: 10 });
  const cap = captions(cfg.caps || []); document.getElementById('cap').style.top = '1620px';
  return (t) => {
    const k = smooth(Math.min(1, t / duration));
    camera.fov = 44; camera.updateProjectionMatrix();
    camera.position.set(0, 5 - 2 * k, 16 - 4 * k); camera.lookAt(0, 3, -6);
    cards.forEach(c => c.face(camera));
    cap(t); ticks(scene, t); renderer.render(scene, camera);
  };
}
