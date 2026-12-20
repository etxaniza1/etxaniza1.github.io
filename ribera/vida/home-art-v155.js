/* Original hand-painted sprite atlas and 2D tile layers for the house only. */
const HomeArt=(()=>{
 const key='home-painted-v1',coords={"couch":[0,0,115,72],"armchair":[128,0,68,95],"coffee":[256,0,84,68],"tv":[384,0,74,94],"books":[512,0,72,98],"radio":[640,0,65,66],"bedzen":[0,128,67,98],"bednara":[128,128,67,101],"bedmara":[256,128,98,99],"closet":[384,128,65,92],"pc":[512,128,88,84],"chair":[640,128,36,57],"counterSink":[0,256,78,83],"counterStove":[128,256,74,93],"fridge":[256,256,51,87],"counter":[384,256,78,74],"table":[512,256,90,76],"stairs":[640,256,86,114],"bath":[0,384,95,70],"wc":[128,384,44,63],"sink":[256,384,62,71],"plant":[384,384,42,44],"nightstand":[512,384,42,63],"shoeRack":[640,384,78,67],"guitar":[0,512,30,61],"bear":[128,512,34,37],"artdesk":[256,512,77,52],"vanity":[384,512,79,62],"stairsDown":[640,256,86,114]},tileCache=new Map();
 const alias={desk:'pc',lampfloor:'nightstand',pot:'plant'};
 const size=(k)=>coords[alias[k]||k];
 const defs={couch:[115,56],armchair:[68,49],coffee:[84,48],tv:[74,33],books:[72,28],bedzen:[67,75],bednara:[67,76],bedmara:[98,77],closet:[65,30],pc:[88,38],desk:[88,38],chair:[36,25],counterSink:[78,33],counterStove:[74,33],counter:[78,33],fridge:[51,31],table:[90,72],stairs:[86,116],stairsDown:[86,116],bath:[95,55],wc:[44,34],sink:[62,29],plant:[42,25],nightstand:[42,26],radio:[65,29],shoeRack:[55,28],bear:[34,26],guitar:[30,30],artdesk:[77,42],vanity:[79,40]};
 const isHouse=p=>p?.id==='casa-baja'||p?.id==='casa-alta';
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 function tone(col,d){let n=parseInt(col.slice(1),16);return '#'+[n>>16,(n>>8)&255,n&255].map(v=>clamp(v+d,0,255).toString(16).padStart(2,'0')).join('')}
 function rng(seed){return n=>{seed=(Math.imul(seed,1664525)+1013904223)|0;return(seed>>>0)%n}}
 const colors={salon:['#744330','#98613b','#a66c42','#442a29','#83917d'],hall:['#744330','#98613b','#ac7548','#442a29','#8b997e'],stairs:['#744330','#98613b','#a66c42','#442a29','#8b997e'],zen:['#77513a','#93603e','#a47047','#432f2b','#768c98'],nara:['#9a654d','#ac795b','#c18b64','#54372e','#b68e90'],mara:['#8e6240','#a57448','#b78254','#50342a','#8e9b73'],aseo:['#315c60','#719589','#9eb5a6','#27454a','#7fada4'],cocina:['#4b5360','#c8bc92','#d1c5a4','#363b40','#a1b3a5']};
 function canvas(w,h){let v=document.createElement('canvas');v.width=w;v.height=h;return v}
 function floor(scene,r){
  const k=[r.style,r.w,r.h].join(':');if(tileCache.has(k))return tileCache.get(k);
  let cv=canvas(r.w,r.h),c=cv.getContext('2d'),pal=colors[r.style]||colors.hall,rand=rng(r.x+r.y+431);
  const rect=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
  rect(0,0,r.w,r.h,pal[3]);
  // Tiles are drawn with controlled pixel clusters, dark joints and one light edge.
  if(r.style==='aseo'||r.style==='cocina'){
   const ts=r.style==='aseo'?18:28;
   for(let y=0;y<r.h;y+=ts)for(let x=0;x<r.w;x+=ts){let col=tone((x/ts+y/ts)%2?pal[1]:pal[0],rand(13)-6);rect(x+1,y+1,ts-1,ts-1,col);rect(x+2,y+2,ts-3,1,tone(col,25));rect(x+2,y+2,1,ts-3,tone(col,15));rect(x+ts-1,y+2,1,ts-3,tone(col,-24));if(rand(4)===0){rect(x+5,y+5,4,1,tone(col,-12));rect(x+6,y+6,3,1,tone(col,-8))}}
  }else{
   const plank=15,len=66;
   for(let x=0;x<r.w;x+=plank)for(let y=-(Math.floor(x/plank)%3)*22;y<r.h;y+=len){
    const col=tone(pal[rand(3)],rand(15)-7);rect(x+1,y+1,plank-1,len-1,col);rect(x+2,y+2,1,len-2,tone(col,18));rect(x+plank-1,y+2,1,len-2,tone(col,-22));rect(x+2,y+1,plank-3,1,tone(col,22));rect(x+2,y+len-1,plank-3,1,tone(col,-30));
    for(let i=0;i<3;i++){let xx=x+4+rand(plank-7),yy=y+5+rand(len-12);rect(xx,yy,1,4+rand(10),tone(col,rand(2)?13:-13))}
    if(rand(5)===0){rect(x+6,y+14,3,6,tone(col,-16));rect(x+7,y+15,1,4,tone(col,-8))}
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
  let H=86*k,top=y-H,wall=pal[4];
  rr(c,x-3*k,top-4*k,w+6*k,H+5*k,'#211c25');rr(c,x,top,w,H,wall);
  if(['aseo','cocina'].includes(s.r.style)){
   const tile=rng(s.a+s.line+64);for(let yy=top+7*k;yy<y-17*k;yy+=14*k)for(let xx=x;xx<x2;xx+=18*k){let ww=Math.min(18*k,x2-xx);rr(c,xx,yy,ww,13*k,tone(wall,tile(19)-9));rr(c,xx,yy,ww,1*k,tone(wall,22));rr(c,xx,yy+13*k,ww,1*k,tone(wall,-30));rr(c,xx+ww-1*k,yy,1*k,13*k,tone(wall,-24))}
  }else{
   for(let xx=x;xx<x2;xx+=13*k){rr(c,xx,top,Math.min(4*k,x2-xx),H,tone(wall,-25));rr(c,xx+4*k,top,Math.min(2*k,x2-xx-4*k),H,tone(wall,20))}
  }
  rr(c,x,top,w,4*k,'#78513b');rr(c,x,top,w,1*k,'#c99b69');rr(c,x,y-24*k,w,24*k,'#82452e');rr(c,x,y-24*k,w,4*k,'#cc8e54');rr(c,x,y-20*k,w,2*k,'#422a29');
  for(let xx=x+3*k;xx<x2-4*k;xx+=21*k){const ww=Math.min(16*k,x2-xx-2*k);rr(c,xx,y-12*k,ww,8*k,'#5d352d');rr(c,xx+1*k,y-11*k,ww-2*k,6*k,'#9b6445');rr(c,xx+2*k,y-10*k,ww-4*k,1*k,'#b67e50')}
  rr(c,x,y-3*k,w,3*k,'#492d2b');rr(c,x,y-1*k,w,1*k,'#291f24');
  if(s.b-s.a>=110&&!['stairs','hall'].includes(s.r.style)){const ww=Math.min(65,(s.b-s.a)*.43);windowSprite(c,(x+x2)/2,top+10*k,k*1.05,ww,s.r.style==='aseo')}
 }
 function base(scene,p,project){
  const c=scene.c,v=scene.floorView;rr(c,0,0,768,432,'#100e18');
  for(const r of p.rooms){const [x,y]=project(scene,r.x,r.y),[x2,y2]=project(scene,r.x+r.w,r.y+r.h);rr(c,x-5,y-3,x2-x+10,y2-y+9,'#29202a');c.drawImage(floor(scene,r),x,y,x2-x,y2-y);for(let n=0;n<4;n++){rr(c,x+n*3,y+n*2,x2-x-n*6,2,'#261e2b30');rr(c,x+n*2,y,2,y2-y,'#24192526');rr(c,x2-n*2-2,y,2,y2-y,'#24192526')}}
  for(const [z,x,y,w,h,col] of p.rugs||[]){const [u,b]=project(scene,x,y),[r,bt]=project(scene,x+w,y+h);const k=v.k;
   rr(c,u-2,b-2,r-u+4,bt-b+4,'#352b2f80');rr(c,u,b,r-u,bt-b,tone(col,-18));rr(c,u+3*k,b+3*k,r-u-6*k,bt-b-6*k,col);rr(c,u+6*k,b+6*k,r-u-12*k,2*k,tone(col,28));rr(c,u+6*k,bt-8*k,r-u-12*k,2*k,tone(col,28));
   const rand=rng(x+y+90);for(let j=0;j<Math.floor(w*h/210);j++){let rx=u+8*k+rand(Math.max(1,Math.floor(r-u-16*k))),ry=b+9*k+rand(Math.max(1,Math.floor(bt-b-18*k)));rr(c,rx,ry,2*k,1*k,tone(col,rand(2)?12:-12))}
   for(let a=u+4*k;a<r-2*k;a+=4*k){rr(c,a,b-3*k,2*k,3*k,tone(col,16));rr(c,a,bt,2*k,3*k,tone(col,-8))}
  }
  // Sunlight is painted on the floor, underneath props and actors.
  for(const r of p.rooms.filter(q=>['salon','cocina','zen','nara','mara'].includes(q.style))){
   const [x,y]=project(scene,r.x+r.w/2,r.y),k=v.k,sy=v.sy;
   c.save();c.beginPath();const [l,t]=project(scene,r.x,r.y),[ri,bt]=project(scene,r.x+r.w,r.y+r.h);c.rect(l,t,ri-l,bt-t);c.clip();c.fillStyle='#ffbc6265';c.beginPath();c.moveTo(x-31*k,y);c.lineTo(x+31*k,y);c.lineTo(x+76*k,y+155*sy);c.lineTo(x+2*k,y+155*sy);c.closePath();c.fill();c.fillStyle='#47302b38';c.beginPath();c.moveTo(x-3*k,y);c.lineTo(x+2*k,y);c.lineTo(x+45*k,y+155*sy);c.lineTo(x+40*k,y+155*sy);c.closePath();c.fill();c.restore()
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
  let ww=w,hh=h;if(a.k==='stairs'||a.k==='stairsDown')hh=106;if(a.k==='shoeRack'){ww=55;hh=Math.round(h*55/w)}
  const d=footprint(a);
  if(d&&!['stairs','stairsDown'].includes(a.k)){const sw=Math.round(d[0]*k);rr(c,x-sw/2+2,y-2,sw+1,4,'#20172528');rr(c,x-sw/2+5,y,sw-5,4,'#21162440');rr(c,x-sw/2+9,y+3,sw-12,2,'#21162425');}
  c.drawImage(im,sx,sy,w,h,Math.round(x-ww*k/2),Math.round(y-hh*k),Math.round(ww*k),Math.round(hh*k));
  return true
 }
 function finish(scene){const c=scene.c;const g=c.createRadialGradient(384,220,110,384,220,455);g.addColorStop(0,'#1b142000');g.addColorStop(.62,'#1b142014');g.addColorStop(1,'#0c091b65');c.fillStyle=g;c.fillRect(0,0,768,432)}
 function footprint(a){return defs[a.k]}
 function blocks(a,x,y){const d=footprint(a);if(!d||['stairs','stairsDown','towels'].includes(a.k))return false;return x>a.x-d[0]/2-5&&x<a.x+d[0]/2+5&&y>a.y-d[1]-4&&y<a.y+7}
 return {key,isHouse,base,drawWall,drawItem,finish,footprint,blocks};
})();
