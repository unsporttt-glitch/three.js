// Stylised characters (original designs), "cartoon with a little realism":
// natural-ish proportions (about 6.5 heads), cel shading with a soft core shadow,
// light texture on cloth and metal. Drawn in code on a 1536x2048 canvas, shown in 3D on flat cards.
// Roles: 'prince' (gold mukut crown, collar, belt panel, blue sampot, sword),
//        'soldier' (Khmer: metal cuirass over blue shirt, red sampot + sash, crested helmet),
//        'cham' (enemy: lighter armour, green sampot, petal headdress).
import * as THREE from './three.module.js';
import { goldFill, flame, beads, band } from './kbach.js';

const INK = '#1e130e';
const HS = 0.64;   // head scale: realistic proportions (about 7 heads tall)
const SKIN = { base: '#c98c5e', shade: '#9a6440', light: '#e8b88a' };

// ---------- drawing helpers ----------
function poly(g, pts) { g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) { const p = pts[i]; if (p.length === 4) g.quadraticCurveTo(p[0], p[1], p[2], p[3]); else g.lineTo(p[0], p[1]); } g.closePath(); }
function ink(g, lw = 7) { g.lineWidth = lw; g.strokeStyle = INK; g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke(); }
// fill the current path with a side-lit gradient, a cel shadow on the right, light grain
function shade(g, base, dark, light, x0, x1, opts = {}) {
  const gr = g.createLinearGradient(x0, 0, x1, 0);
  gr.addColorStop(0, light); gr.addColorStop(0.38, base); gr.addColorStop(0.62, base); gr.addColorStop(1, dark);
  g.fillStyle = gr; g.fill();
  g.save(); g.clip();
  g.globalAlpha = 0.45; g.fillStyle = dark; g.fillRect(x0 + (x1 - x0) * (opts.cut ?? 0.68), -5000, 10000, 10000); g.globalAlpha = 1;
  if (opts.grain !== false) grain(g, opts.grainA ?? 0.06);
  g.restore(); g.globalAlpha = 1;
}
let NOISE;
function grain(g, a) {
  if (!NOISE) { NOISE = document.createElement('canvas'); NOISE.width = NOISE.height = 256; const n = NOISE.getContext('2d'); const d = n.createImageData(256, 256); for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } n.putImageData(d, 0, 0); }
  g.globalAlpha = a; g.globalCompositeOperation = 'overlay'; g.fillStyle = g.createPattern(NOISE, 'repeat'); g.fillRect(-4000, -4000, 9000, 9000); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
}
// tapered limb segment from (x0,y0) width w0 to (x1,y1) width w1
function seg(g, x0, y0, x1, y1, w0, w1, col = SKIN) {
  const a = Math.atan2(y1 - y0, x1 - x0), nx = -Math.sin(a), ny = Math.cos(a);
  g.beginPath();
  g.moveTo(x0 + nx * w0 / 2, y0 + ny * w0 / 2); g.lineTo(x1 + nx * w1 / 2, y1 + ny * w1 / 2);
  g.arc(x1, y1, w1 / 2, a + Math.PI / 2, a - Math.PI / 2, true);
  g.lineTo(x0 - nx * w0 / 2, y0 - ny * w0 / 2);
  g.arc(x0, y0, w0 / 2, a - Math.PI / 2, a + Math.PI / 2, true); g.closePath();
  const mx = Math.min(x0, x1) - w0, Mx = Math.max(x0, x1) + w0;
  shade(g, col.base, col.shade, col.light, mx, Mx, { cut: 0.62 }); ink(g, 6);
}
// one continuous limb contour: root -> mid joint -> end, with muscle bulges (bicep/forearm or thigh/calf)
function limb(g, P0, P1, P2, w, col = SKIN) {
  const [w0, wb, wj, wf, w2] = w;
  const n = (a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1; return [-dy / L, dx / L]; };
  const n1 = n(P0, P1), n2 = n(P1, P2), nj = [(n1[0] + n2[0]) / 2, (n1[1] + n2[1]) / 2];
  const at = (A, B, t) => [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t];
  const off = (p, nn, d) => [p[0] + nn[0] * d, p[1] + nn[1] * d];
  const b1 = at(P0, P1, 0.42), f1 = at(P1, P2, 0.3);
  g.beginPath();
  let p = off(P0, n1, w0 / 2); g.moveTo(p[0], p[1]);
  let c = off(b1, n1, wb / 2 * 1.12), e = off(P1, nj, wj / 2); g.quadraticCurveTo(c[0], c[1], e[0], e[1]);
  c = off(f1, n2, wf / 2 * 1.1); e = off(P2, n2, w2 / 2); g.quadraticCurveTo(c[0], c[1], e[0], e[1]);
  const a2 = Math.atan2(P2[1] - P1[1], P2[0] - P1[0]); g.arc(P2[0], P2[1], w2 / 2, a2 + Math.PI / 2, a2 - Math.PI / 2, true);
  c = off(f1, n2, -wf / 2); e = off(P1, nj, -wj / 2); g.quadraticCurveTo(c[0], c[1], e[0], e[1]);
  c = off(b1, n1, -wb / 2); e = off(P0, n1, -w0 / 2); g.quadraticCurveTo(c[0], c[1], e[0], e[1]);
  g.closePath();
  const xs = [P0[0], P1[0], P2[0]]; shade(g, col.base, col.shade, col.light, Math.min(...xs) - w0, Math.max(...xs) + w0, { cut: 0.64, grainA: 0.04 }); ink(g, 5);
  // soft joint crease
  g.beginPath(); const k1 = off(P1, nj, -wj * 0.25), k2 = off(P1, nj, wj * 0.05); g.moveTo(k1[0], k1[1]); g.lineTo(k2[0], k2[1]); g.strokeStyle = col.shade; g.lineWidth = 4; g.stroke();
}
function arm(g, sx, sy, a1, a2, L1 = 300, L2 = 270) {
  const ex = sx + Math.sin(a1) * L1, ey = sy + Math.cos(a1) * L1;
  const hx = ex + Math.sin(a2) * L2, hy = ey + Math.cos(a2) * L2;
  limb(g, [sx, sy], [ex, ey], [hx, hy], [124, 108, 74, 84, 58]);
  return { ex, ey, hx, hy };
}
function hand(g, x, y, r = 40) { g.beginPath(); g.ellipse(x, y + 8, r * 0.78, r * 1.05, 0, 0, Math.PI * 2); shade(g, SKIN.base, SKIN.shade, SKIN.light, x - r, x + r, { grain: false }); ink(g, 5);
  g.strokeStyle = SKIN.shade; g.lineWidth = 3; [-12, 0, 12].forEach(d => { g.beginPath(); g.moveTo(x + d, y + 14); g.lineTo(x + d * 1.1, y + 40); g.stroke(); }); }
function bangle(g, a, t, w = 70, gold = true) {
  const bx = a.ex + (a.hx - a.ex) * t, by = a.ey + (a.hy - a.ey) * t;
  g.save(); g.translate(bx, by); g.rotate(-Math.atan2(a.hx - a.ex, a.hy - a.ey));
  g.beginPath(); g.roundRect(-w / 2, -11, w, 22, 10); g.fillStyle = gold ? goldFill(g, 0, -11, 0, 11) : '#6b5a48'; g.fill(); ink(g, 5); g.restore();
}
function upperBand(g, sx, sy, a, w = 100) {
  const bx = sx + (a.ex - sx) * 0.45, by = sy + (a.ey - sy) * 0.45;
  g.save(); g.translate(bx, by); g.rotate(-Math.atan2(a.ex - sx, a.ey - sy));
  g.beginPath(); g.roundRect(-w / 2, -16, w, 32, 8); g.fillStyle = goldFill(g, 0, -16, 0, 16); g.fill(); ink(g, 5);
  g.fillStyle = '#2e7d5b'; g.beginPath(); g.arc(0, 0, 9, 0, Math.PI * 2); g.fill(); g.rotate(Math.PI); flame(g, 0, 14, 34); g.restore();
}
function metal(g, x0, x1, base = '#5d6670') { shade(g, base, '#2b3138', '#9aa6b1', x0, x1, { cut: 0.66, grainA: 0.12 }); }
const GOLDS = ['#e2ae48', '#9a6418', '#fbe3a0'];

// ---------- head ----------
function head(g, cx, o) {
  const top = 380, chin = 720, w = 128;
  [-1, 1].forEach(s => { g.beginPath(); g.ellipse(cx + s * (w + 4), 575, 24, 50, s * 0.12, 0, Math.PI * 2); shade(g, SKIN.base, SKIN.shade, SKIN.light, cx + s * w - 30, cx + s * w + 30, { grain: false }); ink(g, 6); });
  if (o.role === 'prince') [-1, 1].forEach(s => { g.save(); g.translate(cx + s * (w + 6), 630); g.rotate(Math.PI); flame(g, 0, 0, 74); g.restore(); });
  poly(g, [[cx - w, 480], [cx - w - 6, 600, cx - w + 22, 650], [cx - 52, chin, cx, chin + 4], [cx + 52, chin, cx + w - 22, 650], [cx + w + 6, 600, cx + w, 480], [cx, top - 40, cx - w, 480]]);
  shade(g, SKIN.base, SKIN.shade, SKIN.light, cx - w, cx + w, { cut: 0.7, grainA: 0.05 }); ink(g, 7);
  g.fillStyle = '#16100c'; poly(g, [[cx - w - 4, 520], [cx - w + 10, top - 10, cx, top - 18], [cx + w - 10, top - 10, cx + w + 4, 520], [cx + w - 30, 455, cx + 30, 445], [cx - 70, 452, cx - w - 4, 520]]); g.fill(); ink(g, 6);
  const lk = (o.look || 0) * 5, fem = !!o.female;
  // cheekbone + jaw shadow (realistic face planes)
  g.save(); poly(g, [[cx - w, 480], [cx - w - 6, 600, cx - w + 22, 650], [cx - 52, chin, cx, chin + 4], [cx + 52, chin, cx + w - 22, 650], [cx + w + 6, 600, cx + w, 480], [cx, top - 40, cx - w, 480]]); g.clip();
  g.globalAlpha = 0.35; g.fillStyle = SKIN.shade; poly(g, [[cx + 70, 600], [cx + 120, 600], [cx + 100, 680], [cx + 40, 715], [cx + 60, 660]]); g.fill();
  g.beginPath(); g.ellipse(cx, 715, 60, 14, 0, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1; g.restore();
  // brows
  g.fillStyle = '#1c120c';
  [-1, 1].forEach(s => { const t = fem ? 5 : 9; poly(g, [[cx + s * 24, 552], [cx + s * 60, 534, cx + s * 100, 544], [cx + s * 98, 544 + t * 0.6], [cx + s * 60, 540 + t, cx + s * 24, 552 + t]]); g.fill(); });
  // eyes: narrower almond, heavy upper lid, lower lid line, smaller iris
  [-1, 1].forEach(s => {
    const ex = cx + s * 58, eye = () => poly(g, [[ex - 30, 580], [ex - 4, 564, ex + 30, 578], [ex + 2, 592, ex - 30, 580]]);
    eye(); g.fillStyle = '#efe4d4'; g.fill();
    g.save(); eye(); g.clip();
    g.fillStyle = '#2e1a0e'; g.beginPath(); g.arc(ex + lk, 579, 11, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#0c0705'; g.beginPath(); g.arc(ex + lk, 579, 5, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(255,255,255,.8)'; g.beginPath(); g.arc(ex + lk - 4, 575, 2.5, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(60,30,15,.35)'; g.fillRect(ex - 40, 560, 80, 9); g.restore();
    g.beginPath(); g.moveTo(ex - 33, 581); g.quadraticCurveTo(ex - 4, 560, ex + 33, 577); ink(g, fem ? 6 : 5);
    g.beginPath(); g.moveTo(ex - 26, 586); g.quadraticCurveTo(ex, 596, ex + 24, 584); g.strokeStyle = SKIN.shade; g.lineWidth = 3; g.stroke();
    g.beginPath(); g.moveTo(ex - 24, 556); g.quadraticCurveTo(ex, 550, ex + 26, 558); g.strokeStyle = SKIN.shade; g.lineWidth = 3; g.stroke();   // lid crease
  });
  // nose: bridge shade, tip and nostril wings
  g.strokeStyle = SKIN.shade; g.lineWidth = 4;
  g.beginPath(); g.moveTo(cx + 10, 585); g.quadraticCurveTo(cx + 16, 615, cx + 20, 636); g.stroke();
  g.beginPath(); g.moveTo(cx - 26, 640); g.quadraticCurveTo(cx - 30, 652, cx - 14, 654); g.moveTo(cx + 26, 640); g.quadraticCurveTo(cx + 30, 652, cx + 14, 654); g.lineWidth = 4.5; g.strokeStyle = INK; g.stroke();
  g.fillStyle = 'rgba(40,20,10,.55)'; [-1, 1].forEach(s => { g.beginPath(); g.ellipse(cx + s * 10, 652, 6, 3, 0, 0, Math.PI * 2); g.fill(); });
  // mouth: shaped lips
  if (o.mouth === 'shout') { g.beginPath(); g.ellipse(cx, 684, 24, 17, 0, 0, Math.PI * 2); g.fillStyle = '#3e130e'; g.fill(); ink(g, 4); }
  else {
    const lip = fem ? '#9a3a3a' : '#9a5a44', sm = o.mouth === 'smile' ? 5 : 0;
    poly(g, [[cx - 28, 682 - sm], [cx - 10, 672, cx, 676], [cx + 10, 672, cx + 28, 682 - sm], [cx, 684, cx - 28, 682 - sm]]); g.fillStyle = lip; g.fill();
    poly(g, [[cx - 24, 683 - sm], [cx, 686, cx + 24, 683 - sm], [cx, 702, cx - 24, 683 - sm]]); g.fillStyle = fem ? '#b04848' : '#a86a52'; g.fill();
    g.beginPath(); g.moveTo(cx - 30, 682 - sm); g.quadraticCurveTo(cx, 688 + sm, cx + 30, 682 - sm); ink(g, 4);
  }
  if (o.mustache) { g.fillStyle = '#16100c'; poly(g, [[cx - 4, 664], [cx - 30, 660, cx - 48, 676], [cx - 26, 670, cx - 4, 672]]); g.fill(); poly(g, [[cx + 4, 664], [cx + 30, 660, cx + 48, 676], [cx + 26, 670, cx + 4, 672]]); g.fill(); }
}

// ---------- headgear ----------
function headband(g, cx) {
  poly(g, [[cx - 136, 470], [cx, 440], [cx + 136, 470], [cx + 132, 506], [cx, 478], [cx - 132, 506]]); shade(g, '#d9cdb0', '#9c8f72', '#f3ecdc', cx - 136, cx + 136, { grain: false }); ink(g, 5);
  poly(g, [[cx + 120, 480], [cx + 190, 540], [cx + 170, 560], [cx + 112, 500]]); g.fillStyle = '#d9cdb0'; g.fill(); ink(g, 4);
}
function crown(g, cx, dark) {
  const base = 470, top = 30;
  [-1, 1].forEach(s => { poly(g, [[cx + s * 118, base + 4], [cx + s * 150, base + 14], [cx + s * 146, base + 150], [cx + s * 124, base + 110]]); g.fillStyle = goldFill(g, cx, base, cx + s * 150, base + 150); g.fill(); ink(g, 6); });
  const n = 7, H = base - 40 - top - 80; let y = base - 22;
  for (let i = 0; i < n; i++) {
    const w = 250 * Math.pow(1 - i / n, 0.72) + 26, nw = 250 * Math.pow(1 - (i + 1) / n, 0.72) + 26, h = H / n;
    poly(g, [[cx - w / 2, y], [cx + w / 2, y], [cx + nw / 2 + 4, y - h], [cx - nw / 2 - 4, y - h]]);
    shade(g, ...GOLDS, cx - w / 2, cx + w / 2, { cut: 0.7, grainA: 0.1 }); ink(g, 5);
    for (let x = -w / 2 + 18; x < w / 2 - 12; x += 26) { g.fillStyle = i % 2 ? '#2e7d5b' : '#b81d27'; g.beginPath(); g.arc(cx + x, y - h * 0.5, 4.5, 0, Math.PI * 2); g.fill(); }
    y -= h;
  }
  poly(g, [[cx - 24, y + 3], [cx - 32, top + 36, cx, top], [cx + 32, top + 36, cx + 24, y + 3]]); shade(g, ...GOLDS, cx - 30, cx + 30, { grain: false }); ink(g, 5);
  for (let k = -3; k <= 3; k++) flame(g, cx + k * 38, base - 12, 54 - Math.abs(k) * 5);
  poly(g, [[cx - 150, base - 26], [cx + 150, base - 26], [cx + 144, base + 18], [cx, base + 32, cx - 144, base + 18]]);
  shade(g, ...GOLDS, cx - 150, cx + 150, { cut: 0.72 }); ink(g, 6);
  beads(g, cx - 134, cx + 134, base - 13, 5);
  g.fillStyle = '#b81d27'; g.beginPath(); g.ellipse(cx, base + 8, 12, 15, 0, 0, Math.PI * 2); g.fill(); ink(g, 4);
  [-72, 72].forEach(dx => { g.fillStyle = '#2e7d5b'; g.beginPath(); g.arc(cx + dx, base + 6, 8, 0, Math.PI * 2); g.fill(); ink(g, 4); });
}
function helmet(g, cx, khmer) {
  if (khmer) { // forward-curling crest, behind the dome
    poly(g, [[cx - 22, 330], [cx - 40, 220, cx + 10, 170], [cx + 80, 130, cx + 96, 190], [cx + 100, 240, cx + 50, 236], [cx + 20, 230, cx + 40, 200], [cx + 52, 182, cx + 30, 190], [cx + 4, 210, cx + 22, 330]]);
    metal(g, cx - 40, cx + 100, '#7a776a'); ink(g, 6);
  } else { for (let i = -2; i <= 2; i++) { g.save(); g.translate(cx + i * 40, 340); g.rotate(i * 0.25); g.beginPath(); g.ellipse(0, -60, 22, 70, 0, 0, Math.PI * 2); shade(g, '#d8ccb0', '#9c8f72', '#f3ecdc', -22, 22, { grain: false }); ink(g, 5); g.restore(); } }
  poly(g, [[cx - 140, 500], [cx - 150, 400, cx - 70, 340], [cx, 300, cx + 70, 340], [cx + 150, 400, cx + 140, 500], [cx, 470, cx - 140, 500]]);
  metal(g, cx - 150, cx + 150, khmer ? '#6b6a5e' : '#7d8a96'); ink(g, 7);
  g.strokeStyle = 'rgba(30,30,25,.6)'; g.lineWidth = 5; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(cx - 128 + k * 12, 470 - k * 36); g.quadraticCurveTo(cx, 440 - k * 40, cx + 128 - k * 12, 470 - k * 36); g.stroke(); }
  beads(g, cx - 120, cx + 120, 488, 6);
  [-1, 1].forEach(s => { poly(g, [[cx + s * 126, 486], [cx + s * 146, 486], [cx + s * 142, 620], [cx + s * 122, 600]]); metal(g, Math.min(cx + s * 122, cx + s * 146), Math.max(cx + s * 122, cx + s * 146), '#5d5c52'); ink(g, 5); });
}

// ---------- props ----------
function spear(g, x, y, len = 1300, ang = 0) {
  g.save(); g.translate(x, y); g.rotate(ang);
  g.beginPath(); g.roundRect(-9, -len * 0.75, 18, len, 8); g.fillStyle = '#6b4a2c'; g.fill(); ink(g, 5);
  poly(g, [[0, -len * 0.75 - 150], [26, -len * 0.75 - 40], [10, -len * 0.75], [-10, -len * 0.75], [-26, -len * 0.75 - 40]]); metal(g, -26, 26, '#a9b1b8'); ink(g, 5);
  g.fillStyle = '#b81d27'; g.fillRect(-14, -len * 0.75 + 4, 28, 26); g.restore();
}
function curvedSword(g, x, y, ang) {
  g.save(); g.translate(x, y); g.rotate(ang);
  poly(g, [[-14, 40], [14, 40], [30, 300, 70, 560], [40, 590], [0, 320, -14, 40]]); metal(g, -14, 70, '#b9c0c6'); ink(g, 5);
  g.beginPath(); g.roundRect(-14, -140, 28, 170, 8); g.fillStyle = '#3a2416'; g.fill(); ink(g, 5);
  g.beginPath(); g.roundRect(-34, 26, 68, 20, 6); g.fillStyle = '#8a6a3a'; g.fill(); ink(g, 4); g.restore();
}
function straightSword(g, x, y, ang) {
  g.save(); g.translate(x, y); g.rotate(ang);
  poly(g, [[-16, 40], [16, 40], [13, 500], [0, 560], [-13, 500]]); metal(g, -16, 16, '#c9ced4'); ink(g, 5);
  poly(g, [[-52, 22], [52, 22], [44, 48], [-44, 48]]); g.fillStyle = goldFill(g, -52, 0, 52, 0); g.fill(); ink(g, 5);
  g.beginPath(); g.roundRect(-15, -130, 30, 154, 8); g.fillStyle = goldFill(g, -15, 0, 15, 0); g.fill(); ink(g, 5);
  g.beginPath(); g.arc(0, -146, 22, 0, Math.PI * 2); g.fillStyle = goldFill(g, -22, -168, 22, -124); g.fill(); ink(g, 5); g.restore();
}
function roundShield(g, x, y, r, khmer) {
  g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2);
  const gr = g.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r); gr.addColorStop(0, khmer ? '#c4c6c2' : '#aebfcc'); gr.addColorStop(0.6, khmer ? '#7c7f7c' : '#6f8796'); gr.addColorStop(1, '#3a3e40');
  g.fillStyle = gr; g.fill(); g.save(); g.clip(); grain(g, 0.12); g.restore(); ink(g, 8);
  g.beginPath(); g.arc(x, y, r * 0.86, 0, Math.PI * 2); g.strokeStyle = 'rgba(30,30,30,.5)'; g.lineWidth = 5; g.stroke();
  for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2; g.fillStyle = '#2a2a2a'; g.beginPath(); g.arc(x + Math.cos(a) * r * 0.78, y + Math.sin(a) * r * 0.78, 6, 0, Math.PI * 2); g.fill(); }
  g.beginPath(); g.arc(x, y, r * 0.2, 0, Math.PI * 2); g.fillStyle = '#d6d8d4'; g.fill(); ink(g, 5);
}

// ---------- body ----------
export function drawHero(g, o) {
  const role0 = o.role || 'prince', P = o.pose || 'stand';
  const rival = role0 === 'rival', worker = role0 === 'worker', role = rival ? 'prince' : role0;
  const W = g.canvas.width; g.clearRect(0, 0, W, 2048); g.save();
  if (o.flip) { g.translate(W, 0); g.scale(-1, 1); }
  g.translate((W - 1024) / 2, 0);
  const cx = 512, sh = 810, hip = 1240;
  const sampot = o.sampot || (rival ? ['#7a1c24', '#420c12', '#a3343c'] : worker ? ['#7a5a36', '#4a341c', '#9c7a50'] : role === 'prince' ? ['#22408f', '#13255a', '#3d62b8'] : role === 'cham' ? ['#4d6a52', '#2d4232', '#6d8c72'] : ['#9b2a20', '#5e1610', '#c04a36']);
  const shirt = role === 'cham' ? { base: '#7a5a3a', shade: '#4a3420', light: '#9a7a56' } : { base: '#22304f', shade: '#111a2e', light: '#3c4c74' };

  // legs + feet
  [-1, 1].forEach(s => limb(g, [cx + s * 74, hip], [cx + s * 86, hip + 370], [cx + s * 92, hip + 690], [150, 142, 96, 108, 64]));
  [-1, 1].forEach(s => { const fx = cx + s * 98; poly(g, [[fx - 34, 1918], [fx + 34, 1918], [fx + s * 20 + 52, 1958, fx + s * 30 + 40, 1972], [fx - 40 + s * 10, 1972, fx - 44, 1950]]); shade(g, SKIN.base, SKIN.shade, SKIN.light, fx - 50, fx + 60, { grain: false }); ink(g, 5);
    g.strokeStyle = SKIN.shade; g.lineWidth = 3; for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(fx + s * (8 + k * 12), 1962); g.lineTo(fx + s * (8 + k * 12), 1972); g.stroke(); } });
  if (role === 'prince') [-1, 1].forEach(s => { g.beginPath(); g.roundRect(cx + s * 94 - 36, 1898, 72, 13, 6); g.fillStyle = goldFill(g, 0, 1898, 0, 1911); g.fill(); ink(g, 3); }); // barefoot, thin anklets only

  const L = P === 'point' ? [-1.42, -1.62] : P === 'raise' ? [-2.7, -2.95] : [-0.16, 0.06];
  let R = role !== 'prince' ? (o.weapon === 'sword' ? [0.12, 0.3] : [0.42, 2.85]) : [0.16, -0.04];

  if (o.armR) R = o.armR;
  const L2 = o.armL || L;
  // arms first, so the torso's rounded shoulders cover the joints
  const la = arm(g, cx - 232, sh + 70, L2[0], L2[1]);
  const ra = arm(g, cx + 232, sh + 70, R[0], R[1]);
  if (role === 'prince' || worker) [-1, 1].forEach(s2 => { g.beginPath(); g.ellipse(cx + s2 * 226, sh + 70, 56, 64, s2 * 0.4, 0, Math.PI * 2); shade(g, SKIN.base, SKIN.shade, SKIN.light, cx + s2 * 226 - 56, cx + s2 * 226 + 56, { cut: 0.66, grain: false }); ink(g, 5); });   // deltoids (torso covers the inner half)
  // torso with rounded shoulders
  poly(g, [[cx - 80, sh - 25], [cx - 215, sh - 20, cx - 238, sh + 80], [cx - 180, 1040, cx - 148, hip], [cx + 148, hip], [cx + 180, 1040, cx + 238, sh + 80], [cx + 215, sh - 20, cx + 80, sh - 25]]);
  if (role === 'prince' || worker) {
    shade(g, SKIN.base, SKIN.shade, SKIN.light, cx - 205, cx + 205, { cut: 0.68 }); ink(g, 7);
    g.strokeStyle = SKIN.shade; g.lineWidth = 5; g.lineCap = 'round';
    g.lineWidth = 4; g.beginPath(); g.moveTo(cx - 170, 960); g.quadraticCurveTo(cx - 90, 1010, cx - 10, 975); g.moveTo(cx + 10, 975); g.quadraticCurveTo(cx + 90, 1010, cx + 170, 960);
    g.moveTo(cx, 1060); g.quadraticCurveTo(cx - 4, 1110, cx, 1160); g.moveTo(cx - 150, 1080); g.quadraticCurveTo(cx - 120, 1150, cx - 120, 1210); g.moveTo(cx + 150, 1080); g.quadraticCurveTo(cx + 120, 1150, cx + 120, 1210); g.stroke();
    g.fillStyle = SKIN.shade; g.beginPath(); g.ellipse(cx, 1180, 6, 9, 0, 0, Math.PI * 2); g.fill();
    if (role === 'prince') { poly(g, [[cx - 196, 1000], [cx + 196, 1000], [cx + 190, 1040], [cx - 190, 1040]]); shade(g, ...GOLDS, cx - 196, cx + 196, { cut: 0.72 }); ink(g, 5); beads(g, cx - 176, cx + 176, 1020, 5); g.save(); g.translate(cx, 1040); g.rotate(Math.PI); flame(g, 0, 0, 60); g.restore(); }
  } else {
    shade(g, shirt.base, shirt.shade, shirt.light, cx - 205, cx + 205); ink(g, 7);
    poly(g, [[cx - 175, sh + 20], [cx - 70, sh + 4], [cx, sh + 50], [cx + 70, sh + 4], [cx + 175, sh + 20], [cx + 160, 1050, cx + 150, 1200], [cx, 1230, cx - 150, 1200], [cx - 160, 1050, cx - 175, sh + 20]]);
    metal(g, cx - 175, cx + 175, role === 'cham' ? '#8a8f86' : '#555d62'); ink(g, 7);
    g.strokeStyle = 'rgba(20,20,20,.55)'; g.lineWidth = 5; g.beginPath(); g.moveTo(cx, sh + 60); g.lineTo(cx, 1210); g.moveTo(cx - 150, 1120); g.quadraticCurveTo(cx, 1150, cx + 150, 1120); g.stroke();
    g.fillStyle = '#2a2a2a'; for (let y = sh + 90; y < 1200; y += 60) [-120, 120].forEach(dx => { g.beginPath(); g.arc(cx + dx, y, 6, 0, Math.PI * 2); g.fill(); });
    g.strokeStyle = '#3a2414'; g.lineWidth = 5; g.beginPath(); g.moveTo(cx - 60, sh + 6); g.quadraticCurveTo(cx, sh + 110, cx + 60, sh + 6); g.stroke();
    g.fillStyle = goldFill(g, 0, sh + 90, 0, sh + 130); g.beginPath(); g.ellipse(cx, sh + 110, 12, 18, 0, 0, Math.PI * 2); g.fill(); ink(g, 4);
  }
  // sampot
  const sp = [[cx - 170, hip - 40], [cx + 170, hip - 40], [cx + 200, hip + 300], [cx + 60, hip + 330], [cx, hip + 250], [cx - 60, hip + 330], [cx - 200, hip + 300]];
  poly(g, sp); shade(g, sampot[0], sampot[1], sampot[2], cx - 200, cx + 200, { grainA: 0.14 }); ink(g, 7);
  g.save(); poly(g, sp); g.clip(); band(g, cx - 210, cx + 210, hip + 220, 90, false); g.restore();
  g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 5; [-110, -40, 50, 120].forEach(dx => { g.beginPath(); g.moveTo(cx + dx, hip - 20); g.quadraticCurveTo(cx + dx * 1.1, hip + 120, cx + dx * 1.2, hip + 220); g.stroke(); });
  if (role !== 'prince') { // sash + hanging end
    poly(g, [[cx - 170, hip - 60], [cx + 170, hip - 60], [cx + 172, hip - 6], [cx - 172, hip - 6]]); shade(g, '#7d1f18', '#4a110c', '#a8382c', cx - 170, cx + 170, { grainA: 0.15 }); ink(g, 6);
    poly(g, [[cx - 140, hip - 20], [cx - 80, hip - 20], [cx - 70, hip + 380], [cx - 150, hip + 360]]); shade(g, '#7d1f18', '#4a110c', '#a8382c', cx - 150, cx - 70, { grainA: 0.15 }); ink(g, 6);
  } else { // gold belt + hanging front panel + medallion
    poly(g, [[cx - 178, hip - 70], [cx + 178, hip - 70], [cx + 174, hip + 10], [cx - 174, hip + 10]]); shade(g, ...GOLDS, cx - 178, cx + 178, { cut: 0.72 }); ink(g, 6);
    beads(g, cx - 160, cx + 160, hip - 56, 6); beads(g, cx - 160, cx + 160, hip - 4, 6);
    poly(g, [[cx - 46, hip], [cx + 46, hip], [cx + 42, hip + 400], [cx, hip + 440], [cx - 42, hip + 400]]); shade(g, ...GOLDS, cx - 46, cx + 46, { cut: 0.7 }); ink(g, 6);
    for (let y = hip + 50; y < hip + 380; y += 56) { g.strokeStyle = 'rgba(100,55,10,.8)'; g.lineWidth = 4; g.beginPath(); g.moveTo(cx - 36, y); g.lineTo(cx + 36, y); g.stroke(); flame(g, cx, y + 46, 34); }
    g.save(); g.translate(cx, hip - 30); g.rotate(Math.PI / 4); g.fillStyle = goldFill(g, -38, -38, 38, 38); g.fillRect(-36, -36, 72, 72); g.lineWidth = 6; g.strokeStyle = INK; g.strokeRect(-36, -36, 72, 72); g.restore();
    g.fillStyle = '#b81d27'; g.beginPath(); g.arc(cx, hip - 30, 17, 0, Math.PI * 2); g.fill(); ink(g, 5);
  }
  // neck + collar
  poly(g, [[cx - 38, 690], [cx + 38, 690], [cx + 56, sh + 30], [cx - 56, sh + 30]]); shade(g, SKIN.base, SKIN.shade, SKIN.light, cx - 60, cx + 60, { cut: 0.55, grain: false }); ink(g, 6);
  if (role === 'prince') {
    poly(g, [[cx - 196, sh + 14], [cx - 120, sh - 30, cx - 40, sh - 8], [cx, sh + 10, cx + 40, sh - 8], [cx + 120, sh - 30, cx + 196, sh + 14], [cx + 150, sh + 110, cx + 50, sh + 134], [cx, sh + 200], [cx - 50, sh + 134], [cx - 150, sh + 110, cx - 196, sh + 14]]);
    shade(g, ...GOLDS, cx - 210, cx + 210, { cut: 0.7, grainA: 0.1 }); ink(g, 7);
    for (let k = -3; k <= 3; k++) { g.save(); g.translate(cx + k * 50, sh + 54 + (3 - Math.abs(k)) * 18); g.rotate(Math.PI); flame(g, 0, 0, 48); g.restore(); }
    beads(g, cx - 170, cx + 170, sh + 18, 7);
    g.fillStyle = '#b81d27'; g.beginPath(); g.ellipse(cx, sh + 160, 15, 20, 0, 0, Math.PI * 2); g.fill(); ink(g, 5);
  }
  if (role !== 'prince' && !worker) [[la, cx - 232], [ra, cx + 232]].forEach(([a, sx]) => {
    const mx = sx + (a.ex - sx) * 0.42, my = sh + 70 + (a.ey - sh - 70) * 0.42; seg(g, sx, sh + 70, mx, my, 124, 108, shirt);
    g.beginPath(); g.ellipse(sx, sh + 50, 74, 56, sx < cx ? -0.3 : 0.3, 0, Math.PI * 2); metal(g, sx - 68, sx + 68, '#4e5559'); ink(g, 6);
  });
  if (role === 'prince') { upperBand(g, cx - 232, sh + 70, la); upperBand(g, cx + 232, sh + 70, ra); [la, ra].forEach(a => { bangle(g, a, 0.74, 80); bangle(g, a, 0.82, 84); bangle(g, a, 0.9, 80); }); }
  else [la, ra].forEach(a => bangle(g, a, 0.86, 64, false));
  if (role === 'prince') straightSword(g, ra.hx, ra.hy, o.swordUp ? Math.PI - 0.35 : 0.45);
  else if (worker && o.noPole) { /* mahout: empty hands */ }
  else if (worker && o.hammer) { g.save(); g.translate(ra.hx, ra.hy); g.rotate(o.hammerAng ?? 2.6); g.beginPath(); g.roundRect(-10, 0, 20, 230, 6); g.fillStyle = '#7a5a30'; g.fill(); ink(g, 4); g.beginPath(); g.roundRect(-55, 200, 110, 70, 12); g.fillStyle = '#6a4a28'; g.fill(); ink(g, 5); g.restore(); }
  else if (o.weapon === 'bow') { g.save(); g.translate(la.hx, la.hy); g.beginPath(); g.moveTo(0, -520); g.quadraticCurveTo(-190, 0, 0, 520); g.lineWidth = 22; g.strokeStyle = '#5a3a1a'; g.stroke(); g.beginPath(); g.moveTo(0, -520); g.lineTo(0, 520); g.lineWidth = 3; g.strokeStyle = '#eee'; g.stroke(); g.restore(); }
  else if (worker) { g.save(); g.translate(ra.hx, ra.hy); g.rotate(o.poleAng ?? 0.25); g.beginPath(); g.roundRect(-10, -1100, 20, 1700, 8); g.fillStyle = '#8a6a3a'; g.fill(); ink(g, 5); g.restore(); }
  else if (o.weapon === 'sword') curvedSword(g, ra.hx, ra.hy, o.swordAng ?? 0.55); else spear(g, ra.hx, ra.hy, 1500, 0);
  hand(g, la.hx, la.hy); hand(g, ra.hx, ra.hy);
  if (role !== 'prince' && !worker && o.shield !== false && o.weapon !== 'bow') roundShield(g, la.hx + 10, la.hy - 40, 150, role !== 'cham');
  g.save(); g.translate(cx, 735); g.scale(HS, HS); g.translate(-cx, -735);
  head(g, cx, o);
  if (role === 'prince') crown(g, cx, rival); else if (worker) headband(g, cx); else helmet(g, cx, role !== 'cham');
  g.restore();
  g.restore();
}

// ---------- crowd props ----------
export function drawWallShield(g) { // tall carved wooden shield carried in the ranks
  const W = g.canvas.width, H = g.canvas.height; g.clearRect(0, 0, W, H);
  const outline = () => poly(g, [[W * 0.12, H * 0.08], [W * 0.5, H * 0.0, W * 0.88, H * 0.08], [W * 0.92, H * 0.97], [W * 0.08, H * 0.97]]);
  outline(); shade(g, '#a08452', '#5a4424', '#c8ac76', W * 0.08, W * 0.92, { cut: 0.72, grainA: 0.18 }); ink(g, 8);
  for (let k = 0; k < 5; k++) { const y = H * (0.17 + k * 0.17); g.beginPath(); g.arc(W / 2, y, W * 0.2, 0, Math.PI * 2); g.fillStyle = '#7a6236'; g.fill(); ink(g, 5); g.beginPath(); g.arc(W / 2, y, W * 0.08, 0, Math.PI * 2); g.fillStyle = '#c8ac76'; g.fill(); ink(g, 4); }
}
export function drawBanner(g, color = '#b8862e') {
  const W = g.canvas.width, H = g.canvas.height; g.clearRect(0, 0, W, H);
  g.fillStyle = '#4a3020'; g.fillRect(W / 2 - 10, 0, 20, H);
  poly(g, [[W * 0.1, H * 0.06], [W * 0.9, H * 0.06], [W * 0.9, H * 0.48], [W * 0.5, H * 0.54], [W * 0.1, H * 0.48]]);
  shade(g, color, '#6a4a18', '#e8c070', W * 0.1, W * 0.9, { grainA: 0.15 }); ink(g, 6);
  flame(g, W / 2, H * 0.42, H * 0.28);
}

export function card(scene, drawFn, { x = 0, y = 0, z = 0, h = 3, aspect = 0.75, tint = '#ffffff', res = 2048 } = {}) {
  const c = document.createElement('canvas'); c.width = Math.round(res * aspect); c.height = res;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(h * aspect, h), new THREE.MeshBasicMaterial({ map: tex, color: tint, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide, fog: false }));
  m.position.set(x, y + h / 2, z); scene.add(m);
  const api = { card: m, draw: (s) => { drawFn(c.getContext('2d'), s); tex.needsUpdate = true; }, face: (cam) => m.lookAt(cam.position.x, m.position.y, cam.position.z) };
  api.draw({}); return api;
}

export function hero(scene, opts = {}) {
  const o = { x: 0, y: 0, z: 0, h: 3.6, ...opts };
  return card(scene, (g, s) => drawHero(g, { ...o, ...s }), { ...o, aspect: 0.75 });
}

// ---------- elephant (side view, facing right; flip:true faces left) ----------
// o: { cloth, step 0..1 walk phase, trunk 0..1 raise, flip,
//      howdah: 'royal' (ornate throne seat with parasol) | 'plain' | null, rider: hero opts (seated in the howdah),
//      mahout: true (driver on the neck), crown: true (gold crown on the head = the king's own elephant) }
const ELE = { base: '#8a8580', shade: '#5c5854', light: '#b3aea8' };
const VH = 2600, OY = 550;     // virtual canvas: 2400 x 2600, elephant drawn 550 down to leave room for the rider and parasol
function heroCrop(opts, sc, hipX, hipY, g) {
  const c = document.createElement('canvas'); c.width = 1536; c.height = 2048; drawHero(c.getContext('2d'), { ...opts, flip: false });
  g.drawImage(c, 256, 0, 1024, 1320, hipX - 512 * sc, hipY - 1240 * sc, 1024 * sc, 1320 * sc);
}
function finial(g, x, y, h) { g.save(); g.translate(x, y); poly(g, [[-14, 0], [-30, -h * 0.5, 0, -h], [30, -h * 0.5, 14, 0]]); shade(g, ...GOLDS, -30, 30, { grain: false }); ink(g, 4); g.restore(); }
function eleCrown(g, x, y) { // smaller tiered crown for the king's elephant (similar to the king's, not the same)
  const n = 5; let yy = y;
  for (let i = 0; i < n; i++) { const w = 200 * Math.pow(1 - i / n, 0.8) + 20, nw = 200 * Math.pow(1 - (i + 1) / n, 0.8) + 20, h = 44;
    poly(g, [[x - w / 2, yy], [x + w / 2, yy], [x + nw / 2, yy - h], [x - nw / 2, yy - h]]); shade(g, ...GOLDS, x - w / 2, x + w / 2, { cut: 0.7, grainA: 0.1 }); ink(g, 5);
    g.fillStyle = i % 2 ? '#2e7d5b' : '#b81d27'; g.beginPath(); g.arc(x, yy - h / 2, 7, 0, Math.PI * 2); g.fill(); yy -= h; }
  finial(g, x, yy + 4, 90);
  poly(g, [[x - 130, y + 6], [x + 130, y + 6], [x + 120, y + 40], [x - 120, y + 40]]); shade(g, ...GOLDS, x - 130, x + 130, { cut: 0.7 }); ink(g, 5); beads(g, x - 110, x + 110, y + 23, 5);
}
export function drawElephant(g, o = {}) {
  const W = g.canvas.width, H = g.canvas.height; g.clearRect(0, 0, W, H); g.save();
  if (o.flip) { g.translate(W, 0); g.scale(-1, 1); }
  g.scale(W / 2400, H / VH); g.translate(0, OY);
  const cloth = o.cloth || ['#22408f', '#13255a', '#3d62b8'], ph = (o.step || 0) * Math.PI * 2;
  const leg = (x, y, a, far) => { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.roundRect(-85, 0, 170, 560, 60); shade(g, far ? ELE.shade : ELE.base, ELE.shade, ELE.light, -85, 85, { cut: 0.7 }); ink(g, 8);
    g.beginPath(); g.roundRect(-88, 470, 176, 34, 10); g.fillStyle = goldFill(g, 0, 470, 0, 504); g.fill(); ink(g, 4);
    g.beginPath(); g.ellipse(0, 545, 92, 30, 0, 0, Math.PI * 2); g.fillStyle = '#d8d0c0'; g.fill(); ink(g, 5); g.restore(); };
  leg(700, 1250, Math.sin(ph + Math.PI) * 0.18, true); leg(1450, 1250, Math.sin(ph) * 0.18, true);
  g.beginPath(); g.moveTo(520, 1000); g.quadraticCurveTo(430, 1200, 470, 1420); g.lineWidth = 22; g.strokeStyle = ELE.shade; g.stroke();
  g.beginPath(); g.ellipse(1050, 1050, 560, 400, 0, 0, Math.PI * 2); shade(g, ELE.base, ELE.shade, ELE.light, 490, 1610, { cut: 0.75 }); ink(g, 9);
  leg(860, 1270, Math.sin(ph) * 0.2); leg(1560, 1270, Math.sin(ph + Math.PI) * 0.2);
  g.beginPath(); g.ellipse(1640, 860, 300, 330, -0.2, 0, Math.PI * 2); shade(g, ELE.base, ELE.shade, ELE.light, 1340, 1940, { cut: 0.8 }); ink(g, 9);
  const tr = o.trunk || 0;
  g.beginPath(); g.moveTo(1830, 900); g.quadraticCurveTo(2050 + tr * 120, 1100 - tr * 500, 1990 + tr * 260, 1500 - tr * 1050);
  g.quadraticCurveTo(1900 + tr * 320, 1520 - tr * 1000, 1860 + tr * 200, 1500 - tr * 1050 + 40);
  g.quadraticCurveTo(1930 + tr * 60, 1160 - tr * 450, 1700, 1050); g.closePath(); shade(g, ELE.base, ELE.shade, ELE.light, 1700, 2100, { cut: 0.8 }); ink(g, 8);
  poly(g, [[1770, 1040], [1990, 1150, 2060, 1050], [1980, 1110, 1790, 1000]]); g.fillStyle = '#f4ecd8'; g.fill(); ink(g, 6);
  g.beginPath(); g.roundRect(1900, 1060, 40, 60, 10); g.fillStyle = goldFill(g, 0, 1060, 0, 1120); g.fill(); ink(g, 4);   // tusk ring
  poly(g, [[1560, 640], [1300, 600, 1290, 900], [1300, 1150, 1500, 1140], [1600, 1000, 1560, 640]]); shade(g, ELE.base, ELE.shade, ELE.light, 1290, 1600, { cut: 0.5 }); ink(g, 8);
  g.fillStyle = '#1a120c'; g.beginPath(); g.ellipse(1720, 800, 16, 20, 0, 0, Math.PI * 2); g.fill();
  // gold face plate with kbach
  poly(g, [[1600, 600], [1800, 640], [1840, 820], [1760, 960], [1700, 760]]); shade(g, ...GOLDS, 1600, 1840, { cut: 0.7 }); ink(g, 6); flame(g, 1760, 880, 90);
  // saddle cloth with kbach band and tassels
  const cl = [[740, 690], [1400, 680], [1420, 1200], [720, 1210]];
  poly(g, cl); shade(g, cloth[0], cloth[1], cloth[2], 720, 1420, { grainA: 0.14 }); ink(g, 8);
  g.save(); poly(g, cl); g.clip(); band(g, 700, 1440, 1110, 120, false); g.restore();
  for (let x = 760; x < 1400; x += 70) { g.save(); g.translate(x, 1220); g.rotate(Math.PI); flame(g, 0, 0, 50); g.restore(); }
  g.beginPath(); g.moveTo(1420, 760); g.quadraticCurveTo(1460, 1000, 1400, 1180); g.lineWidth = 16; g.strokeStyle = '#7a2a14'; g.stroke();
  g.beginPath(); g.arc(1400, 1210, 34, 0, Math.PI * 2); g.fillStyle = goldFill(g, 1366, 1176, 1434, 1244); g.fill(); ink(g, 5);
  const hw = o.howdah === undefined ? (o.rider ? 'royal' : null) : o.howdah;
  if (hw) {
    const x0 = 800, x1 = 1340, base = 690, top = hw === 'royal' ? 470 : 560;
    if (hw === 'royal' && o.parasol !== false) { // royal parasol fixed to the throne
      g.fillStyle = '#5a3a20'; g.fillRect(866, -420, 18, base + 420);
      for (let i = 0; i < 3; i++) { const y = -440 + i * 70, w = 300 + i * 130;
        poly(g, [[875 - w * 0.25, y], [875 + w * 0.25, y], [875 + w / 2, y + 60], [875 - w / 2, y + 60]]); shade(g, i % 2 ? '#b8262a' : '#e2ae48', i % 2 ? '#6a1414' : '#9a6418', i % 2 ? '#d8504a' : '#fbe3a0', 875 - w / 2, 875 + w / 2, { grain: false }); ink(g, 5); }
      finial(g, 875, -440, 80);
    }
    // back rest (rear) with flame crest
    if (hw === 'royal') { poly(g, [[x0 - 20, base], [x0 - 20, top - 160], [x0 + 40, top - 230, x0 + 90, top - 160], [x0 + 90, base]]); shade(g, ...GOLDS, x0 - 20, x0 + 90, { cut: 0.7 }); ink(g, 6); flame(g, x0 + 35, top - 120, 120); }
    // seated rider: upper body inside the throne, holding the sword
    if (o.rider) heroCrop(o.rider, 0.6, 1060, base - 40, g);
    // front wall + railing with naga-like finials
    poly(g, [[x0, base + 10], [x1, base + 10], [x1 + 20, top + 60], [x0 - 10, top + 60]]); shade(g, ...GOLDS, x0, x1 + 20, { cut: 0.72, grainA: 0.1 }); ink(g, 7);
    g.save(); poly(g, [[x0, base + 10], [x1, base + 10], [x1 + 20, top + 60], [x0 - 10, top + 60]]); g.clip(); band(g, x0 - 20, x1 + 40, top + 110, 70, false); g.restore();
    for (let x = x0 + 40; x < x1; x += 60) { g.fillStyle = '#7a4a10'; g.fillRect(x, top + 140, 16, base - top - 150); }
    poly(g, [[x0 - 30, top + 60], [x1 + 40, top + 60], [x1 + 40, top + 30], [x0 - 30, top + 30]]); shade(g, ...GOLDS, x0, x1, { cut: 0.7 }); ink(g, 5);
    if (hw === 'royal') { [[x0 - 20, top + 30], [x1 + 30, top + 30]].forEach(([x, y]) => { g.save(); g.translate(x, y); poly(g, [[-16, 0], [-40, -80, 10, -150], [60, -170, 40, -110], [20, -90, 16, 0]]); shade(g, ...GOLDS, -40, 60, { grain: false }); ink(g, 5); g.restore(); }); }
  }
  if (o.mahout) heroCrop({ role: 'worker', noPole: true, armR: [-1.2, -0.8], armL: [0.6, -0.6] }, 0.42, 1500, 700, g);
  if (o.crown) eleCrown(g, 1650, 560);
  g.restore();
}
export function elephant(scene, opts = {}) {
  const o = { x: 0, y: 0, z: 0, h: 5, ...opts };
  return card(scene, (g, s) => drawElephant(g, { ...o, ...s }), { ...o, h: o.h * VH / 2048, aspect: 2400 / VH, res: o.res || 1600 });
}
// Royal parasol (chhatr): tiered gold and red, on a tall pole.
export function drawParasol(g, o = {}) {
  const W = g.canvas.width, H = g.canvas.height; g.clearRect(0, 0, W, H);
  g.fillStyle = '#5a3a20'; g.fillRect(W / 2 - W * 0.025, H * 0.08, W * 0.05, H * 0.92);
  const tiers = o.tiers || 3;
  for (let i = 0; i < tiers; i++) {
    const y = H * (0.08 + i * 0.09), w = W * (0.36 + i * 0.16);
    poly(g, [[W / 2 - w * 0.25, y], [W / 2 + w * 0.25, y], [W / 2 + w / 2, y + H * 0.08], [W / 2 - w / 2, y + H * 0.08]]);
    shade(g, i % 2 ? (o.color || '#b8262a') : '#e2ae48', i % 2 ? '#6a1414' : '#9a6418', i % 2 ? '#d8504a' : '#fbe3a0', W / 2 - w / 2, W / 2 + w / 2, { grain: false }); ink(g, 5);
    for (let x = -w / 2 + 10; x < w / 2; x += 26) { g.fillStyle = '#fbe3a0'; g.beginPath(); g.arc(W / 2 + x, y + H * 0.085, 5, 0, Math.PI * 2); g.fill(); }
  }
  poly(g, [[W / 2 - 14, H * 0.08], [W / 2, H * 0.01], [W / 2 + 14, H * 0.08]]); g.fillStyle = goldFill(g, 0, 0, 0, H * 0.08); g.fill(); ink(g, 4);
}

// ---------- queen (original design): tiara crown, gold collar, red sbai shawl over one shoulder, long silk sampot, barefoot ----------
export function drawQueen(g, o = {}) {
  const W = g.canvas.width; g.clearRect(0, 0, W, 2048); g.save();
  if (o.flip) { g.translate(W, 0); g.scale(-1, 1); }
  g.translate((W - 1024) / 2, 0);
  const cx = 512, sh = 820, hip = 1220, silk = o.silk || ['#8a1f3a', '#4a0c1e', '#b83a5a'];
  // feet + anklets
  [-1, 1].forEach(s => { g.beginPath(); g.ellipse(cx + s * 60, 1960, 50, 20, 0, 0, Math.PI * 2); shade(g, SKIN.base, SKIN.shade, SKIN.light, cx + s * 60 - 50, cx + s * 60 + 50, { grain: false }); ink(g, 5);
    g.beginPath(); g.roundRect(cx + s * 60 - 34, 1926, 68, 12, 6); g.fillStyle = goldFill(g, 0, 1926, 0, 1938); g.fill(); ink(g, 3); });
  // arms (slender): left on the waist, right resting forward
  const thin = (x0, y0, x1, y1) => seg(g, x0, y0, x1, y1, 84, 62);
  const L = [[cx - 180, sh + 60], [cx - 250, sh + 330], [cx - 160, hip - 60]], Rr = [[cx + 180, sh + 60], [cx + 230, sh + 340], [cx + 200, sh + 600]];
  thin(...L[0], ...L[1]); thin(...L[1], ...L[2]); thin(...Rr[0], ...Rr[1]); thin(...Rr[1], ...Rr[2]);
  // torso
  poly(g, [[cx - 70, sh - 20], [cx - 180, sh - 10, cx - 190, sh + 80], [cx - 140, 1060, cx - 150, hip], [cx + 150, hip], [cx + 140, 1060, cx + 190, sh + 80], [cx + 180, sh - 10, cx + 70, sh - 20]]);
  shade(g, SKIN.base, SKIN.shade, SKIN.light, cx - 190, cx + 190, { cut: 0.68 }); ink(g, 6);
  // long silk sampot to the ankles with a front pleat and kbach hem
  const sk = [[cx - 160, hip - 30], [cx + 160, hip - 30], [cx + 150, 1920], [cx - 150, 1920]];
  poly(g, sk); shade(g, silk[0], silk[1], silk[2], cx - 160, cx + 160, { grainA: 0.14 }); ink(g, 7);
  g.save(); poly(g, sk); g.clip(); band(g, cx - 180, cx + 180, 1850, 100, false); g.restore();
  poly(g, [[cx - 30, hip], [cx + 40, hip], [cx + 30, 1900], [cx - 20, 1900]]); shade(g, ...GOLDS, cx - 30, cx + 40, { cut: 0.7 }); ink(g, 5);
  g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 4; [-100, -60, 80, 115].forEach(dx => { g.beginPath(); g.moveTo(cx + dx, hip); g.lineTo(cx + dx * 0.95, 1840); g.stroke(); });
  // gold belt
  poly(g, [[cx - 162, hip - 60], [cx + 162, hip - 60], [cx + 160, hip], [cx - 160, hip]]); shade(g, ...GOLDS, cx - 162, cx + 162, { cut: 0.72 }); ink(g, 5); beads(g, cx - 150, cx + 150, hip - 30, 5);
  // sbai shawl: from left shoulder across the chest to the right hip, hanging end behind the left shoulder
  poly(g, [[cx - 190, sh - 10], [cx - 60, sh - 30], [cx + 170, 1080], [cx + 150, hip - 50], [cx - 40, 1110], [cx - 190, 980]]);
  shade(g, '#b8262a', '#6a1414', '#d8504a', cx - 190, cx + 170, { grainA: 0.12 }); ink(g, 6);
  g.save(); poly(g, [[cx - 190, sh - 10], [cx - 60, sh - 30], [cx + 170, 1080], [cx + 150, hip - 50], [cx - 40, 1110], [cx - 190, 980]]); g.clip();
  g.strokeStyle = '#e2ae48'; g.lineWidth = 16; g.beginPath(); g.moveTo(cx - 60, sh - 30); g.lineTo(cx + 170, 1080); g.stroke(); g.beginPath(); g.moveTo(cx - 40, 1110); g.lineTo(cx - 190, 980); g.stroke(); g.restore();
  // neck + collar
  poly(g, [[cx - 32, 690], [cx + 32, 690], [cx + 44, sh], [cx - 44, sh]]); shade(g, SKIN.base, SKIN.shade, SKIN.light, cx - 50, cx + 50, { cut: 0.55, grain: false }); ink(g, 5);
  poly(g, [[cx - 170, sh - 10], [cx + 170, sh - 10], [cx + 120, sh + 80, cx, sh + 120], [cx - 120, sh + 80, cx - 170, sh - 10]]); shade(g, ...GOLDS, cx - 170, cx + 170, { cut: 0.7, grainA: 0.1 }); ink(g, 6);
  for (let k = -2; k <= 2; k++) { g.save(); g.translate(cx + k * 50, sh + 40 + (2 - Math.abs(k)) * 16); g.rotate(Math.PI); flame(g, 0, 0, 40); g.restore(); }
  // bracelets + hands
  [L[2], Rr[2]].forEach(([x, y]) => { g.beginPath(); g.roundRect(x - 36, y - 60, 72, 30, 10); g.fillStyle = goldFill(g, 0, y - 60, 0, y - 30); g.fill(); ink(g, 4); hand(g, x, y, 36); });
  // head (shared), lips, long earrings, hair bun, tiara
  g.save(); g.translate(cx, 735); g.scale(HS * 1.02, HS * 1.02); g.translate(-cx, -735);
  head(g, cx, { mouth: 'smile', look: o.look || 0, female: true });
  g.fillStyle = '#a8303a'; g.beginPath(); g.ellipse(cx, 680, 22, 9, 0, 0, Math.PI * 2); g.fill();
  [-1, 1].forEach(s => { g.save(); g.translate(cx + s * 134, 640); g.rotate(Math.PI); flame(g, 0, 0, 90); g.restore(); });
  g.fillStyle = '#16100c'; g.beginPath(); g.ellipse(cx, 330, 90, 80, 0, 0, Math.PI * 2); g.fill(); ink(g, 5);
  poly(g, [[cx - 140, 480], [cx + 140, 480], [cx + 132, 430], [cx - 132, 430]]); shade(g, ...GOLDS, cx - 140, cx + 140, { cut: 0.7 }); ink(g, 5); beads(g, cx - 120, cx + 120, 455, 5);
  [[-90, 120], [0, 230], [90, 120]].forEach(([dx, h]) => { poly(g, [[cx + dx - 34, 432], [cx + dx - 40, 432 - h * 0.6, cx + dx, 432 - h], [cx + dx + 40, 432 - h * 0.6, cx + dx + 34, 432]]); shade(g, ...GOLDS, cx + dx - 40, cx + dx + 40, { grain: false }); ink(g, 5); });
  g.fillStyle = '#b81d27'; g.beginPath(); g.ellipse(cx, 455, 10, 13, 0, 0, Math.PI * 2); g.fill(); ink(g, 3);
  g.restore(); g.restore();
}
export function queen(scene, opts = {}) {
  const o = { x: 0, y: 0, z: 0, h: 3.6, ...opts };
  return card(scene, (g, s) => drawQueen(g, { ...o, ...s }), { ...o, aspect: 0.75 });
}
