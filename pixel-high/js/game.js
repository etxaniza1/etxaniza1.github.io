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
  return{dir,axisX};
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
  return{name,look,day:1,min:H(6.5),money:1500,energy:100,stats:{estudio:5,fisico:5,encanto:5},friends:{},inv:{onigiri:1},flags:{},map:'bedroom',x:7,y:2,dir:0,hi:0,event:'sol',coins:[],daily:{}};
}
function save(){try{localStorage.setItem(SAVE_KEY,JSON.stringify(G.s));UI.toast('💾 Partida guardada');}catch(e){}}
function loadSave(){try{const s=JSON.parse(localStorage.getItem(SAVE_KEY));return s&&s.look?s:null;}catch(e){return null;}}
function rollEvent(){const wk=weekday()>=5;const L=DAY_EVENTS.filter(e=>!(e.school&&wk));let tot=L.reduce((a,e)=>a+e.w,0),r=Math.random()*tot;for(const e of L){r-=e.w;if(r<=0)return e.id;}return 'sol';}
function spawnCoins(){const m=MAPS.town;G.s.coins=[];let n=0,tries=0;while(n<4&&tries<500){tries++;const x=rnd(1,38),y=rnd(1,34);const t=m.tile(x,y);if(m.solid(x,y)||t==='water')continue;G.s.coins.push([x,y,rnd(1,4)*50]);n++;}}
function eventInfo(){return DAY_EVENTS.find(e=>e.id===G.s.event)||DAY_EVENTS[0];}

// ---------- Mapa y colisiones ----------
function curMap(){return MAPS[G.s.map];}
function npcsHere(){const p=G.s?period():'manana',mp=G.s.map;const out=[];
  for(const n of NPCS){const sc=n.sched.all||n.sched[p];if(sc&&sc[0]===mp)out.push({n,x:sc[1],y:sc[2]});}
  return out;}
function npcAt(x,y){return npcsHere().find(o=>o.x===x&&o.y===y);}
function blocked(x,y){const m=curMap();if(m.solid(x,y))return true;if(npcAt(x,y))return true;return false;}
const NPC_DIR={};

// ---------- Movimiento ----------
function update(dt){
  G.tPlay+=dt;
  const S=G.s;
  if(!isBusy()){addMin(dt/0.45);if(S.min>=H(24))run(passOut);}
  const mv=G.mv;
  if(mv){mv.t+=dt*(mv.run?7:4.6);G.anim+=dt*(mv.run?12:9);if(mv.t>=1){S.x=mv.tx;S.y=mv.ty;G.mv=null;onStep();}}
  if(!G.mv&&!isBusy()){
    const d=Input.dir();
    if(d>=0){S.dir=d;const nx=S.x+DX[d],ny=S.y+DY[d];const w=WARPS[S.map+','+nx+','+ny];
      if(w&&w.cond&&!canEnter(w.cond)){run(()=>closedMsg(w.cond));}
      else if(!blocked(nx,ny))G.mv={fx:S.x,fy:S.y,tx:nx,ty:ny,t:0,run:false};}
  }
  // tren
  if(S.map==='town'){if(G.train<-300&&Math.random()<dt/25)G.train=46*16;if(G.train>-300)G.train-=dt*90;}
  // partículas
  updateParticles(dt);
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
  if(S.map==='town'){const pr=m.props.find(p=>p.x===fx&&p.y===fy&&p.say);if(pr)return{kind:'prop',pr,label:pr.say==='vending'?'Máquina expendedora':pr.say==='bench'?'Sentarse':pr.say==='mailbox'?'Buzón':pr.say==='shrine'?'Santuario':'Leer'};
    const b=m.buildings.find(b=>fx>=b.x&&fx<b.x+b.w&&fy>=b.y&&fy<b.y+b.h);
    if(b&&b.id==='shrine')return{kind:'shrine',label:'Rezar en el santuario'};
    if(b&&b.id.startsWith('n')&&fx===b.door.x&&fy===b.door.y)return{kind:'house',b,label:'Llamar a la puerta'};
    if(fy>=0&&fy<m.h&&fx>=0&&fx<m.w&&m.tile(fx,fy)==='water')return{kind:'river',label:'Contemplar el agua'};
    return null;}
  const lab=TILE_LABEL[ch];if(lab)return{kind:'tile',ch,label:typeof lab==='function'?lab():lab};
  return null;
}
const TILE_LABEL={B:'Cama',K:'Estudiar',P:'Ordenador',Y:'Tele',S:'Estantería',T:'Mesa',f:'Nevera',o:'Fogones',L:'Taquillas',X:'Pizarra',Q:'Tu pupitre',d:'Pupitre',k:'Mesa del profe',C:'Mostrador',V:'Máquina expendedora',A:'Máquina arcade (¥100)',Z:'Máquina de gancho (¥200)',h:'Canasta',M:'Máquina de billetes',H:'Banco',F:'Valla',w:'Ventana',p:'Planta',R:'Barra'};
function interact(){const t=findTarget();if(!t)return;run(()=>doTarget(t));}
async function doTarget(t){
  if(t.kind==='npc')return talkTo(t.o);
  if(t.kind==='prop')return propAct(t.pr);
  if(t.kind==='shrine')return shrine();
  if(t.kind==='house')return UI.say(pick(['Llamas a la puerta de la '+t.b.name+'... No contesta nadie.','Ding-dong. Se oye un perro ladrar. Mejor no insistir.','('+t.b.name+') Un cartel: "No queremos comprar enciclopedias".']));
  if(t.kind==='river'){const p=period();if(p==='tarde'||p==='noche'){if(!G.s.daily.river){G.s.daily.river=1;await UI.say(['Te quedas mirando el reflejo de las luces en el río...','Te sientes como el protagonista de un opening de anime.']);addStat('encanto',1);}else await UI.say('El agua brilla. Precioso.');}else await UI.say('El agua corre tranquila. Ves un pez saltar. ¡Splash!');return;}
  if(t.kind==='tile')return tileAct(t.ch);
}
function needEnergy(n){if(G.s.energy<n){UI.say('Estás demasiado cansado... (Energía baja. Come algo o duerme.)');return false;}return true;}
function addStat(k,v){G.s.stats[k]=Math.min(999,G.s.stats[k]+v);const ic={estudio:'📚 Estudio',fisico:'💪 Físico',encanto:'✨ Encanto'}[k];UI.toast((v>=0?'+':'')+v+' '+ic);Sfx.select();}
function addEnergy(v){G.s.energy=Math.max(0,Math.min(100,G.s.energy+v));}
function hearts(id){return Math.min(10,Math.floor((G.s.friends[id]||0)/5));}
function addFriend(id,v){const before=hearts(id);G.s.friends[id]=Math.min(50,(G.s.friends[id]||0)+v);const n=NPC_BY_ID[id];UI.toast('♥ +'+v+' '+n.name);if(hearts(id)>before){Sfx.heart();UI.toast('💗 ¡'+n.name+' ahora: '+hearts(id)+' corazones!');}}

async function talkTo(o){
  const n=o.n,S=G.s;NPC_DIR[n.id]=[1,0,3,2][S.dir];
  if(n.id==='clerk')return clerk();
  if(n.id==='goro')return ramenShop();
  if(n.cat){await UI.say({who:'neko',text:pick(LINES.neko.any)});if(!S.daily['t_neko']){S.daily['t_neko']=1;addFriend('neko',2);addStat('encanto',1);}return giftFlow(n);}
  const p=period(),L=LINES[n.id]||{any:['...']},h=hearts(n.id);
  let pool=[].concat(L.any||[],L[p]||[],L[p]||[]);if(h>=4&&L.high)pool=pool.concat(L.high,L.high);
  if(!pool.length)pool=['...'];
  // eventos especiales
  if(n.id==='tanaka'&&p==='clases'&&!S.daily.classDone){await UI.say({who:'tanaka',text:'{name}, ¿qué haces de pie? ¡Siéntate en tu pupitre, la clase va a empezar!'});return;}
  if(n.id==='kenta'&&S.event==='examen'&&p==='manana'){await UI.say({who:'kenta',text:'¡¿EXAMEN SORPRESA?! ¡Tío, que no he estudiado nada! Bueno... nunca estudio, pero hoy tampoco.'});}
  else await UI.say({who:n.id,text:pick(pool)});
  if(n.friend&&!S.daily['t_'+n.id]){S.daily['t_'+n.id]=1;addFriend(n.id,1);}
  if(n.id==='yui'&&p==='clubes'&&weekday()<5)await UI.say({who:'yui',text:'¡Mira hacia la canasta y demuéstrame lo que vales, kouhai!'});
  if(n.friend)await giftFlow(n);
}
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
  case 'Y':if(mp==='kitchen'){return UI.say(['📺 Noticias Sakuragaoka: '+eventInfo().txt,pick(['Y ahora, el tiempo: un 90% de probabilidad de que algo interesante pase hoy.','Última hora: un gato ha sido nombrado alcalde honorífico de un pueblo vecino.','Horóscopo: los nacidos en primavera tendrán un encuentro inesperado.'])]);}
    await UI.say(['Enciendes la consola y juegas a "Super Pixel Fighter"...','¡K.O.! Una hora se ha esfumado.']);addMin(60);addEnergy(5);return;
  case 'S':if(mp==='konbini')return openShop('🏪 Konbini 7-Sakura',['onigiri','melonpan','te','leche','chocolate','manga'],S.event==='oferta'?0.5:1);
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
  case 'Z':return crane();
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
  const s=UI.openScreen('<div class="panel menu"><div class="tabs"><button data-t="est">Estado</button><button data-t="ami">Amigos</button><button data-t="moc">Mochila</button><button data-t="map">Mapa</button><button data-t="opt">Opciones</button></div><div id="mBody"></div><button class="btn" id="mX">Cerrar</button></div>','dim');
  const show=t=>{s.querySelectorAll('.tabs button').forEach(b=>b.classList.toggle('on',b.dataset.t===t));const B=$('mBody');const S=G.s;
    if(t==='est'){B.innerHTML='<div class="stat"><canvas id="mP" width="64" height="104"></canvas><div><h3>'+S.name+'</h3><p>2º curso · Clase 2-B</p><p>'+WEEK[weekday()]+', día '+S.day+' · '+clock()+'</p><p>¥ '+S.money+' · ⚡ '+Math.round(S.energy)+'/100</p></div></div>'+
      ['estudio','fisico','encanto'].map(k=>{const v=S.stats[k];return '<div class="bar"><span>'+{estudio:'📚 Estudio',fisico:'💪 Físico',encanto:'✨ Encanto'}[k]+'</span><i><b style="width:'+Math.min(100,v)+'%"></b></i><em>'+v+'</em></div>';}).join('')+'<p class="hint">Evento de hoy: '+eventInfo().txt+'</p>';
      const c=$('mP').getContext('2d');c.imageSmoothingEnabled=false;c.drawImage(charSprite(S.look,0,0),0,0,16,26,0,0,64,104);}
    if(t==='ami'){B.innerHTML=NPCS.filter(n=>n.friend).map(n=>{const h=hearts(n.id);return '<div class="frow"><canvas data-n="'+n.id+'" width="32" height="32"></canvas><div><b>'+n.name+'</b><small>'+n.role+'</small><span class="hearts">'+'♥'.repeat(h)+'<s>'+'♥'.repeat(10-h)+'</s></span></div></div>';}).join('');
      B.querySelectorAll('canvas[data-n]').forEach(c=>{const n=NPC_BY_ID[c.dataset.n];drawPortrait(c,n.look,n.cat);});}
    if(t==='moc'){const ks=Object.keys(S.inv).filter(k=>S.inv[k]>0);B.innerHTML=ks.length?'':'<p class="hint">La mochila está vacía. ¡Pásate por la konbini!</p>';
      ks.forEach(k=>{const it=ITEMS[k];const r=document.createElement('div');r.className='srow';r.innerHTML='<div><b>'+it.n+' x'+S.inv[k]+'</b><small>'+it.d+'</small></div>'+(k==='peluche'?'':'<button class="btn sm">'+(k==='manga'?'Leer':'Comer')+'</button>');
        const b=r.querySelector('button');if(b)b.onclick=()=>{S.inv[k]--;if(k==='manga'){addStat('encanto',1);UI.toast('📖 "¡No subestimes el poder de la amistad!"');}else{addEnergy(it.e);UI.toast('⚡ +'+it.e+' energía');}show('moc');};B.appendChild(r);});}
    if(t==='map'){B.innerHTML='<div class="mapwrap"><canvas id="mMap"></canvas></div><p class="hint">'+(S.map==='town'?'● Tú estás aquí':'Estás en: '+curMap().name)+'</p>';const cv=$('mMap');drawTownMap(cv,14,true);
      if(S.map==='town'){const x=cv.getContext('2d');x.fillStyle='#fff';x.fillRect(S.x*14-3,S.y*14-3,20,20);x.fillStyle='#ff3a6a';x.fillRect(S.x*14,S.y*14,14,14);}}
    if(t==='opt'){B.innerHTML='<div class="optl"><button class="btn" id="oS">💾 Guardar partida</button><button class="btn alt" id="oM">'+(Sfx.muted?'🔇 Sonido: NO':'🔊 Sonido: SÍ')+'</button><button class="btn alt" id="oC">✂ Cambiar de look (peluquería en casa)</button><button class="btn alt" id="oT">🏠 Volver al título</button></div><p class="hint">Controles: WASD/Flechas para moverse · E/Espacio para interactuar · M/Esc para el menú.</p>';
      $('oS').onclick=()=>save();$('oM').onclick=()=>{Sfx.toggleMute();show('opt');};
      $('oC').onclick=()=>{UI.closeScreen();G.mode='creator';openCreator((n,l)=>{G.s.name=n;G.s.look=l;G.mode='play';});};
      $('oT').onclick=()=>{UI.closeScreen();showTitle();};}
  };
  s.querySelectorAll('.tabs button').forEach(b=>b.onclick=()=>{Sfx.blip();show(b.dataset.t);});
  const close=()=>UI.closeScreen();$('mX').onclick=close;UI.onBack=close;show('est');
}

// ---------- Render ----------
const cv=$('game'),ctx=cv.getContext('2d');let view=mkCanvas(10,10),vx=view.getContext('2d'),Z=3,VW=10,VH=10;
function resize(){const dpr=Math.min(2,window.devicePixelRatio||1);cv.width=Math.floor(innerWidth*dpr);cv.height=Math.floor(innerHeight*dpr);
  Z=Math.max(2,Math.round(Math.min(cv.width/205,cv.height/175)));VW=Math.ceil(cv.width/Z);VH=Math.ceil(cv.height/Z);view.width=VW;view.height=VH;vx=view.getContext('2d');}
window.addEventListener('resize',resize);resize();
function playerPx(){const S=G.s,mv=G.mv;if(mv){return[(mv.fx+(mv.tx-mv.fx)*mv.t)*16,(mv.fy+(mv.ty-mv.fy)*mv.t)*16];}return[S.x*16,S.y*16];}
function camTarget(){const m=curMap(),[px,py]=playerPx();let cx=px+8-VW/2,cy=py+8-VH/2+(UI.dialogOpen?VH*0.12:0);
  const mw=m.w*16,mh=m.h*16;cx=mw<VW?(mw-VW)/2:Math.max(0,Math.min(mw-VW,cx));cy=mh<VH?(mh-VH)/2+(UI.dialogOpen?Math.min(VH*0.22,Math.max(0,py+30-(mh-VH)/2-VH*0.5)):0):Math.max(0,Math.min(mh-VH,cy));return[cx,cy];}
function snapCam(){const[a,b]=camTarget();G.camX=a;G.camY=b;}
const TINT=[[0,20,30,90,0.55],[H(5.5),30,40,100,0.5],[H(6.5),255,190,140,0.18],[H(8),255,255,255,0],[H(15.5),255,255,255,0],[H(17),255,170,80,0.18],[H(18.3),255,110,70,0.3],[H(19.3),90,60,160,0.38],[H(20.5),20,30,90,0.55],[H(24),20,30,90,0.55]];
function tintAt(m){for(let i=0;i<TINT.length-1;i++){const a=TINT[i],b=TINT[i+1];if(m>=a[0]&&m<=b[0]){const k=(m-a[0])/((b[0]-a[0])||1);return[0,1,2,3].map(j=>a[j+1]+(b[j+1]-a[j+1])*k);}}return[0,0,0,0];}
function render(dt){
  const S=G.s;if(!S){ctx.fillStyle='#ffd6e4';ctx.fillRect(0,0,cv.width,cv.height);return;}
  const m=curMap(),t=performance.now();
  const[tx,ty]=camTarget();const k=G.mode==='play'?Math.min(1,dt*8):1;G.camX+=(tx-G.camX)*k;G.camY+=(ty-G.camY)*k;
  if(G.mode==='title'){G.camX=(Math.sin(t/9000)*0.5+0.5)*(m.w*16-VW);G.camY=Math.max(0,Math.min(m.h*16-VH,200+Math.sin(t/7000)*120));}
  const cx=Math.round(G.camX),cy=Math.round(G.camY);
  vx.imageSmoothingEnabled=false;vx.fillStyle=m.dark?'#140c24':'#1a1a2a';vx.fillRect(0,0,VW,VH);
  const x0=Math.max(0,Math.floor(cx/16)),y0=Math.max(0,Math.floor(cy/16)),x1=Math.min(m.w-1,Math.floor((cx+VW)/16)),y1=Math.min(m.h-1,Math.floor((cy+VH)/16));
  const night=S.min>=H(19)||S.min<H(6);G.lights=[];
  const wf=Math.floor(t/600)%2;
  for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++){const px=i*16-cx,py=j*16-cy;
    if(m.id==='town'){const tn=m.tile(i,j);vx.drawImage(getTile(tn,tn==='water'?(i+j+wf)%4:Math.floor(hash(i,j,7)*4)),px,py);}
    else{const ch=m.ch(i,j);const v=Math.floor(hash(i,j,3)*4);
      if(ch==='#'||ch==='w'||ch==='X'||ch==='h'||(ch==='D'&&j===0)){const face=ch!=='#'||j===0;vx.drawImage(furnTile(ch,{top:face,v},m),px,py);}
      else{vx.drawImage(getTile(m.floor,v),px,py);if(ch!=='.'&&ch!==','&&ch!=='g'&&ch!=='r'&&ch!=='c'&&ch!=='_'){
        const part={v,first:ch==='B'&&m.ch(i,j-1)!=='B',edge:ch==='D'&&(i===0||i===m.w-1),top:false};
        if(ch==='c')continue;vx.drawImage(furnTile(ch,part,m),px,py);}
        else if(ch==='c')vx.drawImage(getTile('carpet',v),px,py);}
    }}
  // objetos ordenados por Y
  const dr=[];
  if(m.id==='town'){
    m.buildings.forEach(b=>{if((b.x+b.w)*16<cx-8||b.x*16>cx+VW+8||(b.y+b.h)*16<cy||b.y*16>cy+VH+40)return;dr.push([(b.y+b.h)*16,()=>drawBuilding(vx,b,b.x*16-cx,b.y*16-cy,night,t,G.lights)]);});
    m.props.forEach(p=>{if(p.x*16<cx-40||p.x*16>cx+VW+40||p.y*16<cy-16||p.y*16>cy+VH+48)return;dr.push([(p.y+1)*16-1,()=>drawProp(vx,p,p.x*16-cx,p.y*16-cy,night,t,G.lights)]);});
    S.coins.forEach(c=>{dr.push([c[1]*16+2,()=>{const px=c[0]*16-cx,py=c[1]*16-cy,b=Math.sin(t/200+c[0])*2;R(vx,'#ffd84a',px+5,py+5+b,6,6);R(vx,'#fff6b0',px+6,py+6+b,2,2);if(Math.floor(t/300+c[1])%3===0)R(vx,'#ffffff',px+12,py+2,1,3);}]);});
    if(G.train>-300)dr.push([30*16,()=>{vx.save();vx.beginPath();vx.rect(22*16-cx,0,18*16,VH);vx.clip();drawTrain(vx,G.train-cx,28*16-cy+4,t);vx.restore();}]);
  }
  npcsHere().forEach(o=>{const n=o.n,px=o.x*16-cx,py=o.y*16-cy;const d=NPC_DIR[n.id]||0;
    dr.push([o.y*16+15,()=>{R(vx,'rgba(0,0,0,0.2)',px+3,py+13,10,3);if(n.cat)drawCat(vx,px,py,Math.floor(t/400),d);else{const bob=Math.floor(t/500+o.x)%2;vx.drawImage(charSprite(n.look,d,0),px,py-10+(bob&&d===0?0:0));}}]);});
  if(G.mode!=='title'&&S.look){const[ppx,ppy]=playerPx();const fr=G.mv?Math.floor(G.anim)%4:0;dr.push([ppy+15.5,()=>{const px=Math.round(ppx-cx),py=Math.round(ppy-cy);R(vx,'rgba(0,0,0,0.22)',px+3,py+13,10,3);vx.drawImage(charSprite(S.look,S.dir,fr),px,py-10);}]);}
  dr.sort((a,b)=>a[0]-b[0]).forEach(d=>d[1]());
  // indicador de interacción
  if(G.mode==='play'&&!isBusy()){const tg=findTarget();if(tg){const[fx,fy]=frontTile();const b=Math.sin(t/150)*1.5;R(vx,'#ffffff',fx*16-cx+6,fy*16-cy-6+b,4,4);R(vx,'#ff4f8a',fx*16-cx+7,fy*16-cy-5+b,2,2);}}
  drawParticles(cx,cy);
  // luz
  const tn=tintAt(S.min);let a=tn[3];if(!m.outdoor)a*=0.35;
  if(S.event==='lluvia'&&m.outdoor)a=Math.max(a,0.22);
  if(a>0.01){vx.fillStyle='rgba('+(tn[0]|0)+','+(tn[1]|0)+','+(tn[2]|0)+','+a.toFixed(3)+')';if(S.event==='lluvia'&&m.outdoor&&tn[3]<0.2)vx.fillStyle='rgba(70,80,110,'+a+')';vx.fillRect(0,0,VW,VH);}
  if(m.dark){vx.fillStyle='rgba(30,10,60,0.25)';vx.fillRect(0,0,VW,VH);G.lights.push([VW/2,VH/2,0]);}
  if((night&&m.outdoor)||m.dark){vx.globalCompositeOperation='lighter';G.lights.forEach(l=>{if(!l[2])return;const gr=vx.createRadialGradient(l[0],l[1],0,l[0],l[1],l[2]);gr.addColorStop(0,'rgba(255,210,120,0.35)');gr.addColorStop(1,'rgba(255,210,120,0)');vx.fillStyle=gr;vx.fillRect(l[0]-l[2],l[1]-l[2],l[2]*2,l[2]*2);});vx.globalCompositeOperation='source-over';}
  ctx.imageSmoothingEnabled=false;ctx.drawImage(view,0,0,VW*Z,VH*Z);
}
const FurnCache={};
function furnTile(ch,part,m){part.map=m.id;const key=ch+'|'+(part.top?1:0)+(part.first?1:0)+(part.edge?1:0)+'|'+part.v+'|'+m.id;let c=FurnCache[key];
  if(!c){c=mkCanvas(16,16);const x=c.getContext('2d');if(!(ch==='#'||ch==='w'||ch==='X'||ch==='h'||(ch==='D'&&part.top)))x.drawImage(getTile(m.floor,part.v),0,0);drawFurn(x,ch,part,m.wall);FurnCache[key]=c;}return c;}
// partículas: pétalos y lluvia
function updateParticles(dt){
  const S=G.s,m=curMap();if(!m.outdoor){G.parts.length=0;return;}
  const rate=S.event==='sakura'?14:S.event==='lluvia'?90:4;
  if(Math.random()<rate*dt*2&&G.parts.length<220){const rain=S.event==='lluvia';
    G.parts.push({x:G.camX+Math.random()*(VW+60)-30,y:G.camY-10+(rain?Math.random()*VH*0.3:0),vx:rain?-30:12+Math.random()*12,vy:rain?220:14+Math.random()*12,ph:Math.random()*6,rain,life:rain?1.5:8});}
  G.parts.forEach(p=>{p.life-=dt;p.ph+=dt*3;p.x+=(p.vx+(p.rain?0:Math.sin(p.ph)*10))*dt;p.y+=p.vy*dt;});
  G.parts=G.parts.filter(p=>p.life>0&&p.y<G.camY+VH+20);
}
function drawParticles(cx,cy){G.parts.forEach(p=>{const x=p.x-cx,y=p.y-cy;if(p.rain){R(vx,'rgba(180,210,255,0.6)',x,y,1,5);}else{R(vx,Math.sin(p.ph)>0?'#ffc4d8':'#ff9fc0',x,y,2,Math.sin(p.ph*2)>0?2:1);}});}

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
  const mm=$('minimap');if(S.map==='town'){mm.classList.remove('hidden');miniT-=dt;if(miniT<=0){miniT=0.25;if(!mini){mini=mkCanvas(1,1);drawTownMap(mini,3,false);}const x=mm.getContext('2d');mm.width=mini.width;mm.height=mini.height;x.drawImage(mini,0,0);x.fillStyle='#fff';x.fillRect(S.x*3-2,S.y*3-2,7,7);x.fillStyle='#ff3a6a';x.fillRect(S.x*3-1,S.y*3-1,5,5);}}else mm.classList.add('hidden');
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
  const s=UI.openScreen('<div class="title"><div class="logo"><span class="l1">PIXEL</span><span class="l2">HIGH</span><span class="l3">さくら · Sakura Days</span></div><div class="tbtns">'+(sv?'<button class="btn big" id="tC">▶ Continuar (Día '+sv.day+')</button>':'')+'<button class="btn big '+(sv?'alt':'')+'" id="tN">✦ Nueva partida</button></div><p class="tsub">Un boceto de Wive · Hecho con píxeles y cariño</p><p class="tctl">PC: WASD/Flechas · E/Espacio · M menú &nbsp;|&nbsp; Móvil: cruceta + Ⓐ Ⓑ</p></div>','title-s');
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
  try{if(G.mode==='play')update(dt);else if(G.s&&G.s.map==='town'){updateParticles(dt);if(G.train<-300&&Math.random()<dt/8)G.train=46*16;if(G.train>-300)G.train-=dt*90;}
    render(dt);hud(dt);}catch(e){console.error(e);}
  requestAnimationFrame(frame);}
$('btnMenu').onclick=()=>{if(G.mode==='play'&&!isBusy())openMenu();};
$('minimap').onclick=()=>{if(G.mode==='play'&&!isBusy()){openMenu();setTimeout(()=>{const b=document.querySelector('.tabs button[data-t=map]');b&&b.click();},0);}};
showTitle();requestAnimationFrame(frame);
