// node stills.js <shot> <t1,t2,...>  -> out/<shot>_<t>.png
const { chromium } = require('playwright'); const http = require('http'); const fs = require('fs'); const path = require('path');
const [shot, times = '1'] = process.argv.slice(2); const root = __dirname;
const types = { '.html': 'text/html', '.js': 'text/javascript', '.ttf': 'font/ttf' };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
srv.listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  p.on('console', m => console.log('[page]', m.text())); p.on('pageerror', e => console.log('[err]', e.message));
  await p.goto(`http://localhost:${srv.address().port}/web/index.html?shot=${shot}${process.env.CFG ? '&cfg=' + encodeURIComponent(process.env.CFG) : ''}`); await p.waitForFunction('window.ready', null, { timeout: 60000 });
  fs.mkdirSync(path.join(root, 'out'), { recursive: true });
  for (const t of times.split(',')) { await p.evaluate(t => window.renderAt(+t), t); const o = path.join(root, 'out', `${shot}_${t}.png`); await p.screenshot({ path: o }); console.log(o); }
  await b.close(); srv.close();
});
