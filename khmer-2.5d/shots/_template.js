// Copy to shots/sNN_name.js. One file = one shot. Times are seconds inside the shot.
import { THREE, setup, ticks, captions, ease, lerp, clamp01, sugarPalm, water } from '../web/kit.js';
import { hero, card, drawWallShield, drawBanner } from '../web/hero.js';
// import { angkorNight } from './_angkor.js';   // ready-made burning-Angkor night set
export const duration = 3;
export default function () {
  const { renderer, scene, camera } = setup({ sky: ['#4f7fb0', '#9cc0d8', '#f2d9a8'], fog: '#d8c9a6', fogNear: 30, fogFar: 140 });
  scene.add(new THREE.HemisphereLight('#fff2d8', '#6b5a3a', 1.6));
  const sun = new THREE.DirectionalLight('#ffe2b0', 2.2); sun.position.set(-20, 30, 20); scene.add(sun);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshToonMaterial({ color: '#8f9a4a' })); ground.rotation.x = -Math.PI / 2; scene.add(ground);
  const prince = hero(scene, { role: 'prince', pose: 'stand', x: 0, z: 0, h: 4.4 });
  const cap = captions([{ t0: 0, t1: 1.2, text: 'ប៉ុន្តែ' }, { t0: 1.2, t1: 9, text: 'ជ័យវរ្ម័ន', hl: true }]);
  document.getElementById('cap').style.top = '1650px';
  return (t) => {
    const k = ease(clamp01(t / duration));
    camera.fov = 38; camera.updateProjectionMatrix();
    camera.position.set(0.6, 2.4, lerp(9, 7.5, k)); camera.lookAt(0, 2.8, 0);
    prince.face(camera);
    cap(t); ticks(scene, t); renderer.render(scene, camera);
  };
}
