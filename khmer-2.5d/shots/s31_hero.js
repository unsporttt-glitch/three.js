// Line: a young prince named Suryavarman. Close-up in the palace courtyard, daylight, name reveal.
import { THREE, setup, ticks, captions, prasat, platform, sugarPalm } from '../web/kit.js';
import { hero, card, drawBanner } from '../web/hero.js';
import { lights, grass, glow, smooth } from './_day.js';
export let duration = 4;
export default function (cfg = {}) {
  if (cfg.dur) duration = cfg.dur;
  const { renderer, scene, camera } = setup({ sky: ['#4f7fb0', '#9cc0d8', '#f2d9a8'], fog: '#d8c9a6', fogNear: 25, fogFar: 120 });
  lights(scene);
  grass(scene, '#b8a070');
  platform(scene, { z: -26, w: 34, d: 12, h: 2.2, color: '#a08a68' });
  prasat(scene, { z: -28, s: 2, color: '#a8926e' }).position.y = 2.2;
  [-10, 10].forEach(x => { prasat(scene, { x, z: -26, s: 1.3, color: '#a8926e' }).position.y = 2.2; });
  [[-14, -10], [14, -12], [-18, -20], [18, -18]].forEach(([x, z]) => sugarPalm(scene, { x, z, s: 1.2, trunk: '#5a4a3a', leaf: '#4c6a3a' }));
  const bs = [-5, 5].map(x => card(scene, (g) => drawBanner(g, '#2a4a9a'), { x, z: -6, h: 7, aspect: 0.22, res: 1200 }));
  const prince = hero(scene, { role: 'prince', pose: 'stand', x: 0, z: 0, h: 4.4, look: 0.2, mustache: true });
  glow(scene, { x: 0, y: 4.6, z: -1, s: 7, color: '#ffe0a0', opacity: 0.35 });
  const cap = captions(cfg.caps || []); document.getElementById('cap').style.top = '1690px';
  return (t) => {
    const k = smooth(Math.min(1, t / duration));
    camera.fov = 34; camera.updateProjectionMatrix();
    camera.position.set(-0.8 + 1.4 * k, 2.6, 8.2 - 1.2 * k); camera.lookAt(0, 3.0, 0);
    prince.face(camera); bs.forEach(b => b.face(camera));
    cap(t); ticks(scene, t); renderer.render(scene, camera);
  };
}
