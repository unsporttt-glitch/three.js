// Line: but he had a bigger dream, a temple for Vishnu. Night; the king looks up and a glowing golden Angkor Wat appears in the sky.
import { THREE, setup, ticks, captions, platform, sugarPalm, clamp01 } from '../web/kit.js';
import { hero } from '../web/hero.js';
import { angkorWat } from './_angkorwat.js';
import { stars, glow, smooth } from './_day.js';
export let duration = 5;
export default function (cfg = {}) {
  if (cfg.dur) duration = cfg.dur;
  const { renderer, scene, camera } = setup({ sky: ['#060a24', '#16204a', '#3a3a6a'], fog: '#141a3a', fogNear: 30, fogFar: 300 });
  scene.add(new THREE.HemisphereLight('#7a8ad0', '#1a1420', 1.0));
  const key = new THREE.DirectionalLight('#a0b0ff', 1.0); key.position.set(-10, 20, 20); scene.add(key);
  const gr = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshToonMaterial({ color: '#232838' })); gr.rotation.x = -Math.PI / 2; scene.add(gr);
  platform(scene, { z: -2, w: 12, d: 8, h: 0.6, color: '#4a4a5a' });
  [[-8, -6], [9, -8], [-14, -14]].forEach(([x, z]) => sugarPalm(scene, { x, z, s: 1.2, trunk: '#141418', leaf: '#181c28' }));
  stars(scene);
  // dream temple: gold, see-through, floating in the sky
  const dream = new THREE.Group(); scene.add(dream);
  const tmp = new THREE.Scene(); const aw = angkorWat(tmp, { z: 0, palms: false, gate: false });
  aw.traverse(o => { if (o.isMesh) o.material = new THREE.MeshBasicMaterial({ color: '#ffb040', transparent: true, opacity: 0, fog: false, depthWrite: false, blending: THREE.AdditiveBlending }); });
  dream.add(aw); dream.position.set(4, 22, -90);
  const halo = glow(scene, { x: 4, y: 32, z: -92, s: 80, color: '#ffb040', opacity: 0 });
  const king = hero(scene, { role: 'prince', pose: 'stand', x: -1.6, y: 0.6, z: 0, h: 4.2, look: 0.6, mustache: true, tint: '#c8ccff' });
  const cap = captions(cfg.caps || []); document.getElementById('cap').style.top = '1620px';
  return (t) => {
    const k = smooth(clamp01(t / duration)), a = smooth(clamp01((t - 0.6) / 2.2));
    aw.traverse(o => { if (o.isMesh) o.material.opacity = 0.28 * a; }); halo.material.opacity = 0.35 * a;
    camera.fov = 44; camera.updateProjectionMatrix();
    camera.position.set(-4 + 2 * k, 2.0 + 1.5 * k, 11 - 2 * k); camera.lookAt(0, 6 + 8 * k, -20);
    king.face(camera);
    cap(t); ticks(scene, t); renderer.render(scene, camera);
  };
}
