// Line: tens of thousands of builders, about 30 years, carving apsaras. Angkor Wat half-built with bamboo scaffolding, workers, a carved apsara relief in the foreground.
import { THREE, setup, ticks, captions, clamp01 } from '../web/kit.js';
import { hero, card } from '../web/hero.js';
import { awTower } from './_angkorwat.js';
import { lights, grass, dust, smooth } from './_day.js';
import { haul } from './_haul.js';
export let duration = 5;
function drawRelief(g) { // sandstone panel with a carved dancing apsara (original simple design)
  const W = g.canvas.width, H = g.canvas.height; g.clearRect(0, 0, W, H);
  g.fillStyle = '#b8a07a'; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 3000; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '80,60,40' : '230,210,170'},.08)`; g.fillRect(Math.random() * W, Math.random() * H, 4, 4); }
  g.strokeStyle = '#6a5438'; g.lineWidth = 10; g.strokeRect(30, 30, W - 60, H - 60);
  const cx = W / 2, sh = (c, l, d) => { g.fillStyle = c; g.fill(); g.strokeStyle = d; g.lineWidth = 6; g.stroke(); };
  const body = '#c8b088', dk = '#5a4428';
  // tiara (three points)
  g.beginPath(); g.moveTo(cx - 70, 300); g.lineTo(cx - 60, 180); g.lineTo(cx - 25, 260); g.lineTo(cx, 140); g.lineTo(cx + 25, 260); g.lineTo(cx + 60, 180); g.lineTo(cx + 70, 300); g.closePath(); sh(body, 0, dk);
  g.beginPath(); g.ellipse(cx, 360, 70, 85, 0, 0, Math.PI * 2); sh(body, 0, dk);                    // head
  g.beginPath(); g.moveTo(cx - 40, 440); g.quadraticCurveTo(cx - 110, 470, cx - 100, 600); g.quadraticCurveTo(cx - 60, 720, cx - 70, 760); g.lineTo(cx + 70, 760); g.quadraticCurveTo(cx + 60, 720, cx + 100, 600); g.quadraticCurveTo(cx + 110, 470, cx + 40, 440); g.closePath(); sh(body, 0, dk); // torso
  // arms raised in dance
  [[-1, -0.9], [1, -0.4]].forEach(([s, a]) => { g.beginPath(); g.moveTo(cx + s * 95, 500); g.quadraticCurveTo(cx + s * 230, 480 + a * 200, cx + s * 200, 330 + a * 60); g.lineWidth = 46; g.strokeStyle = dk; g.stroke(); g.lineWidth = 34; g.strokeStyle = body; g.stroke(); });
  // skirt with pleats
  g.beginPath(); g.moveTo(cx - 80, 760); g.lineTo(cx + 80, 760); g.lineTo(cx + 150, 1150); g.lineTo(cx - 150, 1150); g.closePath(); sh(body, 0, dk);
  g.strokeStyle = dk; g.lineWidth = 4; for (let k = -4; k <= 4; k++) { g.beginPath(); g.moveTo(cx + k * 16, 770); g.lineTo(cx + k * 34, 1140); g.stroke(); }
  // legs, one bent
  g.beginPath(); g.moveTo(cx - 60, 1150); g.lineTo(cx - 90, 1420); g.lineWidth = 40; g.strokeStyle = dk; g.stroke(); g.lineWidth = 28; g.strokeStyle = body; g.stroke();
  g.beginPath(); g.moveTo(cx + 60, 1150); g.lineTo(cx + 190, 1260); g.lineTo(cx + 120, 1420); g.lineWidth = 40; g.strokeStyle = dk; g.stroke(); g.lineWidth = 28; g.strokeStyle = body; g.stroke();
  // flower motifs around
  for (let i = 0; i < 6; i++) { const x = 120 + (i % 2) * (W - 240), y = 300 + Math.floor(i / 2) * 500; g.beginPath(); for (let p = 0; p < 8; p++) { const a = p / 8 * Math.PI * 2; g.ellipse(x + Math.cos(a) * 34, y + Math.sin(a) * 34, 22, 12, a, 0, Math.PI * 2); } sh('#c0a880', 0, dk); }
}
export default function (cfg = {}) {
  if (cfg.dur) duration = cfg.dur;
  const { renderer, scene, camera } = setup({ sky: ['#4f7fb0', '#9cc0d8', '#f2d9a8'], fog: '#d8c9a6', fogNear: 30, fogFar: 160 });
  lights(scene); grass(scene, '#b8a070');
  const g = new THREE.Group(); scene.add(g); const m = (c) => new THREE.MeshToonMaterial({ color: c });
  const box = (w, h, d, x, y, z, c) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m(c)); b.position.set(x, y + h / 2, z); b.castShadow = b.receiveShadow = true; g.add(b); return b; };
  box(40, 2, 34, 0, 0, 0, '#9c8a6a'); box(28, 3, 24, 0, 2, 0, '#b09a74'); box(18, 4, 16, 0, 5, 0, '#9c8a6a');
  const tw = awTower(g, { y: 9, s: 1.35, color: '#b09a74' }); tw.scale.y = 0.55;            // central tower half built
  [[-6.5, 5.5], [6.5, 5.5]].forEach(([x, z]) => awTower(g, { x, y: 9, z, s: 0.95, color: '#b09a74' }).scale.y = 0.35);
  // bamboo scaffolding
  const bam = m('#c8a850');
  for (let i = -3; i <= 3; i++) for (const z of [-8, 8]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 22, 5), bam); p.position.set(i * 2.4, 11, z); g.add(p); }
  for (let y = 4; y < 22; y += 3) for (const z of [-8, 8]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 15, 5), bam); p.rotation.z = Math.PI / 2; p.position.set(0, y, z); g.add(p); }
  g.position.z = -48;
  // stone blocks and workers in front
  for (let i = 0; i < 8; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.8, 1.8), m('#c4a478')); b.position.set(-7 + i * 2.1, 0.4 + (i % 3 === 0 ? 0.8 : 0), -8.5 - (i % 2) * 1.5); b.castShadow = true; scene.add(b); }
  const cards = []; const carvers = [];
  for (let i = 0; i < 4; i++) { const c = hero(scene, { role: 'worker', x: -6 + i * 3.6, z: -7 + (i % 2) * 1.5, h: 3, hammer: true, armR: [-2.4, -2.2], flip: i % 2 === 1 }); cards.push(c); carvers.push(c); }
  const H = haul(scene, { x: -4, z: -14, n: 2, dir: 1, speed: 0.9 }); cards.push(...H.cards);
  const relief = card(scene, drawRelief, { x: 5.2, z: 1, h: 4.2, aspect: 0.6, res: 1600 }); relief.card.material.alphaTest = 0;
  dust(scene, { z: -16, area: 20, color: '#d8c8a8' });
  const cap = captions(cfg.caps || []); document.getElementById('cap').style.top = '1620px';
  return (t) => {
    const k = smooth(clamp01(t / duration));
    tw.scale.y = 0.55 + 0.25 * k; H.tick(t);
    carvers.forEach((c, i) => { if (Math.floor(t * 3 + i * 0.5) % 2 !== c.up) { c.up = Math.floor(t * 3 + i * 0.5) % 2; c.draw({ armR: c.up ? [-2.4, -2.2] : [-1.2, -0.6], hammerAng: c.up ? 2.6 : 1.4 }); } });
    camera.fov = 46; camera.updateProjectionMatrix();
    if (cfg.mode === 'relief') { camera.position.set(3.6 + 0.8 * k, 3.2, 8.5 - 2.5 * k); camera.lookAt(5.2, 3.0, 1); }   // close on the carved apsara
    else { camera.position.set(-2 + 6 * k, 3 + 2 * k, 12 - 2 * k); camera.lookAt(2 * k, 5, -20); }
    cards.forEach(c => c.face(camera)); relief.card.lookAt(camera.position.x * 0.3, relief.card.position.y, 20);
    cap(t); ticks(scene, t); renderer.render(scene, camera);
  };
}
