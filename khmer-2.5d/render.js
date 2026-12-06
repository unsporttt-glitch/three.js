// Renders shots with a headless browser, one PNG per frame, then encodes with ffmpeg.
//   node render.js <shot> [seconds] [out.mp4]          one shot (env CFG = shot config JSON)
//   node render.js --episode <dir> [--preview]          a whole episode from <dir>/timing.json + <dir>/mix.wav
// --preview: half size (540x960), 15 fps, fast encode. Only for checking timing and look.
const { chromium } = require('playwright'); const http = require('http'); const fs = require('fs'); const path = require('path'); const os = require('os'); const { execFileSync } = require('child_process');
const FFMPEG = process.env.FFMPEG_PATH || 'ffmpeg';  // Render.command points this at the bundled bin/ffmpeg
const root = __dirname;
const types = { '.html': 'text/html', '.js': 'text/javascript', '.ttf': 'font/ttf' };

async function launch() {
  const linux = process.platform === 'linux';
  const args = linux ? ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : [];
  try { return await chromium.launch({ args }); } catch (e) {
    if (linux) throw e;
    return await chromium.launch({ channel: 'chrome', args });   // Mac: fall back to installed Google Chrome
  }
}

function serve() {
  return new Promise(res => {
    const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
    srv.listen(0, '127.0.0.1', () => res(srv));
  });
}

async function renderShot(browser, port, shot, cfg, out, { preview = false, label = '' } = {}) {
  const FPS = preview ? 15 : 30, scale = preview ? 0.5 : 1;
  const p = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: scale });
  p.on('pageerror', e => console.log('[err]', e.message));
  await p.goto(`http://127.0.0.1:${port}/web/index.html?shot=${shot}${cfg ? '&cfg=' + encodeURIComponent(JSON.stringify(cfg)) : ''}`);
  await p.waitForFunction('window.ready', null, { timeout: 120000 });
  const dur = (cfg && cfg.dur) || await p.evaluate(() => window.duration || 3);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'k25d-' + shot + '-'));
  const n = Math.round(dur * FPS), t0 = Date.now();
  for (let i = 0; i < n; i++) {
    await p.evaluate(t => window.renderAt(t), i / FPS);
    await p.screenshot({ path: path.join(dir, String(i).padStart(5, '0') + (preview ? '.jpg' : '.png')), ...(preview ? { type: 'jpeg', quality: 80 } : {}) });
    if (i % FPS === 0) { const left = ((Date.now() - t0) / (i + 1)) * (n - i) / 1000; console.log(`${label}${shot}  frame ${i}/${n}  (about ${Math.ceil(left / 60)} min left for this shot)`); }
  }
  await p.close();
  execFileSync(FFMPEG, ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', path.join(dir, '%05d' + (preview ? '.jpg' : '.png')),
    '-vf', preview ? 'scale=540:960' : 'scale=1080:1920', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-r', String(FPS),
    ...(preview ? ['-preset', 'veryfast', '-crf', '26'] : ['-preset', 'slow', '-crf', '16']), out], { stdio: 'inherit' });
  fs.rmSync(dir, { recursive: true, force: true });
  return out;
}

async function renderEpisode(epDir, { preview = false } = {}) {
  epDir = path.resolve(epDir);
  const tm = JSON.parse(fs.readFileSync(path.join(epDir, 'timing.json'), 'utf8'));
  const work = path.join(epDir, '.work', preview ? 'preview' : 'final'); fs.mkdirSync(work, { recursive: true });
  const srv = await serve(); const b = await launch(); const parts = [];
  try {
    for (const [i, s] of tm.shots.entries()) {
      const o = path.join(work, `${String(i).padStart(2, '0')}_${s.shot}.mp4`); parts.push(o);
      await renderShot(b, srv.address().port, s.shot, s.cfg, o, { preview, label: `[shot ${i + 1}/${tm.shots.length}] ` });
    }
  } finally { await b.close(); srv.close(); }
  const lst = path.join(work, 'list.txt'); fs.writeFileSync(lst, parts.map(p => `file '${p.replace(/'/g, "'\\''")}'\n`).join(''));
  const out = path.join(epDir, `${tm.name}${preview ? '-preview' : ''}.mp4`);
  execFileSync(FFMPEG, ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', lst, '-i', path.join(epDir, 'mix.wav'),
    '-c:v', 'copy', '-c:a', 'aac', '-b:a', preview ? '128k' : '256k', '-shortest', '-movflags', '+faststart', out], { stdio: 'inherit' });
  return out;
}

module.exports = { renderEpisode, renderShot };

if (require.main === module) (async () => {
  const a = process.argv.slice(2);
  if (a[0] === '--episode') { console.log(await renderEpisode(a[1], { preview: a.includes('--preview') })); return; }
  const [shot, secs, outArg] = a;
  const cfg = process.env.CFG ? JSON.parse(process.env.CFG) : (secs ? { dur: +secs } : null);
  if (cfg && secs) cfg.dur = +secs;
  const srv = await serve(); const b = await launch();
  const out = outArg || path.join(root, 'out', shot + '.mp4'); fs.mkdirSync(path.dirname(out), { recursive: true });
  try { console.log(await renderShot(b, srv.address().port, shot, cfg, out)); } finally { await b.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
