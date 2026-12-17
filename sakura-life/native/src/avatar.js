export const W=24,H=40,layers=['bagback','legs','shoes','body','shirt','face','hair0','eyes','bagfront'];
export const colors={hair:['#805147','#302d43','#9c6443','#b98956','#653b49','#52646d'],skin:['#e9ad80','#f0c4a3','#c58a60','#a87252','#80503e','#5c3c33'],eyes:['#343341','#477b79','#557343','#926246','#635384'],jacket:['#5c7972','#ae514d','#ad8a4c','#5c6686','#8c637a','#4e4955'],shirt:['#f5e8cf','#cdd9ca','#bb7f68','#7b8e9d','#4c454f'],pants:['#4a4b60','#3f5b69','#6f654a','#586b52','#39353e'],shoe:['#42343d','#766052','#465062','#805851']};
export const initial={hairStyle:'0',hair:colors.hair[0],skin:colors.skin[0],eyes:colors.eyes[0],jacket:colors.jacket[0],shirt:colors.shirt[0],pants:colors.pants[0],shoe:colors.shoe[0],bag:false,height:'1',name:'Alex'};
const sets={hair:[['4d3436',.63],['805147',1],['a66b51',1.22]],skin:[['bb795e',.75],['e9ad80',1],['f6c995',1.11]],eyes:[['343341',1]],jacket:[['405750',.72],['5c7972',1],['87a58b',1.22]],shirt:[['f5e8cf',1]],pants:[['4a4b60',1],['6c6d80',1.26]],shoe:[['42343d',1]]};
const rgb=h=>[parseInt(h.slice(0,2),16),parseInt(h.slice(2,4),16),parseInt(h.slice(4,6),16)];
export function normalize(c){c={...initial,...c};for(const k in colors)if(!colors[k].includes(c[k]))c[k]=initial[k];if(!['0','1','2'].includes(c.hairStyle))c.hairStyle='0';if(!['.94','1','1.06'].includes(c.height))c.height='1';c.name=String(c.name||'Alex').slice(0,18);return c}
export function compose(scene,c){const out=document.createElement('canvas'),tmp=document.createElement('canvas');out.width=tmp.width=W*6;out.height=tmp.height=H*4;const ctx=out.getContext('2d'),t=tmp.getContext('2d',{willReadFrequently:true});ctx.imageSmoothingEnabled=false;
 for(const n of layers){if(n.startsWith('bag')&&!c.bag)continue;const key=n==='hair0'?'hair'+c.hairStyle:n;t.clearRect(0,0,tmp.width,tmp.height);t.drawImage(scene.textures.get(key).getSourceImage(),0,0);
 const map=new Map();let allowed=n==='body'?['skin','jacket']:n==='face'?['skin']:n==='hair0'?['hair']:n==='eyes'?['eyes']:n==='legs'?['pants']:n==='shirt'?['shirt']:n==='shoes'?['shoe']:[];
 for(const k of allowed){if(c[k]===initial[k])continue;let v=rgb(c[k].slice(1));for(const [orig,f] of sets[k])map.set(rgb(orig).join(','),v.map(a=>Math.min(255,Math.round(a*f))))}
 if(map.size){const d=t.getImageData(0,0,tmp.width,tmp.height),p=d.data;for(let i=0;i<p.length;i+=4){if(!p[i+3])continue;const v=map.get([p[i],p[i+1],p[i+2]].join(','));if(v)for(let j=0;j<3;j++)p[i+j]=v[j]}t.putImageData(d,0,0)}
 ctx.drawImage(tmp,0,0);
 }return out;}
let serial=0;
export class Avatar{
 constructor(scene,x,y,c){this.scene=scene;this.x=x;this.y=y;this.dir=0;this.shadow=scene.add.ellipse(x,y-1,15,5,0x483a42,.30);this.sprite=scene.add.sprite(x,y,'hair0').setOrigin(.5,1);this.apply(c);this.draw(0,false)}
 apply(c){this.cfg=normalize(c);let old=this.key;this.key='avatar'+(++serial);let t=this.scene.textures.addCanvas(this.key,compose(this.scene,this.cfg));for(let y=0;y<4;y++)for(let x=0;x<6;x++)t.add(y*6+x,0,x*W,y*H,W,H);this.sprite.setTexture(this.key,0).setScale(1,Number(this.cfg.height));if(old&&this.scene.textures.exists(old))this.scene.textures.remove(old)}
 draw(time,moving){this.sprite.setPosition(this.x,this.y).setDepth(this.y).setFrame(this.dir*6+(moving?1+Math.floor(time/100)%5:0));this.shadow.setPosition(this.x,this.y-1).setDepth(this.y-.1)}
 move(dx,dy,dt,collide,time,speed=84){let n=Math.hypot(dx,dy),moving=false;if(n>.06){if(n>1){dx/=n;dy/=n}this.dir=Math.abs(dx)>Math.abs(dy)?dx<0?1:3:dy<0?2:0;if(Math.abs(dx)>.01&&!collide(this.x+dx*dt*speed,this.y)){this.x+=dx*dt*speed;moving=true}if(Math.abs(dy)>.01&&!collide(this.x,this.y+dy*dt*speed)){this.y+=dy*dt*speed;moving=true}}this.draw(time,moving)}
 destroy(){this.sprite.destroy();this.shadow.destroy();if(this.scene.textures.exists(this.key))this.scene.textures.remove(this.key)}
}
