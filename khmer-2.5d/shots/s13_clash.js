// Shot 13, line 6: spears and swords clash on the boat decks. Shaky close, sparks on each hit.
import { THREE, setup, ticks, water, captions } from '../web/kit.js';
import { hero } from '../web/hero.js';
import { panel } from '../web/kbach.js';
export let duration = 3;
export const HITS = [0.55, 1.25, 1.95, 2.55];   // seconds inside the shot; audio places sword clangs here
export default function (cfg = {}) {
  if (cfg.dur) duration = cfg.dur;
  const hits = cfg.hits || HITS;
  const { renderer, scene, camera } = setup({ sky: ['#1b1d4a', '#5b2f6a', '#d86a4a', '#ffc27a'], fog: '#c0707a', fogNear: 40, fogFar: 200 });
  scene.add(new THREE.HemisphereLight('#ffd2a8', '#2a3550', 1.5));
  const lake = water(scene, '#3d6fa3', 0, 400); lake.material = new THREE.MeshToonMaterial({ color: '#3d6fa3' });
  // deck edge with the Khmer pattern
  const tex = new THREE.CanvasTexture(panel(2048, 512)); tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = THREE.RepeatWrapping; tex.repeat.set(2, 1);
  const deck = new THREE.Mesh(new THREE.BoxGeometry(30, 2, 6), [0, 1, 2, 3, 4, 5].map(i => i === 4 ? new THREE.MeshBasicMaterial({ map: tex }) : new THREE.MeshToonMaterial({ color: '#5a3418' })));
  deck.position.set(0, 0.6, 0); scene.add(deck);
  const khmer = hero(scene, { role: 'soldier', weapon: 'sword', shield: true, x: -0.75, y: 1.6, z: 0, h: 3.6, mustache: true });
  const cham = hero(scene, { role: 'cham', weapon: 'sword', shield: true, flip: true, x: 0.75, y: 1.6, z: 0.05, h: 3.5 });
  // spark burst sprite
  const sc = document.createElement('canvas'); sc.width = sc.height = 256; const sg = sc.getContext('2d');
  const gr = sg.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, 'rgba(255,255,230,1)'); gr.addColorStop(0.25, 'rgba(255,220,120,.9)'); gr.addColorStop(1, 'rgba(255,140,40,0)');
  sg.fillStyle = gr; sg.fillRect(0, 0, 256, 256); sg.strokeStyle = '#fff6c8'; sg.lineWidth = 6;
  for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; sg.beginPath(); sg.moveTo(128 + Math.cos(a) * 30, 128 + Math.sin(a) * 30); sg.lineTo(128 + Math.cos(a) * (80 + (i % 3) * 25), 128 + Math.sin(a) * (80 + (i % 3) * 25)); sg.stroke(); }
  const spark = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthTest: false, fog: false }));
  spark.position.set(0, 3.75, 0.5); scene.add(spark);
  const cap = captions(cfg.caps || [{ t0: 0, t1: 1.5, text: 'លំពែងប្រឈម' }, { t0: 1.5, t1: 99, text: 'នឹងលំពែង' }]); document.getElementById('cap').style.top = '1700px';
  let last = '';
  return (t) => {
    // swing cycle: raise before each hit, strike on the hit, recover after
    const h = hits.reduce((b, x) => Math.abs(t - x) < Math.abs(t - b) ? x : b, hits[0]), d = t - h;
    const phase = d < -0.18 ? 'up' : d < 0.12 ? 'hit' : 'down';
    const key = phase + h;
    if (key !== last) {
      last = key;
      const up = { armR: [2.5, 2.85], swordAng: -2.75 }, hit = { armR: [1.45, 1.55], swordAng: -1.45 }, down = { armR: [0.55, 0.35], swordAng: -0.5 };
      const k = phase === 'up' ? up : phase === 'hit' ? hit : down, c = phase === 'up' ? down : phase === 'hit' ? hit : up;
      khmer.draw({ ...k, mouth: phase === 'hit' ? 'shout' : 'flat' }); cham.draw({ ...c, mouth: phase === 'hit' ? 'shout' : 'flat' });
    }
    const f = Math.max(0, 1 - Math.abs(d) / 0.14); spark.material.opacity = f; spark.scale.setScalar(0.3 + 1.3 * f);
    const shake = Math.max(0, 1 - Math.abs(d) / 0.25) * 0.12;
    camera.fov = 38; camera.updateProjectionMatrix();
    camera.position.set(Math.sin(t * 37) * shake + 0.2, 3.4 + Math.cos(t * 41) * shake, 7.2 - t * 0.25); camera.lookAt(0, 3.3, 0);
    khmer.face(camera); cham.face(camera);
    cap(t); ticks(scene, t); renderer.render(scene, camera);
  };
}
