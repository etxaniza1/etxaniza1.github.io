// Captura del juego SIN servidor: Playwright sirve los archivos del repo desde disco.
// Uso: node .claude/tools/captura.js <raíz del repo> "parchis-chaos/index.html?auto=1&nointro=1" salida.png m 25000
// (g86 = móvil de aritz, Moto G86, horizontal 986x443 a pantalla completa; m = móvil pequeño 844x390; último número = ms de espera). Imprime FPS de swiftshader (no es FPS real) y errores de consola.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = process.argv[2], url = process.argv[3], out = process.argv[4], mode = process.argv[5], mobile = mode==='m' || mode==='g86';
const types = {'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.glb':'model/gltf-binary','.webp':'image/webp','.png':'image/png','.ttf':'font/ttf','.webmanifest':'application/json','.svg':'image/svg+xml'};
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
  const ctx = await b.newContext(mobile ? { viewport: mode==='g86' ? { width: 986, height: 443 } : { width: 844, height: 390 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 } : { viewport: { width: 1280, height: 720 } });
  const p = await ctx.newPage();
  const errs = []; p.on('console', m => { if (m.type()==='error'||m.type()==='warning') errs.push(m.type()+': '+m.text()); }); p.on('pageerror', e => errs.push('pageerror: '+e.message));
  await p.route('https://game.local/**', r => { const u = new URL(r.request().url()); let f = path.join(ROOT, decodeURIComponent(u.pathname)); if (f.endsWith('/')) f += 'index.html'; if (!fs.existsSync(f)) return r.fulfill({ status: 404, body: '' }); r.fulfill({ status: 200, body: fs.readFileSync(f), contentType: types[path.extname(f)] || 'application/octet-stream' }); });
  const t0 = Date.now();
  await p.goto('https://game.local/' + url);
  await p.waitForTimeout(+process.argv[6] || 12000);
  const fps = await p.evaluate(() => new Promise(res => { let n = 0; const s = performance.now(); const f = () => { n++; if (performance.now() - s < 2000) requestAnimationFrame(f); else res(n / 2); }; requestAnimationFrame(f); }));
  await p.screenshot({ path: out });
  console.log('fps(swiftshader)', fps, 'ms', Date.now()-t0); console.log(errs.slice(0,15).join('\n'));
  await b.close();
})();
