'use strict';
const volver=location.search==='?desde=luz'?'../luz/#instituto':location.search==='?desde=paseo'?'../paseo/#instituto':'../';if(volver!=='../')document.querySelector('header a').href=volver;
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
el('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{el('msg').textContent='El navegador no admite pantalla completa.'}};
class Aula extends Phaser.Scene{
 preload(){
  this.load.tilemapTiledJSON('map','aula.tmj');
  this.load.image('tile','tiles.png');
  this.load.atlas('props','objetos.png','objetos.json');
  this.load.spritesheet('zen','../motion.png',{frameWidth:48,frameHeight:80});
  this.load.on('loaderror',f=>el('task').textContent='Error de carga · '+f.key)
 }
 piece(name,x,y,z){return this.add.image(x,y,'props',name).setOrigin(.5,1).setDepth(z??y)}
 create(){
  const m=this.make.tilemap({key:'map'});m.createLayer('Aula',m.addTilesetImage('madera','tile'),0,0);
  this.stage=0;this.items=[];this.seat=null;this.steps=0;this.facing=0;this.busy=false;
  this.cameras.main.setBounds(0,0,768,432);
  this.keys=this.input.keyboard.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT,E,SPACE');
  this.input.keyboard.on('keydown',e=>{if(!e.repeat&&['KeyE','Space'].includes(e.code)){e.preventDefault();this.use()}});
  el('use').onclick=()=>this.use();
  el('zoom').onclick=()=>{let close=this.cameras.main.zoom===1;this.cameras.main.setZoom(close?1.5:1);el('zoom').textContent=close?'−':'＋'};
  this.piece('clock',489,42,13);
  this.piece('poster',259,90,13);this.piece('poster',503,113,13);
  this.piece('vine',116,78,13);this.piece('vine',642,78,13);
  this.piece('pot',707,145,151).setScale(.65);
  this.hands=this.piece('hands',0,0,0).setVisible(false);
  this.knees=this.piece('knees',0,0,0).setVisible(false);
  for(let j=0;j<20;j++){
   this.add.rectangle(16+j*2,280,2,272,0x481934,.21-j*.01).setDepth(4);
   this.add.rectangle(751-j*2,280,2,272,0x481934,.21-j*.01).setDepth(4)
  }
  this.add.rectangle(384,153,736,18,0x552738,.24).setDepth(1);
  this.add.rectangle(384,160,736,6,0x552738,.09).setDepth(1);
  for(let o of m.getObjectLayer('Muebles').objects){
   const {x,y,width:w,height:h,name:k}=o,u=x+w/2,v=y+h;
   let d=v,foot=v;
   if(['door','window0','window2','board'].includes(k)){foot=135;d=10}
   if(k==='chair')foot=v+3;
   const obj={x,y,w,h,k,u,v,on:false};
   if(k==='radio')this.piece('desk',u,v,v-1);
   const img=this.piece(k,u,k==='radio'?v-36:foot,d);obj.img=img;
   if(d>10)this.add.ellipse(u,v-1,w+11,h*.78,0x54283a,.32).setDepth(3);
   if(k==='desk'&&((u===154&&v<300)||(u===520&&v>300)||(u===248&&v>300)))this.piece('bag',u-33,v-1,v+.5);
   if(k==='desk'&&((u===248&&v<300)||(u===614&&v>300)))this.piece('notebook',u-7,v-30,v+.6);
   if(k==='desk'&&u!==248&&!(u===614&&v>300))this.piece('book',u+(u<384?-19:19),v-30,v+.1);
   if(k==='board')this.chalk=this.piece('chalk',390,116,12).setVisible(false);
   if(k.startsWith('window')){
    obj.blind=this.piece('shade',u,124,11).setOrigin(.5,0).setY(30).setScale(1,.01);
    const rays=this.add.graphics().setDepth(2);
    for(let i=0;i<3;i++)for(let j=0;j<2;j++){
     let a=x+16+i*39-j*22,b=151+j*60;
     rays.fillStyle(0xffdf83,j?.21:.35).fillPoints([{x:a,y:b},{x:a+34,y:b},{x:a+15,y:b+55},{x:a-19,y:b+55}],true)
    }
    obj.rays=rays;
   }
   if(k==='tank'){
    this.fish=this.piece('fish',u-30,v-54,v+.1);
    this.swim=this.tweens.add({targets:this.fish,x:u+30,duration:2900,yoyo:true,repeat:-1,ease:'Sine.inOut',onYoyo:()=>this.fish.setFlipX(true),onRepeat:()=>this.fish.setFlipX(false)});
    for(let i=0;i<4;i++){let p=this.add.circle(u+24+i*2,v-49,1,0xc0fff0).setDepth(v+.2);this.tweens.add({targets:p,y:v-71,alpha:0,duration:1400,delay:i*350,repeat:-1})}
   }
   this.items.push(obj)
  }
  this.shadow=this.add.ellipse(384,285,32,8,0x371b2d,.4).setDepth(5);
  this.hero=this.add.sprite(384,286,'zen',162).setOrigin(.5,.975).setDepth(286);
  this.cameras.main.startFollow(this.hero,true,1,1);
  this.marker=this.add.graphics().setDepth(520);this.marker.fillStyle(0x482536).fillTriangle(-7,-5,7,-5,0,4);this.marker.fillStyle(0xffdf83).fillTriangle(-5,-4,5,-4,0,2);
  this.motes=Array.from({length:24},(_,i)=>this.add.rectangle(0,0,i%3?1:2,2,0xffefb5).setDepth(500));
  this.route=[];
  this.input.on('pointerdown',p=>{
   if(this.busy||this.seat)return;
   const point=this.cameras.main.getWorldPoint(p.x,p.y);
   const item=this.items.filter(a=>a.img.getBounds().contains(point.x,point.y)).sort((a,b)=>b.img.depth-a.img.depth)[0];
   this.walkTo(point,item)
  });
  this.step(0)
 }
 step(n){this.stage=n;el('task').innerHTML='<b>2B</b>　'+['Busca tiza en la taquilla','Dibuja en la pizarra','Siéntate en un pupitre','Recreo · Explora el aula'][n]}
 say(text){el('msg').textContent=text;this.notice?.remove();this.notice=this.time.delayedCall(2300,()=>el('msg').textContent='')}
 // Busca el recorrido libre más corto hasta una posición desde la que se pueda usar el objeto.
 walkTo(point,item){
  const first={x:this.hero.x,y:this.hero.y},queue=[first],seen=new Set();
  this.route=[];this.target=null;
  for(let i=0;i<queue.length;i++){
   let n=queue[i];
   if(item?this.nearest(n)===item:Math.hypot(n.x-point.x,n.y-point.y)<7){
    while(n.prev){this.route.push(n);n=n.prev}
    this.target=item;return
   }
   for(const [u,v] of [[6,0],[-6,0],[0,6],[0,-6]]){
    const x=n.x+u,y=n.y+v,key=Math.round(x)+1024*Math.round(y);
    if(!seen.has(key)&&this.free(x,y)){seen.add(key);queue.push({x,y,prev:n})}
   }
  }
  if(item)this.say('Acércate un poco más.')
 }
 nearest({x,y}=this.hero){
  let best=null,score=Infinity;
  for(let a of this.items){
   const dx=Math.max(Math.abs(x-a.u)-a.w/2,0),dy=Math.max(a.y-y,y-a.v,0),d=Math.hypot(dx,dy);
   if(d>37)continue;
   let rank=d+.18*Math.abs(x-a.u);
   if(a.k==='desk'||a.k==='chair')rank+=4;
   if(rank<score){score=rank;best=a}
  }return best
 }
 label(a){
  if(this.seat)return 'Levantarse';
  if(!a)return 'Ayuda';
  return ({door:'Al barrio',desk:'Sentarse',chair:'Sentarse',board:this.chalk.visible?'Borrar':'Dibujar',locker0:a.on?'Cerrar':'Abrir',radio:a.on?'Apagar radio':'Encender radio',shelf:'Leer',tank:'Dar comida',pot:'Regar'})[a.k]||(a.on?'Subir persiana':'Bajar persiana')
 }
 use(){
  if(this.busy)return;this.route=[];this.target=null;
  if(this.seat){this.sit(null);return}
  const a=this.nearest();if(!a)return this.say('Toca un mueble para ir hasta él y usarlo. También puedes usar el joystick.');
  const {k,u,v,img}=a;
  if(k==='door'){location.href=volver;return}
  if(k==='desk'||k==='chair')return this.sit(k==='chair'?a:this.items.find(b=>b.k==='chair'&&b.u===u&&b.v===v-25));
  if(k==='board'){
   if(!this.stage)return this.say('Falta tiza. Mira en la taquilla de la derecha.');
   const show=!this.chalk.visible;this.busy=true;this.chalk.setVisible(true);
   const p={width:show?0:99};this.tweens.add({targets:p,width:show?99:0,duration:750,onUpdate:()=>this.chalk.setCrop(0,0,Math.floor(p.width),56),onComplete:()=>{this.chalk.setVisible(show);this.busy=false;if(show&&this.stage===1)this.step(2)}});return
  }
  if(k==='locker0'){
   a.on=!a.on;img.setFrame(a.on?'locker1':'locker0');
   if(!this.stage){this.step(1);this.say('Has encontrado una caja de tizas.')}return
  }
  if(k==='shelf'){this.say('Diario del club · «El último tren cruzó el lago al atardecer».');return}
  if(k==='radio'){
   a.on=!a.on;if(!a.on){this.song?.remove();return}
   const ac=this.sound.context;
   if(ac?.state==='suspended')ac.resume();
   let i=0;const play=()=>{
    if(ac){let osc=ac.createOscillator(),gain=ac.createGain();osc.type='triangle';osc.frequency.value=[330,392,494,587,494,392,294,392][i++%8];gain.gain.setValueAtTime(.065,ac.currentTime);gain.gain.exponentialRampToValueAtTime(.0001,ac.currentTime+.4);osc.connect(gain);gain.connect(ac.destination);osc.start();osc.stop(ac.currentTime+.42)}
    const n=this.add.text(u+12,v-79,'♪',{fontSize:'17px',color:'#ffe89f',stroke:'#342036',strokeThickness:3}).setDepth(450);this.tweens.add({targets:n,y:n.y-28,x:n.x+13,alpha:0,duration:830,onComplete:()=>n.destroy()})
   };play();this.song=this.time.addEvent({delay:390,callback:play,loop:true});return
  }
  if(k==='tank'||k==='pot'){
   if(a.wet)return;a.wet=true;const water=k==='pot';
   for(let i=0;i<10;i++){let p=this.add.rectangle(u+Math.random()*32-16,v-(water?86:70),2,water?5:2,water?0x8cf5ff:0xffdd68).setDepth(460);this.tweens.add({targets:p,y:p.y+(water?54:21),alpha:0,delay:64*i,duration:water?420:940,onComplete:()=>p.destroy()})}
   if(water)this.tweens.add({targets:img,angle:4,yoyo:true,repeat:3,duration:140});else this.swim.timeScale=3;
   this.time.delayedCall(1800,()=>{a.wet=false;if(!water)this.swim.timeScale=1});return
  }
  a.on=!a.on;this.tweens.killTweensOf([a.blind,a.rays]);
  this.tweens.add({targets:a.blind,scaleY:a.on?1:.01,duration:470});this.tweens.add({targets:a.rays,alpha:a.on?0:1,duration:470})
 }
 sit(chair){
  const h=this.hero;this.busy=true;release();
  this.hands.visible=this.knees.visible=false;h.setCrop();
  if(chair){this.seat={x:h.x,y:h.y};this.facing=0;h.setFlipX(false).setFrame(162);h.setDepth(chair.v+1);this.shadow.visible=false}
  const target=chair?{x:chair.u,y:chair.v+8}:this.seat;
  this.tweens.add({targets:h,x:target.x,y:target.y,duration:240,ease:'Sine.inOut',onComplete:()=>{
   this.busy=false;
   if(!chair){this.seat=null;this.shadow.visible=true;h.setCrop();return}
   h.setCrop(0,0,48,57);
   this.hands.setPosition(chair.u,chair.v-9).setDepth(chair.v+27).setVisible(true);
   this.knees.setPosition(chair.u,chair.v+24).setDepth(chair.v+2).setVisible(true);
   if(this.stage===2){this.step(3);this.say('¡Listo! El dibujo está terminado.')}
  }})
 }
 free(x,y){
  return x>=27&&x<=741&&y>=151&&y<=403&&!this.items.some(a=>x>a.x-8&&x<a.x+a.w+8&&y>a.y-4&&y<a.v+4)
 }
 update(t,dt){
  const h=this.hero;
  if(!this.busy&&!this.seat){
   const key=this.keys,down=(a,b)=>+(key[a].isDown||key[b].isDown);
   let dx=down('D','RIGHT')-down('A','LEFT')+stick[0],dy=down('S','DOWN')-down('W','UP')+stick[1];
   let speed=.16*Math.min(dt,60)/Math.max(1,Math.hypot(dx,dy)),x=h.x,y=h.y;
   if(dx||dy){this.route=[];this.target=null}
   else if(this.route.length){
    const n=this.route[this.route.length-1],len=Math.hypot(n.x-x,n.y-y);
    speed=Math.min(len,speed);dx=(n.x-x)/(len||1);dy=(n.y-y)/(len||1);
    if(speed===len)this.route.pop()
   }else if(this.target){
    const target=this.target;this.target=null;
    if(this.nearest()===target){this.use();return}
   }
   if(dx||dy){this.facing=Math.abs(dx)>Math.abs(dy)?1:dy>0?0:2;h.flipX=this.facing===1&&dx<0}
   if(this.free(x+dx*speed,y))h.x+=dx*speed;
   if(this.free(h.x,y+dy*speed))h.y+=dy*speed;
   const delta=Math.hypot(x-h.x,y-h.y);this.steps+=delta;
   h.setDepth(h.y);this.shadow.setPosition(h.x,h.y-1);
   h.setFrame(162+18*this.facing+(delta?6+Math.floor(this.steps/10)%12:Math.floor(t/370)%6))
  }else if(this.seat&&!this.busy)h.setFrame(162+Math.floor(t/380)%6);
  const a=this.nearest(),label=this.label(a);if(el('use').textContent!==label)el('use').textContent=label;
  this.marker.visible=!!a&&!this.seat&&!this.busy;
  if(a)this.marker.setPosition(a.u,Math.max(46,a.img.y-a.img.height-6)+Math.sin(t/210)*2);
  this.motes.forEach((p,i)=>{p.x=60+(i*137+t*.007)%630;p.y=132+(i*71+t*.012)%253;p.alpha=.37+.29*Math.sin(t*.002+i)})
 }
}
new Phaser.Game({type:Phaser.CANVAS,parent:'scene',width:768,height:432,pixelArt:true,roundPixels:true,backgroundColor:'#221b2a',scale:{mode:Phaser.Scale.FIT,autoCenter:Phaser.Scale.CENTER_BOTH},scene:Aula})
