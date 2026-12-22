// Juega N veces cada minijuego de arena entre bots, sin dibujar, y mide cuánto dura (segundos + inicial del giro), quién gana y si hay errores.
// Uso: node .claude/tools/minijuegos.js hundir,dados,bomba,corona,coches,pinta,barra,estatua 12
const { chromium } = require('playwright'); const fs=require('fs'),path=require('path');
const ROOT=path.join(__dirname,'../..');const ids=process.argv[2].split(','),N=+process.argv[3];
const T={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.glb':'model/gltf-binary','.webp':'image/webp','.ttf':'font/ttf','.webmanifest':'application/json','.svg':'image/svg+xml','.mp3':'audio/mpeg'};
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await (await b.newContext({viewport:{width:300,height:140}})).newPage();const errs={};p.on('pageerror',x=>errs[x.message+(x.stack||'').split('\n')[1]]=1);p.on('console',m=>{if(m.type()=='error')errs[m.text().slice(0,250)]=1});
await p.route('https://game.local/**',r=>{const u=new URL(r.request().url());let f=path.join(ROOT,decodeURIComponent(u.pathname));if(!fs.existsSync(f))return r.fulfill({status:404,body:''});r.fulfill({status:200,body:fs.readFileSync(f),contentType:T[path.extname(f)]||'application/octet-stream'})});
await p.goto('https://game.local/parchis-chaos/index.html?auto=1&bots=all&q=fast&test=pinta&nointro=1');
await p.waitForFunction('window.__game&&window.__world',{timeout:60000});await p.waitForTimeout(3000);
const r=await p.evaluate(async([ids,N])=>{
 const w=window.__world,G=window.__game,{runMini}=await import('/parchis-chaos/js/mini/common.js');const {byId}=await import('/parchis-chaos/js/mini/index.js');const {TWISTS}=await import('/parchis-chaos/js/mini/extras.js');
 w.renderer.setAnimationLoop(null);w.updaters.clear();w.renderer.render=()=>{};w.wipe=async f=>{await f()};
 const st=window.setTimeout;window.setTimeout=(f,ms,...a)=>st(f,Math.min(ms,1),...a);
 const out={};const seats=G.players.map((_,i)=>({...G.seat(i),bot:true}));
 for(const id of ids){const def=byId(id),D=[];const wins=[0,0,0,0];const falls=[];
  for(let k=0;k<N;k++){const tw=def.twists===false?null:[null,...(def.twists||['resbala','turbo','cajas','bestia'])][k%((def.twists||[1,1,1,1]).length+1)];
   let done=null;const orig=def.update;let el=0;def.update=function(c,dt){el=c.elapsed;return orig.call(this,c,dt)};
   runMini(w&&window.__view,seats,def,{twist:tw}).then(o=>done=o);await new Promise(r=>st(r,0));
   for(let i=0;i<200000&&!done;i++){const dt=1/60;w.hitStop=0;w.t+=dt;w.timeScale=1;for(const u of [...w.updaters])u(dt,w.t,dt);w.fx.ps.glow.length=0;if(i%200==0)await new Promise(r=>st(r,0))}
   def.update=orig;D.push(+el.toFixed(0)+(tw?tw[0]:''));if(done)wins[done[0]]++}
  out[id]=D.join(' ')+' | '+wins}
 return out},[ids,N]);console.log(r,Object.keys(errs));await b.close()})();
