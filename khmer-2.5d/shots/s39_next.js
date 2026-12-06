// End card for each part: "watch part 2/3" or "follow". Angkor Wat at dusk, big gold text (cfg.next).
import { THREE, setup, ticks, captions, clamp01 } from '../web/kit.js';
import { angkorWat, sunDisk } from './_angkorwat.js';
import { lights, glow, stars, smooth } from './_day.js';
export let duration = 4;
export default function (cfg = {}) {
  if (cfg.dur) duration = cfg.dur;
  const { renderer, scene, camera } = setup({ sky: ['#1a1a4a', '#7a3a5a', '#f08a50'], fog: '#8a4a4a', fogNear: 60, fogFar: 260 });
  lights(scene, { sky: '#ffa080', gnd: '#2a1a2a', hemi: 0.9, sun: '#ff8a50', sunI: 1.2, pos: [0, 10, -60] });
  angkorWat(scene, { z: -70, color: '#6a5048', moat: '#5a4a6a' }); stars(scene, 120);
  sunDisk(scene, { x: 0, y: 6, z: -230, r: 12, color: '#ffb070' }); glow(scene, { x: 0, y: 6, z: -228, s: 120, color: '#ff8040', opacity: 0.5 });
  const title = document.getElementById('title'); title.style.top = '420px'; title.innerHTML = cfg.next || 'ភាគ ២';
  const cap = captions(cfg.caps || []); document.getElementById('cap').style.top = '1620px';
  return (t) => {
    const k = smooth(clamp01(t / duration)), a = clamp01((t - 0.3) / 0.5);
    title.style.opacity = a; title.style.transform = `scale(${0.8 + 0.2 * smooth(a) + 0.04 * k})`;
    camera.fov = 40; camera.updateProjectionMatrix();
    camera.position.set(0, 6 - 2 * k, 26 - 8 * k); camera.lookAt(0, 12, -70);
    cap(t); ticks(scene, t); renderer.render(scene, camera);
  };
}
