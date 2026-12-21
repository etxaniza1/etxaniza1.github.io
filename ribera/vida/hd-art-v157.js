const SPECIAL_HD_COORDS={"canteenTable":[2,2,144,114],"sportsrack":[150,2,118,144],"projector":[298,2,88,144],"canteenCounter":[446,2,144,108],"publicBench":[2,150,144,90],"noticeboard":[150,150,144,132],"schoolChair":[298,150,101,144],"cafeChair":[446,150,85,144]};
const HOME_HD_COORDS={"stairs":[2,2,102,144],"stairsDown":[150,2,137,144],"couch":[298,2,144,79],"couchBack":[446,2,144,77],"armRight":[2,150,115,144],"armLeft":[150,150,115,144],"coffee":[298,150,144,108],"tv":[446,150,144,142],"bedzen":[2,298,104,144],"pc":[150,298,144,142],"vanity":[298,298,122,144],"books":[446,298,105,144]};
const PUBLIC_HD_COORDS={"desk":[2,2,142,144],"locker":[150,2,134,144],"teacherDesk":[298,2,144,127],"cinema":[446,2,144,110],"shelf":[2,150,144,142],"bakery":[150,150,144,123],"till":[298,150,144,111],"cafeTable":[446,150,120,144],"game":[2,298,89,144],"speaker":[150,298,92,144],"bleachers":[298,298,144,104],"hoop":[446,298,98,144],"mixer":[2,446,144,116],"telescope":[150,446,120,144],"lampfloor":[298,446,88,144],"bin":[446,446,103,144]};
/* HD-2D interior rendering: orthographic ground plane + physical depth,
   separated transparent sprites, baked material texture and dynamic light.
   All coordinates and bounds are shared with collision and interaction. */
const HDArt=(()=>{
 const art={canteenTable:[105,64,35],sportsrack:[65,33,62],projector:[49,29,60],canteenCounter:[105,44,55],publicBench:[89,29,36],noticeboard:[81,23,70],schoolChair:[34,28,40],cafeChair:[32,25,40],desk:[66,39,48],locker:[76,31,76],teacherDesk:[98,43,59],cinema:[108,48,53],shelf:[82,35,70],bakery:[91,40,49],till:[88,39,53],cafeTable:[59,35,49],game:[51,35,73],speaker:[33,25,61],bleachers:[95,38,38],hoop:[70,24,90],mixer:[91,35,65],telescope:[48,32,63],lampfloor:[24,18,63],bin:[23,19,30]};
 const pubCoords=PUBLIC_HD_COORDS;
 const homeBounds={couch:[115,56,40],armchair:[62,43,67],coffee:[78,45,38],tv:[74,33,73],books:[72,28,80],radio:[65,29,48],bedzen:[67,75,60],bednara:[67,76,60],bedmara:[98,77,59],closet:[65,30,73],pc:[79,38,63],chair:[34,25,40],counterSink:[77,33,63],counterStove:[74,33,70],fridge:[51,31,66],counter:[78,33,53],table:[90,72,35],bath:[94,55,34],wc:[44,34,41],sink:[62,29,52],plant:[35,24,29],nightstand:[42,26,46],shoeRack:[55,28,29],bear:[34,26,20],guitar:[30,30,41],artdesk:[80,36,49],vanity:[74,35,68]};
 const stairs=[62,96,59];
 const styles={
 salon:['#a28660','#947953','#635340','#ddd0b6','#8c7557','wood'],hall:['#a08a69','#8c7657','#594c3e','#d8cbb1','#8d755c','wood'],zen:['#8e8581','#a1988f','#5b514c','#aebfc8','#6f7a82','wood'],nara:['#ba9b85','#af8d78','#795c52','#e4c2c2','#b18d88','wood'],mara:['#a99276','#937b63','#665342','#c5cead','#7b8b6a','wood'],cocina:['#9caeaa','#bac7c1','#637d7d','#e3dfce','#97a89b','tile'],aseo:['#92afac','#b7cec5','#5f7e80','#d1e4dc','#849d98','tile'],
 aula:['#b79a72','#a48b67','#78634a','#d7d9c2','#698d83','wood'],vestibulo:['#aeb2aa','#c6c8bc','#79817d','#d5d9cd','#8ca69c','tile'],comedor:['#b7b2a1','#d1cbb5','#888675','#f0dfc0','#a0a88b','tile'],gym:['#c79558','#b98850','#795941','#d4d8c9','#667c8b','court'],radio:['#817590','#6b617b','#40394f','#928aa5','#57566d','wood'],club:['#827787','#716471','#443b4b','#ab91a7','#6c557b','wood'],biblioteca:['#a78059','#92704e','#594536','#d4bd96','#987c58','wood'],cine:['#674055','#512e43','#312436','#745468','#392c46','carpet'],arcade:['#594c70','#4e435e','#30283f','#857b9f','#544862','carpet'],mika:['#a9b5b4','#c1ccca','#71868a','#e1e9e3','#71a4a0','tile'],horno:['#c4a683','#af8e68','#755a48','#e4cdb0','#b68e64','tile'],cafe:['#af845e','#9d7354','#5d4434','#e0c49c','#886347','wood'],farol:['#91aaa5','#aebbb0','#607b79','#bed1c2','#6a9691','wood']};
 const palette=r=>styles[r.style]||styles.hall,cache=new Map();
 function tone(hex,d){let n=parseInt(hex.slice(1),16);return '#'+[n>>16,n>>8&255,n&255].map(v=>Math.max(0,Math.min(255,v+d)).toString(16).padStart(2,'0')).join('')}
 function rect(c,x,y,w,h,col){if(w<=0||h<=0)return;c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),Math.max(1,Math.round(w)),Math.max(1,Math.round(h)))}
 function poly(c,points,col){c.fillStyle=col;c.beginPath();for(let i=0;i<points.length;i++)i?c.lineTo(...points[i]):c.moveTo(...points[i]);c.closePath();c.fill()}
 function grad(c,x,y,x2,y2,stops){const g=c.createLinearGradient(x,y,x2,y2);stops.forEach(([a,b])=>g.addColorStop(a,b));return g}
 function glow(c,x,y,rx,ry,col,alpha){c.save();c.translate(x,y);c.scale(1,ry/rx);const g=c.createRadialGradient(0,0,0,0,0,rx);g.addColorStop(0,col);g.addColorStop(1,'#00000000');c.globalAlpha*=alpha;c.fillStyle=g;c.fillRect(-rx,-rx,rx*2,rx*2);c.restore()}
 function surface(r){const id=r.style+':'+r.w+':'+r.h;if(cache.has(id))return cache.get(id);const cv=document.createElement('canvas');cv.width=r.w;cv.height=r.h;const c=cv.getContext('2d'),[a,b,d,,,kind]=palette(r);let seed=r.w*41+r.h*31+73;const rnd=n=>{seed=(Math.imul(seed,1664525)+1013904223)|0;return(seed>>>0)%n},R=(x,y,w,h,col)=>rect(c,x,y,w,h,col);
 R(0,0,r.w,r.h,d);
 if(kind==='tile'){const size=r.style==='mika'?32:24;for(let y=0;y<r.h;y+=size)for(let x=0;x<r.w;x+=size){const cc=tone((x/size+y/size)%2?a:b,rnd(9)-4);R(x+1,y+1,size-1,size-1,cc);R(x+2,y+2,size-3,1,tone(cc,20));R(x+2,y+2,1,size-3,tone(cc,11));R(x+size-1,y+1,1,size-1,tone(cc,-15));}}
 else if(kind==='carpet'){R(0,0,r.w,r.h,a);for(let y=0;y<r.h;y+=4)for(let x=0;x<r.w;x+=4)R(x+rnd(2),y+rnd(2),2,1,tone(a,rnd(15)-7));}
 else{const W=kind==='court'?18:23,L=kind==='court'?135:95;for(let x=0;x<r.w;x+=W)for(let y=-(Math.floor(x/W)%3)*30;y<r.h;y+=L){let cc=tone(rnd(2)?a:b,rnd(11)-5);R(x+1,y+1,W-1,L-1,cc);R(x+2,y+2,1,L-2,tone(cc,14));R(x+W-1,y+2,1,L-2,tone(cc,-10));for(let j=0;j<4;j++)R(x+4+rnd(W-6),y+5+rnd(L-10),1,4+rnd(14),tone(cc,rnd(2)?7:-8));}
  if(kind==='court'){c.strokeStyle='#eee4c6';c.lineWidth=3;c.strokeRect(101,39,r.w-202,r.h-80);c.beginPath();c.moveTo(101,r.h/2);c.lineTo(r.w-101,r.h/2);c.stroke();c.beginPath();c.arc(r.w/2,r.h/2,44,0,Math.PI*2);c.stroke();c.strokeRect(r.w/2-72,39,144,82);c.strokeRect(r.w/2-72,r.h-121,144,82);c.beginPath();c.arc(r.w/2,41,113,0,Math.PI);c.stroke();c.beginPath();c.arc(r.w/2,r.h-41,113,Math.PI,Math.PI*2);c.stroke();}
 }
 cache.set(id,cv);return cv}
 function base(scene,p,project){const c=scene.c,v=scene.floorView,k=v.k,sy=v.sy;
  const g=grad(c,0,0,0,432,[[0,'#1b2435'],[1,'#101722']]);c.fillStyle=g;c.fillRect(0,0,768,432);
  // A miniature stage slab with real thickness, ambient occlusion and cast shadow.
  for(const r of p.rooms){const [x,y]=project(scene,r.x,r.y),[x2,y2]=project(scene,r.x+r.w,r.y+r.h),w=x2-x,h=y2-y;
   c.save();c.shadowColor='#080c15aa';c.shadowBlur=14*k;c.shadowOffsetY=10*k;rect(c,x-4*k,y-2*k,w+8*k,h+12*k,'#161b25');c.restore();
   rect(c,x-4*k,y,w+8*k,h+10*k,'#463e39');rect(c,x-3*k,y+2*k,w+6*k,h+4*k,'#947f64');c.drawImage(surface(r),x,y,w,h);
   c.fillStyle=grad(c,x,y,x,y+28*k,[[0,'#26283368'],[1,'#24243200']]);c.fillRect(x,y,w,28*k);c.fillStyle=grad(c,x,y,x+13*k,y,[[0,'#201e2b55'],[1,'#211d2700']]);c.fillRect(x,y,13*k,h);
  }
  for(const [z,x,y,w,h,col] of p.rugs||[]){const [l,t]=project(scene,x,y),[r,b]=project(scene,x+w,y+h);rect(c,l-2,t-2,r-l+4,b-t+4,'#291d2c75');rect(c,l,t,r-l,b-t,tone(col,-24));rect(c,l+3,t+3,r-l-6,b-t-6,col);c.strokeStyle=tone(col,25);c.lineWidth=1;c.strokeRect(l+5,t+5,r-l-10,b-t-10);for(let q=l+4;q<r-3;q+=4){rect(c,q,t-2,2,2,tone(col,12));rect(c,q,b,2,2,tone(col,-8))}}
  // Local daylight falls on and is clipped by each room, beneath the actors.
  const dark=['cine','arcade','radio','club'].includes(p.root);
  for(const r of p.rooms){const [x,y]=project(scene,r.x,r.y),[x2,y2]=project(scene,r.x+r.w,r.y+r.h);
   c.save();c.beginPath();c.rect(x,y,x2-x,y2-y);c.clip();
   if(!dark&&r.style!=='hall'&&r.style!=='vestibulo'){const cx=(x+x2)/2,tw=Math.min(65*k,(x2-x)*.3),end=Math.min(y2,y+128*sy);const beam=grad(c,cx,y,cx+40*k,end,[[0,'#fff0c848'],[1,'#fae3af00']]);poly(c,[[cx-tw/2,y],[cx+tw/2,y],[cx+tw/2+57*k,end],[cx-tw/2+57*k,end]],beam);
    poly(c,[[cx-1.6*k,y],[cx+1.6*k,y],[cx+59*k,end],[cx+55*k,end]],'#4e3a3420');glow(c,cx+15*k,y+28*k,95*k,49*k,'#ffe3bd',.13);
   }else if(dark){glow(c,x+(x2-x)*.22,y+40*k,125*k,78*k,p.root==='arcade'?'#65a8ff':'#e4a4b8',.22);glow(c,x+(x2-x)*.8,y+50*k,125*k,82*k,'#a97de8',.22)}
   c.restore();
  }
  for(const o of p.open){let [x,y]=project(scene,o.axis==='h'?o.a:o.line,o.axis==='h'?o.line:o.a),[xx,yy]=project(scene,o.axis==='h'?o.b:o.line,o.axis==='h'?o.line:o.b);if(o.axis==='h'){rect(c,x,y-4*k,xx-x,8*k,'#625649');rect(c,x+2*k,y-3*k,xx-x-4*k,5*k,'#bca88a');rect(c,x+2*k,y-3*k,xx-x-4*k,k,'#e1cbb0')}else{rect(c,x-5*k,y,10*k,yy-y,'#5e5346');rect(c,x-3*k,y+1*k,6*k,yy-y-2*k,'#c7b297')}}
 }
 function window(c,cx,top,w,k,style){const y=top+17*k,h=43*k,x=cx-w/2;rect(c,x-3*k,y-3*k,w+6*k,h+7*k,'#4e433d');rect(c,x,y,w,h,'#987850');rect(c,x+3*k,y+3*k,w-6*k,h-6*k,'#bed5d6');
  const frosted=style==='aseo';if(!frosted){rect(c,x+4*k,y+22*k,w-8*k,h-26*k,'#8ba69d');for(let i=0;i<Math.floor(w/(12*k));i++){let xx=x+4*k+i*12*k,hh=(6+(i*11)%14)*k;rect(c,xx,y+h-5*k-hh,10*k,hh,'#718e8b');rect(c,xx+2*k,y+h-5*k-hh,2*k,hh,'#a8b8a5')}}
  rect(c,x+4*k,y+4*k,w-8*k,2*k,'#e8f4e3');rect(c,cx-1.5*k,y+3*k,3*k,h-6*k,'#957a58');rect(c,x+3*k,y+20*k,w-6*k,3*k,'#957a58');rect(c,x-5*k,y+h,w+10*k,4*k,'#d7b78a');rect(c,x-5*k,y+h+3*k,w+10*k,2*k,'#715a46')}
 function wall(scene,s,project){const c=scene.c,k=scene.floorView.k,[,,,plaster,trim]=palette(s.r),cap=tone(plaster,17),edge=tone(trim,-45);
  if(s.axis==='v'){const [x,y]=project(scene,s.line,s.a),[,y2]=project(scene,s.line,s.b),h=(s.shared?27:33)*k,w=12*k;
   rect(c,x-w/2-1,y-h,w+2,y2-y+h+2,edge);rect(c,x-w/2,y-h,w,y2-y,cap);rect(c,x-w/2+2*k,y-h+3*k,w-4*k,y2-y-2*k,tone(plaster,-9));rect(c,x-w/2,y2-h,w,h,plaster);rect(c,x-w/2,y2-6*k,w,6*k,trim);rect(c,x-w/2,y-h,2*k,y2-y+h,cap);rect(c,x+w/2-2*k,y-h,2*k,y2-y+h,edge);return
  }
  const [x,y]=project(scene,s.a,s.line),[xx]=project(scene,s.b,s.line),w=xx-x,back=s.face==='back'&&!s.shared,H=(back?92:s.shared?29:19)*k,top=y-H;
  rect(c,x-2*k,top-2*k,w+4*k,H+5*k,edge);rect(c,x,top,w,H,plaster);rect(c,x,top,w,5*k,cap);rect(c,x,top+5*k,w,2*k,tone(plaster,-22));
  if(back){c.fillStyle=grad(c,x,top+7*k,x,y,[[0,tone(plaster,-10)],[.4,plaster],[1,tone(plaster,-25)]]);c.fillRect(x,top+7*k,w,H-7*k);
   rect(c,x,y-23*k,w,23*k,tone(plaster,-18));rect(c,x,y-24*k,w,2*k,cap);
   if(['aseo','cocina','mika','comedor','horno'].includes(s.r.style)){for(let i=x+1;i<xx;i+=17*k)rect(c,i,y-43*k,k,35*k,tone(plaster,-20));for(let j=y-43*k;j<y-8*k;j+=12*k)rect(c,x,j,w,1,tone(plaster,-19))}
   if(w>95*k){const cx=(x+xx)/2,st=s.r.style;
    if(st==='aula'||st==='cine'||st==='gym'||st==='radio'||st==='club'||st==='arcade'){
     const ww=Math.min(w-25*k,(st==='cine'?260:180)*k),l=cx-ww/2,t=top+15*k,hh=52*k;
     rect(c,l-4*k,t-4*k,ww+8*k,hh+8*k,'#3f3842');rect(c,l,t,ww,hh,st==='aula'?'#3e6659':st==='cine'?'#c5ceda':'#30394d');
     if(st==='cine'){c.fillStyle=grad(c,l,t,l,t+hh,[[0,'#dae9ec'],[1,'#7d8ca9']]);c.fillRect(l,t,ww,hh);poly(c,[[l,t+hh],[l+ww*.35,t+hh*.44],[l+ww*.6,t+hh],[l+ww*.8,t+hh*.57],[l+ww,t+hh]],'#526681');rect(c,l,t+hh-6*k,ww,6*k,'#292d42');}
     else if(st==='aula'){c.strokeStyle='#d5dfbc';c.lineWidth=1;c.strokeRect(l+12*k,t+9*k,ww*.33,23*k);rect(c,l+ww*.49,t+12*k,ww*.34,1*k,'#e0e5c4');rect(c,l+ww*.49,t+20*k,ww*.25,1*k,'#c9ddbd');rect(c,l+ww*.49,t+28*k,ww*.30,1*k,'#c9ddbd');rect(c,l,t+hh,ww,4*k,'#b79f72');}
     else{c.font='bold '+Math.round(11*k)+'px monospace';c.textAlign='center';c.fillStyle=st==='arcade'?'#f496e1':'#c3d9d5';c.fillText(({gym:'RIBERA',radio:'ON AIR',club:'MÚSICA',arcade:'LUMEN'})[st],cx,t+30*k)}
    }else if(!['hall','vestibulo'].includes(st)){window(c,cx,top,Math.min(w-26*k,102*k),k,st)}
   }
  }
  rect(c,x,y-7*k,w,8*k,trim);rect(c,x,y-7*k,w,2*k,tone(trim,25));rect(c,x,y,w,2*k,edge);
 }
 function door(scene,o,project){const c=scene.c,k=scene.floorView.k,[x,y]=project(scene,o.axis==='h'?o.a:o.line,o.axis==='h'?o.line:o.a),[xx,yy]=project(scene,o.axis==='h'?o.b:o.line,o.axis==='h'?o.line:o.b);if(o.axis==='h'){for(const q of [x,xx]){rect(c,q-4*k,y-38*k,8*k,40*k,'#4a3a31');rect(c,q-3*k,y-37*k,6*k,37*k,'#a27e57');rect(c,q-3*k,y-37*k,2*k,35*k,'#e2c399');rect(c,q-5*k,y-39*k,10*k,3*k,'#d7be98')}}else{for(const q of [y,yy]){rect(c,x-6*k,q-32*k,12*k,35*k,'#57483a');rect(c,x-4*k,q-31*k,8*k,32*k,'#b8996f');rect(c,x-4*k,q-31*k,2*k,30*k,'#ead2ac')}}}
 function keyFor(a,p){if(a.k==='couch'&&a.style==='cinema')return 'cinema';if(a.k==='bench'&&p?.root==='gym')return 'bleachers';if(a.k==='radio'&&p?.root==='radio')return 'mixer';if(a.k==='camera')return p?.root==='cine'?'projector':'telescope';if(a.k==='table'&&p?.root==='cafe')return 'cafeTable';if(a.k==='rack')return p?.root==='gym'?'sportsrack':'shelf';if(a.k==='stand')return 'canteenCounter';if(a.k==='table'&&p?.root==='comedor')return 'canteenTable';if(a.k==='bench')return 'publicBench';if(a.k==='chair'&&a.facing==='back')return p?.root==='cafe'?'cafeChair':'schoolChair';if(a.k==='panel')return 'noticeboard';return a.k}
 function bounds(a,p){if(a.low&&a.k==='books')return [72,28,30];if(['stairs','stairsDown'].includes(a.k))return stairs;const key=keyFor(a,p);return art[key]||homeBounds[key]||RoomVolume.bounds(key)||[40,25,40]}
 function blocks(a,x,y,p){const [w,d]=bounds(a,p);if(a.solid===false)return false;return x>a.x-w/2-4&&x<a.x+w/2+4&&y>a.y-d-4&&y<a.y+5}
 function contact(c,x,y,w,d,k,sy){c.save();c.translate(x+2*k,y-d*sy*.35);c.scale(1,Math.max(.16,d*sy/(w*k)*.83));const r=w*k*.65,g=c.createRadialGradient(0,0,r*.2,0,0,r);g.addColorStop(0,'#17152080');g.addColorStop(.65,'#17152040');g.addColorStop(1,'#17152000');c.fillStyle=g;c.fillRect(-r,-r,r*2,r*2);c.restore()}
 function drawAtlas(scene,key,coords,tex,x,y,w,h){const d=coords[key];if(!d)return false;const im=scene.textures.get(tex).getSourceImage();scene.c.drawImage(im,...d,Math.round(x-w/2),Math.round(y-h),Math.round(w),Math.round(h));return true}
 function stair(scene,a,project){const c=scene.c,k=scene.floorView.k,sy=scene.floorView.sy,[x,y]=project(scene,a.x,a.y),w=62*k,d=96*sy;
  // Same actual opening, same x/y on both storeys. Upper floor shows a recessed shaft.
  if(a.k==='stairsDown'){rect(c,x-w/2-3*k,y-d-3*k,w+6*k,d+6*k,'#4e3e32');rect(c,x-w/2,y-d,w,d,'#191a23');
   for(let i=0;i<8;i++){const yy=y-d+i*d/8,cc=tone('#ad8456',-48+i*6);rect(c,x-w/2+5*k,yy,w-10*k,d/8-1,cc);rect(c,x-w/2+5*k,yy,w-10*k,1,tone(cc,28))}
   rect(c,x-w/2-3*k,y-d-3*k,5*k,d+6*k,'#d1b18b');rect(c,x+w/2-2*k,y-d-3*k,5*k,d+6*k,'#8e694a');rect(c,x-w/2-3*k,y-d-3*k,w+6*k,4*k,'#c8a47a');
  }else{
   const r=5.8*k;for(let i=7;i>=0;i--){const yy=y-i*d/8,zz=(i+1)*r;rect(c,x-w/2,yy-zz,w,d/8+r,'#62432f');rect(c,x-w/2+2*k,yy-zz,w-4*k,d/8,'#bf8954');rect(c,x-w/2+3*k,yy-zz,w-6*k,1,'#ebc48b');rect(c,x-w/2+2*k,yy-zz+d/8,w-4*k,r,'#8d5b3e')}
   for(const side of [-1,1]){const xx=x+side*(w/2-3*k);poly(c,[[xx-2*k,y],[xx+2*k,y],[xx+2*k,y-d-8*r],[xx-2*k,y-d-8*r]],'#62452e');for(let i=0;i<4;i++){const yy=y-i*d/3-i*8*r/3;rect(c,xx-2*k,yy-19*k,4*k,19*k,'#a4794d');rect(c,xx-2*k,yy-19*k,1*k,18*k,'#e7c495')}poly(c,[[xx-3*k,y-20*k],[xx+3*k,y-20*k],[xx+3*k,y-d-8*r-20*k],[xx-3*k,y-d-8*r-20*k]],'#ba895b')}
  }
 }
 function item(scene,a,project){let p=scene.roomPlan,c=scene.c,key=keyFor(a,p),[w,d,h]=bounds(a,p),[x,y,k]=project(scene,a.x,a.y),sy=scene.floorView.sy;
  if(['stairs','stairsDown'].includes(a.k)){drawAtlas(scene,a.k,HOME_HD_COORDS,'home-hd157',x,y,w*k,(a.k==='stairs'?92:96*.65)*k);return}
  contact(c,x,y,w,d,k,sy);
  if(SPECIAL_HD_COORDS[key]&&drawAtlas(scene,key,SPECIAL_HD_COORDS,'specialist-hd157',x,y,w*k,(h+d*.65)*k))return;
  if(art[key]&&drawAtlas(scene,key,pubCoords,'public-hd157',x,y,w*k,(h+d*.65)*k))return;
  // The original home atlas complements the new hand-rendered public furniture.
  const hk=key==='armchair'?(a.facing==='right'?'armRight':'armLeft'):key==='couch'&&a.facing==='back'?'couchBack':key;
  if(!a.low&&HOME_HD_COORDS[hk]&&drawAtlas(scene,hk,HOME_HD_COORDS,'home-hd157',x,y,w*k,(h+d*.65)*k))return;
  if(homeBounds[key]){HomeArt.drawItem(scene,{...a,k:key,width:w,height:h+d*.65},project);return}
  if(RoomVolume.known(key))RoomVolume.draw(scene,{...a,k:key});
 }
 function finish(scene,p,project){const c=scene.c,k=scene.floorView.k,t=scene.t||0;
  // Cinematic colour grading, local screen and lamp glow, with a gentle edge falloff.
  const dark=['cine','arcade','club','radio'].includes(p.root);const time=typeof record==='undefined'?780:record.time,night=Math.max(0,Math.min(1,(time-1080)/200));if(night>0){c.fillStyle='rgba(40,47,85,'+night*.22+')';c.fillRect(0,0,768,432)}if(dark){c.fillStyle='#27244525';c.fillRect(0,0,768,432)}
  for(const a of scene.things){if(a.skin)continue;const [x,y,scale]=project(scene,a.x,a.y);if(a.k==='nightstand'||a.k==='lampfloor'){glow(c,x,y-39*scale,48*scale,38*scale,'#ffd688',.18);glow(c,x,y,62*scale,25*scale,'#ffb65c',.09)}else if(a.k==='game'||a.k==='pc'||a.k==='radio'){const pulse=.10+.025*Math.sin(t/900+a.x);glow(c,x,y-51*scale,35*scale,32*scale,a.k==='game'?'#b278fc':'#78bced',pulse)}}
  const vg=c.createRadialGradient(384,220,105,384,220,460);vg.addColorStop(0,'#0e132000');vg.addColorStop(.65,'#1114240d');vg.addColorStop(1,'#080d1b65');c.fillStyle=vg;c.fillRect(0,0,768,432);
 }
 function marker(c,x,y,k,label){c.font='bold '+Math.max(8,Math.round(9*k))+'px sans-serif';c.textAlign='center';const w=c.measureText(label).width+14*k;rect(c,x-w/2,y-8*k,w,13*k,'#18212ddd');c.fillStyle='#f9dfae';c.fillText(label,x,y+2*k);}
 function indicators(scene,project){const c=scene.c,t=scene.t||0;
  if(scene.path?.length){const end=scene.path[0],[x,y,k]=project(scene,end.x,end.y);c.save();c.strokeStyle='#e2f5cfb0';c.lineWidth=1.5;c.beginPath();c.ellipse(x,y,(7+Math.sin(t/160))*k,4*k,0,0,2*Math.PI);c.stroke();c.restore()}
  if(scene.dialog||scene.seat||scene.challenge)return;const a=scene.close?.();if(a&&a.k!=='exit'&&a.k!=='door'&&!a.skin){const [x,y,k]=project(scene,a.x,a.y),[w,d,h]=bounds(a,scene.roomPlan);const by=y-(h+d*.65)*k-7;const cy=by+Math.sin(t/230)*2;c.save();c.fillStyle='#ffdf9a';poly(c,[[x,cy+4],[x-3,cy],[x,cy-4],[x+3,cy]],'#ffdf9a');c.restore()}
 }
 return {base,wall,door,item,finish,marker,bounds,blocks,indicators};
})();
