const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = __dirname;
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, d) => { if (e) { r.statusCode = 404; return r.end(); } r.setHeader('Content-Type', f.endsWith('.js') ? 'text/javascript' : 'text/html'); r.end(d); }); }).listen(8765);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 640, height: 640 } });
  p.on('console', m => console.log('console', m.text()));
  p.on('pageerror', e => console.log('err', e.message));
  await p.goto('http://localhost:8765/index.html');
  await p.waitForFunction(() => window.ready);
  const names = process.argv.slice(2);
  fs.mkdirSync(path.join(root, 'out'), { recursive: true });
  for (const n of names) {
    await p.evaluate(n => window.render(n), n);
    await p.locator('canvas').screenshot({ path: path.join(root, 'out', n + '.png'), omitBackground: true });
    console.log('ok', n);
  }
  await b.close(); srv.close();
})();
