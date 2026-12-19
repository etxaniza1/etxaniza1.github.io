'use strict';
// Coordenadas del plano en píxeles. La avenida pasa por y=0, la calle norte por y=-400.
const blocks=[
 [-928,0,164,258,263,2,'cafe','CAFÉ'],
 [-764,0,140,258,210,4,'casa',''],
 [-624,0,164,258,301,3,'casa',''],
 [-328,0,252,282,260,0,'hall','INSTITUTO'],
 [-76,0,126,185,173,4,'cafe','FLORA'],
 [188,0,169,221,214,1,'mika','MIKA 24/7'],
 [357,0,137,221,262,2,'casa',''],
 [494,0,114,221,187,4,'cafe','CAFÉ'],
 [825,-136,160,119,155,5,'club','CLUB'],
 [-1040,-498,162,100,213,3,'casa',''],
 [-878,-498,140,100,164,5,'cafe','CAFÉ'],
 [-738,-498,185,100,228,2,'casa',''],
 [-553,-498,142,100,188,4,'casa',''],
 [-411,-498,184,100,156,3,'biblioteca','LIBROS'],
 [-227,-498,130,100,196,2,'casa',''],
 [-97,-498,144,100,140,1,'casa',''],
 [47,-498,143,100,119,4,'cafe','RAMEN'],
 [190,-498,177,100,165,5,'casa',''],
 [367,-498,145,100,213,3,'casa',''],
 [512,-498,137,100,167,1,'casa',''],
 [649,-498,199,100,217,2,'casa',''],
 [848,-498,206,100,175,4,'casa','']
].map(([x,y,w,d,h,p,kind,sign])=>({x,y,w,d,h,p,kind,sign}));
const entries={hall:'Instituto',mika:'Tienda',biblioteca:'Biblioteca',club:'Club',cafe:'Leer menú',casa:'Portal'};
const sat=(x,a,b)=>Math.max(a,Math.min(x,b));
let start=[86,56],previous=null;
const resume=arrival[0]==='hall';
if(resume){arrival=['hall',608,182];start=[-202,37];previous='hall'}
class Interior extends Barrio{
 create(){
  super.create();
  el('zoom').textContent='＋';
  el('guide').onclick=()=>this.say('Usa la alfombra para volver. La biblioteca también tiene entrada en la calle norte.');
 }
 go(room,...args){
  if(room==='paseo'||this.room==='biblioteca'&&previous==='biblioteca'&&room==='hall'){
   zoom=1;el('msg').textContent='';this.scene.start('Noche');return
  }
  super.go(room,...args)
 }
 use(){
  const o=this.nearest(this.h.x,this.h.y);
  if(!this.seat&&!this.lock&&o?.act==='aula'){
   sessionStorage.setItem('ribera-paseo',JSON.stringify(states));location.href='../aula/?desde=luz';return
  }
  super.use()
 }
}
class Noche extends Phaser.Scene{
 constructor(){super('Noche')}
 preload(){this.load.spritesheet('people','../motion.png',{frameWidth:48,frameHeight:80})}
 create(){
  release();this.placeName=null;this.path=[];this.goal=null;this.seat=null;this.turn=0;this.flip=false;this.travel=0;this.plan=false;this.hits=[];
  const [x,y]=start;this.player={x,y};
  if(!this.sky){
   this.sky=Tinta.sky();this.far=Tinta.skyline();
   for(const a of blocks){a.front=Tinta.face(a,false);a.side=Tinta.face(a,true)}
   this.props={};for(const k of ['tree','pot','lamp','bin','bench','post','fuente'])this.props[k]=Tinta.prop(k);
   this.surface=this.paintGround();
   this.things=[];this.actions=[];
   const put=(x,y,k,label)=>{let item={x,y,k,label};this.things.push(item);if(label)this.actions.push(item)};
   for(const a of blocks){
    this.actions.push({x:a.x+a.w/2,y:a.y+18,k:a.kind,label:entries[a.kind],house:a});
    if(a.y===0){put(a.x+14,11,'pot');if(a.w>150)put(a.x+a.w-15,12,'pot')}
   }
   for(let x of [-948,-700,-435,-105,31,337,538,777,1007])put(x,79,'lamp','Farola');
   for(let x of [-820,-607,-285,406,691,924])put(x,70,'tree');
   for(let x of [-870,-439,-223,61,267,535,740,1005])put(x,-339,'lamp','Farola');
   for(let x of [-800,-520,-165,343,641,903])put(x,-460,'tree');
   for(let x of [-822,-489,-320,-95,185,375,673,932])put(x,227,'bin');
   for(let x of [-945,-625,-382,-197,37,240,557,807,970])put(x,212,'post');
   for(let [x,y] of [[698,-206],[792,-271],[991,-232],[683,-86],[922,-42],[1025,-20],[787,8],[981,64]])put(x,y,'tree');
   for(let [x,y] of [[745,-71],[885,29],[-513,48],[408,-310]])put(x,y,'bench','Sentarse');
   put(710,-148,'fuente','Fuente');put(630,48,'npc0','Nora');put(-390,-365,'npc1','Lía');put(-284,54,'npc2','Mika');
  }
  this.people=this.textures.get('people').getSourceImage();
  if(!this.textures.exists('pantalla'))this.textures.createCanvas('pantalla',768,432);
  this.c=this.textures.get('pantalla').context;this.c.imageSmoothingEnabled=false;
  this.add.image(0,0,'pantalla').setOrigin(0);
  this.keys=this.input.keyboard.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT');
  this.input.keyboard.on('keydown',e=>{if(!e.repeat&&['KeyE','Space'].includes(e.code)){e.preventDefault();this.use()}});
  el('guide').onclick=()=>this.say('Sube entre las tiendas para llegar a la calle norte. El parque está a la derecha. Pulsa ◇ para elegir destino.');
  el('zoom').textContent='◇';el('zoom').onclick=()=>{this.plan=!this.plan;release()};
  el('use').onclick=()=>this.use();
  this.input.on('pointerdown',p=>{
    if(this.seat){this.use();return}
    if(this.plan){const a=this.pins?.find(a=>Math.abs(p.x-a.x)<55&&Math.abs(p.y-a.y)<22);if(a)this.walk(a.to.x,a.to.y,a.to);this.plan=false;return}
    const q=this.hits.slice().reverse().find(a=>p.x>=a.x&&p.x<=a.r&&p.y>=a.y&&p.y<=a.b);
    if(q)return this.walk(q.to.x,q.to.y,q.to);
    const k=(p.y-152)/164;
    if(k>.25)this.walk(this.player.x+(p.x-384)/k,this.cam+460*(1-1/k))
  });
  this.cameras.main.fadeIn(200,9,13,39);
  if(this.first!==false){this.say('Sube por el callejón · ◇ abre el plano');this.first=false}
 }
 say(s){el('msg').textContent=s;this.timer?.remove();this.timer=this.time.delayedCall(3200,()=>el('msg').textContent='')}
 paintGround(){
  const im=document.createElement('canvas');im.width=3072;im.height=832;let c=im.getContext('2d');c.translate(1536,544);
  let seed=413;const random=n=>Math.floor((seed=seed*16807%2147483647)/2147483647*n);
  function r(x,y,w,h,t){c.fillStyle=t;c.fillRect(x,y,w,h)}
  r(-1536,-544,3072,832,'#1a213b');
  for(let y=-544;y<288;y+=16)for(let x=-1536;x<1536;x+=32){
   const garden=x>=640&&y<64&&y>=-304;
   r(x,y,31,15,garden?['#214451','#1a3945','#244451'][random(3)]:['#403c56','#443e57','#383955','#353450'][random(4)]);
   r(x,y,31,1,'#71627a55');r(x+1,y+1,1,13,'#ae87a021');
   if(garden)for(let n=0;n<6;n++)r(x+random(29),y+random(14),2,2,'#51978c55')
  }
  for(const z of [88,-432]){
   const h=z===88?112:70;
   r(-1536,z-4,3072,h+8,'#0e1229');r(-1536,z,3072,h,'#171f35');
   r(-1536,z-7,3072,3,'#716477');r(-1536,z+h,3072,3,'#716477');
   for(let i=0;i<2300;i++)r(random(3072)-1536,z+random(h),random(48)+2,random(3)+1,['#7694b213','#080d291f','#64547d1e'][random(3)]);
   for(let x=-1536;x<1500;x+=110)r(x,z+h*.5,46,3,'#a58a77');
   for(let x of [-544,80,672])for(let i=0;i<h-8;i+=16)r(x,z+4+i,77,8,'#9291a0')
  }
  for(let i=0;i<1180;i++)r(random(2960)-1480,random(790)-510,random(6)+1,1,'#c7c5e033');
  for(let a of blocks){
   const base=a.y,xx=a.x+a.w/2,tint=Tinta.palettes[a.p][4];
   for(let i=0;i<140;i++){
    let d=random(225),x=xx+(random(a.w)-a.w/2);
    r(Math.round(x),base+d,random(25)+1,random(6)+1,tint+(d<82?'10':'0d'))
   }
   for(let j=0;j<a.w;j+=40){
    const t=random(3)?tint:'#ff8755';
    for(let i=0;i<36;i++)r(a.x+j+random(16),base+random(200),random(26)+2,random(7)+1,t+'12')
   }
   r(a.x,base, a.w,6,'#130d2399');
   r(a.x-10,base-a.d,10,a.d,'#17122765');r(a.x+a.w,base-a.d,10,a.d,'#17122765')
  }
  return im
 }
 free(x,y){
  if(x< -1002||x>1032||y< -482||y>259)return false;
  return !blocks.some(a=>x>a.x-9&&x<a.x+a.w+9&&y>a.y-a.d-9&&y<a.y+9)&&!this.things.some(a=>Math.abs(y-a.y)<(a.k==='fuente'?21:10)&&Math.abs(x-a.x)<(a.k==='fuente'?48:a.k==='bench'?38:a.k==='pot'?12:10))
 }
 walk(x,y,target){
  const first={...this.player},q=[first],seen=new Set();this.path=[];this.goal=null;
  x=sat(x,-999,1030);y=sat(y,-478,254);
  let best=first,min=Infinity;
  for(let j=0;j<q.length;j++){
   let n=q[j],d=Math.hypot(n.x-x,n.y-y);
   if(d<min){min=d;best=n}
   if(d<(target?target.k==='bench'?23:19:9))break;
   for(let [u,v] of [[0,12],[0,-12],[12,0],[-12,0]]){
    const a=n.x+u,b=n.y+v,key=Math.round(a)+4096*Math.round(b);
    if(!seen.has(key)&&this.free(a,b)){seen.add(key);q.push({x:a,y:b,prev:n})}
   }
  }
  while(best.prev){this.path.push(best);best=best.prev}
  if(target&&min<45)this.goal=target
 }
 close(){return this.actions.filter(a=>Math.hypot(a.x-this.player.x,a.y-this.player.y)<(a.k==='bench'?52:43)).sort((a,b)=>Math.hypot(a.x-this.player.x,a.y-this.player.y)-Math.hypot(b.x-this.player.x,b.y-this.player.y))[0]}
 use(a=this.close()){
  this.goal=null;this.path=[];release();
  if(this.plan){this.plan=false;return}
  if(this.seat){this.player=this.seat;this.seat=null;return}
  if(!a)return el('guide').onclick();
  if(rooms[a.k]){
   start=[a.x,a.y+7];previous=a.k;arrival=[a.k,384,389];el('msg').textContent='';zoom=1;this.scene.start('Interior');return
  }
  if(a.k==='bench'){this.seat=this.player;this.player={x:a.x,y:a.y+6};this.turn=0;this.flip=false;return}
  if(a.k==='fuente'){a.dry=!a.dry;return}
  if(a.k==='lamp'){a.off=!a.off;return}
  this.say(({cafe:'Menú de noche · Té de jazmín y tostadas',casa:'Portal privado',npc0:'Nora · El club está entre los árboles del parque.',npc1:'Lía · Desde esta calle se ve la torre del reloj.',npc2:'Mika · La tienda 24/7 está al otro lado del callejón.'})[a.k])
 }
 update(t,dt){
  this.t=t;
  const h=this.player;
  if(!this.seat&&!this.plan){
   const key=this.keys,down=(a,b)=>+(key[a].isDown||key[b].isDown);
   let dx=down('D','RIGHT')-down('A','LEFT')+stick[0],dy=down('S','DOWN')-down('W','UP')+stick[1];
   const {x,y}=h;let speed=.211*Math.min(dt,51)/Math.max(1,Math.hypot(dx,dy));
   if(dx||dy){this.path=[];this.goal=null}
   else if(this.path.length){
    const n=this.path.at(-1),d=Math.hypot(x-n.x,y-n.y);
    dx=(n.x-x)/(d||1);dy=(n.y-y)/(d||1);speed=Math.min(speed,d);if(d===speed)this.path.pop()
   }else if(this.goal){this.use(this.goal);return}
   if(dx||dy){this.turn=Math.abs(dx)>Math.abs(dy)?1:dy>0?0:2;this.flip=dx<0&&this.turn===1}
   if(this.free(x+dx*speed,y))h.x+=dx*speed;
   if(this.free(h.x,y+dy*speed))h.y+=dy*speed;
   const d=Math.hypot(h.x-x,h.y-y);this.travel+=d;this.walking=d>.01;
  }else this.walking=false;
  this.cam=h.y<35?h.y-35:h.y>125?h.y-125:0;
  const a=this.close(),label=this.plan?'Cerrar':this.seat?'Levantarse':a?.label||'Guía';
  if(el('use').textContent!==label)el('use').textContent=label;
  const place=h.y< -282?'Calle Norte':h.x>620?'Parque':h.y<0?'Callejón':'Gran Vía';
  if(this.placeName!==place){this.placeName=place;el('task').innerHTML='<b>20:45</b>　'+place}
  this.draw()
 }
 project(x,y){
  let k=460/Math.max(54,460+this.cam-y);
  return [Math.round(384+(x-this.player.x)*k),Math.round(152+164*k),k]
 }
 halo(x,y,r,color,strength){
  const c=this.c,g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,color+'00');
  c.save();c.globalAlpha*=strength;c.globalCompositeOperation='lighter';c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);c.restore()
 }
 house(a){
  const c=this.c,px=this.player.x;
  if(this.player.y<a.y-a.d){
   const [l,b,s]=this.project(a.x,a.y-a.d),[r]=this.project(a.x+a.w,a.y-a.d);
   if(b>462||r<0||l>768)return;
   c.fillStyle='#10142c';c.fillRect(l,b,r-l,432);
   for(let j=0;j<7;j++){c.fillStyle=j===0?'#ab8192':j===1?'#554461':'#2b2944';c.fillRect(l,b+j*7,r-l,6);c.fillStyle='#17162e';for(let i=l+((j%2)*14);i<r;i+=28)c.fillRect(i,b+j*7,1,6)}
   return
  }
  const [x,y,k]=this.project(a.x,a.y),w=Math.ceil(a.w*k),h=Math.ceil((a.h+40)*k);
  // Tiras de un píxel entre las dos esquinas proyectadas de la misma planta.
  if(px<a.x||px>a.x+a.w){
   const right=px>a.x,edge=a.x+(right?a.w:0),[u]=this.project(edge,a.y),[v,,kb]=this.project(edge,a.y-a.d);
   const from=Math.max(0,Math.min(u,v)),to=Math.min(768,Math.max(u,v)+1);
   for(let i=from;i<to;i++){
    const scale=kb+(k-kb)*(i-v)/(u-v||1),d=sat(Math.floor(a.d+460*(1/k-1/scale)),0,a.d-1),bottom=Math.round(152+164*scale),height=Math.ceil((a.h+40)*scale);
    c.drawImage(a.side,d,0,1,a.h+40,i,bottom-height,1,height)
   }
  }
  if(x>768||x+w<0||y>550)return;
  c.drawImage(a.front,x,y-h,w,h);
  const mid=x+w/2;
  this.halo(mid,y-25*k,44*k,Tinta.palettes[a.p][4],.17);
  let act=this.actions.find(o=>o.house===a);
  if(rooms[a.kind]){
   this.hits.push({x:mid-35*k,r:mid+35*k,y:y-92*k,b:y+4,to:act});
   let ty=Math.round(y-67*k+Math.sin(this.t*.004)*2);
   c.fillStyle='#ffed9c';for(let j=0;j<4;j++)c.fillRect(Math.round(mid)-4+j,ty+j,8-j*2,1)
  }
 }
 person(a,x,y,k){
  const c=this.c,hero=a===this.player,id=hero?3:Number(a.k[3]),dir=hero?this.turn:0;
  let frame=hero&&this.walking?6+Math.floor(this.travel/11)%12:Math.floor(this.t/370)%6;
  c.save();c.translate(x,y);if(hero&&this.flip)c.scale(-1,1);
  c.fillStyle='#090c2094';c.beginPath();c.ellipse(0,0,15*k,4*k,0,0,7);c.fill();
  const top=(id*3+dir)*80,w=Math.round(k*42),h=Math.round(k*69);
  if(hero&&this.seat){
   c.drawImage(this.people,48*frame,top,48,53,-(w>>1),-h, w,Math.round(h*.68));
   for(let s of [-1,1]){c.fillStyle='#191932';c.fillRect(s*5*k-4*k,-h*.34,8*k,h*.34);c.fillStyle='#422b39';c.fillRect(s*5*k-4*k,-4*k,9*k,4*k)}
  }else c.drawImage(this.people,48*frame,top,48,80,-(w>>1),-h,w,h+2);
  c.restore()
 }
 item(a){
  if(a.house)return this.house(a.house);
  const c=this.c,[x,y,k]=this.project(a.x,a.y);
  if(x< -120||x>888||y>660)return;
  if(a===this.player||a.k.startsWith('npc'))this.person(a,x,y,k);
  else{
   let w=Math.round(96*k),h=Math.round(118*k);
   c.fillStyle='#090c2077';c.fillRect(x-13*k,y-2,33*k,4);
   c.drawImage(this.props[a.k],x-(w>>1),y-h,w,h);
   if(a.k==='fuente'&&!a.dry){
    this.halo(x,y-27*k,52*k,'#24caff',.36);
    for(let i=0;i<42;i++){
     let f=(this.t/960+i/21)%1;
     c.fillStyle=i%3?'#6fdafa':'#e6fbff';
     c.fillRect(Math.round(x+(i<21?1:-1)*36*f*k),Math.round(y-k*(61+f*97-171*f*f)),Math.ceil(k),Math.ceil(k*3))
    }
   }
   if(a.k==='lamp'){
    if(a.off){c.fillStyle='#443a59';c.fillRect(x-7*k,y-104*k,14*k,18*k)}
    else{this.halo(x,y-94*k,k*54,'#ff9948',.52);this.halo(x,y,k*43,'#ff9845',.25)}
   }
  }
  if(a.label){const w=['bench','fuente'].includes(a.k)?45:15;this.hits.push({x:x-w*k,r:x+w*k,y:y-k*(a.k==='bench'?48:75),b:y+4,to:a})}
 }
 draw(){
  const c=this.c,h=this.player,t=this.t;this.hits=[];
  c.drawImage(this.sky,Math.round(-320-h.x*.09),0);
  c.drawImage(this.far,Math.round(-615-h.x*.21),-3);
  const y0=this.project(0,-540)[1];
  for(let y=y0;y<432;y++){
   let k=(y-152)/164,z=Math.floor(this.cam+460*(1-1/k));
   c.drawImage(this.surface,0,sat(z+544,0,831),3072,1,Math.round(384-(1536+h.x)*k),y,Math.round(3072*k),1)
  }
  for(const a of this.things)if(a.k==='lamp'&&!a.off){
   let [x,y,k]=this.project(a.x,a.y);
   if(y<432&&x>0&&x<768){
    for(let i=0;i<32;i++){
     c.fillStyle=i%3?'#ed7e392a':'#ffee9050';
     c.fillRect(Math.round(x-8+i*(x-384)*.009+Math.sin(i*17+t*.002)*7),y+3*i,4+i*23%14,2)
    }
   }
  }
  const queue=this.things.concat(blocks.map(house=>({y:house.y,house})),h);
  queue.sort((a,b)=>a.y-b.y||(a.house&&b.house?Math.abs(b.house.x+b.house.w/2-h.x)-Math.abs(a.house.x+a.house.w/2-h.x):Number(!!b.house)-Number(!!a.house)));
  for(let a of queue){c.save();if(a.k==='lamp'&&a.y>h.y&&Math.abs(a.x-h.x)<26)c.globalAlpha=.3;this.item(a);c.restore()}
  for(let i=0;i<88;i++){let x=Math.floor((i*401-t*.027+7680000)%768),y=Math.floor((t*.24+i*127)%432);c.fillStyle='#b9daff3c';c.fillRect(x,y,1,4+i%4)}
  if(this.plan)this.drawMap()
 }
 drawMap(){
  const c=this.c;
  c.fillStyle='#080e23ee';c.fillRect(0,0,768,432);
  const X=x=>384+x*.327,Y=y=>284+y*.363;
  c.fillStyle='#334464';c.fillRect(43,105,682,267);c.fillStyle='#17233d';c.fillRect(43,129,682,26);c.fillRect(43,318,682,28);
  c.fillStyle='#28625f';c.fillRect(588,176,132,128);
  for(const a of blocks){c.fillStyle=Tinta.palettes[a.p][1];c.fillRect(X(a.x),Y(a.y-a.d),a.w*.327-2,a.d*.363)}
  this.pins=[];c.textAlign='center';c.font='bold 14px monospace';
  for(let to of this.actions.filter(o=>rooms[o.k]||o.k==='bench'&&o.x===885)){
   let x=Math.round(X(to.x)),y=Math.round(Y(to.y))-(to.k==='club'?11:0);
   c.fillStyle='#0a1632';c.fillRect(x-50,y-14,100,28);c.fillStyle='#fff0c1';c.fillText(to.k==='bench'?'Parque':to.label,x,y+5);this.pins.push({x,y,to})
  }
  c.fillStyle='#fff1ca';c.fillText('ELIGE DESTINO',384,77);
  c.fillStyle='#3cf7ff';c.fillRect(X(this.player.x)-4,Y(this.player.y)-4,9,9)
 }
}
new Phaser.Game({type:Phaser.CANVAS,parent:'scene',width:768,height:432,pixelArt:true,roundPixels:true,backgroundColor:'#101331',scale:{mode:Phaser.Scale.FIT,autoCenter:Phaser.Scale.CENTER_BOTH},scene:resume?[new Interior('Interior'),Noche]:[Noche,new Interior('Interior')]})
