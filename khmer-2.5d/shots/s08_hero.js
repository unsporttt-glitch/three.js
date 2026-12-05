// Shot 8 (20-23 s), line 4: Prince Jayavarman close-up at burning Angkor, name reveal.
import { THREE, setup, ticks, captions } from '../web/kit.js';
import { hero } from '../web/hero.js';
import { angkorNight } from './_angkor.js';
export let duration = 3;
export default function (cfg = {}) {
  if (cfg.dur) duration = cfg.dur;
  const { renderer, scene, camera } = setup({ sky: ['#070a22', '#2a1840', '#8a3424'], fogNear: 20, fogFar: 110 });
  angkorNight(scene);
  const prince = hero(scene, { role: 'prince', pose: 'stand', x: 0, z: 0, h: 4.4, tint: '#fff1e4' });
  const cap = captions(cfg.caps || [{ t0: 0, t1: 0.9, text: 'ប៉ុន្តែ' }, { t0: 0.9, t1: 1.9, text: 'ព្រះអង្គម្ចាស់' }, { t0: 1.9, t1: 9, text: 'ជ័យវរ្ម័ន', hl: true }]); document.getElementById('cap').style.top = '1690px';
  return (t) => {
    camera.fov = 35; camera.updateProjectionMatrix();
    const k = Math.min(1, t / duration); camera.position.set(0.7, 2.6, 7.6 - 0.6 * k); camera.lookAt(0, 3.0, 0); prince.face(camera);
    cap(t); ticks(scene, t); renderer.render(scene, camera);
  };
}
