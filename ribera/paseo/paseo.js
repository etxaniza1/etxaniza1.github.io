'use strict';
const el=id=>document.getElementById(id);
let stick=[0,0],finger=null;
function release(){stick=[0,0];finger=null;el('dot').style.transform=''}
const pad=el('pad');
pad.onpointerdown=e=>{finger=e.pointerId;pad.setPointerCapture(finger);pad.onpointermove(e)};
pad.onpointermove=e=>{
 if(finger!==e.pointerId)return;
 const b=pad.getBoundingClientRect(),dx=e.clientX-b.x-b.width/2,dy=e.clientY-b.y-b.height/2,d=Math.max(b.width*.3,Math.hypot(dx,dy));
 stick=[dx/d,dy/d].map(v=>Math.abs(v)<.21?0:v);
 el('dot').style.transform='translate('+stick[0]*59+'%,'+stick[1]*59+'%)'
};
pad.onpointerup=pad.onpointercancel=pad.onlostpointercapture=window.onblur=release;
const rooms={paseo:'Ribera',hall:'Instituto',biblioteca:'Biblioteca',mika:'Mika 24/7',club:'Club del lago'};
const states={bread:false,paid:false,done:false,fish:0};
let arrival=['paseo',480,430],zoom=1;
if(location.hash==='#instituto'){
 arrival=['hall',608,182];try{Object.assign(states,JSON.parse(sessionStorage.getItem('ribera-paseo')))}catch{}
 history.replaceState(null,'',location.pathname)
}
class Barrio extends Phaser.Scene{
 preload(){
  this.load.spritesheet('people','../motion.png',{frameWidth:48,frameHeight:80});
  this.load.image('suelo','tiles.png');this.load.atlas('props','objetos.png','objetos.json');this.load.atlas('class','../aula/objetos.png','../aula/objetos.json');
  for(const name in rooms)this.load.tilemapTiledJSON(name,name+'.tmj')
 }
 create(){
  release();this.route=[];this.seat=this.target=null;this.steps=this.dir=0;this.lock=false;this.items=[];this.fade=[];this.lights=[];
  this.room=arrival[0];this.out=this.room==='paseo';
  const m=this.make.tilemap({key:this.room});m.createLayer('Suelo',m.addTilesetImage('barrio','suelo'),0,0);
  this.keys=this.input.keyboard.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT');
  this.input.keyboard.on('keydown',e=>{if(!e.repeat&&['KeyE','Space'].includes(e.code)){e.preventDefault();this.use()}});
  el('use').onclick=()=>this.use();el('guide').onclick=()=>this.say(this.out?'Instituto a la izquierda y tienda a la derecha. Baja por las escaleras al parque. El club está a la derecha del muelle.':'Toca un objeto para usarlo. Sal por la alfombra de abajo.');
  el('zoom').onclick=()=>{zoom=zoom===1?1.38:1;el('zoom').textContent=zoom===1?'＋':'−';this.cameras.main.setZoom(zoom)};
  if(this.out)this.garden(m);
  else{
   for(let i=0;i<8;i++){this.add.rectangle(16+i*3,275,3,285,0x542345,.25-i*.03);this.add.rectangle(751-i*3,275,3,285,0x542345,.25-i*.03)}
   this.add.rectangle(384,152,736,15,0x522138,.17);
   this.add.rectangle(384,398,136,35,0x693849).setStrokeStyle(3,0xe1ad69);
   this.label(384,396,'▼  SALIR',14,3)
  }
  for(const o of m.getObjectLayer('Piezas').objects)this.place(o);
  this.shadow=this.add.ellipse(0,0,31,9,0x261737,.38).setDepth(4);
  this.h=this.add.sprite(arrival[1],arrival[2],'people',162).setOrigin(.5,.975);
  this.cameras.main.setBounds(0,0,m.widthInPixels,m.heightInPixels).setZoom(zoom).startFollow(this.h,true,1,1,0,this.out?72:0);
  this.mark=this.add.graphics().setDepth(1700).fillStyle(0x482536).fillTriangle(-8,-6,8,-6,0,5).fillStyle(0xffdf83).fillTriangle(-6,-5,6,-5,0,3);
  this.input.on('pointerdown',p=>{
    if(this.seat||this.lock)return;
    const {x,y}=this.cameras.main.getWorldPoint(p.x,p.y);
    const target=this.items.filter(a=>a.act&&a.hit.contains(x,y)).sort((a,b)=>b.v-a.v)[0];
    this.path(x,y,target)
  });
  this.hud();this.cameras.main.fadeIn(180,35,25,40)
 }
 hud(){
  const place=this.out&&this.h.y>610?'Parque':rooms[this.room];
  const hint=states.done?'Merienda entregada':states.paid?'Busca a Mika en el club':states.bread?'Paga en caja':'Compra pan en la tienda';
  el('task').innerHTML='<b>'+place+'</b> · '+hint+(states.fish?' · '+states.fish+' 🐟':'')
 }
 say(s){el('msg').textContent=s;this.timer?.remove();this.timer=this.time.delayedCall(3050,()=>el('msg').textContent='')}
 label(x,y,s,size,z){return this.add.text(x,y,s,{fontFamily:'monospace',fontSize:size+'px',fontStyle:'bold',color:'#ffe9b0',stroke:'#3d2936',strokeThickness:2}).setOrigin(.5).setDepth(z)}
 img(k,x,y,z){return this.add.image(x,y,this.textures.get('props').has(k)?'props':'class',k).setOrigin(.5,1).setDepth(z??y)}
 garden(m){
  for(let i=0;i<32;i++)if(i<15||i>16)this.img('ribera',24+48*i,897,2);
  for(let y=38;y<55;y++)for(let x=0;x<96;x++){
   const k=m.getTileAt(x,y).index;
   if(k<4||k>6)continue;
   if((x*331+y*23)%11===0)this.img('hierba',x*16+9,y*16+15,2);
   for(const [u,v] of [[0,1],[0,-1],[1,0],[-1,0]]){
    const t=m.getTileAt(x+u,y+v)?.index;if(t!==7&&t!==8)continue;
    for(let i=0;i<16;i+=2){
     const n=2+((x*173+y*73+i*19)%5);
     const a=x*16+(u?8+u*7:i),b=y*16+(v?8+v*7:i);
     this.add.rectangle(a,b,u?n:2,v?n:2,0xb39351).setDepth(1)
    }
   }
  }
  for(let i=0;i<16;i++)if(i!==7&&i!==8){
   this.add.rectangle(i*96+48,884,96,12,0x50404c);this.add.rectangle(i*96+48,890,96,2,0xaed8bd)
  }
  for(let i=0;i<110;i++){
   const x=(i*173)%1520;if(x>690&&x<834)continue;
   const wave=this.add.rectangle(x,899+i*43%152,6+i%18,2,0xb5e0c3,.58);
   this.tweens.add({targets:wave,x:x+12,alpha:.04,duration:900+i%7*145,yoyo:true,repeat:-1})
  }
  for(let i=0;i<65;i++){const x=i*347%1536,y=600+i*79%255;let p=this.add.rectangle(x,y,4,3,i%2?0xffbc53:0xbf5b37).setDepth(1270);
   this.tweens.add({targets:p,x:x+62,y:y+75,angle:245,alpha:0,repeat:-1,delay:i*53,duration:2600+i%5*640})}
 }
 place(o){
  const k=o.name,u=o.x+o.width/2,v=o.y+o.height,a={k,u,v,w:o.width,h:o.height,act:o.type,title:o.properties[0].value};
  this.items.push(a);
  const pieces=[],put=(n,x,y)=>{const s=this.img(n,x,y,v);pieces.push(s);return s};
  if(k==='instituto'||k==='tienda'||k==='club'){
   let school=k==='instituto';
   if(school){
    for(let i=-240;i<=240;i+=96){put('ala',u+i,v);put('tejado',u+i,v-205)}
    put('torre',u,v);put('clock',u,v-223).setScale(1.34);pieces.push(this.label(u,v-130,'I N S T I T U T O',12,v));
    put('ac',u-201,v-251);put('ac',u+185,v-251)
   }else if(k==='tienda'){
    put('tejado',u-96,v-182);put('tejado',u,v-182);put('tejado',u+96,v-182);put('local',u,v);put('ac',u+85,v-224);
    pieces.push(this.label(u,v-151,'M I K A   24/7',23,v))
   }else put('club',u,v);
   a.hit=new Phaser.Geom.Rectangle(u-47,v-111,94,116);this.fade.push({a,pieces});a.pin=v-110;
   this.add.rectangle(u+6,v+5,a.w+12,16,0x402639,.23).setDepth(2)
  }else if(k==='salida'||k==='pesca'){
   a.hit=new Phaser.Geom.Rectangle(u-55,v-46,110,56);a.pin=v-50;if(k==='pesca')this.label(u,v-6,'PESCA',13,5)
  }else{
   const npc=k.startsWith('npc');
   a.img=npc?this.add.sprite(u,v,'people',Number(k[3])*54).setOrigin(.5,.975).setDepth(v):put(k,u,v);
   a.hit=a.img.getBounds();a.pin=a.hit.top-7;
   if(k.startsWith('arbol'))this.fade.push({a,pieces});
   if(k==='farol'){
    a.glow=this.add.circle(u,v-81,23,0xffdb70,.22).setDepth(v+.1);this.lights.push(a)
   }
   if(k==='tank'){
    const f=put('fish',u-30,v-53);
    a.swim=this.tweens.add({targets:f,x:u+30,duration:2800,yoyo:true,repeat:-1,onYoyo:()=>f.setFlipX(true),onRepeat:()=>f.setFlipX(false)})
   }
   if(k==='alfombra')a.img.depth=2;
   if(k==='cartel')this.label(u,v-45,v<600?'24/7 →':'MUELLE →',12,v+.1);
   if(k==='door')this.label(u,v-95,u<300?'LIBROS':'2B',14,v+.1);
   if(k==='board')this.label(u,v-46,'CLUB DEL LAGO\n  16:30   →',16,v+1);
   if(k==='escalera')a.img.depth=2;
   if(o.width&&k!=='muro')this.add.ellipse(u+4,v-1,Math.max(o.width,25)+11,Math.max(10,o.height*.71),0x382334,.29).setDepth(3)
  }
 }
 free(x,y){
  if(this.out){
   if(x<22||x>1514||y<72||y>1015||y>877&&(x<738||x>798))return false
  }else if(x<29||x>739||y<155||y>404)return false;
  return !this.items.some(a=>a.w&&Math.abs(x-a.u)<a.w/2+8&&y>a.v-a.h-4&&y<a.v+4)
 }
 nearest(x,y){
  let best=null,score=1e6;
  for(let a of this.items){
   if(!a.act)continue;
   const door=['hall','mika','club','biblioteca','aula'].includes(a.act);
   let dist=Math.hypot(Math.max(0,Math.abs(x-a.u)-(door?30:a.w/2)),door?Math.abs(y-a.v):Math.max(0,a.v-a.h-y,y-a.v));
   if(dist<45&&dist<score){score=dist;best=a}
  }return best
 }
 path(x,y,target){
  const first={x:this.h.x,y:this.h.y},q=[first],seen=new Set();this.route=[];this.target=null;
  for(let i=0;i<q.length;i++){
   let n=q[i];
   if(target?this.nearest(n.x,n.y)===target:Math.hypot(n.x-x,n.y-y)<9){
    while(n.prev){this.route.push(n);n=n.prev}this.target=target;return
   }
   for(let [a,b] of [[8,0],[-8,0],[0,8],[0,-8]]){
    const u=n.x+a,v=n.y+b,key=Math.round(u)+2048*Math.round(v);
    if(!seen.has(key)&&this.free(u,v)){seen.add(key);q.push({x:u,y:v,prev:n})}
   }
  }
  if(target)this.say('No hay paso hasta aquí.')
 }
 go(...next){this.lock=true;arrival=next;el('msg').textContent='';this.cameras.main.fadeOut(140,35,25,40);this.time.delayedCall(150,()=>this.scene.restart())}
 use(){
  if(this.lock)return;
  this.route=[];this.target=null;release();
  const h=this.h;
  if(this.seat){h.setPosition(...this.seat);this.seat=null;this.legs.destroy();h.setCrop();this.shadow.visible=true;return}
  let a=this.nearest(h.x,h.y);
  if(!a)return el('guide').onclick();
  const {act,u,v,img}=a;
  switch(act){
   case 'aula':try{sessionStorage.setItem('ribera-paseo',JSON.stringify(states))}catch{}location.href='../aula/?desde=paseo';return;
   case 'hall':case 'mika':case 'club':case 'biblioteca':return this.go(act,384,389);
   case 'salida':return this.room==='biblioteca'?this.go('hall',120,179):this.go('paseo',...({hall:[480,440],mika:[1152,440],club:[1280,861]})[this.room]);
   case 'banco':
    this.seat=[h.x,h.y];h.setPosition(u,v+8).setDepth(v+1).setFlipX(false).setFrame(162).setCrop(0,0,48,57);
    this.legs=this.img('knees',u,v+8,v+2);this.shadow.visible=false;break;
   case 'taquilla':a.open=!a.open;img.setFrame(a.open?'locker1':'locker0');break;
   case 'farol':a.glow.visible=!a.glow.visible;img.setTint(a.glow.visible?0xffffff:0x907c95);break;
   case 'flores':case 'peces':
    if(a.swim)a.swim.timeScale=3;
    this.time.delayedCall(1500,()=>{if(a.swim)a.swim.timeScale=1});
    for(let i=0;i<9;i++){let p=this.add.rectangle(u+Math.random()*34-17,v-76,3,5,a.swim?0xffba57:0x91e5ff).setDepth(v+1);this.tweens.add({targets:p,y:v-(a.swim?50:14),alpha:0,duration:600,delay:i*69,onComplete:()=>p.destroy()})}break;
   case 'compra':states.bread=true;this.say(states.paid?'Ya llevas la merienda.':'Pan de leche en la cesta. Paga en el mostrador derecho.');break;
   case 'caja':if(states.bread)states.paid=true;this.say(states.paid?'¡Gracias! El club está junto al lago.':'Elige primero el pan en una estantería.');break;
   case 'mikaNPC':states.done=states.paid;this.say(states.done?'Mika · ¡Llegas justo a tiempo para la merienda!':'Mika · ¿Podrías llevarme pan de la tienda?');break;
   case 'hablar':this.say(a.title+(a.title==='Nora'?' · La puerta derecha del instituto lleva al aula 2B.':' · Prueba a pescar al final del muelle.'));break;
   case 'aviso':this.say('Reunión del club · Trae pan de leche al embarcadero a las 16:30.');break;
   case 'guia':this.say(v<600?'← Instituto     •     Tienda →     •     Parque ↓':'Muelle →     •     Club al este del lago');break;
   case 'mapa':this.say('Mapa del lago · El muelle de pesca queda al oeste.');break;
   case 'libro':this.say(this.room==='club'?'Diario · Las garzas han vuelto al lago.':'Atlas · Entre la tienda y el instituto hay un atajo a la calle trasera.');break;
   case 'bebida':{let can=this.add.rectangle(u,v-16,9,14,0xdb4343).setStrokeStyle(2,0xffd982).setDepth(v+1);this.tweens.add({targets:can,y:v+10,duration:480,onComplete:()=>can.destroy()});this.say('Has sacado un zumo de melocotón.');break}
   case 'pesca':{this.lock=true;let f=this.img('fish',840,1034,1250);this.tweens.add({targets:f,x:768,y:968,angle:360,duration:950,onComplete:()=>{f.destroy();states.fish++;this.lock=false;this.hud();this.say('¡Has pescado una carpa!')}});break}
  }
  this.hud()
 }
 update(t,dt){
  let h=this.h;
  if(!this.seat&&!this.lock){
   const key=this.keys,down=(a,b)=>+(key[a].isDown||key[b].isDown);
   let dx=down('D','RIGHT')-down('A','LEFT')+stick[0],dy=down('S','DOWN')-down('W','UP')+stick[1];
   const x=h.x,y=h.y;let speed=.205*Math.min(dt,48)/Math.max(1,Math.hypot(dx,dy));
   if(dx||dy){this.route=[];this.target=null}
   else if(this.route.length){
    const n=this.route.at(-1),d=Math.hypot(n.x-x,n.y-y);speed=Math.min(speed,d);dx=(n.x-x)/(d||1);dy=(n.y-y)/(d||1);if(speed===d)this.route.pop()
   }else if(this.target){if(this.nearest(x,y)===this.target)this.use();this.target=null;return}
   if(dx||dy){this.dir=Math.abs(dx)>Math.abs(dy)?1:dy>0?0:2;h.flipX=this.dir===1&&dx<0}
   if(this.free(x+dx*speed,y))h.x+=dx*speed;
   if(this.free(h.x,y+dy*speed))h.y+=dy*speed;
   if((y>610)!==(h.y>610))this.hud();
   const delta=Math.hypot(x-h.x,y-h.y);this.steps+=delta;
   h.setDepth(h.y);this.shadow.setPosition(h.x,h.y-1);
   h.setFrame(162+18*this.dir+(delta?6+Math.floor(this.steps/11)%12:Math.floor(t/370)%6))
  }
  for(let {a,pieces} of this.fade){
   const fade=h.y<a.v&&h.y>a.v-(a.k.startsWith('arbol')?144:310)&&Math.abs(h.x-a.u)<Math.max(66,a.w/2+20);
   for(let p of pieces)p.alpha=fade?.28:1
  }
  for(let a of this.lights)a.glow.alpha=.23+.06*Math.sin(t*.004+a.u);
  for(let a of this.items)if(a.k.startsWith('npc'))a.img.setFrame(Number(a.k[3])*54+Math.floor(t/400+a.u)%6);
  const a=this.nearest(h.x,h.y),title=this.seat?'Levantarse':a?.title||'Ayuda';
  if(el('use').textContent!==title)el('use').textContent=title;
  this.mark.visible=!!a&&!this.seat;if(a)this.mark.setPosition(a.u,a.pin+Math.sin(t*.004)*3)
 }
}
if(!document.querySelector("base"))new Phaser.Game({type:Phaser.CANVAS,parent:'scene',width:768,height:432,pixelArt:true,roundPixels:true,backgroundColor:'#221b2a',scale:{mode:Phaser.Scale.FIT,autoCenter:Phaser.Scale.CENTER_BOTH},scene:Barrio})
