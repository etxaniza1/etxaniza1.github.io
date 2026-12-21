'use strict';
// Coordenadas del plano en píxeles. La avenida pasa por y=0, la calle norte por y=-400.
const city=[
 [-2530,0,234,275,367,1,'cafe','ORBIT'],[-2296,0,210,232,248,3,'cafe','ÉTER'],[-2086,0,144,238,328,5,'cafe','NOVA'],
 [1938,0,183,243,302,1,'cafe','LUMEN'],[2121,0,210,243,274,4,'cafe','KARAOKE'],[2331,0,237,290,397,2,'cafe','CIELO'],
 [-2530,-498,320,118,340,1,'casa',''],[-2210,-498,290,124,311,2,'casa',''],[1960,-498,278,130,320,4,'casa',''],[2238,-498,326,145,410,1,'casa',''],
 [-1920,-498,216,125,208,2,'casa',''],[-1704,-498,188,140,171,4,'cafe','SUSHI'],[-1516,-498,250,140,258,1,'casa',''],[-1266,-498,226,137,174,5,'cafe','BENTO'],
 [-1920,-170,130,94,188,1,'casa',''],[-1430,-198,173,85,155,0,'cafe','MOMO'],[-1257,-198,158,85,194,3,'casa',''],
 [1054,-498,204,120,164,1,'cafe','AZUL'],[1258,-498,148,100,200,4,'casa',''],[1406,-498,175,120,156,5,'casa',''],[1581,-498,161,120,216,2,'casa',''],[1742,-498,218,122,169,0,'cafe','SAKURA'],
 [-928,0,164,258,263,2,'cafe','CAFÉ'],
 [-764,0,140,258,210,4,'casa',''],
 [-624,0,164,258,301,3,'casa',''],
 [-328,0,252,282,260,0,'cine','CINE VELA'],
 [-76,0,126,185,173,4,'cafe','FLORA'],
 [188,0,169,221,214,1,'mika','MIKA 24/7'],
 [357,0,137,221,262,2,'casa',''],
 [494,0,114,221,187,4,'cafe','CAFÉ'],
 [825,-136,160,119,155,5,'club','CLUB'],
 [-1040,-498,162,100,213,3,'casa',''],
 [-878,-498,140,100,164,5,'cafe','CAFÉ'],
 [-738,-498,185,100,228,2,'casa',''],
 [-553,-498,142,100,188,4,'casa',''],
 [-411,-498,184,100,156,3,'biblioteca','LIBROS'],
 [-227,-498,130,100,196,2,'casa',''],
 [-97,-498,144,100,140,1,'casa',''],
 [47,-498,143,100,119,4,'cafe','RAMEN'],
 [190,-498,177,100,165,5,'casa',''],
 [367,-498,145,100,213,3,'casa',''],
 [512,-498,137,100,167,1,'casa',''],
 [649,-498,199,100,217,2,'casa',''],
 [848,-498,206,100,175,4,'casa','']
].map(([x,y,w,d,h,p,kind,sign])=>({x,y,w,d,h,p,kind,sign}));
city.push(...World161.towers);
let blocks=city;
const entries={tower:'Entrar',gym:'Gimnasio',comedor:'Comedor',cine:'Cine',hogar:'Entrar',faro:'Faro',emisora:'Radio',hall:'Vestíbulo',mika:'Tienda',biblioteca:'Biblioteca',club:'Club',cafe:'Entrar',casa:'Portal'};
const sat=(x,a,b)=>Math.max(a,Math.min(x,b));
let start=[86,56];
// World coordinates remain logical 768×432; the render surface is twice as dense.
const RENDER_SCALE=2;
function lazySurface(world,build){let surface;Object.defineProperty(world,'surface',{configurable:true,enumerable:true,get(){return surface||(surface=build())}})}
// Los obstáculos fijos de cada zona exterior se agrupan por franjas para no recorrer el mapa entero.
const BAND=96,solidIndex=new WeakMap();
const solidReach=k=>['fence','stand','locker','fuente','books','shelf','bakery','bedzen','bedmara','bednara','couch','table','bath','till','pc'].includes(k)?48:k==='desk'?40:k==='chair'?20:['bench','closet','fridge','game'].includes(k)?38:k==='pot'?12:10;
function solids(w){
 let a=solidIndex.get(w);if(a)return a;a=new Map();
 const add=(x0,x1,o)=>{for(let i=Math.floor(x0/BAND);i<=Math.floor(x1/BAND);i++){if(!a.has(i))a.set(i,[]);a.get(i).push(o)}};
 for(const b of w.blocks)add(b.x-9,b.x+b.w+9,{l:b.x-9,r:b.x+b.w+9,t:b.y-b.d-9,b:b.y+9});
 for(const o of w.things)if(!o.skin&&!o.house){const h=solidReach(o.k),v=o.k==='fuente'?21:10;add(o.x-h,o.x+h,{l:o.x-h,r:o.x+h,t:o.y-v,b:o.y+v,o})}
 solidIndex.set(w,a);return a
}
// Un resplandor por color, reutilizado y escalado en lugar de crear un degradado por fotograma.
const haloCache=new Map();
function haloSprite(color){
 let s=haloCache.get(color);if(s)return s;s=document.createElement('canvas');s.width=s.height=128;
 const c=s.getContext('2d'),g=c.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,color);g.addColorStop(1,color+'00');c.fillStyle=g;c.fillRect(0,0,128,128);haloCache.set(color,s);return s
}
class Noche extends Phaser.Scene{
 constructor(){super('Noche')}
 preload(){this.load.image('zen-casual-v5',asset('zen-atlas'));this.load.spritesheet('people','assets/detalle/personas.png?v=125',{frameWidth:96,frameHeight:160});MotionNPC.preload(this);}
 create(){
  release();this.placeName=null;this.path=[];this.goal=null;this.seat=null;this.turn=0;this.flip=false;this.travel=0;this.plan=false;this.hits=[];
  blocks=city;this.inside=false;const [x,y]=start;this.player={x,y};
  if(!this.sky){
   this.sky=Tinta.sky();this.far=Tinta.skyline();
   for(const a of blocks){a.front=World161.facade(a,false);a.side=World161.facade(a,true)}
   this.props={};for(const k of ['tree','pot','lamp','bin','bench','post','fuente'])this.props[k]=Tinta.prop(k);
   this.surface=this.paintGround();
   this.things=[];this.actions=[];
   const put=(x,y,k,label,num,to)=>{let item={x,y,k,label,num,to};this.things.push(item);if(label)this.actions.push(item)};
   for(const a of blocks){
    this.actions.push({x:a.x+a.w/2,y:a.y+18,k:a.kind,label:a.sign==='LUMEN'?'Arcade':entries[a.kind],house:a});
    if(a.y===0){put(a.x+14,11,'pot');if(a.w>150)put(a.x+a.w-15,12,'pot')}
   }
   for(let x of [-948,-700,-435,-105,31,337,538,777,1007])put(x,79,'lamp','Farola');
   for(let x of [-820,-607,-285,406,691,924])put(x,70,'tree');
   for(let x of [-870,-439,-223,61,267,535,740,1005])put(x,-339,'lamp','Farola');
   for(let x of [-800,-520,-165,343,641,903])put(x,-460,'tree');
   for(let x of [-822,-489,-320,-95,185,375,673,932])put(x,227,'bin');
   for(let x of [-945,-625,-382,-197,37,240,557,807,970])put(x,212,'post');
   for(let [x,y] of [[698,-206],[792,-271],[991,-232],[683,-86],[922,-42],[1025,-20],[787,8],[981,64]])put(x,y,'tree');
   for(let [x,y] of [[745,-71],[885,29],[-513,48],[408,-310]])put(x,y,'bench','Sentarse');
   put(710,-148,'fuente','Fuente');
   zonas(put);World161.cityProps(put);
   for(let x of [1082,1190,1270,1675,1750])put(x,-112,'sakura');
   for(let x of [1421,1569])for(let y of [-207,-110,-25])put(x,y,'pier');
   for(let k of ['sakura','pier','tea','soup'])this.props[k]=Tinta.extra(k);
   for(let k of ['stand','desk','chair','locker','lockerOpen','hoop','rod','light','lit'])this.props[k]=Tinta.extra(k);
  }
  this.people=this.textures.get('people').getSourceImage();
  if(!this.cast)this.setup();
  this.via(this.worlds[record.area]?record.area:'zen',...(this.started?start:[]));this.started=true;

  if(!this.textures.exists('pantalla'))this.textures.createCanvas('pantalla',768*RENDER_SCALE,432*RENDER_SCALE);
  this.c=this.textures.get('pantalla').context;this.c.imageSmoothingEnabled=false;this.c.setTransform(RENDER_SCALE,0,0,RENDER_SCALE,0,0);
  this.add.image(0,0,'pantalla').setOrigin(0);
  this.keys=this.input.keyboard.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT,SHIFT');this.running=false;el('run').onclick=()=>{this.running=!this.running;el('run').setAttribute('aria-pressed',String(this.running));el('run').textContent=this.running?'Correr ✓':'Correr'};
  this.input.keyboard.on('keydown',e=>{if(!e.repeat&&['KeyE','Space'].includes(e.code)){e.preventDefault();this.use()}});

  el('zoom').textContent='Mapa';
  el('use').onclick=()=>this.use();
  this.input.on('pointerdown',p=>{
    if(this.blocked||this.dialog)return;
    if(this.seat||this.challenge){this.use();return}
    const px=p.x/RENDER_SCALE,py=p.y/RENDER_SCALE;
    const q=this.hits.slice().reverse().find(a=>px>=a.x&&px<=a.r&&py>=a.y&&py<=a.b);
    if(q)return this.walk(q.to.x,q.to.y,q.to);
    if(this.roomPlan){const at=FloorPlan.unproject(this,px,py);if(at)return this.walk(...at);return}
    if(this.inside){
     const y=sat((py-184)/.55-194,-180,185);
     return this.walk(this.eye()+(px-384)/this.span(y),y)
    }
    const k=(py-152)/164;
    if(k>.25)this.walk(this.player.x+(px-384)/k,this.cam+460*(1-1/k))
  });
  this.cameras.main.fadeIn(200,9,13,39);
  this.challenge=null;
  this.ui=new Interface(this);
 } 
 say(s){el('msg').textContent=s;this.timer?.remove();this.timer=this.time.delayedCall(3200,()=>el('msg').textContent='')}
 paintGround(){
  const im=document.createElement('canvas');im.width=7168;im.height=832;let c=im.getContext('2d');c.translate(3584,544);
  let seed=413;const random=n=>Math.floor((seed=seed*16807%2147483647)/2147483647*n);
  function r(x,y,w,h,t){c.fillStyle=t;c.fillRect(x,y,w,h)}
  r(-3584,-544,7168,832,'#1a213b');
  for(let y=-544;y<288;y+=16)for(let x=-3584;x<3584;x+=32){
   const garden=x>=640&&y<64&&y>=-304;
   r(x,y,31,15,garden?['#214451','#1a3945','#244451'][random(3)]:['#403c56','#443e57','#383955','#353450'][random(4)]);
   r(x,y,31,1,'#71627a55');r(x+1,y+1,1,13,'#ae87a021');
   if(garden)for(let n=0;n<6;n++)r(x+random(29),y+random(14),2,2,'#51978c55')
  }
  for(const z of [88,-432]){
   const h=z===88?112:70;
   r(-3584,z-4,7168,h+8,'#0e1229');r(-3584,z,7168,h,'#171f35');
   r(-3584,z-7,7168,3,'#716477');r(-3584,z+h,7168,3,'#716477');
   for(let i=0;i<2300;i++)r(random(7168)-3584,z+random(h),random(48)+2,random(3)+1,['#7694b213','#080d291f','#64547d1e'][random(3)]);
   for(let x=-3584;x<3550;x+=110)r(x,z+h*.5,46,3,'#a58a77');
   for(let x of [-544,80,672])for(let i=0;i<h-8;i+=16)r(x,z+4+i,77,8,'#9291a0')
  }
  for(let i=0;i<1180;i++)r(random(4900)-2450,random(790)-510,random(6)+1,1,'#c7c5e033');
  for(let a of blocks){
   const base=a.y,xx=a.x+a.w/2,tint=Tinta.palettes[a.p][4];
   for(let i=0;i<140;i++){
    let d=random(225),x=xx+(random(a.w)-a.w/2);
    r(Math.round(x),base+d,random(25)+1,random(6)+1,tint+(d<82?'10':'0d'))
   }
   for(let j=0;j<a.w;j+=40){
    const t=random(3)?tint:'#ff8755';
    for(let i=0;i<36;i++)r(a.x+j+random(16),base+random(200),random(26)+2,random(7)+1,t+'12')
   }
   r(a.x,base, a.w,6,'#130d2399');
   r(a.x-10,base-a.d,10,a.d,'#17122765');r(a.x+a.w,base-a.d,10,a.d,'#17122765')
  }
  decor(c,r,random);World161.scenery(r,random);return im
 }
 free(x,y){return this.freeAt(this.zone,x,y)}
 freeAt(z,x,y){
  const w=this.worlds[z];if(!w)return false;
  if(w.plan)return FloorPlan.free(this,z,x,y);
  if(z==="playa"&&World161.water(x,y))return false;
  if(w.wall){if(Math.abs(x)>403||y< -180||y>185)return false}
  else {const lim=limites[z];if(!lim||x<lim[0]||x>lim[1]||y<lim[2]||y>lim[3]||(z==="centro"&&x>1294&&x<1660&&y<17&&y> -311&&(x<1430||x>1560||y< -207)))return false}
  if(!w.wall){const near=solids(w).get(Math.floor(x/BAND));if(near)for(const a of near)if(x>a.l&&x<a.r&&y>a.t&&y<a.b&&!a.o?.found)return false;return true}
  return !w.blocks.some(a=>x>a.x-9&&x<a.x+a.w+9&&y>a.y-a.d-9&&y<a.y+9)&&!w.things.some(a=>!a.skin&&!a.house&&!a.found&&(w.wall&&RoomVolume.known(a.k)?RoomVolume.blocks(a,x,y):Math.abs(y-a.y)<(a.k==='fuente'?21:10)&&Math.abs(x-a.x)<(['fence','stand','locker','fuente','books','shelf','bakery','bedzen','bedmara','bednara','couch','table','bath','till','pc'].includes(a.k)?48:a.k==='desk'?40:a.k==='chair'?20:['bench','closet','fridge','game'].includes(a.k)?38:a.k==='pot'?12:10)))
 }
 walk(x,y,target){
  const first={...this.player},q=[first],seen=new Set([Math.round(first.x)+4096*Math.round(first.y)]);this.path=[];this.goal=null;
  if(this.roomPlan){x=sat(x,0,this.roomPlan.w);y=sat(y,0,this.roomPlan.h)}else{const bounds=limites[this.zone]||[-403,403,-180,185];x=sat(x,bounds[0],bounds[1]);y=sat(y,bounds[2],bounds[3])}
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
 close(){return this.actions.filter(a=>(!this.roomPlan||!a.room||a.room===this.zone)&&Math.hypot(a.x-this.player.x,a.y-this.player.y)<(a.k==='bench'?52:43)).sort((a,b)=>Math.hypot(a.x-this.player.x,a.y-this.player.y)-Math.hypot(b.x-this.player.x,b.y-this.player.y))[0]}
 use(a=this.close()){
  if(this.blocked)return;
  if(this.dialog){if(el('choices').children.length===1)el('choices').firstChild.click();return}

  if(this.challenge)return this.finish();
  this.goal=null;this.path=[];release();
  if(this.seat){this.player=this.seat;this.seat=null;return}
  if(!a)return el('guide').onclick();
  if(this.roomPlan&&a.room&&a.room!==this.zone)return;
  if(this.roomPlan&&a.k==='exit')return this.salir(true);
  if(this.roomPlan&&a.lift)return World161.lift(this);
  if(this.roomPlan&&a.k==='door'&&a.to){const pos=FloorPlan.arrival(a.to,this.zone);return this.via(a.to,...(pos||[]))}
  if(this.roomPlan&&a.k==='coffee'){a={...a,k:'table'}}
  if(a.k==="tower"){record.returnTo={zone:this.zone,x:a.x,y:a.y+12,dest:"torre"};record.tower=a.house.sign;this.via("torre");return}
  if(a.label&&contacts[a.label])bond(a.label,'visit');
  if(this.zone==='comedor'&&['stand','table'].includes(a.k)){if(this.story(a))return}if(interact(this,a)||this.story(a))return;
  if(a.k==='exit')return this.salir();

  if(this.special(a))return;
  if(a.k==='bench'||a.k==='chair'){this.seat=this.player;this.player={x:a.x,y:a.y+6};this.turn=this.inside&&a.k==='chair'?2:0;this.flip=false;return}
  if(a.k==='fuente'){a.dry=!a.dry;return}
  if(a.k==='lamp'){a.off=!a.off;return}
  this.say(({cafe:'Menú de noche · Té de jazmín y tostadas',casa:'Portal privado',npc0:'Nora · El club está entre los árboles del parque.',npc1:'Lía · Desde esta calle se ve la torre del reloj.',npc2:'Mika · La tienda 24/7 está al otro lado del callejón.'})[a.k])
 }
 update(t,dt){
  if(this.blocked)return;
  this.t=t;if(!this.dialog&&!this.challenge)record.time=Math.min(1439,record.time+Math.min(dt,100)/2500);
  this.syncRoutines();
  const clock=semana[(record.day-1)%7]+' · D'+record.day+' · '+hora()+' · '+record.energy+'%';
  if(el('clock').textContent!==clock)el('clock').textContent=clock;
  const h=this.player;
  if(!this.plan&&!this.dialog)this.patrol(dt);
  if(!this.seat&&!this.plan&&!this.challenge&&!this.dialog){
   const key=this.keys,down=(a,b)=>+(key[a].isDown||key[b].isDown);
   let dx=down('D','RIGHT')-down('A','LEFT')+stick[0],dy=down('S','DOWN')-down('W','UP')+stick[1];
   const {x,y}=h;let speed=.184*Math.min(dt,45)/Math.max(1,Math.hypot(dx,dy));if((this.running||key.SHIFT.isDown)&&(dx||dy||this.path.length))speed*=1.53;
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
  const a=this.close(),label=this.challenge?(this.challenge==='rod'?'Recoger':'Tirar'):this.plan?'Cerrar':this.seat?'Levantarse':a?.label||'Guía';
  if(el('use').textContent!==label)el('use').textContent=label;
  const place=zonasTitulo[this.zone];
  if(this.placeName!==place){this.placeName=place;el('task').textContent=place}
  this.draw()
 }
 eye(){return this.roomPlan?(this.floorView||FloorPlan.view(this)).eye:sat(this.player.x*.73,-258,258)}
 span(y){return .84+(y+194)*.00094}
 project(x,y){
  if(this.roomPlan)return FloorPlan.project(this,x,y);
  if(this.inside)return [Math.round(384+(x-this.eye())*this.span(y)),Math.round(184+.55*(y+194)),1.24+(y+194)*.00065];
  let k=460/Math.max(54,460+this.cam-y);
  return [Math.round(384+(x-this.player.x)*k),Math.round(152+164*k),k]
 }
 halo(x,y,r,color,strength){
  if(x+r<0||x-r>768||y+r<0||y-r>432)return;const c=this.c;
  c.save();c.globalAlpha*=strength;c.globalCompositeOperation='lighter';c.imageSmoothingEnabled=true;c.drawImage(haloSprite(color),x-r,y-r,2*r,2*r);c.restore()
 }
 house(a){
  const c=this.c,px=this.player.x;
  if(this.player.y<a.y-a.d){
   const [l,b,s]=this.project(a.x,a.y-a.d),[r]=this.project(a.x+a.w,a.y-a.d);
   if(b>462||r<0||l>768)return;
   c.fillStyle='#10142c';c.fillRect(l,b,r-l,432);
   for(let j=0;j<16;j++){c.fillStyle=j===0?'#ab8192':j===1?'#554461':'#2b2944';c.fillRect(l,b+j*7,r-l,6);c.fillStyle='#17162e';for(let i=l+((j%2)*14);i<r;i+=28)c.fillRect(i,b+j*7,1,6)}
   return
  }
  const [x,y,k]=this.project(a.x,a.y),w=Math.ceil(a.w*k),h=Math.ceil((a.h+40)*k);
  // Tiras de un píxel entre las dos esquinas proyectadas de la misma planta.
  if(px<a.x||px>a.x+a.w){
   const right=px>a.x,edge=a.x+(right?a.w:0),[u]=this.project(edge,a.y),[v,,kb]=this.project(edge,a.y-a.d);
   const from=Math.max(0,Math.min(u,v)),to=Math.min(768,Math.max(u,v)+1);
   for(let i=from;i<to;i++){
    const scale=kb+(k-kb)*(i-v)/(u-v||1),d=sat(Math.floor(a.d+460*(1/k-1/scale)),0,a.d-1),bottom=Math.round(152+164*scale),height=Math.ceil((a.h+40)*scale);
    c.drawImage(a.side,d,0,1,a.h+40,i,bottom-height,1,height)
   }
  }
  if(x>768||x+w<0||y>550)return;
  if(a.kind==='faro'){
   c.save();c.fillStyle='#ffed9666';c.beginPath();c.moveTo(x+w/2,y-h+65*k);
   let u=x+w/2+620*Math.sin(this.t*.0009);c.lineTo(u,y-h+15*k);c.lineTo(u,y-h+103*k);c.fill();c.restore()
  }
  c.drawImage(a.front,x,y-h,w,h);
  const mid=x+w/2;
  this.halo(mid,y-25*k,44*k,Tinta.palettes[a.p][4],.17);
  let act=this.actions.find(o=>o.house===a);
  if(a.kind!=='casa'){
   this.hits.push({x:mid-35*k,r:mid+35*k,y:y-92*k,b:y+4,to:act});
   let ty=Math.round(y-67*k+Math.sin(this.t*.004)*2);
   c.fillStyle='#ffed9c';for(let j=0;j<4;j++)c.fillRect(Math.round(mid)-4+j,ty+j,8-j*2,1)
  }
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
   c.save();c.translate(x,y);
   c.fillStyle='#090c2094';c.beginPath();c.ellipse(0,0,15*k,4*k,0,0,7);c.fill();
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
  c.save();c.translate(x,y);
  c.fillStyle='#090c2094';c.beginPath();c.ellipse(0,0,15*k,4*k,0,0,7);c.fill();
  if(motion){
   a.animPhase=motion.phase;const f=MotionNPC.frame(a,this.t);
   if(f.mirror)c.scale(-1,1);
   c.drawImage(motion.source,f.frame*96,motion.offset+f.row*160,96,160,-(w>>1),-h,w,h+2);
  }else{
   const source=(a.skin===true?this.cast[a.label]:a.skin)||this.people,id=a.skin?0:Number(a.k[3]);const f=a.walk?6+Math.floor(a.distance/5.5)%12:Math.floor(this.t/370)%6;
   if(dir===1&&a.sign<0)c.scale(-1,1);
   c.drawImage(source,96*f,(id*3+dir)*160,96,160,-(w>>1),-h,w,h+2);
  }
  c.restore()
 }
 item(a){
  if(a.house)return this.house(a.house);
  const c=this.c,[x,y,k]=this.project(a.x,a.y);
  if(x< -120||x>888||y>660)return;
  if(a===this.player||a.k.startsWith('npc'))this.person(a,x,y,k);
  else if(this.inside&&RoomVolume.known(a.k)){
   RoomVolume.draw(this,a);
   const [w,d,h]=RoomVolume.bounds(a.k),[lx,by]=this.project(a.x-w/2-5,a.y),[rx]=this.project(a.x+w/2+5,a.y),[,backY,backK]=this.project(a.x,a.y-d);
   const target=['stairs','stairsDown'].includes(a.k)?this.actions.find(q=>q.k==='door'&&Math.abs(q.x-a.x)<10):a.label?a:null;
   if(target)this.hits.push({x:lx,r:rx,y:Math.min(backY-h*backK,by-h*k),b:by+5,to:target});
   return;
  }
  else{
   const scale=this.inside?({locker:.69,desk:.75,chair:.71,table:.76,plant:.85,fridge:.76,closet:.78,books:.78,shelf:.76,game:.77,stand:.76,pc:.83}[a.k]||.87):1;
   let w=Math.round(96*k*scale),h=Math.round(118*k*scale);
   c.fillStyle='#090c2077';c.fillRect(x-13*k,y-2,33*k,4);
   let art=a.k==='stand'&&a.x!==-1330?(a.x===-1460?'tea':'soup'):a.k==='light'&&a.bright?'lit':a.k==='locker'&&a.open?'lockerOpen':a.k;
   if(this.zone==='playa'){
    if(art==='bench')art='tumbona';
    let im=this.props[art];
    w=Math.round(im.width*k);h=Math.round(im.height*k);
    if(art.startsWith('sol')||art.startsWith('palma')){
     c.fillStyle='#8c40575c';c.beginPath();c.ellipse(x-19*k,y,52*k,9*k,0,0,7);c.fill()
    }
   }
   c.drawImage(this.props[art],x-(w>>1),y-h,w,h);
   if(a.k==='fuente'&&!a.dry){
    this.halo(x,y-27*k,52*k,'#24caff',.36);
    for(let i=0;i<42;i++){
     let f=(this.t/960+i/21)%1;
     c.fillStyle=i%3?'#6fdafa':'#e6fbff';
     c.fillRect(Math.round(x+(i<21?1:-1)*36*f*k),Math.round(y-k*(61+f*97-171*f*f)),Math.ceil(k),Math.ceil(k*3))
    }
   }
   if(a.k==='lamp'){
    if(a.off){c.fillStyle='#443a59';c.fillRect(x-7*k,y-104*k,14*k,18*k)}
    else{this.halo(x,y-94*k,k*54,'#ff9948',.52);this.halo(x,y,k*43,'#ff9845',.25)}
   }
  }
  if(!record.hideNames&&a.skin&&Math.abs(a.x-this.player.x)<160&&Math.abs(a.y-this.player.y)<120){
   c.font='bold 12px monospace';c.textAlign='center';c.fillStyle='#0a1234ce';c.fillRect(x-23,y-Math.round(70*k)-12,46,16);c.fillStyle='#fff4c4';c.fillText(a.label,x,y-Math.round(70*k))
  }
  if(a.label){const w=a.skin?19:42;this.hits.push({x:x-w*k,r:x+w*k,y:y-k*(a.skin?64:['chair','desk','table','bench','couch'].includes(a.k)?38:75),b:y+4,to:a})}
 }
 draw(){
  if(this.roomPlan){FloorPlan.draw(this);this.shot();if(this.challenge)this.meter();return}
  const c=this.c,h=this.player,t=this.t;this.hits=[];
  if(this.views[this.zone])c.drawImage(this.views[this.zone],Math.round(-320-sat(h.x,-2300,2300)*.09),0);else{c.drawImage(this.sky,Math.round(-320-sat(h.x,-2300,2300)*.09),0);
  c.drawImage(this.far,Math.round(-615-sat(h.x,-2300,2300)*.21),-3)}
  if(!this.inside){
  const y0=this.project(0,-540)[1];
  for(let y=y0;y<432;y++){
   let k=(y-152)/164,z=Math.floor(this.cam+460*(1-1/k));
   const width=this.surface.width,from=Math.round(h.x+width/2-384/k),span=Math.ceil(768/k);
   if(from<0||from+span>width){c.fillStyle=this.inside?'#623d45':'#343752';c.fillRect(0,y,768,1)}
   c.drawImage(this.surface,from,sat(z+544,0,831),span,1,0,y,768,1)
  }
  }
  for(const a of this.things)if(a.k==='lamp'&&!a.off){
   let [x,y,k]=this.project(a.x,a.y);
   if(y<432&&x>0&&x<768){
    for(let i=0;i<32;i++){
     c.fillStyle=i%3?'#ed7e392a':'#ffee9050';
     c.fillRect(Math.round(x-8+i*(x-384)*.009+Math.sin(i*17+t*.002)*7),y+3*i,4+i*23%14,2)
    }
   }
  }
  this.backdrop();if(this.zone==='centro')this.atmosphere();if(this.zone==="playa")this.tide();
  const queue=this.things.concat(blocks.map(house=>({y:house.y,house})),h);
  queue.sort((a,b)=>a.y-b.y||(a.house&&b.house?Math.abs(b.house.x+b.house.w/2-h.x)-Math.abs(a.house.x+a.house.w/2-h.x):Number(!!b.house)-Number(!!a.house)));
  for(let a of queue){c.save();if(this.inside&&RoomVolume.known(a.k)&&!['stairs','stairsDown'].includes(a.k)&&a.y>h.y+10&&Math.abs(a.x-h.x)<RoomVolume.bounds(a.k)[0]/2+5&&h.y>a.y-RoomVolume.bounds(a.k)[1]-15)c.globalAlpha=.52;else if(['palma0','palma1','sol0','sol1','tree','sakura','lamp','stand','hoop','light','locker','desk'].includes(a.k)&&a.y>h.y&&Math.abs(a.x-h.x)<35)c.globalAlpha=.3;this.item(a);c.restore()}
  if(this.zone==='centro'&&!record.dry)for(let i=0;i<88;i++){let x=Math.floor((i*401-t*.027+7680000)%768),y=Math.floor((t*.24+i*127)%432);c.fillStyle='#b9daff3c';c.fillRect(x,y,1,4+i%4)}
  this.shot();if(this.challenge)this.meter();

 }
 buildSchool(){
  const floor=()=>{const surface=document.createElement('canvas');surface.width=7168;surface.height=832;
  const c=surface.getContext('2d');c.translate(3584,544);c.fillStyle='#622e39';c.fillRect(-1200,-544,2400,832);
  for(let y=-544;y<288;y+=13)for(let x=-1100+(y%2)*37;x<1180;x+=77){
   c.fillStyle=['#a35946','#974842','#ae6048'][Math.abs(x+y)%3];c.fillRect(x,y,76,12);
   c.fillStyle='#ffc77753';c.fillRect(x,y,75,1);c.fillRect(x+17,y+6,32,1)
  }
  return surface};
  const things=[],actions=[];
  const put=(x,y,k,label)=>{let a={x,y,k,label};things.push(a);if(label)actions.push(a)};
  for(let x of [-340,340])put(x,-154,'locker','Taquilla');
  for(let x of [-168,0,168])for(let y of [-66,86]){put(x,y,'desk','Estudiar');put(x,y+49,'chair','Sentarse')}
  put(-120,-171,'pot');put(120,-171,'pot');
  actions.push({x:-258,y:-162,k:'legacy',label:'Radio'},{x:258,y:-162,k:'exit',label:'Salir'});
  this.wall=Tinta.school(false);this.panel=Tinta.school(true);
  const room={things,actions};lazySurface(room,floor);return room
 }
 setup(){
  this.atlas=atlas();this.cast={};this.worlds={centro:{things:this.things,actions:this.actions,surface:this.surface,blocks:city}};
  const wardrobes=MotionNPC.assemble(this);this.cast=wardrobes.cast;this.schoolCast=wardrobes.cast;this.motionCast=wardrobes.motion;
  for(const k of ['panel','couch','table','radio','camera','net','shell','parasol','palm','goal'])this.props[k]=Tinta.nueva(k);
  coastProps(this.props);
  this.views={playa:Tinta.vista('playa'),afueras:Tinta.vista('afueras'),parque:Tinta.vista('parque'),instituto:Tinta.vista('instituto')};
  const aula=this.buildSchool();aula.blocks=[];aula.wall=this.wall;aula.panel=this.panel;this.worlds.aula=aula;
  for(let z of ['radio','cine','vestibulo','comedor','gym']){
   this.worlds[z]={blocks:[],things:[],wall:Tinta.interior(z,false),panel:Tinta.interior(z,true),actions:[-258,258].map(x=>({x,y:-162,k:'exit',label:'Salir'}))};
   lazySurface(this.worlds[z],()=>aula.surface)
  }
  for(const [z,list] of Object.entries(fincas)){
   const a=this.worlds[z]={blocks:list,things:[],actions:[]};
   lazySurface(a,()=>solar(z));
   for(const u of list){
    u.villa=z==="afueras";const facade=u.villa?chalet:Tinta.arquitectura;u.front=facade(u,false);u.side=facade(u,true);
    a.actions.push({x:u.x+u.w/2,y:u.y+18,k:u.kind,label:entries[u.kind]||u.sign,house:u})
   }
  }
  lazySurface(this.worlds.gym,()=>{const mat=document.createElement('canvas');mat.width=7168;mat.height=832;
  const g=mat.getContext('2d');g.drawImage(aula.surface,0,0);g.translate(3584,544);g.strokeStyle='#ffdea2';g.lineWidth=4;g.strokeRect(-358,-168,716,335);g.strokeRect(-100,-167,200,112);g.beginPath();g.arc(0,-55,74,0,Math.PI*2);g.stroke();return mat});
  const add=(z,x,y,k,label,more={})=>{const a=this.worlds[z],p={x,y,k,label,...more};a.things.push(p);if(label)a.actions.push(p)};
  const who=(z,name,x,y,stride=0)=>add(z,x,y,'npc',name,{skin:true,home:x,stride,distance:0,sign:1,pause:400+name.charCodeAt(0)%5*180});
  this.worlds.vestibulo.actions=[{x:-258,y:-162,k:'clase',label:'Aula 2º B'},{x:258,y:-162,k:'exit',label:'Salir'}];
  for(let x of [-340,340,-133,133])add('vestibulo',x,-147,'locker','Taquilla');
  for(let x of [-265,265])add('vestibulo',x,60,'bench','Sentarse');
  add('vestibulo',0,-132,'panel','Horarios');
  for(let x of [-290,-132,132,290]){
   for(let y of [-27,85]){add('comedor',x,y,'table','Menú');add('comedor',x,y+43,'chair','Sentarse')}
   add('gym',x,50,'bench','Gradas')
  }
  add('comedor',0,-127,'stand','Comer');add('gym',0,-148,'hoop','Entrenar');
  amueblar(this,add,who);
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
  for(let x of [-239,-101,101,239])add('radio',x,102,'couch','Sentarse');add('radio',143,-64,'radio','Emitir');
  for(let y of [-8,94])for(let x of [-238,-100,100,238])add('cine',x,y,'couch','Sentarse',{style:'cinema'});add('cine',300,156,'camera','Proyectar');
  for(let x of [-777,-567,-316,-187,193,282,560,740])add('afueras',x,x%2?-60:-244,'sakura');
  for(let x of [-290,289])add('afueras',x,11,'bench','Sentarse');
  for(let x of [-1499,-828,-710,-336,332,742,870,1450])for(let y of [-101,120])add('instituto',x,y,'sakura');
  for(let x of [-1430,-602,-372,391,623,1381])add('instituto',x,48,'bench','Sentarse');
  for(let x of [-1170,1140])add('instituto',x,-309,x<0?'hoop':'goal',x<0?'Lanzar':'Penalti');
  add('instituto',-487,-93,'fuente','Fuente');add('instituto',485,-100,'stand','Merienda');
  for(let [x,y,j] of [[-957,-103,1],[-853,-165,0],[-350,-80,1],[336,-130,0],[780,-103,1],[1142,-126,0]])add('playa',x,y,'palma'+j);
  for(let x of [-790,-198,676]){add('playa',x,-48,x===-198?'sol0':'sol1');add('playa',x+21,-6,'bench','Sentarse')}
  add('playa',-620,-103,'net','Sacar');add('playa',552,-262,'rod','Pescar');
  for(let x of [-395,74,845])add('playa',x,-214,'shell','Recoger',{found:record.shells.includes(x)});
  for(let x of [-725,-612,-515,-398,-294,-157,136,260,404,584,723])add('parque',x,-400+x%29,'tree');
  for(let x of [-349,325]){add('parque',x,48,'table','Merendar');add('parque',x+65,62,'chair','Sentarse')}
  for(let x of [-73,73])add('afueras',x,-28,'pot');
  for(let x of [-1530,-814,810,1550])for(let y of [-277,-190,-44])add('instituto',x,y,'bench','Gradas');
  for(let x of [-215,-142,142,215])add('instituto',x,-198,'pot');
  for(let x of [-655,-542,-248,221,478,667])for(let y of [-160,130])add('parque',x,y,'sakura');
  for(let x of [-410,360])add('parque',x,-12,'bench','Sentarse');
  add('parque',0,-110,'fuente','Fuente');add('parque',-546,38,'tea','Té');add('parque',530,45,'camera','Foto');
  for(let x of [-2310,-2040,2010,2290])add('centro',x,74,'lamp','Farola');
  World161.beachProps(add);add('parque',-730,60,'panel','Camino a la ciudad',{to:'centro'});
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
  let ys=indoor?[56,123,-40,-113,164]:[65,143,-83,198,-155];const slots=ys.flatMap(y=>xs.map(x=>[x,y]));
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
   const [x,y,stride]=spot,a=r.actor;Object.assign(a,{x,y,room:state.zone,home:x,homeY:y,axis:((Object.keys(this.roster).indexOf(n)%3===1)&&stride>0&&Array.from({length:7},(_,k)=>y-stride+2*stride*k/6).every(yy=>this.freeAt(state.zone,x,yy)))?"y":"x",stride,walk:false,facing:0,sign:1,aiZone:null,aiPath:[],pause:300+Object.keys(this.roster).indexOf(n)*63,distance:0});const w=this.worlds[state.zone];w.things.push(a);w.actions.push(a)
  }
  if(changes.length)this.refreshPeople();
 }
 advanceTo(t){
  record.time=Math.max(record.time,Math.min(1439,t));this.syncRoutines(true);save();this.say(hora()+' · '+faseTexto[periodo()]);
 }

 via(z,x,y){
  World161.enter(z);this.syncRoutines();this.zone=z;const w=this.worlds[z];blocks=w.blocks;
  this.roomPlan=w.plan||null;this.floorView=null;this.inside=!!w.wall||!!w.plan;this.wall=w.wall;this.panel=w.panel;
  this.refreshPeople();this.surface=w.plan?null:w.surface;
  this.player={x:x??puntos[z][0],y:y??puntos[z][1]};
  if(this.roomPlan&&FloorPlan.roomAt(this.roomPlan,this.player.x,this.player.y)?.id!==z)this.player={x:puntos[z][0],y:puntos[z][1]};
  if(this.inside&&!this.freeAt(z,this.player.x,this.player.y)){
   const start=this.player;let found=null;for(let r=12;r<=120&&!found;r+=12)for(let dy=-r;dy<=r&&!found;dy+=12)for(let dx=-r;dx<=r&&!found;dx+=12)if(Math.max(Math.abs(dx),Math.abs(dy))===r&&this.freeAt(z,start.x+dx,start.y+dy))found={x:start.x+dx,y:start.y+dy};if(found)this.player=found;
  }
  if(this.roomPlan&&!this.freeAt(z,this.player.x,this.player.y)){const p=puntos[z];this.player={x:p[0],y:p[1]}}
  if(this.roomPlan)this.floorView=FloorPlan.view(this);
  this.turn=0;this.flip=false;this.path=[];this.goal=this.seat=this.challenge=this.throwing=null;this.hits=[];this.pins=[];release();
  this.plan=false;this.placeName=null;this.dialog=false;
  el('leave').hidden=!this.inside;el('leave').textContent=this.roomPlan?(this.roomPlan.outside?'Salida':'Volver'):this.zone==='piso'?'Bajar':this.zone==='casa'?'Calle':'Volver';el('dialog').hidden=true;el('msg').textContent='';document.body.classList.remove('plan');
  this.cameras.main.fadeIn(190,13,22,44);
  record.area=z;save()
 }
 salir(direct=false){
  const last=record.returnTo,p=this.roomPlan;
  if(p){
   if(!direct){const parent={casa:'entrada',aseo:'entrada',cocina:'casa',piso:'entrada',zen:'piso',nara:'piso',mara:'piso',pasillo:'vestibulo',alaeste:'pasillo',aula:'pasillo',comedor:'pasillo',gym:'pasillo',biblioteca:'pasillo',radio:'alaeste',club:'alaeste',cine:'cinehall',laboratorio:'alaciencias',arte:'alaciencias',aula2:'alaciencias',salaestudio:'alaciencias',alaciencias:'pasillo',terraza:'torre',planta:'torre',vivienda:'planta',vecinos:'planta',estudio:'planta'}[this.zone];const a=this.actions.find(a=>p.outside?a.k==='exit':a.to===parent);if(a)this.walk(a.x,a.y,a);return}
   if(last&&(last.dest===this.zone||p.outside===last.zone))return this.via(last.zone,last.x,last.y)
   if(p.outside)return this.via(p.outside);
   return;
  }
  if(last?.dest===this.zone){this.via(last.zone,last.x,last.y);return}
  this.via(interiores[this.zone]?.[1]||({radio:'instituto',aula:'vestibulo',vestibulo:'instituto',gym:'instituto',comedor:'instituto',cine:'centro'})[this.zone]||'afueras')
 }
 talk(title,txt,choices){
  this.dialog=true;release();this.goal=null;this.path=[];el('msg').textContent='';
  el('dialog').hidden=false;el('speaker').textContent=title;el('line').textContent=txt;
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
  if(a.k==='couch'||a.k==='armchair'){this.seat=this.player;this.player={x:a.x+(a.style==='cinema'?-23:a.facing==='right'?5:a.facing==='left'?-5:0),y:a.y+6};this.turn=a.style==='cinema'?2:a.facing?1:0;this.flip=a.facing==='left';return true}
  if(a.k==='shell'){
   if(!a.found){a.found=true;record.shells.push(a.x);save();this.actions=this.actions.filter(o=>o!==a);this.things=this.things.filter(o=>o!==a)}
   this.say(record.shells.length===3?'Colección completa · Nácar, espiral y estrella':'Conchas · '+record.shells.length+' de 3');return true
  }
  if(a.k==='panel'){this.talk('Instituto · Actividades','Entrada → Pasillo principal. Aula 2º B, biblioteca, comedor y gimnasio. Ala este: radio y música. Ala norte: ciencias, arte, aula 2º A y sala común.');return true}
  if(this.zone==='comedor'&&['stand','table'].includes(a.k)){
   this.talk('Menú del día','¿Qué quieres para el recreo?', ['Onigiri','Fruta','Bocadillo'].map(item=>[item,()=>{record.lunch=item;save();this.say(item+' en la mochila')} ]));return true}
  if(a.k==='camera'){this.cameras.main.flash(260,255,234,167);this.say(this.zone==='cine'?'Sesión de medianoche · La isla de sal':'Foto de '+zonasTitulo[this.zone]);return true}
  if(a.k==='locker'){a.open=!a.open;this.say('Ensayo del club de radio · Ala este');return true}
  if(a.k==='light'){a.bright=!a.bright;return true}
  const line={table:'Mara ha preparado té y tostadas con miel.',tea:'Una taza de té bajo los cerezos.',faro:'La puerta está oxidada. El mar retumba bajo los peldaños.',radio:this.zone==='casa'?'La aguja está atascada en el 71.2.':'Estás en el aire, Zen. ¡Saluda a 2º B!',desk:'Horario · Lengua, dibujo y recreo en el patio.',stand:'El bocadillo del día lleva queso y tomate.'}[a.k];
  if(line){this.say(line);return true}
  return false
 }
 backdrop(){
  const c=this.c;
  if(this.inside){
   const [x,y,k]=this.project(-417,-194),end=this.project(417,-194)[0],h=166;
   c.fillStyle='#191626';c.fillRect(0,0,768,432);
   c.drawImage(this.wall,x,y-h,end-x,h);
   for(let j=y;j<432;j++){
    const z=(j-y)/.55-194,v=this.span(z),l=Math.round(384+(-417-this.eye())*v),right=Math.round(384+(417-this.eye())*v);
    c.drawImage(this.surface,this.surface.width/2-417,544+Math.floor(z),834,1,l,j,right-l,1);
    if(j<y+24){c.fillStyle='rgba(36,15,37,'+(y+24-j)/62+')';c.fillRect(l,j,right-l,1)}
   }
   for(let edge of [-417,417]){
    const left=edge<0,u=left?x:end;
    for(let i=left?0:u;i<(left?u:768);i++){
     let depth=((i-384)/(edge-this.eye())-.84)/.00094;
     let bottom=Math.round(184+depth*.55),v=Math.ceil(h+depth*.085);
     c.drawImage(this.panel,sat(Math.floor(depth),0,397),0,1,255,i,bottom-v,1,v);if(!left){c.fillStyle='#19233417';c.fillRect(i,bottom-v,1,v)}
    }
   }
   // Las jambas, umbrales y juntas encajan en el mismo suelo proyectado.
   RoomArchitecture.finish(this);
   if(interiores[this.zone]&&!interiores[this.zone][4].length){
    const [ex,ey]=this.project(0,172);c.fillStyle='#552438';c.fillRect(ex-63,ey-18,126,29);c.fillStyle='#ffd49a';c.font='bold 14px monospace';c.textAlign='center';c.fillText('SALIR',ex,ey+1)
   }
   for(let to of this.actions.filter(a=>a.k==='legacy'||a.k==='clase'||a.k==='exit'||a.k==='door')){
    let [u,b]=this.project(to.x,to.y===172?172:-194);this.hits.push({x:u-36*k,r:u+36*k,y:b-(to.y===172?25:113),b:b+9,to})
   }
  }else{
   if(this.zone==='centro'&&this.player.x>900)for(let j=0;j<110;j++){
    const u=1308+(j*71)%332,z=-301+j*53%308;if(u>1400&&u<1572&&z> -220)continue;
    let [x,y,s]=this.project(u,z);c.fillStyle=j%3?'#98c9fb76':'#ffb89099';c.fillRect(x+Math.round(4*Math.sin(j+this.t*.002)),y,Math.round((5+j%13)*s),1)
   }
   if(record.stage===9)for(let j=0;j<3;j++){
    let f=(this.t/2200+j/3)%1;
    c.fillStyle=['#ffda80','#7bfdff','#ff93c2'][j];c.globalAlpha=1-f;
    for(let i=0;i<32;i++)c.fillRect(Math.floor(123+j*238+Math.cos(i*2.4)*f*(42+i)),Math.floor(69+Math.sin(i*2.4)*f*(42+i)+30*f*f),3,3);
    c.globalAlpha=1
   }
  }
 }
 patrol(dt){Living161.patrol(this,dt)}
 special(a){
  if(!['hoop','goal','net','rod'].includes(a.k))return false;
  this.source=a;this.challenge=a.k;this.since=this.t;this.say('Pulsa en la zona dorada');return true
 }
 needle(){return Math.abs(((this.t-this.since)/1150)%2-1)}
 meter(){
  const c=this.c;c.fillStyle='#0c1125';c.fillRect(263,81,242,46);
  c.fillStyle='#fff0c1';c.textAlign='center';c.font='bold 14px monospace';c.fillText(({game:'PULSO NEÓN',rod:'RECOGE EL SEDAL',net:'SAQUE',goal:'PENALTI',hoop:'TIRO LIBRE'})[this.challenge],384,99);
  c.fillStyle='#485672';c.fillRect(274,107,220,12);c.fillStyle='#efac45';c.fillRect(353,107,62,12);c.fillStyle='#fff';c.fillRect(271+Math.round(220*this.needle()),104,6,18)
 }
 finish(){
  const stat=({game:'arcade',rod:'carp',hoop:'baskets',net:'voley',goal:'goles'})[this.challenge],rod=this.challenge==='rod',ok=Math.abs(this.needle()-.5)<.14;this.challenge=null;
  record.energy=Math.max(0,record.energy-4);save();this.throwing=stat==="arcade"?null:{x:this.source.x,y:this.source.y,t:this.t,rod,ok};
  if(ok){record[stat]++;save()}
  this.say(ok?({arcade:'¡Pulso perfecto!',carp:'¡Carpa!',baskets:'¡Canasta!',voley:'¡Punto!',goles:'¡Gol!'})[stat]+' · '+record[stat]:'Por poco. Pulsa de nuevo para repetir.')
 }
 atmosphere(){
  const c=this.c;
  if(this.inside)return;
  if(this.player.x< -640){
   for(let j=0;j<2;j++){
    const [l,b,s]=this.project(-1496+175*j,-157),[r]=this.project(-1321+175*j,-157);
    if(b>560)continue;
    for(let i=0;i<101;i++){
     const x=Math.round(l+(r-l)*i/100),y=Math.round(b-s*(151-19*Math.sin(Math.PI*i/100)));
     c.fillStyle='#241835';c.fillRect(x,y,Math.ceil((r-l)/100),2);
     if(i%20===10){c.fillRect(x,y,2,7);c.fillStyle=j?'#f6716e':'#ffb849';c.fillRect(x-5,y+6,11,15);c.fillStyle='#fffab0';c.fillRect(x-2,y+7,5,12);this.halo(x,y+12,20,'#ff9944',.5)}
    }
    for(let x of [-1496+175*j,-1321+175*j]){let [u,y]=this.project(x,-157);c.fillStyle='#392037';c.fillRect(u-2,y-153*s,4,153*s)}
   }
  }
  if(this.player.x>380){
   for(let i=0;i<40;i++){
    let [x,y,s]=this.project(636+(i*193)%1130,33-(i*29)%300);
    let z=Math.round(y-s*(12+39*(1+Math.sin(i+this.t*.001))));
    if(x<0||x>768||z>440)continue;
    this.halo(x,z,9,'#c8d762',.42);c.fillStyle='#fffd9a';c.fillRect(x,z,2,2)
   }
  }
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
   b=Math.round((z-46*k)*(1-f)+(b-74*s)*f-96*Math.sin(f*Math.PI));
   for(let i=-9;i<=9;i++){let w=Math.floor(Math.sqrt(81-i*i));c.fillStyle=Math.abs(i)>7||!i?'#422248':'#ff8b38';c.fillRect(u-w,b+i,2*w+1,1)}
   c.fillStyle='#632a39';c.fillRect(u-1,b-8,2,17)
  }
 }
 tide(){
  const c=this.c;
  for(let j=0;j<3;j++)for(let u=-920;u<=920;u+=6){
   let a=this.player.x+u,phase=this.t*.0014+a*.02+j*.8;
   let [x,y,k]=this.project(a,shore(a)+18*Math.sin(phase)-41*j);
   c.fillStyle=j?'#dafff799':'#fff3ce';c.fillRect(x,y,Math.ceil(k*6),j?1:2)
  }
  for(let i=0;i<7;i++){let x=Math.round((i*99+this.t*.029)%840)-34,y=Math.round(78+19*Math.sin(i+this.t*.0013));c.fillStyle='#442957';for(let j=-7;j<=7;j++)c.fillRect(x+j,y-Math.round(Math.abs(j)*(.25+.35*Math.cos(this.t*.007+i))),1,2)}
 }

}
el('full').onclick=async()=>{
 try{if(document.fullscreenElement||document.webkitFullscreenElement)await (document.exitFullscreen||document.webkitExitFullscreen).call(document);else{let root=document.documentElement;await (root.requestFullscreen||root.webkitRequestFullscreen).call(root);try{await screen.orientation.lock('landscape')}catch{}}}
 catch{el('msg').textContent='Pantalla completa no disponible en este navegador';setTimeout(()=>el('msg').textContent='',3550)}
};
new Phaser.Game({type:Phaser.CANVAS,parent:'scene',width:768*RENDER_SCALE,height:432*RENDER_SCALE,pixelArt:true,roundPixels:true,backgroundColor:'#101331',scale:{mode:Phaser.Scale.FIT,autoCenter:Phaser.Scale.CENTER_BOTH},scene:[Noche]})
