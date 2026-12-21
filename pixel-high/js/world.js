'use strict';
// ===== Mundo v6: Sakuragaoka + Distrito Urbano (112x84), 16 interiores con puertas visibles y 26 NPCs =====
const SOLID_CH='#wXhSKPYTLCAZVdQkfopMHRFBGWINJEb';
const MAPS={};
function interior(id,name,rows,floor,wall,dark){
  const m={id,name,rows,w:rows[0].length,h:rows.length,floor,wall,outdoor:false,dark:!!dark};
  m.ch=(x,y)=>(x<0||y<0||x>=m.w||y>=m.h)?'#':m.rows[y][x];
  m.solid=(x,y)=>SOLID_CH.indexOf(m.ch(x,y))>=0;
  MAPS[id]=m;return m;
}

// ---------- 16 Interiores limpios, sin bloques sueltos y con puertas claras ----------
interior('bedroom','Tu habitación',[
"###w####w#####",
"#WS.KP..S..JB#",
"#...........B#",
"#............#",
"#...cccccc...#",
"#..pccJYcc...#",
"#...cccccc...#",
"#G..........U#",
"#............#",
"##############"],'wood','#e6dcc8');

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

// Entrada del instituto: vitrinas contra la pared norte (sin bloquear la puerta DD) y taquillas ordenadas
interior('entrance','Instituto · Entrada (Genkan)',[
"###w###DD###w###",
"#p.I........I.p#",
"#..............#",
"#.LLLL....LLLL.#",
"#..............#",
"#.LLLL....LLLL.#",
"#..............#",
"#p............p#",
"#..............#",
"#######DD#######"],'tile','#e6ece4');

// Pasillo 2º piso: SIN bloques en medio del pasillo; taquillas y máquina pegadas a la pared sur
interior('hallway','Instituto · Pasillo 2º piso',[
"#w##D###w##D####w#D#w#",
"#p..................p#",
"#....................#",
"#....................#",
"#....................D",
"#.LL.V..........LL.p.#",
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

// Hoshi Books: sin vitrina flotando en medio del pasillo
interior('bookstore','Hoshi Books · Librería y Manga',[
"###w###w###w###",
"#SSSS..I..CCC.#",
"#.............#",
"#.............#",
"#..SS.....SS..#",
"#..SS.....SS..#",
"#.............#",
"#p...HH......p#",
"#.............#",
"######DD#######"],'wood','#e8d6bc');

interior('cafe','Café Brisa Marina',[
"##w###w###w###w",
"#f.CCC.II..S.p#",
"#.............#",
"#.............#",
"#..T...T..cGc.#",
"#.........cJc.#",
"#..T...T..cGc.#",
"#p...........p#",
"#.............#",
"######DD#######"],'wood','#e8dfd0');

// NUEVO interior urbano 1: Karaoke Star (Sala VIP neón para citas y salidas)
interior('karaoke','Karaoke Star · Sala VIP',[
"################",
"#p.Y..YYYY..V.p#",
"#..............#",
"#...cccccccc...#",
"#...c.GJJG.c...#",
"#...c......c...#",
"#...c.GGGG.c...#",
"#f..........CC.#",
"#..............#",
"#######DD#######"],'carpet','#2a1e44',true);

// NUEVO interior urbano 2: Boutique Moda Hana (Tienda de moda y regalos en el Centro Ciudad)
interior('boutique','Boutique Moda Hana',[
"###w###w###w####",
"#SSSS..II..CCC.#",
"#..............#",
"#..............#",
"#..II......II..#",
"#.....cccc.....#",
"#.....cGGc.....#",
"#p............p#",
"#..............#",
"#######DD#######"],'tile','#f4e8f0');

// NUEVO interior urbano 3: Cine Lumière
interior('cinema','Cine Lumière · Sala 1',[
"################",
"#p..YYYYYYYY..p#",
"#..............#",
"#..HHHHHHHHHH..#",
"#..............#",
"#..HHHHHHHHHH..#",
"#..............#",
"#f.CCC......V.p#",
"#..............#",
"#######DD#######"],'carpet','#241c34',true);

// NUEVO interior urbano 4: Galerías Shibuya (Purikura + Gacha + Tiendas)
interior('mall_east','Galerías Shibuya · Purikura',[
"###w###w###w####",
"#ZZ..MM..II.CCC#",
"#..............#",
"#..............#",
"#..II..cc..II..#",
"#......cc......#",
"#..HH......HH..#",
"#p............p#",
"#..............#",
"#######DD#######"],'tile','#f2e8f6');

// Interior dinámico visitable para las casas y apartamentos de TODOS los 26 NPCs
interior('npc_home','Habitación de vecino',[
"###w####w#####",
"#WS.KP..S..JB#",
"#...........B#",
"#............#",
"#...cccccc...#",
"#..pccJYcc...#",
"#...cccccc...#",
"#p..G.......p#",
"#............#",
"######DD######"],'wood','#ece2d2');

// ---------- Ciudad muy ampliada: Sakuragaoka + Distrito Urbano (112 x 84) ----------
(function buildTown(){
  const W=112,H=84,g=new Array(W*H).fill('grass');
  const set=(x,y,t)=>{if(x>=0&&y>=0&&x<W&&y<H)g[y*W+x]=t;};
  const rect=(x,y,w,h,t)=>{for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)set(i,j,t);};

  // Flores dispersas en zonas verdes
  for(let i=0;i<260;i++)set(Math.floor(hash(i,1,11)*W),Math.floor(hash(1,i,12)*66),'flower');

  // --- Red viaria amplia (Avenidas principales y aceras) ---
  // Bulevar Central Este-Oeste (y=24..27)
  rect(0,24,W,1,'path'); rect(0,27,W,1,'path');
  rect(0,25,W,1,'roadH'); rect(0,26,W,1,'road');
  // Segunda Avenida Urbana Sur-Este (y=47..50)
  rect(72,47,40,1,'path'); rect(72,50,40,1,'path');
  rect(72,48,40,1,'roadH'); rect(72,49,40,1,'road');
  // Avenida Norte-Sur Oeste (x=37..40)
  rect(37,0,1,69,'path'); rect(40,0,1,69,'path');
  rect(38,0,1,69,'roadV'); rect(39,0,1,69,'road');
  rect(38,25,2,2,'road');
  // Gran Avenida Ciudad Norte-Sur (x=73..76)
  rect(73,0,1,69,'path'); rect(76,0,1,69,'path');
  rect(74,0,1,69,'roadV'); rect(75,0,1,69,'road');
  rect(74,25,2,2,'road');
  rect(74,48,2,2,'road');
  // Avenida Este Ciudad (x=96..99)
  rect(96,24,1,45,'path'); rect(99,24,1,45,'path');
  rect(97,24,1,45,'roadV'); rect(98,24,1,45,'road');
  rect(97,25,2,2,'road'); rect(97,48,2,2,'road');

  // --- Distrito Residencial (NW: x=2..36, y=2..23) ---
  rect(2,11,35,2,'path');
  rect(8,20,1,4,'path'); rect(18,20,1,4,'path'); rect(28,20,1,4,'path');
  rect(7,9,1,2,'path'); rect(18,9,1,2,'path');
  rect(3,13,10,8,'dirt');
  rect(4,14,8,6,'grass');

  // --- Colina del Santuario Inari (N-Centro: x=41..50, y=2..23) ---
  rect(42,8,6,16,'path');
  rect(41,2,8,7,'plaza');

  // --- Campus del Instituto Sakuragaoka (N-Centro-Este: x=51..72, y=2..23) ---
  rect(52,12,20,11,'dirt');
  rect(59,12,5,12,'plaza');
  rect(67,13,4,8,'path');

  // --- Norte Urbano / Zona Universitaria y Residencial Moderna (NE: x=77..110, y=2..23) ---
  rect(77,2,33,22,'plaza');
  rect(79,4,29,18,'path');
  rect(80,14,27,7,'grass'); // pequeño parque urbano

  // --- Centro / Shotengai y Plaza Sakura (Centro-Oeste: x=1..72, y=28..44) ---
  rect(1,34,72,3,'path');
  rect(31,28,10,8,'plaza'); // Plaza Sakura con fuente
  rect(42,38,31,1,'platform'); // andén estación
  rect(42,39,31,2,'rail'); // vías del tren

  // --- NUEVO DISTRITO URBANO / CENTRO CIUDAD (Este: x=77..111, y=28..68) ---
  rect(77,28,34,19,'plaza'); // gran manzana comercial urbana norte
  rect(77,36,34,3,'path');   // paseo peatonal comercial (Shotengai Centro)
  rect(85,37,10,8,'plaza');  // Plaza Central de la Ciudad
  rect(77,51,34,18,'plaza'); // manzana cultural y nocturna sur (Karaoke, Boutique, Cine)
  rect(77,59,34,3,'path');   // bulevar de ocio y tiendas

  // --- Gran Parque Sakura ampliado (SW: x=2..36, y=42..68) ---
  rect(2,42,34,25,'grass');
  for(let i=0;i<110;i++)set(3+Math.floor(hash(i,9,31)*32),43+Math.floor(hash(9,i,32)*23),'flower');
  rect(4,43,31,1,'path'); rect(4,56,31,1,'path'); rect(4,65,31,1,'path');
  rect(4,43,1,23,'path'); rect(24,43,1,23,'path'); rect(34,43,1,23,'path');
  // Gran estanque del parque + puente arqueado
  rect(10,47,12,6,'water');
  rect(14,47,3,6,'bridge');
  rect(14,44,3,3,'path'); rect(14,53,3,3,'path');

  // --- Paseo Marítimo y Café (Sur-Centro: x=41..72, y=43..68) ---
  rect(42,43,30,24,'plaza');
  rect(43,44,28,20,'grass');
  rect(42,54,30,2,'path');
  rect(42,64,30,2,'path');
  rect(52,51,3,17,'path');

  // --- Playa Hoshikawa ampliada, Paseo Marítimo y Océano (Sur: y=69..83) ---
  rect(0,69,W,2,'plaza'); // amplio paseo marítimo
  rect(0,71,W,7,'sand');  // gran playa de arena dorada
  rect(0,78,W,6,'water'); // océano animado
  rect(50,76,4,6,'bridge'); // muelle de madera
  rect(50,71,4,5,'path');   // acceso al muelle
  rect(90,76,4,6,'bridge'); // segundo muelle urbano

  // --- Edificios a escala realista (incluyendo torres urbanas 4-5 plantas!) ---
  const buildings=[
    // Distrito Residencial (NW)
    {id:'home',type:'house',x:4,y:14,w:8,h:6,name:'Tu casa',roof:'#8c4a4a',wall:'#dfd2bc'},
    {id:'n1',type:'house',x:15,y:15,w:7,h:5,name:'Casa de Aiko',roof:'#c85a7a',wall:'#eee2d4'},
    {id:'n2',type:'house',x:4,y:4,w:7,h:5,name:'Casa de Kenta',roof:'#4a6a8a',wall:'#e4dac8'},
    {id:'n3',type:'house',x:15,y:4,w:7,h:5,name:'Casa de la abuela Fumi',roof:'#6a4a6e',wall:'#dcd0be'},
    {id:'n4',type:'apt',x:24,y:14,w:7,h:6,name:'Apartamentos Sakura',roof:'#586478',wall:'#d6cfc2'},
    {id:'n6',type:'house',x:24,y:4,w:7,h:5,name:'Casa de Yui-senpai',roof:'#3a4a70',wall:'#eae4da'},
    {id:'n7',type:'house',x:32,y:15,w:5,h:5,name:'Casa de Mika',roof:'#d89440',wall:'#f2e8d8'},
    {id:'n8',type:'house',x:32,y:4,w:5,h:5,name:'Casa de Sora',roof:'#d4543c',wall:'#ece2d2'},
    // Santuario
    {id:'shrine',type:'shrine',x:42,y:3,w:6,h:5,name:'Santuario Inari',nodoor:true},
    // Instituto (edificio grande de 3 plantas)
    {id:'school',type:'school',x:52,y:3,w:18,h:9,name:'Instituto Sakuragaoka'},
    // Zona Urbana Norte (NE)
    {id:'t_north1',type:'tower',x:79,y:4,w:9,h:7,name:'Torre Mirai',roof:'#3a4e6c',wall:'#dce4ec',nodoor:true},
    {id:'t_north2',type:'apt',x:91,y:5,w:8,h:6,name:'Residencial Hoshi',roof:'#546278',wall:'#e4ddd2'},
    {id:'t_north3',type:'tower',x:101,y:4,w:8,h:7,name:'Oficinas Sakuragaoka',roof:'#425870',wall:'#d6dfe8',nodoor:true},
    // Avenida Comercial (Shotengai)
    {id:'konbini',type:'konbini',x:3,y:29,w:8,h:5,name:'Konbini 7-Sakura'},
    {id:'ramen',type:'ramen',x:13,y:29,w:8,h:5,name:'Ramen Goro'},
    {id:'bookstore',type:'bookstore',x:22,y:29,w:8,h:5,name:'Hoshi Books'},
    {id:'arcade',type:'arcade',x:43,y:29,w:9,h:6,name:'Recreativos Neon'},
    {id:'station',type:'station',x:55,y:29,w:13,h:6,name:'Estación Sakuragaoka'},
    // NUEVO DISTRITO URBANO / CENTRO CIUDAD (Este)
    {id:'boutique',type:'mall',x:78,y:29,w:10,h:6,name:'Boutique Moda Hana'},
    {id:'cinema',type:'cinema',x:100,y:29,w:10,h:6,name:'Cine Lumière'},
    {id:'tower_c1',type:'tower',x:78,y:40,w:8,h:6,name:'Torre Sakura Center',roof:'#384864',wall:'#dde6f0',nodoor:true},
    {id:'tower_c2',type:'tower',x:101,y:40,w:9,h:6,name:'Hotel Skyline',roof:'#46526c',wall:'#e2e6ee',nodoor:true},
    {id:'karaoke',type:'karaoke',x:78,y:52,w:10,h:6,name:'Karaoke Star'},
    {id:'mall_east',type:'mall',x:100,y:52,w:10,h:6,name:'Galerías Shibuya'},
    {id:'tower_s1',type:'apt',x:88,y:62,w:7,h:5,name:'Apartamentos Bahía',roof:'#48647c',wall:'#e6e0d6'},
    // Paseo Marítimo (Sur-Centro)
    {id:'cafe',type:'cafe',x:48,y:47,w:8,h:5,name:'Café Brisa Marina'},
    {id:'n5',type:'apt',x:59,y:47,w:8,h:5,name:'Edificio Miramar',roof:'#46647c',wall:'#e4dfd4'}
  ];
  buildings.forEach(b=>b.door={x:b.x+Math.floor(b.w/2),y:b.y+b.h-1});

  // --- Props distribuidos por todos los distritos ---
  const props=[];
  const add=(t,x,y,o)=>props.push(Object.assign({t,x,y,v:props.length},o||{}));

  // Cerezos sakura
  [
    [2,14],[13,14],[2,21],[13,21],[22,10],[2,3],[12,3],
    [51,13],[51,18],[51,22],[65,13],[65,22],[71,11],
    [6,44],[8,52],[6,60],[22,45],[26,45],[28,52],[31,45],[32,60],[18,58],[11,60],[16,63],
    [32,30],[40,30],[45,48],[57,48],[45,58],[66,58],
    [82,16],[89,16],[95,16],[102,16],[89,31],[94,31],[90,54],[94,54]
  ].forEach(p=>add('sakura',p[0],p[1]));

  // Árboles verdes
  [
    [1,1],[1,6],[1,10],[23,2],
    [49,2],[49,7],[49,11],[71,2],[72,7],[72,15],[72,20],
    [2,41],[15,41],[28,41],[35,41],[2,50],[3,67],[20,67],[32,67],
    [42,45],[69,46],[69,56],[71,62],[78,66],[108,66],[109,18]
  ].forEach(p=>add('tree',p[0],p[1]));

  // Arbustos y flores
  [[3,20],[12,20],[23,20],[52,12],[70,12],[33,34],[39,34],[9,46],[21,46],[47,52],[56,52],[86,44],[94,44],[80,62],[104,62]].forEach(p=>add('bush',p[0],p[1]));

  // 3 puertas Torii en la escalinata del Santuario Inari + faroles de piedra
  add('torii',43,10,{say:'shrine',noSolid:true});
  add('torii',43,15,{say:'shrine',noSolid:true});
  add('torii',43,20,{say:'shrine',noSolid:true});
  [[42,11],[47,11],[42,16],[47,16],[42,21],[47,21]].forEach(p=>add('lantern',p[0],p[1],{say:'Un farol de piedra cubierto de musgo. Ilumina la subida al santuario.'}));

  // Fuentes (Plaza Sakura + Plaza Central de la Ciudad!)
  add('fountain',35,31,{say:'La fuente de Plaza Sakura. El agua brilla bajo los cerezos. Alguien ha tirado monedas de ¥5.'});
  add('fountain',90,41,{say:'fountain_city'});
  add('vending',87,43,{say:'crepe'});
  add('mirror',93,37,{say:'📍 Distrito Urbano: ◀ Boutique Moda Hana · ▶ Cine Lumière · ▼ Karaoke Star y Galerías Shibuya'});

  // Farolas a lo largo de avenidas, ciudad, parque y paseo marítimo
  [
    [6,24],[18,24],[30,24],[44,24],[58,24],[70,24],[82,24],[94,24],[106,24],
    [6,28],[18,28],[30,28],[42,28],[54,28],[70,28],[82,28],[94,28],[106,28],
    [36,12],[36,18],[41,16],[36,46],[41,46],[36,60],
    [72,12],[72,34],[72,56],[77,34],[77,46],[77,56],[95,34],[95,56],[100,46],
    [8,43],[20,43],[30,43],[8,68],[24,68],[40,68],[56,68],[72,68],[88,68],[104,68]
  ].forEach(p=>add('lamp',p[0],p[1]));

  // Postes eléctricos con cables
  const POLE_CHAINS=[
    [[3,23],[15,23],[27,23],[36,23],[50,23],[64,23],[72,23]],
    [[3,36],[17,36],[30,36],[43,36],[54,36],[68,36]]
  ];
  POLE_CHAINS.forEach(ch=>ch.forEach(([x,y])=>add('pole',x,y)));
  window.POLE_CHAINS=POLE_CHAINS;

  // Máquinas expendedoras, bancos, buzones, gashapon, bicis
  [[11,29],[51,11],[35,42],[57,52],[89,36],[89,52],[100,59]].forEach(p=>add('vending',p[0],p[1],{say:'vending'}));
  add('mailbox',3,19,{say:'mailbox'});
  [[9,44],[19,44],[26,48],[29,48],[12,57],[28,57],[33,32],[38,32],[46,68],[62,68],[16,70],[32,70],[80,70],[87,39],[93,39],[85,59],[94,59]].forEach(p=>add('bench',p[0],p[1],{say:'bench'}));
  [[50,15],[50,16],[50,17],[12,33],[21,33],[53,34],[88,35],[77,58]].forEach(p=>add('bike',p[0],p[1],{say:'Una bicicleta de paseo con cesta. Perfecta para recorrer la ciudad.'}));
  add('capsule',52,31,{say:'Máquinas de cápsulas gashapon. ¡Colección "Gatos con bufanda"!'});
  add('capsule',52,32,{say:'Gashapon retro de pixel art. Sale un llavero de onigiri brillante.'});
  add('capsule',88,58,{say:'Gashapon edición limitada de Karaoke Star. ¡Micros en miniatura!'});
  add('trash',2,33,{say:'Papeleras separadas: combustible, plástico y latas.'});
  add('trash',43,68,{say:'Papeleras del paseo marítimo. ¡Mantén limpia Playa Hoshikawa!'});
  add('trash',84,46,{say:'Papeleras urbanas modernas del Distrito Centro.'});
  add('mirror',36,24,{say:'Un espejo de tráfico en el cruce principal.'});
  add('mirror',72,24,{say:'Espejo de tráfico en la entrada al Distrito Urbano.'});
  [[5,20],[11,20],[49,52],[55,52],[79,35],[87,35],[79,58],[87,58]].forEach(p=>add('planter',p[0],p[1]));

  // Playa Hoshikawa ampliada (sombrillas, vóley, faro, palmeras/caseta)
  [[10,73],[18,74],[26,73],[34,74],[42,73],[60,74],[70,73],[80,74],[98,73],[105,74]].forEach(p=>add('umbrella',p[0],p[1],{say:'Una sombrilla de playa colorida frente al mar. ¡Brisa marina fresca!'}));
  add('volleyball',64,74,{say:'Una red de vóley playa. ¡Sora siempre reta a jugar partidos aquí!'});
  add('lighthouse',107,71,{say:'El viejo faro de Cabo Hoshikawa. Desde aquí se ven toda la playa y los rascacielos del centro.'});

  // 8 Paradas de autobús (viaje rápido entre todos los distritos)
  [
    [11,24,'Residencial'],
    [58,24,'Instituto'],
    [35,35,'Plaza Sakura'],
    [60,36,'Estación'],
    [25,43,'Parque Sakura'],
    [84,27,'Centro Ciudad'],
    [84,50,'Karaoke / Sur Urbano'],
    [48,69,'Playa Hoshikawa']
  ].forEach(([x,y,loc])=>add('bus',x,y,{say:'bus',loc}));

  // Colisiones
  const solid=new Uint8Array(W*H);
  g.forEach((t,i)=>{if(t==='water'||t==='rail')solid[i]=1;});
  const enterable=['home','school','konbini','ramen','bookstore','arcade','station','cafe','karaoke','boutique','cinema','mall_east'];
  buildings.forEach(b=>{
    for(let j=b.y;j<b.y+b.h;j++)for(let i=b.x;i<b.x+b.w;i++)solid[j*W+i]=1;
    if(!b.nodoor&&enterable.includes(b.id))solid[b.door.y*W+b.door.x]=0;
  });
  props.forEach(p=>{if(!p.noSolid)solid[p.y*W+p.x]=1;});
  [10,15,20].forEach(ty=>{solid[ty*W+43]=1;solid[ty*W+45]=1;});

  const m={id:'town',name:'Sakuragaoka',w:W,h:H,ground:g,buildings,props,outdoor:true,solidArr:solid};
  m.ch=()=>'';
  m.solid=(x,y)=>(x<0||y<0||x>=W||y>=H)?true:!!solid[y*W+x];
  m.tile=(x,y)=>g[y*W+x];
  MAPS.town=m;
})();

// ---------- Puertas / Warps + Etiquetas visibles en todos los interiores ----------
const WARPS={};
const DOOR_LABELS={
  town:'SALIDA',
  kitchen:'COCINA',
  bedroom:'HABITACIÓN',
  entrance:'ENTRADA',
  hallway:'PASILLO 2º',
  classroom:'CLASE 2-B',
  cafeteria:'COMEDOR',
  rooftop:'AZOTEA',
  gym:'GIMNASIO',
  konbini:'KONBINI',
  ramen:'RAMEN',
  bookstore:'LIBRERÍA',
  arcade:'ARCADE',
  station:'ESTACIÓN',
  cafe:'CAFÉ',
  karaoke:'KARAOKE',
  boutique:'BOUTIQUE'
};
function warp(m,x,y,to,tx,ty,dir,cond,label){WARPS[m+','+x+','+y]={to,x:tx,y:ty,dir:dir==null?0:dir,cond,label:label||DOOR_LABELS[to]||'SALIDA'};}

// Casa
warp('town',8,19,'kitchen',7,8,1);
warp('kitchen',7,9,'town',8,20,0,null,'SALIDA'); warp('kitchen',8,9,'town',8,20,0,null,'SALIDA');
warp('kitchen',13,1,'bedroom',11,7,2,null,'HABITACIÓN');
warp('bedroom',12,7,'kitchen',13,2,0,null,'COCINA');

// Instituto (Escuela en x=52..69, y=3..11 -> puerta en x=61, y=11)
warp('town',61,11,'entrance',7,8,1,'school');
warp('entrance',7,9,'town',61,12,0,null,'SALIDA'); warp('entrance',8,9,'town',61,12,0,null,'SALIDA');
warp('entrance',7,0,'hallway',10,5,1,null,'PASILLO 2º'); warp('entrance',8,0,'hallway',11,5,1,null,'PASILLO 2º');
warp('hallway',10,6,'entrance',7,2,0,null,'ENTRADA'); warp('hallway',11,6,'entrance',8,2,0,null,'ENTRADA');
warp('hallway',4,0,'classroom',11,9,1,null,'CLASE 2-B');
warp('classroom',11,10,'hallway',4,1,0,null,'PASILLO 2º'); warp('classroom',12,10,'hallway',4,1,0,null,'PASILLO 2º');
warp('hallway',11,0,'cafeteria',7,8,1,null,'COMEDOR');
warp('cafeteria',7,9,'hallway',11,1,0,null,'PASILLO 2º'); warp('cafeteria',8,9,'hallway',11,1,0,null,'PASILLO 2º');
warp('hallway',18,0,'rooftop',7,8,1,null,'AZOTEA');
warp('rooftop',7,9,'hallway',18,1,0,null,'PASILLO 2º'); warp('rooftop',8,9,'hallway',18,1,0,null,'PASILLO 2º');
warp('hallway',21,4,'gym',1,5,3,null,'GIMNASIO');
warp('gym',0,5,'hallway',20,4,2,null,'PASILLO 2º');

// Tiendas y lugares de la ciudad
warp('town',7,33,'konbini',7,8,1);
warp('konbini',7,9,'town',7,34,0,null,'SALIDA'); warp('konbini',8,9,'town',7,34,0,null,'SALIDA');

warp('town',17,33,'ramen',6,8,1,'ramen');
warp('ramen',6,9,'town',17,34,0,null,'SALIDA'); warp('ramen',7,9,'town',17,34,0,null,'SALIDA');

warp('town',26,33,'bookstore',6,8,1);
warp('bookstore',6,9,'town',26,34,0,null,'SALIDA'); warp('bookstore',7,9,'town',26,34,0,null,'SALIDA');

warp('town',47,34,'arcade',7,8,1,'arcade');
warp('arcade',7,9,'town',47,35,0,null,'SALIDA'); warp('arcade',8,9,'town',47,35,0,null,'SALIDA');

warp('town',61,34,'station',7,7,1);
warp('station',7,8,'town',61,35,0,null,'SALIDA'); warp('station',8,8,'town',61,35,0,null,'SALIDA');

warp('town',52,51,'cafe',6,8,1);
warp('cafe',6,9,'town',52,52,0,null,'SALIDA'); warp('cafe',7,9,'town',52,52,0,null,'SALIDA');

// NUEVOS interiores urbanos: Karaoke Star & Boutique Moda Hana
warp('town',83,57,'karaoke',7,8,1);
warp('karaoke',7,9,'town',83,58,0,null,'SALIDA'); warp('karaoke',8,9,'town',83,58,0,null,'SALIDA');

warp('town',83,34,'boutique',7,8,1);
warp('boutique',7,9,'town',83,35,0,null,'SALIDA'); warp('boutique',8,9,'town',83,35,0,null,'SALIDA');

warp('town',105,34,'cinema',7,8,1);
warp('cinema',7,9,'town',105,35,0,null,'SALIDA'); warp('cinema',8,9,'town',105,35,0,null,'SALIDA');

warp('town',105,57,'mall_east',7,8,1);
warp('mall_east',7,9,'town',105,58,0,null,'SALIDA'); warp('mall_east',8,9,'town',105,58,0,null,'SALIDA');

warp('npc_home',6,9,'town',8,20,0,null,'SALIDA'); warp('npc_home',7,9,'town',8,20,0,null,'SALIDA');

// ---------- 26 NPCs Anime (7 personajes femeninos con romance, citas y diálogos ramificados) ----------
const NPCS=[
 // --- Familia y mejores amigos ---
 {id:'mama',name:'Mamá',role:'Tu madre',look:{female:1,hair:'bun',hairColor:'#4a2e22',eyes:'#3a2a20',skin:'#f8d0b0',outfit:'apron',outfitColor:'#d87a90',acc:'none'},sched:{manana:['kitchen',5,2],tarde:['kitchen',5,2],noche:['kitchen',5,2],finde:['kitchen',5,2]},likes:['leche','chocolate']},
 {id:'hina',name:'Hina',role:'Hermana pequeña',friend:1,look:{female:1,hair:'twin',hairColor:'#6a3a28',eyes:'#d6455b',skin:'#ffe3cf',outfit:'sailor',outfitColor:'#2a3050',acc:'none'},sched:{manana:['kitchen',11,3],tarde:['town',12,45],noche:['kitchen',10,5],finde:['town',15,72]},likes:['melonpan','peluche','tarta']},
 {id:'kenta',name:'Kenta',role:'Mejor amigo',friend:1,look:{hair:'pinchos',hairColor:'#d86a2a',eyes:'#3a2a20',skin:'#f0c49c',outfit:'gakuran',outfitColor:'#1f2440',acc:'tirita'},sched:{manana:['town',58,18],clases:['classroom',6,9],almuerzo:['cafeteria',10,5],clubes:['gym',10,5],tarde:['arcade',5,3],finde:['town',22,72]},likes:['manga','yakisoba']},

 // --- 7 Personajes femeninos con sistema de relación y romance ---
 {id:'aiko',name:'Aiko',role:'Compañera de clase (2-B)',friend:1,romance:1,look:{female:1,hair:'largo',hairColor:'#e86a92',eyes:'#8b3aa8',skin:'#ffe3cf',outfit:'sailor',outfitColor:'#1f2440',acc:'lazo'},sched:{manana:['entrance',5,4],clases:['classroom',9,5],almuerzo:['rooftop',5,4],clubes:['rooftop',5,4],tarde:['town',34,33],finde:['cafe',4,5]},likes:['melonpan','flores','peluche','tarta','collar']},
 {id:'yui',name:'Yui-senpai',role:'Presidenta del Consejo',friend:1,romance:1,look:{female:1,hair:'hime',hairColor:'#1f1c2e',eyes:'#2b6cb0',skin:'#ffe3cf',outfit:'blazer',outfitColor:'#253458',acc:'gafas'},sched:{manana:['hallway',7,3],clases:['hallway',14,3],almuerzo:['cafeteria',4,5],clubes:['classroom',3,2],tarde:['bookstore',5,6],finde:['town',45,9]},likes:['te','chocolate','novela','ramo']},
 {id:'mika',name:'Mika',role:'Cantante y compañera',friend:1,romance:1,look:{female:1,hair:'twin',hairColor:'#f0c050',eyes:'#2b8a9c',skin:'#ffe3cf',outfit:'sailor',outfitColor:'#263868',acc:'lazo'},sched:{manana:['town',55,19],clases:['classroom',3,5],almuerzo:['cafeteria',11,7],clubes:['rooftop',11,5],tarde:['karaoke',5,5],finde:['town',89,38]},likes:['tarta','peluche','perfume','flores']},
 {id:'kaede',name:'Kaede',role:'Amante de los libros',friend:1,romance:1,look:{female:1,hair:'hime',hairColor:'#5a3e6e',eyes:'#7a4898',skin:'#ffe3cf',outfit:'sailor',outfitColor:'#243050',acc:'gafas'},sched:{manana:['hallway',5,3],clases:['classroom',12,7],almuerzo:['bookstore',4,3],clubes:['bookstore',4,3],tarde:['bookstore',4,3],finde:['cafe',4,7]},likes:['novela','te','manga','ramo']},
 {id:'yumi',name:'Yumi',role:'Barista de Brisa Marina',friend:1,romance:1,look:{female:1,hair:'largo',hairColor:'#8c4e38',eyes:'#5a3820',skin:'#ffe3cf',outfit:'apron',outfitColor:'#c8687a',acc:'lazo'},sched:{manana:['cafe',5,2],clases:['cafe',5,2],almuerzo:['cafe',5,2],clubes:['cafe',5,2],tarde:['cafe',5,2],noche:['cafe',5,2],finde:['cafe',5,2]},likes:['flores','tarta','cafe','perfume']},
 {id:'sora',name:'Sora',role:'Estrella de atletismo',friend:1,romance:1,look:{female:1,hair:'corto',hairColor:'#e07a38',eyes:'#2878a0',skin:'#f0c49c',outfit:'jersey',outfitColor:'#d85840',acc:'none'},sched:{manana:['town',68,16],clases:['classroom',9,7],almuerzo:['gym',8,6],clubes:['gym',8,6],tarde:['town',62,72],finde:['town',66,73]},likes:['energetica','onigiri','yakisoba','collar']},
 {id:'rei',name:'Rei',role:'Estudiante transferida / Gamer',friend:1,romance:1,look:{female:1,hair:'corto',hairColor:'#3a4888',eyes:'#d84878',skin:'#ffe3cf',outfit:'blazer',outfitColor:'#1e243a',acc:'auris'},sched:{manana:['hallway',16,3],clases:['classroom',6,7],almuerzo:['rooftop',10,4],clubes:['arcade',11,3],tarde:['arcade',11,3],noche:['town',86,58],finde:['boutique',5,6]},likes:['peluche','manga','energetica','perfume']},

 // --- Profesores y compañeros ---
 {id:'tanaka',name:'Prof. Tanaka',role:'Tutor de 2-B',friend:1,look:{hair:'corto',hairColor:'#444858',eyes:'#222',skin:'#e0b08a',outfit:'suit',outfitColor:'#3c4254',acc:'gafas'},sched:{manana:['entrance',11,4],clases:['classroom',7,2],almuerzo:['cafeteria',12,3],clubes:['hallway',12,3],tarde:['ramen',5,4],finde:['town',18,45]},likes:['cafe','onigiri']},
 {id:'ren',name:'Ren',role:'Estrella del baloncesto',friend:1,look:{hair:'corto',hairColor:'#242838',eyes:'#2a4c78',skin:'#e6b892',outfit:'jersey',outfitColor:'#c83838',acc:'none'},sched:{manana:['town',66,18],clases:['classroom',12,5],almuerzo:['gym',12,5],clubes:['gym',12,5],tarde:['town',16,58],finde:['town',58,73]},likes:['energetica','yakisoba']},
 {id:'haru',name:'Haru',role:'Músico callejero',friend:1,look:{hair:'largo',hairColor:'#3a4a68',eyes:'#4a6a98',skin:'#f4ccb0',outfit:'casual',outfitColor:'#3a4258',acc:'auris'},sched:{manana:['town',34,34],tarde:['town',90,44],noche:['town',51,70],finde:['town',88,43]},likes:['cafe','novela']},
 {id:'daiki',name:'Daiki',role:'Fotógrafo del instituto',friend:1,look:{hair:'corto',hairColor:'#5a4030',eyes:'#2e6a40',skin:'#f0c49c',outfit:'gakuran',outfitColor:'#222842',acc:'gafas'},sched:{manana:['town',44,18],clases:['classroom',3,7],almuerzo:['rooftop',11,6],clubes:['town',16,46],tarde:['town',52,70],finde:['town',45,9]},likes:['te','onigiri']},
 {id:'risa',name:'Risa',role:'Presidenta del club de arte',friend:1,look:{female:1,hair:'bob',hairColor:'#b8485a',eyes:'#8a3048',skin:'#ffe3cf',outfit:'blazer',outfitColor:'#4a3858',acc:'none'},sched:{manana:['town',20,44],clases:['classroom',6,5],almuerzo:['cafeteria',5,7],clubes:['town',15,53],tarde:['cafe',9,5],finde:['boutique',10,6]},likes:['tarta','flores']},
 {id:'sho',name:'Sho',role:'Campeón del arcade',friend:1,look:{hair:'pinchos',hairColor:'#4888d8',eyes:'#284080',skin:'#f0c49c',outfit:'casual',outfitColor:'#2a243a',acc:'auris'},sched:{manana:['konbini',4,6],tarde:['arcade',11,6],noche:['arcade',11,6],finde:['arcade',11,6]},likes:['energetica','manga']},

 // --- Tenderos y vecinos de Sakuragaoka & Distrito Urbano ---
 {id:'clerk',name:'Sra. Sato',role:'Dependienta 7-Sakura',look:{female:1,hair:'bob',hairColor:'#5a3e30',eyes:'#3a2a20',skin:'#f4c8a8',outfit:'apron',outfitColor:'#3c8c64',acc:'none'},sched:{manana:['konbini',11,2],tarde:['konbini',11,2],noche:['konbini',11,2],finde:['konbini',11,2]},shop:'konbini'},
 {id:'goro',name:'Maestro Goro',role:'Chef de Ramen Goro',friend:1,look:{hair:'corto',hairColor:'#3a3a44',eyes:'#222',skin:'#d8a680',outfit:'chef',outfitColor:'#f4efe4',acc:'bandana'},sched:{manana:['ramen',6,1],tarde:['ramen',6,1],noche:['ramen',6,1],finde:['ramen',6,1]},shop:'ramen',likes:['te']},
 {id:'taku',name:'Sr. Taku',role:'Librero de Hoshi Books',friend:1,look:{hair:'corto',hairColor:'#6a5c50',eyes:'#3a3028',skin:'#e8be9c',outfit:'suit',outfitColor:'#5a4838',acc:'gafas'},sched:{manana:['bookstore',11,2],tarde:['bookstore',11,2],noche:['bookstore',11,2],finde:['bookstore',11,2]},shop:'bookstore',likes:['cafe','novela']},
 {id:'hana',name:'Hana',role:'Diseñadora de Moda Hana',friend:1,look:{female:1,hair:'bob',hairColor:'#d86a98',eyes:'#5a3068',skin:'#ffe3cf',outfit:'blazer',outfitColor:'#7a3c68',acc:'lazo'},sched:{manana:['boutique',12,2],tarde:['boutique',12,2],noche:['boutique',12,2],finde:['boutique',12,2]},shop:'boutique',likes:['flores','perfume']},
 {id:'ryo',name:'Ryo',role:'Anfitrión de Karaoke Star',friend:1,look:{hair:'pinchos',hairColor:'#7a48d8',eyes:'#3a2868',skin:'#f4ccb0',outfit:'suit',outfitColor:'#2a2048',acc:'auris'},sched:{manana:['karaoke',13,6],tarde:['karaoke',13,6],noche:['karaoke',13,6],finde:['karaoke',13,6]},likes:['energetica','cafe']},
 {id:'fumi',name:'Abuela Fumi',role:'Vecina entrañable',friend:1,look:{female:1,hair:'bun',hairColor:'#c8ccd4',eyes:'#3a3030',skin:'#ecc4a6',outfit:'apron',outfitColor:'#8a6a98',acc:'none'},sched:{manana:['town',18,12],tarde:['town',20,23],noche:['town',18,12],finde:['town',44,9]},likes:['te','melonpan']},
 {id:'kenji',name:'Kenji',role:'Jefe de estación',look:{hair:'corto',hairColor:'#3a404c',eyes:'#222',skin:'#e4b894',outfit:'suit',outfitColor:'#263858',acc:'none'},sched:{manana:['station',6,3],tarde:['station',6,3],noche:['station',6,3],finde:['station',6,3]},likes:['cafe']},
 {id:'miyu',name:'Miyu',role:'Miko del Santuario',friend:1,look:{female:1,hair:'hime',hairColor:'#242030',eyes:'#8a2838',skin:'#ffe3cf',outfit:'miko',outfitColor:'#c83840',acc:'lazo'},sched:{manana:['town',45,8],tarde:['town',45,8],noche:['town',45,8],finde:['town',45,8]},likes:['te','flores']},
 {id:'taro',name:'Taro',role:'Pescador del muelle',look:{hair:'corto',hairColor:'#5a524c',eyes:'#333',skin:'#d6a078',outfit:'casual',outfitColor:'#3c5c78',acc:'bandana'},sched:{manana:['town',51,77],tarde:['town',51,77],noche:['ramen',9,4],finde:['town',51,77]},likes:['onigiri','cafe']},
 {id:'mochi',name:'Mochi',role:'Gato del barrio',cat:1,friend:1,look:{cat:1,fur:'#f4a852'},sched:{manana:['town',13,22],tarde:['town',28,45],noche:['town',19,35],finde:['town',49,53]},likes:['onigiri','leche']}
];
const NPC_BY_ID={};NPCS.forEach(n=>NPC_BY_ID[n.id]=n);

// ---------- Tienda / Objetos (incluyendo regalos de Boutique Moda Hana) ----------
const ITEMS={
 onigiri:{n:'🍙 Onigiri de salmón',d:'Clásico de konbini (+25 energía)',p:150,e:25},
 melonpan:{n:'🥐 Melonpan',d:'Crujiente y dulce (+30 energía). ¡Favorito de Aiko!',p:180,e:30},
 leche:{n:'🥛 Leche de fresa',d:'Fresquita (+20 energía)',p:140,e:20},
 te:{n:'🍵 Té verde',d:'Relajante (+20 energía)',p:130,e:20},
 cafe:{n:'☕ Café con leche',d:'Despierta el alma (+30 energía)',p:220,e:30},
 energetica:{n:'⚡ Bebida energética',d:'Subidón (+45 energía)',p:280,e:45},
 yakisoba:{n:'🍝 Pan de yakisoba',d:'El tesoro de la cafetería (+40 energía)',p:260,e:40},
 chocolate:{n:'🍫 Bombones',d:'Un detalle dulce para regalar (+15 energía)',p:350,e:15},
 manga:{n:'📖 Tomo de manga',d:'¡Último número! Gran regalo o lectura (+estudio)',p:480,e:0},
 novela:{n:'📚 Novela juvenil',d:'Bestseller de Hoshi Books (+2 estudio al leerla)',p:520,e:0},
 flores:{n:'💐 Flores de cerezo',d:'Ramo fresco. A casi todo el mundo le encanta.',p:420,e:0},
 tarta:{n:'🍰 Tarta de fresa',d:'Especialidad de Brisa Marina (+55 energía)',p:450,e:55},
 peluche:{n:'🧸 Peluche sakura',d:'Premio de la máquina de gancho. Regalo ideal.',p:500,e:0},
 collar:{n:'📿 Collar estrella',d:'Joya delicada de Moda Hana. ¡Enamora al instante!',p:850,e:0},
 perfume:{n:'🌸 Perfume sakura',d:'Aroma floral de Boutique Hana. Regalo muy especial.',p:780,e:0},
 ramo:{n:'🌹 Ramo romántico',d:'Rosas y flores de cerezo para alguien especial.',p:650,e:0},
 crepe:{n:'🍓 Crepe de fresa y nata',d:'Recién hecho en Plaza Central (+45 energía)',p:320,e:45}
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
 {id:'normal',w:4,txt:'Hace un día luminoso y precioso en Sakuragaoka. ☀'},
 {id:'sakura',w:3,txt:'¡Lluvia de pétalos de cerezo! Toda la ciudad huele a primavera. 🌸'},
 {id:'lluvia',w:2,txt:'Hoy llueve suavemente sobre la ciudad y la playa. ☔'},
 {id:'carta',w:1,school:1,txt:'Tienes un presentimiento extraño... Quizá deberías mirar tu taquilla.'},
 {id:'examen',w:1,school:1,txt:'Rumor: hoy Tanaka pone EXAMEN SORPRESA. (Ya no es sorpresa.)'},
 {id:'oferta',w:1,txt:'¡La konbini tiene todo al 50%! 🏷'}
];
const WEEK=['Lunes','Martes','Miércoles','Jueves','Viernes','Sábado','Domingo'];
const FORTUNES=[
 ['大吉 Gran fortuna','¡Hoy el amor y la suerte están de tu lado!',2],
 ['吉 Buena suerte','Un encuentro especial te espera en el Distrito Urbano o la playa.',1],
 ['中吉 Suerte media','Estudia un poco y el examen será tuyo.',1],
 ['末吉 Suerte futura','Tu suerte llegará... más tarde. Paciencia.',0],
 ['凶 Mala suerte','Cuidado con las cáscaras de plátano. Y con Tanaka.',0]
];
