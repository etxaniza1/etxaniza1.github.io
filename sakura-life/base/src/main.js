import {Avatar,defaults,keys,drawPreview} from './avatar.js';
const $=id=>document.getElementById(id);
let config={...defaults},active=false,dialog=false,minute=450,direction=2,current=null,touch=new Set(),previewTimer=null;
try{config={...defaults,...JSON.parse(localStorage.getItem('sakura-base-avatar')||'{}')}}catch{}
function say(name,text){dialog=true;$('speaker').textContent=name;$('speech').textContent=text;$('dialog').hidden=false;$('hint').hidden=true;}
function dismiss(){dialog=false;$('dialog').hidden=true;}
$('continuar').onclick=dismiss;
const tileKeys=['wood-floor','grass','pavement','wall','door','partition','bed','chair','bookcase','wardrobe','table','rug','stove','brick','window','roof','exterior-door','tree','brick-left','brick-right'];
class Room extends Phaser.Scene{
 constructor(){super('Room')}
 init(data){this.zone=data.zone||'home'}
 preload(){for(let k of keys)this.load.spritesheet(k,'assets/characters/'+k+'.png',{frameWidth:64,frameHeight:64});for(let k of tileKeys)this.load.image(k,'assets/tiles/'+k+'.png');this.load.image('floor','assets/tiles/floor-atlas.png');for(let z of ['home','yard'])this.load.tilemapTiledJSON(z,'maps/'+z+'.json');this.load.on('loaderror',()=>$('error').hidden=false);}
 create(){
  current=this;const m=this.make.tilemap({key:this.zone});m.createLayer('Floor',m.addTilesetImage('floor','floor'),0,0);this.solids=[];this.objects=[];
  for(const o of m.getObjectLayer('Objects').objects){let props=Object.fromEntries((o.properties||[]).map(p=>[p.name,p.value]));this.add.image(o.x,o.y,props.asset).setOrigin(0).setDisplaySize(o.width,o.height).setDepth(props.asset==='rug'?1:props.asset==='window'||props.asset==='exterior-door'?137:o.y+o.height);if(props.solid){if(props.asset==='tree')this.solids.push({...o,x:o.x+37,y:o.y+100,width:22,height:16});else this.solids.push(o);}if(o.type)this.objects.push(o);}
  const start=m.getObjectLayer('Spawn').objects[0];this.avatar=new Avatar(this,start.x,start.y,config);this.avatar.draw(0,false);
  this.cursors=this.input.keyboard.createCursorKeys();this.wasd=this.input.keyboard.addKeys('W,A,S,D,E');this.input.keyboard.on('keydown-E',()=>this.interact());this.input.keyboard.on('keydown-ENTER',()=>{if(dialog)dismiss()});
  $('location').textContent=this.zone==='home'?'Tu casa':'El patio de casa';$('objective').textContent=this.zone==='home'?'Prepárate y sal de casa.':'Explora el patio o vuelve a entrar.';
  if(!active){this.openCreator();$('play').disabled=false;$('play').textContent='Empezar mi historia';}else{$('creator').hidden=true;}
 }
 openCreator(){
  $('creator').hidden=false;for(let key of Object.keys(defaults))if($(key))$(key).value=config[key];this.previewUpdate();
  clearInterval(previewTimer);previewTimer=setInterval(()=>this.previewUpdate(),125);
 }
 previewUpdate(){if($('creator').hidden)return;drawPreview(this,config,direction,1+Math.floor(Date.now()/140)%8)}
 collision(x,y){if(x<12||y<12||x>628||y>405)return true;return this.solids.some(o=>x+5>o.x&&x-5<o.x+o.width&&y+3>o.y&&y-3<o.y+o.height);}
 near(){return this.objects.map(o=>({o,d:Math.hypot(this.avatar.x-Math.max(o.x,Math.min(this.avatar.x,o.x+o.width)),this.avatar.y-Math.max(o.y,Math.min(this.avatar.y,o.y+o.height)))})).filter(a=>a.d<23).sort((a,b)=>a.d-b.d)[0]?.o}
 interact(){if(!active||!$('creator').hidden)return;if(dialog){dismiss();return}let o=this.near();if(!o)return;switch(o.type){case 'exit':this.scene.restart({zone:'yard'});break;case 'home':this.scene.restart({zone:'home'});break;case 'wardrobe':this.openCreator();break;case 'rest':minute+=20;say('Cama','Has descansado. Empieza un nuevo día.');break;case 'food':say('Cocina','Has desayunado antes de clase.');break;case 'read':say('Estantería','Libros, apuntes y recuerdos del curso pasado.');break;default:say(o.name,'Un lugar para hacer una pausa.');}}
 update(time,delta){if(!this.avatar)return;let playable=active&&!dialog&&$('creator').hidden;let dt=Math.min(.05,delta/1000);let dx=0,dy=0;if(playable){const k=this.wasd,c=this.cursors;dx=Number(k.D.isDown||c.right.isDown||touch.has('right'))-Number(k.A.isDown||c.left.isDown||touch.has('left'));dy=Number(k.S.isDown||c.down.isDown||touch.has('down'))-Number(k.W.isDown||c.up.isDown||touch.has('up'));minute+=dt*.32;}this.avatar.move(dx,dy,dt,(x,y)=>this.collision(x,y),time);
  const o=playable?this.near():null;$('hint').hidden=!o;if(o)$('hint').textContent='[ E ] '+o.name;let m=Math.floor(minute)%1440;$('clock').textContent='LUNES · '+String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');}
}
for(let key of Object.keys(defaults))if($(key))$(key).addEventListener('input',()=>{config[key]=$(key).value;current?.previewUpdate()});
$('left').onclick=()=>{direction=(direction+3)%4;current?.previewUpdate()};$('right').onclick=()=>{direction=(direction+1)%4;current?.previewUpdate()};
$('play').onclick=()=>{if(!current)return;config.name=config.name.trim()||'Alex';try{localStorage.setItem('sakura-base-avatar',JSON.stringify(config))}catch{}current.avatar.apply(config);active=true;$('creator').hidden=true;$('hud').hidden=false;$('touch').hidden=false;clearInterval(previewTimer);};
$('edit').onclick=()=>current?.openCreator();$('action').onclick=()=>current?.interact();document.querySelectorAll('[data-key]').forEach(b=>{b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);touch.add(b.dataset.key)});for(let ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,()=>touch.delete(b.dataset.key))});window.addEventListener('blur',()=>touch.clear());
if(window.Phaser)new Phaser.Game({type:Phaser.AUTO,parent:'game',backgroundColor:'#26362e',pixelArt:true,roundPixels:true,antialias:false,scale:{mode:Phaser.Scale.FIT,autoCenter:Phaser.Scale.CENTER_BOTH,width:640,height:416},scene:[Room]});else $('error').hidden=false;
