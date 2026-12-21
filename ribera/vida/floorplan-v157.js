/* Ribera v152 — plantas transitables, cámara superior frontal.
   Cada estancia conserva su ID narrativo; las estancias de una planta
   comparten coordenadas, colisiones y una única escena visible. */
const FloorPlan=(()=>{
 const R=(id,x,y,w,h,style=id)=>({id,x,y,w,h,style});
 const H=(y,a,b)=>({axis:'h',line:y,a,b}),V=(x,a,b)=>({axis:'v',line:x,a,b});
 const P=(id,x,y,k,label,extra={})=>({room:id,x,y,k,label,...extra});
 const plans=[
 {id:'casa-baja',root:'casa',outside:'afueras',
 rooms:[R('aseo',0,0,180,174),R('casa',0,174,180,210,'hall'),R('casa',180,0,300,384,'salon'),R('cocina',480,0,240,384)],
 open:[H(174,77,145),V(180,269,341),V(480,269,341)],
 spawn:{casa:[126,358],cocina:[544,311],aseo:[108,151]},exit:[126,371],stairLanding:[118,350],stairs:[55,342,'piso','Subir'],items:[
 P('aseo',55,65,'bath','Bañera'),P('aseo',143,75,'wc','Cisterna'),P('aseo',35,146,'sink','Lavarse'),
 P('casa',141,228,'shoeRack'),P('casa',160,360,'plant'),
 P('casa',225,57,'books','Leer'),P('casa',435,57,'books','Leer'),
 P('casa',330,122,'couch','Sentarse'),P('casa',330,215,'coffee','Merendar'),P('casa',330,330,'tv'),
 P('casa',233,215,'armchair','Sentarse',{facing:'right'}),P('casa',427,215,'armchair','Sentarse',{facing:'left'}),P('casa',223,350,'radio','Receptor'),P('casa',446,361,'plant'),
 P('cocina',525,57,'counterSink','Lavarse'),P('cocina',605,57,'counterStove','Preparar'),P('cocina',679,63,'fridge','Nevera'),P('cocina',677,171,'counter','Preparar'),P('cocina',605,250,'table','Comer'),P('cocina',690,351,'plant')],
 rugs:[['casa',250,134,160,151,'#758875'],['casa',100,346,52,25,'#718b83'],['aseo',72,100,61,29,'#54878b']]},
 {id:'casa-alta',root:'piso',outside:null,
 rooms:[R('zen',0,0,252,242),R('nara',252,0,228,242),R('mara',480,0,240,242),R('piso',0,242,720,142,'hall')],
 open:[H(242,125,195),H(242,325,395),H(242,570,640)],
 spawn:{piso:[120,343],zen:[154,217],nara:[360,217],mara:[605,217]},stairLanding:[120,350],stairs:[55,342,'casa','Bajar'],items:[
 P('zen',58,102,'bedzen','Dormir'),P('zen',216,46,'closet','Armario'),P('zen',177,144,'pc','Ordenador'),P('zen',177,184,'chair','Sentarse',{facing:'back'}),
 P('zen',52,200,'books','Leer',{low:true}),P('zen',104,133,'guitar','Guitarra'),P('zen',232,223,'plant'),P('zen',116,57,'nightstand'),
 P('nara',290,104,'bednara','Cama'),P('nara',437,47,'closet','Armario'),P('nara',434,151,'artdesk','Dibujar'),P('nara',288,194,'bear','Peluche'),P('nara',349,57,'nightstand'),P('nara',455,223,'plant'),
 P('mara',610,105,'bedmara','Cama'),P('mara',524,173,'vanity','Escribir'),P('mara',682,45,'closet','Armario'),P('mara',528,56,'nightstand'),P('mara',688,217,'plant'),
 P('piso',252,367,'plant'),P('piso',470,367,'plant'),P('piso',687,360,'lampfloor')],
 rugs:[['zen',103,83,79,85,'#64798c'],['nara',338,85,73,88,'#b78393'],['mara',570,124,105,66,'#838f75'],['piso',143,306,505,42,'#977f6b']]},
 {id:'escuela-central',root:'vestibulo',outside:'instituto',
 rooms:[R('aula',0,0,600,300),R('vestibulo',0,300,600,126,'vestibulo'),R('vestibulo',220,426,160,62,'hall')],open:[H(300,262,338),H(426,220,380)],spawn:{aula:[300,275],vestibulo:[300,460]},exit:[300,470],items:[
 P('aula',300,50,'teacherDesk'),P('aula',43,40,'books'),P('aula',557,40,'books'),...([92,224,376,508].flatMap(x=>[132,227].flatMap(y=>[P('aula',x,y,'desk','Estudiar'),P('aula',x,y+39,'chair','Sentarse',{facing:'back'})]))),
 P('aula',25,280,'plant'),P('aula',575,280,'plant'),
 ...[48,129,471,552].map(x=>P('vestibulo',x,348,'locker','Taquilla')),P('vestibulo',65,411,'bench','Sentarse'),P('vestibulo',535,411,'bench','Sentarse'),P('vestibulo',415,410,'panel','Horarios')],rugs:[['vestibulo',260,447,80,24,'#627c80']]},
 {id:'cantina',root:'comedor',outside:'instituto',rooms:[R('comedor',0,0,530,360)],spawn:{comedor:[265,332]},exit:[265,341],items:[
 P('comedor',55,52,'counter'),P('comedor',156,52,'stand','Comer'),P('comedor',274,52,'counter'),P('comedor',390,52,'fridge'),P('comedor',480,52,'counterSink'),
 ...([100,265,430].flatMap(x=>[155,258].map(y=>P('comedor',x,y,'table','Menú',{kind:'canteen'})))),
 P('comedor',24,329,'bin'),P('comedor',505,333,'plant')],rugs:[['comedor',218,321,94,23,'#8e9a80']]},
 {id:'deportes',root:'gym',outside:'instituto',rooms:[R('gym',0,0,630,395)],spawn:{gym:[315,365]},exit:[315,375],items:[
 P('gym',315,58,'hoop','Entrenar'),P('gym',55,50,'locker','Taquilla'),P('gym',575,50,'locker','Taquilla'),
 ...[153,255].flatMap(y=>[P('gym',54,y,'bench','Gradas'),P('gym',576,y,'bench','Gradas')]),P('gym',54,362,'rack'),P('gym',576,362,'rack')],rugs:[]},
 {id:'estudio-radio',root:'radio',outside:'instituto',rooms:[R('radio',0,0,420,290)],spawn:{radio:[210,261]},exit:[210,269],items:[
 P('radio',210,72,'radio','Emitir'),P('radio',48,48,'speaker'),P('radio',372,48,'speaker'),P('radio',76,190,'couch','Sentarse'),P('radio',340,158,'pc','Mezclar'),P('radio',340,201,'chair','Sentarse',{facing:'back'}),P('radio',395,263,'plant')],rugs:[['radio',118,93,158,126,'#656581']]},
 {id:'lectura',root:'biblioteca',outside:'instituto',rooms:[R('biblioteca',0,0,540,350)],spawn:{biblioteca:[270,322]},exit:[270,330],items:[
 ...[58,164,376,482].map(x=>P('biblioteca',x,48,'books','Leer')),P('biblioteca',48,165,'books','Leer'),P('biblioteca',492,165,'books','Leer'),
 P('biblioteca',180,161,'desk','Estudiar'),P('biblioteca',360,161,'desk','Estudiar'),P('biblioteca',180,206,'chair','Sentarse',{facing:'back'}),P('biblioteca',360,206,'chair','Sentarse',{facing:'back'}),P('biblioteca',72,303,'couch','Sentarse'),P('biblioteca',470,305,'plant')],rugs:[['biblioteca',113,94,314,178,'#8a8068']]},
 {id:'musica',root:'club',outside:'instituto',rooms:[R('club',0,0,420,280)],spawn:{club:[210,252]},exit:[210,262],items:[
 P('club',45,43,'speaker','Ensayar'),P('club',375,43,'speaker','Ensayar'),P('club',210,62,'pc','Mezclar'),P('club',60,130,'guitar'),P('club',360,135,'guitar'),P('club',78,220,'couch','Sentarse'),P('club',342,220,'couch','Sentarse'),P('club',210,145,'coffee')],rugs:[['club',110,80,200,119,'#755f81']]},
 {id:'sala-cine',root:'cine',outside:'centro',rooms:[R('cine',0,0,540,350)],spawn:{cine:[270,324]},exit:[270,332],items:[
 ...[116,200,284].flatMap(y=>[113,427].map(x=>P('cine',x,y,'couch','Sentarse',{style:'cinema',facing:'back'}))),P('cine',500,319,'camera','Proyectar'),P('cine',32,319,'bin')],rugs:[['cine',225,60,90,278,'#a0505d']]},
 {id:'recreativos',root:'arcade',outside:'centro',rooms:[R('arcade',0,0,420,300)],spawn:{arcade:[210,272]},exit:[210,281],items:[
 ...[41,151,269,379].map(x=>P('arcade',x,56,'game','Jugar')),P('arcade',45,157,'game','Jugar'),P('arcade',375,157,'game','Jugar'),P('arcade',44,265,'speaker','Música'),P('arcade',376,265,'speaker','Música'),P('arcade',210,162,'coffee')],rugs:[['arcade',98,85,224,148,'#675282']]},
 {id:'tienda',root:'mika',outside:'centro',rooms:[R('mika',0,0,470,330)],spawn:{mika:[235,300]},exit:[235,309],items:[
 P('mika',46,53,'fridge','Bebida'),P('mika',150,53,'shelf','Pan'),P('mika',320,53,'shelf','Pan'),P('mika',424,53,'fridge','Bebida'),P('mika',116,160,'shelf','Pan'),P('mika',354,160,'shelf','Pan'),P('mika',75,280,'till','Caja'),P('mika',432,304,'bin')],rugs:[['mika',185,283,100,26,'#5e757c']]},
 {id:'panaderia',root:'horno',outside:'afueras',rooms:[R('horno',0,0,400,280)],spawn:{horno:[200,251]},exit:[200,260],items:[
 P('horno',49,48,'rack'),P('horno',200,48,'counterStove'),P('horno',351,48,'rack'),P('horno',68,137,'bakery','Bollo'),P('horno',200,137,'bakery','Pan'),P('horno',332,137,'till','Mostrador'),P('horno',27,249,'plant'),P('horno',373,249,'bin')],rugs:[['horno',150,237,100,26,'#997258']]},
 {id:'cafeteria',root:'cafe',outside:'centro',rooms:[R('cafe',0,0,470,324)],spawn:{cafe:[235,296]},exit:[235,305],items:[
 P('cafe',55,48,'till','Pedir'),P('cafe',169,48,'bakery','Bollo'),P('cafe',289,48,'counterSink'),P('cafe',410,50,'fridge'),P('cafe',103,158,'table','Comer'),P('cafe',367,158,'table','Comer'),P('cafe',103,201,'chair','Sentarse',{facing:'back'}),P('cafe',367,201,'chair','Sentarse',{facing:'back'}),P('cafe',78,277,'couch','Sentarse'),P('cafe',424,292,'plant')],rugs:[['cafe',151,90,168,153,'#8a7762']]},
 {id:'faro',root:'farol',outside:'playa',rooms:[R('farol',0,0,290,255)],spawn:{farol:[145,225]},exit:[145,235],items:[P('farol',48,45,'books','Bitácora'),P('farol',242,45,'radio','Receptor'),P('farol',53,153,'camera','Observar'),P('farol',238,153,'cabinet'),P('farol',263,222,'plant')],rugs:[['farol',90,110,110,70,'#69908d']]}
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
  if(p.exit){const [x,y]=p.exit,r=p.rooms.find(r=>x>r.x+30&&x<r.x+r.w-30&&r.y+r.h-y>=0&&r.y+r.h-y<=30);if(r)p.open.push(H(r.y+r.h,x-34,x+34))}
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
 plans.forEach(setupPlan);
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
   if(p.stairs){let [x,y,to,label]=p.stairs,a={x,y,k:to==='piso'?'stairs':'stairsDown',room:p.root};scene.worlds[p.root].things.push(a);p.solids.push(a);scene.worlds[p.root].actions.push({x,y:y+8,k:'door',to,label,room:p.root})}
  }
 }
 function objects(scene,p,field){return p.zones.flatMap(z=>scene.worlds[z][field]).filter(a=>!a.found)}
 function free(scene,z,x,y){
  const p=get(z);if(!p||!roomAt(p,x,y))return false;
  for(const s of p.segments){if(s.axis==='h'&&Math.abs(y-s.line)<7&&x>s.a-7&&x<s.b+7)return false;if(s.axis==='v'&&Math.abs(x-s.line)<7&&y>s.a-7&&y<s.b+7)return false}
  return !p.solids.some(a=>!a.skin&&(HDArt.blocks(a,x,y,p)));
 }
 function npcSpot(scene,z,n,r){
  const p=get(z),rooms=p.rooms.filter(a=>a.id===z&&a.style!=='stairs'&&a.h>=65),others=objects(scene,p,'things').filter(a=>a.skin&&a.label!==n);
  let candidates=[];for(let a of rooms)for(let y=a.y+29;y<a.y+a.h-15;y+=25)for(let x=a.x+20;x<a.x+a.w-15;x+=25)if(free(scene,z,x,y)&&!others.some(b=>Math.hypot(b.x-x,b.y-y)<26))candidates.push([x,y]);
  if(!candidates.length)return null;
  let j=[...n].reduce((a,c)=>a+c.charCodeAt(0),0)%candidates.length;let [x,y]=candidates[j],stride=[18,10,0].find(d=>[-d,0,d].every(off=>free(scene,z,x+off,y)));return [x,y,stride||0];
 }
 function view(scene){
  const p=scene.roomPlan,pitch=.65,wall=96;
  const k=Math.min(1.48,716/p.w,382/(p.h*pitch+wall)),sy=k*pitch;
  const w=p.w*k,h=p.h*sy+wall*k;
  return {x:(768-w)/2,y:(432-h)/2+wall*k,k,sy};
 }
 function project(scene,x,y){const v=scene.floorView||view(scene);return [Math.round(v.x+x*v.k),Math.round(v.y+y*v.sy),v.k]}
 function draw(scene){const p=scene.roomPlan,c=scene.c;scene.hits=[];scene.floorView=view(scene);
  HDArt.base(scene,p,project);
  // Walls, furniture and characters share the same ground plane, and are composited by depth.
  const queue=scene.things.concat(scene.player,p.segments.map(s=>({wall:s,y:s.axis==='h'?s.line:s.b})),p.open.map(o=>({opening:o,y:o.axis==='h'?o.line:o.b})));
  queue.sort((a,b)=>(['stairs','stairsDown'].includes(a.k)?-10000:['stairs','stairsDown'].includes(b.k)?10000:0)||a.y-b.y||Number(!!b.wall)-Number(!!a.wall));
  for(const a of queue){c.save();
   if(a.opening)HDArt.door(scene,a.opening,project);
   else if(a.wall)HDArt.wall(scene,a.wall,project);
   else if(a===scene.player||a.skin)scene.item(a);
   else{const [w,d,h]=HDArt.bounds(a,p),[x,y,k]=project(scene,a.x,a.y);
    // Occluders fade only when they actually cover the playable character.
    if(!['stairs','stairsDown'].includes(a.k)&&a.y>scene.player.y+4&&Math.abs(a.x-scene.player.x)<w/2+9&&scene.player.y>a.y-d-h*.72)c.globalAlpha=.48;
    HDArt.item(scene,a,project);
    const target=['stairs','stairsDown'].includes(a.k)?scene.actions.find(q=>q.k==='door'&&Math.abs(q.x-a.x)<10):a.label?a:null;
    if(target)scene.hits.push({x:x-w*k/2-4,r:x+w*k/2+4,y:y-(h+d*.65)*k-8,b:y+5,to:target});
   }c.restore()
  }
  HDArt.finish(scene,p,project);HDArt.indicators(scene,project);
  if(p.exit){let [x,y,k]=project(scene,p.exit[0],p.exit[1]);HDArt.marker(c,x,y,k,'Salida');scene.hits.push({x:x-32*k,r:x+32*k,y:y-12*k,b:y+14*k,to:scene.worlds[p.root].actions.find(a=>a.k==='exit')})}
  if(p.stairs){let [x,y,k]=project(scene,p.stairs[0],p.stairs[1]+13);HDArt.marker(c,x,y,k,p.stairs[3]);}
 }
 return {get,install,objects,free,npcSpot,view,project,roomAt,draw,plans};
})();
