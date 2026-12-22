'use strict';
let blocks=[];
const sat=(x,a,b)=>Math.max(a,Math.min(x,b));
let start=[86,56];
// World coordinates remain logical 768×432; the render surface is twice as dense.
const RENDER_SCALE=2;
// El ancho logico se adapta a la pantalla: el juego ocupa todo el movil, sin franjas.
const VIEW={w:768};function fitView(){const a=Math.max(innerWidth,innerHeight),b=Math.min(innerWidth,innerHeight)||1;VIEW.w=Math.max(640,Math.min(1000,Math.round(432*a/b/2)*2))}fitView();
// Un resplandor por color, reutilizado y escalado en lugar de crear un degradado por fotograma.
const haloCache=new Map();
function haloSprite(color){
 let s=haloCache.get(color);if(s)return s;s=document.createElement('canvas');s.width=s.height=128;
 const c=s.getContext('2d'),g=c.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,color);g.addColorStop(1,color+'00');c.fillStyle=g;c.fillRect(0,0,128,128);haloCache.set(color,s);return s
}
class Noche extends Phaser.Scene{
 constructor(){super('Noche')}
 preload(){this.load.image('zen-casual-v5',asset('zen-atlas'));MotionNPC.preload(this);TrioCasual.preload(this);}
 create(){
  release();this.placeName=null;this.path=[];this.goal=null;this.seat=null;this.turn=0;this.flip=false;this.travel=0;this.plan=false;this.hits=[];
  this.inside=false;const [x,y]=start;this.player={x,y};
  if(!this.cast)this.setup();
  if(record.area==='arena')record.area='centro';this.via(this.worlds[record.area]?record.area:'zen',...(this.started?start:[]));this.started=true;

  if(!this.textures.exists('pantalla'))this.textures.createCanvas('pantalla',VIEW.w*RENDER_SCALE,432*RENDER_SCALE);
  this.c=this.textures.get('pantalla').context;this.c.imageSmoothingEnabled=false;this.c.setTransform(RENDER_SCALE,0,0,RENDER_SCALE,0,0);
  this.screenImage=this.add.image(0,0,'pantalla').setOrigin(0);
  const resize=()=>{const w=VIEW.w;fitView();if(w===VIEW.w)return;const t=this.textures.get('pantalla');t.setSize(VIEW.w*RENDER_SCALE,432*RENDER_SCALE);this.c.imageSmoothingEnabled=false;this.c.setTransform(RENDER_SCALE,0,0,RENDER_SCALE,0,0);this.vignette=this.extVig=null;this.screenImage.setFrame(t.firstFrame);this.scale.setGameSize(VIEW.w*RENDER_SCALE,432*RENDER_SCALE);this.cameras.main.setSize(VIEW.w*RENDER_SCALE,432*RENDER_SCALE)};
  const refit=()=>{clearTimeout(this.fitTimer);this.fitTimer=setTimeout(resize,120)};addEventListener('resize',refit);addEventListener('orientationchange',refit);document.addEventListener('fullscreenchange',refit);visualViewport?.addEventListener('resize',refit);
  // Algunos moviles cambian de tamaño sin avisar (barra del navegador, giro): se comprueba cada segundo.
  clearInterval(this.fitClock);this.fitClock=setInterval(()=>{const c=this.game.canvas.getBoundingClientRect(),q=el('scene').getBoundingClientRect(),w=VIEW.w;fitView();const n=VIEW.w;VIEW.w=w;if(n!==w)resize();else if(innerWidth>innerHeight&&(Math.abs(c.width-Math.min(q.width,q.height*w/432))>3))this.scale.refresh()},1000);
  this.keys=this.input.keyboard.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT,SHIFT');this.running=false;el('run').onclick=()=>{this.running=!this.running;el('run').setAttribute('aria-pressed',String(this.running))};
  this.input.keyboard.on('keydown',e=>{if(!e.repeat&&['KeyE','Space'].includes(e.code)){e.preventDefault();this.use()}});

  el('use').onclick=()=>this.use();
  this.input.on('pointerdown',p=>{
    if(this.blocked||this.dialog||Modos.activo)return;
    if(this.seat||this.challenge){this.use();return}
    const px=p.x/RENDER_SCALE,py=p.y/RENDER_SCALE;
    const q=this.hits.slice().reverse().find(a=>px>=a.x&&px<=a.r&&py>=a.y&&py<=a.b);
    if(q)return this.walk(q.to.x,q.to.y,q.to);
    if(this.roomPlan){const at=FloorPlan.unproject(this,px,py);if(at)return this.walk(...at);return}
    this.walk(...(this.hd()?Mundo3D.unproject(px,py):Exterior.unproject(this,px,py)))
  });
  this.cameras.main.fadeIn(200,9,13,39);
  this.challenge=null;
  this.ui=new Interface(this);
 } 
 say(s){el('msg').textContent=s;this.timer?.remove();this.timer=this.time.delayedCall(3200,()=>el('msg').textContent='')}
 hd(z=this.zone){return Mundo3D.on(z)}
 free(x,y){return this.freeAt(this.zone,x,y)&&!(this.ext&&(this.hd()?Mundo3D.blocked(this.zone,x,y):Exterior.blocked(this,x,y)))}
 freeAt(z,x,y){
  const w=this.worlds[z];if(!w)return false;
  if(w.plan)return FloorPlan.free(this,z,x,y);
  return this.hd(z)?Mundo3D.free(z,x,y):Exterior.free(z,x,y)
 }
 walk(x,y,target){
  if(target){x=target.ux??x;y=target.uy??y}
  const first={...this.player},q=[first],seen=new Set([Math.round(first.x)+4096*Math.round(first.y)]);this.path=[];this.goal=null;
  if(this.roomPlan){x=sat(x,this.roomPlan.x0,this.roomPlan.x1);y=sat(y,this.roomPlan.y0,this.roomPlan.y1)}else{const bounds=limites[this.zone]||[-403,403,-180,185];x=sat(x,bounds[0],bounds[1]);y=sat(y,bounds[2],bounds[3])}
  const room=target&&this.roomPlan&&(target.room||FloorPlan.roomAt(this.roomPlan,target.x,target.y)?.id);
  let best=first,min=Infinity;
  for(let j=0;j<q.length;j++){
   let n=q[j],d=Math.hypot(n.x-x,n.y-y);
   const eligible=!room||FloorPlan.roomAt(this.roomPlan,n.x,n.y)?.id===room;
   if(eligible&&d<min){min=d;best=n}
   if(eligible&&d<(target?target.k==='bench'?23:target.skin?27:19:9))break;
   for(let [u,v] of [[0,12],[0,-12],[12,0],[-12,0]]){
    const a=n.x+u,b=n.y+v,key=Math.round(a)+4096*Math.round(b);
    if(!seen.has(key)&&this.free(a,b)){seen.add(key);q.push({x:a,y:b,prev:n})}
   }
  }
  while(best.prev){this.path.push(best);best=best.prev}
  if(target&&min<43)this.goal=target;else if(target)this.say('No hay paso libre hasta '+(target.label||'el objeto'))
 }
 close(){const h=this.player,far=a=>Math.hypot((a.ux??a.x)-h.x,(a.uy??a.y)-h.y);let best,min=Infinity;for(const a of this.actions){if(this.roomPlan&&a.room&&a.room!==this.zone)continue;const d=far(a);if(d<(a.k==='bench'?52:this.roomPlan?44:43)&&d<min){best=a;min=d}}return best}
 use(a=this.close()){
  if(this.blocked||Modos.activo)return;
  if(this.dialog){if(el('dialog').classList.contains('typing')){this.ui.finishType();return}if(el('choices').children.length===1)el('choices').firstChild.click();return}

  if(this.challenge)return this.finish();
  this.goal=null;this.path=[];release();
  if(this.seat){this.player=this.seat;this.seat=null;return}
  if(!a)return;
  if(this.roomPlan&&a.room&&a.room!==this.zone)return;
  if(this.roomPlan&&a.k==='exit')return this.salir(true);
  if(this.roomPlan&&a.lift)return World161.lift(this);
  if(this.roomPlan&&a.k==='door'&&a.to){const pos=FloorPlan.arrival(a.to,this.zone);return this.via(a.to,...(pos||[]))}
  if(this.roomPlan&&a.k==='coffee'){a={...a,k:'table'}}
  if(a.k==="tower"){record.returnTo={zone:this.zone,x:a.x,y:a.y+12,dest:"torre"};record.tower=a.house.sign;this.via("torre");return}
  if(FloorPlan.seats.includes(a.k)){const s=FloorPlan.seat(a,this.player.x);if(this.things.some(b=>b.skin&&Math.hypot(b.x-s.x,b.y-s.y)<14)){this.say('Ese sitio está ocupado');return}this.seat=this.player;this.player={x:s.x,y:s.y};this.turn=s.turn;this.flip=s.flip;this.lift=s.lift;return}
  if(a.k==='animal')return Fauna.acaricia(this,a);if(a.k==='arena')return Arena.abre(this);if(a.k==='garaje')return Carreras.abre(this);
  if(a.dice){this.say(a.dice);return}
  if(!this.roomPlan&&a.house?.sign){const s=a.house.sign,t=s.charAt(0)+s.slice(1).toLowerCase();if(a.k==='cafe'&&!['HORNO','LUMEN'].includes(s))zonasTitulo.cafe=t;if(a.k==='mika')zonasTitulo.mika=s==='SUPER'?'Supermercado':'Mika 24/7';if(a.k==='club')zonasTitulo.club=s==='MÚSICA'?'Club de música':t}
  if(a.label&&contacts[a.label])bond(a.label,'visit');
  if(this.zone==='comedor'&&['stand','table'].includes(a.k)){if(this.story(a))return}if(interact(this,a)||this.story(a))return;
  if(a.k==='exit')return this.salir();

  if(this.special(a))return;
  if(a.k==='fuente'){this.say('Zen lanza una moneda y pide un deseo');return}
  this.say(a.k==='casa'?'Aquí vive un vecino. Está cerrado':a.label||'')
 }
 update(t,dt){
  if(this.blocked)return;
  this.t=t;if(Modos.activo){this.ui?.hud();Modos.update(this,dt);if(Modos.activo&&!this.blocked){if(this.ext)Mundo3D.traffic(this,Math.min(dt,60));this.draw(dt)}return}
  if(!this.dialog&&!this.challenge)record.time=Math.min(1439,record.time+Math.min(dt,100)/2500);
  this.syncRoutines();
  this.ui?.hud();
  const h=this.player;
  if(!this.plan&&!this.dialog)this.patrol(dt);
  if(!this.seat&&!this.plan&&!this.challenge&&!this.dialog){
   const key=this.keys,down=(a,b)=>+(key[a].isDown||key[b].isDown);
   let dx=down('D','RIGHT')-down('A','LEFT')+stick[0],dy=down('S','DOWN')-down('W','UP')+stick[1];
   const {x,y}=h;let speed=(this.roomPlan?.112:.184)*Math.min(dt,45)/Math.max(1,Math.hypot(dx,dy));if((this.running||key.SHIFT.isDown)&&(dx||dy||this.path.length))speed*=1.53;
   if(dx||dy){this.path=[];this.goal=null}
   else if(this.path.length){
    const n=this.path.at(-1),d=Math.hypot(x-n.x,y-n.y);
    dx=(n.x-x)/(d||1);dy=(n.y-y)/(d||1);speed=Math.min(speed,d);if(d===speed)this.path.pop()
   }else if(this.goal){this.use(this.goal);return}
   if(dx||dy){this.turn=Math.abs(dx)>Math.abs(dy)?1:dy>0?0:2;this.flip=dx<0&&this.turn===1}
   const steps=Math.max(1,Math.ceil(speed/5));for(let j=0;j<steps;j++){if(this.free(h.x+dx*speed/steps,h.y))h.x+=dx*speed/steps;if(this.free(h.x,h.y+dy*speed/steps))h.y+=dy*speed/steps}
   const d=Math.hypot(h.x-x,h.y-y);this.travel+=d;this.walking=d>.01;
  }else this.walking=false;
  if(this.roomPlan){const rr=FloorPlan.roomAt(this.roomPlan,h.x,h.y);if(rr&&rr.id!==this.zone){this.zone=rr.id;record.area=rr.id;save()}this.floorView=FloorPlan.view(this)}
  this.cam=h.y<35?h.y-35:h.y>125?h.y-125:0;
  const a=this.close(),label=this.challenge?(this.challenge==='rod'?'Recoger':'Tirar'):this.plan?'Cerrar':this.seat?'Levantarse':a?.label||'';
  if(this.useLabel!==label){this.useLabel=label;this.ui?.action(label,this.challenge?'aim':this.seat?'up':a)}
  const place=zonasTitulo[this.zone];
  if(this.placeName!==place){this.placeName=place;this.ui?.place(place)}
  if(this.ext){if(this.hd())Mundo3D.traffic(this,Math.min(dt,60));else Exterior.traffic(this,Math.min(dt,60))}
  this.draw(dt)
 }
 project(x,y){
  if(this.roomPlan)return FloorPlan.project(this,x,y);
  return this.hd()?Mundo3D.project(x,y):Exterior.project(this,x,y)
 }
 halo(x,y,r,color,strength){
  if(x+r<0||x-r>VIEW.w||y+r<0||y-r>432)return;const c=this.c;
  c.save();c.globalAlpha*=strength;c.globalCompositeOperation='lighter';c.imageSmoothingEnabled=true;c.drawImage(haloSprite(color),x-r,y-r,2*r,2*r);c.restore()
 }
 person(a,x,y,k){
  if(a.skin)k*=elenco[a.label]?.size||({Mara:1.10,Nara:.88}[a.label]||1);
  const c=this.c,hero=a===this.player,dir=hero?this.turn:(a.facing??0);
  // Zen usa exclusivamente el atlas casual V5, sin cambios de vestuario por horario.
  if(hero){
   const facing=dir===1?(this.flip?3:1):dir===2?2:0;
   const row=this.seat?(dir===2?2:dir===1?facing:4):this.walking?facing:facing===0?4:facing;
   const frame=this.seat?(dir===2?2:dir===1?3:Math.floor(this.t/170)%8):this.walking?Math.floor(this.travel/23.2)%8:facing===0?Math.floor(this.t/170)%8:facing===2?2:3;
   const sprite=this.textures.get('zen-casual-v5').getSourceImage(),w=Math.round(k*43),h=Math.round(k*69);
   const left=-Math.round(w/2);
   if(this.seat&&this.roomPlan)y-=this.lift||0;
   c.save();c.translate(x,y);
   c.fillStyle=this.seat?'#0000':'#090c2094';c.beginPath();c.ellipse(0,0,15*k,4*k,0,0,7);c.fill();
   if(this.seat){
    // Reutilizar la ropa y el rostro del reposo frontal al sentarse.
    const top=-Math.round(h*.78),torso=Math.round(h*168/256),legs=-top-torso;
    c.drawImage(sprite,frame*160,row*256,160,168,left,top,w,torso);
    c.drawImage(sprite,frame*160,row*256+168,160,74,left,top+torso,w,legs);
   }else c.drawImage(sprite,frame*160,row*256,160,256,left,-Math.round(h*242/256),w,h);
   c.restore();return;
  }
  const motion=this.motionCast?.[a.label];
  const w=Math.round(k*42),h=Math.round(k*69);
  if(a.sit&&motion){a.animPhase=motion.phase;const f=TrioCasual.frame({...a,walk:false},this.t),top=-Math.round(h*.8),torso=Math.round(h*.64);c.save();c.translate(x,y);if(f.mirror)c.scale(-1,1);c.drawImage(motion.source,f.frame*96,motion.offset+f.row*160,96,102,-(w>>1),top,w,torso);c.drawImage(motion.source,f.frame*96,motion.offset+f.row*160+102,96,58,-(w>>1),top+torso,w,-top-torso);c.restore();return}
  c.save();c.translate(x,y);
  c.fillStyle='#090c2094';c.beginPath();c.ellipse(0,0,15*k,4*k,0,0,7);c.fill();
  if(motion){
   a.animPhase=motion.phase;const f=TrioCasual.frame(a,this.t);
   if(f.mirror)c.scale(-1,1);
   c.drawImage(motion.source,f.frame*96,motion.offset+f.row*160,96,160,-(w>>1),-h,w,h+2);
  }else{
   return c.restore();
  }
  c.restore()
 }
 draw(dt){
  const main=this.c;if(!this.hd())Mundo3D.leave();
  if(this.roomPlan)FloorPlan.draw(this);else if(this.hd())Mundo3D.draw(this,dt);else Exterior.draw(this,dt);
  this.shot();if(this.challenge)this.meter();this.c=main
 }
 setup(){
  this.atlas=atlas();this.cast={};this.worlds={};this.things=[];this.actions=[];this.props={};Exterior.install(this);Mundo3D.install(this);
  const wardrobes=MotionNPC.assemble(this);TrioCasual.attach(this,wardrobes);this.cast=wardrobes.cast;this.schoolCast=wardrobes.cast;this.motionCast=wardrobes.motion;
  for(const p of FloorPlan.plans)this.worlds[p.id]={blocks:[],things:[],actions:[]};
  const add=(z,x,y,k,label,more={})=>{const a=this.worlds[z],p={x,y,k,label,...more};a.things.push(p);if(label)a.actions.push(p)};
  const who=(z,name,x,y,stride=0)=>add(z,x,y,'npc',name,{skin:true,home:x,stride,distance:0,sign:1,pause:400+name.charCodeAt(0)%5*180});
  who('centro','Vega',-212,40,54);
  who('gym','Jade',-8,4,69);
  who('playa','Coral',111,32,74);
  who('parque','Sora',112,58,64);
  who('instituto','Alba',-195,54,64);
  who('instituto','Iris',196,54,64);
  who('instituto','Noa',365,147,50);
  // Nuevos habitantes; recorren rutas cortas en zonas distintas del barrio.
  who('instituto','Ren',-570,111,42);
  who('biblioteca','Kaito',0,108,62);
  who('gym','Bruno',180,-21,56);
  who('arcade','Iker',174,115,55);
  who('cafe','Ada',-23,80,54);
  who('playa','Leire',-286,85,54);
  who('vestibulo','Hana',-75,72,48);
  who('afueras','Nami',-210,77,58);
  // Segundo grupo: nuevos rostros, conversaciones y rutas de paseo.
  who('centro','Darío',270,45,58);
  who('parque','Elian',-168,70,50);
  who('mika','Tao',-20,75,60);
  who('club','Luan',0,104,62);
  who('instituto','Celia',570,109,48);
  who('horno','Yuna',-35,55,50);
  who('playa','Asha',500,60,62);
  who('cine','Mina',0,40,58);
  who('cocina','Mara',-262,62,20);who('casa','Nara',72,52,24);
  TrioCasual.spawn(who);
  FloorPlan.install(this);
  this.roster={};this.routines={};
  for(const [z,w] of Object.entries(this.worlds))for(const a of w.things)if(a.skin)this.roster[a.label]={actor:a,base:z,x:a.home,y:a.y,stride:a.stride};
  this.syncRoutines(true);
 }
 refreshPeople(){
  if(!this.zone)return;const w=this.worlds[this.zone];this.things=w.plan?FloorPlan.objects(this,w.plan,"things"):w.things.filter(a=>!a.found);this.actions=w.plan?FloorPlan.objects(this,w.plan,"actions"):w.actions.filter(a=>!a.found);
 }
 findRoutineSpot(z,n,r){
  const w=this.worlds[z];if(w.plan)return FloorPlan.npcSpot(this,z,n,r);const safe=(x,y,stride)=>{for(let q=x-stride;q<=x+stride;q+=4)if(!this.freeAt(z,q,y))return false;return !w.things.some(a=>a.skin&&a.label!==n&&Math.abs(a.y-y)<40&&Math.abs(a.home-x)<stride+(a.stride||0)+35)};
  if(z===r.base&&safe(r.x,r.y,r.stride))return [r.x,r.y,r.stride];
  const indoor=!!w.wall;let xs=indoor?[-330,-250,-170,-85,0,85,170,250,330]:z==='centro'?[-2960,-2670,-2120,-1550,-900,-500,-235,0,235,500,900,1750,2220,2700,2990]:z==='playa'?[-1900,-1600,-1200,-810,-470,-220,0,240,480,810,1200,1690,1950]:[-630,-500,-365,-235,-115,0,115,235,365,500,630];
  if(this.hd(z)){const [a,b]=limites[z],n=Math.max(9,Math.round((b-a)/365));xs=Array.from({length:n},(_,i)=>Math.round(a+(b-a)*(i+.6)/(n+.2)))}
  let ys=this.hd(z)?Mundo3D.slots(z):indoor?[56,123,-40,-113,164]:[65,143,-83,198,-155];const slots=ys.flatMap(y=>xs.map(x=>[x,y]));
  const i=Object.keys(this.roster).indexOf(n);const offset=(i*17+record.day*3)%slots.length;
  for(let j=0;j<slots.length;j++){let [x,y]=slots[(j+offset)%slots.length];for(const stride of [55,42,30,18])if(safe(x,y,stride))return [x,y,stride]}
  for(let [x,y] of slots)if(safe(x,y,0))return [x,y,0];
  return null;
 }
 syncRoutines(force=false){
  if(!this.roster)return;
  const minute=Math.floor(record.time),key=record.day+':'+minute;if(!force&&this.routineMinute===key)return;this.routineMinute=key;
  const changes=[];
  for(const [n,r] of Object.entries(this.roster)){
   let state=destinoRutina(n,r.base),uniform=false;const meet=record.meet161?.[n];if(meet&&meet.day===record.day&&record.time<=meet.until&&this.worlds[meet.zone])state={zone:meet.zone,activity:'Encuentro con Zen'};else if(meet)delete record.meet161[n]; // La ropa casual es permanente; los horarios escolares no cambian.
   const old=this.routines[n];this.routines[n]={...state,uniform,localActivity:old?.zone===state.zone?old.localActivity:null};
   // The visible character resolves its outfit lazily in person().
   if(!old||old.zone!==state.zone||force)changes.push([n,r,state]);
  }
  for(const [n,r,state] of changes){for(const w of Object.values(this.worlds)){w.things=w.things.filter(a=>a!==r.actor);w.actions=w.actions.filter(a=>a!==r.actor)}if(this.goal===r.actor){this.goal=null;this.path=[]}}
  for(const [n,r,state] of changes){
   if(!state.zone)continue;
   const spot=this.findRoutineSpot(state.zone,n,r);if(!spot){this.routines[n].zone=null;this.routines[n].activity='En tránsito';continue}
   const [x,y,stride,sit]=spot,a=r.actor;Object.assign(a,{sit:sit||null,x,y,room:state.zone,home:x,homeY:y,axis:((Object.keys(this.roster).indexOf(n)%3===1)&&stride>0&&Array.from({length:7},(_,k)=>y-stride+2*stride*k/6).every(yy=>this.freeAt(state.zone,x,yy)))?"y":"x",stride,walk:false,facing:sit?sit.turn:0,sign:1,aiZone:null,aiPath:[],lastSign:sit?.flip?-1:1,pause:300+Object.keys(this.roster).indexOf(n)*63,distance:0});const w=this.worlds[state.zone];w.things.push(a);w.actions.push(a)
  }
  if(changes.length)this.refreshPeople();
 }
 advanceTo(t){
  record.time=Math.max(record.time,Math.min(1439,t));this.syncRoutines(true);save();this.say(hora()+' · '+faseTexto[periodo()]);
 }

 via(z,x,y){
  if(Modos.activo&&Modos.activo.puesto&&z!==this.zone)Modos.cierra(false);
  World161.enter(z);this.syncRoutines();this.zone=z;const w=this.worlds[z];this.ext=w.ext||null;this.extView=null;
  this.roomPlan=w.plan||null;this.floorView=null;this.inside=!!w.plan;
  this.refreshPeople();
  this.player={x:x??puntos[z][0],y:y??puntos[z][1]};
  if(this.roomPlan&&FloorPlan.roomAt(this.roomPlan,this.player.x,this.player.y)?.id!==z)this.player={x:puntos[z][0],y:puntos[z][1]};
  if(!this.freeAt(z,this.player.x,this.player.y)){
   const start=this.player;let found=null;for(let r=12;r<=300&&!found;r+=12)for(let dy=-r;dy<=r&&!found;dy+=12)for(let dx=-r;dx<=r&&!found;dx+=12)if(Math.max(Math.abs(dx),Math.abs(dy))===r&&this.freeAt(z,start.x+dx,start.y+dy))found={x:start.x+dx,y:start.y+dy};if(found)this.player=found;
  }
  if(this.roomPlan&&!this.freeAt(z,this.player.x,this.player.y)){const p=puntos[z];this.player={x:p[0],y:p[1]}}
  if(this.roomPlan){FloorPlan.near(z);Mundo3D.near(rootZone(z))}
  if(this.roomPlan)this.floorView=FloorPlan.view(this);
  this.turn=0;this.flip=false;this.path=[];this.goal=this.seat=this.challenge=this.throwing=null;this.hits=[];this.pins=[];release();
  this.plan=false;this.placeName=null;this.dialog=false;
  el('leave').hidden=!this.inside;this.ui?.leave(this.roomPlan?.outside?'Salir':'Volver');el('dialog').hidden=true;el('msg').textContent='';document.body.classList.remove('plan');
  this.cameras.main.fadeIn(190,13,22,44);
  record.area=z;save()
 }
 salir(direct=false){
  const last=record.returnTo,p=this.roomPlan;
  if(p){
   if(!direct){const parent={casa:'entrada',aseo:'entrada',cocina:'casa',piso:'entrada',zen:'piso',nara:'piso',mara:'piso',pasillo:'vestibulo',alaeste:'pasillo',aula:'pasillo',comedor:'pasillo',gym:'pasillo',biblioteca:'pasillo',radio:'alaeste',club:'alaeste',cine:'cinehall',laboratorio:'alaciencias',arte:'alaciencias',aula2:'alaciencias',salaestudio:'alaciencias',alaciencias:'pasillo',terraza:'torre',planta:'torre',vivienda:'planta',vecinos:'planta',estudio:'planta'}[this.zone];const a=this.actions.find(a=>a.k==='exit')||this.actions.find(a=>a.to===parent);if(a)this.walk(a.x,a.y,a);return}
   if(last&&(last.dest===this.zone||p.outside===last.zone))return this.via(last.zone,last.x,last.y)
   if(p.outside)return this.via(p.outside);
   return;
  }
  if(last?.dest===this.zone){this.via(last.zone,last.x,last.y);return}
  this.via(interiores[this.zone]?.[1]||({radio:'instituto',aula:'vestibulo',vestibulo:'instituto',gym:'instituto',comedor:'instituto',cine:'centro'})[this.zone]||'afueras')
 }
 talk(title,txt,choices){
  this.dialog=true;this.ui?.speak(title);release();this.goal=null;this.path=[];el('msg').textContent='';
  el('dialog').hidden=false;el('speaker').textContent=title;this.ui.type(txt);
  const buttons=el('choices');buttons.replaceChildren();
  for(let [title,fn] of choices||[['Seguir',()=>{}]]){
   const b=document.createElement('button');b.textContent=title;b.onclick=()=>{el('dialog').hidden=true;this.dialog=false;fn()};buttons.append(b)
  }
 }
 story(a){
  const id=contacts[a.label]?a.label:a.k==='radio'&&this.zone==='casa'?'receptor':a.k;
  if(record.intro===0&&id==='Mara'){this.talk('Mara','¡Buenos días, Zen! Hay tostadas para desayunar. Saluda a Nara y prepara la mochila antes de ir al instituto.',[['Desayunar',()=>{record.intro=1;record.energy=100;record.time=Math.max(record.time,427);this.syncRoutines();save();this.say(objetivoInicio()[2])}]]);return true}
  if(record.intro===1&&id==='Nara'){this.talk('Nara','¡Buenos días! Hoy me toca clase de dibujo. Cuando volvamos, te enseño mi cuaderno.',[['Nos vemos luego',()=>{record.intro=2;save();this.say(objetivoInicio()[2])}]]);return true}
  if(this.zone==='aula'&&a.k==='desk'&&record.intro===3){
   if(!escolar()||record.time>=900){this.talk('Aula 2º B','Las clases de hoy han terminado. Vuelve el próximo día lectivo.');return true}
   this.talk('Primer día de clase','Te sientas junto a tus compañeros. El instituto abre un montón de posibilidades: clubes, deporte y nuevos amigos.',[['Asistir a clase',()=>{record.intro=4;record.attendanceDay=record.day;this.advanceTo(Math.max(480,record.time)+45);save();this.say('Primera clase completada · '+(objetivos[record.stage]?.[2]||'Explora Ribera'))}]]);return true
  }
  const stage=record.stage,target=objetivos[stage];
  if(target&&(target[0]===this.zone||contacts[id])&&target[1]===id){
   let [title,line]=relatos[stage];
   if(stage===7&&record.choice==='juntos')line='Os lo contaré a los dos. '+line;
   const next=choice=>{record.stage++;if(choice)record.choice=choice;save();this.say(objetivos[record.stage]?.[2]||'Fin del capítulo 1 · El Estrella del Norte')};
   this.talk(title,line,stage===6?[['Contárselo',()=>next('juntos')],['Guardar el secreto',()=>next('solo')]]:[['Continuar',()=>next()]]);return true
  }
  if(a.skin||contacts[a.label])return Social161.conversation(this,id);
  if(['aula','aula2','laboratorio','arte','salaestudio'].includes(this.zone)&&a.k==='desk'){if(!escolar()||record.time<480||record.time>=900){this.say('Fuera del horario de clase');return true}this.talk(zonasTitulo[this.zone],'¿Dedicar 45 minutos a estudiar?', [['Ahora no',()=>{}],['Estudiar',()=>{record.attendanceDay=record.day;this.advanceTo(Math.min(900,record.time+45));save()}]]);return true}
  if(this.zone==='estudio'&&a.k==='desk'){if(record.time>=1395){this.say('Es muy tarde para ponerse a estudiar');return true}this.talk(zonasTitulo.estudio,'¿Dedicar 45 minutos a repasar?',[['Ahora no',()=>{}],['Repasar',()=>this.advanceTo(record.time+45)]]);return true}
  const dest={hogar:'entrada',hall:'vestibulo',clase:'aula',comedor:'comedor',gym:'gym',emisora:'radio',cine:'cinehall',legacy:'radio'}[a.k];
  if(dest){if(!this.inside)record.returnTo={zone:this.zone,x:a.x,y:a.y+12,dest};this.via(dest);return true}
  if(a.k==='shell'){
   if(!a.found){a.found=true;record.shells.push(a.concha??a.x);save();this.actions=this.actions.filter(o=>o!==a);this.things=this.things.filter(o=>o!==a)}
   this.say(record.shells.length===3?'Colección completa · Nácar, espiral y estrella':'Conchas · '+record.shells.length+' de 3');return true
  }
  if(a.k==='panel'){this.talk('Instituto · Actividades','Entrada → Pasillo principal. Aula 2º B, biblioteca, comedor y gimnasio. Ala este: radio y música. Ala norte: ciencias, arte, aula 2º A y sala común.');return true}
  if(this.zone==='comedor'&&['stand','table'].includes(a.k)){
   this.talk('Menú del día','¿Qué quieres para el recreo?', ['Onigiri','Fruta','Bocadillo'].map(item=>[item,()=>{record.lunch=item;save();this.say(item+' en la mochila')} ]));return true}
  if(a.k==='camera'){this.cameras.main.flash(260,255,234,167);this.say(this.zone==='cine'?'Sesión de medianoche · La isla de sal':'Foto de '+zonasTitulo[this.zone]);return true}
  if(a.k==='locker'){this.say('Nota en la taquilla: ensayo del club de radio en el ala este');return true}
  if(a.k==='light'){a.bright=!a.bright;return true}
  const line={table:'Mara ha preparado té y tostadas con miel.',tea:'Una taza de té bajo los cerezos.',faro:'La puerta está oxidada. El mar retumba bajo los peldaños.',radio:this.zone==='casa'?'La aguja está atascada en el 71.2.':'Estás en el aire, Zen. ¡Saluda a 2º B!',desk:'Horario · Lengua, dibujo y recreo en el patio.',stand:'El bocadillo del día lleva queso y tomate.'}[a.k];
  if(line){this.say(line);return true}
  return false
 }
 patrol(dt){Living161.patrol(this,dt)}
 special(a){
  if(a.k==='hoop'&&Mundo3D.supported&&!record.flatCity){Deportes.basket(this);return true}if(a.k==='goal'&&Mundo3D.supported&&!record.flatCity){Deportes.futbol(this);return true}
  if(!['hoop','goal','net','rod'].includes(a.k))return false;
  this.source=a;this.challenge=a.k;this.since=this.t;this.say('Pulsa en la zona dorada');return true
 }
 needle(){return Math.abs(((this.t-this.since)/1150)%2-1)}
 meter(){
  const c=this.c,m=Math.round(VIEW.w/2),name={game:'Pulso neón',rod:'Recoge el sedal',net:'Saque',goal:'Penalti',hoop:'Tiro libre'}[this.challenge];
  c.fillStyle='#1d1830f0';c.fillRect(m-138,64,276,58);c.fillRect(m-142,68,284,50);
  c.fillStyle='#fff6e4';c.textAlign='center';c.font='22px "Jersey 15", sans-serif';c.fillText(name,m,86);
  c.fillStyle='#463a63';c.fillRect(m-120,97,240,12);c.fillStyle='#3fb6a8';c.fillRect(m-60,97,120,12);c.fillStyle='#ffc857';c.fillRect(m-34,97,68,12);c.fillStyle='#ff6f5e';c.fillRect(m-123+Math.round(240*this.needle()),92,6,22)
 }
 finish(){
  const stat=({game:'arcade',rod:'carp',hoop:'baskets',net:'voley',goal:'goles'})[this.challenge],rod=this.challenge==='rod',ok=Math.abs(this.needle()-.5)<.14;this.challenge=null;
  record.energy=Math.max(0,record.energy-4);save();this.throwing=stat==="arcade"?null:{x:this.source.x,y:this.source.y,t:this.t,rod,ok};
  if(ok){record[stat]++;save()}
  this.say(ok?({arcade:'¡Pulso perfecto!',carp:'¡Carpa!',baskets:'¡Canasta!',voley:'¡Punto!',goles:'¡Gol!'})[stat]+' · '+record[stat]:'Por poco. Pulsa de nuevo para repetir.')
 }
 shot(){
  if(!this.throwing)return;
  let {x,y,t,rod,ok}=this.throwing,f=(this.t-t)/780,c=this.c;
  if(f>1){this.throwing=null;return}
  let [u,b,s]=this.project(x,y),[v,z,k]=this.project(this.player.x,this.player.y);
  if(rod){
   if(!ok)return;
   u=Math.round(u+33-33*f);b=Math.round(b-75*Math.sin(f*3)-35*f);
   c.fillStyle='#ffe18a';c.fillRect(u-9,b-4,17,8);c.fillRect(u+8,b-7,4,14);c.fillStyle='#332035';c.fillRect(u-7,b-2,2,2);
  }else{
   u=Math.round(v+(u-v+(ok?0:49))*f);
   b=Math.round((z-46*k)*(1-f)+(b-104*s)*f-96*Math.sin(f*Math.PI));
   for(let i=-9;i<=9;i++){let w=Math.floor(Math.sqrt(81-i*i));c.fillStyle=Math.abs(i)>7||!i?'#422248':'#ff8b38';c.fillRect(u-w,b+i,2*w+1,1)}
   c.fillStyle='#632a39';c.fillRect(u-1,b-8,2,17)
  }
 }

}
el('full').onclick=async()=>{
 try{if(document.fullscreenElement||document.webkitFullscreenElement)await (document.exitFullscreen||document.webkitExitFullscreen).call(document);else{let root=document.documentElement;await (root.requestFullscreen||root.webkitRequestFullscreen).call(root);try{await screen.orientation.lock('landscape')}catch{}}}
 catch{el('msg').textContent='Pantalla completa no disponible en este navegador';setTimeout(()=>el('msg').textContent='',3550)}
};
new Phaser.Game({type:Phaser.CANVAS,parent:'scene',width:VIEW.w*RENDER_SCALE,height:432*RENDER_SCALE,pixelArt:true,roundPixels:true,backgroundColor:'#101331',scale:{mode:Phaser.Scale.FIT,autoCenter:Phaser.Scale.CENTER_BOTH},scene:[Noche]})
