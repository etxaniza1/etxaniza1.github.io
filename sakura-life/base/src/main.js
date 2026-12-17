import {Avatar,defaults,keys,palettes,sanitize,drawPreview} from './avatar.js?v=4';
import {World,mapNames,assets} from './world.js?v=4';
const $=id=>document.getElementById(id);
let config={...defaults},active=false,dialog=false,minute=450,direction=2,current=null,previewTimer=null,quest=0,cash=25;
let joy={x:0,y:0,id:null},transitionedAt=0,previousConfig=null;
try{config=sanitize(JSON.parse(localStorage.getItem('sakura-avatar-v4')||'{}'))}catch{}
const labels={home:'Tu casa',street:'Barrio de los Olmos',school:'Instituto',cafe:'Cafetería'};
const objectives={home:'Sal de casa por la puerta.',street:'Ve al instituto.',school:'Habla con la profesora.',cafe:'Pide una merienda.'};
const controls=()=>{joy.x=joy.y=0;joy.id=null;$('stick').style.transform='translate(0,0)'};
function say(name,text){dialog=true;$('speaker').textContent=name;$('speech').textContent=text;$('dialog').hidden=false;$('hint').hidden=true;controls();}
function dismiss(){dialog=false;$('dialog').hidden=true;}
$('continuar').onclick=dismiss;
const npcLook=[
 {name:'Mika',face:'face3',hair:'hair5',hairColor:'#46332d',skin:'#e3ae89',eyes:'#4b8464',shirt:'cardigan',shirtColor:'#ad5d5e',pantsColor:'#454c61',body:'short'},
 {name:'Ren',face:'face2',hair:'hair7',skin:'#9a684d',shirt:'tee',shirtColor:'#e9e3d3',pantsColor:'#2b3038'},
 {name:'Nora',face:'face3',hair:'hair2',hairColor:'#bb8950',shirt:'longsleeve',shirtColor:'#82749a',pantsColor:'#766554'},
 {name:'Hugo',face:'face2',hair:'hair3',skin:'#bd8966',shirt:'polo',shirtColor:'#485e59'},
 {name:'Leo',face:'face1',hair:'hair6',skin:'#754d3b',shirt:'tee',shirtColor:'#b08e58'},
 {name:'Aiko',face:'face3',hair:'hair4',hairColor:'#211c20',shirt:'cardigan',shirtColor:'#527a9a'}
];
class Room extends Phaser.Scene{
 constructor(){super('Room')}
 init(data){this.zone=data.zone||'home';this.entry=data.spawn||'entry'}
 preload(){
  this.load.on('loaderror',()=>{$('error').hidden=false});
  for(let k of keys)if(!this.textures.exists(k))this.load.spritesheet(k,'assets/characters/youth/'+k+'.png',{frameWidth:64,frameHeight:72});
  for(let k of assets)if(!this.textures.exists(k))this.load.image(k,'assets/tiles/'+k+'.png?v=4');
  if(!this.textures.exists('floor'))this.load.image('floor','assets/tiles/floor-atlas.png?v=4');
  for(let z of mapNames)if(!this.cache.tilemap.exists(z))this.load.tilemapTiledJSON(z,'maps/'+z+'.json?v=4');
 }
 create(){
  current=this;this.world=new World(this,this.zone);
  const spawn=this.world.spawn(this.entry);this.avatar=new Avatar(this,spawn.x,spawn.y,config);this.avatar.draw(0,false);
  this.npcs=this.world.routes.map((route,i)=>{const s=this.world.safe(...route.points[0]);const a=new Avatar(this,s.x,s.y,{...defaults,...npcLook[i%6],name:route.name});return {a,route:route.points,to:1,sign:1,name:route.name}});
  this.markers=this.world.interactions.filter(o=>o.type==='portal'||o.type==='lesson').map(o=>{const t=this.add.text(o.x,o.y-22,'◆',{fontSize:'13px',fontFamily:'monospace',color:'#f9e1a3',stroke:'#253524',strokeThickness:2}).setOrigin(.5).setDepth(99999);return {t,o}});
  this.cursors=this.input.keyboard.createCursorKeys();this.wasd=this.input.keyboard.addKeys('W,A,S,D,E');this.input.keyboard.on('keydown-E',()=>this.interact());this.input.keyboard.on('keydown-ENTER',()=>{if(dialog)dismiss()});
  this.cameras.main.startFollow(this.avatar.sprite,true,.15,.15);
  this.resize=this.layout.bind(this);this.scale.on('resize',this.resize);this.layout();
  this.events.once('shutdown',()=>{this.scale.off('resize',this.resize);this.avatar?.destroy();for(let n of this.npcs)n.a.destroy();this.input.keyboard.removeAllListeners();});
  transitionedAt=performance.now();controls();
  $('location').textContent=labels[this.zone];$('objective').textContent=this.zone==='street'&&quest?'Explora el barrio.':this.zone==='school'&&quest?'Primera clase completada.':objectives[this.zone];
  if(!active){this.openCreator();$('play').disabled=false;$('play').innerHTML='Empezar mi historia <span>›</span>'}else{$('creator').hidden=true;}
 }
 layout(){
  if(!this.world||!this.avatar)return;const w=this.scale.width,h=this.scale.height,cam=this.cameras.main;
  const isStreet=this.zone==='street';let z=isStreet?Math.max(1.1,w/690,h/432):Math.max(1.0,w/this.world.width,h/this.world.height);
  // Fill the viewport. The camera crops the map instead of letterboxing.
  cam.setBounds(0,0,this.world.width,this.world.height);cam.setZoom(z);cam.setRoundPixels(true);
 }
 openCreator(){
  previousConfig={...config};$('creator').hidden=false;$('creatorClose').hidden=!active;$('play').innerHTML=(active?'Guardar cambios':'Empezar mi historia')+' <span>›</span>';syncControls();controls();this.previewUpdate();
  clearInterval(previewTimer);previewTimer=setInterval(()=>this.previewUpdate(),125);
 }
 previewUpdate(){if($('creator').hidden)return;drawPreview(this,config,direction,1+Math.floor(Date.now()/140)%8);$('previewName').textContent=config.name||'Alex'}
 nearest(range=34){
  const found=this.world.near(this.avatar.x,this.avatar.y,range);
  const people=this.npcs.map(n=>({type:'npc',name:n.name,d:Math.hypot(n.a.x-this.avatar.x,n.a.y-this.avatar.y)})).filter(n=>n.d<range-5).sort((a,b)=>a.d-b.d);
  if(people.length&&(!found||people[0].d<Math.hypot(found.x-this.avatar.x,found.y-this.avatar.y)))return people[0];return found;
 }
 transition(o){if(!o||performance.now()-transitionedAt<550)return;transitionedAt=performance.now();controls();dialog=false;$('dialog').hidden=true;$('hint').hidden=true;this.scene.restart({zone:o.target,spawn:o.spawn||'entry'});}
 interact(){
  if(!active||!$('creator').hidden)return;if(dialog){dismiss();return}let o=this.nearest();if(!o)return;
  switch(o.type){case 'portal':this.transition(o);break;case 'wardrobe':this.openCreator();break;case 'rest':minute+=20;say('Cama','Has descansado. ¡Listo para empezar el día!');break;
   case 'food':if(this.zone==='cafe'){if(cash>=4){cash-=4;say('Cafetería','Merienda comprada por 4 €. Te quedan '+cash+' €.')}else say('Cafetería','No tienes suficiente dinero.');}else say('Cocina','Has desayunado antes de clase.');break;
   case 'lesson':if(!quest){quest=1;minute+=50;$('objective').textContent='Primera clase completada.';say('Profesora Vega','¡Bienvenido, '+config.name+'! Has terminado tu primera clase. Explora el barrio después del instituto.');}else say('Profesora Vega','Hasta mañana.');break;
   case 'read':say('Estantería','Libros y apuntes del curso.');break;case 'npc':say(o.name,'¡Hola, '+config.name+'! Nos vemos por el barrio.');break;default:say(o.name,'Un lugar para hacer una pausa.');}
 }
 update(time,delta){
  if(!this.avatar)return;const playable=active&&!dialog&&$('creator').hidden,dt=Math.min(.05,delta/1000);let dx=0,dy=0;
  if(playable){const k=this.wasd,c=this.cursors;dx=Number(k.D.isDown||c.right.isDown)-Number(k.A.isDown||c.left.isDown)+joy.x;dy=Number(k.S.isDown||c.down.isDown)-Number(k.W.isDown||c.up.isDown)+joy.y;minute+=dt*.32;
   if(this.world.collides(this.avatar.x,this.avatar.y)){const safe=this.world.safe(this.avatar.x,this.avatar.y);this.avatar.x=safe.x;this.avatar.y=safe.y;}
  }
  this.avatar.move(dx,dy,dt,(x,y)=>this.world.collides(x,y),time);
  if(playable){
   for(const n of this.npcs){let p=n.route[n.to],vx=p[0]-n.a.x,vy=p[1]-n.a.y,d=Math.hypot(vx,vy);if(d<4){n.to+=n.sign;if(n.to>=n.route.length||n.to<0){n.sign*=-1;n.to+=2*n.sign;}continue}if(Math.hypot(n.a.x-this.avatar.x,n.a.y-this.avatar.y)<20){n.a.draw(time,false);continue;}let ox=n.a.x,oy=n.a.y;n.a.move(vx/d,vy/d,dt,(x,y)=>this.world.collides(x,y),time,39);if(Math.hypot(ox-n.a.x,oy-n.a.y)<.01){n.sign*=-1;n.to=Math.max(0,Math.min(n.route.length-1,n.to+n.sign));}}
   const portal=this.world.near(this.avatar.x,this.avatar.y,13);if((Math.abs(dx)+Math.abs(dy))>.1&&portal?.type==='portal'&&performance.now()-transitionedAt>850){this.transition(portal);return;}
  }
  for(const {t,o} of this.markers)t.y=o.y-22+Math.sin(time/280)*2;
  const o=playable?this.nearest():null;$('hint').hidden=!o;if(o)$('hint').textContent=(matchMedia('(pointer:coarse)').matches?'':'E · ')+(o.type==='portal'?(o.name==='Salir'?'Salir':'Entrar en '+o.name):o.name);$('action').classList.toggle('ready',!!o);
  let m=Math.floor(minute)%1440;$('clock').textContent='LUN · '+String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
 }
}
function syncControls(){
 for(let key of ['name','body','face','hair','shirt','pants','shoes'])$(key).value=config[key];
 for(let key of Object.keys(palettes))for(let b of $(key).children)b.classList.toggle('chosen',b.dataset.value===config[key]);
}
for(let key of ['name','body','face','hair','shirt','pants','shoes'])$(key).addEventListener('input',()=>{config[key]=$(key).value;current?.previewUpdate()});
for(let [key,colors] of Object.entries(palettes))for(let c of colors){let b=document.createElement('button');b.style.background=c;b.dataset.value=c;b.setAttribute('aria-label',key+' '+c);b.onclick=()=>{config[key]=c;syncControls();current?.previewUpdate()};$(key).appendChild(b)}
document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{document.querySelectorAll('[data-tab]').forEach(x=>x.classList.toggle('selected',x===b));document.querySelectorAll('[data-panel]').forEach(x=>x.hidden=x.dataset.panel!==b.dataset.tab)});
$('left').onclick=()=>{direction=(direction+3)%4;current?.previewUpdate()};$('right').onclick=()=>{direction=(direction+1)%4;current?.previewUpdate()};
async function full(){try{if(!document.fullscreenElement&&document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();if(screen.orientation?.lock)await screen.orientation.lock('landscape');}catch{}}
$('fullscreen').onclick=full;
$('play').onclick=()=>{if(!current)return;config=sanitize(config);config.name=config.name.trim()||'Alex';try{localStorage.setItem('sakura-avatar-v4',JSON.stringify(config))}catch{}current.avatar.apply(config);active=true;$('creator').hidden=true;$('hud').hidden=false;$('touch').hidden=false;$('keyboard').hidden=false;clearInterval(previewTimer);if(matchMedia('(pointer:coarse)').matches)full();};
$('creatorClose').onclick=()=>{if(previousConfig)config={...previousConfig};$('creator').hidden=true;clearInterval(previewTimer);controls();};
$('edit').onclick=()=>current?.openCreator();$('action').onclick=()=>current?.interact();
function joystick(e){const r=$('joystick').getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2,rad=r.width*.34;let x=(e.clientX-cx)/rad,y=(e.clientY-cy)/rad,len=Math.hypot(x,y);if(len>1){x/=len;y/=len}joy.x=Math.abs(x)<.07?0:x;joy.y=Math.abs(y)<.07?0:y;$('stick').style.transform='translate('+x*rad+'px,'+y*rad+'px)';}
$('joystick').addEventListener('pointerdown',e=>{e.preventDefault();joy.id=e.pointerId;$('joystick').setPointerCapture(e.pointerId);joystick(e)});
$('joystick').addEventListener('pointermove',e=>{if(joy.id===e.pointerId)joystick(e)});for(let ev of ['pointerup','pointercancel','lostpointercapture'])$('joystick').addEventListener(ev,controls);
window.addEventListener('blur',controls);
if(window.Phaser)new Phaser.Game({type:Phaser.AUTO,parent:'game',backgroundColor:'#26362e',pixelArt:true,roundPixels:true,antialias:false,scale:{mode:Phaser.Scale.RESIZE,width:window.innerWidth,height:window.innerHeight},scene:[Room]});else $('error').hidden=false;
