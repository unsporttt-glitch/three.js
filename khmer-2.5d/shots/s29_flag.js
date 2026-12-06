// Line: today Angkor Wat is on the Khmer flag. The national flag waves in front of Angkor Wat at sunrise.
import { THREE, setup, ticks, captions, clamp01 } from '../web/kit.js';
import { angkorWat, sunDisk } from './_angkorwat.js';
import { lights, glow, smooth } from './_day.js';
export let duration = 5;
function drawFlag(c) {
  const g = c.getContext('2d'), W = c.width, H = c.height;
  g.fillStyle = '#032ea1'; g.fillRect(0, 0, W, H); g.fillStyle = '#e00025'; g.fillRect(0, H / 4, W, H / 2);
  // white temple: three towers on a stepped base, black lines
  const cx = W / 2, by = H * 0.68, s = H / 400;
  g.fillStyle = '#fff'; g.strokeStyle = '#000'; g.lineWidth = 2 * s;
  const rect = (x, y, w, h) => { g.fillRect(x, y, w, h); g.strokeRect(x, y, w, h); };
  rect(cx - 120 * s, by - 10 * s, 240 * s, 10 * s); rect(cx - 105 * s, by - 22 * s, 210 * s, 12 * s); rect(cx - 90 * s, by - 34 * s, 180 * s, 12 * s);
  const tower = (x, h, w) => { g.beginPath(); g.moveTo(x - w, by - 34 * s); g.lineTo(x - w, by - 34 * s - h * 0.45); g.quadraticCurveTo(x - w * 0.9, by - 34 * s - h, x, by - 34 * s - h * 1.12); g.quadraticCurveTo(x + w * 0.9, by - 34 * s - h, x + w, by - 34 * s - h * 0.45); g.lineTo(x + w, by - 34 * s); g.closePath(); g.fill(); g.stroke();
    for (let k = 1; k < 6; k++) { g.beginPath(); g.moveTo(x - w * (1 - k * 0.12), by - 34 * s - h * (0.45 + k * 0.1)); g.lineTo(x + w * (1 - k * 0.12), by - 34 * s - h * (0.45 + k * 0.1)); g.stroke(); } };
  tower(cx - 68 * s, 60 * s, 16 * s); tower(cx + 68 * s, 60 * s, 16 * s); tower(cx, 82 * s, 20 * s);
  [-40, 40].forEach(dx => rect(cx + dx * s - 22 * s, by - 60 * s, 44 * s, 26 * s));
}
export default function (cfg = {}) {
  if (cfg.dur) duration = cfg.dur;
  const { renderer, scene, camera } = setup({ sky: ['#3a6ab0', '#a8c8e8', '#ffe0a8'], fog: '#f0d0a0', fogNear: 60, fogFar: 260 });
  lights(scene, { sky: '#ffe8c8', gnd: '#5a4a3a', sunI: 2.0, pos: [-20, 30, 40] });
  angkorWat(scene, { z: -70, color: '#a08a6a', moat: '#7a9ac0' });
  sunDisk(scene, { x: -20, y: 40, z: -230, r: 9 }); glow(scene, { x: -20, y: 40, z: -228, s: 80, color: '#ffd080', opacity: 0.45 });
  const c = document.createElement('canvas'); c.width = 1200; c.height = 800; drawFlag(c);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const geo = new THREE.PlaneGeometry(9, 6, 40, 20); const base = geo.attributes.position.array.slice();
  const flag = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide, roughness: 0.8 })); flag.position.set(4.6, 12, 0); scene.add(flag);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 16, 8), new THREE.MeshToonMaterial({ color: '#d8d0c0' })); pole.position.set(0, 8, 0); scene.add(pole);
  const cap = captions(cfg.caps || []); document.getElementById('cap').style.top = '1620px';
  return (t) => {
    const p = geo.attributes.position.array;
    for (let i = 0; i < p.length; i += 3) { const u = (base[i] + 4.5) / 9; p[i + 2] = Math.sin(base[i] * 0.9 - t * 4 + base[i + 1] * 0.3) * 0.45 * u; p[i + 1] = base[i + 1] - u * u * 0.4; }
    geo.attributes.position.needsUpdate = true; geo.computeVertexNormals();
    const k = smooth(clamp01(t / duration));
    camera.fov = 44; camera.updateProjectionMatrix();
    camera.position.set(3 + 2 * k, 6 + 1 * k, 22 - 4 * k); camera.lookAt(3, 11, -20);
    cap(t); ticks(scene, t); renderer.render(scene, camera);
  };
}
