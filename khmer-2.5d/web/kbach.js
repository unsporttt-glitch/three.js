// Khmer-style ornament drawn in code: gold on dark brown.
// Flame/lotus border bands (kbach) + diamond floral tiles + bead chains.
export const GOLD = ['#f7dc8a', '#e0b14a', '#a8741f'];
export const BROWN = '#3a210f';

export function goldFill(g, x0, y0, x1, y1) {
  const gr = g.createLinearGradient(x0, y0, x1, y1);
  gr.addColorStop(0, GOLD[0]); gr.addColorStop(0.5, GOLD[1]); gr.addColorStop(1, GOLD[2]); return gr;
}

// diamond floral tile (4 pointed petals + 4 round petals + centre + corner dots)
export function tile(g, x, y, s) {
  g.save(); g.translate(x, y); g.fillStyle = goldFill(g, -s, -s, s, s);
  for (let i = 0; i < 4; i++) {
    g.save(); g.rotate(i * Math.PI / 2);
    g.beginPath(); g.moveTo(0, -s * 0.18); g.quadraticCurveTo(s * 0.26, -s * 0.55, 0, -s); g.quadraticCurveTo(-s * 0.26, -s * 0.55, 0, -s * 0.18); g.fill();
    g.rotate(Math.PI / 4); g.beginPath(); g.ellipse(0, -s * 0.42, s * 0.14, s * 0.2, 0, 0, Math.PI * 2); g.fill();
    g.restore();
  }
  g.fillStyle = BROWN; g.beginPath(); g.arc(0, 0, s * 0.2, 0, Math.PI * 2); g.fill();
  g.fillStyle = GOLD[0]; g.beginPath(); g.arc(0, 0, s * 0.12, 0, Math.PI * 2); g.fill();
  g.restore();
}

// flame / lotus-bud motif (kbach phñi), pointing up, height h
export function flame(g, x, y, h) {
  const w = h * 0.42; g.save(); g.translate(x, y); g.fillStyle = goldFill(g, 0, -h, 0, 0);
  g.beginPath(); g.moveTo(0, -h);
  g.bezierCurveTo(w * 0.25, -h * 0.75, w, -h * 0.55, w * 0.9, -h * 0.22);
  g.bezierCurveTo(w * 0.8, -h * 0.02, w * 0.3, 0, 0, 0);
  g.bezierCurveTo(-w * 0.3, 0, -w * 0.8, -h * 0.02, -w * 0.9, -h * 0.22);
  g.bezierCurveTo(-w, -h * 0.55, -w * 0.25, -h * 0.75, 0, -h); g.fill();
  // inner leaf cut lines
  g.strokeStyle = BROWN; g.lineWidth = Math.max(1.5, h * 0.035); g.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    const yy = -h * (0.18 + i * 0.17), ww = w * (0.7 - i * 0.16);
    g.beginPath(); g.moveTo(0, yy - h * 0.12); g.quadraticCurveTo(ww * 0.6, yy - h * 0.06, ww, yy + h * 0.03); g.stroke();
    g.beginPath(); g.moveTo(0, yy - h * 0.12); g.quadraticCurveTo(-ww * 0.6, yy - h * 0.06, -ww, yy + h * 0.03); g.stroke();
  }
  g.beginPath(); g.moveTo(0, -h * 0.05); g.lineTo(0, -h * 0.82); g.stroke();
  g.restore();
}

export function beads(g, x0, x1, y, r) {
  g.fillStyle = goldFill(g, 0, y - r, 0, y + r);
  for (let x = x0 + r; x < x1; x += r * 2.6) { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); }
}
export function rule(g, x0, x1, y, t) { g.fillStyle = goldFill(g, 0, y, 0, y + t); g.fillRect(x0, y, x1 - x0, t); }

// a full border band: rules + beads + a row of flames (flip = pointing down)
export function band(g, x0, x1, y, h, flip = false) {
  g.save();
  if (flip) { g.translate(0, y * 2 + h); g.scale(1, -1); }
  rule(g, x0, x1, y, h * 0.04); beads(g, x0, x1, y + h * 0.12, h * 0.045);
  rule(g, x0, x1, y + h * 0.2, h * 0.025);
  const fh = h * 0.68, step = fh * 0.62;
  for (let x = x0 + step / 2, i = 0; x < x1 + step; x += step, i++) flame(g, x, y + h * 0.95, i % 2 ? fh * 0.72 : fh);
  rule(g, x0, x1, y + h * 0.96, h * 0.04);
  g.restore();
}

export function tiles(g, x0, y0, x1, y1, s) {
  for (let y = y0 + s, r = 0; y < y1 - s * 0.5; y += s * 1.15, r++)
    for (let x = x0 + s + (r % 2) * s * 1.15, c = 0; x < x1 - s * 0.5; x += s * 2.3, c++) {
      tile(g, x, y, s * 0.55);
      g.fillStyle = GOLD[1]; g.beginPath(); g.arc(x + s * 1.15, y, s * 0.07, 0, Math.PI * 2); g.fill();
    }
}

// a patterned canvas: band / tiles / band, like a textile or carved panel
export function panel(w, h, { bandH = h * 0.22, tileS = h * 0.12, bg = BROWN } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  band(g, 0, w, 0, bandH, true);
  tiles(g, 0, bandH, w, h - bandH, tileS);
  band(g, 0, w, h - bandH, bandH, false);
  return c;
}
