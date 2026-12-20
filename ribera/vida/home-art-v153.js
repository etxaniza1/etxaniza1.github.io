/* Original hand-painted sprite atlas and 2D tile layers for the house only. */
const HomeArt=(()=>{
 const key='home-painted-v1',coords={"couch":[0,0,120,77],"armchair":[128,0,76,82],"coffee":[256,0,92,59],"tv":[384,0,80,82],"books":[512,0,78,87],"cabinet":[640,0,82,97],"bedzen":[0,128,77,85],"bednara":[128,128,77,82],"bedmara":[256,128,77,91],"closet":[384,128,70,88],"pc":[512,128,87,74],"chair":[640,128,39,73],"counterSink":[0,256,84,77],"counterStove":[128,256,84,78],"fridge":[256,256,57,86],"counter":[384,256,84,75],"table":[512,256,91,82],"stairs":[640,256,100,124],"bath":[0,384,99,77],"wc":[128,384,44,74],"sink":[256,384,62,73],"plant":[384,384,41,46],"nightstand":[512,384,43,69],"shoeRack":[640,384,78,84]},tileCache=new Map();
 const alias={desk:'pc',lampfloor:'nightstand',pot:'plant',stairsDown:'stairs',radio:'nightstand',hamper:'cabinet',towels:'nightstand'};
 const size=(k)=>coords[alias[k]||k];
 const defs={couch:[120,48],armchair:[76,43],coffee:[92,42],tv:[80,30],books:[78,25],cabinet:[82,28],bedzen:[77,72],bednara:[77,72],bedmara:[77,72],closet:[70,30],pc:[87,38],desk:[87,38],chair:[39,25],counterSink:[84,32],counterStove:[84,32],counter:[84,32],fridge:[57,30],table:[91,49],stairs:[100,80],stairsDown:[100,80],bath:[99,58],wc:[44,34],sink:[62,29],plant:[41,25],nightstand:[43,24],radio:[43,24],shoeRack:[78,27],bear:[25,18],guitar:[25,18],hamper:[24,18],towels:[18,7]};
 const isHouse=p=>p?.id==='casa-baja'||p?.id==='casa-alta';
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 function tone(col,d){let n=parseInt(col.slice(1),16);return '#'+[n>>16,(n>>8)&255,n&255].map(v=>clamp(v+d,0,255).toString(16).padStart(2,'0')).join('')}
 function rng(seed){return n=>{seed=(Math.imul(seed,1664525)+1013904223)|0;return(seed>>>0)%n}}
 const colors={salon:['#895039','#a16743','#ae7850','#583a30','#eab787'],hall:['#80503c','#955b40','#a46c49','#543630','#cbb28c'],stairs:['#80503c','#955b40','#a46c49','#543630','#cbb28c'],zen:['#8e5f45','#97654a','#a57553','#503832','#acaec0'],nara:['#b17f65','#bc896a','#c79a7a','#67453f','#d3afb3'],mara:['#9c724e','#ac8157','#b78e64','#624633','#a3b7a3'],aseo:['#315e60','#66928b','#a5bba4','#244648','#9abcb1'],cocina:['#505b58','#b9ac88','#c8bfa1','#353d3c','#aaa989']};
 function canvas(w,h){let v=document.createElement('canvas');v.width=w;v.height=h;return v}
 function floor(r){
  const k=[r.style,r.w,r.h].join(':');if(tileCache.has(k))return tileCache.get(k);
  let cv=canvas(r.w,r.h),c=cv.getContext('2d'),pal=colors[r.style]||colors.hall,rand=rng(r.x+r.y+431);
  const rect=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
  rect(0,0,r.w,r.h,pal[3]);
  if(r.style==='aseo'||r.style==='cocina'){
   let s=r.style==='aseo'?18:28;
   for(let y=0;y<r.h;y+=s)for(let x=0;x<r.w;x+=s){let col=tone((x/s+y/s)%2?pal[1]:pal[r.style==='aseo'?2:0],rand(13)-6);rect(x+1,y+1,s-1,s-1,col);rect(x+2,y+2,s-3,1,tone(col,15));rect(x+s-2,y+2,1,s-3,tone(col,-15));if(rand(4)===0){rect(x+4,y+s-5,4,1,tone(col,-9));rect(x+9,y+7,2,1,tone(col,10));}}
  }else{
   const w=15,h=54;
   for(let x=0;x<r.w;x+=w)for(let y=-(Math.floor(x/w)%3)*18;y<r.h;y+=h){
    const base=pal[rand(3)],col=tone(base,rand(13)-6);rect(x+1,y+1,w-1,h-1,col);rect(x+2,y+2,1,h-3,tone(col,22));rect(x+w-2,y+2,1,h-3,tone(col,-24));rect(x+2,y+1,w-3,1,tone(col,19));
    for(let j=0;j<4;j++){let xx=x+3+rand(w-6),yy=y+3+rand(h-12);rect(xx,yy,1,3+rand(14),tone(col,rand(2)?-13:13))}
    if(rand(4)===0){rect(x+6,y+10,3,7,tone(col,-18));rect(x+7,y+11,1,5,tone(col,-6))}
   }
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
  let H=72*k,top=y-H,wall=pal[4];
  rr(c,x-3*k,top-4*k,w+6*k,H+5*k,'#2d2428');rr(c,x,top,w,H,wall);
  if(['aseo','cocina'].includes(s.r.style)){
   const tile=rng(s.a+s.line+64);for(let yy=top+7*k;yy<y-17*k;yy+=14*k)for(let xx=x;xx<x2;xx+=18*k){let ww=Math.min(18*k,x2-xx);rr(c,xx,yy,ww,13*k,tone(wall,tile(19)-9));rr(c,xx,yy,ww,1*k,tone(wall,22));rr(c,xx,yy+13*k,ww,1*k,tone(wall,-30));rr(c,xx+ww-1*k,yy,1*k,13*k,tone(wall,-24))}
  }else{
   for(let xx=x;xx<x2;xx+=13*k){rr(c,xx,top,Math.min(4*k,x2-xx),H,tone(wall,-25));rr(c,xx+4*k,top,Math.min(2*k,x2-xx-4*k),H,tone(wall,20))}
  }
  rr(c,x,top,w,4*k,'#78513b');rr(c,x,top,w,1*k,'#c99b69');rr(c,x,y-18*k,w,18*k,'#824d36');rr(c,x,y-18*k,w,3*k,'#d19a61');rr(c,x,y-15*k,w,1*k,'#422a29');
  for(let xx=x+3*k;xx<x2-4*k;xx+=21*k){const ww=Math.min(16*k,x2-xx-2*k);rr(c,xx,y-12*k,ww,8*k,'#5d352d');rr(c,xx+1*k,y-11*k,ww-2*k,6*k,'#9b6445');rr(c,xx+2*k,y-10*k,ww-4*k,1*k,'#b67e50')}
  rr(c,x,y-3*k,w,3*k,'#492d2b');rr(c,x,y-1*k,w,1*k,'#291f24');
  if(s.b-s.a>=110&&!['stairs','hall'].includes(s.r.style)){const ww=Math.min(65,(s.b-s.a)*.43);windowSprite(c,(x+x2)/2,top+9*k,k,ww,s.r.style==='aseo')}
 }
 function base(scene,p,project){
  const c=scene.c,v=scene.floorView;rr(c,0,0,768,432,'#100e18');
  for(const r of p.rooms){const [x,y]=project(scene,r.x,r.y),[x2,y2]=project(scene,r.x+r.w,r.y+r.h);rr(c,x-5,y-3,x2-x+10,y2-y+9,'#29202a');c.drawImage(floor(r),x,y,x2-x,y2-y)}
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
   if(o.axis==='h'){rr(c,x,y-4*k,x2-x,8*k,'#684431');rr(c,x,y-2*k,x2-x,3*k,'#c18a56');for(let a of [x,x2]){rr(c,a-3*k,y-18*k,6*k,22*k,'#3f2a28');rr(c,a-2*k,y-18*k,2*k,19*k,'#bd8b58')}}
   else{rr(c,x-4*k,y,8*k,y2-y,'#714b36');rr(c,x-1*k,y,2*k,y2-y,'#c89b68');for(let a of [y,y2])rr(c,x-6*k,a-2*k,12*k,4*k,'#422c29')}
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
  let ww=w,hh=h;if(a.k==='hamper'){ww=27;hh=35}if(a.k==='towels'){ww=18;hh=25}
  if(a.k==='stairsDown')hh=83;
  if(a.k==='radio'){const skip=Math.round(h*.58);sy+=skip;h-=skip;hh=h;}
  c.drawImage(im,sx,sy,w,h,Math.round(x-ww*k/2),Math.round(y-hh*k),Math.round(ww*k),Math.round(hh*k));
  if(a.k==='radio'){const r=(u,v,w,h,col)=>rr(c,x+u*k,y+v*k,w*k,h*k,col);r(-17,-43,34,16,'#392529');r(-16,-42,32,14,'#aa6542');r(-13,-39,10,9,'#432e29');r(-12,-38,8,1,'#755b48');r(-12,-35,8,1,'#755b48');r(0,-39,14,5,'#cfbc78');r(4,-32,8,2,'#66513b');r(-11,-49,2,7,'#a5a38c');r(-11,-49,10,1,'#a5a38c')}
  return true
 }
 function footprint(a){return defs[a.k]}
 function blocks(a,x,y){const d=footprint(a);if(!d||['stairs','stairsDown','towels'].includes(a.k))return false;return x>a.x-d[0]/2-5&&x<a.x+d[0]/2+5&&y>a.y-d[1]-4&&y<a.y+7}
 return {key,isHouse,base,drawWall,drawItem,footprint,blocks};
})();
