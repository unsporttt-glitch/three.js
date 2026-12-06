// Title: Angkor Wat at dawn, slow push-in, episode title + part label (cfg.title = [title, sub]).
import { THREE, setup, ticks, captions, clamp01 } from '../web/kit.js';
import { angkorWat, sunDisk } from './_angkorwat.js';
import { lights, glow, smooth } from './_day.js';
export let duration = 4;
export default function (cfg = {}) {
  if (cfg.dur) duration = cfg.dur;
  const { renderer, scene, camera } = setup({ sky: ['#2a3a6a', '#c87a5a', '#ffc98a'], fog: '#e0a070', fogNear: 60, fogFar: 260 });
  lights(scene, { sky: '#ffd8b0', gnd: '#4a3a3a', hemi: 1.2, sun: '#ffb070', sunI: 1.6, pos: [10, 12, -60] });
  angkorWat(scene, { z: -70, color: '#8a7058', moat: '#6a6a8a' });
  sunDisk(scene, { x: 6, y: 24, z: -230, r: 10 }); glow(scene, { x: 6, y: 24, z: -228, s: 90, color: '#ffb060', opacity: 0.5 });
  const [t1, t2] = cfg.title || ['សូរ្យវរ្ម័នទី២', 'អ្នកសាងសង់អង្គរវត្ត'];
  const title = document.getElementById('title'); title.innerHTML = `${t1}<small>${t2}</small>`;
  const cap = captions(cfg.caps || []); document.getElementById('cap').style.top = '1620px';
  return (t) => {
    const k = smooth(clamp01(t / duration));
    camera.fov = 40; camera.updateProjectionMatrix();
    camera.position.set(0, 4 + 3 * k, 30 - 14 * k); camera.lookAt(0, 12 + 1 * k, -70);
    title.style.opacity = clamp01((t - 0.2) / 0.5);
    cap(t); ticks(scene, t); renderer.render(scene, camera);
  };
}
