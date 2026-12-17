/* Sakura Life — Phaser 3 / Tiled. All world artwork is a separate raster asset.
   The map's image and object layers are authored independently from the renderer. */
(() => {
'use strict';
const $=id=>document.getElementById(id);
if(!window.Phaser){$('error').hidden=false;return;}
const state={active:false,dialog:false,name:'Alex',minutes:460,quest:0,touch:new Set()};
const say=(name,text)=>{state.dialog=true;$('speaker').textContent=name;$('speech').textContent=text;$('dialog').hidden=false;$('prompt').hidden=true};
const dismiss=()=>{state.dialog=false;$('dialog').hidden=true};
$('dialog-next').onclick=dismiss;
const inside=(x,y,p)=>{let hit=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[i],b=p[j];if((a.y>y)!==(b.y>y)&&x<(b.x-a.x)*(y-a.y)/(b.y-a.y)+a.x)hit=!hit;}return hit};
class City extends Phaser.Scene{
  constructor(){super('City')}
  preload(){
    this.load.image('district','assets/district.png');
    this.load.spritesheet('student','assets/student.png',{frameWidth:32,frameHeight:48});
    this.load.spritesheet('neighbours','assets/neighbours.png',{frameWidth:32,frameHeight:48});
    this.load.tilemapTiledJSON('district-map','maps/district.json');
    this.load.on('loaderror',()=>{$('error').hidden=false});
  }
  create(){
    this.map=this.make.tilemap({key:'district-map'});
    const data=this.cache.tilemap.get('district-map').data;
    this.worldW=data.width*data.tilewidth;this.worldH=data.height*data.tileheight;
    const tiles=this.map.addTilesetImage('district-art','district');
    if(!tiles)throw new Error('Tileset not found');
    this.map.createLayer('Artwork',tiles,0,0);
    const layer=n=>this.map.getObjectLayer(n)?.objects||[];
    this.walk=layer('Walkable').map(o=>o.polygon.map(p=>({x:o.x+p.x,y:o.y+p.y})));
    this.blocks=layer('Collisions').map(o=>o.polygon?o.polygon.map(p=>({x:o.x+p.x,y:o.y+p.y})):[{x:o.x,y:o.y},{x:o.x+o.width,y:o.y},{x:o.x+o.width,y:o.y+o.height},{x:o.x,y:o.y+o.height}]);
    this.places=layer('Interactions');
    const spawn=layer('Spawn')[0];
    const makeActor=(x,y,npcType=null)=>{const s=this.add.sprite(x,y,npcType===null?'student':'neighbours',npcType===null?0:npcType*4).setOrigin(.5,.83);s.setData('npcType',npcType);s.setData('shadow',this.add.ellipse(x,y-1,15,5,0x24352b,.35));return s;};
    this.player=makeActor(spawn.x,spawn.y);
    this.player.setDepth(spawn.y);
    this.npcs=layer('Routes').map((o,i)=>{
      const points=o.polyline.map(p=>({x:o.x+p.x,y:o.y+p.y}));const a=makeActor(points[0].x,points[0].y,i%4);
      return {actor:a,points,to:1,forward:1,name:['Mika','Ren','Aiko','Hana','Leo','Noa'][i%6],speed:13+i%4*3,direction:0};
    });
    this.cursors=this.input.keyboard.createCursorKeys();this.wasd=this.input.keyboard.addKeys('W,A,S,D,E');
    this.input.keyboard.on('keydown-E',()=>this.interact());
    this.input.keyboard.on('keydown-ENTER',()=>{if(state.dialog)dismiss()});
    const camera=this.cameras.main;camera.setBounds(0,0,this.worldW,this.worldH);
    camera.startFollow(this.player,true,.12,.12);camera.setRoundPixels(true);
    $('play').disabled=false;$('play').textContent='Empezar mi historia';
    $('play').onclick=()=>{state.active=true;state.name=$('name').value.trim()||'Alex';$('menu').hidden=true;$('hud').hidden=false;$('touch').hidden=false;say('Primer día',state.name+', hoy empiezas secundaria. Explora el barrio y acércate a la entrada del instituto.');};
    $('interact').onclick=()=>this.interact();
    this.scale.on('resize',()=>camera.setBounds(0,0,this.worldW,this.worldH));
  }
  canWalk(x,y){return this.walk.some(p=>inside(x,y,p))&&!this.blocks.some(p=>inside(x,y,p))}
  pose(actor,dx,dy,time,moving){
    let dir=actor.getData('dir')||0;if(moving){dir=Math.abs(dx)>Math.abs(dy)?dx<0?1:2:dy<0?3:0;actor.setData('dir',dir)}
    let type=actor.getData('npcType');if(type===null){actor.setFrame(dir*4+(moving?1+Math.floor(time/115)%3:0))}else{actor.setFrame(type*4+dir);actor.setOrigin(.5,.83+(moving?(Math.floor(time/170)%2)*.018:0))}actor.setDepth(actor.y);let shadow=actor.getData('shadow');shadow.setPosition(actor.x,actor.y-1).setDepth(actor.y-.1);
  }
  near(){
    const p=this.player;let arr=this.places.map(o=>({name:o.name,id:o.type,d:Phaser.Math.Distance.Between(p.x,p.y,o.x,o.y)}));
    this.npcs.forEach(n=>arr.push({name:n.name,id:'npc',d:Phaser.Math.Distance.Between(p.x,p.y,n.actor.x,n.actor.y)}));
    return arr.filter(o=>o.d<25).sort((a,b)=>a.d-b.d)[0];
  }
  interact(){
    if(!state.active)return;if(state.dialog){dismiss();return}const n=this.near();if(!n)return;
    if(n.id==='school'){state.quest=1;$('mission').textContent='Primer objetivo completado';say('Instituto','¡Buenos días, '+state.name+'! Has llegado a tiempo a tu primer día.');}
    else if(n.id==='npc')say(n.name,'¡Hola! ¿Eres nuevo en el barrio? Nos vemos por el instituto.');
    else say(n.name,'Un lugar del barrio que podrás visitar en futuras ampliaciones.');
  }
  update(time,delta){
    const dt=Math.min(delta,50)/1000,p=this.player;if(!p)return;
    if(state.active&&!state.dialog){
      const k=this.wasd,c=this.cursors,t=state.touch,typing=document.activeElement?.tagName==='INPUT';
      let dx=typing?0:Number(c.right.isDown||k.D.isDown||t.has('right'))-Number(c.left.isDown||k.A.isDown||t.has('left'));
      let dy=typing?0:Number(c.down.isDown||k.S.isDown||t.has('down'))-Number(c.up.isDown||k.W.isDown||t.has('up'));
      const len=Math.hypot(dx,dy);if(len){dx/=len;dy/=len;let step=54*dt;if(this.canWalk(p.x+dx*step,p.y))p.x+=dx*step;if(this.canWalk(p.x,p.y+dy*step))p.y+=dy*step;}
      this.pose(p,dx,dy,time,!!len);state.minutes+=dt*.32;
      for(const n of this.npcs){let a=n.actor;if(Phaser.Math.Distance.Between(a.x,a.y,p.x,p.y)<13){this.pose(a,0,0,time,false);continue;}let target=n.points[n.to],vx=target.x-a.x,vy=target.y-a.y,d=Math.hypot(vx,vy);if(d<2){n.to+=n.forward;if(n.to>=n.points.length||n.to<0){n.forward*=-1;n.to+=2*n.forward;}continue;}let step=Math.min(d,n.speed*dt);a.x+=vx/d*step;a.y+=vy/d*step;this.pose(a,vx,vy,time,true);}
      const n=this.near();$('prompt').hidden=!n;if(n)$('prompt').textContent='[ E ]  '+(n.id==='npc'?'Hablar con ':'')+n.name;
    }else{this.pose(p,0,0,time,false);$('prompt').hidden=true;}
    let m=Math.floor(state.minutes)%1440;$('clock').textContent=String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
  }
}
document.querySelectorAll('[data-dir]').forEach(b=>{b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);state.touch.add(b.dataset.dir)});for(const ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,()=>state.touch.delete(b.dataset.dir))});
window.addEventListener('blur',()=>state.touch.clear());
new Phaser.Game({type:Phaser.AUTO,parent:'game',backgroundColor:'#253a31',pixelArt:true,roundPixels:true,antialias:false,scale:{mode:Phaser.Scale.FIT,autoCenter:Phaser.Scale.CENTER_BOTH,width:560,height:315},scene:[City]});
})();
