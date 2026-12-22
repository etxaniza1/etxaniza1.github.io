// Simula partidas de Parchís Arena solo entre bots (sin gráficos, duelos al azar según fuerza) para medir el equilibrio.
// Uso: node .claude/tools/simular.js <nº partidas> <vueltas>. Imprime rondas, ventaja del ganador, duelos, victorias por ventaja y por coche inicial.
// (da igual desde dónde se lance: usa la raíz de este repo)
const { chromium } = require('playwright'); const fs=require('fs'),path=require('path');
const ROOT=path.join(__dirname,'../..');const N=+process.argv[2]||60, goal=+process.argv[3]||2;
const T={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.glb':'model/gltf-binary','.webp':'image/webp','.ttf':'font/ttf','.webmanifest':'application/json','.svg':'image/svg+xml','.mp3':'audio/mpeg'};
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await (await b.newContext({viewport:{width:400,height:200}})).newPage();p.on('pageerror',x=>console.log('PAGEERR',x.message,x.stack.split('\n')[1]));
await p.route('https://game.local/**',r=>{const u=new URL(r.request().url());let f=path.join(ROOT,decodeURIComponent(u.pathname));if(!fs.existsSync(f))return r.fulfill({status:404,body:''});r.fulfill({status:200,body:fs.readFileSync(f),contentType:T[path.extname(f)]||'application/octet-stream'})});
await p.goto('https://game.local/parchis-chaos/index.html?q=fast');await p.waitForFunction('window.__view&&!document.querySelector("#start").classList.contains("hidden")',{timeout:60000});
const r=await p.evaluate(async([N,goal])=>{
 const {Game}=await import('/parchis-chaos/js/game.js');const {Hud}=await import('/parchis-chaos/js/hud.js');const D=await import('/parchis-chaos/js/data.js');
 const view=window.__view;window.__world.renderer.setAnimationLoop(null);
 const n0=async()=>{};for(const k of['projectile','rollDice','runPath','knockTo','teleport','act'])view[k]=n0;for(const k of['setPeels','placeAll','setCar','floatText','follow','pulseCell','boom','rarityBeam','boardShot','hideDice'])view[k]=()=>{};
 view.world.fx.beam=view.world.fx.ring=()=>{};
 const real=window.setTimeout;const S={games:0,rounds:[],win:[0,0,0,0],gap:[],duels:0,watchDuels:0,minis:0,land:{},turns:0,perk:{},perkN:{},coinsEnd:[],lead0:0,err:[],lvl:[],start:0};
 const pick=a=>a[Math.floor(Math.random()*a.length)];
 const kit=wc=>{const w=[55,30,12,3];let x=Math.random()*100,k=0;while(x>w[k]){x-=w[k];k++}const R=D.RARITY_KEYS;const cw=[60,30,10,0];let y=Math.random()*100,c=0;while(y>cw[c]){y-=cw[c];c++}return{weapon:pick(D.ofRarity(D.WEAPONS,R[k])).id,car:wc?pick(D.ofRarity(D.CARS,R[c])).id:null}};
 for(let g=0;g<N;g++){const ch=D.CHARACTERS.slice().sort(()=>Math.random()-.5).slice(0,4);
  const wc=Math.random()<.5;const seats=ch.map((c,i)=>({key:c.key,arm:i,bot:true,...kit(wc)}));const hud=new Hud();for(const k of['toast','reveal','podium','banner','end'])hud[k]=n0;for(const k of['setPlayers','event','dice','setMode','msg'])hud[k]=()=>{};
  view.buildBoard(seats);
  const G=new Game({seats,goal,botDuels:'skip',speed:1e6},view,hud);const st=seats.map(s=>!!s.car);
  const w=(n,f)=>{const o=G[n].bind(G);G[n]=(...a)=>{f(...a);return o(...a)}};
  w('duel',(a,d)=>{S.duels++;if(a&&d)S.watchDuels++});w('miniRound',()=>S.minis++);w('land',pi=>{S.turns++;const t=D.TRACK[G.cellOf(G.players[pi])];S.land[t]=(S.land[t]||0)+1});
  G.wait=n0;
  try{await G.run()}catch(e){S.err.push(e.stack.slice(0,300));continue}
  S.games++;S.rounds.push(G.round);S.win[G.winner.idx]++;if(st[G.winner.idx])S.start++;const rk=G.ranking();S.gap.push(rk[0].pos-rk[1].pos);S.coinsEnd.push(...G.players.map(p=>p.coins));S.lvl.push(...G.players.map(p=>p.level));
  for(const q of G.players){const k=D.CHAR[q.key].perk;S.perkN[k]=(S.perkN[k]||0)+1;if(q===G.winner)S.perk[k]=(S.perk[k]||0)+1}
 }return S},[N,goal]);
const av=a=>+(a.reduce((x,y)=>x+y,0)/a.length).toFixed(1);const g=r.games;
console.log({games:g,rounds:av(r.rounds),min:Math.min(...r.rounds),max:Math.max(...r.rounds),winBySeat:r.win,gap:av(r.gap),duels:r.duels/g,duelsNoYo:r.watchDuels/g,minis:r.minis/g,coinsEnd:av(r.coinsEnd),lvl:av(r.lvl),perkWin:Object.fromEntries(Object.entries(r.perkN).map(([k,n])=>[k,((r.perk[k]||0)/n).toFixed(2)])),land:Object.fromEntries(Object.entries(r.land).map(([k,v])=>[k,+(v/g).toFixed(1)])),err:r.err.slice(0,3)});
await b.close()})();
