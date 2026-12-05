// node render.js <shot> [seconds] [out.mp4]  -> renders frames at 30 fps with Chromium, encodes with ffmpeg
const { chromium } = require('playwright'); const http = require('http'); const fs = require('fs'); const path = require('path'); const { execFileSync } = require('child_process');
const [shot, secs, outArg] = process.argv.slice(2); const root = __dirname, FPS = 30;
const types = { '.html': 'text/html', '.js': 'text/javascript', '.ttf': 'font/ttf' };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
srv.listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  p.on('pageerror', e => console.log('[err]', e.message));
  await p.goto(`http://localhost:${srv.address().port}/web/index.html?shot=${shot}${process.env.CFG ? '&cfg=' + encodeURIComponent(process.env.CFG) : ''}`); await p.waitForFunction('window.ready', null, { timeout: 60000 });
  const dur = +secs || await p.evaluate(() => window.duration || 3);
  const dir = path.join(root, 'out', 'frames_' + shot); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  const n = Math.round(dur * FPS);
  for (let i = 0; i < n; i++) { await p.evaluate(t => window.renderAt(t), i / FPS); await p.screenshot({ path: path.join(dir, String(i).padStart(5, '0') + '.png') }); if (i % 30 === 0) console.log(`frame ${i}/${n}`); }
  await b.close(); srv.close();
  const out = outArg || path.join(root, 'out', shot + '.mp4');
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', path.join(dir, '%05d.png'), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', out], { stdio: 'inherit' });
  console.log(out);
});
