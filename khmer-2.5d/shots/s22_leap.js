// Line: the inscription says he leapt onto the enemy elephant's head "like Garuda seizing a naga".
// The prince jumps from his elephant onto the rival's; a golden flash at the top of the leap. cfg.recap: sepia "last time" look.
import { THREE, setup, ticks, captions, sugarPalm, clamp01 } from '../web/kit.js';
import { hero, card, drawBanner, elephant } from '../web/hero.js';
import { lights, grass, hills, dust, glow, smooth } from './_day.js';
import { BLUE, RED } from './s21_elephant.js';
export let duration = 5;
export default function (cfg = {}) {
  if (cfg.dur) duration = cfg.dur;
  const { renderer, scene, camera } = setup({ sky: ['#5a7aa0', '#c8b090', '#f0c890'], fog: '#d0b088', fogNear: 30, fogFar: 140 });
  lights(scene, { sun: '#ffd8a0', pos: [-10, 30, 30] });
  grass(scene, '#9a8a50'); hills(scene, { color: '#6a7a5a' });
  for (let i = 0; i < 12; i++) sugarPalm(scene, { x: -70 + i * 13, z: -50 - (i % 3) * 8, s: 1.3, trunk: '#5a4a3a', leaf: '#4c6a3a' });
  const A = elephant(scene, { x: -6, z: 0, h: 7, cloth: BLUE, howdah: 'royal', mahout: true, crown: true, rider: null });
  const B = elephant(scene, { x: 5, z: -0.5, h: 7, cloth: RED, flip: true, howdah: 'royal', parasol: false, mahout: true, rider: { role: 'rival', mustache: true, swordUp: true, armR: [2.6, 2.9] } });
  const P = hero(scene, { role: 'prince', pose: 'raise', h: 3.6, mustache: true, swordUp: true, armR: [2.4, 2.6] });
  const flash = glow(scene, { x: 0, y: 9, z: 1, s: 1, color: '#ffd060', opacity: 0 });
  dust(scene, { z: 0, area: 20 });
  if (cfg.recap) { document.getElementById('stage').style.filter = 'sepia(0.75) contrast(1.05)'; }
  const cap = captions(cfg.caps || []); document.getElementById('cap').style.top = '1620px';
  let T0 = 0.25 * duration, T1 = 0.55 * duration; let landed = false;
  if (cfg.mode === 'rise') { T0 = 99; T1 = 100; }            // he only stands up on the throne-seat (cliffhanger)
  if (cfg.mode === 'landed') { T0 = -2; T1 = -1; }           // already on the enemy elephant: the Garuda moment
  return (t) => {
    const k = clamp01((t - T0) / (T1 - T0)), e = smooth(k);
    // leap arc from A's saddle (x -6, y 5.3) to B's head (x 2.4, y 5.6)
    P.card.position.set(-6.4 + 9.6 * e, 5.0 + 0.2 * e + Math.sin(k * Math.PI) * 4.5 + 1.8, 0.8);
    P.card.rotation.z = 0;
    if (cfg.mode === 'rise') P.card.position.y += Math.min(1, t / duration) * 0.6 - 0.6;
    flash.material.opacity = cfg.mode === 'landed' ? 0.5 + 0.3 * Math.sin(t * 3) : 0.9 * Math.sin(k * Math.PI); flash.scale.setScalar(cfg.mode === 'landed' ? 14 : 4 + 14 * Math.sin(k * Math.PI)); flash.position.copy(P.card.position);
    if (k >= 1 && !landed) { landed = true; B.draw({ rider: null, trunk: 0.9 }); P.draw({ pose: 'raise', mouth: 'shout' }); }
    camera.fov = 46; camera.updateProjectionMatrix();
    camera.position.set(-1 + 2 * smooth(clamp01(t / duration)), 4 + 1.5 * e, 30 - 3 * e); camera.lookAt(-1 + 2 * e, 6.2, 0);
    A.face(camera); B.face(camera); P.face(camera);
    cap(t); ticks(scene, t); renderer.render(scene, camera);
  };
}
