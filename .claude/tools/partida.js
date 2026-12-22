// Juega sola una partida entera por la interfaz (elige dados, tira, compra, reta, salta peleas) y avisa de errores.
// Uso: node .claude/tools/partida.js <nombre> <segundos> <vueltas>. Deja <nombre>_last.png y _end.png en la carpeta temporal.
const { chromium } = require('playwright'); const fs=require('fs'),path=require('path');
const ROOT=path.join(__dirname,'../..'),OUT=require('os').tmpdir();const tag=process.argv[2],LIM=+process.argv[3]||95,goal=process.argv[4]||1;
const T={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.glb':'model/gltf-binary','.webp':'image/webp','.ttf':'font/ttf','.webmanifest':'application/json','.svg':'image/svg+xml','.mp3':'audio/mpeg'};
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await (await b.newContext({viewport:{width:844,height:390},isMobile:true,hasTouch:true})).newPage();const errs={},seen={};
p.on('pageerror',x=>errs[x.message+(x.stack||'').split('\n')[1]]=1);p.on('console',m=>{if(m.type()=='error')errs[m.text().slice(0,250)]=1});
await p.route('https://game.local/**',r=>{const u=new URL(r.request().url());let f=path.join(ROOT,decodeURIComponent(u.pathname));if(!fs.existsSync(f)){errs['404 '+u.pathname]=1;return r.fulfill({status:404,body:''})}r.fulfill({status:200,body:fs.readFileSync(f),contentType:T[path.extname(f)]||'application/octet-stream'})});
await p.goto(`https://game.local/parchis-chaos/index.html?auto=1&q=fast&dtcap=0.25&speed=2&goal=${goal}`);
const t0=Date.now();let n=0;
while(Date.now()-t0<LIM*1000){
 const a=await p.evaluate(()=>{const v=s=>{const e=document.querySelector(s);return e&&e.getClientRects().length&&getComputedStyle(e).visibility!='hidden'?e:null};
  if(v('#endScreen'))return'END';if(/^Error/.test(document.querySelector('#msg').textContent))return'END err';if(v('#skipBtn')&&!v('#miniCard')){v('#skipBtn').click();return'skip'}if(v('#mcGo')){v('#mcGo').click();return'mini:'+document.querySelector('.mc-head').textContent.trim()}
  if(v('#reveal')){v('#reveal').click();return'reveal'}
  if(v('#panel')){const r=v('#panel .rival');const o=[...document.querySelectorAll('#panel button:not([disabled])')];if(o.length){const k=o[Math.floor(Math.random()*o.length)];const t=(r?'RIVAL ':'panel ');k.click();return t+k.textContent.trim().slice(0,18)}v('#panel').click();return'podium'}
  if(v('#rollBtn')){const d=[...document.querySelectorAll('#dicePick button:not([disabled])')];const k=d[Math.floor(Math.random()*d.length)];k.click();const s=document.querySelector('#odds').textContent.replace(/\s+/g,' ');v('#rollBtn').click();return'roll '+k.dataset.die+' '+s}
  if(document.body.dataset.mode=='battle'){for(const c of ['#btnA','#btnB','#btnJ']){const e=v(c);if(e){e.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:1}));setTimeout(()=>e.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:1})),80)}}return''}
  return''});
 if(a){const k=a.split(' ')[0].split(':')[0];if(!seen[k]){seen[k]=0;}seen[k]++;if(/RIVAL|mini|END/.test(a))console.log(tag,((Date.now()-t0)/1000|0)+'s',a);
  if(a.startsWith('END')){await p.waitForTimeout(700);await p.screenshot({path:`${OUT}/${tag}_end.png`});break}}
 await p.waitForTimeout(120)}
const st=await p.evaluate(()=>{const g=window.__game;return{round:g.round,over:g.over,ts:window.__world.timeScale,pos:g.players.map(p=>p.pos),coins:g.players.map(p=>p.coins),msg:document.querySelector('#msg').textContent}});
console.log(tag,JSON.stringify(seen),JSON.stringify(st),'ERR',Object.keys(errs));await p.screenshot({path:`${OUT}/${tag}_last.png`});await b.close()})();
