import { drawHero, drawWallShield, drawBanner } from '../web/hero.js';
import { panel } from '../web/kbach.js';
export default function () {
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1920; document.getElementById('stage').appendChild(c);
  const g = c.getContext('2d'); const bg = g.createLinearGradient(0, 0, 0, 1500); bg.addColorStop(0, '#7f9bb5'); bg.addColorStop(1, '#c9b98f'); g.fillStyle = bg; g.fillRect(0, 0, 1080, 1920);
  g.drawImage(panel(1080, 420), 0, 1500);
  const mk = (w, h) => { const k = document.createElement('canvas'); k.width = w; k.height = h; return k; };
  const s = mk(400, 1400); drawWallShield(s.getContext('2d')); const b = mk(300, 1400); drawBanner(b.getContext('2d'));
  g.drawImage(b, 900, 200, 160, 750); g.drawImage(s, 940, 760, 110, 380);
  const h = mk(1536, 2048);
  drawHero(h.getContext('2d'), { role: 'prince' }); g.drawImage(h, -150, 0, 1020, 1360);
  drawHero(h.getContext('2d'), { role: 'soldier', mustache: true, weapon: 'sword', shield: false }); g.drawImage(h, 480, 520, 480, 640);
  drawHero(h.getContext('2d'), { role: 'soldier' }); g.drawImage(h, 650, 520, 480, 640);
  drawHero(h.getContext('2d'), { role: 'cham', flip: true }); g.drawImage(h, 600, 1000, 360, 480);
  return () => {};
}
