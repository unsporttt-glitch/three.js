// Shot 14 (38-41 s), line 6: the prince at the prow of his war boat, pointing forward. Hero low angle.
import { THREE, setup, ticks, water, sugarPalm, captions } from '../web/kit.js';
import { hero } from '../web/hero.js';
import { panel, flame } from '../web/kbach.js';
export let duration = 3;

const toonGrad = (() => { const d = new Uint8Array([90, 170, 255]); const t = new THREE.DataTexture(d, 3, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
const toon = (o) => new THREE.MeshToonMaterial({ gradientMap: toonGrad, ...o });
function outline(mesh, s = 1.025) { const o = new THREE.Mesh(mesh.geometry, new THREE.MeshBasicMaterial({ color: '#24120a', side: THREE.BackSide })); o.scale.setScalar(s); mesh.add(o); return mesh; }

function flameCard(h, color) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 512; const g = c.getContext('2d');
  g.strokeStyle = '#24120a'; g.lineWidth = 18; flame(g, 128, 500, 480);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(h / 2, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide }));
  return m;
}

function warBoat(scene, { x = 0, z = 0, len = 24, khmer = true } = {}) {
  const g = new THREE.Group(); g.position.set(x, 0, z);
  const L = len / 2, sh = new THREE.Shape();
  sh.moveTo(-L, 1.9); sh.quadraticCurveTo(-L + 0.6, -0.3, -L + 4, -0.5); sh.lineTo(L - 4, -0.5); sh.quadraticCurveTo(L + 0.2, -0.3, L + 0.6, 2.3); sh.lineTo(-L, 1.9);
  const geo = new THREE.ExtrudeGeometry(sh, { depth: 2.8, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.12, bevelSegments: 2, curveSegments: 24 });
  geo.translate(0, 0, -1.4);
  const tex = new THREE.CanvasTexture(panel(2048, 512, { bg: khmer ? '#3a210f' : '#1f2a33' }));
  tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(1 / 8, 1 / 2.6); tex.offset.set(0, 0.5 / 2.6); tex.anisotropy = 8;
  const hull = outline(new THREE.Mesh(geo, toon({ map: tex })), 1.0);
  hull.castShadow = hull.receiveShadow = true; g.add(hull);
  // inverted-hull outline needs a slightly bigger copy, not a uniform scale of an off-centre mesh
  const ol = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: '#24120a', side: THREE.BackSide })); ol.scale.set(1.006, 1.03, 1.06); g.add(ol);
  const gold = toon({ color: '#e7b545' });
  const rail = outline(new THREE.Mesh(new THREE.BoxGeometry(len * 0.92, 0.22, 3.0), gold)); rail.position.set(0.3, 2.05, 0); g.add(rail);
  const deck = new THREE.Mesh(new THREE.BoxGeometry(len * 0.9, 0.1, 2.6), toon({ color: '#6b4422' })); deck.position.set(0.3, 1.95, 0); g.add(deck);
  // raised prow post (naga-like sweep) and stern post, gold with flame finials
  const prowCurve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(L - 0.6, 1.8, 0), new THREE.Vector3(L + 2.2, 2.5, 0), new THREE.Vector3(L + 2.0, 6.2, 0));
  g.add(new THREE.Mesh(new THREE.TubeGeometry(prowCurve, 24, 0.42, 10), gold));
  const fin = flameCard(3.2); fin.position.set(L + 2.0, 7.5, 0); fin.rotation.z = -0.25; g.add(fin);
  const sternCurve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(-L + 0.4, 1.7, 0), new THREE.Vector3(-L - 1.6, 2.2, 0), new THREE.Vector3(-L - 1.2, 4.8, 0));
  g.add(new THREE.Mesh(new THREE.TubeGeometry(sternCurve, 24, 0.34, 10), gold));
  const fin2 = flameCard(2.2); fin2.position.set(-L - 1.2, 5.7, 0); fin2.rotation.z = 0.2; g.add(fin2);
  // oars
  const oarMat = toon({ color: '#5a3418' });
  for (let i = -4; i <= 3; i++) for (const s of [-1, 1]) {
    const o = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 4.2, 6), oarMat);
    o.position.set(i * 2.1 + 0.5, 1.0, s * 2.4); o.rotation.set(s * 0.95, 0, 0.35); g.add(o);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.9, 0.06), oarMat); blade.position.set(0, -2.0, 0); o.add(blade);
  }
  g.userData.oars = g.children.filter(c => c.geometry && c.geometry.type === 'CylinderGeometry' && c.position.y === 1.0);
  scene.add(g); return g;
}

function parasol(scene, x, y, z) {
  const g = new THREE.Group(); g.position.set(x, y, z);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 6, 8), toon({ color: '#e7b545' })); pole.position.y = 3; g.add(pole);
  [[1.6, 5.2], [1.25, 5.7], [0.9, 6.15]].forEach(([r, h], i) => {
    const c = outline(new THREE.Mesh(new THREE.ConeGeometry(r, 0.55, 20, 1, true), toon({ color: i % 2 ? '#e7b545' : '#f3ead6', side: THREE.DoubleSide })), 1.04); c.position.y = h; g.add(c);
    const fr = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.22, 20, 1, true), toon({ color: '#c4202a', side: THREE.DoubleSide })); fr.position.y = h - 0.35; g.add(fr);
  });
  scene.add(g); return g;
}

export default function (cfg = {}) {
  if (cfg.dur) duration = cfg.dur;
  const { renderer, scene, camera } = setup({ sky: ['#1b1d4a', '#5b2f6a', '#d86a4a', '#ffc27a'], fog: '#c0707a', fogNear: 60, fogFar: 200 });
  renderer.toneMappingExposure = 1.0;
  scene.add(new THREE.HemisphereLight('#ffd2a8', '#2a3550', 1.4));
  const sun = new THREE.DirectionalLight('#ffb070', 2.6); sun.position.set(-40, 25, -30); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, far: 150 }); scene.add(sun);
  const front = new THREE.DirectionalLight('#ffe0c0', 1.2); front.position.set(20, 10, 30); scene.add(front);
  const sunDisk = new THREE.Mesh(new THREE.CircleGeometry(6, 48), new THREE.MeshBasicMaterial({ color: '#fff0c0', fog: false })); sunDisk.position.set(-60, 9, -140); scene.add(sunDisk);
  const lake = water(scene, '#2f5e8e', 0.0, 500); lake.material = toon({ color: '#3d6fa3' }); lake.material.fog = false;
  // far shore + palms
  const shore = new THREE.Mesh(new THREE.BoxGeometry(400, 1.2, 8), toon({ color: '#3b3a3a' })); shore.position.set(0, 0.3, -110); scene.add(shore);
  for (let i = 0; i < 26; i++) sugarPalm(scene, { x: -150 + i * 12 + (i % 3) * 3, z: -108 - (i % 2) * 4, s: 1.2 + (i % 4) * 0.2, trunk: '#3d2a3a', leaf: '#3d2a3a' });
  // our boat + rowers
  const boat = warBoat(scene, { x: 0, z: 0 });
  const rowers = [];
  for (let i = -4; i <= 2; i++) rowers.push(hero(scene, { role: 'soldier', x: i * 2.1 + 0.2, y: 2.0, z: 0.6 - (i % 2) * 0.9, h: 2.6, tint: '#ffe8d8' }));
  const prince = hero(scene, { role: 'prince', pose: 'point', flip: true, mustache: !!cfg.king, x: 9.4, y: 2.0, z: 0.3, h: 4.2, tint: '#fff4ec' });
  parasol(scene, 7.6, 2.0, -0.6);
  [...rowers, prince].forEach(r => { r.baseY = r.card.position.y; });
  // enemy (Cham) boats ahead in the distance
  const e1 = warBoat(scene, { x: 46, z: -40, khmer: false }); e1.rotation.y = 0.5;
  const e2 = warBoat(scene, { x: 70, z: -60, khmer: false }); e2.rotation.y = 0.4;
  const cap = captions(cfg.caps || [{ t0: 0, t1: 1.4, text: 'ទូកប្រឈម' }, { t0: 1.4, t1: 9, text: 'នឹងទូក' }]); document.getElementById('cap').style.top = '1600px';
  return (t) => {
    camera.fov = 40; camera.updateProjectionMatrix();
    const bob = Math.sin(t * 2.2) * 0.12;
    boat.position.y = bob; boat.rotation.z = Math.sin(t * 1.7) * 0.012;
    [...rowers, prince].forEach(r => { r.card.position.y = r.baseY + bob; });
    boat.userData.oars.forEach((o, i) => { o.rotation.z = 0.35 + Math.sin(t * 4 + (i % 2) * 0.2) * 0.35; });
    const u = t * 3 / duration; camera.position.set(17 - u * 0.6, 2.0 + Math.sin(t * 1.3) * 0.08, 27 - u * 0.8); camera.lookAt(9.5, 5.8, 0);
    [...rowers, prince].forEach(r => r.face(camera));
    cap(t); ticks(scene, t); renderer.render(scene, camera);
  };
}
