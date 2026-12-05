// Shot 1 (0-2 s): Angkor at night, smoke rising, title card. Slow push-in.
import { THREE, setup, ticks, ease, lerp, clamp01 } from '../web/kit.js';
import { angkorNight } from './_angkor.js';
export const duration = 2.5;
export default function () {
  const { renderer, scene, camera } = setup({ sky: ['#070a22', '#26163e', '#7a2c22'] });
  angkorNight(scene);
  const title = document.getElementById('title');
  title.innerHTML = 'ព្រះបាទជ័យវរ្ម័នទី៧<small>ដណ្តើមអង្គរមកវិញ</small>';
  return (t) => {
    const k = ease(clamp01(t / duration));
    camera.position.set(0, lerp(11, 10, k), lerp(34, 28, k)); camera.lookAt(0, 4, -40);
    title.style.opacity = clamp01((t - 0.2) / 0.4);
    ticks(scene, t); renderer.render(scene, camera);
  };
}
