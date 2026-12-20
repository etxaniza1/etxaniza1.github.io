/* Ribera: material, carpintería y arquitectura de las habitaciones.
   Texturas de pared en la misma proyección de suelo del motor; sin muebles
   impresos en las paredes. Las aperturas tienen jambas, dintel y alféizar. */
const RoomArchitecture=(()=>{
 const palettes={
  casa:['#bdab91','#536e68','#93694d','plaster'],piso:['#c9b396','#766258','#8b634c','plaster'],
  zen:['#8796aa','#415a72','#657184','plaster'],nara:['#bca1ad','#855b75','#a57b86','plaster'],
  mara:['#a4b2a1','#58796b','#776756','plaster'],cocina:['#d9cbb1','#73908a','#947c61','tile'],
  aseo:['#bacdca','#678d91','#6f9290','tile'],mika:['#bcc5c7','#526f83','#9a9c92','tile'],
  biblioteca:['#baa389','#71594d','#8b664f','plaster'],club:['#81758d','#4d465e','#81647f','acoustic'],
  cafe:['#c6a692','#75584f','#94735d','brick'],horno:['#d0b59b','#916c54','#ac8463','brick'],
  farol:['#acb8ae','#53757b','#788e86','brick'],arcade:['#5f657c','#383d55','#646485','acoustic'],
  aula:['#c4c6b3','#657c78','#88897a','plaster'],vestibulo:['#c8c4b8','#657985','#8d9190','stone'],
  comedor:['#d4c3a9','#879a8a','#a08f78','tile'],gym:['#acb8b8','#526e87','#7a8a8b','stone'],
  radio:['#827b92','#4d4961','#6b617c','acoustic'],cine:['#85505d','#4e344d','#9f6f65','fabric']
 };
 const cache=new Map(),doorInfo={},relief={};
 const C={ink:'#272635',oak:'#87644e',lightOak:'#c9a580',darkOak:'#584738',metal:'#677784',cream:'#ebdfc4',dark:'#303443'};
 function shade(hex,n){const v=parseInt(hex.slice(1),16);return '#'+[v>>16,(v>>8)&255,v&255].map(x=>Math.max(0,Math.min(255,Math.round(x+n))).toString(16).padStart(2,'0')).join('')}
 function make(zone,side=false,customDoors){
  const key=zone+':'+side;if(cache.has(key))return cache.get(key);
  const W=side?398:834,H=255,p=palettes[zone]||palettes.casa,[wall,base,trim,material]=p;
  const features=[];if(!side)relief[zone]=features;
  const cv=document.createElement('canvas');cv.width=W;cv.height=H;const c=cv.getContext('2d');c.imageSmoothingEnabled=false;
  let seed=zone.split('').reduce((n,x)=>n*31+x.charCodeAt(0),47)+(side?3571:0);
  const rand=n=>{seed=(Math.imul(seed,1664525)+1013904223)|0;return (seed>>>0)%n};
  function rect(x,y,w,h,col){c.fillStyle=col;c.fillRect(Math.floor(x),Math.floor(y),Math.ceil(w),Math.ceil(h))}
  function line(x1,y1,x2,y2,col,w=1){c.beginPath();c.moveTo(Math.round(x1),Math.round(y1));c.lineTo(Math.round(x2),Math.round(y2));c.strokeStyle=col;c.lineWidth=w;c.stroke()}
  function poly(points,col){c.beginPath();points.forEach(([x,y],j)=>j?c.lineTo(Math.round(x),Math.round(y)):c.moveTo(Math.round(x),Math.round(y)));c.closePath();c.fillStyle=col;c.fill()}
  function label(x,y,t,col=C.cream,size=12){c.font='bold '+size+'px monospace';c.textAlign='center';c.textBaseline='middle';c.fillStyle=col;c.fillText(t,x,y)}
  function circle(x,y,r,col){c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=col;c.fill()}
  // The wall surface uses a restrained non-repeating plaster/stone grain and
  // broad baked shading, rather than a repeated stripe or poster texture.
  for(let y=0;y<H;y++)rect(0,y,W,1,shade(wall,Math.round(7*Math.sin(y/H*Math.PI)-y*.065-(side?8:0))));
  for(let n=0;n<W*2;n++){let x=rand(W),y=18+rand(216),v=rand(7);rect(x,y,1+rand(3),1,shade(wall,(v-3)*3-(side?8:0)))}
  function tiles(y0,y1,tw,th,col,brick=false){
   rect(0,y0,W,y1-y0,shade(col,-27));
   for(let y=y0,j=0;y<y1;y+=th,j++)for(let x=brick&&j%2?-Math.floor(tw/2):0;x<W;x+=tw){
    const t=shade(col,rand(10)-5);rect(x+1,y+1,tw-2,Math.min(th-2,y1-y-1),t);
    rect(x+2,y+2,tw-4,1,shade(t,11));rect(x+1,Math.min(y1-1,y+th-2),tw-2,1,shade(t,-9));
    if(brick)rect(x+5,y+5+rand(Math.max(1,th-8)),3+rand(8),1,shade(t,-8));
   }
  }
  if(material==='tile')tiles(96,243,38,25,shade(wall,-3));
  if(material==='brick')tiles(24,190,52,19,wall,true);
  if(material==='stone')tiles(20,196,104,57,wall,true);
  if(material==='acoustic'){
   rect(0,18,W,175,shade(wall,-20));
   for(let x=7;x<W;x+=61){rect(x,26,54,158,shade(wall,-5));for(let j=2;j<53;j+=4)for(let y=30;y<180;y+=6)rect(x+j,y,1,1,shade(wall,-21));rect(x,26,54,2,shade(wall,7));rect(x+52,28,2,155,shade(wall,-27))}
  }
  if(material==='fabric'){
   for(let x=0;x<W;x+=32){rect(x,15,32,175,shade(wall,rand(9)-4));rect(x,16,2,173,shade(wall,-17));for(let y=22;y<185;y+=5)rect(x+3,y,25,1,'#ffffff08')}
  }
  // Real wall base, casing and crown, with a top bevel and lower contact edge.
  let panelY=material==='tile'?213:material==='acoustic'?198:192;
  rect(0,panelY,W,255-panelY,base);
  if(['casa','piso','zen','nara','mara','biblioteca','cafe','horno'].includes(zone)){
   for(let x=0;x<W;x+=64){rect(x+3,panelY+7,58,43,shade(base,4));rect(x+5,panelY+10,54,37,shade(base,-4));rect(x+5,panelY+10,54,1,shade(base,-19));rect(x+5,panelY+46,54,1,shade(base,17));}
  }else if(zone==='gym'){for(let x=0;x<W;x+=68){rect(x+2,panelY+4,64,46,shade(base,rand(7)-3));rect(x+2,panelY+4,64,2,shade(base,15))}}
  rect(0,panelY-4,W,5,shade(trim,-18));rect(0,panelY-5,W,2,shade(trim,32));
  rect(0,242,W,13,shade(base,-24));rect(0,240,W,3,shade(base,16));rect(0,253,W,2,shade(base,-35));
  rect(0,0,W,8,shade(trim,-22));rect(0,8,W,5,shade(trim,16));rect(0,13,W,2,shade(trim,-10));rect(0,15,W,4,'#211d3028');
  function frame(x,y,w,h,col=trim,th=6){
   rect(x+3,y+4,w+2,h+4,'#241d3338');
   rect(x,y,w,h,shade(col,-28));
   rect(x+1,y+1,w-2,th-1,shade(col,23));
   rect(x+1,y+1,th-1,h-2,shade(col,12));
   rect(x+w-th,y+1,th-1,h-2,shade(col,-18));
   rect(x+1,y+h-th,w-2,th-1,shade(col,-8));
   rect(x+th,y+th,w-th*2,h-th*2,'#262a37');
  }
  function window(x,y,w,h,view='city'){
   frame(x,y,w,h,zone==='aseo'?'#9aa9a6':trim,8);
   const a=x+8,b=y+8,ww=w-16,hh=h-16;
   rect(a,b,ww,hh,'#252c4d');
   // Deep reveal: shadow at the lintel and light on the inner sill.
   poly([[a,b],[a+ww,b],[a+ww-7,b+8],[a+7,b+8]],'#24273b');
   poly([[a,b],[a+7,b+8],[a+7,b+hh-5],[a,b+hh]],'#4b4d60');
   const xx=a+7,yy=b+8,vw=ww-14,vh=hh-14;
   if(view==='frost'){
    rect(xx,yy,vw,vh,'#a9c5cb');for(let j=0;j<12;j++)rect(xx+rand(Math.max(1,vw-4)),yy+rand(Math.max(1,vh-3)),4,2,'#d7e5df80');
   }else{
    for(let j=0;j<vh;j++)rect(xx,yy+j,vw,1,shade(j<vh*.52?'#516384':'#ba827f',Math.round(j*.25)));
    circle(xx+vw*.7,yy+vh*.39,Math.min(10,vw/12),'#ead6b0');
    if(view==='sea'){rect(xx,yy+vh*.68,vw,vh*.32,'#476b80');for(let j=0;j<8;j++)rect(xx+rand(vw-8),yy+vh*.74+rand(Math.max(1,vh*.18)),8+rand(15),1,'#b3c5bf')}
    else{for(let j=0;j<vw;j+=10){const bh=12+rand(Math.max(5,Math.round(vh*.42)));rect(xx+j,yy+vh-bh,9,bh,'#394159');for(let z=yy+vh-bh+4;z<yy+vh-3;z+=7)if(rand(3))rect(xx+j+3,z,2,3,'#e1ba7e')}}
   }
   for(let k=1;k<Math.round(w/80);k++){let u=xx+vw*k/Math.round(w/80);rect(u,yy,4,vh,'#454a59');rect(u,yy,1,vh,'#959e9f')}
   rect(xx,yy+vh*.56,vw,3,'#555b64');rect(xx,yy+vh*.56,vw,1,'#a5a9a3');
   poly([[a,b+hh],[a+ww,b+hh],[a+ww+7,b+hh+7],[a-7,b+hh+7]],shade(trim,30));
   rect(a-7,b+hh+7,ww+14,4,shade(trim,-20));rect(a-7,b+hh+11,ww+14,2,'#29223640');
   if(!side)features.push({k:'sill',x:x-417,w,y:y+h+2,col:trim});
  }
  function door(cx,title,stair=false){
   const w=stair?112:zone==='casa'&&title==='Calle'?70:87,x=cx-w/2,y=stair?67:82,h=255-y;
   const col=['aula','vestibulo','comedor','gym','radio','cine'].includes(zone)?'#858681':C.oak;
   if(!side)features.push({k:'casing',x:x-417,w,y:y-3,col});
   frame(x-7,y-7,w+14,h+7,col,8);
   rect(x+1,y,w-2,h,'#353441');poly([[x+2,y],[x+w-2,y],[x+w-12,y+10],[x+11,y+10]],'#302d36');
   poly([[x+1,y],[x+11,y+10],[x+11,255],[x+1,255]],shade(col,-21));
   poly([[x+w-1,y],[x+w-12,y+10],[x+w-12,255],[x+w-1,255]],shade(col,10));
   if(stair){for(let j=y+10;j<255;j++)rect(x+11,j,w-23,1,shade('#353443',Math.round((j-y)*.06)))}
   else{
    const a=x+11,b=y+10,ww=w-23,hh=255-b;
    rect(a,b,ww,hh,shade(col,-2));
    for(let j=0;j<14;j++){let u=a+3+rand(ww-6);rect(u,b+2+rand(hh-10),1,10+rand(24),shade(col,-10))}
    if(['aula','vestibulo','comedor','gym','radio','cine'].includes(zone)){
     frame(a+6,b+8,ww-12,56,'#626877',4);rect(a+10,b+12,ww-20,48,'#708e9c');rect(a+12,b+14,ww-24,17,'#91aeb2');rect(a+10,b+35,ww-20,2,'#526976');
    }else{
     for(let [py,ph] of [[b+9,61],[b+80,42]]){rect(a+7,py,ww-14,ph,shade(col,-26));rect(a+9,py+2,ww-18,ph-4,shade(col,4));rect(a+9,py+ph-3,ww-18,1,shade(col,27))}
    }
    rect(a+ww-13,b+77,9,13,'#48464a');rect(a+ww-11,b+79,11,4,'#dbbb82');rect(a+ww-11,b+79,11,1,'#f1d8a1');
   }
   // Door signs are attached to lintels, not floating labels across the wall.
   const sw=Math.min(w+12,Math.max(52,title.length*7+14));rect(cx-sw/2,y-22,sw,15,'#343842');rect(cx-sw/2,y-22,sw,1,'#9b9d91');label(cx,y-14,title,C.cream,11);
  }
  function picture(x,y,w,h,mode='landscape'){
   frame(x,y,w,h,'#8e775d',4);rect(x+5,y+5,w-10,h-10,'#ded1b1');
   const a=x+9,b=y+9,ww=w-18,hh=h-18;rect(a,b,ww,hh,mode==='wave'?'#4b647b':'#9db4b1');circle(a+ww*.7,b+hh*.28,Math.min(8,hh*.2),'#e6c594');
   for(let j=0;j<ww;j++){let z=hh*.6+Math.sin(j*.14)*hh*.16;rect(a+j,b+z,1,hh-z,mode==='wave'?'#567e9a':'#5a7c77')}
  }
  function board(x,y,w,h,text){
   frame(x,y,w,h,'#83715d',5);rect(x+6,y+6,w-12,h-12,'#355b54');label(x+w/2,y+19,text,'#dfdfc5',14);
   for(let j=0;j<4;j++)rect(x+13,y+33+j*10,Math.min(w-25,35+rand(80)),1,'#bdc9af');rect(x+10,y+h-5,w-20,3,'#b1a089');
  }
  function mirror(x,y,w,h){frame(x,y,w,h,'#748d91',5);rect(x+6,y+6,w-12,h-12,'#9bbdc5');poly([[x+6,y+h-7],[x+w-7,y+6],[x+w-14,y+6],[x+6,y+h-18]],'#d5e0dc');rect(x+8,y+8,w-16,2,'#b4d0d5')}
  function shelf(x,y,w,kind){
   // A recessed built-in with its own inner reveal and thick shelf edges.
   frame(x,y,w,152,'#78614e',6);const xx=x+8,ww=w-16;
   rect(xx,y+8,ww,135,'#393842');
   for(let j=0;j<3;j++){let yy=y+48+j*44;for(let i=0;i<ww-8;i+=kind==='bread'?19:9){let col=['#9e7d59','#9b6d77','#658d86','#637f9b','#d3c4a0'][rand(5)],h=16+rand(13);
    if(kind==='bread'){circle(xx+i+8,yy-7,7,'#ba8b5f');rect(xx+i+4,yy-10,7,2,'#d7b087')}
    else{rect(xx+i,yy-h,7,h,col);rect(xx+i+1,yy-h+2,1,h-4,shade(col,21))}
   }rect(xx-1,yy,ww+2,6,'#826347');rect(xx-1,yy,ww+2,2,'#b19772')}
  }
  function sconce(x,y){
   // Local ambient light is baked, but at low intensity to avoid plastic glare.
   const grad=c.createRadialGradient(x,y+21,4,x,y+21,72);grad.addColorStop(0,'#ffda8b35');grad.addColorStop(1,'#ffda8b00');
   c.fillStyle=grad;c.fillRect(x-72,y-51,144,144);
   rect(x-4,y-8,8,23,'#54505a');rect(x-9,y+8,18,4,'#776a59');
   poly([[x-12,y+11],[x+12,y+11],[x+8,y+24],[x-8,y+24]],'#d1be98');rect(x-7,y+22,14,2,'#f5dab0');
  }
  function screen(x,y,w,h){
   frame(x,y,w,h,'#514650',6);const a=x+7,b=y+7,ww=w-14,hh=h-14;
   for(let j=0;j<hh;j++)rect(a,b+j,ww,1,j<hh*.4?'#72758e':j<hh*.65?'#b9908d':'#d7b191');
   circle(a+ww*.7,b+hh*.35,14,'#e7d2ab');for(let j=0;j<ww;j++){let z=hh*.64+Math.sin(j*.046)*10+Math.sin(j*.13)*5;rect(a+j,b+z,1,hh-z,'#505973')}
   rect(a,b+hh-5,ww,5,'#343b52');
  }
  // Features belong to each room, not a wallpaper loop.
  const doors=(customDoors||({aula:[['radio','Radio',-258],['exit','Salida',258]],vestibulo:[['aula','Aula 2º B',-258],['exit','Salida',258]],comedor:[['exit','Salida',-258],['exit','Salida',258]],gym:[['exit','Salida',-258],['exit','Salida',258]],radio:[['exit','Salida',-258],['exit','Salida',258]],cine:[['exit','Salida',-258],['exit','Salida',258]]})[zone]||[]);
  if(!side)doorInfo[zone]=doors;
  if(side){
   if(['casa','zen','nara','mara','cafe','aula','vestibulo','gym','cocina','farol'].includes(zone))window(112,60,158,112,zone==='farol'?'sea':zone==='cocina'?'frost':'city');
   else if(zone==='aseo')window(126,65,112,86,'frost');
   else if(['biblioteca','mika','horno'].includes(zone))shelf(103,64,163,zone==='horno'?'bread':'books');
   else if(zone==='cine'){sconce(180,82)}
   else{picture(132,75,92,77,'wave')}
  }else{
   if(zone==='casa'){window(281,54,241,113);picture(207,85,54,62)}
   if(zone==='piso'){picture(370,77,94,83)}
   if(zone==='zen'){window(300,54,260,116);picture(195,68,78,94,'wave')}
   if(zone==='nara'){window(310,55,248,112);picture(203,78,75,73)}
   if(zone==='mara'){window(300,54,248,113);picture(600,82,82,69)}
   if(zone==='cocina'){window(342,65,150,84);for(let x of [241,514]){frame(x,89,80,67,'#7b8d84',5);rect(x+6,95,34,55,'#8ea197');rect(x+42,95,32,55,'#8b9e93');rect(x+33,121,4,10,'#c6c6ad');rect(x+45,121,4,10,'#c6c6ad');rect(x+3,151,73,3,'#627b72')}}
   if(zone==='aseo'){mirror(335,62,164,92);window(608,62,94,85,'frost')}
   if(zone==='mika'){window(314,63,212,105);shelf(34,66,182,'stock');shelf(622,66,170,'stock')}
   if(zone==='biblioteca'){shelf(38,63,217,'books');shelf(306,63,222,'books');shelf(580,63,217,'books')}
   if(zone==='horno'){window(298,59,236,108);shelf(52,70,165,'bread');shelf(620,70,158,'bread')}
   if(zone==='cafe'){window(100,62,205,105);window(526,62,205,105);picture(369,75,96,76)}
   if(zone==='farol'){window(286,55,260,113,'sea');picture(99,80,85,70,'wave')}
   if(zone==='club'){board(288,66,258,101,'CLUB DE MÚSICA');picture(117,72,78,93,'wave');picture(637,72,78,93,'wave')}
   if(zone==='arcade'){frame(290,66,254,92,'#726b90',4);rect(296,72,242,80,'#39445e');label(417,104,'LUMEN', '#c4b4db',24);rect(322,125,190,2,'#88b2bb')}
   if(zone==='aula'){board(307,55,220,116,'AULA 2º B');window(33,63,67,99);window(734,63,67,99)}
   if(zone==='vestibulo'){window(331,54,172,111);picture(34,76,74,78)}
   if(zone==='comedor'){window(331,54,172,111,'frost');board(36,67,74,95,'MENÚ')}
   if(zone==='gym'){frame(343,37,148,48,'#747f83',4);rect(348,42,138,38,'#384a58');label(417,59,'RIBERA', '#c4d2cc',13);rect(377,180,80,11,'#627b82')}
   if(zone==='radio'){window(316,56,202,112);label(417,39,'ON AIR','#d9a2a3',14)}
   if(zone==='cine')screen(247,51,340,131);
   // Mount wall lights on solid patches, avoiding the doors and central glass.
   const lamps=zone==='cine'?[71,216,618,762]:zone==='casa'?[55,568,780]:[55,780];
   for(let x of lamps)if(!doors.some(([, ,dx])=>Math.abs(x-(dx+417))<69))sconce(x,36);
   for(let [dest,title,x] of doors)door(x+417,title,(zone==='casa'&&dest==='piso')||(zone==='piso'&&dest==='casa'));
  }
  // Soft structural shading at corners integrates all fittings with the wall.
  const ao=c.createLinearGradient(0,0,W,0);ao.addColorStop(0,'#1c243344');ao.addColorStop(.12,'#1c243300');ao.addColorStop(.85,'#1c243300');ao.addColorStop(1,'#1c243337');c.fillStyle=ao;c.fillRect(0,0,W,H);
  if(side)rect(0,0,W,H,'#20273516');
  cache.set(key,cv);return cv;
 }
 function finish(scene){
  // Floor threshold and wall juncture are drawn in world-space so the
  // openings are visibly connected to the room instead of floating above it.
  const c=scene.c;const doors=doorInfo[scene.zone]||[];
  const xyz=(x,y,z)=>{let [u,v,k]=scene.project(x,y);return [u,Math.round(v-z*k)]};
  const solid=(points,col)=>{c.beginPath();points.forEach((p,j)=>{const [u,v]=xyz(...p);j?c.lineTo(u,v):c.moveTo(u,v)});c.closePath();c.fillStyle=col;c.fill()};
  const polygon=(points,col)=>{c.beginPath();points.forEach(([x,y],j)=>{let [u,v]=scene.project(x,y);j?c.lineTo(u,v):c.moveTo(u,v)});c.closePath();c.fillStyle=col;c.fill()};
  for(const [dest,_,x] of doors){
   const wide=(scene.zone==='casa'&&dest==='piso'||scene.zone==='piso'&&dest==='casa')?59:43;
   polygon([[x-wide,-194],[x+wide,-194],[x+wide,-181],[x-wide,-181]],'#54464c');
   polygon([[x-wide,-183],[x+wide,-183],[x+wide,-180],[x-wide,-180]],'#a59882');
  }
  // Sills and doorway casing project out from the wall in real room
  // coordinates. Their side faces move when the camera moves.
  for(const f of relief[scene.zone]||[]){
   const z=(255-f.y)*166/(255*1.24),x=f.x,w=f.w,left=x-3,right=x+w+3;
   if(f.k==='sill'){
    solid([[left,-194,z],[right,-194,z],[right,-181,z],[left,-181,z]],shade(f.col,26));
    solid([[left,-181,z],[right,-181,z],[right,-181,z-4],[left,-181,z-4]],shade(f.col,-8));
    solid([[right,-194,z],[right,-181,z],[right,-181,z-4],[right,-194,z-4]],shade(f.col,-22));
   }else{
    for(let xx of [x-5,x+w+1]){
     solid([[xx,-194,0],[xx,-188,0],[xx,-188,z],[xx,-194,z]],shade(f.col,-24));
     solid([[xx,-188,0],[xx+4,-188,0],[xx+4,-188,z],[xx,-188,z]],shade(f.col,12));
    }
    solid([[x-5,-194,z],[x+w+5,-194,z],[x+w+5,-188,z],[x-5,-188,z]],shade(f.col,26));
   }
  }
  const [l,y]=scene.project(-417,-194),[r]=scene.project(417,-194);
  const [lb,yb]=scene.project(-417,-181),[rb]=scene.project(417,-181);
  c.fillStyle='#25203133';c.beginPath();c.moveTo(l,y);c.lineTo(r,y);c.lineTo(rb,yb);c.lineTo(lb,yb);c.closePath();c.fill();
 }
 return {make,finish};
})();
