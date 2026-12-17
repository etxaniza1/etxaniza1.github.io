// Original LPC sprite layers; aligned 64×72 youth frame grid, 4 directions × 9 frames.
export const defaults={name:'Alex',body:'medium',face:'face1',hair:'hair4',hairColor:'#46332d',skin:'#e3ae89',eyes:'#407e9c',shirt:'polo',shirtColor:'#527a9a',pants:'jeans',pantsColor:'#454c61',shoes:'sneakers',shoesColor:'#3d4146'};
export const keys=['teen','face1','face2','face3','hair1','hair2','hair3','hair4','hair5','hair6','hair7','tee','polo','cardigan','longsleeve','jeans','cuffed','sneakers','shoes2'];
export const palettes={skin:['#f0c5a5','#e3ae89','#bd8966','#9a684d','#754d3b','#56382f'],hairColor:['#211c20','#46332d','#856145','#bb8950','#ccad77','#9d3e35','#6c6588'],eyes:['#407e9c','#4b8464','#865c37','#8b8b91','#4b3b69','#34343a'],shirtColor:['#527a9a','#e9e3d3','#485e59','#ad5d5e','#b08e58','#3c424c','#82749a'],pantsColor:['#454c61','#2b3038','#766554','#80929d','#6d7965'],shoesColor:['#3d4146','#e0d9c8','#875d4d','#54657e']};
export const validOptions={body:['short','medium','tall'],face:['face1','face2','face3'],hair:['hair1','hair2','hair3','hair4','hair5','hair6','hair7'],shirt:['tee','polo','cardigan','longsleeve'],pants:['jeans','cuffed'],shoes:['sneakers','shoes2']};
export function sanitize(config){let c={...defaults,...config};for(const [k,v] of Object.entries(validOptions))if(!v.includes(c[k]))c[k]=defaults[k];for(let k of Object.keys(palettes))if(!/^#[0-9a-f]{6}$/i.test(c[k]))c[k]=defaults[k];c.name=String(c.name||'Alex').slice(0,18);return c}
const rgb=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];
const clamp=n=>Math.max(0,Math.min(255,Math.round(n)));
const skinColors=new Map([['249,213,186',1.18],['228,164,124',1],['204,134,101',.83],['153,66,60',.58],['250,236,231',1.36]]);
const eyeColors=new Map([['87,206,228',1.35],['86,134,174',1],['42,60,73',.52]]);
function recolor(ctx,img,kind,color,eyes){
 ctx.clearRect(0,0,img.width,img.height);ctx.globalCompositeOperation='source-over';ctx.drawImage(img,0,0);
 const d=ctx.getImageData(0,0,img.width,img.height),p=d.data,target=rgb(color),eye=rgb(eyes||'#407e9c');
 for(let i=0;i<p.length;i+=4){if(!p[i+3])continue;let r=p[i],g=p[i+1],b=p[i+2],key=r+','+g+','+b;let shade,base=target;
  if(kind==='skin'||kind==='face'){if(kind==='face'&&eyeColors.has(key)){shade=eyeColors.get(key);base=eye;}else if(skinColors.has(key))shade=skinColors.get(key);else continue;}
  else if(kind==='hair'){shade=.2+.95*Math.max(r,g,b)/255;if(Math.max(r,g,b)<65)shade=.37;}
  else {let light=(r*.25+g*.55+b*.2)/255;shade=.25+light*1.04;if(light<.23)shade=.40;}
  p[i]=clamp(base[0]*shade);p[i+1]=clamp(base[1]*shade);p[i+2]=clamp(base[2]*shade);
 }
 ctx.putImageData(d,0,0);
}
function getLayers(c){return [['teen','skin',c.skin], [c.face,'face',c.skin],[c.pants,'cloth',c.pantsColor],[c.shoes,'cloth',c.shoesColor],[c.shirt,'cloth',c.shirtColor],[c.hair,'hair',c.hairColor]];}
function canvas(w,h){let c=document.createElement('canvas');c.width=w;c.height=h;return c}
let lastPreviewKey='',lastPreview=null;
export function compose(scene,cfg){const out=canvas(576,288),ctx=out.getContext('2d',{willReadFrequently:true}),temp=canvas(576,288),tc=temp.getContext('2d',{willReadFrequently:true});ctx.imageSmoothingEnabled=false;tc.imageSmoothingEnabled=false;
 for(const [key,kind,color] of getLayers(cfg)){let img=scene.textures.get(key).getSourceImage();recolor(tc,img,kind,color,cfg.eyes);ctx.drawImage(temp,0,0);}
 return out;
}
const appearance=c=>JSON.stringify([c.face,c.hair,c.hairColor,c.skin,c.eyes,c.shirt,c.shirtColor,c.pants,c.pantsColor,c.shoes,c.shoesColor]);
let serial=0;
function scaleFor(c){return c.body==='short'?.94:c.body==='tall'?1.06:1}
export class Avatar{
 constructor(scene,x,y,cfg){this.scene=scene;this.x=x;this.y=y;this.cfg=sanitize(cfg);this.direction=2;this.shadow=scene.add.ellipse(x,y-1,20,7,0x24352b,.32);this.key='avatar-runtime-'+(++serial);this.createTexture();this.sprite=scene.add.sprite(x,y,this.key,18).setOrigin(.5,.96).setScale(scaleFor(this.cfg));this.draw(0,false);}
 createTexture(){const image=compose(this.scene,this.cfg);const texture=this.scene.textures.addCanvas(this.key,image);for(let y=0;y<4;y++)for(let x=0;x<9;x++)texture.add(y*9+x,0,x*64,y*72,64,72);}
 apply(cfg){const old=this.key;this.cfg=sanitize(cfg);this.key='avatar-runtime-'+(++serial);this.createTexture();this.sprite.setTexture(this.key).setScale(scaleFor(this.cfg));if(this.scene.textures.exists(old))this.scene.textures.remove(old);}
 move(dx,dy,dt,collide,time,speed=110){let n=Math.hypot(dx,dy),moved=false;if(n>.06){if(n>1){dx/=n;dy/=n}this.direction=Math.abs(dx)>Math.abs(dy)?dx<0?1:3:dy<0?0:2;let d=speed*dt;if(!collide(this.x+dx*d,this.y)){this.x+=dx*d;moved=true}if(!collide(this.x,this.y+dy*d)){this.y+=dy*d;moved=true;}}this.draw(time,moved&&n>.06);}
 draw(time,walking){let frame=this.direction*9+(walking?1+Math.floor(time/90)%8:0);this.shadow.setPosition(this.x,this.y-1).setDepth(this.y-.1);this.sprite.setPosition(this.x,this.y).setDepth(this.y).setFrame(frame);}
 destroy(){this.sprite.destroy();this.shadow.destroy();if(this.scene.textures.exists(this.key))this.scene.textures.remove(this.key);}
}
export function drawPreview(scene,cfg,direction,frame){let k=appearance(cfg);if(k!==lastPreviewKey||!lastPreview){lastPreview=compose(scene,cfg);lastPreviewKey=k}const c=document.getElementById('preview'),ctx=c.getContext('2d');ctx.clearRect(0,0,64,72);ctx.imageSmoothingEnabled=false;let scale=scaleFor(cfg),w=Math.round(64*scale),h=Math.round(72*scale);ctx.drawImage(lastPreview,frame*64,direction*72,64,72,Math.round((64-w)/2),72-h,w,h);}
