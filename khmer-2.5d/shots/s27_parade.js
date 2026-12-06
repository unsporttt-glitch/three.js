// Line: on the temple walls they carved the king under fifteen parasols. Starts as a carved-stone look, comes to colour:
// the king on his elephant inside a ring of 15 royal parasols, banners, soldiers marching.
import { THREE, setup, ticks, captions, sugarPalm, clamp01 } from '../web/kit.js';
import { hero, card, drawBanner, drawParasol, elephant } from '../web/hero.js';
import { lights, grass, smooth } from './_day.js';
import { BLUE } from './s21_elephant.js';
export let duration = 5;
export default function (cfg = {}) {
  if (cfg.dur) duration = cfg.dur;
  const { renderer, scene, camera } = setup({ sky: ['#4f7fb0', '#9cc0d8', '#f2d9a8'], fog: '#d8c9a6', fogNear: 30, fogFar: 140 });
  lights(scene); grass(scene, '#b89a6a');
  for (let i = 0; i < 14; i++) sugarPalm(scene, { x: -80 + i * 12, z: -40 - (i % 3) * 8, s: 1.3, trunk: '#5a4a3a', leaf: '#4c6a3a' });
  const parade = new THREE.Group(); scene.add(parade); const cards = [];
  const add = (c) => { parade.add(c.card); cards.push(c); return c; };
  const E = add(elephant(scene, { x: 0, z: 0, h: 7, cloth: BLUE, howdah: 'royal', mahout: true, crown: true, rider: { role: 'prince', mustache: true, swordUp: true, armR: [2.6, 2.9] } }));
  for (let i = 0; i < 15; i++) { // 15 parasols: a ring around the king, back row taller
    const x = -10.5 + i * 1.5, z = -1.5 - (i % 2) * 1.2;              // a fan of parasols behind and beside the king
    add(card(scene, (g) => drawParasol(g, { tiers: i === 7 ? 5 : 3 }), { x, z, y: i % 2 ? 1.2 : 0.4, h: i === 7 ? 10 : 8.5, aspect: 0.38, res: 1000 }));
  }
  for (let i = 0; i < 8; i++) add(hero(scene, { role: 'soldier', x: -14 + i * 4, z: 3.5, h: 3.2, weapon: ['spear', 'sword', 'bow'][i % 3] }));
  for (let i = 0; i < 6; i++) add(card(scene, (g) => drawBanner(g, i % 2 ? '#2a4a9a' : '#d4a03a'), { x: -16 + i * 6.5, z: -5, h: 8, aspect: 0.22, res: 1200 }));
  const st = document.getElementById('stage');
  const cap = captions(cfg.caps || []); document.getElementById('cap').style.top = '1620px';
  let f = 0;
  return (t) => {
    const k = smooth(clamp01(t / duration)), c = cfg.relief ? smooth(clamp01((t - 0.6 * duration) / 1.4)) : 1;   // relief: carved-stone look, comes to colour late
    st.style.filter = `grayscale(${1 - c}) sepia(${0.9 * (1 - c)}) contrast(${1 + 0.2 * (1 - c)})`;
    parade.position.x = -3 + t * 0.9;
    if (f++ % 2 === 0) E.draw({ step: t * 0.6 });
    camera.fov = 50; camera.updateProjectionMatrix();
    camera.position.set(parade.position.x - 2 + 4 * k, 3.5 + 2 * k, 22 - 4 * k); camera.lookAt(parade.position.x, 5.5, 0);
    cards.forEach(c => c.face(camera));
    cap(t); ticks(scene, t); renderer.render(scene, camera);
  };
}
