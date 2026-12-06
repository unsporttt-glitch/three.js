// Line: riding his war elephant, he fights the rival king. Two war elephants charge each other, dust, armies behind.
import { THREE, setup, ticks, captions, sugarPalm } from '../web/kit.js';
import { hero, card, drawBanner, elephant } from '../web/hero.js';
import { lights, grass, hills, dust, smooth } from './_day.js';
export let duration = 5;
export const BLUE = ['#22408f', '#13255a', '#3d62b8'], RED = ['#7a1c24', '#420c12', '#a3343c'];
export default function (cfg = {}) {
  if (cfg.dur) duration = cfg.dur;
  const { renderer, scene, camera } = setup({ sky: ['#5a7aa0', '#c8b090', '#f0c890'], fog: '#d0b088', fogNear: 30, fogFar: 140 });
  lights(scene, { sun: '#ffd8a0', pos: [-10, 30, 30] });
  grass(scene, '#9a8a50'); hills(scene, { color: '#6a7a5a' });
  for (let i = 0; i < 12; i++) sugarPalm(scene, { x: -70 + i * 13, z: -50 - (i % 3) * 8, s: 1.3, trunk: '#5a4a3a', leaf: '#4c6a3a' });
  const cards = [];
  for (let i = 0; i < 10; i++) cards.push(card(scene, (g) => drawBanner(g, i < 5 ? (i % 2 ? '#2a4a9a' : '#d4a03a') : (i % 2 ? '#6a1018' : '#2a1a1a')), { x: -22 + i * 4.8, z: -16, h: 7, aspect: 0.22, res: 1200 }));
  for (let i = 0; i < 12; i++) cards.push(hero(scene, { role: 'soldier', x: -24 + i * 4.2, z: -11, h: 3.2, weapon: ['spear', 'sword', 'bow'][i % 3], flip: i >= 6, tint: '#e8dccc' }));
  const A = elephant(scene, { x: -9, z: 0, h: 7, cloth: BLUE, howdah: 'royal', mahout: true, crown: true, rider: { role: 'prince', mustache: true, swordUp: true, armR: [2.6, 2.9] } });
  const B = elephant(scene, { x: 9, z: -1, h: 7, cloth: RED, flip: true, howdah: 'royal', parasol: false, mahout: true, rider: { role: 'rival', swordUp: true, armR: [2.6, 2.9], mustache: true } });
  dust(scene, { z: 0, area: 26 });
  const cap = captions(cfg.caps || []); document.getElementById('cap').style.top = '1620px';
  let f = 0;
  return (t) => {
    const k = Math.min(1, t / duration), e = smooth(k);
    A.card.position.x = -5.5 + 2 * e; B.card.position.x = 5.5 - 2 * e;
    if (f++ % 2 === 0) { A.draw({ step: t * 0.9, trunk: 0.6 + 0.3 * Math.sin(t * 2) }); B.draw({ step: t * 0.9 + 0.5, trunk: 0.5 + 0.3 * Math.sin(t * 2 + 1) }); }
    camera.fov = 48; camera.updateProjectionMatrix();
    camera.position.set(Math.sin(t * 0.4) * 1.0, 3.2 + e, 28 - 3 * e); camera.lookAt(0, 4.5, 0);
    cards.forEach(c => c.face(camera)); A.face(camera); B.face(camera);
    cap(t); ticks(scene, t); renderer.render(scene, camera);
  };
}
