/* Each room is a separate navigable scene. Links are actual doorways, not teleport menus. */
const FloorPlan=(()=>{
 const P=(x,y,k,label,extra={})=>({x,y,k,label,...extra});
 const D=(x,to,label,extra={})=>({x,to,label,...extra});
 const plans=[];
 function room(id,title,w,h,style,doors,items,opts={}){
  const r={id,x:0,y:0,w,h,style};
  const p={id,root:id,title,w,h,rooms:[r],zones:[id],doors,items:items.map(a=>({...a,room:id})),spawn:{[id]:[w/2,h-48]},outside:null,...opts};
  p.links=doors.map(d=>({...d,y:24,k:'door',room:id}));if(opts.outside)p.links.push({x:w/2,y:h-25,k:'exit',label:'Salida',room:id});
  plans.push(p);return p;
 }
 room('casa','Salón de Zen',580,360,'salon',[D(65,'entrada','Entrada'),D(515,'cocina','Cocina')],[
 P(200,88,'books','Leer'),P(380,90,'couch','Sentarse'),P(380,180,'coffee','Merendar'),P(380,262,'tv',null,{reverse:true}),P(72,282,'radio','Receptor'),P(548,292,'plant'),P(182,241,'armchair','Sentarse',{facing:'right'})],{rugs:[[270,105,214,177,'#798276']]});
 room('entrada','Entrada de casa',430,330,'hall',[D(75,'aseo','Baño'),D(355,'casa','Salón')],[P(146,82,'shoeRack'),P(398,175,'plant'),P(60,225,'cabinet')],{outside:'afueras',stairs:[240,157,'piso','Subir'],stairLanding:[240,192]});
 room('aseo','Baño',400,300,'aseo',[D(200,'entrada','Entrada')],[P(69,91,'bath','Bañera'),P(328,78,'wc','Cisterna'),P(72,221,'sink','Lavarse'),P(330,228,'hamper')]);
 room('cocina','Cocina y comedor',490,340,'cocina',[D(78,'casa','Salón')],[P(194,64,'counterSink','Lavarse'),P(268,64,'counterStove','Preparar'),P(347,66,'fridge','Nevera'),P(426,65,'counter'),P(300,192,'table','Comer'),P(300,237,'chair','Sentarse',{facing:'back'}),P(449,270,'plant')]);
 room('piso','Pasillo de arriba',610,310,'hall',[D(83,'zen','Zen'),D(240,'nara','Nara'),D(480,'mara','Mamá')],[P(562,85,'lampfloor'),P(76,190,'plant'),P(520,234,'cabinet')],{stairs:[240,157,'entrada','Bajar'],stairLanding:[240,192]});
 room('zen','Dormitorio de Zen',440,325,'zen',[D(220,'piso','Pasillo')],[P(74,114,'bedzen','Dormir'),P(365,70,'closet','Armario'),P(360,168,'pc','Ordenador'),P(360,210,'chair','Sentarse',{facing:'back'}),P(175,233,'books','Leer',{low:true}),P(148,100,'nightstand'),P(64,273,'guitar')]);
 room('nara','Dormitorio de Nara',420,310,'nara',[D(210,'piso','Pasillo')],[P(72,106,'bednara','Cama'),P(356,72,'closet','Armario'),P(343,180,'artdesk','Dibujar'),P(343,225,'chair','Sentarse',{facing:'back'}),P(103,201,'bear','Peluche'),P(139,76,'nightstand')]);
 room('mara','Dormitorio de Mara',460,325,'mara',[D(230,'piso','Pasillo')],[P(89,105,'bedmara','Cama'),P(390,65,'closet','Armario'),P(364,180,'vanity','Escribir'),P(364,223,'chair','Sentarse',{facing:'back'}),P(156,73,'nightstand'),P(55,269,'plant')]);
 room('vestibulo','Instituto · Entrada y taquillas',750,350,'vestibulo',[D(375,'pasillo','Pasillo')],[
 ...[64,148,232,518,602,686].map(x=>P(x,78,'locker','Taquilla')),P(76,215,'bench','Sentarse'),P(674,215,'bench','Sentarse'),P(606,294,'panel','Horarios'),P(133,294,'plant')],{outside:'instituto'});
 room('pasillo','Instituto · Pasillo principal',1160,335,'vestibulo',[D(80,'vestibulo','Entrada'),D(245,'aula','Aula 2º B'),D(410,'biblioteca','Biblioteca'),D(575,'comedor','Comedor'),D(740,'gym','Gimnasio'),D(900,'alaeste','Ala este'),D(1080,'alaciencias','Ala norte')],[P(164,132,'bench','Sentarse'),P(490,130,'panel','Horarios'),P(819,130,'bench','Sentarse'),P(47,259,'plant'),P(930,262,'plant')]);
 room('alaeste','Instituto · Ala este',670,300,'vestibulo',[D(90,'pasillo','Pasillo'),D(335,'radio','Radio'),D(580,'club','Club de música')],[P(195,96,'locker','Taquilla'),P(475,96,'locker','Taquilla'),P(130,218,'bench','Sentarse'),P(530,218,'bench','Sentarse')]);
 room('aula','Aula 2º B',665,470,'aula',[D(65,'pasillo','Pasillo')],[P(332,81,'teacherDesk'),P(610,68,'books'),...([127,263,402,537].flatMap(x=>[175,278,379].flatMap(y=>[P(x,y,'desk','Estudiar'),P(x,y+47,'chair','Sentarse',{facing:'back'})]))),P(42,435,'plant')]);
 room('comedor','Comedor escolar',650,425,'comedor',[D(65,'pasillo','Pasillo')],[P(180,79,'stand','Comer'),P(302,79,'counter'),P(404,79,'counterSink'),P(523,79,'fridge'),...([140,325,510].flatMap(x=>[205,335].flatMap(y=>[P(x,y,'table','Menú'),P(x,y+45,'chair','Sentarse',{facing:'back'})]))),P(610,385,'bin')],{spawn:{comedor:[235,375]}});
 room('gym','Gimnasio',790,470,'gym',[D(60,'pasillo','Pasillo')],[P(395,71,'hoop','Entrenar'),P(700,75,'locker','Taquilla'),...([145,265,388].flatMap(y=>[P(70,y,'bench','Gradas'),P(720,y,'bench','Gradas')])),P(720,440,'rack')]);
 room('radio','Radio escolar',470,315,'radio',[D(65,'alaeste','Ala este')],[P(236,82,'radio','Emitir'),P(408,66,'speaker'),P(85,199,'couch','Sentarse'),P(350,168,'pc','Mezclar'),P(350,215,'chair','Sentarse',{facing:'back'})]);
 room('biblioteca','Biblioteca',640,390,'biblioteca',[D(65,'pasillo','Pasillo')],[...[168,287,408,529].map(x=>P(x,68,'books','Leer')),P(73,200,'books','Leer'),P(567,200,'books','Leer'),P(227,195,'desk','Estudiar'),P(411,195,'desk','Estudiar'),P(227,240,'chair','Sentarse',{facing:'back'}),P(411,240,'chair','Sentarse',{facing:'back'}),P(83,340,'couch','Sentarse')]);
 room('club','Club de música',470,320,'club',[D(65,'alaeste','Ala este')],[P(168,65,'speaker','Ensayar'),P(400,65,'speaker','Ensayar'),P(280,85,'pc','Mezclar'),P(75,150,'guitar'),P(95,244,'couch','Sentarse'),P(355,244,'couch','Sentarse'),P(235,170,'coffee')]);
 room('cinehall','Cine · Recepción',490,310,'cine',[D(330,'cine','Sala de cine')],[P(95,86,'till','Pedir'),P(210,86,'bakery','Bollo'),P(65,223,'bench','Sentarse'),P(420,232,'plant')],{outside:'centro'});
 room('cine','Cine Vela · Sala',590,410,'cine',[D(65,'cinehall','Recepción')],[...[135,240,345].flatMap(y=>[P(160,y,'couch','Sentarse',{style:'cinema',facing:'back'}),P(430,y,'couch','Sentarse',{style:'cinema',facing:'back'})]),P(539,370,'camera','Proyectar')],{rugs:[[248,80,94,300,'#794859']]});
 room('arcade','Salón recreativo',520,330,'arcade',[],[...[65,190,330,455].map(x=>P(x,80,'game','Jugar')),P(65,195,'game','Jugar'),P(455,195,'game','Jugar'),P(70,278,'speaker','Música'),P(450,278,'speaker','Música')],{outside:'centro'});
 room('mika','Mika 24/7',560,360,'mika',[],[P(60,68,'fridge','Bebida'),P(176,65,'shelf','Pan'),P(310,65,'shelf','Pan'),P(440,65,'fridge','Bebida'),P(135,180,'shelf','Pan'),P(408,180,'shelf','Pan'),P(74,290,'till','Caja'),P(520,290,'bin')],{outside:'centro'});
 room('horno','Panadería',450,315,'horno',[],[P(70,66,'rack'),P(205,65,'counterStove'),P(365,65,'rack'),P(83,169,'bakery','Bollo'),P(225,169,'bakery','Pan'),P(365,169,'till','Mostrador'),P(35,270,'plant')],{outside:'afueras'});
 room('cafe','Cafetería',510,355,'cafe',[],[P(65,68,'till','Pedir'),P(181,68,'bakery','Bollo'),P(315,68,'counterSink'),P(442,68,'fridge'),P(128,183,'table','Comer'),P(380,183,'table','Comer'),P(128,230,'chair','Sentarse',{facing:'back'}),P(380,230,'chair','Sentarse',{facing:'back'}),P(73,304,'couch','Sentarse'),P(455,304,'plant')],{outside:'centro'});
 room('farol','Faro',405,325,'farol',[],[P(65,65,'books','Bitácora'),P(330,65,'radio','Receptor'),P(70,190,'camera','Observar'),P(337,190,'cabinet'),P(360,274,'plant')],{outside:'playa'});

 room('alaciencias','Instituto · Ala norte',890,350,'vestibulo',[D(65,'pasillo','Pasillo'),D(240,'laboratorio','Laboratorio'),D(420,'arte','Arte'),D(595,'aula2','Aula 2º A'),D(810,'salaestudio','Sala común')],[P(146,118,'locker','Taquilla'),P(338,120,'panel','Horarios'),P(680,125,'locker','Taquilla'),P(95,260,'bench','Sentarse'),P(784,260,'bench','Sentarse'),P(455,285,'plant')]);
 room('laboratorio','Laboratorio de ciencias',680,445,'laboratorio',[D(65,'alaciencias','Ala norte')],[P(245,80,'teacherDesk'),P(576,72,'counterSink','Lavarse'),P(470,72,'books','Consultar'),...([145,320,500].flatMap(x=>[185,310].flatMap(y=>[P(x,y,'desk','Estudiar'),P(x,y+45,'chair','Sentarse',{facing:'back'})]))),P(615,398,'plant')]);
 room('arte','Taller de arte',680,420,'arte',[D(65,'alaciencias','Ala norte')],[P(200,80,'artdesk','Dibujar'),P(385,80,'books','Consultar'),P(590,80,'artdesk','Dibujar'),...([150,340,530].flatMap(x=>[195,315].flatMap(y=>[P(x,y,'desk','Estudiar'),P(x,y+45,'chair','Sentarse',{facing:'back'})]))),P(615,370,'plant')]);
 room('aula2','Aula 2º A',670,470,'aula',[D(65,'alaciencias','Ala norte')],[P(334,80,'teacherDesk'),P(610,68,'books'),...([127,263,402,537].flatMap(x=>[175,278,379].flatMap(y=>[P(x,y,'desk','Estudiar'),P(x,y+47,'chair','Sentarse',{facing:'back'})]))),P(42,435,'plant')]);
 room('salaestudio','Sala común de estudiantes',640,390,'salon',[D(65,'alaciencias','Ala norte')],[P(200,80,'books','Leer'),P(470,78,'books','Leer'),P(135,180,'couch','Sentarse'),P(460,180,'couch','Sentarse'),P(135,267,'coffee','Merendar'),P(460,267,'coffee','Merendar'),P(320,335,'desk','Estudiar'),P(580,335,'plant')]);
 room('torre','Vestíbulo residencial',550,350,'vestibulo',[D(275,'terraza','Ascensor',{lift:true})],[P(92,88,'till','Recepción'),P(450,88,'plant'),P(75,230,'bench','Sentarse'),P(480,240,'bench','Sentarse')],{outside:'centro'});
 room('terraza','Mirador panorámico',660,395,'terraza',[D(65,'torre','Ascensor',{lift:true})],[P(150,90,'plant'),P(505,90,'plant'),P(145,225,'table','Merendar'),P(145,270,'chair','Sentarse',{facing:'back'}),P(500,225,'table','Merendar'),P(500,270,'chair','Sentarse',{facing:'back'}),P(330,320,'bench','Sentarse')]);
 // Plantas de las torres: un rellano y tres espacios comunes; World161 ajusta título y acabado por planta.
 room('planta','Rellano',760,310,'hall',[D(90,'torre','Ascensor',{lift:true}),D(300,'vivienda','Vivienda'),D(480,'vecinos','Vecinos'),D(660,'estudio','Estudio')],[P(195,85,'plant'),P(570,85,'plant'),P(195,225,'bench','Sentarse'),P(570,225,'bench','Sentarse'),P(700,250,'cabinet')]);
 room('vivienda','Vivienda de muestra',600,370,'salon',[D(65,'planta','Rellano')],[P(330,66,'counterSink','Lavarse'),P(404,66,'counterStove'),P(482,66,'fridge'),P(160,88,'books','Leer'),P(470,175,'table','Merendar'),P(470,220,'chair','Sentarse',{facing:'back'}),P(190,190,'couch','Sentarse'),P(190,270,'coffee'),P(560,320,'plant'),P(45,300,'lampfloor')],{rugs:[[100,190,180,110,'#7f8b86']]});
 room('vecinos','Sala de vecinos',620,360,'cafe',[D(65,'planta','Rellano')],[P(190,86,'books','Leer'),P(450,70,'bakery','Bollo'),P(550,70,'counterSink','Lavarse'),P(170,195,'table','Merendar'),P(170,240,'chair','Sentarse',{facing:'back'}),P(420,195,'table','Merendar'),P(420,240,'chair','Sentarse',{facing:'back'}),P(560,220,'speaker','Música'),P(45,310,'plant')]);
 room('estudio','Estudio compartido',620,380,'zen',[D(65,'planta','Rellano')],[P(180,72,'books','Leer'),P(540,72,'books','Leer'),...[190,340,490].flatMap(x=>[P(x,190,'desk','Estudiar'),P(x,237,'chair','Sentarse',{facing:'back'})]),P(90,320,'couch','Sentarse'),P(570,335,'plant')]);
 // Secondary wings retain the entrances visible in the existing outdoor map.
 for(const p of plans.filter(p=>['comedor','gym','radio','biblioteca','club'].includes(p.id))){p.outside='instituto';p.links.push({x:p.id==='comedor'?235:p.w/2,y:p.h-25,k:'exit',label:'Patio',room:p.id})}
 const byZone=Object.fromEntries(plans.map(p=>[p.id,p]));
 const get=z=>byZone[z],roomAt=(p,x,y)=>x>=0&&x<=p.w&&y>=0&&y<=p.h?p.rooms[0]:null;
 function install(scene){
  for(const p of plans){let w=scene.worlds[p.id];if(!w)w=scene.worlds[p.id]={blocks:[],things:[],actions:[]};
   const actors=w.things.filter(a=>a.skin);w.things=[...actors,...p.items];w.actions=[...actors,...p.items.filter(a=>a.label),...p.links];w.plan=p;
   puntos[p.id]=p.spawn[p.id];if(typeof zonasTitulo!=='undefined')zonasTitulo[p.id]=p.title;if(typeof saltos!=='undefined')saltos[p.id]=p.links.filter(a=>a.to).map(a=>[a.label,a.to]).concat(p.outside?[['Salida',p.outside]]:[],p.stairs?[[p.stairs[3],p.stairs[2]]]:[]);
   p.solids=p.items.slice();
   if(p.stairs){const [x,y,to,label]=p.stairs,a={x,y,k:to==='piso'?'stairs':'stairsDown',room:p.id};w.things.push(a);p.solids.push(a);w.actions.push({x,y:y+15,k:'door',to,label,room:p.id,stair:true})}
  }
 }
 function objects(scene,p,field){return scene.worlds[p.id][field].filter(a=>!a.found)}
 function free(scene,z,x,y){const p=get(z);return !!p&&x>13&&x<p.w-13&&y>16&&y<p.h-13&&!p.solids.some(a=>HDArt.blocks(a,x,y,p))}
 function arrival(to,from){const p=get(to);if(!p)return undefined;const link=p.links.find(a=>a.to===from);if(link)return [link.x,52];if(p.stairs?.[2]===from)return p.stairLanding;return p.spawn[to]}
 function npcSpot(scene,z,n){const p=get(z),others=objects(scene,p,'things').filter(a=>a.skin&&a.label!==n);let candidates=[];for(let y=53;y<p.h-20;y+=35)for(let x=28;x<p.w-22;x+=35)if(free(scene,z,x,y)&&!others.some(b=>Math.hypot(b.x-x,b.y-y)<31))candidates.push([x,y]);if(!candidates.length)return null;const j=[...n].reduce((a,c)=>a+c.charCodeAt(0),0)%candidates.length;const [x,y]=candidates[j];return [x,y,[54,42,30,18,8,0].find(d=>Array.from({length:Math.ceil(d/4)*2+1},(_,i)=>x-d+i*4).every(xx=>free(scene,z,xx,y)&&!others.some(b=>Math.hypot(b.x-xx,b.y-y)<25)))||0];}
 // EXACT street projection: same focal distance and horizon, player-relative camera.
 function view(scene){const p=scene.roomPlan,h=scene.player;return {eye:p.w<650?p.w/2:Math.max(300,Math.min(p.w-300,h.x)),cam:Math.max(-10,Math.min(p.h-150,h.y-82)),k:1}}
 function project(scene,x,y){const v=scene.floorView||view(scene),k=460/Math.max(95,460+v.cam-y);return [Math.round(384+(x-v.eye)*k),Math.round(152+164*k),k]}
 function unproject(scene,x,y){const v=scene.floorView||view(scene),k=(y-152)/164;if(k<.25)return null;return [v.eye+(x-384)/k,v.cam+460*(1-1/k)]}
 function draw(scene){const p=scene.roomPlan,c=scene.c;scene.hits=[];scene.floorView=view(scene);HDArt.base(scene,p,project);
  for(const a of p.links)HDArt.portal(scene,a,project);
  const queue=scene.things.concat(scene.player).sort((a,b)=>a.y-b.y);
  for(const a of queue){c.save();if(a===scene.player||a.skin)scene.item(a);else{const [w,d,h]=HDArt.bounds(a,p),[x,y,k]=project(scene,a.x,a.y),[l,bk,bks]=project(scene,a.x-w/2,a.y-d),[r]=project(scene,a.x+w/2,a.y);if(a.y>scene.player.y+4&&Math.abs(a.x-scene.player.x)<w/2+12&&scene.player.y>a.y-d-h*.9)c.globalAlpha=.42;HDArt.item(scene,a,project);
   const target=a.k==='stairs'||a.k==='stairsDown'?scene.actions.find(q=>q.stair):a.label?a:null;if(target)scene.hits.push({x:Math.min(x-w*k/2,l)-5,r:Math.max(x+w*k/2,r)+5,y:Math.min(y-h*k,bk-h*bks)-6,b:y+7,to:target});
  }c.restore()}
  if(p.stairs){const [x,y,k]=project(scene,p.stairs[0],p.stairs[1]+18);HDArt.marker(c,x,y,k,p.stairs[3])}
  HDArt.finish(scene,p,project);
 }
 return {get,install,objects,free,npcSpot,view,project,unproject,roomAt,draw,plans,arrival};
})();
