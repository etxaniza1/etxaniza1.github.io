'use strict';
// ===== Mundo v4: Sakuragaoka expandida (72x64), 14 interiores detallados y 24 NPCs =====
const SOLID_CH='#wXhSKPYTLCAZVdQkfopMHRFBGWINJEb';
const MAPS={};
function interior(id,name,rows,floor,wall,dark){
  const m={id,name,rows,w:rows[0].length,h:rows.length,floor,wall,outdoor:false,dark:!!dark};
  m.ch=(x,y)=>(x<0||y<0||x>=m.w||y>=m.h)?'#':m.rows[y][x];
  m.solid=(x,y)=>SOLID_CH.indexOf(m.ch(x,y))>=0;
  MAPS[id]=m;return m;
}

// ---------- 14 Interiores organizados y realistas ----------
interior('bedroom','Tu habitación',[
"###w####w#####",
"#WS.KP..Y..JB#",
"#...........B#",
"#............#",
"#...cccccc...#",
"#...cccccc...#",
"#...cccccc...#",
"#p..........U#",
"#............#",
"##############"],'wood','#c8d8ea');

interior('kitchen','Casa · Cocina y salón',[
"###w###w###w####",
"#f.oo.CCC....U.#",
"#..............#",
"#..............#",
"#..TT....GJJG..#",
"#..TT....cccc..#",
"#........cYJc..#",
"#p............p#",
"#..............#",
"#######DD#######"],'wood','#f0dec2');

interior('entrance','Instituto · Entrada (Genkan)',[
"#######DD#######",
"#p.....I......p#",
"#..............#",
"#.LLLL....LLLL.#",
"#..............#",
"#.LLLL....LLLL.#",
"#..............#",
"#p............p#",
"#..............#",
"#######DD#######"],'tile','#e6ece4');

interior('hallway','Instituto · Pasillo 2º piso',[
"#w##D###w##D####w#D#w#",
"#p..................p#",
"#....................#",
"#..LL......V.....LL..#",
"#....................D",
"#....................#",
"##########DD##########"],'wood','#e6ece4');

interior('classroom','Instituto · Clase 2-B',[
"###XXXXXXXX#####",
"#......k......L#",
"#.............L#",
"w..............#",
"w..d..d..d..d.L#",
"#.............L#",
"w..d..d..d..d..#",
"w..............#",
"#..Q..d..d..d..#",
"#p.............#",
"###########DD###"],'wood','#efeada');

interior('cafeteria','Instituto · Cafetería',[
"###w###w###w####",
"#f.CCCCCC.II..V#",
"#..............#",
"#..............#",
"#..TTT....TTT..#",
"#..............#",
"#..TTT....TTT..#",
"#p............p#",
"#..............#",
"#######DD#######"],'tile','#f8e2c4');

interior('gym','Instituto · Gimnasio',[
"##w###w###w###w###",
"#..EEEEEEEEEEEE..#",
"#gggggggggggggggg#",
"#gggggggggggggggg#",
"#gggggggggggggggg#",
"Dgggggggggggggggh#",
"#gggggggggggggggg#",
"#gggggggggggggggg#",
"#gggggggggggggggg#",
"#bggggggggggggggb#",
"#p..............p#",
"##################"],'gym','#d6c4a4');

interior('rooftop','Instituto · Azotea',[
"FFFFFFFFFFFFFFFF",
"FrrrrrrrrrrrrrrF",
"FrHHrrrWWrrrHHrF",
"FrrrrrrrrrrrrrrF",
"FrrrrrrrrrrrrrrF",
"FrrrrrrrrrrrrrrF",
"FrHHrrrrrrrrHHrF",
"FrrrrrrrrrrrrrrF",
"FrrrrrrrrrrrrrrF",
"FFFFFFFUUFFFFFFF"],'roof','#cfd8e0');
MAPS.rooftop.outdoor=true;

interior('konbini','Konbini 7-Sakura',[
"###w###w###w####",
"#ffffff...CCC.I#",
"#..............#",
"#..............#",
"#..SS..SS..SS..#",
"#..SS..SS..SS..#",
"#..............#",
"#p............V#",
"#..............#",
"#######DD#######"],'tile','#f2f2ea');

interior('ramen','Ramen Goro',[
"###w###w###w###",
"#oo....f....oo#",
"#..RRRRRRRRR..#",
"#..sssssssss..#",
"#.............#",
"#.............#",
"#..TT.....TT..#",
"#p...........p#",
"#.............#",
"######DD#######"],'wood','#e2be8c');

interior('arcade','Recreativos Neon',[
"################",
"#AAAAAA....ZZ.M#",
"#..............#",
"#..............#",
"#..AAA....AAA..#",
"#..AAA....AAA..#",
"#..............#",
"#p............p#",
"#..............#",
"#######DD#######"],'carpet','#2c2044',true);

interior('station','Estación Sakuragaoka',[
"##w###w###w###w#",
"#MMM..II....HHH#",
"#..............#",
"#..............#",
"#..HHH....HHH..#",
"#..............#",
"#p............p#",
"#..............#",
"#######DD#######"],'plaza','#dae2ea');

interior('bookstore','Hoshi Books · Librería y Manga',[
"###w###w###w###",
"#SSSS.....CCC.#",
"#.............#",
"#.............#",
"#..SS..I..SS..#",
"#..SS.....SS..#",
"#.............#",
"#p...HH......p#",
"#.............#",
"######DD#######"],'wood','#e8d6bc');

interior('cafe','Café Brisa Marina',[
"##w###w###w###w",
"#f.CCC.II.....#",
"#.............#",
"#.............#",
"#..T...T...G..#",
"#..........J..#",
"#..T...T...G..#",
"#p...........p#",
"#.............#",
"######DD#######"],'wood','#f4e6d2');

// ---------- Ciudad expandida: Sakuragaoka (72 x 64) ----------
(function buildTown(){
  const W=72,H=64,g=new Array(W*H).fill('grass');
  const set=(x,y,t)=>{if(x>=0&&y>=0&&x<W&&y<H)g[y*W+x]=t;};
  const rect=(x,y,w,h,t)=>{for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)set(i,j,t);};

  // Flores dispersas
  for(let i=0;i<180;i++)set(Math.floor(hash(i,1,11)*W),Math.floor(hash(1,i,12)*52),'flower');

  // --- Carreteras principales y aceras ---
  // Bulevar Central Este-Oeste (y=24..27)
  rect(0,24,W,1,'path'); rect(0,27,W,1,'path');
  rect(0,25,W,1,'roadH'); rect(0,26,W,1,'road');
  // Avenida Norte-Sur (x=37..40)
  rect(37,0,1,53,'path'); rect(40,0,1,53,'path');
  rect(38,0,1,53,'roadV'); rect(39,0,1,53,'road');
  rect(38,25,2,2,'road');

  // --- Distrito Residencial (NW) ---
  rect(2,11,35,2,'path'); // calle tranquila residencial
  rect(8,20,1,4,'path'); rect(18,20,1,4,'path'); rect(28,20,1,4,'path');
  rect(7,9,1,2,'path'); rect(18,9,1,2,'path');
  rect(3,13,10,8,'dirt'); // jardín frontal de tu casa
  rect(4,14,8,6,'grass');

  // --- Colina del Santuario Inari (N-Centro) ---
  rect(30,8,6,16,'path');
  rect(29,2,8,7,'plaza');

  // --- Campus del Instituto Sakuragaoka (NE) ---
  rect(42,12,27,11,'dirt'); // patio del instituto
  rect(53,12,5,12,'plaza'); // acceso central
  rect(63,13,5,8,'path'); // pista exterior

  // --- Centro / Shotengai y Plaza Sakura (Centro) ---
  rect(1,34,69,3,'path'); // gran paseo comercial
  rect(32,28,10,8,'plaza'); // Plaza Sakura con fuente
  rect(42,37,30,1,'platform'); // andén estación
  rect(42,38,30,2,'rail'); // vías del tren

  // --- Gran Parque Sakura (SW) ---
  rect(2,41,34,11,'grass');
  for(let i=0;i<60;i++)set(3+Math.floor(hash(i,9,31)*32),42+Math.floor(hash(9,i,32)*9),'flower');
  rect(4,42,31,1,'path'); rect(4,51,31,1,'path');
  rect(4,42,1,10,'path'); rect(24,42,1,10,'path'); rect(34,42,1,10,'path');
  // Estanque grande del parque + puente arqueado
  rect(10,45,11,4,'water');
  rect(14,45,3,4,'bridge');
  rect(14,43,3,2,'path'); rect(14,49,3,2,'path');

  // --- Paseo Marítimo y Café (SE) ---
  rect(42,41,28,11,'plaza');
  rect(43,42,26,9,'grass');
  rect(42,49,28,2,'path');
  rect(51,48,3,5,'path');

  // --- Playa Hoshikawa, Paseo y Océano (Sur) ---
  rect(0,53,W,1,'plaza'); // paseo marítimo elevado
  rect(0,54,W,5,'sand');  // playa de arena dorada
  rect(0,59,W,5,'water'); // océano animado
  rect(44,58,4,5,'bridge'); // muelle de madera 3D
  rect(44,54,4,4,'path'); // acceso al muelle

  // --- Edificios a escala realista ---
  const buildings=[
    // Residencial
    {id:'home',type:'house',x:4,y:14,w:8,h:6,name:'Tu casa',roof:'#8c4a4a',wall:'#dfd2bc'},
    {id:'n1',type:'house',x:15,y:15,w:7,h:5,name:'Casa de los Sato',roof:'#4a5e7a',wall:'#d4c9b6'},
    {id:'n2',type:'house',x:4,y:4,w:7,h:5,name:'Casa de los Mori',roof:'#4f6a4a',wall:'#d8ccb8'},
    {id:'n3',type:'house',x:15,y:4,w:7,h:5,name:'Casa de la abuela Fumi',roof:'#6a4a6e',wall:'#dcd0be'},
    {id:'n4',type:'apt',x:24,y:14,w:6,h:6,name:'Apartamentos Sakura',roof:'#586478',wall:'#d6cfc2'},
    // Santuario
    {id:'shrine',type:'shrine',x:30,y:3,w:6,h:5,name:'Santuario Inari',nodoor:true},
    // Instituto (¡enorme edificio de 3 plantas!)
    {id:'school',type:'school',x:46,y:3,w:18,h:9,name:'Instituto Sakuragaoka'},
    // Avenida Comercial (Shotengai)
    {id:'konbini',type:'konbini',x:3,y:29,w:8,h:5,name:'Konbini 7-Sakura'},
    {id:'ramen',type:'ramen',x:13,y:29,w:8,h:5,name:'Ramen Goro'},
    {id:'bookstore',type:'bookstore',x:23,y:29,w:8,h:5,name:'Hoshi Books'},
    {id:'arcade',type:'arcade',x:43,y:29,w:9,h:6,name:'Recreativos Neon'},
    {id:'station',type:'station',x:55,y:29,w:12,h:6,name:'Estación Sakuragaoka'},
    // Paseo Marítimo
    {id:'cafe',type:'cafe',x:48,y:43,w:8,h:5,name:'Café Brisa Marina'},
    {id:'n5',type:'apt',x:59,y:43,w:8,h:5,name:'Edificio Miramar',roof:'#46647c',wall:'#e4dfd4'}
  ];
  buildings.forEach(b=>b.door={x:b.x+Math.floor(b.w/2),y:b.y+b.h-1});

  // --- Props distribuidos con sentido ---
  const props=[];
  const add=(t,x,y,o)=>props.push(Object.assign({t,x,y,v:props.length},o||{}));

  // Cerezos sakura (campus, parque, residencial, plaza)
  [
    [2,14],[13,14],[2,21],[13,21],[22,10],[2,3],[12,3],
    [43,13],[43,18],[43,22],[61,13],[61,22],[67,11],
    [6,43],[8,48],[6,50],[22,44],[26,44],[28,48],[31,44],[32,49],[18,50],[11,50],
    [33,30],[41,30],[45,44],[57,44],[45,48]
  ].forEach(p=>add('sakura',p[0],p[1]));

  // Árboles verdes (perímetro, colina del santuario, paseo)
  [
    [1,1],[1,6],[1,10],[24,2],[27,3],[27,8],[28,11],
    [41,2],[41,7],[41,11],[66,2],[69,3],[69,8],[69,14],[69,20],
    [2,40],[15,40],[28,40],[35,40],[2,46],[3,52],[20,52],[32,52],
    [42,41],[68,42],[68,48],[70,45]
  ].forEach(p=>add('tree',p[0],p[1]));

  // Arbustos y flores
  [[3,20],[12,20],[23,20],[45,12],[65,12],[34,34],[40,34],[9,44],[21,44],[47,48],[56,48]].forEach(p=>add('bush',p[0],p[1]));

  // 3 puertas Torii en la escalinata del Santuario Inari + faroles de piedra
  add('torii',31,10,{say:'shrine',noSolid:true});
  add('torii',31,15,{say:'shrine',noSolid:true});
  add('torii',31,20,{say:'shrine',noSolid:true});
  [[30,11],[35,11],[30,16],[35,16],[30,21],[35,21]].forEach(p=>add('lantern',p[0],p[1],{say:'Un farol de piedra cubierto de musgo. Ilumina la subida al santuario.'}));

  // Fuente central de Plaza Sakura
  add('fountain',36,31,{say:'La fuente de Plaza Sakura. El agua brilla bajo los cerezos. Alguien ha tirado monedas de ¥5.'});

  // Farolas a lo largo de avenidas, parque y paseo marítimo
  [
    [6,24],[16,24],[26,24],[36,24],[44,24],[54,24],[64,24],
    [6,28],[16,28],[26,28],[42,28],[53,28],[68,28],
    [36,12],[36,18],[41,16],[36,44],[41,44],
    [8,42],[18,42],[28,42],[8,52],[22,52],[36,52],[50,52],[62,52]
  ].forEach(p=>add('lamp',p[0],p[1]));

  // Postes eléctricos con cables
  const POLE_CHAINS=[
    [[3,23],[13,23],[23,23],[36,23],[45,23],[58,23],[68,23]],
    [[3,36],[15,36],[29,36],[43,36],[54,36]]
  ];
  POLE_CHAINS.forEach(ch=>ch.forEach(([x,y])=>add('pole',x,y)));
  window.POLE_CHAINS=POLE_CHAINS;

  // Máquinas expendedoras, bancos, buzones, gashapon, bicis
  add('vending',11,29,{say:'vending'});
  add('vending',45,11,{say:'vending'});
  add('vending',35,41,{say:'vending'});
  add('vending',57,48,{say:'vending'});
  add('mailbox',3,19,{say:'mailbox'});
  [[9,43],[19,43],[26,46],[29,46],[12,51],[28,51],[34,32],[39,32],[46,52],[58,52],[16,53],[30,53]].forEach(p=>add('bench',p[0],p[1],{say:'bench'}));
  [[44,15],[44,16],[44,17],[12,33],[22,33],[53,34]].forEach(p=>add('bike',p[0],p[1],{say:'Una bicicleta de paseo con cesta. Perfecta para recorrer Sakuragaoka.'}));
  add('capsule',52,31,{say:'Máquinas de cápsulas gashapon. ¡Colección "Gatos con bufanda"!'});
  add('capsule',52,32,{say:'Gashapon retro de pixel art. Sale un llavero de onigiri brillante.'});
  add('trash',2,33,{say:'Papeleras separadas: combustible, plástico y latas.'});
  add('trash',43,52,{say:'Papeleras de la playa. ¡Mantén limpia Playa Hoshikawa!'});
  add('mirror',36,24,{say:'Un espejo de tráfico en el cruce principal.'});
  add('planter',5,20); add('planter',11,20); add('planter',49,48); add('planter',55,48);

  // Elementos de Playa Hoshikawa (sombrillas, red de vóley, faro, caseta)
  [[10,56],[18,55],[26,56],[34,55],[54,56],[60,55]].forEach(p=>add('umbrella',p[0],p[1],{say:'Una sombrilla de playa colorida con vistas al océano. ¡Brisa marina fresca!'}));
  add('volleyball',22,56,{say:'¡Red de vóley playa! Daiki siempre reta a todo el mundo aquí los fines de semana.'});
  add('lighthouse',66,55,{say:'El Faro de Hoshikawa. De noche su luz guía a los barcos pesqueros.'});
  add('gazebo',29,45,{say:'El cenador de madera del Parque Sakura. Un sitio tranquilo para dibujar o leer.'});

  // Carteles orientativos de distritos
  add('sign',10,23,{say:'Barrio Residencial · Al sur: Avenida Comercial (Shotengai).'});
  add('sign',50,23,{say:'Instituto Sakuragaoka — "¡Estudia, sueña y disfruta tu juventud!"'});
  add('sign',34,29,{say:'Plaza Sakura · Konbini, Ramen Goro, Hoshi Books, Recreativos y Estación.'});
  add('sign',13,42,{say:'Gran Parque Sakura · Estanque, puente y zona de cerezos.'});
  add('sign',42,53,{say:'Playa Hoshikawa · Paseo marítimo, muelle pesquero y Café Brisa Marina.'});

  // Paradas de autobús (¡Viaje rápido por toda Sakuragaoka!)
  [
    [11,24,'Residencial'],
    [52,24,'Instituto'],
    [35,35,'Centro / Plaza'],
    [25,42,'Parque Sakura'],
    [43,52,'Playa Hoshikawa']
  ].forEach(([x,y,loc])=>add('bus',x,y,{say:'bus',loc}));

  // Colisiones
  const solid=new Uint8Array(W*H);
  g.forEach((t,i)=>{if(t==='water'||t==='rail')solid[i]=1;});
  const enterable=['home','school','konbini','ramen','bookstore','arcade','station','cafe'];
  buildings.forEach(b=>{
    for(let j=b.y;j<b.y+b.h;j++)for(let i=b.x;i<b.x+b.w;i++)solid[j*W+i]=1;
    if(!b.nodoor&&enterable.includes(b.id))solid[b.door.y*W+b.door.x]=0;
  });
  props.forEach(p=>{if(!p.noSolid)solid[p.y*W+p.x]=1;});
  // Pilares de los 3 torii (x y x+2)
  [10,15,20].forEach(ty=>{solid[ty*W+31]=1;solid[ty*W+33]=1;});

  const m={id:'town',name:'Sakuragaoka',w:W,h:H,ground:g,buildings,props,outdoor:true,solidArr:solid};
  m.ch=()=>'';
  m.solid=(x,y)=>(x<0||y<0||x>=W||y>=H)?true:!!solid[y*W+x];
  m.tile=(x,y)=>g[y*W+x];
  MAPS.town=m;
})();

// ---------- Puertas / Warps ----------
const WARPS={};
function warp(m,x,y,to,tx,ty,dir,cond){WARPS[m+','+x+','+y]={to,x:tx,y:ty,dir:dir==null?0:dir,cond};}

// Casa (Tu casa <-> Cocina <-> Dormitorio)
warp('town',8,19,'kitchen',7,8,1);
warp('kitchen',7,9,'town',8,20,0); warp('kitchen',8,9,'town',8,20,0);
warp('kitchen',13,1,'bedroom',11,7,2);
warp('bedroom',12,7,'kitchen',13,2,0);

// Instituto (Town <-> Entrada <-> Pasillo <-> Clase / Cafetería / Azotea / Gimnasio)
warp('town',55,11,'entrance',7,8,1,'school');
warp('entrance',7,9,'town',55,12,0); warp('entrance',8,9,'town',55,12,0);
warp('entrance',7,0,'hallway',10,5,1); warp('entrance',8,0,'hallway',11,5,1);
warp('hallway',10,6,'entrance',7,2,0); warp('hallway',11,6,'entrance',8,2,0);
warp('hallway',4,0,'classroom',11,9,1);
warp('classroom',11,10,'hallway',4,1,0); warp('classroom',12,10,'hallway',4,1,0);
warp('hallway',11,0,'cafeteria',7,8,1);
warp('cafeteria',7,9,'hallway',11,1,0); warp('cafeteria',8,9,'hallway',11,1,0);
warp('hallway',18,0,'rooftop',7,8,1);
warp('rooftop',7,9,'hallway',18,1,0); warp('rooftop',8,9,'hallway',18,1,0);
warp('hallway',21,4,'gym',1,5,3);
warp('gym',0,5,'hallway',20,4,2);

// Tiendas y lugares de la ciudad
warp('town',7,33,'konbini',7,8,1);
warp('konbini',7,9,'town',7,34,0); warp('konbini',8,9,'town',7,34,0);

warp('town',17,33,'ramen',6,8,1,'ramen');
warp('ramen',6,9,'town',17,34,0); warp('ramen',7,9,'town',17,34,0);

warp('town',27,33,'bookstore',6,8,1);
warp('bookstore',6,9,'town',27,34,0); warp('bookstore',7,9,'town',27,34,0);

warp('town',47,34,'arcade',7,8,1,'arcade');
warp('arcade',7,9,'town',47,35,0); warp('arcade',8,9,'town',47,35,0);

warp('town',61,34,'station',7,7,1);
warp('station',7,8,'town',61,35,0); warp('station',8,8,'town',61,35,0);

warp('town',52,47,'cafe',6,8,1);
warp('cafe',6,9,'town',52,48,0); warp('cafe',7,9,'town',52,48,0);

// ---------- 24 NPCs Anime con personalidad, retratos y horarios ----------
const NPCS=[
 // --- Familia y amigos principales ---
 {id:'mama',name:'Mamá',role:'Tu madre',look:{female:1,hair:'bun',hairColor:'#4a2e22',eyes:'#3a2a20',skin:'#f8d0b0',outfit:'apron',outfitColor:'#d87a90',acc:'none'},sched:{manana:['kitchen',5,2],tarde:['kitchen',5,2],noche:['kitchen',5,2],finde:['kitchen',5,2]},likes:['leche','chocolate']},
 {id:'hina',name:'Hina',role:'Hermana pequeña',friend:1,look:{female:1,hair:'twin',hairColor:'#6a3a28',eyes:'#d6455b',skin:'#ffe3cf',outfit:'sailor',outfitColor:'#2a3050',acc:'none'},sched:{manana:['kitchen',11,3],tarde:['town',12,43],noche:['kitchen',10,5],finde:['town',15,55]},likes:['melonpan','peluche','tarta']},
 {id:'kenta',name:'Kenta',role:'Mejor amigo',friend:1,look:{hair:'pinchos',hairColor:'#d86a2a',eyes:'#3a2a20',skin:'#f0c49c',outfit:'gakuran',outfitColor:'#1f2440',acc:'tirita'},sched:{manana:['town',52,18],clases:['classroom',6,9],almuerzo:['cafeteria',10,5],clubes:['gym',10,5],tarde:['arcade',5,3],finde:['town',20,56]},likes:['manga','yakisoba']},
 {id:'aiko',name:'Aiko',role:'Compañera tsundere',friend:1,look:{female:1,hair:'ponyf',hairColor:'#d6455b',eyes:'#e0a020',skin:'#ffe3cf',outfit:'sailor',outfitColor:'#2a3050',acc:'none'},sched:{manana:['town',49,21],clases:['classroom',6,5],almuerzo:['rooftop',10,4],tarde:['cafe',6,5],finde:['town',36,34]},likes:['chocolate','peluche','tarta']},
 {id:'tanaka',name:'Prof. Tanaka',role:'Profesor estricto',friend:1,look:{hair:'liso',hairColor:'#3a3a3a',eyes:'#2a2a2a',skin:'#e8b48c',outfit:'suit',outfitColor:'#4a4f5a',acc:'gafas'},sched:{clases:['classroom',8,2],almuerzo:['hallway',14,2],clubes:['hallway',14,2],tarde:['ramen',10,4],noche:['ramen',10,4]},likes:['te','cafe']},
 {id:'yui',name:'Yui-senpai',role:'Presidenta del consejo',friend:1,look:{female:1,hair:'long',hairColor:'#2b2233',eyes:'#9b59d6',skin:'#ffe3cf',outfit:'sailor',outfitColor:'#2a3050',acc:'none'},sched:{manana:['entrance',5,4],almuerzo:['cafeteria',5,5],clubes:['gym',7,3],tarde:['bookstore',5,6],noche:['station',10,5],finde:['town',15,44]},likes:['te','melonpan','novela']},
 {id:'ryuji',name:'Ryuji',role:'El delincuente',friend:1,look:{hair:'pinchos',hairColor:'#f2d16b',eyes:'#d6455b',skin:'#e8b48c',outfit:'yankii',outfitColor:'#3a3a3a',acc:'cinta'},sched:{clases:['rooftop',4,5],almuerzo:['rooftop',4,5],clubes:['rooftop',4,5],tarde:['arcade',11,6],noche:['town',45,59],finde:['town',45,59]},likes:['onigiri','yakisoba']},
 {id:'fumi',name:'Abuela Fumi',role:'Vecina del barrio',friend:1,look:{female:1,hair:'bun',hairColor:'#d8d8e0',eyes:'#3a2a20',skin:'#f0c8a8',outfit:'apron',outfitColor:'#5a8a6a',acc:'none'},sched:{manana:['town',18,10],tarde:['town',18,10],finde:['town',32,18]},likes:['te','tarta']},
 // --- Dependientes y tiendas ---
 {id:'clerk',name:'Sr. Yamada',role:'Konbini 7-Sakura',look:{hair:'liso',hairColor:'#2b2233',eyes:'#3a2a20',skin:'#f8d0b0',outfit:'shop',outfitColor:'#2fae6b',acc:'none'},sched:{all:['konbini',11,2]}},
 {id:'goro',name:'Maestro Goro',role:'Ramen Goro',look:{hair:'rapado',hairColor:'#3a3a3a',eyes:'#2a2a2a',skin:'#c98e62',outfit:'apron',outfitColor:'#3a3a3a',acc:'cinta'},sched:{all:['ramen',6,1]}},
 {id:'taku',name:'Taku',role:'Dependiente · Hoshi Books',friend:1,look:{hair:'desp',hairColor:'#3a4a6e',eyes:'#4a7ab0',skin:'#f8d0b0',outfit:'shop',outfitColor:'#6a5488',acc:'gafas'},sched:{all:['bookstore',11,2]},likes:['manga','cafe']},
 {id:'yumi',name:'Yumi',role:'Dueña · Café Brisa Marina',friend:1,look:{female:1,hair:'bob',hairColor:'#9a5a3c',eyes:'#5a8a5a',skin:'#ffe3cf',outfit:'apron',outfitColor:'#d89668',acc:'none'},sched:{all:['cafe',4,2]},likes:['tarta','te']},
 // --- 12 NUEVOS personajes anime ---
 {id:'kaede',name:'Kaede',role:'Amante de los libros',friend:1,look:{female:1,hair:'bob',hairColor:'#3a5448',eyes:'#4a7a6a',skin:'#ffe3cf',outfit:'sailor',outfitColor:'#2a3050',acc:'gafas'},sched:{manana:['town',58,19],clases:['classroom',9,5],almuerzo:['bookstore',4,3],clubes:['bookstore',4,3],tarde:['bookstore',4,6],finde:['town',27,46]},likes:['novela','te']},
 {id:'daiki',name:'Daiki',role:'Capitán de atletismo',friend:1,look:{hair:'rapado',hairColor:'#4a3222',eyes:'#3a2a20',skin:'#d8a074',outfit:'chandal',outfitColor:'#c84840',acc:'cinta'},sched:{manana:['town',65,16],clases:['classroom',12,7],almuerzo:['cafeteria',11,7],clubes:['gym',13,6],tarde:['town',23,56],finde:['town',23,56]},likes:['onigiri','yakisoba']},
 {id:'haru',name:'Haru',role:'Artista del parque',friend:1,look:{hair:'melena',hairColor:'#5a6a8a',eyes:'#6a8ac8',skin:'#f8d0b0',outfit:'sudadera',outfitColor:'#6a8a78',acc:'gorra'},sched:{manana:['town',15,43],clases:['classroom',3,7],almuerzo:['rooftop',11,5],tarde:['town',29,47],noche:['town',46,60],finde:['town',29,47]},likes:['cafe','melonpan']},
 {id:'mika',name:'Mika',role:'Compañera popular · Idol',friend:1,look:{female:1,hair:'twin',hairColor:'#e8b85a',eyes:'#5a9ad8',skin:'#ffe3cf',outfit:'sailor',outfitColor:'#3a4068',acc:'none'},sched:{manana:['entrance',10,4],clases:['classroom',9,7],almuerzo:['cafeteria',6,7],clubes:['hallway',7,2],tarde:['town',38,34],finde:['cafe',9,5]},likes:['tarta','chocolate','peluche']},
 {id:'akira',name:'Akira',role:'Estudiante de intercambio',friend:1,look:{hair:'emo',hairColor:'#e0dce8',eyes:'#c84858',skin:'#ffe3cf',outfit:'blazer',outfitColor:'#2a2838',acc:'auris'},sched:{manana:['town',32,14],clases:['classroom',12,5],almuerzo:['rooftop',13,3],clubes:['bookstore',10,6],tarde:['station',5,5],finde:['town',32,12]},likes:['cafe','novela']},
 {id:'nao',name:'Dra. Nao',role:'Enfermera escolar',friend:1,look:{female:1,hair:'long',hairColor:'#7a4a58',eyes:'#4a6a5a',skin:'#f8d0b0',outfit:'camisa',outfitColor:'#ece6dc',acc:'gafas'},sched:{manana:['hallway',16,2],clases:['entrance',11,6],almuerzo:['hallway',16,2],tarde:['town',20,24],finde:['cafe',4,6]},likes:['te','chocolate']},
 {id:'kaito',name:'Kaito',role:'Surfista y socorrista',friend:1,look:{hair:'desp',hairColor:'#d8a048',eyes:'#3a8aa0',skin:'#c88e62',outfit:'camisa',outfitColor:'#4a98b8',acc:'none'},sched:{manana:['town',32,56],tarde:['town',32,56],noche:['cafe',9,6],finde:['town',32,56]},likes:['leche','yakisoba']},
 {id:'sho',name:'Sho',role:'Músico callejero',friend:1,look:{hair:'melena',hairColor:'#3a2824',eyes:'#a86a3a',skin:'#f0c49c',outfit:'sudadera',outfitColor:'#8a4a5a',acc:'auris'},sched:{manana:['town',35,33],tarde:['town',20,51],noche:['town',35,33],finde:['town',20,51]},likes:['cafe','onigiri']},
 {id:'tetsu',name:'Abuelo Tetsu',role:'Pescador del muelle',friend:1,look:{hair:'rapado',hairColor:'#d0d0d8',eyes:'#3a2a20',skin:'#c89068',outfit:'camisa',outfitColor:'#5a7058',acc:'gorra'},sched:{manana:['town',45,61],tarde:['town',45,61],finde:['town',45,61]},likes:['onigiri','te']},
 {id:'kuro',name:'Kuro',role:'Rival gamer de los recreativos',friend:1,look:{hair:'emo',hairColor:'#262034',eyes:'#8848d8',skin:'#f8d0b0',outfit:'sudadera',outfitColor:'#3a2a5a',acc:'auris'},sched:{tarde:['arcade',8,6],noche:['arcade',8,6],finde:['arcade',8,6]},likes:['manga','chocolate']},
 // --- Mascotas ---
 {id:'cat',name:'Mochi',role:'Gato del parque',friend:1,cat:1,sched:{all:['town',17,50]},likes:['leche','onigiri']},
 {id:'cat2',name:'Koma',role:'Gato del santuario',friend:1,cat:1,sched:{all:['town',32,9]},likes:['leche']}
];
const NPC_BY_ID={};NPCS.forEach(n=>NPC_BY_ID[n.id]=n);

// ---------- Diálogos ----------
const LINES={
 mama:['¡Buenos días, {name}! Desayuna bien que hoy tienes el instituto a tope.','Esta casa es enorme comparada con nuestro antiguo piso, ¿verdad?','¿Has probado el café nuevo cerca de la playa? Dicen que sus tartas son increíbles.'],
 hina:['¡Oye, {name}! ¡Llévame a la playa Hoshikawa algún día!','He visto a Mochi cruzando el puente del Parque Sakura. ¡Es súper mono!','Si sacas buena nota en clase te presto mis cómics... quizá.'],
 kenta:['¡Ey, {name}! ¡Qué pasada el instituto, hoy nos toca clase con Tanaka!','Después de clase vamos a Recreativos Neon, que Kuro dice que nadie le gana.','¡Oye! Si mantienes pulsado SHIFT (o ⚡ en móvil) puedes esprintar por toda la ciudad.'],
 aiko:['¿Q-qué miras, {name}? No es que te estuviera esperando en el patio ni nada...','La azotea tiene unas vistas preciosas del océano al atardecer.','A veces me paso por Café Brisa Marina a estudiar... ¡no me sigas!'],
 tanaka:['¡{name}! Espero verte sentado en tu pupitre junto a la ventana antes de que suene el timbre.','Un buen estudiante equilibra estudio, deporte y descanso.','El ramen de Maestro Goro es el único secreto para aguantar corrigiendo exámenes.'],
 yui:['Hola, {name}. Como presidenta del consejo, me alegra ver tanta vida en el campus.','Si quieres mejorar tu Encanto, prueba a leer novelas de Hoshi Books o pasear por la playa.','Recuerda que las paradas de autobús te llevan rápido entre barrios.'],
 ryuji:['Tch... La azotea es el único sitio tranquilo de todo el instituto.','Por la noche voy al muelle a mirar las estrellas. No se lo digas a nadie, ¿eh?','¿Que si juego al arcade? Bueno... a veces.'],
 fumi:['Ay, {name}, ¡qué mayor te estás haciendo!','Si subes por las puertas torii del Santuario Inari y rezas, la suerte te sonreirá.','Toma el aire en el parque, que los cerezos están en su mejor momento.'],
 taku:['¡Bienvenido a Hoshi Books! ¡Acaba de llegar el tomo 42 de "Sakura Blade"!','¿Buscas manga o una novela para estudiar? ¡Tengo de todo!'],
 yumi:['¡Bienvenido a Café Brisa Marina! Recién horneado con aroma a mar ♪','El café con leche y la tarta de fresa te recargan las pilas al instante.'],
 kaede:['Ah... h-hola, {name}. Estaba leyendo una novela de misterio increíble...','Hoshi Books huele a papel nuevo y madera. Es mi lugar favorito de Sakuragaoka.','Si me regalas una novela algún día... ¡me harías muy feliz!'],
 daiki:['¡VAMOS, {name}! ¡Hoy corro 10 kilómetros desde el campus hasta Playa Hoshikawa!','En el gimnasio tenemos canastas nuevas. ¡Échate unos tiros cuando quieras!','¡El vóley playa al atardecer es lo mejor del mundo!'],
 haru:['...Shh, estoy dibujando el reflejo de los cerezos en el estanque.','La luz dorada de la tarde aquí parece sacada de una película, ¿no crees?','Me encanta pintar desde el cenador del parque o al final del muelle.'],
 mika:['¡Holaa, {name}~! ♪ ¿A que el pasillo del instituto brilla genial hoy?','Estoy practicando una canción nueva para el festival escolar. ¡Ven a verme!','¡Las tartas de Café Brisa Marina son literalmente lo más fotogénico de la ciudad!'],
 akira:['...Sakuragaoka es más tranquila que Tokio, pero tiene un encanto especial.','Me gusta escuchar música en la azotea mirando la línea del horizonte.','Interesante... tú también tienes mirada de protagonista, {name}.'],
 nao:['¡Hola, {name}! No te olvides de comer bien y vigilar tu barra de energía.','Si alguna vez te cansas de correr por la ciudad, pásate por el café o come un onigiri.','¡Qué bien sienta pasear por la avenida comercial al salir del instituto!'],
 kaito:['¡Buenas olas hoy en Playa Hoshikawa, colega! 🌊','Cuando baje el sol, el Faro de Hoshikawa se enciende y el agua parece oro líquido.','Si necesitas despejarte de los exámenes, la playa siempre está abierta.'],
 sho:['♪ Rasgueando acordes bajo los cerezos... ¡Ey, {name}, te gusta esta melodía?','Compuse una canción sobre el tren que cruza Sakuragaoka al atardecer.','Un café caliente y una guitarra: no hace falta nada más.'],
 tetsu:['¡Jo, jo! Llevo cincuenta años pescando en este muelle, muchacho.','Dicen que en los días de suerte salta una carpa dorada cerca del faro.','La paciencia es como la pesca: si esperas con calma, llega algo bueno.'],
 kuro:['¿Crees que puedes superar mi récord en Sakura Catch? Ja, inténtalo.','Los recreativos de noche tienen la mejor luz de toda la ciudad.','Si consigues más de 150 puntos en la máquina, te ganarás mi respeto.'],
 cat:['¡Miau~! (Mochi se frota contra tu pierna y ronronea feliz.)','Purrrr... (Te mira con ojos verdes enormes esperando leche.)'],
 cat2:['¡Miau! (Koma, el gato guardián del santuario, te bendice con una patita.)','Nya~ (Se echa una siesta al sol junto a las puertas torii.)']
};

// ---------- Objetos, tiendas, examen y eventos ----------
const ITEMS={
 onigiri:{n:'🍙 Onigiri de salmón',d:'Recupera 25 de energía',p:150,e:25},
 melonpan:{n:'🥐 Melonpan recién hecho',d:'Dulce y crujiente (+35 energía)',p:220,e:35},
 te:{n:'🍵 Té verde frío',d:'Refrescante (+20 energía)',p:120,e:20},
 leche:{n:'🥛 Leche fresca',d:'Ideal para ti o para los gatos (+25 energía)',p:140,e:25},
 yakisoba:{n:'🍝 Pan de yakisoba',d:'Clásico escolar (+45 energía)',p:300,e:45},
 chocolate:{n:'🍫 Chocolate artesanal',d:'Gran regalo (+30 energía)',p:280,e:30},
 manga:{n:'📖 Manga semanal',d:'Léelo en la mochila (+1 Encanto)',p:420,e:0},
 novela:{n:'📚 Novela literaria',d:'Léela para ganar +2 Estudio',p:520,e:0},
 cafe:{n:'☕ Café latte marino',d:'Aroma increíble (+40 energía)',p:320,e:40},
 tarta:{n:'🍰 Tarta de fresa',d:'Especialidad de Brisa Marina (+55 energía)',p:450,e:55},
 peluche:{n:'🧸 Peluche sakura',d:'Premio de la máquina de gancho. Regalo ideal.',p:500,e:0}
};

const QUIZ=[
 ['¿Cuál es la capital de Japón?',['Kioto','Osaka','Tokio'],2],
 ['¿Qué gas absorben las plantas en la fotosíntesis?',['CO₂','Helio','Neón'],0],
 ['¿Cuánto es 12 × 8?',['84','96','108'],1],
 ['¿Qué flor simboliza la primavera japonesa?',['Sakura','Loto','Girasol'],0],
 ['¿En qué planeta vivimos?',['Marte','Tierra','Venus'],1],
 ['¿Qué instrumento tiene 88 teclas?',['Guitarra','Piano','Violín'],1],
 ['¿Cuál es el océano más grande?',['Atlántico','Índico','Pacífico'],2],
 ['¿Quién escribió Don Quijote?',['Cervantes','Lope de Vega','Góngora'],0],
 ['¿Qué significa "Arigatou"?',['Hola','Gracias','Adiós'],1],
 ['¿Cuántos continentes hay en la Tierra?',['5','6','7'],2]
];

const DAY_EVENTS=[
 {id:'normal',w:4,txt:'Hace un día precioso en Sakuragaoka. ☀'},
 {id:'sakura',w:3,txt:'¡Lluvia de pétalos de cerezo! Todo el pueblo huele a primavera. 🌸'},
 {id:'lluvia',w:2,txt:'Hoy llueve suavemente sobre la ciudad y la playa. ☔'},
 {id:'carta',w:1,school:1,txt:'Tienes un presentimiento extraño... Quizá deberías mirar tu taquilla.'},
 {id:'examen',w:1,school:1,txt:'Rumor: hoy Tanaka pone EXAMEN SORPRESA. (Ya no es sorpresa.)'},
 {id:'oferta',w:1,txt:'¡La konbini tiene todo al 50%! 🏷'}
];
const WEEK=['Lunes','Martes','Miércoles','Jueves','Viernes','Sábado','Domingo'];
const FORTUNES=[
 ['大吉 Gran fortuna','¡Hoy todo te saldrá bien! Hasta el pelo.',2],
 ['吉 Buena suerte','Un encuentro especial te espera cerca del mar.',1],
 ['中吉 Suerte media','Estudia un poco y el examen será tuyo.',1],
 ['末吉 Suerte futura','Tu suerte llegará... más tarde. Paciencia.',0],
 ['凶 Mala suerte','Cuidado con las cáscaras de plátano. Y con Tanaka.',0]
];
