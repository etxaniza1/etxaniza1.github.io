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
 const colors={
 salon:['#967a59','#a78b66','#b29971','#544735','#d0ccb5'],hall:['#917456','#a38865','#af946f','#544735','#d6cbb0'],stairs:['#917456','#a38865','#af946f','#544735','#d6cbb0'],
 zen:['#867b71','#988b7e','#a59785','#514741','#a7bcca'],nara:['#b3927a','#bfa18a','#c9ad93','#685248','#e1bfc1'],mara:['#9f886c','#ad987a','#b9a082','#574b39','#c1ccad'],
 studio:['#756c80','#91859b','#a89cb1','#4d4657','#c5c3d6'],laundry:['#879b99','#b3c5bf','#cfdbd3','#566565','#d8e2de'],modern:['#85878b','#a2a4a5','#bec2c2','#51575c','#dce1df'],warm:['#a47b58','#bc946b','#d1ad81','#624c3a','#e4cbb1'],library:['#776047','#937559','#a88b65','#4f3c31','#c1b399'],aseo:['#789b9b','#a1b9b0','#bccfc3','#536f73','#d4e4dc'],cocina:['#87999b','#b7c5bd','#c9d1c6','#5d7577','#dde2cc']};

 function canvas(w,h){let v=document.createElement('canvas');v.width=w;v.height=h;return v}
 function floor(scene,r){
  const k=[r.style,r.w,r.h].join(':');if(tileCache.has(k))return tileCache.get(k);
  let cv=canvas(r.w,r.h),c=cv.getContext('2d'),pal=colors[r.style]||colors.hall,rand=rng(r.x+r.y+431);
  const rect=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
  rect(0,0,r.w,r.h,pal[3]);
  // Tiles are drawn with controlled pixel clusters, dark joints and one light edge.
  if(['aseo','cocina','laundry','modern'].includes(r.style)){
   const ts=r.style==='aseo'?18:28;
   for(let y=0;y<r.h;y+=ts)for(let x=0;x<r.w;x+=ts){let col=tone((x/ts+y/ts)%2?pal[1]:pal[0],rand(13)-6);rect(x+1,y+1,ts-1,ts-1,col);rect(x+2,y+2,ts-3,1,tone(col,25));rect(x+2,y+2,1,ts-3,tone(col,15));rect(x+ts-1,y+2,1,ts-3,tone(col,-24));if(rand(4)===0){rect(x+5,y+5,4,1,tone(col,-12));rect(x+6,y+6,3,1,tone(col,-8))}}
  }else{
   const plank=21,len=92;
   for(let x=0;x<r.w;x+=plank)for(let y=-(Math.floor(x/plank)%3)*22;y<r.h;y+=len){
    const col=tone(pal[rand(3)],rand(7)-3);rect(x+1,y+1,plank-1,len-1,col);rect(x+2,y+2,1,len-2,tone(col,10));rect(x+plank-1,y+2,1,len-2,tone(col,-14));rect(x+2,y+1,plank-3,1,tone(col,12));rect(x+2,y+len-1,plank-3,1,tone(col,-19));
    for(let i=0;i<3;i++){let xx=x+4+rand(plank-7),yy=y+5+rand(len-12);rect(xx,yy,1,4+rand(10),tone(col,rand(2)?6:-6))}
    if(rand(5)===0){rect(x+6,y+14,3,6,tone(col,-16));rect(x+7,y+15,1,4,tone(col,-8))}
   }
  }
  if(tileCache.size>100)tileCache.clear();tileCache.set(k,cv);return cv
 }
 function rr(c,x,y,w,h,color){if(w<=0||h<=0)return;c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.max(1,Math.round(w)),Math.max(1,Math.round(h)))}
 function windowSprite(c,x,y,k,w=58,frost=false){
  const R=(a,b,d,e,q)=>rr(c,x+a*k,y+b*k,d*k,e*k,q);
  R(-w/2-5,-3,w+10,49,'#312a2b');R(-w/2-3,0,w+6,44,'#815439');R(-w/2,3,w,38,'#4e3129');
  R(-w/2+3,6,w-6,32,frost?'#b8d0bb':'#97bbce');R(-w/2+4,7,w-8,20,frost?'#cfddd1':'#c6dce0');
  if(!frost){
   R(-w/2+5,22,w-10,15,'#9fb5a1');R(-w/2+5,30,w-10,7,'#6d8978');
   for(let i=0;i<Math.floor((w-10)/10);i++){let xx=-w/2+6+i*10,h=4+(i*17)%10;R(xx,30-h,9,h+7,'#7f9b89');R(xx+2,29-h,5,h+2,'#9cb59a');R(xx+3,32,1,5,'#546f62')}
   R(-w/2+7,9,16,2,'#e6eeea');R(-w/2+11,11,10,2,'#e6eeea');
  }
  R(-w/2+5,9,w-10,2,'#fff2d6');R(-2,5,4,35,'#9b6b42');R(-w/2+1,19,w-2,3,'#9b6b42');R(-w/2-7,41,w+14,5,'#4e302a');R(-w/2-7,41,w+14,2,'#c79862');
  if(!frost){for(let i=0;i<5;i++){R(-w/2-5+i*2,0,2,40,i%2?'#b59465':'#71513d');R(w/2-5+i*2,0,2,40,i%2?'#b59465':'#71513d')}}
 }
 // Cutaway architecture: full rear wall, visible wall thickness on sides and low front partitions.
 function drawWall(scene,s,project){
  const c=scene.c,v=scene.floorView,k=v.k,pal=colors[s.r.style]||colors.hall;
  const edge='#57483e',cap='#e7d8bd',plaster=pal[4],trim='#9a8061';
  if(s.axis==='v'){
   const [x,y]=project(scene,s.line,s.a),[,y2]=project(scene,s.line,s.b);
   const h=(s.shared?25:32)*k,w=12*k;
   rr(c,x-w/2-2,y2-h,w+4,h+4,'#312b2e');
   rr(c,x-w/2,y-h,w,y2-y+h,edge);
   rr(c,x-w/2+1,y-h+1,w-2,y2-y,cap);
   rr(c,x-w/2+1,y-h+4,w-2,y2-y,'#c7b59b');
   rr(c,x-w/2+1,y2-h,w-2,h,plaster);
   rr(c,x-w/2+1,y2-7*k,w-2,7*k,trim);
   rr(c,x-w/2+1,y-h,2*k,y2-y,'#fff0cf');
   rr(c,x+w/2-2*k,y-h,2*k,y2-y+h,'#8e7965');
   return;
  }
  const [x,y]=project(scene,s.a,s.line),[x2]=project(scene,s.b,s.line),w=x2-x;
  if(s.face==='front'||s.shared){
   const h=(s.shared?31:16)*k;
   rr(c,x-2*k,y-h-2*k,w+4*k,h+7*k,'#443a35');
   rr(c,x,y-h,w,h+3*k,plaster);rr(c,x,y-h,w,5*k,cap);
   rr(c,x,y-h+5*k,w,2*k,'#b09a81');rr(c,x,y-5*k,w,8*k,trim);
   rr(c,x,y+1*k,w,2*k,'#635043');return;
  }
  const H=100*k,top=y-H;
  rr(c,x-3*k,top-5*k,w+6*k,H+8*k,'#393235');
  rr(c,x,top,w,H,plaster);
  rr(c,x,top,w,6*k,'#eadecb');rr(c,x,top+6*k,w,2*k,'#a8977f');
  // Soft architectural shadow at the top and around skirting; no noisy stripes.
  for(let n=0;n<5;n++)rr(c,x,top+(8+n)*k,w,k,tone(plaster,-(5-n)*3));
  if(['aseo','cocina'].includes(s.r.style)){
   const tile=rng(s.a+s.line+64);for(let yy=y-49*k;yy<y-8*k;yy+=14*k)for(let xx=x;xx<x2;xx+=18*k){let ww=Math.min(18*k,x2-xx);rr(c,xx,yy,ww,13*k,tone(plaster,tile(8)-5));rr(c,xx,yy,ww,k,tone(plaster,17));rr(c,xx,yy+13*k,ww,k,tone(plaster,-19));rr(c,xx+ww-k,yy,k,13*k,tone(plaster,-15))}
  } else {
   for(let xx=x+5*k;xx<x2;xx+=31*k)rr(c,xx,top+11*k,k,H-24*k,tone(plaster,-7));
   rr(c,x,y-23*k,w,23*k,tone(plaster,-20));
   rr(c,x,y-24*k,w,3*k,tone(plaster,16));
  }
  rr(c,x,y-8*k,w,8*k,trim);rr(c,x,y-8*k,w,2*k,'#c6af8a');rr(c,x,y-2*k,w,3*k,edge);
  if(s.b-s.a>=110&&!['stairs','hall'].includes(s.r.style)){
   const ww=Math.min(88,(s.b-s.a)*.43);
   windowSprite(c,(x+x2)/2,top+13*k,k*1.08,ww,s.r.style==='aseo');
  }
 }
 function drawDoor(scene,o,project){
  const c=scene.c,k=scene.floorView.k;
  const [x,y]=project(scene,o.axis==='h'?o.a:o.line,o.axis==='h'?o.line:o.a);
  const [x2,y2]=project(scene,o.axis==='h'?o.b:o.line,o.axis==='h'?o.line:o.b);
  const wood='#775a43',light='#cfb28a',shadow='#453a35';
  if(o.axis==='h'){
   // Cutaway jambs and open leaf parallel to the adjacent floor. Passage stays clear.
   for(const u of [x,x2]){
    rr(c,u-5*k,y-34*k,10*k,38*k,shadow);
    rr(c,u-3*k,y-33*k,6*k,34*k,wood);
    rr(c,u-3*k,y-33*k,2*k,33*k,light);
    rr(c,u-5*k,y-35*k,10*k,3*k,light);
   }
   rr(c,x+3*k,y-38*k,4*k,34*k,'#644933');rr(c,x+4*k,y-36*k,2*k,31*k,'#c3a47c');
  } else {
   for(const yy of [y,y2]){rr(c,x-7*k,yy-29*k,14*k,33*k,shadow);rr(c,x-5*k,yy-28*k,10*k,30*k,wood);rr(c,x-5*k,yy-28*k,3*k,30*k,light);rr(c,x-7*k,yy-31*k,14*k,4*k,light)}
  }
 }
 function base(scene,p,project){
  const c=scene.c,v=scene.floorView;rr(c,0,0,768,432,'#202632');
  for(const r of p.rooms){const [x,y]=project(scene,r.x,r.y),[x2,y2]=project(scene,r.x+r.w,r.y+r.h);rr(c,x-8,y-3,x2-x+16,y2-y+13,'#242630');rr(c,x-5,y+4,x2-x+10,y2-y+7,'#5f554d');rr(c,x-3,y+5,x2-x+6,y2-y+3,'#9b8872');c.drawImage(floor(scene,r),x,y,x2-x,y2-y);for(let n=0;n<4;n++){rr(c,x+n*3,y+n*2,x2-x-n*6,2,'#261e2b30');rr(c,x+n*2,y,2,y2-y,'#24192526');rr(c,x2-n*2-2,y,2,y2-y,'#24192526')}}
  for(const [z,x,y,w,h,col] of p.rugs||[]){const [u,b]=project(scene,x,y),[r,bt]=project(scene,x+w,y+h);const k=v.k;
   rr(c,u-2,b-2,r-u+4,bt-b+4,'#352b2f80');rr(c,u,b,r-u,bt-b,tone(col,-18));rr(c,u+3*k,b+3*k,r-u-6*k,bt-b-6*k,col);rr(c,u+6*k,b+6*k,r-u-12*k,2*k,tone(col,28));rr(c,u+6*k,bt-8*k,r-u-12*k,2*k,tone(col,28));
   const rand=rng(x+y+90);for(let j=0;j<Math.floor(w*h/210);j++){let rx=u+8*k+rand(Math.max(1,Math.floor(r-u-16*k))),ry=b+9*k+rand(Math.max(1,Math.floor(bt-b-18*k)));rr(c,rx,ry,2*k,1*k,tone(col,rand(2)?12:-12))}
   for(let a=u+4*k;a<r-2*k;a+=4*k){rr(c,a,b-3*k,2*k,3*k,tone(col,16));rr(c,a,bt,2*k,3*k,tone(col,-8))}
  }
  // Sunlight is painted on the floor, underneath props and actors.
  for(const r of p.rooms.filter(q=>['salon','cocina','zen','nara','mara'].includes(q.style))){
   const [x,y]=project(scene,r.x+r.w/2,r.y),k=v.k,sy=v.sy;
   c.save();c.beginPath();const [l,t]=project(scene,r.x,r.y),[ri,bt]=project(scene,r.x+r.w,r.y+r.h);c.rect(l,t,ri-l,bt-t);c.clip();c.fillStyle='#ffdfa82b';c.beginPath();c.moveTo(x-31*k,y);c.lineTo(x+31*k,y);c.lineTo(x+76*k,y+155*sy);c.lineTo(x+2*k,y+155*sy);c.closePath();c.fill();c.fillStyle='#47302b16';c.beginPath();c.moveTo(x-3*k,y);c.lineTo(x+2*k,y);c.lineTo(x+45*k,y+155*sy);c.lineTo(x+40*k,y+155*sy);c.closePath();c.fill();c.restore()
  }
  for(const o of p.open){
   let [x,y]=project(scene,o.axis==='h'?o.a:o.line,o.axis==='h'?o.line:o.a),[x2,y2]=project(scene,o.axis==='h'?o.b:o.line,o.axis==='h'?o.line:o.b),k=v.k;
   if(o.axis==='h'){rr(c,x,y-5*k,x2-x,10*k,'#6c5948');rr(c,x+3*k,y-3*k,x2-x-6*k,6*k,'#d3b88e');rr(c,x+3*k,y-3*k,x2-x-6*k,k,'#ead2ad')}
   else{rr(c,x-6*k,y,12*k,y2-y,'#6c5948');rr(c,x-3*k,y+2*k,6*k,y2-y-4*k,'#d3b88e');rr(c,x-3*k,y+2*k,k,y2-y-4*k,'#ead2ad')}
  }
 }
 function drawSpecial(c,k,x,y,s){
  if(k==='bear'){const r=(a,b,w,h,col)=>rr(c,x+a*s,y+b*s,w*s,h*s,col);r(-12,-27,24,20,'#5b3327');r(-10,-25,20,16,'#c09167');r(-13,-31,7,8,'#895737');r(6,-31,7,8,'#895737');r(-8,-21,16,8,'#f1c99b');r(-6,-24,2,3,'#30212a');r(4,-24,2,3,'#30212a');r(-1,-18,3,2,'#30212a');return true}
  if(k==='guitar'){const r=(a,b,w,h,col)=>rr(c,x+a*s,y+b*s,w*s,h*s,col);r(-8,-19,16,19,'#653724');r(-10,-13,20,10,'#b4763f');r(-6,-19,12,16,'#dca465');r(-3,-14,6,6,'#4c3028');r(-2,-48,4,34,'#864e2f');r(-4,-51,8,7,'#c0894f');r(-1,-45,1,35,'#ebc48e');return true}
  return false
 }
 // Variants retain the same atlas proportions and texture instead of rotating a front-facing sprite.
 const variantCache=new Map();
 function variant(a,im){
  let key=a.low?'low-books':a.k==='chair'&&a.facing==='back'?'chair-back':['artdesk','vanity','stairsDown'].includes(a.k)?a.k:null;
  if(!key)return null;if(variantCache.has(key))return variantCache.get(key);
  let cv,c,r;
  if(key==='low-books'){
   cv=canvas(72,49);c=cv.getContext('2d');c.drawImage(im,512,48,72,49,0,0,72,49);
  }else if(key==='chair-back'){
   cv=canvas(36,57);c=cv.getContext('2d');c.imageSmoothingEnabled=false;c.drawImage(im,640,128,36,57,0,0,36,57);
   r=(x,y,w,h,col)=>rr(c,x,y,w,h,col);r(3,3,29,25,'#4d3025');r(5,5,25,21,'#92613b');r(6,5,23,3,'#d7ad72');r(6,8,2,17,'#b78353');for(let x=10;x<29;x+=5)r(x,9,2,15,'#744a2e');r(5,25,25,3,'#d6a165');
  }else if(key==='stairsDown'){
   // The upper stairwell has a dark opening and compressed visible descending treads.
   cv=canvas(86,76);c=cv.getContext('2d');c.imageSmoothingEnabled=false;r=(x,y,w,h,col)=>rr(c,x,y,w,h,col);
   r(1,2,84,74,'#4c3a31');r(4,4,78,68,'#23222b');
   c.drawImage(im,640,256,86,114,4,7,78,65);
   for(let j=0;j<20;j++)r(9,8+j,68,1,'rgba(24,22,32,'+(.35-j*.012)+')');
   r(0,0,86,4,'#c6af8a');r(0,4,4,68,'#9b7954');r(82,4,4,68,'#78563a');r(0,72,86,4,'#dcc29a');
  }else{
   // Art desk and vanity share the front-view wooden desk's actual pixel texture.
   cv=canvas(88,key==='vanity'?92:66);c=cv.getContext('2d');c.imageSmoothingEnabled=false;r=(x,y,w,h,col)=>rr(c,x,y,w,h,col);
   const off=cv.height-35;
   c.drawImage(im,512,177,88,35,0,off,88,35);
   r(2,off-9,84,14,'#694631');r(4,off-8,80,10,'#b98750');r(5,off-8,78,2,'#e2b875');r(5,off-1,78,2,'#a06435');
   for(let i=0;i<12;i++){let xx=6+(i*19)%72,yy=off-6+i%4;r(xx,yy,3+i%5,1,i%2?'#cc9a5c':'#a87544')}
   r(3,off+2,82,3,'#7f4e2e');r(4,off+2,80,1,'#e3ac62');
   if(key==='artdesk'){
    r(12,off-15,44,12,'#765041');r(13,off-14,42,10,'#e6d4ad');r(16,off-12,27,1,'#bba084');r(19,off-9,24,1,'#bba084');r(63,off-12,7,11,'#754c37');r(64,off-19,2,11,'#bd776b');r(67,off-17,2,9,'#a6ab8e');r(74,off-10,7,7,'#6c8c7c');
   }else{
    r(20,3,47,off-10,'#53382e');r(22,4,43,off-12,'#93683f');r(24,5,39,off-14,'#e0b87d');r(26,7,35,off-17,'#7a644e');r(28,9,31,off-21,'#9eafb4');r(28,9,2,off-21,'#dde4d8');for(let i=0;i<14;i++){r(32+i,11+i,2,1,'#c6d5d5');r(32+i,13+i,2,1,'#b8cbd0')}r(23,off-9,41,4,'#8f6340');r(10,off-13,9,9,'#a97889');r(13,off-16,3,4,'#ead2bd');r(70,off-11,7,8,'#bba076');
   }
  }
  variantCache.set(key,cv);return cv;
 }
 function dimensions(a){const d=ExtraArt.defs[a.k],q=coords[a.k]||[0,0,60,60];let w=d?.w||q[2],h=d?.h||q[3];if(a.k==='shoeRack'){w=55;h=47}if(a.low){w=72;h=49}if(a.k==='artdesk'){w=88;h=66}if(a.k==='vanity'){w=88;h=92}if(['stairs','stairsDown'].includes(a.k)){w=54;h=a.k==='stairs'?72:54}return [a.width||w,a.height||h,a.depth||d?.depth||defs[a.k]?.[1]||24]}
 function drawItem(scene,a,project){
  const c=scene.c,[x,y,k]=project(scene,a.x,a.y),data=size(a.k);
  if(a.k.startsWith('custom:')||ExtraArt.defs[a.k]||['stairs','stairsDown'].includes(a.k)){
   const im=ExtraArt.defs[a.k]?ExtraArt.image(a.k):['stairs','stairsDown'].includes(a.k)?ExtraArt.stair(a.k==='stairsDown',a.style):scene.textures.get(a.k)?.getSourceImage();if(!im)return false;
   const [ww,hh]=dimensions(a);c.save();
   if(a.flip){c.translate(x,0);c.scale(-1,1);c.translate(-x,0)}
   c.drawImage(im,Math.round(x-ww*k/2),Math.round(y-hh*k),Math.round(ww*k),Math.round(hh*k));c.restore();return true;
  }
  if(!data)return drawSpecial(c,a.k,x,y,k);
  let [sx,sy,w,h]=data,im=scene.textures.get(key).getSourceImage();
  let ww=w,hh=h;if(a.k==='stairs')hh=106;if(a.k==='shoeRack'){ww=55;hh=Math.round(h*55/w)}
  const d=footprint(a),alt=variant(a,im);if(alt){ww=alt.width;hh=alt.height;}if(a.width)ww=a.width;if(a.height)hh=a.height;
  if(d&&!['stairs','stairsDown'].includes(a.k)){const sw=Math.round(d[0]*k),depth=Math.min(14,d[1]*.19)*k;
   rr(c,x-sw/2+4*k,y-depth,sw+4*k,depth+6*k,'#302b2b18');rr(c,x-sw/2+7*k,y-depth/2,sw-3*k,depth/2+5*k,'#302b2b25');rr(c,x-sw/2+9*k,y-2*k,sw-8*k,4*k,'#21162448');rr(c,x-sw/2+13*k,y+2*k,sw-15*k,2*k,'#21162425');}
  c.save();
  if(a.flip||(a.k==='armchair'&&a.facing==='right')){c.translate(x,0);c.scale(-1,1);c.translate(-x,0)}
  if(alt)c.drawImage(alt,Math.round(x-ww*k/2),Math.round(y-hh*k),Math.round(ww*k),Math.round(hh*k));
  else c.drawImage(im,sx,sy,w,h,Math.round(x-ww*k/2),Math.round(y-hh*k),Math.round(ww*k),Math.round(hh*k));
  c.restore();
  return true
 }
 function finish(scene){const c=scene.c;const g=c.createRadialGradient(384,220,110,384,220,455);g.addColorStop(0,'#1b142000');g.addColorStop(.62,'#1b142014');g.addColorStop(1,'#0c091b28');c.fillStyle=g;c.fillRect(0,0,768,432)}
 function footprint(a){if(a.solid===false)return null;if(a.k.startsWith('custom:'))return [a.width||60,a.depth||24];const extra=ExtraArt.defs[a.k];if(extra||['stairs','stairsDown'].includes(a.k)){const d=dimensions(a);return [d[0],d[2]]}const d=defs[a.k];return d?[a.width||d[0],a.depth||d[1]]:null}
 function blocks(a,x,y){const d=footprint(a);if(!d||['stairs','stairsDown','towels'].includes(a.k))return false;return x>a.x-d[0]/2-5&&x<a.x+d[0]/2+5&&y>a.y-d[1]-4&&y<a.y+7}
 return {key,isHouse,base,drawWall,drawDoor,drawItem,finish,footprint,blocks,coords,dimensions};
})();
