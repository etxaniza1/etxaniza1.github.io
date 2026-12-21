/* Ribera v152 — plantas transitables, cámara superior frontal.
   Cada estancia conserva su ID narrativo; las estancias de una planta
   comparten coordenadas, colisiones y una única escena visible. */
const FloorPlan=(()=>{
 const R=(id,x,y,w,h,style=id)=>({id,x,y,w,h,style});
 const H=(y,a,b)=>({axis:'h',line:y,a,b}),V=(x,a,b)=>({axis:'v',line:x,a,b});
 const P=(id,x,y,k,label,extra={})=>({room:id,x,y,k,label,...extra});
 const plans=[
 {id:'casa-baja',root:'casa',outside:'afueras',
 rooms:[R('aseo',0,0,180,166),R('casa',0,166,180,218,'hall'),R('casa',180,0,300,384,'salon'),R('cocina',480,0,240,384)],
 open:[H(166,71,143),V(180,268,344),V(480,274,350)],
 spawn:{casa:[126,358],cocina:[544,311],aseo:[108,147]},exit:[126,367],stairLanding:[112,323],stairs:[49,343,'piso','Subir'],items:[
 P('aseo',57,66,'bath','Bañera'),P('aseo',142,78,'wc','Cisterna'),P('aseo',35,140,'sink','Lavarse'),
 P('casa',143,237,'shoeRack'),P('casa',27,369,'plant'),
 P('casa',224,62,'books','Leer'),P('casa',437,62,'books','Leer'),
 P('casa',330,127,'couch','Sentarse'),P('casa',330,210,'coffee','Merendar'),P('casa',330,323,'tv'),
 P('casa',231,218,'armchair','Sentarse',{facing:'right'}),P('casa',427,218,'armchair','Sentarse',{facing:'left'}),P('casa',229,340,'radio','Receptor'),P('casa',448,355,'plant'),
 P('cocina',525,57,'counterSink','Lavarse'),P('cocina',605,57,'counterStove','Preparar'),P('cocina',679,63,'fridge','Nevera'),
 P('cocina',676,177,'counter','Preparar'),P('cocina',605,263,'table','Comer'),P('cocina',686,353,'plant')],
 rugs:[['casa',250,136,160,146,'#727f68'],['casa',97,341,59,25,'#677d71'],['aseo',72,100,61,29,'#54878b']]},
 {id:'casa-alta',root:'piso',outside:null,
 rooms:[R('zen',0,0,252,260),R('nara',252,0,228,260),R('mara',480,0,240,260),R('piso',0,260,720,124,'hall')],
 open:[H(260,116,188),H(260,326,398),H(260,568,640)],
 spawn:{piso:[108,340],zen:[145,231],nara:[362,231],mara:[604,232]},stairLanding:[109,338],stairs:[51,367,'casa','Bajar'],items:[
 P('zen',61,122,'bedzen','Dormir'),P('zen',217,55,'closet','Armario'),P('zen',184,169,'pc','Ordenador'),P('zen',184,208,'chair','Sentarse',{facing:'back'}),
 P('zen',55,219,'books','Leer',{low:true}),P('zen',115,148,'guitar','Guitarra'),P('zen',232,237,'plant'),P('zen',117,66,'nightstand'),
 P('nara',292,123,'bednara','Cama'),P('nara',437,57,'closet','Armario'),P('nara',430,169,'artdesk','Dibujar'),P('nara',292,208,'bear','Peluche'),P('nara',349,64,'nightstand'),P('nara',454,231,'plant'),
 P('mara',611,114,'bedmara','Cama'),P('mara',524,188,'vanity','Escribir'),P('mara',682,56,'closet','Armario'),P('mara',528,59,'nightstand'),P('mara',688,228,'plant'),
 P('piso',258,367,'plant'),P('piso',464,367,'plant')],
 rugs:[['zen',103,93,79,97,'#64798c'],['nara',339,100,73,91,'#b78393'],['mara',570,135,105,66,'#838f75'],['piso',134,304,550,33,'#947e68']]},
 {id:'escuela-central',root:'vestibulo',outside:'instituto',rooms:[R('aula',0,0,480,310),R('vestibulo',0,310,480,116),R('vestibulo',144,426,192,72,'hall')],open:[H(310,207,273),H(426,144,336)],spawn:{aula:[240,294],vestibulo:[240,467]},exit:[240,478],items:[
 P('aula',240,54,'teacherDesk'),P('aula',42,45,'books'),P('aula',436,45,'books'),...([100,240,380].flatMap(x=>[131,238].flatMap(y=>[P('aula',x,y,'desk','Estudiar'),P('aula',x,y+40,'chair','Sentarse')]))),P('aula',25,285,'plant'),P('aula',455,285,'plant'),
 P('vestibulo',55,345,'locker','Taquilla'),P('vestibulo',134,345,'locker','Taquilla'),P('vestibulo',346,345,'locker','Taquilla'),P('vestibulo',425,345,'locker','Taquilla'),P('vestibulo',60,414,'bench','Sentarse'),P('vestibulo',420,414,'bench','Sentarse'),P('vestibulo',305,418,'panel','Horarios')],rugs:[['vestibulo',195,463,90,23,'#627c80']]},
 {id:'cantina',root:'comedor',outside:'instituto',rooms:[R('comedor',0,0,462,330)],spawn:{comedor:[231,303]},exit:[231,310],items:[P('comedor',74,52,'counter'),P('comedor',175,52,'stand','Comer'),P('comedor',286,52,'counter'),P('comedor',400,53,'fridge'),...([91,231,371].flatMap(x=>[145,253].flatMap(y=>[P('comedor',x,y,'table','Menú'),P('comedor',x,y+40,'chair','Sentarse')]))),P('comedor',27,300,'bin'),P('comedor',435,305,'plant')],rugs:[]},
 {id:'deportes',root:'gym',outside:'instituto',rooms:[R('gym',0,0,540,374)],spawn:{gym:[270,347]},exit:[270,350],items:[P('gym',270,58,'hoop','Entrenar'),P('gym',57,94,'locker','Taquilla'),P('gym',480,94,'locker','Taquilla'),P('gym',56,180,'bench','Gradas'),P('gym',484,180,'bench','Gradas'),P('gym',56,275,'bench','Gradas'),P('gym',484,275,'bench','Gradas'),P('gym',78,350,'rack'),P('gym',461,350,'rack')],rugs:[]},
 {id:'estudio-radio',root:'radio',outside:'instituto',rooms:[R('radio',0,0,306,228)],spawn:{radio:[153,202]},exit:[153,209],items:[P('radio',154,64,'radio','Emitir'),P('radio',48,50,'speaker'),P('radio',257,50,'speaker'),P('radio',62,157,'couch','Sentarse'),P('radio',245,159,'pc','Mezclar'),P('radio',246,199,'chair','Sentarse'),P('radio',281,217,'plant')],rugs:[['radio',103,84,102,92,'#656581']]},
 {id:'lectura',root:'biblioteca',outside:'instituto',rooms:[R('biblioteca',0,0,420,302)],spawn:{biblioteca:[210,276]},exit:[210,281],items:[P('biblioteca',54,43,'books','Leer'),P('biblioteca',145,43,'books','Leer'),P('biblioteca',235,43,'books','Leer'),P('biblioteca',365,43,'books','Leer'),P('biblioteca',56,148,'books','Leer'),P('biblioteca',362,148,'books','Leer'),P('biblioteca',144,159,'desk','Estudiar'),P('biblioteca',274,159,'desk','Estudiar'),P('biblioteca',144,200,'chair','Sentarse'),P('biblioteca',274,200,'chair','Sentarse'),P('biblioteca',57,258,'couch','Sentarse'),P('biblioteca',370,270,'plant')],rugs:[['biblioteca',95,100,230,123,'#8a8068']]},
 {id:'musica',root:'club',outside:'instituto',rooms:[R('club',0,0,332,236)],spawn:{club:[166,208]},exit:[166,217],items:[P('club',45,45,'speaker','Ensayar'),P('club',287,45,'speaker','Ensayar'),P('club',168,58,'pc','Mezclar'),P('club',62,132,'guitar'),P('club',266,135,'guitar'),P('club',76,200,'couch','Sentarse'),P('club',260,202,'couch','Sentarse'),P('club',167,135,'coffee')],rugs:[['club',82,75,168,92,'#755f81']]},
 {id:'sala-cine',root:'cine',outside:'centro',rooms:[R('cine',0,0,444,350)],spawn:{cine:[222,324]},exit:[222,331],items:[...([101,191,281].flatMap(y=>[110,334].map(x=>P('cine',x,y,'couch','Sentarse',{style:'cinema'})))),P('cine',368,320,'camera','Proyectar'),P('cine',54,323,'bin')],rugs:[['cine',195,55,54,248,'#9b4e56']]},
 {id:'recreativos',root:'arcade',outside:'centro',rooms:[R('arcade',0,0,324,260)],spawn:{arcade:[162,230]},exit:[162,241],items:[P('arcade',41,52,'game','Jugar'),P('arcade',121,52,'game','Jugar'),P('arcade',202,52,'game','Jugar'),P('arcade',282,52,'game','Jugar'),P('arcade',45,152,'game','Jugar'),P('arcade',278,152,'game','Jugar'),P('arcade',43,235,'speaker','Música'),P('arcade',276,235,'speaker','Música'),P('arcade',162,159,'coffee')],rugs:[['arcade',89,82,145,121,'#675282']]},
 {id:'tienda',root:'mika',outside:'centro',rooms:[R('mika',0,0,348,276)],spawn:{mika:[174,245]},exit:[174,256],items:[P('mika',43,52,'fridge','Bebida'),P('mika',119,52,'shelf','Pan'),P('mika',220,52,'shelf','Pan'),P('mika',307,52,'fridge','Bebida'),P('mika',92,147,'shelf','Pan'),P('mika',254,147,'shelf','Pan'),P('mika',65,248,'till','Caja'),P('mika',306,248,'bin')],rugs:[['mika',133,232,82,28,'#5e757c']]},
 {id:'panaderia',root:'horno',outside:'afueras',rooms:[R('horno',0,0,294,224)],spawn:{horno:[147,195]},exit:[147,205],items:[P('horno',49,45,'rack'),P('horno',146,45,'counterStove'),P('horno',242,45,'rack'),P('horno',58,121,'bakery','Bollo'),P('horno',145,121,'bakery','Pan'),P('horno',238,121,'till','Mostrador'),P('horno',25,198,'plant'),P('horno',268,198,'bin')],rugs:[['horno',108,181,78,26,'#997258']]},
 {id:'cafeteria',root:'cafe',outside:'centro',rooms:[R('cafe',0,0,342,274)],spawn:{cafe:[171,246]},exit:[171,253],items:[P('cafe',50,46,'till','Pedir'),P('cafe',138,46,'bakery','Bollo'),P('cafe',226,46,'counterSink'),P('cafe',307,46,'fridge'),P('cafe',85,145,'table','Comer'),P('cafe',85,189,'chair','Sentarse'),P('cafe',255,145,'table','Comer'),P('cafe',255,189,'chair','Sentarse'),P('cafe',62,249,'couch','Sentarse'),P('cafe',301,250,'plant')],rugs:[['cafe',117,107,103,103,'#8a7762']]},
 {id:'faro',root:'farol',outside:'playa',rooms:[R('farol',0,0,216,216)],spawn:{farol:[108,184]},exit:[108,194],items:[P('farol',46,43,'books','Bitácora'),P('farol',155,44,'radio','Receptor'),P('farol',53,135,'camera','Observar'),P('farol',173,135,'cabinet'),P('farol',188,192,'plant')],rugs:[['farol',86,105,66,55,'#69908d']]}
 ];
 const style={
 salon:['#9e6347','#bc825a','#785945','#c3ab85','#6c7161'],hall:['#a57652','#bf9364','#755e48','#c5b394','#7d715e'],stairs:['#96603f','#b27a4d','#634535','#bba487','#82644a'],
 zen:['#8e624b','#ae805b','#604b42','#8799a6','#465f71'],nara:['#b17f65','#c69b7a','#795b53','#c5a5ad','#8c6679'],mara:['#a47b5b','#bf9971','#745d4b','#a8b7a3','#688373'],
 cocina:['#b2b7ae','#d3cbbc','#6f7776','#d3c6a9','#79958a'],aseo:['#7a9a9d','#9db5b2','#526e75','#bad0c9','#658b90'],aula:['#a98356','#c5a071','#705a43','#c9cab6','#6e8178'],vestibulo:['#b0a89a','#d2c9b8','#746d6a','#bcbdb3','#6b7d83'],comedor:['#b9b4a2','#d7cdb5','#8c887f','#d4c6a8','#8e9a80'],gym:['#c59a62','#d6af78','#8c6b4c','#b2bfc0','#617b8d'],
 radio:['#776987','#908199','#51485d','#82768f','#4e495e'],club:['#826a7b','#a18996','#55465c','#8f8198','#60576e'],biblioteca:['#9f7250','#b68c64','#6d503d','#baaa90','#7e6650'],cine:['#663e51','#815368','#493344','#865563','#52384e'],arcade:['#5c526f','#756681','#40374e','#656a83','#45495f'],mika:['#a1aeb3','#c1cccb','#71818b','#b9c9c8','#587687'],horno:['#bf926d','#d5b08a','#947052','#cfb395','#96775c'],cafe:['#a67457','#bd8f68','#755745','#c5a992','#866454'],farol:['#91a6a2','#b3c5bb','#647b7a','#a7bfb7','#60827f']
 };
 const byZone={},tileStyle=new Set(['cocina','aseo','mika','vestibulo','comedor','farol']),cache=new Map();
 function setupPlan(p){
  p.open=p.open||[];p.w=Math.max(...p.rooms.map(r=>r.x+r.w));p.h=Math.max(...p.rooms.map(r=>r.y+r.h));
  if(p.exit){const [x,y]=p.exit,r=p.rooms.find(r=>x>r.x+30&&x<r.x+r.w-30&&r.y+r.h-y>=0&&r.y+r.h-y<=30);if(r)p.open.push(H(r.y+r.h,x-30,x+30))}
  p.zones=[...new Set(p.rooms.map(r=>r.id))];p.segments=[];
  const sides={};for(const r of p.rooms){byZone[r.id]=p;for(const [axis,line,a,b,face] of [['h',r.y,r.x,r.x+r.w,'back'],['h',r.y+r.h,r.x,r.x+r.w,'front'],['v',r.x,r.y,r.y+r.h,'side'],['v',r.x+r.w,r.y,r.y+r.h,'side']]){
    let key=axis+':'+line;(sides[key]??=[]).push({axis,line,a,b,face,r});}}
  for(const list of Object.values(sides)){
   const {axis,line}=list[0],opens=p.open.filter(o=>o.axis===axis&&o.line===line);
   const coords=[...new Set([...list.flatMap(s=>[s.a,s.b]),...opens.flatMap(o=>[o.a,o.b])])].sort((a,b)=>a-b);
   for(let j=0;j+1<coords.length;j++){let a=coords[j],b=coords[j+1],m=(a+b)/2,ss=list.filter(s=>m>s.a&&m<s.b);if(!ss.length||opens.some(o=>m>o.a&&m<o.b))continue;
    let s=ss.find(v=>v.face==='back')||ss[0];p.segments.push({...s,a,b,shared:ss.length>1});}
  }
 }
 const rawHouse=JSON.parse(JSON.stringify(plans.slice(0,2)));
 function configure(house){
  for(const [i,p] of house.entries()){const copy=JSON.parse(JSON.stringify(p));delete plans[i].stairConfig;Object.assign(plans[i],copy);setupPlan(plans[i]);plans[i].solids=plans[i].items.slice();}
 }
 plans.forEach(setupPlan);
 if(typeof Draft!=='undefined'&&Draft.active)configure(Draft.active.plans);
 const get=z=>byZone[z],roomAt=(p,x,y)=>p.rooms.find(r=>x>=r.x&&x<=r.x+r.w&&y>=r.y&&y<=r.y+r.h);
 function install(scene){
  for(const p of plans){
   for(const z of p.zones){
    const w=scene.worlds[z];if(!w)throw Error('Missing floor world '+z);
    const actors=w.things.filter(a=>a.skin);w.things=[];w.actions=[];w.plan=p;
    puntos[z]=p.spawn[z]||[p.w/2,p.h-25];
    for(const a of actors){a.x=puntos[z][0]+24;a.y=puntos[z][1]-22;a.home=a.x;a.homeY=a.y;w.things.push(a);w.actions.push(a)}
   }
   for(const a of p.items){let w=scene.worlds[a.room];w.things.push(a);if(a.label)w.actions.push(a)}
   if(p.exit){let [x,y]=p.exit;scene.worlds[p.root].actions.push({x,y,k:'exit',label:'Salir',room:p.root})}
   p.solids=p.items.slice();
   if(p.stairs){let [x,y,to,label]=p.stairs,a={x,y,k:to==='piso'?'stairs':'stairsDown',room:p.root,...p.stairConfig};scene.worlds[p.root].things.push(a);p.solids.push(a);scene.worlds[p.root].actions.push({x,y:y+8,k:'door',to,label,room:p.root})}
  }
 }
 function objects(scene,p,field){return p.zones.flatMap(z=>scene.worlds[z][field]).filter(a=>!a.found)}
 function free(scene,z,x,y){
  const p=get(z);if(!p||!roomAt(p,x,y))return false;
  for(const s of p.segments){if(s.axis==='h'&&Math.abs(y-s.line)<7&&x>s.a-7&&x<s.b+7)return false;if(s.axis==='v'&&Math.abs(x-s.line)<7&&y>s.a-7&&y<s.b+7)return false}
  return !p.solids.some(a=>!a.skin&&(HomeArt.isHouse(p)?HomeArt.blocks(a,x,y):RoomVolume.known(a.k)&&RoomVolume.blocks(a,x,y)));
 }
 function npcSpot(scene,z,n,r){
  const p=get(z),rooms=p.rooms.filter(a=>a.id===z&&a.style!=='stairs'&&a.h>=65),others=objects(scene,p,'things').filter(a=>a.skin&&a.label!==n);
  let candidates=[];for(let a of rooms)for(let y=a.y+29;y<a.y+a.h-15;y+=25)for(let x=a.x+20;x<a.x+a.w-15;x+=25)if(free(scene,z,x,y)&&!others.some(b=>Math.hypot(b.x-x,b.y-y)<26))candidates.push([x,y]);
  if(!candidates.length)return null;
  let j=[...n].reduce((a,c)=>a+c.charCodeAt(0),0)%candidates.length;let [x,y]=candidates[j],stride=[18,10,0].find(d=>[-d,0,d].every(off=>free(scene,z,x+off,y)));return [x,y,stride||0];
 }
 function view(scene){
  const p=scene.roomPlan,house=HomeArt.isHouse(p),pitch=house?.57:.90,wall=house?106:76,k=house?Math.max(.78,Math.min(1.06,728/p.w,402/(p.h*pitch+wall))):Math.max(.65,Math.min(1.38,698/p.w,382/(p.h*.90+80))),sy=k*pitch;
  const totalW=p.w*k,totalH=p.h*sy+wall*k;
  const x=totalW<=728?(768-totalW)/2:Math.min(24,Math.max(744-totalW,384-scene.player.x*k));
  const y=totalH<=414?(432-totalH)/2+wall*k:Math.min(62,Math.max(410-p.h*sy,228-scene.player.y*sy));
  return {x,y,k,sy};
 }
 function project(scene,x,y){const v=scene.floorView||view(scene);return [Math.round(v.x+x*v.k),Math.round(v.y+y*v.sy),v.k]}
 function shade(hex,n){let v=parseInt(hex.slice(1),16);return '#'+[v>>16,(v>>8)&255,v&255].map(x=>Math.max(0,Math.min(255,x+n)).toString(16).padStart(2,'0')).join('')}
 function surface(r){
  const key=r.style+':'+r.w+':'+r.h;if(cache.has(key))return cache.get(key);
  const cv=document.createElement('canvas');cv.width=r.w;cv.height=r.h;const c=cv.getContext('2d');c.imageSmoothingEnabled=false;const pal=style[r.style]||style.hall;
  let seed=r.w*41+r.h*31+r.style.charCodeAt(0);const rand=n=>{seed=(Math.imul(seed,1664525)+1013904223)|0;return (seed>>>0)%n};
  function rect(x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
  rect(0,0,r.w,r.h,pal[2]);
  if(tileStyle.has(r.style)){let size=r.style==='aseo'?18:26;for(let y=0;y<r.h;y+=size)for(let x=0;x<r.w;x+=size){let col=shade((x/size+y/size)%2?pal[0]:pal[1],rand(9)-4);rect(x+1,y+1,size-1,size-1,col);rect(x+2,y+2,size-3,1,shade(col,12));if(rand(4)===0)rect(x+5,y+5,4,1,shade(col,-8))}}
  else{let ph=12;for(let y=0;y<r.h;y+=ph)for(let x=-(y/ph%2)*37;x<r.w;x+=74){let col=shade(rand(3)?pal[0]:pal[1],rand(11)-5);rect(x,y+1,73,ph-1,col);rect(x+1,y+ph-2,72,1,shade(col,-12));rect(x+1,y+1,72,1,shade(col,18));for(let j=0;j<3;j++)rect(x+8+rand(49),y+3+rand(6),5+rand(15),1,shade(col,rand(2)?7:-8))}}
  if(r.style==='gym'){c.strokeStyle='#e7d6a2';c.lineWidth=2;c.strokeRect(113,44,r.w-226,r.h-76);c.beginPath();c.arc(r.w/2,r.h/2,36,0,Math.PI*2);c.stroke();c.beginPath();c.moveTo(113,r.h/2);c.lineTo(r.w-113,r.h/2);c.stroke();c.strokeRect(r.w/2-48,44,96,60);c.strokeRect(r.w/2-48,r.h-92,96,60)}
  cache.set(key,cv);return cv;
 }
 function drawWall(scene,s){
  const c=scene.c, pal=style[s.r.style]||style.hall,v=scene.floorView,k=v.k,sy=v.sy;
  function rr(x,y,w,h,col){c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),Math.max(1,Math.round(w)),Math.max(1,Math.round(h)))}
  if(s.axis==='v'){let [x,y]=project(scene,s.line,s.a),[,y2]=project(scene,s.line,s.b);rr(x-4*k,y,8*k,y2-y,'#242334');rr(x-3*k,y,5*k,y2-y,pal[2]);rr(x-2*k,y,2*k,y2-y,shade(pal[3],12));return}
  let [x,y]=project(scene,s.a,s.line),[x2]=project(scene,s.b,s.line),w=x2-x;
  if(s.face==='front'){rr(x-2,y-3*k,w+4,7*k,'#302a38');rr(x,y-4*k,w,3*k,shade(pal[2],28));return}
  const h=(s.shared?20:70)*k,top=y-h;
  rr(x-2,top,w+4,h,'#332c37');rr(x,top+3*k,w,h-3*k,pal[3]);rr(x,top+4*k,w,4*k,shade(pal[3],16));rr(x,top+9*k,w,2*k,shade(pal[3],-8));
  if(!s.shared){for(let q=x+6*k;q<x2;q+=19*k)rr(q,top+12*k,2*k,h-25*k,shade(pal[3],-8));}
  rr(x,y-14*k,w,14*k,pal[4]);rr(x,y-15*k,w,2*k,shade(pal[4],24));rr(x,y-3*k,w,3*k,shade(pal[4],-30));
  if(!s.shared&&tileStyle.has(s.r.style)){for(let j=top+13*k;j<y-16*k;j+=8*k)rr(x,j,w,1,shade(pal[3],-21));for(let a=x+18*k;a<x2;a+=18*k)rr(a,top+12*k,1,h-27*k,shade(pal[3],-17))}
  else{for(let a=x+20*k;a<x2-10*k;a+=34*k){rr(a,y-11*k,25*k,7*k,shade(pal[4],-8));rr(a,y-11*k,25*k,1,shade(pal[4],7))}}
  // Only external north walls get windows/fixtures. Interior walls never receive false doorways.
  if(!s.shared&&s.line===s.r.y&&s.b-s.a>=110){
   let cx=(x+x2)/2,fw=Math.min(w-25*k,100*k),fy=top+13*k,fh=37*k,st=s.r.style;
   if(st==='aula'||st==='cine'||st==='gym'||st==='radio'||st==='club'||st==='arcade'){
    fw=Math.min(w-24*k,st==='cine'?210*k:150*k);rr(cx-fw/2-2,fy-2,fw+4,fh+4,'#36323e');rr(cx-fw/2,fy,fw,fh,st==='aula'?'#3c655b':st==='cine'?'#7683a1':'#4c5267');
    if(st==='cine'){rr(cx-fw/2+3,fy+2,fw-6,fh*.6,'#a995a1');rr(cx-fw/2+3,fy+fh*.6,fw-6,fh*.35,'#535d7a')}
    else{c.fillStyle='#e3d8bb';c.textAlign='center';c.font='bold '+Math.max(8,Math.round(9*k))+'px monospace';c.fillText(({aula:'AULA 2º B',gym:'RIBERA',radio:'ON AIR',club:'MÚSICA',arcade:'LUMEN'})[st],cx,fy+14*k)}
   }else if(!['stairs','hall'].includes(st)){
    rr(cx-fw/2-3,fy-2,fw+6,fh+6,'#594635');rr(cx-fw/2,fy,fw,fh,'#4e637d');rr(cx-fw/2+2,fy+2,fw-4,fh*.55,st==='aseo'?'#d8e5db':'#e5d6b7');rr(cx-fw/2+2,fy+fh*.55,fw-4,fh*.35,'#b99181');
    for(let n=0;n<Math.floor(fw/11);n++){let hh=(n*17%11+4)*k;rr(cx-fw/2+3+n*11,fy+fh-2-hh,8,hh,'#45526c')}
    rr(cx-1,fy,3*k,fh,'#735d4d');rr(cx-fw/2-5,fy+fh,fw+10,4*k,'#b99973');rr(cx-fw/2-5,fy+fh+3*k,fw+10,2*k,'#715641');
   }
  }
 }
 function drawBase(scene){
  const c=scene.c,p=scene.roomPlan,v=scene.floorView=view(scene);c.fillStyle='#0c101c';c.fillRect(0,0,768,432);
  for(const r of p.rooms){let [x,y]=project(scene,r.x,r.y),[x2,y2]=project(scene,r.x+r.w,r.y+r.h);c.fillStyle='#322b36';c.fillRect(x-3,y-3,x2-x+6,y2-y+6);c.drawImage(surface(r),x,y,x2-x,y2-y)}
  for(const [z,x,y,w,h,col] of p.rugs||[]){const [u,b]=project(scene,x,y),[r,bt]=project(scene,x+w,y+h);c.fillStyle='#2e303c6b';c.fillRect(u-2,b-2,r-u+4,bt-b+4);c.fillStyle=col;c.fillRect(u,b,r-u,bt-b);c.strokeStyle=shade(col,27);c.lineWidth=1;c.strokeRect(u+3,b+3,r-u-6,bt-b-6);for(let n=u+7;n<r-6;n+=6){c.fillStyle=shade(col,17);c.fillRect(n,b+6,2,2);c.fillRect(n,bt-8,2,2)}}
  // Door gaps carry a sill rather than a teleport trigger.
  for(const o of p.open){let [x,y]=project(scene,o.axis==='h'?o.a:o.line,o.axis==='h'?o.line:o.a),[x2,y2]=project(scene,o.axis==='h'?o.b:o.line,o.axis==='h'?o.line:o.b);c.fillStyle='#ac9470';c.fillRect(x-(o.axis==='v'?3:0),y-(o.axis==='h'?2:0),Math.max(5,x2-x),Math.max(5,y2-y));if(o.axis==='h'){for(let u of [x,x2]){c.fillStyle='#594c40';c.fillRect(u-2,y-13*v.k,4,15*v.k);c.fillStyle='#d5b38a';c.fillRect(u-2,y-13*v.k,2,12*v.k)}}}
  if(p.exit){let [x,y]=project(scene,p.exit[0],p.exit[1]);c.fillStyle='#6b8375';c.fillRect(x-24*v.k,y-8*v.sy,48*v.k,19*v.sy);c.fillStyle='#d5d9bb';c.textAlign='center';c.font='bold '+Math.round(9*v.k)+'px monospace';c.fillText('SALIR',x,y+4);scene.hits.push({x:x-25*v.k,r:x+25*v.k,y:y-12*v.sy,b:y+14*v.sy,to:scene.worlds[p.root].actions.find(a=>a.k==='exit')})}
 }
 function draw(scene){
  const p=scene.roomPlan,c=scene.c;scene.hits=[];const house=HomeArt.isHouse(p);if(house){scene.floorView=view(scene);HomeArt.base(scene,p,project);}else drawBase(scene);
  let queue=scene.things.concat(scene.player,p.segments.map(s=>({wall:s,y:s.axis==='h'?s.line:s.b})),house?p.open.map(o=>({opening:o,y:o.axis==='h'?o.line:o.b})):[]);
  queue.sort((a,b)=>(house&&['stairs','stairsDown'].includes(a.k)?-10000:house&&['stairs','stairsDown'].includes(b.k)?10000:0)||a.y-b.y||Number(!!b.wall)-Number(!!a.wall));
  for(let a of queue){if(a.opening){HomeArt.drawDoor(scene,a.opening,project);continue}if(a.wall){if(house)HomeArt.drawWall(scene,a.wall,project);else drawWall(scene,a.wall);continue}
   c.save();
   if(!house&&a!==scene.player&&!a.skin&&!['stairs','stairsDown'].includes(a.k)&&RoomVolume.known(a.k)&&a.y>scene.player.y+7&&Math.abs(a.x-scene.player.x)<RoomVolume.bounds(a.k)[0]/2+3&&scene.player.y>a.y-RoomVolume.bounds(a.k)[1]-12)c.globalAlpha=.56;
   if(house&&a!==scene.player&&!a.skin){const d0=HomeArt.footprint(a);if(d0&&!['stairs','stairsDown'].includes(a.k)&&a.y>scene.player.y+6&&scene.player.y>a.y-d0[1]-16&&Math.abs(a.x-scene.player.x)<d0[0]/2+5)c.globalAlpha=.68;HomeArt.drawItem(scene,a,project);const d=HomeArt.footprint(a),target=['stairs','stairsDown'].includes(a.k)?scene.actions.find(q=>q.k==='door'&&Math.abs(q.x-a.x)<10):a.label?a:null;if(target&&d){const [x,y,k]=project(scene,a.x,a.y);scene.hits.push({x:x-d[0]/2*k,r:x+d[0]/2*k,y:y-100*k,b:y+5,to:target})}}else scene.item(a);c.restore();
  }
  if(house)HomeArt.finish(scene);
  if(house&&p.exit){let [x,y,k]=project(scene,p.exit[0],p.exit[1]);scene.hits.push({x:x-28*k,r:x+28*k,y:y-12*k,b:y+14*k,to:scene.worlds[p.root].actions.find(a=>a.k==='exit')});c.fillStyle='#ded0a6';c.textAlign='center';c.font='bold '+Math.round(10*k)+'px monospace';c.fillText('▼',x,y+3*k)}
  if(p.stairs){let [x,y]=project(scene,p.stairs[0],p.stairs[1]+8),v=scene.floorView;c.fillStyle='#312b3bc9';c.fillRect(x-28*v.k,y-7*v.k,56*v.k,15*v.k);c.fillStyle='#e4d7b7';c.font='bold '+Math.round(10*v.k)+'px monospace';c.textAlign='center';c.fillText(p.stairs[3],x,y+4*v.k);scene.hits.push({x:x-48*v.k,r:x+48*v.k,y:y-96*v.k,b:y+15*v.k,to:scene.worlds[p.root].actions.find(a=>a.k==='door'&&a.to===p.stairs[2])})}
 }
 return {get,install,objects,free,npcSpot,view,project,roomAt,draw,plans,rawHouse,configure};
})();
