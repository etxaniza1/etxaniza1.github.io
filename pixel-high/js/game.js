'use strict';
// ===== Núcleo del juego =====
const DX=[0,0,-1,1],DY=[1,-1,0,0];
const SAVE_KEY='pixelhigh_save_v1';
const G={mode:'title',s:null,mv:null,anim:0,fade:0,parts:[],lights:[],train:-999,camX:0,camY:0,acting:false,coinsT:0,tPlay:0};
window.G=G;

// ---------- Entrada ----------
const Input=(()=>{
  const keys={};let touchDir=-1;
  const map={arrowdown:0,s:0,arrowup:1,w:1,arrowleft:2,a:2,arrowright:3,d:3};
  window.addEventListener('keydown',e=>{
    const k=e.key.toLowerCase();
    if(e.target&&e.target.tagName==='INPUT')return;
    if(['arrowup','arrowdown','arrowleft','arrowright',' ','tab'].includes(k))e.preventDefault();
    if(!keys[k]){Sfx.unlock();
      if(k in map&&UI.onDir)UI.onDir(map[k]);
      if(k==='e'||k===' '||k==='enter'||k==='z')action();
      if(k==='escape'||k==='m'||k==='tab'||k==='x')back();
    }
    keys[k]=true;});
  window.addEventListener('keyup',e=>{keys[e.key.toLowerCase()]=false;});
  window.addEventListener('blur',()=>{for(const k in keys)keys[k]=false;touchDir=-1;});
  function dir(){if(touchDir>=0)return touchDir;
    if(keys.arrowdown||keys.s)return 0;if(keys.arrowup||keys.w)return 1;if(keys.arrowleft||keys.a)return 2;if(keys.arrowright||keys.d)return 3;return -1;}
  function axisX(){const d=dir();return d===2?-1:d===3?1:0;}
  // controles táctiles
  document.querySelectorAll('.dp').forEach(b=>{const d=Number(b.dataset.d);
    const on=e=>{e.preventDefault();Sfx.unlock();touchDir=d;b.classList.add('pr');if(UI.onDir)UI.onDir(d);};
    const off=e=>{e.preventDefault();if(touchDir===d)touchDir=-1;b.classList.remove('pr');};
    b.addEventListener('pointerdown',on);b.addEventListener('pointerup',off);b.addEventListener('pointercancel',off);b.addEventListener('pointerleave',off);});
  $('btnA').addEventListener('pointerdown',e=>{e.preventDefault();Sfx.unlock();action();});
  $('btnB').addEventListener('pointerdown',e=>{e.preventDefault();back();});
  let touchRun=false;const rb=$('btnRun');if(rb)rb.addEventListener('pointerdown',e=>{e.preventDefault();Sfx.unlock();touchRun=!touchRun;rb.classList.toggle('on',touchRun);Sfx.blip();});
  function run(){return touchRun||!!keys.shift;}
  return{dir,axisX,run};
})();
function action(){if(UI.onAct){UI.onAct();return;}if(G.mode==='play'&&!isBusy())interact();}
function back(){if(UI.onBack){UI.onBack();return;}if(G.mode==='play'&&!isBusy())openMenu();}
function isBusy(){return UI.busy||G.acting||G.mode!=='play';}
async function run(fn){if(G.acting)return;G.acting=true;try{await fn();}catch(e){console.error(e);}finally{G.acting=false;}}

// ---------- Tiempo ----------
const H=h=>h*60;
function period(){const m=G.s.min,wk=weekday()>=5;
  if(m<H(8))return 'manana';if(m<H(16)&&wk)return 'finde';if(m<H(12.5))return 'clases';if(m<H(13.5))return 'almuerzo';if(m<H(16))return 'clubes';if(m<H(19))return 'tarde';return 'noche';}
const PERIOD_NAME={manana:'🌅 Mañana',clases:'📚 Clases',almuerzo:'🍱 Almuerzo',clubes:'🏀 Clubes',tarde:'🌇 Tarde libre',noche:'🌙 Noche',finde:'🎌 Fin de semana'};
function weekday(){return (G.s.day-1)%7;}
function clock(){const m=Math.floor(G.s.min);return String(Math.floor(m/60)%24).padStart(2,'0')+':'+String(m%60).padStart(2,'0');}
function addMin(m){G.s.min+=m;}

// ---------- Partida ----------
function newState(name,look){
  return{name,look,day:1,min:H(6.5),money:1500,energy:100,stats:{estudio:5,fisico:5,encanto:5},friends:{},inv:{onigiri:1},flags:{},map:'bedroom',x:10,y:2,dir:0,hi:0,event:'sol',coins:[],daily:{}};
}
function save(){try{localStorage.setItem(SAVE_KEY,JSON.stringify(G.s));UI.toast('💾 Partida guardada');}catch(e){}}
function loadSave(){try{const s=JSON.parse(localStorage.getItem(SAVE_KEY));return s&&s.look?s:null;}catch(e){return null;}}
function rollEvent(){const wk=weekday()>=5;const L=DAY_EVENTS.filter(e=>!(e.school&&wk));let tot=L.reduce((a,e)=>a+e.w,0),r=Math.random()*tot;for(const e of L){r-=e.w;if(r<=0)return e.id;}return 'sol';}
function spawnCoins(){const m=MAPS.town;G.s.coins=[];let n=0,tries=0;while(n<4&&tries<500){tries++;const x=rnd(1,38),y=rnd(1,34);const t=m.tile(x,y);if(m.solid(x,y)||t==='water')continue;G.s.coins.push([x,y,rnd(1,4)*50]);n++;}}
function eventInfo(){return DAY_EVENTS.find(e=>e.id===G.s.event)||DAY_EVENTS[0];}

// ---------- Mapa y colisiones ----------
function curMap(){return MAPS[G.s.map];}
const NPC_ROAM={};
function npcsHere(){const p=G.s?period():'manana',mp=G.s.map;const out=[];
  if(mp==='npc_home'&&window.CUR_HOME_NPC){const hn=NPC_BY_ID[window.CUR_HOME_NPC];if(hn)out.push({n:hn,x:6,y:3,rx:6,ry:3,moving:false});return out;}
  for(const n of NPCS){const sc=n.sched.all||n.sched[p];if(sc&&sc[0]===mp){
    const rm=NPC_ROAM[n.id];
    if(rm&&rm.map===mp&&rm.p===p){
      const rx=rm.mv?(rm.fx+(rm.tx-rm.fx)*rm.t):rm.x;
      const ry=rm.mv?(rm.fy+(rm.ty-rm.fy)*rm.t):rm.y;
      out.push({n,x:rm.x,y:rm.y,rx,ry,moving:!!rm.mv});
    }else{out.push({n,x:sc[1],y:sc[2],rx:sc[1],ry:sc[2],moving:false});}
  }}
  return out;}
function updateNpcRoam(dt){
  const S=G.s;if(!S||S.map!=='town'||isBusy())return;
  const p=period(),m=curMap();
  for(const n of NPCS){
    const sc=n.sched.all||n.sched[p];
    if(!sc||sc[0]!=='town'||n.id==='clerk'||n.id==='goro'||n.id==='taku'||n.id==='yumi')continue;
    let rm=NPC_ROAM[n.id];
    if(!rm||rm.map!=='town'||rm.p!==p){rm=NPC_ROAM[n.id]={map:'town',p,hx:sc[1],hy:sc[2],x:sc[1],y:sc[2],mv:false,t:0,wait:1.5+Math.random()*3};}
    if(rm.mv){
      rm.t+=dt*(n.cat?1.8:1.45);
      if(rm.t>=1){rm.x=rm.tx;rm.y=rm.ty;rm.mv=false;rm.t=0;rm.wait=2.0+Math.random()*3.5;}
    }else{
      rm.wait-=dt;
      if(rm.wait<=0){
        const d=rnd(0,3),nx=rm.x+DX[d],ny=rm.y+DY[d];
        const nearHome=Math.abs(nx-rm.hx)<=2&&Math.abs(ny-rm.hy)<=2;
        const onPlayer=(nx===S.x&&ny===S.y)||(G.mv&&nx===G.mv.tx&&ny===G.mv.ty);
        if(nearHome&&!onPlayer&&!m.solid(nx,ny)&&!npcAt(nx,ny)){
          NPC_DIR[n.id]=d;rm.mv=true;rm.fx=rm.x;rm.fy=rm.y;rm.tx=nx;rm.ty=ny;rm.t=0;
        }else{rm.wait=1.2+Math.random()*2;NPC_DIR[n.id]=d;}
      }
    }
  }
}
function npcAt(x,y){return npcsHere().find(o=>o.x===x&&o.y===y);}
function blocked(x,y){const m=curMap();if(m.solid(x,y))return true;if(npcAt(x,y))return true;return false;}
const NPC_DIR={};

// ---------- Movimiento ----------
function update(dt){
  G.tPlay+=dt;
  const S=G.s;
  if(!isBusy()){addMin(dt/0.45);if(S.min>=H(24))run(passOut);}
  const mv=G.mv;
  if(mv){mv.t+=dt*(mv.run?8.4:4.8);G.anim+=dt*(mv.run?12:9);if(mv.t>=1){S.x=mv.tx;S.y=mv.ty;G.mv=null;onStep();}}
  if(!G.mv&&!isBusy()){
    const d=Input.dir();
    if(d>=0){S.dir=d;const nx=S.x+DX[d],ny=S.y+DY[d];const w=WARPS[S.map+','+nx+','+ny];
      if(w&&w.cond&&!canEnter(w.cond)){run(()=>closedMsg(w.cond));}
      else if(!blocked(nx,ny))G.mv={fx:S.x,fy:S.y,tx:nx,ty:ny,t:0,run:Input.run()};}
  }
  // tren
  if(S.map==='town'){if(G.train<-300&&Math.random()<dt/25)G.train=78*16;if(G.train>-300)G.train-=dt*90;}
  // partículas
  updateParticles(dt);
  updateNpcRoam(dt);
  // NPCs miran alrededor
  if(Math.random()<dt*0.6){const l=npcsHere().filter(o=>!o.n.sched.all||o.n.cat);if(l.length){const o=pick(l);NPC_DIR[o.n.id]=rnd(0,3);}}
}
function onStep(){
  const S=G.s;const w=WARPS[S.map+','+S.x+','+S.y];
  if(w){Sfx.door();G.mv=null;UI.fade(()=>{S.map=w.to;S.x=w.x;S.y=w.y;S.dir=w.dir;snapCam();onEnterMap();});return;}
  if(S.map==='town'){const i=S.coins.findIndex(c=>c[0]===S.x&&c[1]===S.y);if(i>=0){const v=S.coins[i][2];S.coins.splice(i,1);S.money+=v;Sfx.coin();UI.toast('¡Has encontrado ¥'+v+' en el suelo!');}}
}
function canEnter(c){const m=G.s.min;
  if(c==='school')return m>=H(6.5)&&m<H(20);
  if(c==='ramen')return m>=H(11)&&m<H(23.5);
  if(c==='arcade')return m>=H(10)&&m<H(23.5);return true;}
async function closedMsg(c){const t={school:'El instituto está cerrado. Abre a las 6:30 y cierra a las 20:00.',ramen:'Ramen Goro está cerrado. (Abre de 11:00 a 23:30.)',arcade:'Los recreativos abren de 10:00 a 23:30. Un cartel dice: "Vuelve con monedas".'}[c];await UI.say(t);}
function onEnterMap(){
  const S=G.s;
  if(S.map==='classroom'&&period()==='clases'&&!S.daily.classDone)UI.toast('📚 Siéntate en tu pupitre (junto a la ventana)');
  if(S.map==='gym'&&period()==='clubes')UI.toast('🏀 Mira hacia la canasta y pulsa ACCIÓN');
  if(S.map==='rooftop'&&S.event==='carta'&&S.daily.carta&&!S.daily.cartaDone&&period()==='almuerzo')run(confession);
}

// ---------- Interacción ----------
function frontTile(){const S=G.s;return[S.x+DX[S.dir],S.y+DY[S.dir]];}
function findTarget(){
  const S=G.s,[fx,fy]=frontTile(),m=curMap();let o=npcAt(fx,fy);const ch=m.ch(fx,fy);
  if(!o&&(ch==='C'||ch==='R'))o=npcAt(fx+DX[S.dir],fy+DY[S.dir]);
  if(o)return{kind:'npc',o,label:o.n.cat?'Acariciar a '+o.n.name:'Hablar con '+o.n.name};
  if(S.map==='town'){const pr=m.props.find(p=>p.x===fx&&p.y===fy&&p.say);if(pr)return{kind:'prop',pr,label:pr.say==='vending'?'Máquina expendedora':pr.say==='bench'?'Sentarse':pr.say==='mailbox'?'Buzón':pr.say==='shrine'?'Santuario':pr.say==='bus'?'Parada de autobús (Viaje rápido)':pr.say==='crepe'?'🍓 Puesto de Crepes':pr.say==='fountain_city'?'⛲ Fuente de Plaza Central':'Leer'};
    const b=m.buildings.find(b=>fx>=b.x&&fx<b.x+b.w&&fy>=b.y&&fy<b.y+b.h);
    if(b&&b.id==='shrine')return{kind:'shrine',label:'Rezar en el santuario'};
    if(b&&(b.id.startsWith('n')||b.id==='t_north2'||b.id==='tower_s1')&&fx===b.door.x&&fy===b.door.y)return{kind:'house',b,label:b.type==='apt'?'🏢 Directorio de Vecinos':'🏠 Entrar en '+b.name};
    if(fy>=0&&fy<m.h&&fx>=0&&fx<m.w&&m.tile(fx,fy)==='water')return{kind:'river',label:'Contemplar el agua'};
    return null;}
  const lab=TILE_LABEL[ch];if(lab)return{kind:'tile',ch,label:typeof lab==='function'?lab():lab};
  return null;
}
const TILE_LABEL={B:'Cama',K:'Estudiar',P:'Ordenador',Y:'Tele',S:'Estantería',T:'Mesa',f:'Nevera',o:'Fogones',L:'Taquillas',X:'Pizarra',Q:'Tu pupitre',d:'Pupitre',k:'Mesa del profe',C:'Mostrador',V:'Máquina expendedora',A:'Máquina arcade (¥100)',Z:'Máquina de gancho (¥200)',h:'Canasta',M:'Máquina de billetes',H:'Banco',F:'Valla',w:'Ventana',p:'Planta',R:'Barra',G:'Sofá',W:'Armario',I:'Vitrina',J:'Mesita',E:'Gradas',b:'Balones'};
function interact(){const t=findTarget();if(!t)return;run(()=>doTarget(t));}
async function doTarget(t){
  if(t.kind==='npc')return talkTo(t.o);
  if(t.kind==='prop')return propAct(t.pr);
  if(t.kind==='shrine')return shrine();
  if(t.kind==='house')return visitBuildingHomes(t.b);
  if(t.kind==='river'){const p=period();if(p==='tarde'||p==='noche'){if(!G.s.daily.river){G.s.daily.river=1;await UI.say(['Te quedas mirando el reflejo de las luces en el río...','Te sientes como el protagonista de un opening de anime.']);addStat('encanto',1);}else await UI.say('El agua brilla. Precioso.');}else await UI.say('El agua corre tranquila. Ves un pez saltar. ¡Splash!');return;}
  if(t.kind==='tile')return tileAct(t.ch);
}
function needEnergy(n){if(G.s.energy<n){UI.say('Estás demasiado cansado... (Energía baja. Come algo o duerme.)');return false;}return true;}
function addStat(k,v){G.s.stats[k]=Math.min(999,G.s.stats[k]+v);const ic={estudio:'📚 Estudio',fisico:'💪 Físico',encanto:'✨ Encanto'}[k];UI.toast((v>=0?'+':'')+v+' '+ic);Sfx.select();}
function addEnergy(v){G.s.energy=Math.max(0,Math.min(100,G.s.energy+v));}
function hearts(id){return Math.min(10,Math.floor((G.s.friends[id]||0)/5));}
async function visitBuildingHomes(b){
  const residents = Object.keys(NPC_HOMES||{}).filter(id=>NPC_HOMES[id].bld===b.id);
  if(!residents.length) return UI.say('Llamas al timbre de '+b.name+'... Parece que hoy no hay nadie.');
  if(residents.length===1){
    const id=residents[0], n=NPC_BY_ID[id];
    const c=await UI.ask(null,'🏠 '+b.name+' · ¿Llamar y visitar a '+n.name+'?',['Entrar a visitar a '+n.name,'Ahora no']);
    if(c===0) enterNpcHome(id, b);
    return;
  }
  const opts = residents.map(id=>'🚪 '+NPC_BY_ID[id].name+' ('+NPC_HOMES[id].addr.split('·')[1].trim()+')').concat(['Salir']);
  const c = await UI.ask(null,'🏢 '+b.name+' · Portero / Directorio de Vecinos:',opts);
  if(c>=0 && c<residents.length) enterNpcHome(residents[c], b);
}
function enterNpcHome(npcId, b){
  const S=G.s, n=NPC_BY_ID[npcId], hm=NPC_HOMES[npcId];
  if(!n||!hm)return;
  window.CUR_HOME_NPC = npcId;
  window.CUR_HOME_THEME = hm.theme;
  window.CUR_HOME_LABEL = n.name;
  MAPS.npc_home.name = '🏠 ' + hm.addr;
  MAPS.npc_home.dark = (hm.theme === 'gamer');
  const ex = b ? b.door.x : 8, ey = b ? b.door.y + 1 : 20;
  WARPS['npc_home,6,9'] = {to:'town',x:ex,y:ey,dir:0,label:'SALIDA'};
  WARPS['npc_home,7,9'] = {to:'town',x:ex,y:ey,dir:0,label:'SALIDA'};
  if(typeof HD2D!=='undefined'&&HD2D.clearMapCache) HD2D.clearMapCache('npc_home');
  Sfx.door(); G.mv=null;
  UI.fade(()=>{S.map='npc_home';S.x=6;S.y=8;S.dir=1;snapCam();UI.toast('🏠 Bienvenido a '+hm.addr);});
}
function addFriend(id,v){const before=hearts(id);G.s.friends[id]=Math.min(50,(G.s.friends[id]||0)+v);const n=NPC_BY_ID[id];UI.toast('♥ +'+v+' '+n.name);if(hearts(id)>before){Sfx.heart();UI.toast('💗 ¡'+n.name+' ahora: '+hearts(id)+' corazones!');}if(typeof checkPhoneUnlocks==='function')checkPhoneUnlocks(G.s,id);}

async function talkTo(o){
  const n=o.n,S=G.s;NPC_DIR[n.id]=[1,0,3,2][S.dir];
  S.partners=S.partners||{}; S.favorsDone=S.favorsDone||{};
  if(n.id==='clerk')return clerk();
  if(n.id==='goro')return ramenShop();
  if(n.id==='taku'){const c=await UI.ask('taku','¡Bienvenido a Hoshi Books! ¿Buscas algún manga o novela?',['Comprar libros','Charlar','Salir']);if(c===0)return openShop('📚 Hoshi Books',['manga','novela'],1,'taku');if(c===2)return;}
  if(n.id==='hana'){const c=await UI.ask('hana','¡Bienvenid@ a Boutique Moda Hana! ✨ ¿Buscas un regalo especial?',['Ver regalos de moda','Charlar','Salir']);if(c===0)return openShop('👗 Boutique Moda Hana',['collar','perfume','ramo','flores','chocolate'],1,'hana');if(c===2)return;}
  if(n.id==='ryo'){const c=await UI.ask('ryo','¡Bienvenido a Karaoke Star! 🎤 ¿Quieres cantar en la Sala VIP? (¥200)',['🎤 Cantar mini-evento (¥200)','Charlar','Salir']);if(c===0){if(S.money<200){Sfx.bad();return UI.say({who:'ryo',text:'Necesitas ¥200 para la Sala VIP, crack.'});}S.money-=200;const g=await UI.ask('ryo','¡Elige tu estilo musical!',['🌸 Pop Sakura','🎸 Rock Anime','💕 Balada Romántica']);const q1=await UI.ask(null,'🎵 ¡Llega el estribillo! ¿Cómo lo cantas?',['¡A todo pulmón con energía!','Con sentimiento y mirando al público','Haciendo un falsete épico']);Sfx.good();const pts=q1===0?96:q1===1?99:92;await UI.say(['🎤 ¡Puntuación en pantalla: '+pts+'/100! ¡El público aplaude bajo los neones!',{who:'ryo',emo:'happy',text:'¡BRUTAL! ¡Tienes estrella de idol, {name}! Toma un premio de la casa.'}]);S.money+=350;addStat('encanto',3);addEnergy(10);addMin(35);UI.toast('🎤 '+pts+'/100 · +¥350 y +3 Encanto');return;}if(c===2)return;}
  if(n.id==='yumi'){const c=await UI.ask('yumi','¡Hola! Bienvenido a Café Brisa Marina ♪ ¿Qué te apetece?',['☕ Ver carta del café','💬 Hablar con Yumi','Salir']);if(c===0)return openShop('☕ Café Brisa Marina',['cafe','tarta','melonpan','te'],1,'yumi');if(c===2)return;}
  if(n.cat){await UI.say({who:n.id,text:pick((typeof NPC_RICH_LINES!=='undefined'&&NPC_RICH_LINES.mochi)||['Miau~'])});if(!S.daily['t_'+n.id]){S.daily['t_'+n.id]=1;addFriend(n.id,2);addStat('encanto',1);}return giftFlow(n);}

  const p=period(), h=hearts(n.id), isPartner=!!S.partners[n.id];
  if(n.id==='tanaka'&&p==='clases'&&!S.daily.classDone){await UI.say({who:'tanaka',text:'{name}, ¿qué haces de pie? ¡Siéntate en tu pupitre, la clase va a empezar!'});return;}

  const fav=(typeof NPC_FAVORS!=='undefined')&&NPC_FAVORS.find(f=>f.npc===n.id&&!S.favorsDone[f.id]);
  if(fav&&S.inv[fav.item]>0){
    const c=await UI.ask(n.id,'¿Traes '+ITEMS[fav.item].n+' para mí, {name}?',['🎁 Entregar '+ITEMS[fav.item].n,'Ahora no']);
    if(c===0){
      S.inv[fav.item]--; S.favorsDone[fav.id]=1; S.money+=fav.yen; Sfx.heart();
      await UI.say({who:n.id,emo:'happy',text:fav.thanks});
      addFriend(n.id,fav.hearts*4); addStat(fav.stat==='deporte'?'fisico':fav.stat,2);
      UI.toast('✨ Recado completado: +¥'+fav.yen+' y +'+fav.hearts+' ♥');
      return;
    }
  }

  if(n.romance){
    const tier=(typeof relTier==='function')?relTier(n,h,isPartner):'';
    const opts=['💬 Conversar'];
    const acts=['talk'];
    if(h>=3){opts.push('💕 Invitar a salir (Cita)');acts.push('date');}
    if(h>=7&&!isPartner){opts.push('❤️ Declararse');acts.push('confess');}
    if(fav){opts.push('📌 Recado ('+ITEMS[fav.item].n+')');acts.push('favor');}
    opts.push('🎁 Hacer un regalo');acts.push('gift');
    opts.push('Hasta luego');acts.push('exit');
    const greet=isPartner?'¡Hola, cariño! Qué alegría verte, {name} ❤️':'¡Hola, {name}! ('+tier+' · '+'♥'.repeat(h)+')';
    const ch=await UI.ask(n.id,greet,opts);
    const act=acts[ch];
    if(act==='exit'||ch<0)return;
    if(act==='favor'){await UI.say({who:n.id,emo:'happy',text:fav.ask});return;}
    if(act==='gift')return giftFlow(n);
    if(act==='date'){
      if(S.daily['date_'+n.id]){await UI.say({who:n.id,emo:'happy',text:'¡Ya hemos tenido una cita preciosa hoy, {name}! Mañana repetimos ♪'});return;}
      const sc=await UI.ask(n.id,'¡Sí! ¿A dónde te gustaría llevarme hoy, {name}?',DATE_SCOTS_OPTS());
      if(sc<0||sc>=DATE_SPOTS.length)return;
      const sp=DATE_SPOTS[sc]; S.daily['date_'+n.id]=1;
      await UI.say(['Vais juntos a '+sp.name+'...',sp.desc,{who:n.id,emo:'blush',text:sp.line}]);
      const dc=await UI.ask(n.id,'¿Qué haces en este momento especial?',['Cogerle suavemente de la mano','Decirle que está preciosa hoy','Hacerle una broma para verla reír']);
      if(dc===0)await UI.say({who:n.id,emo:'blush',text:'*entrelaza sus dedos con los tuyos* Qué calentita tienes la mano, {name}...'});
      else if(dc===1)await UI.say({who:n.id,emo:'blush',text:'¡Ay, {name}! Me haces latir el corazón a mil por hora...'});
      else await UI.say({who:n.id,emo:'happy',text:'¡Ja, ja, ja! Contigo nunca me aburro ni un segundo, {name}.'});
      Sfx.heart(); addFriend(n.id,8); addStat('encanto',2); addMin(45);
      UI.toast('💕 ¡Cita inolvidable con '+n.name+'! (+2 ♥)');
      return;
    }
    if(act==='confess'){
      const sc=CONFESSIONS[n.id]||[{emo:'blush',text:'¡Yo también siento lo mismo por ti, {name}!'}];
      await UI.say(sc.map(l=>({who:n.id,emo:l.emo,text:l.text})));
      S.partners[n.id]=1; Sfx.heart(); addFriend(n.id,12);
      UI.toast('❤️ ¡Ahora '+n.name+' y tú sois pareja!');
      return;
    }
    const bList=(typeof BRANCHING_TALKS!=='undefined'&&BRANCHING_TALKS[n.id])||[];
    if(bList.length){
      const bt=pick(bList);
      const bc=await UI.ask(n.id,bt.q,bt.opts.map(x=>x.t));
      if(bc>=0&&bt.opts[bc]){
        const op=bt.opts[bc];
        await UI.say({who:n.id,emo:op.emo||'happy',text:op.r});
        if(!S.daily['t_'+n.id]){S.daily['t_'+n.id]=1;addFriend(n.id,(op.h||1)*2);}
        else addFriend(n.id,op.h||1);
        if(op.st)addStat(op.st==='deporte'?'fisico':op.st,1);
        if(op.emo==='blush'||op.emo==='happy')Sfx.heart();
      }
      return;
    }
  }

  const bList=(typeof BRANCHING_TALKS!=='undefined'&&BRANCHING_TALKS[n.id])||[];
  if(bList.length&&!S.daily['bt_'+n.id]){
    S.daily['bt_'+n.id]=1;
    const bt=pick(bList);
    const bc=await UI.ask(n.id,bt.q,bt.opts.map(x=>x.t));
    if(bc>=0&&bt.opts[bc]){
      const op=bt.opts[bc];
      await UI.say({who:n.id,emo:op.emo||'happy',text:op.r});
      addFriend(n.id,(op.h||1)*2);
      if(op.st)addStat(op.st==='deporte'?'fisico':op.st,1);
      return;
    }
  }
  const rich=(typeof NPC_RICH_LINES!=='undefined'&&NPC_RICH_LINES[n.id])||[];
  const L=(typeof LINES!=='undefined'&&LINES[n.id])||{};
  let pool=[].concat(rich,L.any||[],L[p]||[]);
  if(S.event==='lluvia')pool.push('¡Qué día más lluvioso! Menos mal que los interiores son súper acogedores.');
  if(S.event==='sakura')pool.push('¡Mira cuántos pétalos de sakura caen hoy sobre la ciudad!');
  if(!pool.length)pool=['¡Hola, {name}!'];
  await UI.say({who:n.id,text:pick(pool)});
  if(fav&&!S.daily['favhint_'+n.id]){S.daily['favhint_'+n.id]=1;await UI.say({who:n.id,text:fav.ask});}
  if(n.friend&&!S.daily['t_'+n.id]){S.daily['t_'+n.id]=1;addFriend(n.id,2);}
  if(n.friend)await giftFlow(n);
}
function DATE_SCOTS_OPTS(){return DATE_SPOTS.map(s=>s.name).concat(['Otro día']);}
async function giftFlow(n){
  const S=G.s;const inv=Object.keys(S.inv).filter(k=>S.inv[k]>0);
  if(!inv.length||S.daily['g_'+n.id])return;
  const c=await UI.ask(null,'¿Quieres hacerle un regalo a '+n.name+'?',['No, gracias'].concat(inv.map(k=>'🎁 '+ITEMS[k].n+' (x'+S.inv[k]+')')));
  if(c<=0)return;const id=inv[c-1];S.inv[id]--;S.daily['g_'+n.id]=1;
  const liked=(n.likes||[]).includes(id);
  const react={
    aiko:liked?'¡¿P-para mí?! ...N-no es que me haga ilusión. ¡Me lo como porque no hay que tirar comida! ...Gracias.':'¿Esto? Hmph. Bueno... vale. Lo acepto. Por educación.',
    kenta:liked?'¡TÍO! ¡Eres un crack! ¡Amigos para siempre!':'¡Gracias, tío! Lo guardaré... o me lo comeré. Probablemente lo segundo.',
    hina:liked?'¡KYAAA! ¡Onii-chan te quiero muchísimo! ¡Hoy no me chivo de nada!':'Mmm... gracias, Onii-chan. (Esperaba un melon pan...)',
    yui:liked?'Oh, ¡qué detalle! Me has alegrado el día, kouhai. ♪':'Gracias, eres muy amable.',
    ryuji:liked?'...Tsk. El gatito te lo agradecerá. Y yo... también. Un poco.':'¿Qué es esto? ...Vale, me lo quedo. Pero no te acostumbres.',
    tanaka:liked?'Té verde... Hmm. Sabes cómo ganarte a un profesor. No subiré tu nota. Bueno, quizá un poco.':'Gracias, pero los sobornos no funcionan conmigo.',
    fumi:liked?'¡Ay, qué niño tan majo! ¡Toma, unos caramelos de los de antes!':'Gracias, cielo.',
    neko:liked?'¡MIAUUU! (Mochi ronronea como un motor.)':'Miau. (Mochi lo huele y lo ignora con elegancia.)'
  }[n.id]||'¡Gracias!';
  await UI.say({who:n.id,text:react});addFriend(n.id,liked?6:3);
}
async function propAct(pr){
  const S=G.s;
  if(pr.say==='vending')return vending();
  if(pr.say==='bench'){if(S.daily.bench>=3){return UI.say('Ya has descansado bastante. ¡A moverse!');}S.daily.bench=(S.daily.bench||0)+1;await UI.say(['Te sientas en el banco y miras los pétalos caer...','(+15 energía, +30 min)']);addEnergy(15);addMin(30);return;}
  if(pr.say==='mailbox')return UI.say(pick(['El buzón de casa. Sólo hay publicidad de una academia: "¡Aprueba sin estudiar! (Mentira)".','Hay una postal de la tía Keiko desde Okinawa. Dice: "Hace calor". Gracias, tía.']));
  if(pr.say==='shrine')return shrine();
  if(pr.say==='crepe'){const c=await UI.ask(null,'🍓 Puesto de Crepes de Plaza Central · ¿Un crepe recién hecho? (¥320)',['Comprar Crepe de fresa ¥320 (+45⚡)','Ahora no']);if(c===0){if(S.money<320){Sfx.bad();return UI.say('Necesitas ¥320.');}S.money-=320;S.inv.crepe=(S.inv.crepe||0)+1;Sfx.coin();UI.toast('🍓 +1 Crepe de fresa');}return;}
  if(pr.say==='fountain_city'){const c=await UI.ask(null,'⛲ Fuente Moderna de Plaza Central · ¿Lanzar una moneda de ¥10 y pedir un deseo?',['Lanzar ¥10 ✨','Solo admirar el agua']);if(c===0){if(S.money<10)return UI.say('No tienes ¥10.');S.money-=10;Sfx.coin();await UI.say(['¡Plop! La moneda brilla bajo el agua cristalina...','Sientes una oleada de confianza y buena suerte. (+1 Encanto)']);if(!S.daily.cityFnt){S.daily.cityFnt=1;addStat('encanto',1);}}return;}
  if(pr.say==='bus'){
    const stops=[['🏠 Barrio Residencial',11,23],['🏫 Instituto Sakuragaoka',58,23],['🌸 Plaza Sakura',35,34],['🚆 Estación Sakuragaoka',60,35],['🏙 Distrito Urbano (Centro)',84,26],['🎤 Karaoke / Sur Urbano',84,49],['🌳 Gran Parque Sakura',25,42],['🏖 Playa Hoshikawa',48,68]];
    const c=await UI.ask(null,'🚌 Parada de autobús · ¿A qué distrito quieres viajar?',stops.map(s=>s[0]).concat(['Cancelar']));
    if(c<stops.length){Sfx.door();UI.fade(()=>{G.s.x=stops[c][1];G.s.y=stops[c][2];G.s.dir=0;snapCam();UI.toast('🚌 Llegaste a '+stops[c][0]);});}
    return;
  }
  return UI.say(pr.say);
}
async function vending(){
  const c=await UI.ask(null,'Máquina expendedora. ¿Qué quieres?',['Té verde ¥100','Leche de fresa ¥130','Nada']);
  if(c===2)return;const id=c===0?'te':'leche';const p=ITEMS[id].p;
  if(G.s.money<p){Sfx.bad();return UI.say('No tienes suficiente dinero.');}
  G.s.money-=p;G.s.inv[id]=(G.s.inv[id]||0)+1;Sfx.coin();
  if(Math.random()<0.12){G.s.inv[id]++;await UI.say('¡CLONK CLONK! ¡Han caído dos! Hoy es tu día de suerte.');}else UI.toast('+1 '+ITEMS[id].n);
}
async function shrine(){
  const S=G.s;
  if(S.daily.omikuji)return UI.say('Ya has sacado tu omikuji hoy. Los dioses están ocupados.');
  const c=await UI.ask(null,'Santuario Inari. ¿Echar una moneda y sacar un omikuji (fortuna)? ¥100',['Sí, rezar 🙏','No']);
  if(c!==0)return;if(S.money<100){Sfx.bad();return UI.say('No tienes ni 100 yenes. Los dioses te miran con pena.');}
  S.money-=100;S.daily.omikuji=1;const f=pick(FORTUNES);
  await UI.say(['Tiras la moneda, das dos palmadas y rezas...','Sacas un papelito: «'+f[0]+'»',f[1]]);
  if(f[2])addStat('encanto',f[2]);else UI.toast('Atas el papel a la cuerda del santuario para dejar la mala suerte aquí.');
}

async function tileAct(ch){
  const S=G.s,mp=S.map,p=period();
  switch(ch){
  case 'B':return sleep();
  case 'K':if(!needEnergy(15))return;await UI.say(['Abres los libros y estudias durante una hora...',pick(['Las ecuaciones empiezan a tener sentido. Más o menos.','Te quedas dormido 5 minutos sobre el libro. Lo cuenta igual.','¡Has entendido la fotosíntesis! Las plantas son unas cracks.'])]);addStat('estudio',3);addEnergy(-15);addMin(60);return;
  case 'P':await UI.say(pick([['Navegas por foros de anime durante una hora.','Discutes con un desconocido sobre cuál es el mejor opening. Ganas. Creo.'],['Ves vídeos de gatos durante una hora.','No has aprendido nada, pero eres feliz.'],['Juegas una partida online... ¡VICTORIA!','Te sientes poderoso.']]));addMin(60);if(Math.random()<0.4)addStat('encanto',1);return;
  case 'Y':
    if(mp==='cinema'){const c=await UI.ask(null,'🎬 Cine Lumière · ¿Ver el estreno anime "Bajo el Cielo de Sakura"? (¥400)',['Ver película solo (¥400)','Invitar a una amiga especial (¥600)','Salir']);
      if(c===0){if(S.money<400){Sfx.bad();return UI.say('Necesitas ¥400.');}S.money-=400;Sfx.good();await UI.say(['Las luces se apagan y la gran pantalla cobra vida...','Una historia preciosa sobre promesas de primavera. ¡Sales súper inspirado! (+2 Encanto)']);addStat('encanto',2);addEnergy(15);addMin(90);return;}
      if(c===1){if(S.money<600){Sfx.bad();return UI.say('Necesitas ¥600 para dos entradas.');}const girls=NPCS.filter(x=>x.romance);const gi=await UI.ask(null,'¿A quién invitas al cine?',girls.map(x=>x.name).concat(['Cancelar']));if(gi<0||gi>=girls.length)return;const gn=girls[gi];S.money-=600;Sfx.heart();await UI.say(['Ves la película junto a '+gn.name+' compartiendo palomitas...', {who:gn.id,emo:'blush',text:'¡Qué final tan bonito, {name}! Gracias por invitarme al cine contigo 💕'}]);addFriend(gn.id,6);addStat('encanto',2);addMin(90);return;}
      return;}
    if(mp==='npc_home'&&window.CUR_HOME_NPC){const hm=NPC_HOMES[window.CUR_HOME_NPC];return UI.say('🏠 '+(hm?hm.hobby:'Un rincón acogedor de su habitación.'));}
    if(mp==='kitchen'){return UI.say(['📺 Noticias Sakuragaoka: '+eventInfo().txt,pick(['Y ahora, el tiempo: un 90% de probabilidad de que algo interesante pase hoy.','Última hora: un gato ha sido nombrado alcalde honorífico de un pueblo vecino.','Horóscopo: los nacidos en primavera tendrán un encuentro inesperado.'])]);}
    await UI.say(['Enciendes la consola y juegas a "Super Pixel Fighter"...','¡K.O.! Una hora se ha esfumado.']);addMin(60);addEnergy(5);return;
  case 'S':if(mp==='npc_home'&&window.CUR_HOME_NPC){const hm=NPC_HOMES[window.CUR_HOME_NPC];return UI.say('🏠 '+(hm?hm.hobby:'Estantería personal.'));}if(mp==='konbini')return openShop('🏪 Konbini 7-Sakura',['onigiri','melonpan','te','leche','chocolate','manga'],S.event==='oferta'?0.5:1);
    return UI.say(pick(['Tu colección de manga. Falta el tomo 37... (Lo tiene Kenta desde hace dos años.)','Libros de texto sin abrir. Siguen oliendo a nuevo. Mala señal.','Una figura de tu personaje favorito te juzga en silencio.']));
  case 'T':if(mp==='kitchen'){if(p==='manana'&&!S.daily.breakfast){S.daily.breakfast=1;await UI.say([{who:'mama',text:'¡Siéntate, que se enfría! Arroz, sopa de miso y tamagoyaki.'},{who:'player',text:'¡Itadakimasu!'}]);addEnergy(25);UI.toast('⚡ +25 energía');return;}
      if(p==='noche'&&!S.daily.dinner){S.daily.dinner=1;await UI.say([{who:'mama',text:'¡La cena está lista! Curry casero, tu favorito.'},{who:'hina',text:'¡Onii-chan, yo me pido las patatas!'}]);addEnergy(30);UI.toast('⚡ +30 energía');addMin(30);return;}
      return UI.say('La mesa del salón. Hay una mandarina solitaria.');}
    if(mp==='cafeteria')return UI.say('Las mesas de la cafetería. Alguien ha dejado un dibujo de Tanaka como un robot.');
    return UI.say('Una mesa.');
  case 'f':if(mp==='konbini')return openShop('🧊 Neveras',['te','leche'],S.event==='oferta'?0.5:1);
    if(mp==='kitchen'){if(!S.daily.fridge){S.daily.fridge=1;await UI.say(['Abres la nevera... Hay un pudin con una nota: "DE HINA. NO TOCAR".','Coges un yogur en su lugar. (+10 energía)']);addEnergy(10);return;}return UI.say('La nevera zumba. No hay nada más interesante.');}
    return UI.say('Una nevera.');
  case 'o':return UI.say(pick(['Huele a sopa de miso. Mamá es una maestra.','La olla hace "blup blup". Hipnótico.']));
  case 'L':
    if(S.event==='carta'&&!S.daily.carta){S.daily.carta=1;Sfx.heart();await UI.say(['Abres tu taquilla y... ¡¿una carta rosa con un corazón?!','«Ven a la azotea a la hora del almuerzo. Tengo algo que decirte. — A.»',{who:'player',text:'¡¿E-esto es una carta de amor?! ¡¿A mí?!'}]);return;}
    return UI.say(pick(['Te cambias los zapatos por las uwabaki. Las reglas son las reglas.','Tu taquilla. Huele a zapatillas de gimnasia. Clásico.','Hay un caramelo olvidado del año pasado. Mejor no.']));
  case 'X':return UI.say('En la pizarra: "EXAMEN EL VIERNES". Alguien ha dibujado a Tanaka con orejas de gato.');
  case 'd':return UI.say(pick(['El pupitre de alguien. Tiene un robot gigante dibujado a lápiz.','Un pupitre con "K+A" grabado. ¿Kenta y Aiko? ¿Kenta y... Akira?']));
  case 'k':return UI.say('La mesa del profesor. Una pila de exámenes corregidos con mucho boli rojo.');
  case 'Q':return doClass();
  case 'C':if(mp==='cafeteria'){if(p!=='almuerzo'&&p!=='clubes')return UI.say('La cafetería sólo sirve comida a la hora del almuerzo (12:30).');return openShop('🍱 Cafetería',['yakisoba','onigiri','te'],1);}return UI.say('El mostrador.');
  case 'V':return vending();
  case 'A':return arcade();
  case 'Z':
    if(mp==='mall_east'){const c=await UI.ask(null,'📸 Purikura (Fotomatón) de Galerías Shibuya · ¿Haceros fotos con filtros y pegatinas? (¥200)',['📸 Foto con una amiga especial (¥200)','📸 Foto en solitario (¥150)','Salir']);
      if(c===0){if(S.money<200){Sfx.bad();return UI.say('Necesitas ¥200.');}const girls=NPCS.filter(x=>x.romance);const gi=await UI.ask(null,'¿Con quién entras al Purikura?',girls.map(x=>x.name).concat(['Cancelar']));if(gi<0||gi>=girls.length)return;const gn=girls[gi];S.money-=200;Sfx.heart();await UI.say(['¡FLASH! ✨ ¡3, 2, 1... sonrisa!',{who:gn.id,emo:'blush',text:'¡Mira qué monos salimos con orejitas de gato y corazones, {name}! Te la paso al móvil 💕'}]);addFriend(gn.id,5);if(typeof checkPhoneUnlocks==='function')checkPhoneUnlocks(S,gn.id,gn.id+'_1');return;}
      if(c===1){if(S.money<150){Sfx.bad();return UI.say('Necesitas ¥150.');}S.money-=150;Sfx.good();await UI.say(['¡FLASH! ✨ Sales épico con filtros neón de Shibuya. (+2 Encanto)']);addStat('encanto',2);return;}
      return;}return crane();
  case 'h':return hoops();
  case 'M':return UI.say(['Máquina de billetes: "Tren a la Gran Ciudad — ¥5000".','Una pegatina: "PRÓXIMAMENTE en la siguiente actualización". El desarrollador te guiña un ojo.']);
  case 'H':if(S.daily.bench>=3)return UI.say('Ya has descansado bastante.');S.daily.bench=(S.daily.bench||0)+1;await UI.say('Te sientas un rato. (+10 energía, +20 min)');addEnergy(10);addMin(20);return;
  case 'F':if(!S.daily.view){S.daily.view=1;await UI.say(['El viento te despeina. Desde aquí se ve toda Sakuragaoka: el río, la estación, los cerezos...','Este es, sin duda, el sitio de los momentos importantes del anime.']);addStat('encanto',1);return;}return UI.say('Las vistas siguen siendo increíbles.');
  case 'w':{const m=S.min;return UI.say(m<H(12)?'Por la ventana entra la luz de la mañana. Los pájaros cantan.':m<H(18)?'Desde la ventana se ven los cerezos meciéndose.':m<H(19.5)?'El cielo está naranja. Atardecer de anime.':'Fuera es de noche. Las farolas parpadean.');}
  case 'p':return UI.say(mp==='bedroom'?'Tu cactus, el Señor Pinchos. Parece feliz.':'Una planta. Parece bien cuidada. Más que tú.');
  case 'R':return UI.say('La barra del ramen. Huele a caldo tonkotsu.');
  }
}

// ---------- Eventos de día ----------
async function doClass(){
  const S=G.s,p=period(),m=S.min;
  if(weekday()>=5)return UI.say('Hoy es fin de semana. ¡No hay clase! Tu pupitre te echa de menos (mentira).');
  if(S.daily.classDone)return UI.say('Ya has ido a clase hoy. ¡Buen trabajo!');
  if(m<H(8)){const c=await UI.ask(null,'Aún es pronto. La clase empieza a las 8:30.',['Esperar sentado (hasta 8:30)','Levantarme']);if(c!==0)return;S.min=H(8.5);}
  else if(m>=H(12.5))return UI.say('Las clases de hoy ya han terminado.');
  const late=S.min>H(8.75);
  await UI.say([{who:'tanaka',text:late?'¡{name}! ¡Llegas tarde! ¡Una vez más y te quedas en el pasillo con dos cubos de agua!':'Muy bien. Todos sentados. Empezamos la clase.'},
    {who:'kenta',text:late?'(Psst... ¡qué entrada más épica, tío!)':'(Psst... {name}, ¿me dejas copiar? ...Era broma. Más o menos.)'}]);
  if(late)addStat('encanto',-1);
  const exam=S.event==='examen';const nQ=exam?5:3;
  await UI.say({who:'tanaka',text:exam?'¡EXAMEN SORPRESA! Cinco preguntas. Sin mirar al de al lado, Kenta.':'Preguntas rápidas. Levantad la mano. {name}, empiezas tú.'});
  const qs=QUIZ.slice().sort(()=>Math.random()-0.5).slice(0,nQ);let ok=0;
  for(let i=0;i<qs.length;i++){const q=qs[i];const a=await UI.ask('tanaka','('+(i+1)+'/'+nQ+') '+q[0],q[1]);
    if(a===q[2]){ok++;Sfx.good();await UI.say({who:'tanaka',text:pick(['Correcto.','Bien. Sigue así.','Exacto. Veo que alguien ha estudiado.'])});}
    else{Sfx.bad();await UI.say({who:'tanaka',text:'Incorrecto. La respuesta era "'+q[1][q[2]]+'".'});}}
  const bonus=Math.floor(S.stats.estudio/20);
  await UI.say([{who:'tanaka',text:ok===nQ?'¡Perfecto! Ni yo lo habría hecho mejor... bueno, sí, pero bien.':ok>=nQ/2?'Aceptable. Puedes mejorar.':'{name}... tenemos que hablar de tu futuro.'},'Las horas pasan entre apuntes, bostezos y miradas por la ventana...','🔔 ¡RIIIING! ¡Hora del almuerzo!']);
  addStat('estudio',ok*(exam?3:2)+1+bonus);addEnergy(-15);S.min=H(12.5);S.daily.classDone=1;addFriend('tanaka',ok>=nQ-1?2:1);
}
async function hoops(){
  const S=G.s,p=period(),club=p==='clubes'&&weekday()<5;
  if(S.daily.hoops>=2)return UI.say('Te duelen los brazos. Mejor descansar por hoy.');
  if(!needEnergy(20))return;
  const c=await UI.ask(club?'yui':null,club?'¿Empezamos el entrenamiento del club, kouhai? (2 horas)':'Una canasta solitaria. ¿Practicar unos tiros? (1 hora)',['¡Vamos!','Ahora no']);
  if(c!==0)return;S.daily.hoops=(S.daily.hoops||0)+1;
  const hits=await miniHoops(5);
  await UI.say(club?{who:'yui',text:hits>=4?'¡Increíble! ¡Serás el as del equipo!':hits>=2?'¡Bien hecho! Con práctica, llegarás lejos.':'No pasa nada. ¡Hasta los ases fallan!'}:hits+' canastas de 5. '+(hits>=3?'¡Nada mal!':'El aro parece más pequeño de lo normal.'));
  addStat('fisico',hits*(club?2:1)+(club?2:1));addEnergy(club?-25:-15);addMin(club?120:60);if(club)addFriend('yui',2);
}
async function arcade(){
  const S=G.s;const c=await UI.ask(null,'SAKURA CATCH — ¡atrapa estrellas! Récord: '+(S.hi||0)+'. ¿Jugar por ¥100?',['Insertar moneda','No']);
  if(c!==0)return;if(S.money<100){Sfx.bad();return UI.say('No tienes monedas. La máquina hace "bip" decepcionada.');}
  S.money-=100;const sc=await miniCatch();addMin(20);
  if(sc>(S.hi||0)){S.hi=sc;await UI.say('¡NUEVO RÉCORD: '+sc+'! Escribes tus iniciales en la máquina: "'+S.name.slice(0,3).toUpperCase()+'".');addStat('encanto',2);}
  else if(sc>=15)addStat('encanto',1);
  if(sc>=20){S.money+=300;Sfx.coin();UI.toast('🎟 ¡Premio! +¥300');}
  if(npcAt(4,2)&&npcAt(4,2).n.id==='kenta')await UI.say({who:'kenta',text:sc>=15?'¡¿QUÉ?! ¡Eso es trampa! ¡Revancha mañana!':'¡Ja! ¡Mi récord sigue a salvo!'});
}
async function crane(){
  const S=G.s;const c=await UI.ask(null,'Máquina de gancho llena de peluches de gato. ¿Probar suerte por ¥200?',['¡Vamos!','No']);
  if(c!==0)return;if(S.money<200){Sfx.bad();return UI.say('No tienes suficiente dinero.');}S.money-=200;
  await UI.say('El gancho baja... agarra un peluche... sube... sube...');
  if(Math.random()<0.35+S.stats.encanto/400){Sfx.good();S.inv.peluche=(S.inv.peluche||0)+1;await UI.say('¡¡LO TIENES!! ¡Un peluche de gato! (Perfecto para regalar)');}
  else{Sfx.bad();await UI.say('...y se cae justo en el borde. Clásico. La máquina se ríe de ti.');}
}
async function clerk(){
  const S=G.s,p=period(),m=S.min;
  const opts=['Comprar','Trabajar un turno (2h · ¥900)','Nada'];
  const c=await UI.ask('clerk',S.event==='oferta'?'¡Irasshaimase! ¡Hoy todo al 50%!':'¡Irasshaimase! Bienvenido a 7-Sakura.',opts);
  if(c===0)return openShop('🏪 Konbini 7-Sakura',['onigiri','melonpan','te','leche','chocolate','manga'],S.event==='oferta'?0.5:1);
  if(c===1){if(m<H(16)||m>H(22))return UI.say({who:'clerk',text:'Los turnos de estudiante son de 16:00 a 22:00. ¡Primero el insti!'});
    if(S.daily.work)return UI.say({who:'clerk',text:'Ya has trabajado hoy. ¡Descansa, chaval!'});
    if(!needEnergy(25))return;S.daily.work=1;
    await UI.say(['Te pones el uniforme verde de 7-Sakura...',pick(['Un cliente compra 40 onigiris. No preguntas.','Reponer las estanterías es extrañamente relajante.','Un abuelo te cuenta toda su vida. Ahora sabes mucho de pesca.']),{who:'clerk',text:'¡Buen trabajo! Aquí tienes tu paga.'}]);
    S.money+=900;Sfx.coin();UI.toast('+¥900');addEnergy(-25);addMin(120);addStat('encanto',1);}
}
async function ramenShop(){
  const S=G.s;const c=await UI.ask('goro','¡Bienvenido a Ramen Goro! ¿Qué va a ser, chaval?',['Ramen tonkotsu ¥600 (+50⚡)','Gyozas ¥300 (+20⚡)','Nada, gracias']);
  if(c===2)return;const price=c===0?600:300;if(S.money<price){Sfx.bad();return UI.say({who:'goro',text:'¿Sin dinero? Vuelve cuando seas rico. O friega platos. Es broma. O no.'});}
  S.money-=price;Sfx.coin();
  await UI.say([c===0?'¡SLUUURP! El caldo es tan bueno que ves tu vida pasar ante tus ojos.':'Las gyozas crujen como música celestial.',{who:'goro',text:pick(['¡El secreto está en el caldo! 18 horas hirviendo. Como mi paciencia.','Si te lo acabas todo, la casa te invita a... una sonrisa.'])}]);
  addEnergy(c===0?50:20);addMin(30);if(c===0&&!S.daily.ramenCharm){S.daily.ramenCharm=1;addStat('fisico',1);}
}
async function confession(){
  const S=G.s;S.daily.cartaDone=1;
  await UI.say([{who:'aiko',text:'¡¿Y-ya has llegado?! ¡No te esperaba tan pronto!'},{who:'player',text:'Aiko... ¿la carta era tuya?'},{who:'aiko',text:'¡¿Q-qué carta?! ...Bueno, sí. Es que... yo... ¡quería darte las gracias por ayudarme siempre!'},{who:'aiko',text:'¡¡P-pero no es una confesión ni nada!! ¡B-baka! ¡Toma, chocolate casero! ¡Me sobraba!'}]);
  S.inv.chocolate=(S.inv.chocolate||0)+1;addFriend('aiko',8);Sfx.heart();
}
async function sleep(){
  const S=G.s;
  if(S.min<H(20)){const c=await UI.ask(null,'Aún es pronto para dormir. ¿Echarte una siesta?',['Siesta de 1 hora','Nada']);if(c===0){addMin(60);addEnergy(20);UI.toast('💤 +20 energía');}return;}
  const c=await UI.ask(null,'¿Dormir hasta mañana? (Se guardará la partida)',['Dormir 💤','Todavía no']);if(c!==0)return;
  await newDay(false);
}
async function passOut(){
  await UI.say(['Son las 12 de la noche... Los párpados te pesan...','Te quedas dormido donde estás. 💤']);
  await newDay(true);
}
async function newDay(out){
  const S=G.s,st=S.stats;
  await UI.say('— Fin del día '+S.day+' —  📚'+st.estudio+'  💪'+st.fisico+'  ✨'+st.encanto+'  ¥'+S.money);
  await new Promise(r=>UI.fade(()=>{S.day++;S.min=H(6.5);S.energy=out?60:100;S.daily={};S.event=rollEvent();spawnCoins();S.map='bedroom';S.x=7;S.y=2;S.dir=0;G.mv=null;snapCam();r();}));
  save();
  const wd=WEEK[weekday()];
  const lines=['☀ '+wd+', día '+S.day+' de abril. '+eventInfo().txt];
  if(out)lines.push({who:'mama',text:'¡¿Pero a qué hora llegaste anoche?! ¡Te encontré dormido en la calle! ...Hoy sin paga.'});
  else if(weekday()>=5)lines.push('¡Es fin de semana! El instituto está cerrado. Explora la ciudad.');
  else lines.push({who:'mama',text:'¡{name}! ¡A desayunar, que llegas tarde!'});
  await UI.say(lines);
}

// ---------- Menú ----------
function openMenu(){
  Sfx.select();
  const s=UI.openScreen('<div class="panel menu"><div class="tabs"><button data-t="est">Estado</button><button data-t="ami">Amigos</button><button data-t="pho">📱 Móvil</button><button data-t="moc">Mochila</button><button data-t="map">Mapa</button><button data-t="opt">Opciones</button></div><div id="mBody"></div><button class="btn" id="mX">Cerrar</button></div>','dim');
  const show=t=>{s.querySelectorAll('.tabs button').forEach(b=>b.classList.toggle('on',b.dataset.t===t));const B=$('mBody');const S=G.s;
    if(t==='est'){B.innerHTML='<div class="stat"><canvas id="mP" width="72" height="117"></canvas><div><h3>'+S.name+'</h3><p>2º curso · Clase 2-B</p><p>'+WEEK[weekday()]+', día '+S.day+' · '+clock()+'</p><p>¥ '+S.money+' · ⚡ '+Math.round(S.energy)+'/100</p></div></div>'+
      ['estudio','fisico','encanto'].map(k=>{const v=S.stats[k];return '<div class="bar"><span>'+{estudio:'📚 Estudio',fisico:'💪 Físico',encanto:'✨ Encanto'}[k]+'</span><i><b style="width:'+Math.min(100,v)+'%"></b></i><em>'+v+'</em></div>';}).join('')+'<p class="hint">Evento de hoy: '+eventInfo().txt+'</p>';
      const c=$('mP').getContext('2d');c.imageSmoothingEnabled=false;c.drawImage(charSprite(S.look,0,4),0,0,24,39,0,0,72,117);}
    if(t==='ami'){S.partners=S.partners||{};S.favorsDone=S.favorsDone||{};B.innerHTML=NPCS.filter(n=>n.friend).map(n=>{const h=hearts(n.id),tier=(typeof relTier==='function')?relTier(n,h,!!S.partners[n.id]):'';const fv=(typeof NPC_FAVORS!=='undefined')&&NPC_FAVORS.find(f=>f.npc===n.id&&!S.favorsDone[f.id]);const hm=(typeof NPC_HOMES!=='undefined'&&NPC_HOMES[n.id])?(' · 🏠 '+NPC_HOMES[n.id].addr):'';return '<div class="frow"><canvas data-n="'+n.id+'" width="32" height="32"></canvas><div><b>'+n.name+(n.romance?' <small style="color:#ff85b3">['+tier+']</small>':'')+'</b><small>'+n.role+hm+(fv?' · 📌 Busca '+ITEMS[fv.item].n:'')+'</small><span class="hearts">'+'♥'.repeat(h)+'<s>'+'♥'.repeat(10-h)+'</s></span></div></div>';}).join('');
      B.querySelectorAll('canvas[data-n]').forEach(c=>{const n=NPC_BY_ID[c.dataset.n];drawPortrait(c,n.look,n.cat);});}
    if(t==='pho'){
      S.photos=S.photos||{}; S.phoneMsgs=S.phoneMsgs||[]; S.unreadPhone=0;
      const unlocked=Object.keys(S.photos).length, total=(typeof GALLERY_PHOTOS!=='undefined')?GALLERY_PHOTOS.length:21;
      B.innerHTML='<div class="ph-tabs"><button id="phM" class="on">💬 Mensajes ('+S.phoneMsgs.length+')</button><button id="phG">🖼 Galería ('+unlocked+'/'+total+')</button></div><div id="phBox"></div>';
      const drawMsgs=()=>{
        $('phM').classList.add('on'); $('phG').classList.remove('on');
        const box=$('phBox');
        if(!S.phoneMsgs.length){box.innerHTML='<p class="hint">📱 Aún no tienes mensajes. ¡Sube corazones (3 ♥+), ten citas o hazte fotos en el Purikura para recibir mensajes y fotos!</p>';return;}
        box.innerHTML=S.phoneMsgs.map((m,idx)=>{
          const nn=NPC_BY_ID[m.npc]||{name:m.npc};
          return '<div class="ph-msg"><canvas data-pn="'+m.npc+'" width="36" height="36"></canvas><div style="flex:1"><b>'+nn.name+' · Día '+m.day+'</b><p>'+m.text+'</p>'+(m.photoId?'<button class="btn sm" data-vp="'+m.photoId+'">📸 Ver foto</button> ':'')+(m.replied?'<small style="color:#88e4a8">✓ Respondido</small>':'<button class="btn sm alt" data-rp="'+idx+'">❤️ Responder</button>')+'</div></div>';
        }).join('');
        box.querySelectorAll('canvas[data-pn]').forEach(c=>{const nn=NPC_BY_ID[c.dataset.pn];if(nn)drawPortrait(c,nn.look,nn.cat);});
        box.querySelectorAll('button[data-vp]').forEach(b=>b.onclick=()=>{const ph=GALLERY_PHOTOS.find(x=>x.id===b.dataset.vp);if(ph)openPhotoViewer(ph);});
        box.querySelectorAll('button[data-rp]').forEach(b=>b.onclick=()=>{const m=S.phoneMsgs[+b.dataset.rp];if(m){m.replied=true;addFriend(m.npc,1);UI.toast('💌 Respuesta enviada a '+(NPC_BY_ID[m.npc]?NPC_BY_ID[m.npc].name:m.npc));drawMsgs();}});
      };
      const drawGal=()=>{
        $('phG').classList.add('on'); $('phM').classList.remove('on');
        const box=$('phBox');
        box.innerHTML='<div class="gal-grid">'+GALLERY_PHOTOS.map(ph=>{
          if(S.photos[ph.id]) return '<div class="gal-card" data-gp="'+ph.id+'"><canvas data-cg="'+ph.id+'" width="192" height="120"></canvas><small>'+ph.title+'</small></div>';
          return '<div class="gal-lock"><b>🔒</b>'+ph.req+'</div>';
        }).join('')+'</div>';
        box.querySelectorAll('canvas[data-cg]').forEach(c=>{const ph=GALLERY_PHOTOS.find(x=>x.id===c.dataset.cg);if(ph)renderCGPhoto(c,ph);});
        box.querySelectorAll('.gal-card').forEach(el=>el.onclick=()=>{const ph=GALLERY_PHOTOS.find(x=>x.id===el.dataset.gp);if(ph)openPhotoViewer(ph);});
      };
      $('phM').onclick=drawMsgs; $('phG').onclick=drawGal;
      drawMsgs();
    }
    if(t==='moc'){const ks=Object.keys(S.inv).filter(k=>S.inv[k]>0);B.innerHTML=ks.length?'':'<p class="hint">La mochila está vacía. ¡Pásate por la konbini!</p>';
      ks.forEach(k=>{const it=ITEMS[k];const r=document.createElement('div');r.className='srow';r.innerHTML='<div><b>'+it.n+' x'+S.inv[k]+'</b><small>'+it.d+'</small></div>'+(k==='peluche'?'':'<button class="btn sm">'+((k==='manga'||k==='novela')?'Leer':'Comer')+'</button>');
        const b=r.querySelector('button');if(b)b.onclick=()=>{S.inv[k]--;if(k==='manga'){addStat('encanto',1);UI.toast('📖 "¡No subestimes el poder de la amistad!"');}else if(k==='novela'){addStat('estudio',2);UI.toast('📚 Una gran lectura. +2 Estudio');}else{addEnergy(it.e);UI.toast('⚡ +'+it.e+' energía');}show('moc');};B.appendChild(r);});}
    if(t==='map'){B.innerHTML='<div class="mapwrap"><canvas id="mMap"></canvas></div><p class="hint">'+(S.map==='town'?'● Tú estás aquí · 112×84 Sakuragaoka + Distrito Urbano':'Estás en: '+curMap().name)+'</p>';const cv=$('mMap');drawTownMap(cv,6,true);
      if(S.map==='town'){const x=cv.getContext('2d');x.fillStyle='#fff';x.fillRect(S.x*6-3,S.y*6-3,12,12);x.fillStyle='#ff3a6a';x.fillRect(S.x*6-1,S.y*6-1,8,8);}}
    if(t==='opt'){B.innerHTML='<div class="optl"><button class="btn" id="oS">💾 Guardar partida</button><button class="btn alt" id="oM">'+(Sfx.muted?'🔇 Sonido: NO':'🔊 Sonido: SÍ')+'</button>'+(typeof HD2D!=='undefined'&&HD2D.isActive()?'<button class="btn alt" id="oQ">✨ HD-2D: '+(HD2D.getQuality()==='ultra'?'Ultra (DoF + Bloom)':'Suave')+'</button>':'')+'<button class="btn alt" id="oC">✂ Cambiar de look (peluquería en casa)</button><button class="btn alt" id="oT">🏠 Volver al título</button></div><p class="hint">Controles: WASD/Flechas para moverse · E/Espacio para interactuar · M/Esc para el menú.</p>';
      $('oS').onclick=()=>save();$('oM').onclick=()=>{Sfx.toggleMute();show('opt');};if($('oQ'))$('oQ').onclick=()=>{HD2D.setQuality(HD2D.getQuality()==='ultra'?'smooth':'ultra');show('opt');};
      $('oC').onclick=()=>{UI.closeScreen();G.mode='creator';openCreator((n,l)=>{G.s.name=n;G.s.look=l;G.mode='play';});};
      $('oT').onclick=()=>{UI.closeScreen();showTitle();};}
  };
  s.querySelectorAll('.tabs button').forEach(b=>b.onclick=()=>{Sfx.blip();show(b.dataset.t);});
  const close=()=>UI.closeScreen();$('mX').onclick=close;UI.onBack=close;show('est');
}

// ---------- Render ----------
const USE_HD2D=(typeof HD2D!=='undefined')&&HD2D.init();
const cv=$('game'),ctx=USE_HD2D?null:cv.getContext('2d');let view=mkCanvas(10,10),vx=view.getContext('2d'),Z=3,VW=10,VH=10;
function resize(){if(USE_HD2D)return;const dpr=Math.min(2,window.devicePixelRatio||1);cv.width=Math.floor(innerWidth*dpr);cv.height=Math.floor(innerHeight*dpr);
  Z=Math.max(2,Math.round(Math.min(cv.width/200,cv.height/165)));VW=Math.ceil(cv.width/Z);VH=Math.ceil(cv.height/Z);view.width=VW;view.height=VH;vx=view.getContext('2d');}
window.addEventListener('resize',resize);resize();
let TOWN=null;const INT={};
function townLayer(){if(!TOWN)TOWN=bakeTown();return TOWN;}
function intLayer(id){if(!INT[id])INT[id]=bakeInterior(MAPS[id]);return INT[id];}
function prebake(){const ids=Object.keys(MAPS).filter(k=>k!=='town');let i=0;townLayer();const step=()=>{if(i<ids.length){intLayer(ids[i++]);setTimeout(step,30);}};setTimeout(step,200);}
function playerPx(){const S=G.s,mv=G.mv;if(mv){return[(mv.fx+(mv.tx-mv.fx)*mv.t)*16,(mv.fy+(mv.ty-mv.fy)*mv.t)*16];}return[S.x*16,S.y*16];}
function mapBounds(m){return m.id==='town'?{y0:0,w:m.w*16,h:m.h*16}:{y0:-16,w:m.w*16,h:(m.h+1)*16};}
function camTarget(){const m=curMap(),[px,py]=playerPx(),B=mapBounds(m);let cx=px+8-VW/2,cy=py+2-VH/2+(UI.dialogOpen?VH*0.16:0);
  cx=B.w<VW?(B.w-VW)/2:Math.max(0,Math.min(B.w-VW,cx));
  if(B.h<VH){const c0=B.y0+(B.h-VH)/2;cy=c0+(UI.dialogOpen?Math.min(VH*0.22,Math.max(0,py+34-c0-VH*0.45)):0);}else cy=Math.max(B.y0,Math.min(B.y0+B.h-VH,cy));return[cx,cy];}
function snapCam(){if(USE_HD2D){HD2D.snapCam();return;}const[a,b]=camTarget();G.camX=a;G.camY=b;}
const TINT=[[0,'#464a84'],[H(5.5),'#464a84'],[H(6.5),'#d6b2c4'],[H(8),'#fbf2ea'],[H(15.5),'#ffffff'],[H(17),'#ffe0b8'],[H(18.3),'#e8967a'],[H(19.3),'#8a74ae'],[H(20.5),'#464a84'],[H(24),'#464a84']];
function tintAt(m){for(let i=0;i<TINT.length-1;i++){const a=TINT[i],b=TINT[i+1];if(m>=a[0]&&m<=b[0])return mix(a[1],b[1],(m-a[0])/((b[0]-a[0])||1));}return '#ffffff';}
function luma(h){const c=hexRgb(h);return(0.3*c[0]+0.59*c[1]+0.11*c[2])/255;}
const PUDDLES=[[3,15],[9,18],[14,15],[24,18],[33,15],[18,22],[21,8],[6,23],[27,23],[34,25],[11,28],[18,29]];
function render(dt){
  if(USE_HD2D){HD2D.render(dt);return;}
  const S=G.s;if(!S){ctx.fillStyle='#120e18';ctx.fillRect(0,0,cv.width,cv.height);return;}
  const m=curMap(),t=performance.now();
  const[tx,ty]=camTarget();const k=G.mode==='play'?Math.min(1,dt*8):1;G.camX+=(tx-G.camX)*k;G.camY+=(ty-G.camY)*k;
  if(G.mode==='title'){G.camX=(Math.sin(t/12000)*0.5+0.5)*(m.w*16-VW);G.camY=Math.max(0,Math.min(m.h*16-VH,190+Math.sin(t/9000)*130));}
  const cx=Math.round(G.camX),cy=Math.round(G.camY);
  vx.imageSmoothingEnabled=false;vx.globalAlpha=1;vx.globalCompositeOperation='source-over';vx.fillStyle='#120e18';vx.fillRect(0,0,VW,VH);
  if(G.partMap!==m.id){G.parts=[];G.partMap=m.id;}
  const tint=tintAt(S.min),lum=luma(tint),night=lum<0.7,dark=1-lum;G.lights=[];const dr=[];let L=null;
  const x0=Math.max(0,Math.floor(cx/16)),y0=Math.max(0,Math.floor(cy/16)),x1=Math.min(m.w-1,Math.floor((cx+VW)/16)),y1=Math.min(m.h-1,Math.floor((cy+VH)/16));
  if(m.id==='town'){
    L=townLayer();const wf=Math.floor(t/650)%2;
    for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++)if(m.tile(i,j)==='water'){const up=j>0?m.tile(i,j-1):'water',dn=j<m.h-1?m.tile(i,j+1):'water';vx.drawImage(waterTile(wf,up!=='water'&&up!=='bridge',dn!=='water'&&dn!=='bridge'),i*16-cx,j*16-cy);}
    vx.drawImage(L.c,-cx,-cy);
    if(S.event==='lluvia')PUDDLES.forEach(([i,j],n)=>{const px=i*16-cx+2,py=j*16-cy+5;vx.fillStyle='rgba(120,150,180,0.55)';vx.fillRect(px+2,py,9,1);vx.fillRect(px,py+1,13,3);vx.fillRect(px+2,py+4,9,1);vx.fillStyle='rgba(220,230,240,0.6)';const r=Math.floor((t/120+n*3)%8);if(r<5){vx.fillRect(px+6-r,py+2,1,1);vx.fillRect(px+6+r,py+2,1,1);}vx.fillRect(px+2,py+1,3,1);});
    const ab=m.buildings.find(b=>b.id==='arcade');if(ab){const on=Math.floor(t/500)%4!==0;for(let q=0;q<8;q++)glyph(vx,ab.x*16+8+q*10-cx,ab.y*16+10-cy,on?(q%2?'#ff9ad0':'#7ae0e8'):'#6a4a6a',q+70,6);if(on)G.lights.push([ab.x*16+48-cx,ab.y*16+14-cy,46,'neon']);}
    m.props.forEach(p=>{if(p.x*16<cx-48||p.x*16>cx+VW+48||p.y*16<cy-20||p.y*16>cy+VH+64)return;const s=propSprite(p);dr.push([(p.y+1)*16-1,()=>vx.drawImage(s.c,p.x*16+s.ox-cx,p.y*16+s.oy-cy)]);const l=lampLight(p);if(l&&(night||p.t==='vending'))G.lights.push([l[0]-cx,l[1]-cy,l[2],l[3]]);});
    S.coins.forEach(c=>{dr.push([c[1]*16+2,()=>{const px=c[0]*16-cx,py=c[1]*16-cy,b=Math.round(Math.sin(t/220+c[0])*1.5);vx.fillStyle='rgba(22,12,34,0.3)';vx.fillRect(px+5,py+12,6,2);disc(vx,px+8,py+7+b,3,OL);disc(vx,px+8,py+7+b,2,'#e8b84a');R(vx,'#fff0b0',px+7,py+6+b,1,2);if(Math.floor(t/250+c[1])%4===0){R(vx,'#ffffff',px+12,py+2+b,1,3);R(vx,'#ffffff',px+11,py+3+b,3,1);}}]);});
    if(G.train>-300)dr.push([30*16,()=>{vx.save();vx.beginPath();vx.rect(22*16-cx,0,18*16,VH);vx.clip();vx.drawImage(trainSprite(),Math.round(G.train-cx),28*16-cy+2);vx.restore();}]);
    if(night)L.lights.forEach(l=>G.lights.push([l[0]-cx,l[1]-cy,l[2],l[3]]));
  }else{
    L=intLayer(m.id);vx.drawImage(L.c,-cx,-16-cy);
    L.tall.forEach(o=>dr.push([o.base,()=>vx.drawImage(o.c,o.x-cx,o.y-cy)]));
    L.lights.forEach(l=>{if(night||m.dark||l[3]!=='warm')G.lights.push([l[0]-cx,l[1]-cy,l[2],l[3]]);});
  }
  const shadow=(px,py)=>{vx.fillStyle='rgba(22,12,34,0.35)';vx.fillRect(px+3,py+13,10,3);vx.fillRect(px+2,py+14,12,1);};
  npcsHere().forEach(o=>{const n=o.n,px=o.x*16-cx,py=o.y*16-cy;const d=NPC_DIR[n.id]||0;
    dr.push([o.y*16+15,()=>{shadow(px,py);if(n.cat)vx.drawImage(catSprite(Math.floor(t/450)%2,d),px-3,py-3);else vx.drawImage(charSprite(n.look,d,4+(Math.floor(t/620+o.x*0.37)%2)),px-4,py-21);}]);});
  if(G.mode!=='title'&&S.look){const[ppx,ppy]=playerPx();const pose=G.mv?Math.floor(G.anim)%4:4+(Math.floor(t/600)%2);dr.push([ppy+15.5,()=>{const px=Math.round(ppx-cx),py=Math.round(ppy-cy);shadow(px,py);vx.drawImage(charSprite(S.look,S.dir,pose),px-4,py-21);}]);}
  dr.sort((a,b)=>a[0]-b[0]).forEach(d=>d[1]());
  if(m.id==='town')drawWires(cx,cy);
  if(G.mode==='play'&&!isBusy()){const tg=findTarget();if(tg){const[fx,fy]=frontTile();const b=Math.round(Math.sin(t/160)*1.5);const bx=fx*16-cx+4,by=fy*16-cy-(tg.kind==='npc'?30:12)+b;R(vx,OL,bx,by,9,9);R(vx,'#f4ecd8',bx+1,by+1,7,7);R(vx,OL,bx+3,by+9,3,1);R(vx,'#f4ecd8',bx+4,by+8,1,1);R(vx,'#c8404c',bx+4,by+2,1,3);R(vx,'#c8404c',bx+4,by+6,1,1);}}
  drawParticles(cx,cy,false);
  // haces de luz por las ventanas (interiores, de día)
  if(m.id!=='town'&&L.wins&&lum>0.75&&!m.outdoor){vx.save();vx.beginPath();vx.rect(16-cx,16-cy,m.w*16-32,(m.h-1)*16);vx.clip();vx.globalCompositeOperation='lighter';vx.fillStyle='rgba(255,226,170,'+(0.07+0.04*Math.sin(t/1500))+')';
    L.wins.forEach(i=>{const a=i*16-cx+2,b=16-cy;vx.beginPath();vx.moveTo(a,b);vx.lineTo(a+12,b);vx.lineTo(a+40,b+56);vx.lineTo(a+26,b+56);vx.closePath();vx.fill();});vx.globalCompositeOperation='source-over';vx.restore();}
  // iluminación: multiplicar
  let mul=tint;if(!m.outdoor)mul=mix(tint,'#fff4e4',0.62);if(m.dark)mul=mix(mul,'#8a7aa8',0.35);if(S.event==='lluvia'&&m.outdoor)mul=mix(mul,'#8e98b0',0.4);
  if(mul!=='#ffffff'){vx.globalCompositeOperation='multiply';vx.fillStyle=mul;vx.fillRect(0,0,VW,VH);vx.globalCompositeOperation='source-over';}
  const em=Math.min(1,Math.max(0,(0.78-luma(mul))*2.2))+(m.dark?0.6:0);
  if(em>0.02){
    if(m.id==='town'&&L.wins){L.wins.forEach(w=>{const a=w[0]-cx,b=w[1]-cy;if(a>VW||b>VH||a+w[2]<0||b+w[3]<0)return;vx.globalAlpha=Math.min(1,em)*0.85;vx.fillStyle=w[4];vx.fillRect(a,b,w[2],w[3]);vx.globalAlpha=1;});}
    vx.globalCompositeOperation='lighter';G.lights.forEach(l=>{const r=l[2];vx.globalAlpha=Math.min(1,em)*0.75;vx.drawImage(glowSprite(l[3]||'warm'),l[0]-r,l[1]-r,r*2,r*2);});vx.globalAlpha=1;vx.globalCompositeOperation='source-over';
    if(m.id==='town'&&L.wins)L.wins.forEach(w=>{const a=w[0]-cx,b=w[1]-cy;if(a>VW||b>VH||a+w[2]<0||b+w[3]<0)return;vx.globalCompositeOperation='lighter';vx.globalAlpha=Math.min(1,em)*0.4;const r=Math.max(w[2],w[3]);vx.drawImage(glowSprite('warm'),a+w[2]/2-r,b+w[3]/2-r,r*2,r*2);vx.globalAlpha=1;vx.globalCompositeOperation='source-over';});
  }
  drawParticles(cx,cy,true);
  vx.drawImage(vignette(),0,0,VW,VH);
  ctx.imageSmoothingEnabled=false;ctx.drawImage(view,0,0,VW*Z,VH*Z);
}
function drawWires(cx,cy){vx.strokeStyle='rgba(27,22,34,0.85)';vx.lineWidth=1;
  POLE_CHAINS.forEach(ch=>{for(let q=0;q<ch.length-1;q++){const a=ch[q],b=ch[q+1];[[-7,-42],[7,-42],[0,-49]].forEach(([dx,dy])=>{const ax=a[0]*16+8+dx-cx,ay=a[1]*16+dy-cy,bx=b[0]*16+8+dx-cx,by=b[1]*16+dy-cy;if(Math.max(ax,bx)<0||Math.min(ax,bx)>VW)return;const dist=Math.hypot(bx-ax,by-ay),sag=3+dist*0.06;
    vx.beginPath();for(let s=0;s<=16;s++){const u=s/16,px=ax+(bx-ax)*u,py=ay+(by-ay)*u+Math.sin(u*Math.PI)*sag;if(s===0)vx.moveTo(Math.round(px)+0.5,Math.round(py)+0.5);else vx.lineTo(Math.round(px)+0.5,Math.round(py)+0.5);}vx.stroke();});}});}
// partículas: pétalos, lluvia, luciérnagas, polvo
function updateParticles(dt){
  const S=G.s,m=curMap(),t=performance.now();const P=G.parts;
  const lum=luma(tintAt(S.min));
  if(m.outdoor){const rain=S.event==='lluvia';const rate=rain?120:S.event==='sakura'?16:5;
    if(Math.random()<rate*dt&&P.length<260)P.push({k:rain?'rain':'petal',x:G.camX+Math.random()*(VW+80)-40,y:G.camY-12+(rain?Math.random()*VH*0.6:0),vx:rain?-40:10+Math.random()*14,vy:rain?230:12+Math.random()*12,ph:Math.random()*6,life:rain?0.4+Math.random()*0.6:9});
    if(lum<0.6&&m.id==='town'&&Math.random()<dt*3&&P.filter(p=>p.k==='fly').length<18)P.push({k:'fly',x:(1+Math.random()*16)*16,y:(23+Math.random()*8)*16,vx:0,vy:0,ph:Math.random()*6,life:6});}
  else if(lum>0.75&&Math.random()<dt*4&&P.length<40){const L=INT[m.id];if(L&&L.wins.length){const i=pick(L.wins);P.push({k:'dust',x:i*16+6+Math.random()*24,y:16+Math.random()*40,vx:2,vy:-1,ph:Math.random()*6,life:4});}}
  for(const p of P){p.life-=dt;p.ph+=dt*3;
    if(p.k==='fly'){p.x+=Math.sin(p.ph*0.7)*10*dt;p.y+=Math.cos(p.ph*0.9)*8*dt;}
    else if(p.k==='dust'){p.x+=Math.sin(p.ph)*3*dt;p.y+=Math.cos(p.ph)*2*dt;}
    else{p.x+=(p.vx+(p.k==='petal'?Math.sin(p.ph)*10:0))*dt;p.y+=p.vy*dt;}
    if(p.k==='rain'&&p.life<=0)P.push({k:'splash',x:p.x,y:p.y,life:0.15});}
  G.parts=P.filter(p=>p.life>0&&p.y<G.camY+VH+40);
}
function drawParticles(cx,cy,emissive){for(const p of G.parts){const x=Math.round(p.x-cx),y=Math.round(p.y-cy);
  if(emissive){if(p.k==='fly'){const a=0.5+0.5*Math.sin(p.ph*3);vx.globalCompositeOperation='lighter';vx.globalAlpha=a*0.5;vx.drawImage(glowSprite('warm'),x-6,y-6,12,12);vx.globalAlpha=1;vx.globalCompositeOperation='source-over';R(vx,a>0.5?'#e8ff9a':'#a8c860',x,y,1,1);}continue;}
  if(p.k==='rain')R(vx,'rgba(180,200,230,0.55)',x,y,1,6);else if(p.k==='splash'){R(vx,'rgba(200,220,240,0.7)',x-1,y,1,1);R(vx,'rgba(200,220,240,0.7)',x+1,y,1,1);}
  else if(p.k==='petal'){R(vx,Math.sin(p.ph)>0?'#f4c8d0':'#d896a8',x,y,2,Math.sin(p.ph*2)>0?2:1);}
  else if(p.k==='dust'){R(vx,'rgba(255,240,200,0.7)',x,y,1,1);}}}

// ---------- HUD ----------
let mini=null,miniT=0;
function hud(dt){
  const S=G.s,el=$('hud');
  if(G.mode!=='play'){el.classList.add('hidden');$('minimap').classList.add('hidden');$('prompt').classList.add('hidden');$('touch').classList.add('hidden');return;}
  el.classList.remove('hidden');$('touch').classList.remove('hidden');
  $('hDay').textContent=WEEK[weekday()].slice(0,3)+' · Día '+S.day;$('hClock').textContent=clock();$('hPeriod').textContent=PERIOD_NAME[period()];
  $('hMoney').textContent='¥'+S.money;$('hEnergy').firstElementChild.style.width=S.energy+'%';$('hEnergy').classList.toggle('low',S.energy<25);
  $('hLoc').textContent=curMap().name;$('hGoal').textContent='🎯 '+goal();
  const tg=(!isBusy())?findTarget():null;const pr=$('prompt');if(tg){pr.textContent=(matchMedia('(pointer:coarse)').matches?'Ⓐ ':'E · ')+tg.label;pr.classList.remove('hidden');}else pr.classList.add('hidden');
  const mm=$('minimap');if(S.map==='town'){mm.classList.remove('hidden');miniT-=dt;if(miniT<=0){miniT=0.25;if(!mini){mini=mkCanvas(1,1);drawTownMap(mini,2,false);}const x=mm.getContext('2d');mm.width=mini.width;mm.height=mini.height;x.drawImage(mini,0,0);x.fillStyle='#fff';x.fillRect(S.x*2-2,S.y*2-2,6,6);x.fillStyle='#ff3a6a';x.fillRect(S.x*2-1,S.y*2-1,4,4);}}else mm.classList.add('hidden');
}
function goal(){const S=G.s,p=period(),D=S.daily;
  if(S.min>=H(22))return 'Es muy tarde. ¡Vuelve a casa y duerme! (a las 0:00 caes rendido)';
  switch(p){case 'manana':return D.breakfast?'Ve al instituto (al noreste). Las clases empiezan a las 8:30':'Desayuna en la cocina y ve al instituto';
    case 'clases':return D.classDone?'Explora el instituto':'¡Corre a la clase 2-B (2º piso) y siéntate en tu pupitre!';
    case 'almuerzo':return S.event==='carta'&&D.carta&&!D.cartaDone?'💌 ¡Sube a la azotea! Alguien te espera...':'Almuerza en la cafetería o sube a la azotea';
    case 'clubes':return 'Club de baloncesto en el gimnasio (o vete a explorar)';
    case 'tarde':return 'Tiempo libre: konbini, recreativos, ramen, parque, santuario...';
    case 'finde':return '¡Fin de semana! Visita a tus amigos por la ciudad';
    default:return 'Cena en casa y duerme en tu cama para guardar';}
}

// ---------- Título ----------
function showTitle(){
  G.mode='title';if(!G.s)G.s=newState('','');G.s.map='town';G.s.min=H(17.5);G.s.event='sakura';
  const sv=loadSave();
  const s=UI.openScreen('<div class="title"><div class="logo"><span class="l1">PIXEL</span><span class="l2">HIGH</span><span class="l3">さくら · Sakura Days · HD-2D</span></div><div class="tbtns">'+(sv?'<button class="btn big" id="tC">▶ Continuar (Día '+sv.day+')</button>':'')+'<button class="btn big '+(sv?'alt':'')+'" id="tN">✦ Nueva partida</button></div><p class="tsub">Un boceto de Wive · Hecho con píxeles y cariño</p><p class="fshint" id="fsHint">📱 Toca 2 veces para pantalla completa en horizontal</p><p class="tctl">PC: WASD/Flechas · E/Espacio · M menú &nbsp;|&nbsp; Móvil: cruceta + Ⓐ Ⓑ</p></div>','title-s');
  const start=()=>{Sfx.unlock();};
  if(sv)$('tC').onclick=()=>{start();UI.closeScreen();G.s=sv;G.s.daily=G.s.daily||{};G.mode='play';snapCam();UI.say('☀ '+WEEK[weekday()]+', día '+G.s.day+'. ¡Bienvenido de nuevo, '+G.s.name+'!');};
  $('tN').onclick=async()=>{start();if(sv){UI.closeScreen();const c=await UI.ask(null,'¿Empezar de cero? Se borrará la partida guardada.',['Sí, nueva partida','No']);if(c!==0){showTitle();return;}}else UI.closeScreen();
    G.mode='creator';openCreator((n,l)=>startNew(n,l));};
  UI.onAct=()=>{const b=$('tC')||$('tN');b&&b.click();};
}
async function startNew(name,look){
  G.s=newState(name,look);G.s.event='sakura';spawnCoins();G.mode='play';snapCam();
  await run(async()=>{await UI.say(['Abril. La primavera ha llegado a Sakuragaoka, una pequeña ciudad entre el río y las colinas.','Hoy empieza tu segundo año en el Instituto Sakuragaoka. Los cerezos están en flor...',{who:'player',text:'(Bostezo)... ¿Ya es de día? Cinco minutitos más...'},{who:'mama',text:'¡¡{name}!! ¡Baja a desayunar o llegarás tarde el primer día!'},'💡 Muévete con WASD/flechas (o la cruceta). Interactúa con E/Espacio (o Ⓐ). Menú con M (o Ⓑ).']);});
}

// ---------- Bucle ----------
let last=performance.now();
function frame(now){const dt=Math.min(0.05,(now-last)/1000);last=now;
  try{if(G.mode==='play')update(dt);else if(G.s&&G.s.map==='town'){updateParticles(dt);if(G.train<-300&&Math.random()<dt/8)G.train=78*16;if(G.train>-300)G.train-=dt*90;}
    render(dt);hud(dt);}catch(e){console.error(e);}
  requestAnimationFrame(frame);}
$('btnMenu').onclick=()=>{if(G.mode==='play'&&!isBusy())openMenu();};
$('minimap').onclick=()=>{if(G.mode==='play'&&!isBusy()){openMenu();setTimeout(()=>{const b=document.querySelector('.tabs button[data-t=map]');b&&b.click();},0);}};
showTitle();if(!USE_HD2D)prebake();requestAnimationFrame(frame);
