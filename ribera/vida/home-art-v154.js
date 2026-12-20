/* Original hand-painted sprite atlas and 2D tile layers for the house only. */
const HomeArt=(()=>{
 const key='home-painted-v1',coords={"couch":[0,0,56,122],"coffee":[128,0,48,82],"tv":[256,0,34,118],"armchair":[384,0,70,57],"books":[512,0,65,73],"cabinet":[640,0,60,42],"bedzen":[768,0,72,104],"bednara":[896,0,67,120],"bedmara":[0,160,120,77],"closet":[128,160,66,79],"pc":[256,160,82,64],"chair":[384,160,29,30],"counterSink":[512,160,95,59],"counterStove":[640,160,47,59],"fridge":[768,160,43,64],"counter":[896,160,40,65],"table":[0,320,75,109],"stairs":[128,320,86,155],"stairsDown":[256,320,86,120],"bath":[384,320,57,89],"wc":[512,320,32,53],"sink":[640,320,34,43],"plant":[768,320,35,35],"nightstand":[896,320,34,40],"shoeRack":[0,480,50,64],"artdesk":[128,480,77,52],"vanity":[256,480,79,62],"bear":[384,480,34,37],"guitar":[512,480,30,61]},tileCache=new Map();
 const alias={desk:'pc',lampfloor:'nightstand',pot:'plant',radio:'nightstand'};
 const size=(k)=>coords[alias[k]||k];
 const defs={couch:[56,103],armchair:[70,49],coffee:[48,71],tv:[34,101],books:[65,39],cabinet:[60,30],bedzen:[72,95],bednara:[67,108],bedmara:[120,70],closet:[66,33],pc:[82,41],desk:[82,41],chair:[29,25],counterSink:[95,36],counterStove:[47,50],counter:[40,45],fridge:[43,35],table:[75,100],stairs:[86,116],stairsDown:[86,116],bath:[57,80],wc:[32,45],sink:[34,36],plant:[35,26],nightstand:[34,31],radio:[34,31],shoeRack:[50,36],bear:[34,27],guitar:[30,30],artdesk:[77,42],vanity:[79,40]};
 const isHouse=p=>p?.id==='casa-baja'||p?.id==='casa-alta';
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 function tone(col,d){let n=parseInt(col.slice(1),16);return '#'+[n>>16,(n>>8)&255,n&255].map(v=>clamp(v+d,0,255).toString(16).padStart(2,'0')).join('')}
 function rng(seed){return n=>{seed=(Math.imul(seed,1664525)+1013904223)|0;return(seed>>>0)%n}}
 const colors={salon:['#895039','#a16743','#ae7850','#583a30','#eab787'],hall:['#80503c','#955b40','#a46c49','#543630','#cbb28c'],stairs:['#80503c','#955b40','#a46c49','#543630','#cbb28c'],zen:['#8e5f45','#97654a','#a57553','#503832','#acaec0'],nara:['#b17f65','#bc896a','#c79a7a','#67453f','#d3afb3'],mara:['#9c724e','#ac8157','#b78e64','#624633','#a3b7a3'],aseo:['#315e60','#66928b','#a5bba4','#244648','#9abcb1'],cocina:['#505b58','#b9ac88','#c8bfa1','#353d3c','#aaa989']};
 function canvas(w,h){let v=document.createElement('canvas');v.width=w;v.height=h;return v}
 function floor(scene,r){
  const k=[r.style,r.w,r.h].join(':');if(tileCache.has(k))return tileCache.get(k);
  let cv=canvas(r.w,r.h),c=cv.getContext('2d'),pal=colors[r.style]||colors.hall,rand=rng(r.x+r.y+431);
  const rect=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
  rect(0,0,r.w,r.h,pal[3]);
  let im=scene.textures.get(key).getSourceImage();c.imageSmoothingEnabled=false;
  if(r.style==='aseo'||r.style==='cocina'){
   const tile=r.style==='aseo'?3:2,ts=r.style==='aseo'?18:24;
   for(let y=0;y<r.h;y+=ts)for(let x=0;x<r.w;x+=ts){
    c.drawImage(im,tile*32,640,32,32,x+1,y+1,ts-1,ts-1);rect(x,y,ts,1,'#3f4645');rect(x,y,1,ts,'#3f4645');
    rect(x+1,y+1,ts-2,1,'#c7c2af35');if(rand(4)===0)rect(x+1,y+1,ts-1,ts-1,'#19283315')
   }
  }else{
   // Staggered wood planks. Grain is from the painted original, with explicit joins.
   const plank=15,len=72;
   for(let y=0;y<r.h;y+=plank)for(let x=-(Math.floor(y/plank)%3)*24;x<r.w;x+=len){
    c.drawImage(im,rand(2)*32,640+rand(12),32,18,x+1,y+1,len-1,plank-1);
    rect(x,y,len,1,'#4e302c');rect(x,y,1,plank,'#5e3b2e');rect(x+1,y+1,len-2,1,'#e3b27e35');if(rand(3)===0)rect(x+1,y+1,len-1,plank-1,'#7d442518');
   }
   if(r.style==='nara')rect(0,0,r.w,r.h,'#ca87901a');else if(r.style==='zen')rect(0,0,r.w,r.h,'#36516b14');
  }
  tileCache.set(k,cv);return cv
 }
 function rr(c,x,y,w,h,color){if(w<=0||h<=0)return;c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.max(1,Math.round(w)),Math.max(1,Math.round(h)))}
 function windowSprite(c,x,y,k,w=58,frost=false){
  const R=(a,b,d,e,q)=>rr(c,x+a*k,y+b*k,d*k,e*k,q);
  R(-w/2-5,-3,w+10,49,'#312a2b');R(-w/2-3,0,w+6,44,'#815439');R(-w/2,3,w,38,'#4e3129');
  R(-w/2+3,6,w-6,32,frost?'#b8d0bb':'#e7d4a0');R(-w/2+4,7,w-8,20,frost?'#cfddd1':'#fff0c1');
  R(-w/2+5,9,w-10,2,'#fff2d6');R(-2,5,4,35,'#9b6b42');R(-w/2+1,19,w-2,3,'#9b6b42');R(-w/2-7,41,w+14,5,'#4e302a');R(-w/2-7,41,w+14,2,'#c79862');
  if(!frost){for(let i=0;i<5;i++){R(-w/2-5+i*2,0,2,40,i%2?'#b59465':'#71513d');R(w/2-5+i*2,0,2,40,i%2?'#b59465':'#71513d')}}
 }
 function drawWall(scene,s,project){
  const c=scene.c,v=scene.floorView,k=v.k,sy=v.sy,pal=colors[s.r.style]||colors.hall;
  if(s.axis==='v'){let [x,y]=project(scene,s.line,s.a),[,y2]=project(scene,s.line,s.b);rr(c,x-7*k,y,14*k,y2-y,'#2b2427');rr(c,x-5*k,y,10*k,y2-y,'#664135');rr(c,x-4*k,y,5*k,y2-y,'#a56f48');rr(c,x+2*k,y,2*k,y2-y,'#472d2b');return}
  let [x,y]=project(scene,s.a,s.line),[x2]=project(scene,s.b,s.line),w=x2-x;
  if(s.face==='front'||s.shared){rr(c,x-2*k,y-6*k,w+4*k,11*k,'#30252a');rr(c,x,y-5*k,w,4*k,'#a67854');rr(c,x,y-1*k,w,2*k,'#754a36');return}
  let H=48*k,top=y-H,wall=pal[4];
  rr(c,x-3*k,top-4*k,w+6*k,H+5*k,'#2d2428');rr(c,x,top,w,H,wall);
  if(['aseo','cocina'].includes(s.r.style)){
   const tile=rng(s.a+s.line+64);for(let yy=top+7*k;yy<y-17*k;yy+=14*k)for(let xx=x;xx<x2;xx+=18*k){let ww=Math.min(18*k,x2-xx);rr(c,xx,yy,ww,13*k,tone(wall,tile(19)-9));rr(c,xx,yy,ww,1*k,tone(wall,22));rr(c,xx,yy+13*k,ww,1*k,tone(wall,-30));rr(c,xx+ww-1*k,yy,1*k,13*k,tone(wall,-24))}
  }else if(['salon','hall','stairs'].includes(s.r.style)){const im=scene.textures.get(key).getSourceImage();c.save();c.beginPath();c.rect(x,top,w,H);c.clip();for(let xx=x;xx<x2;xx+=32*k)c.drawImage(im,64,672,32,32,xx,top,32*k,H);c.restore()}else{
   for(let xx=x;xx<x2;xx+=13*k){rr(c,xx,top,Math.min(4*k,x2-xx),H,tone(wall,-25));rr(c,xx+4*k,top,Math.min(2*k,x2-xx-4*k),H,tone(wall,20))}
  }
  rr(c,x,top,w,4*k,'#78513b');rr(c,x,top,w,1*k,'#c99b69');rr(c,x,y-18*k,w,18*k,'#824d36');rr(c,x,y-18*k,w,3*k,'#d19a61');rr(c,x,y-15*k,w,1*k,'#422a29');
  for(let xx=x+3*k;xx<x2-4*k;xx+=21*k){const ww=Math.min(16*k,x2-xx-2*k);rr(c,xx,y-12*k,ww,8*k,'#5d352d');rr(c,xx+1*k,y-11*k,ww-2*k,6*k,'#9b6445');rr(c,xx+2*k,y-10*k,ww-4*k,1*k,'#b67e50')}
  rr(c,x,y-3*k,w,3*k,'#492d2b');rr(c,x,y-1*k,w,1*k,'#291f24');
  if(s.b-s.a>=110&&!['stairs','hall'].includes(s.r.style)){const ww=Math.min(65,(s.b-s.a)*.43);windowSprite(c,(x+x2)/2,top+4*k,k*.70,ww,s.r.style==='aseo')}
 }
 function base(scene,p,project){
  const c=scene.c,v=scene.floorView;rr(c,0,0,768,432,'#100e18');
  for(const r of p.rooms){const [x,y]=project(scene,r.x,r.y),[x2,y2]=project(scene,r.x+r.w,r.y+r.h);rr(c,x-5,y-3,x2-x+10,y2-y+9,'#29202a');c.drawImage(floor(scene,r),x,y,x2-x,y2-y)}
  for(const [z,x,y,w,h,col] of p.rugs||[]){const [u,b]=project(scene,x,y),[r,bt]=project(scene,x+w,y+h);const k=v.k;
   rr(c,u-2,b-2,r-u+4,bt-b+4,'#352b2f80');rr(c,u,b,r-u,bt-b,tone(col,-18));rr(c,u+3*k,b+3*k,r-u-6*k,bt-b-6*k,col);rr(c,u+6*k,b+6*k,r-u-12*k,2*k,tone(col,28));rr(c,u+6*k,bt-8*k,r-u-12*k,2*k,tone(col,28));
   const rand=rng(x+y+90);for(let j=0;j<Math.floor(w*h/210);j++){let rx=u+8*k+rand(Math.max(1,Math.floor(r-u-16*k))),ry=b+9*k+rand(Math.max(1,Math.floor(bt-b-18*k)));rr(c,rx,ry,2*k,1*k,tone(col,rand(2)?12:-12))}
   for(let a=u+4*k;a<r-2*k;a+=4*k){rr(c,a,b-3*k,2*k,3*k,tone(col,16));rr(c,a,bt,2*k,3*k,tone(col,-8))}
  }
  // Sunlight is painted on the floor, underneath props and actors.
  for(const r of p.rooms.filter(q=>['salon','cocina','zen','nara','mara'].includes(q.style))){
   const [x,y]=project(scene,r.x+r.w/2,r.y),k=v.k,sy=v.sy;
   c.save();c.beginPath();const [l,t]=project(scene,r.x,r.y),[ri,bt]=project(scene,r.x+r.w,r.y+r.h);c.rect(l,t,ri-l,bt-t);c.clip();c.fillStyle='#ffcb7130';c.beginPath();c.moveTo(x-25*k,y);c.lineTo(x+25*k,y);c.lineTo(x+53*k,y+100*sy);c.lineTo(x-4*k,y+100*sy);c.closePath();c.fill();c.fillStyle='#47302b26';c.beginPath();c.moveTo(x-3*k,y);c.lineTo(x+2*k,y);c.lineTo(x+29*k,y+100*sy);c.lineTo(x+24*k,y+100*sy);c.closePath();c.fill();c.restore()
  }
  for(const o of p.open){let [x,y]=project(scene,o.axis==='h'?o.a:o.line,o.axis==='h'?o.line:o.a),[x2,y2]=project(scene,o.axis==='h'?o.b:o.line,o.axis==='h'?o.line:o.b),k=v.k;
   if(o.axis==='h'){rr(c,x,y-5*k,x2-x,10*k,'#54392d');rr(c,x+4*k,y-3*k,x2-x-8*k,6*k,'#c18a56');for(let a of [x,x2]){rr(c,a-3*k,y-18*k,6*k,22*k,'#3f2a28');rr(c,a-2*k,y-18*k,2*k,19*k,'#bd8b58')}rr(c,x+1*k,y-30*k,5*k,29*k,'#4b2d26');rr(c,x+2*k,y-29*k,2*k,27*k,'#b77948')}
   else{rr(c,x-5*k,y,10*k,y2-y,'#593e31');rr(c,x-2*k,y+4*k,4*k,y2-y-8*k,'#c89b68');for(let a of [y,y2]){rr(c,x-8*k,a-5*k,16*k,10*k,'#422c29');rr(c,x-6*k,a-3*k,12*k,3*k,'#d1a069')}rr(c,x-29*k,y+1*k,29*k,5*k,'#4b2d26');rr(c,x-28*k,y+2*k,27*k,2*k,'#b77948')}
  }
 }
 function drawSpecial(c,k,x,y,s){
  if(k==='bear'){const r=(a,b,w,h,col)=>rr(c,x+a*s,y+b*s,w*s,h*s,col);r(-12,-27,24,20,'#5b3327');r(-10,-25,20,16,'#c09167');r(-13,-31,7,8,'#895737');r(6,-31,7,8,'#895737');r(-8,-21,16,8,'#f1c99b');r(-6,-24,2,3,'#30212a');r(4,-24,2,3,'#30212a');r(-1,-18,3,2,'#30212a');return true}
  if(k==='guitar'){const r=(a,b,w,h,col)=>rr(c,x+a*s,y+b*s,w*s,h*s,col);r(-8,-19,16,19,'#653724');r(-10,-13,20,10,'#b4763f');r(-6,-19,12,16,'#dca465');r(-3,-14,6,6,'#4c3028');r(-2,-48,4,34,'#864e2f');r(-4,-51,8,7,'#c0894f');r(-1,-45,1,35,'#ebc48e');return true}
  return false
 }
 function drawItem(scene,a,project){
  const c=scene.c,[x,y,k]=project(scene,a.x,a.y),data=size(a.k);
  if(!data)return drawSpecial(c,a.k,x,y,k);
  let [sx,sy,w,h]=data,im=scene.textures.get(key).getSourceImage();
  let ww=w,hh=h;if(a.k==='stairs'||a.k==='stairsDown')hh=116;
  c.drawImage(im,sx,sy,w,h,Math.round(x-ww*k/2),Math.round(y-hh*k),Math.round(ww*k),Math.round(hh*k));
  if(a.k==='radio'){const r=(u,v,w,h,col)=>rr(c,x+u*k,y+v*k,w*k,h*k,col);r(-13,-39,26,13,'#392529');r(-12,-38,24,11,'#aa6542');r(-9,-36,8,7,'#432e29');r(1,-36,10,4,'#cfbc78');r(4,-31,5,2,'#66513b')}
  return true
 }
 function footprint(a){return defs[a.k]}
 function blocks(a,x,y){const d=footprint(a);if(!d||['stairs','stairsDown','towels'].includes(a.k))return false;return x>a.x-d[0]/2-5&&x<a.x+d[0]/2+5&&y>a.y-d[1]-4&&y<a.y+7}
 return {key,isHouse,base,drawWall,drawItem,footprint,blocks};
})();
