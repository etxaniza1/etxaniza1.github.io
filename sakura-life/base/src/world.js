// Orthogonal, data-driven Tiled map. Art and collision rectangles are separate.
const props=o=>Object.fromEntries((o.properties||[]).map(p=>[p.name,p.value]));
export const mapNames=['home','street','school','cafe'];
export const assets=['wall','door','partition-straight','bed','chair','bookcase','wardrobe','table','rug','stove','brick','window','roof','exterior-door','tree','brick-left','brick-right','bottom-wall','desk','brick-sand','brick-left-sand','brick-right-sand','brick-sage','brick-left-sage','brick-right-sage','brick-cream','brick-left-cream','brick-right-cream','roof-blue','roof-green'];
export class World{
 constructor(scene,zone){
  this.scene=scene;this.zone=zone;const m=scene.make.tilemap({key:zone});this.width=m.widthInPixels;this.height=m.heightInPixels;
  m.createLayer('Floor',m.addTilesetImage('floor','floor'),0,0).setDepth(-10000);
  for(const o of m.getObjectLayer('Decor').objects){let p=props(o);if(p.asset==='sign'){scene.add.text(o.x,o.y,o.name,{fontFamily:'monospace',fontSize:'9px',fontStyle:'bold',color:'#f9ebce',backgroundColor:'#263a37',padding:{x:4,y:3}}).setOrigin(.5).setDepth(p.depth);continue}
   scene.add.image(o.x,o.y,p.asset).setOrigin(0).setDisplaySize(o.width,o.height).setDepth(p.depth);}
  this.solids=m.getObjectLayer('Collisions').objects;
  this.interactions=m.getObjectLayer('Interactions').objects.map(o=>({...o,...props(o)}));
  this.spawns=m.getObjectLayer('Spawn').objects;
  this.routes=m.getObjectLayer('Routes').objects.map(o=>({name:o.name,points:JSON.parse(props(o).points)}));
 }
 collides(x,y){if(x<12||y<12||x>this.width-12||y>this.height-12)return true;return this.solids.some(o=>x+5>o.x&&x-5<o.x+o.width&&y+4>o.y&&y-4<o.y+o.height)}
 safe(x,y){
  if(!this.collides(x,y))return {x,y};
  for(let r=4;r<Math.max(this.width,this.height);r+=4)for(let a=0;a<8;a++){let nx=x+Math.cos(a*Math.PI/4)*r,ny=y+Math.sin(a*Math.PI/4)*r;if(!this.collides(nx,ny))return{x:nx,y:ny}}
  throw Error('El mapa no tiene una posición libre');
 }
 spawn(tag){let p=this.spawns.find(o=>o.name===tag)||this.spawns[0];return this.safe(p.x,p.y)}
 near(x,y,range=34){return this.interactions.map(o=>({o,d:Math.hypot(x-o.x,y-o.y)})).filter(a=>a.d<range).sort((a,b)=>a.d-b.d)[0]?.o}
}
