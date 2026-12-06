// Line: Angkor Wat, the largest religious monument in the world. Sunrise reveal, camera rises along the causeway.
import { THREE, setup, ticks, captions, clamp01 } from '../web/kit.js';
import { angkorWat, sunDisk } from './_angkorwat.js';
import { lights, glow, smooth } from './_day.js';
export let duration = 5;
export default function (cfg = {}) {
  if (cfg.dur) duration = cfg.dur;
  const { renderer, scene, camera } = setup({ sky: ['#3a5a9a', '#e09a70', '#ffd890'], fog: '#f0b880', fogNear: 60, fogFar: 260 });
  lights(scene, { sky: '#ffe0c0', gnd: '#5a4a3a', hemi: 1.4, sun: '#ffc080', sunI: 1.8, pos: [0, 14, -60] });
  angkorWat(scene, { z: -60, color: '#9c8064', moat: '#7a8ab0' });
  const sun = sunDisk(scene, { x: 0, y: 8, z: -230, r: 11 }); const gl = glow(scene, { x: 0, y: 8, z: -228, s: 110, color: '#ffb060', opacity: 0.55 });
  const cap = captions(cfg.caps || []); document.getElementById('cap').style.top = '1620px';
  return (t) => {
    const k = smooth(clamp01(t / duration));
    sun.position.y = 14 + 16 * k; gl.position.y = sun.position.y;
    camera.fov = 58 - 10 * k; camera.updateProjectionMatrix();       // low on the causeway looking up, then crane up to the full temple
    camera.position.set(0, 1.2 + 16 * k, -18 + 22 * k); camera.lookAt(0, 22 - 8 * k, -60);
    cap(t); ticks(scene, t); renderer.render(scene, camera);
  };
}
