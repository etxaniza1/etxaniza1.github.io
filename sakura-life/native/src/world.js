const props=o=>Object.fromEntries((o.properties||[]).map(p=>[p.name,p.value]));
export const mapNames=['home','street','cafe','school'];
export const decor=['bed','bookcase','desk','chair','wardrobe','rug','window','plant','tree','bench','lamp','flowers','door','counter','sofa','table','poster','home','bakery','school','porch','hedge','fence','car','bicycle','umbrella','vending','stone','display','fridge','stove','sink','tv','boxes','slippers','calendar','cushion'];
export class World{
 constructor(scene,name){let m=scene.make.tilemap({key:name});this.width=m.widthInPixels;this.height=m.heightInPixels;const layer=m.createLayer('Floor',m.addTilesetImage('tiles','tiles'),0,0);layer.setDepth(-10000);
 for(const o of m.getObjectLayer('Decor').objects){let p=props(o);scene.add.image(o.x,o.y,o.name).setOrigin(0).setDepth(p.depth)}
 this.solids=m.getObjectLayer('Collisions').objects;this.interactions=m.getObjectLayer('Interactions').objects.map(o=>({...o,...props(o)}));this.spawns=m.getObjectLayer('Spawn').objects;this.people=m.getObjectLayer('NPCs').objects.map(o=>({name:o.name,...props(o),points:JSON.parse(props(o).points)}))}
 collides(x,y){return x<6||y<8||x>this.width-6||y>this.height-6||this.solids.some(o=>x+5>o.x&&x-5<o.x+o.width&&y+4>o.y&&y-4<o.y+o.height)}
 safe(x,y){if(!this.collides(x,y))return{x,y};for(let r=4;r<Math.max(this.width,this.height);r+=4)for(let a=0;a<8;a++){let nx=x+Math.cos(a*Math.PI/4)*r,ny=y+Math.sin(a*Math.PI/4)*r;if(!this.collides(nx,ny))return{x:nx,y:ny}}throw Error('Mapa sin espacio')}
 spawn(tag){let o=this.spawns.find(p=>p.name===tag)||this.spawns[0];return this.safe(o.x,o.y)}
 near(x,y,range=26){return this.interactions.map(o=>({o,d:Math.hypot(x-o.x,y-o.y)})).filter(a=>a.d<range).sort((a,b)=>a.d-b.d)[0]?.o}
}
