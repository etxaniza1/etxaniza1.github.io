// LPC art layers remain independent and use identical 64×64 frame grids.
export const defaults={name:'Alex',hair:'hair1',hairColor:'#664936',skin:'#ffffff',shirt:'shirt',shirtColor:'#477c87',pantsColor:'#394350',shoesColor:'#4d4745'};
export const keys=['body','head','hair1','hair2','hair3','pants','shoes','shirt','shirt2'];
export function layers(cfg){return [['body',cfg.skin],['head',cfg.skin],['pants',cfg.pantsColor],['shoes',cfg.shoesColor],[cfg.shirt,cfg.shirtColor],[cfg.hair,cfg.hairColor]];}
const tint=s=>parseInt(s.slice(1),16);
export class Avatar{
 constructor(scene,x,y,cfg){this.scene=scene;this.x=x;this.y=y;this.cfg=cfg;this.direction=2;this.shadow=scene.add.ellipse(x,y-1,20,7,0x30291f,.35);this.parts=layers(cfg).map(([key,color])=>scene.add.sprite(x,y,key,18).setOrigin(.5,.88).setTint(tint(color)));}
 apply(cfg){this.cfg=cfg;layers(cfg).forEach(([key,color],i)=>this.parts[i].setTexture(key).setTint(tint(color)));}
 move(dx,dy,dt,collide,time){
  let n=Math.hypot(dx,dy);if(n){dx/=n;dy/=n;this.direction=Math.abs(dx)>Math.abs(dy)?dx<0?1:3:dy<0?0:2;let d=74*dt;if(!collide(this.x+dx*d,this.y))this.x+=dx*d;if(!collide(this.x,this.y+dy*d))this.y+=dy*d;}
  this.draw(time,!!n);
 }
 draw(time,walking){let frame=this.direction*9+(walking?1+Math.floor(time/90)%8:0);this.shadow.setPosition(this.x,this.y-1).setDepth(this.y-.1);this.parts.forEach((s,i)=>s.setPosition(this.x,this.y).setDepth(this.y+i*.001).setFrame(frame));}
}
export function drawPreview(scene,cfg,direction,frame){
 const canvas=document.getElementById('preview'),ctx=canvas.getContext('2d');ctx.clearRect(0,0,64,64);ctx.imageSmoothingEnabled=false;
 const temp=document.createElement('canvas');temp.width=temp.height=64;const tc=temp.getContext('2d');tc.imageSmoothingEnabled=false;
 for(const [key,color] of layers(cfg)){let img=scene.textures.get(key).getSourceImage();tc.clearRect(0,0,64,64);tc.globalCompositeOperation='source-over';tc.drawImage(img,frame*64,direction*64,64,64,0,0,64,64);
  tc.globalCompositeOperation='multiply';tc.fillStyle=color;tc.fillRect(0,0,64,64);tc.globalCompositeOperation='destination-in';tc.drawImage(img,frame*64,direction*64,64,64,0,0,64,64);ctx.drawImage(temp,0,0);
 }
}
