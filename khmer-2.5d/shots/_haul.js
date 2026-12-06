// Elephants hauling sandstone blocks on rollers with ropes; mahout on each neck. Returns {cards, tick(t)}.
import { THREE } from '../web/kit.js';
import { elephant, hero } from '../web/hero.js';
const PLAIN = ['#7a5a36', '#4a341c', '#9c7a50'];
export function haul(scene, { x = 0, z = 0, n = 2, dir = 1, speed = 0.7 } = {}) {
  const items = [], sand = new THREE.MeshToonMaterial({ color: '#c4a478' }), wood = new THREE.MeshToonMaterial({ color: '#6a4a28' });
  for (let i = 0; i < n; i++) {
    const zz = z - i * 5, e = elephant(scene, { x, z: zz, h: 5, cloth: PLAIN, howdah: null, mahout: true, flip: dir < 0, res: 1100 });
    const blk = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.3, 1.5), sand); blk.castShadow = true; scene.add(blk);
    const rollers = [0, 1, 2].map(() => { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 1.8, 8), wood); r.rotation.x = Math.PI / 2; scene.add(r); return r; });
    const rope = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), new THREE.LineBasicMaterial({ color: '#3a2410' })); scene.add(rope);
    const pusher = hero(scene, { role: 'worker', h: 2.6, armR: [-1.4, -1.3], armL: [-1.4, -1.3], noPole: true, flip: dir < 0 });
    items.push({ e, blk, rollers, rope, pusher, x0: x - dir * i * 3, zz, ph: i * 0.37 });
  }
  let f = 0;
  return {
    cards: items.flatMap(it => [it.e, it.pusher]),
    tick(t) {
      const redraw = f++ % 2 === 0;
      items.forEach(it => {
        const ex = it.x0 + dir * t * speed; it.e.card.position.x = ex;
        if (redraw) it.e.draw({ step: t * 0.5 + it.ph, trunk: 0.15 });
        const bx = ex - dir * 6.5; it.blk.position.set(bx, 0.95, it.zz + 0.3);
        it.rollers.forEach((r, k) => { r.position.set(bx - 0.8 + k * 0.8, 0.15, it.zz + 0.3); r.rotation.y = 0; r.rotation.z = -t * dir; });
        const p = it.rope.geometry.attributes.position.array; p.set([ex - dir * 2.8, 2.2, it.zz + 0.2, bx + dir * 1.1, 1.0, it.zz + 0.3]); it.rope.geometry.attributes.position.needsUpdate = true;
        it.pusher.card.position.set(bx - dir * 1.6, 1.3, it.zz + 0.5);
      });
    },
  };
}
