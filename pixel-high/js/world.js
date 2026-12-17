'use strict';
// ===== Mundo: ciudad, interiores, NPCs, diálogos =====
const SOLID_CH='#wXhSKPYTLCAZVdQkfopMHRFB';
const MAPS={};
function interior(id,name,rows,floor,wall,dark){
  const m={id,name,rows,w:rows[0].length,h:rows.length,floor,wall,outdoor:false,dark:!!dark};
  m.ch=(x,y)=>(x<0||y<0||x>=m.w||y>=m.h)?'#':m.rows[y][x];
  m.solid=(x,y)=>SOLID_CH.indexOf(m.ch(x,y))>=0;
  MAPS[id]=m;return m;
}
interior('bedroom','Tu habitación',[
"##w####w##",
"#SKPY...B#",
"#.......B#",
"#..cccc..#",
"#..cccc..#",
"#p......U#",
"##########"],'wood','#bcd4ee');
interior('kitchen','Casa · Cocina y salón',[
"####w##w####",
"#foo..Y...U#",
"#..........#",
"#..TT..cc..#",
"#..TT..cc..#",
"#p........p#",
"#####D######"],'wood','#f3e2c0');
interior('entrance','Instituto · Entrada (taquillas)',[
"######DD######",
"#............#",
"#.LLLL..LLLL.#",
"#............#",
"#.LLLL..LLLL.#",
"#p..........p#",
"######DD######"],'tile','#e8efe6');
interior('hallway','Instituto · Pasillo 2º piso',[
"#w##D###w###D###w#U#",
"#..................#",
"#..................#",
"#.........V........#",
"#p.................D",
"#########DD#########"],'wood','#e8efe6');
interior('classroom','Instituto · Clase 2-B',[
"##w##w##w##w##",
"#.XXXXXX.....#",
"#.....k......#",
"#.d.d.d.d.d..#",
"#............#",
"#.d.d.d.d.d..#",
"#............#",
"#.d.d.d.d.Q..#",
"#p...........#",
"######D#######"],'wood','#f1efe0');
interior('cafeteria','Instituto · Cafetería',[
"####w##w####",
"#CCCC......#",
"#..........#",
"#.TT..TT...#",
"#.TT..TT...#",
"#..........#",
"#p........p#",
"#####DD#####"],'tile','#ffe6c8');
interior('gym','Instituto · Gimnasio (club de baloncesto)',[
"######h#######",
"#gggggggggggg#",
"#gggggggggggg#",
"#gggggggggggg#",
"Dgggggggggggg#",
"#gggggggggggg#",
"#gggggggggggg#",
"##############"],'gym','#d8c8a8');
interior('rooftop','Instituto · Azotea',[
"FFFFFFFFFFFF",
"FrrrrrrrrrrF",
"FrHHrrrrHHrF",
"FrrrrrrrrrrF",
"FrrrrrrrrrrF",
"FrrrrrrrrrrF",
"FrrrrrrrrrrF",
"FFFFFUFFFFFF"],'roof','#cfd8e0');
MAPS.rooftop.outdoor=true;
interior('konbini','Konbini 7-Sakura',[
"####w##w####",
"#SSSS....ff#",
"#.....CC...#",
"#..........#",
"#.SS..SS...#",
"#.SS..SS..V#",
"#..........#",
"#####DD#####"],'tile','#f6f6ee');
interior('ramen','Ramen Goro',[
"####w##w####",
"#oo.....f..#",
"#RRRRRRRR..#",
"#ssssssss..#",
"#..........#",
"#p.TT..TT.p#",
"#####DD#####"],'wood','#e8c89a');
interior('arcade','Recreativos Neon',[
"############",
"#AAZA..AAAA#",
"#..........#",
"#..........#",
"#.AA....AA.#",
"#..........#",
"#p........p#",
"#####DD#####"],'carpet','#3a2a5a',true);
interior('station','Estación Sakuragaoka',[
"##w###w###w###",
"#MM.......HHH#",
"#............#",
"#.HHH...HHH..#",
"#............#",
"#p..........p#",
"######DD######"],'plaza','#dfe6ee');

// ---- Ciudad ----
(function buildTown(){
  const W=40,H=36,g=new Array(W*H).fill('grass');
  const set=(x,y,t)=>{if(x>=0&&y>=0&&x<W&&y<H)g[y*W+x]=t;};
  const rect=(x,y,w,h,t)=>{for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)set(i,j,t);};
  for(let i=0;i<70;i++)set(Math.floor(hash(i,1,11)*W),Math.floor(hash(1,i,12)*31),'flower');
  rect(0,15,40,1,'path');rect(0,18,40,1,'path');rect(18,0,1,32,'path');rect(21,0,1,32,'path');
  rect(0,16,40,1,'roadH');rect(0,17,40,1,'road');rect(19,0,1,32,'roadV');rect(20,0,1,32,'road');rect(19,16,2,2,'road');
  rect(6,11,1,4,'path');rect(12,10,1,5,'path');rect(12,5,1,1,'path');rect(5,5,1,1,'path');rect(1,5,17,1,'path');rect(15,13,1,2,'path');
  rect(23,10,15,5,'dirt');
  rect(0,23,18,1,'path');rect(22,23,9,1,'path');
  rect(29,23,11,4,'plaza');rect(29,27,11,1,'platform');rect(22,28,18,2,'rail');
  rect(9,24,1,7,'path');rect(2,28,14,1,'path');rect(4,25,4,2,'water');
  rect(0,31,40,1,'sand');rect(0,32,40,2,'water');rect(0,34,40,2,'sand');rect(18,32,4,2,'bridge');rect(19,31,2,1,'road');
  const buildings=[
    {id:'home',type:'house',x:3,y:6,w:6,h:5,name:'Tu casa',roof:'#8c4a4a',wall:'#d8cbb4',cur:'#c8a070',cur2:'#5a7ab0'},
    {id:'n1',type:'house',x:10,y:6,w:5,h:4,name:'Casa de los Sato',roof:'#4a5e7a',wall:'#cfc4b0',cur:'#a8b0c0'},
    {id:'n2',type:'house',x:10,y:1,w:5,h:4,name:'Casa de los Mori',roof:'#4f6a4a',wall:'#d4c8b8',cur:'#d8b868'},
    {id:'n3',type:'house',x:3,y:1,w:5,h:4,name:'Casa de la abuela Fumi',roof:'#6a4a6e',wall:'#d8cab8',cur:'#b8505a'},
    {id:'school',type:'school',x:24,y:2,w:13,h:8,name:'Instituto Sakuragaoka'},
    {id:'shrine',type:'shrine',x:13,y:10,w:4,h:3,name:'Santuario Inari',nodoor:true},
    {id:'konbini',type:'konbini',x:2,y:19,w:6,h:4,name:'Konbini 7-Sakura'},
    {id:'ramen',type:'ramen',x:9,y:19,w:6,h:4,name:'Ramen Goro'},
    {id:'arcade',type:'arcade',x:23,y:19,w:6,h:4,name:'Recreativos Neon'},
    {id:'station',type:'station',x:31,y:19,w:8,h:4,name:'Estación'}
  ];
  buildings.forEach(b=>b.door={x:b.x+Math.floor(b.w/2),y:b.y+b.h-1});
  const props=[];const add=(t,x,y,o)=>props.push(Object.assign({t,x,y,v:props.length},o||{}));
  [[23,11],[37,11],[23,14],[37,14],[2,25],[13,25],[15,27],[2,30],[12,30],[16,30],[1,9],[16,7],[16,2],[1,27],[6,29]].forEach(p=>add('sakura',p[0],p[1]));
  [[0,0],[0,2],[0,4],[0,6],[0,11],[0,13],[39,0],[39,2],[39,4],[39,6],[39,8],[39,10],[39,12],[22,2],[22,5],[22,8],[23,25],[25,26],[27,24],[17,11],[30,30],[34,30],[38,30],[24,34],[36,34]].forEach(p=>add('tree',p[0],p[1]));
  [[1,13],[8,13],[2,21],[16,21],[28,30],[32,30],[0,20]].forEach(p=>add('bush',p[0],p[1]));
  [[2,14],[10,14],[17,14],[22,14],[38,14],[8,19],[16,19],[29,19],[8,30],[24,30],[17,30]].forEach(p=>add('lamp',p[0],p[1]));
  add('bench',11,26,{say:'bench'});add('bench',5,29,{say:'bench'});add('bench',13,29,{say:'bench'});
  add('vending',15,19,{say:'vending'});add('vending',37,10,{say:'vending'});
  add('mailbox',2,10,{say:'mailbox'});
  add('sign',29,11,{say:'Instituto Sakuragaoka — "¡Estudia, suda y sonríe!"'});
  add('sign',10,24,{say:'Parque Sakura. Prohibido dar de comer a las palomas. (Al gato sí.)'});
  add('sign',17,31,{say:'Río Hoshikawa. Dicen que si ves una estrella fugaz aquí, se cumple tu deseo.'});
  add('sign',30,23,{say:'Andén 1 · Tren a la Gran Ciudad. Próxima salida: cuando el desarrollador quiera.'});
  add('umbrella',6,35,{say:'Una sombrilla de playa. Alguien ha escrito "RYUJI ESTUVO AQUÍ".'});add('umbrella',30,34,{say:'Una sombrilla. Bajo ella hay un cangrejo con gafas de sol. Respeto.'});
  add('torii',14,14,{say:'shrine',noSolid:true});
  const solid=new Uint8Array(W*H);
  g.forEach((t,i)=>{if(t==='water'||t==='rail')solid[i]=1;});
  buildings.forEach(b=>{for(let j=b.y;j<b.y+b.h;j++)for(let i=b.x;i<b.x+b.w;i++)solid[j*W+i]=1;if(!b.nodoor&&['home','school','konbini','ramen','arcade','station'].includes(b.id))solid[b.door.y*W+b.door.x]=0;});
  props.forEach(p=>{if(!p.noSolid)solid[p.y*W+p.x]=1;});
  solid[14*W+14]=1;solid[14*W+16]=1;
  const m={id:'town',name:'Sakuragaoka',w:W,h:H,ground:g,buildings,props,outdoor:true,solidArr:solid};
  m.ch=()=>'';
  m.solid=(x,y)=>(x<0||y<0||x>=W||y>=H)?true:!!solid[y*W+x];
  m.tile=(x,y)=>g[y*W+x];
  MAPS.town=m;
})();

// ---- Puertas / warps ---- [mapa,x,y] -> [destino,x,y,dir]
const WARPS={};
function warp(m,x,y,to,tx,ty,dir,cond){WARPS[m+','+x+','+y]={to,x:tx,y:ty,dir:dir==null?0:dir,cond};}
warp('town',6,10,'kitchen',5,5,1);warp('kitchen',5,6,'town',6,11,0);
warp('kitchen',10,1,'bedroom',7,5,2);warp('bedroom',8,5,'kitchen',10,2,0);
warp('town',30,9,'entrance',6,5,1,'school');warp('entrance',6,6,'town',30,10,0);warp('entrance',7,6,'town',30,10,0);
warp('entrance',6,0,'hallway',9,4,1);warp('entrance',7,0,'hallway',10,4,1);warp('hallway',9,5,'entrance',6,1,0);warp('hallway',10,5,'entrance',7,1,0);
warp('hallway',4,0,'classroom',6,8,1);warp('classroom',6,9,'hallway',4,1,0);
warp('hallway',12,0,'cafeteria',5,6,1);warp('cafeteria',5,7,'hallway',12,1,0);warp('cafeteria',6,7,'hallway',12,1,0);
warp('hallway',18,0,'rooftop',5,6,1);warp('rooftop',5,7,'hallway',18,1,0);
warp('hallway',19,4,'gym',1,4,3);warp('gym',0,4,'hallway',18,4,2);
warp('town',5,22,'konbini',5,6,1);warp('konbini',5,7,'town',5,23,0);warp('konbini',6,7,'town',5,23,0);
warp('town',12,22,'ramen',5,5,1,'ramen');warp('ramen',5,6,'town',12,23,0);warp('ramen',6,6,'town',12,23,0);
warp('town',26,22,'arcade',5,6,1,'arcade');warp('arcade',5,7,'town',26,23,0);warp('arcade',6,7,'town',26,23,0);
warp('town',35,22,'station',6,5,1);warp('station',6,6,'town',35,23,0);warp('station',7,6,'town',35,23,0);

// ---- NPCs ----
const NPCS=[
 {id:'mama',name:'Mamá',role:'Tu madre',look:{female:1,hair:'bun',hairColor:'#4a2e22',eyes:'#3a2a20',skin:'#f8d0b0',outfit:'apron',outfitColor:'#e98aa0',acc:'none'},sched:{manana:['kitchen',3,2],tarde:['kitchen',3,2],noche:['kitchen',3,2],finde:['kitchen',3,2]},likes:['leche','chocolate']},
 {id:'hina',name:'Hina',role:'Hermana pequeña',friend:1,look:{female:1,hair:'twin',hairColor:'#6a3a28',eyes:'#d6455b',skin:'#ffe3cf',outfit:'sailor',outfitColor:'#2a3050',acc:'none'},sched:{manana:['kitchen',8,2],tarde:['town',8,27],noche:['kitchen',8,4],finde:['town',8,27]},likes:['melonpan','peluche']},
 {id:'kenta',name:'Kenta',role:'Mejor amigo',friend:1,look:{hair:'pinchos',hairColor:'#d86a2a',eyes:'#3a2a20',skin:'#f0c49c',outfit:'gakuran',outfitColor:'#1f2440',acc:'tirita'},sched:{manana:['town',28,13],clases:['classroom',9,6],almuerzo:['cafeteria',8,3],clubes:['gym',9,3],tarde:['arcade',4,2],finde:['arcade',4,2]},likes:['manga','yakisoba']},
 {id:'aiko',name:'Aiko',role:'Compañera tsundere',friend:1,look:{female:1,hair:'ponyf',hairColor:'#d6455b',eyes:'#e0a020',skin:'#ffe3cf',outfit:'sailor',outfitColor:'#2a3050',acc:'none'},sched:{manana:['town',25,15],clases:['classroom',3,4],almuerzo:['rooftop',8,3],tarde:['konbini',4,3],finde:['town',13,24]},likes:['chocolate','peluche']},
 {id:'tanaka',name:'Prof. Tanaka',role:'Profesor estricto',friend:1,look:{hair:'liso',hairColor:'#3a3a3a',eyes:'#2a2a2a',skin:'#e8b48c',outfit:'suit',outfitColor:'#4a4f5a',acc:'gafas'},sched:{clases:['classroom',8,2],almuerzo:['hallway',15,2],clubes:['hallway',15,2],tarde:['ramen',8,3],noche:['ramen',8,3]},likes:['te']},
 {id:'yui',name:'Yui-senpai',role:'Senpai · Presidenta del consejo',friend:1,look:{female:1,hair:'long',hairColor:'#2b2233',eyes:'#9b59d6',skin:'#ffe3cf',outfit:'sailor',outfitColor:'#2a3050',acc:'none'},sched:{manana:['entrance',3,3],almuerzo:['cafeteria',4,5],clubes:['gym',6,2],tarde:['town',11,29],noche:['station',8,4],finde:['station',8,4]},likes:['te','melonpan']},
 {id:'ryuji',name:'Ryuji',role:'El delincuente',friend:1,look:{hair:'pinchos',hairColor:'#f2d16b',eyes:'#d6455b',skin:'#e8b48c',outfit:'yankii',outfitColor:'#3a3a3a',acc:'cinta'},sched:{clases:['rooftop',3,5],almuerzo:['rooftop',3,5],clubes:['rooftop',3,5],tarde:['arcade',9,6],noche:['town',12,34],finde:['town',12,34]},likes:['onigiri']},
 {id:'fumi',name:'Abuela Fumi',role:'Vecina',friend:1,look:{female:1,hair:'bun',hairColor:'#d8d8e0',eyes:'#3a2a20',skin:'#f0c8a8',outfit:'apron',outfitColor:'#5a8a6a',acc:'none'},sched:{manana:['town',7,5],tarde:['town',7,5],finde:['town',7,5]},likes:['te']},
 {id:'clerk',name:'Sr. Yamada',role:'Konbini',look:{hair:'liso',hairColor:'#2b2233',eyes:'#3a2a20',skin:'#f8d0b0',outfit:'shop',outfitColor:'#2fae6b',acc:'none'},sched:{all:['konbini',6,1]}},
 {id:'goro',name:'Maestro Goro',role:'Ramen Goro',look:{hair:'rapado',hairColor:'#3a3a3a',eyes:'#2a2a2a',skin:'#c98e62',outfit:'apron',outfitColor:'#3a3a3a',acc:'cinta'},sched:{all:['ramen',4,1]}},
 {id:'jefe',name:'Jefe de estación',role:'Estación',look:{hair:'liso',hairColor:'#8a8a8a',eyes:'#2a2a2a',skin:'#e8b48c',outfit:'suit',outfitColor:'#2c3e70',acc:'gorra'},sched:{all:['station',4,2]}},
 {id:'neko',name:'Mochi',role:'Gato del parque',friend:1,cat:1,sched:{all:['town',14,29]},likes:['onigiri','leche']}
];
const NPC_BY_ID={};NPCS.forEach(n=>NPC_BY_ID[n.id]=n);

const LINES={
 mama:{manana:['¡Buenos días, {name}! El desayuno está en la mesa.','¡No llegues tarde! Las clases empiezan a las 8:30.','¿Llevas el pañuelo? ¿Y los deberes? ¿Y la dignidad?'],tarde:['¿Qué tal el insti? ¿Ya tienes novia? ...Es broma. ¿O no?','Si vas a la konbini, tráeme leche, ¿vale?'],noche:['Es tarde, cariño. Duerme, que mañana hay clase.','Tu hermana se ha comido tu pudin. Yo no he visto nada.'],finde:['¡Fin de semana! Sal a que te dé el sol, que pareces un vampiro.']},
 hina:{any:['¡Onii-chan! ¿Me compras un melon pan? ¿Porfa, porfa, porfaaa?','Onii-chan, tienes el pelo como un nido de pájaros.','Hoy he aprendido a hacer grullas de papel. ¡Mira! ...Ah, se ha roto.','Si me das tu postre, no le cuento a mamá lo del jarrón.'],high:['¡Onii-chan es el mejor hermano del mundo! (No se lo digas a nadie.)']},
 kenta:{any:['¡Eeeh, {name}! ¿Luego a los recreativos? ¡Hoy te gano seguro!','He soñado que era el prota de un anime... y luego me desperté en clase de mates.','Dicen que si te confiesas bajo el cerezo grande del parque, funciona seguro. ¡Es ciencia!','¿Has visto a Aiko? Hoy ha mirado hacia aquí dos veces. DOS.'],clases:['Psst... ¿has hecho los deberes? ...Yo tampoco. Somos hermanos de sangre.'],almuerzo:['¡El yakisoba-pan vuela! Hay que ser rápido como un ninja.'],clubes:['¡Vamos, {name}! ¡El club de baloncesto necesita tu energía de protagonista!'],high:['Oye... gracias por estar siempre ahí, tío. ¡Pero que no se vuelva raro!']},
 aiko:{any:['¿Q-qué miras? ¡No es como si quisiera hablar contigo!','Hmph. Apártate, que me tapas la luz.','¡B-baka! ¡No te he esperado a la salida ni nada parecido!','Tienes el cuello de la camisa torcido. ...¡N-no me fijo en ti, es que me molesta!'],high:['N-no te hagas ilusiones... pero te he guardado sitio en la azotea.','...Gracias por lo de ayer. ¡P-pero ni se te ocurra contárselo a nadie!']},
 tanaka:{any:['{name}. Siéntate derecho. La postura es el 50% del conocimiento.','En mis tiempos íbamos al instituto andando. Cuesta arriba. En las dos direcciones.','El examen del viernes no será difícil. Será... educativo.'],tarde:['...Ni una palabra de esto en clase. Un profesor también necesita su ramen.'],noche:['¿Otra vez tú? Pide el especial. Y luego, a estudiar.'],high:['Has mejorado mucho, {name}. No se lo digas a los demás, pero eres de mis favoritos.']},
 yui:{any:['Ara, ¿eres de segundo? Si necesitas algo, pídeselo a tu senpai.','El club de baloncesto busca miembros. ¡Ven al gimnasio después de clase!','Como presidenta del consejo debo decírtelo: llevas la corbata torcida. ♪'],clubes:['¡Concéntrate! Mira el aro, respira, y lanza con el corazón.'],noche:['Espero el último tren. Me gusta ver las luces de la ciudad desde el andén.'],high:['¿Sabes? Me alegra que me hayas notado, kouhai.']},
 ryuji:{any:['¿Qué miras, novato? Esta azotea es MI territorio.','Tsk. Ni se te ocurra decirle a Tanaka que estoy aquí.','...¿Tienes algo de comer? N-no es para mí. Es para un gatito del parque.'],noche:['El río de noche... es lo único que me calma. No se lo cuentes a nadie.'],high:['Eh, novato. Si alguien te molesta, me lo dices. ¿Estamos?','Te he guardado el mejor sitio de la azotea. No es un favor. Es... respeto.']},
 fumi:{any:['Ay, {name}, cómo has crecido. ¡La última vez eras así de pequeñito!','En mis tiempos los chicos escribían cartas de amor a mano. ¡Atrévete!','Los cerezos sólo florecen unos días. Igual que la juventud. ¡Aprovéchala!']},
 jefe:{any:['El tren a la Gran Ciudad sale... próximamente. Muy próximamente. Algún día.','Hace 30 años que no llega tarde ni un tren. Yo tampoco he faltado ni un día. Mi mujer está preocupada.']},
 neko:{any:['¡Miau! (Mochi te mira fijamente. Exige tributo.)','Mrrrr... (Mochi se frota contra tu pierna.)','¡Miau! (Mochi persigue un pétalo de sakura. Falla. Finge que no ha pasado nada.)']}
};
const ITEMS={
 onigiri:{n:'Onigiri',p:120,e:15,d:'Bola de arroz con atún. +15 energía'},
 melonpan:{n:'Melon pan',p:150,e:20,d:'Bollo dulce crujiente. +20 energía'},
 te:{n:'Té verde',p:100,e:10,d:'Botella de té. +10 energía'},
 leche:{n:'Leche de fresa',p:130,e:10,d:'Rosa y deliciosa. +10 energía'},
 chocolate:{n:'Chocolate',p:250,e:10,d:'Perfecto para regalar. +10 energía'},
 manga:{n:'Revista manga',p:300,e:0,d:'Léela para +1 Encanto (frases molonas)'},
 yakisoba:{n:'Yakisoba-pan',p:200,e:25,d:'El rey de la cafetería. +25 energía'},
 peluche:{n:'Peluche de gato',p:0,e:0,d:'Premio de la máquina de gancho. ¡Regálalo!'}
};
const QUIZ=[
 ['¿Cuánto es 7 × 8?',['54','56','64'],1],['¿Cuál es la capital de Japón?',['Kioto','Osaka','Tokio'],2],
 ['¿Qué significa "arigatō"?',['Gracias','Hola','Adiós'],0],['H₂O es...',['Sal','Agua','Oxígeno'],1],
 ['¿Cuántos lados tiene un hexágono?',['5','6','8'],1],['¿Quién pintó la Mona Lisa?',['Da Vinci','Picasso','Goya'],0],
 ['¿El planeta más grande del sistema solar?',['Saturno','Júpiter','Neptuno'],1],['"Senpai" se refiere a...',['Un alumno mayor','Un profesor','Un plato de arroz'],0],
 ['¿Cuánto es 15 + 27?',['42','41','32'],0],['¿Qué flor simboliza la primavera en Japón?',['Tulipán','Sakura','Girasol'],1],
 ['¿Raíz cuadrada de 81?',['8','9','7'],1],['¿En qué continente está Egipto?',['Asia','África','Europa'],1],
 ['¿Qué gas absorben las plantas?',['CO₂','Helio','Neón'],0],['"Neko" en japonés significa...',['Perro','Gato','Pez'],1],
 ['¿Cuántos minutos son hora y media?',['90','80','100'],0],['¿Quién escribió el Quijote?',['Lorca','Cervantes','Quevedo'],1],
 ['¿Cuánto es 12 × 12?',['124','144','142'],1],['¿Qué océano baña Japón por el este?',['Atlántico','Índico','Pacífico'],2]
];
const DAY_EVENTS=[
 {id:'sol',w:4,txt:'Hace un día precioso. ☀'},
 {id:'lluvia',w:2,txt:'Está lloviendo a cántaros. ☔ Hoy la ciudad huele a tierra mojada.'},
 {id:'sakura',w:2,txt:'¡Los cerezos están en plena floración! Lluvia de pétalos 🌸'},
 {id:'carta',w:1,school:1,txt:'Tienes un presentimiento extraño... Quizá deberías mirar tu taquilla.'},
 {id:'examen',w:1,school:1,txt:'Rumor: hoy Tanaka pone EXAMEN SORPRESA. (Ya no es sorpresa.)'},
 {id:'oferta',w:1,txt:'¡La konbini tiene todo al 50%! 🏷'}
];
const WEEK=['Lunes','Martes','Miércoles','Jueves','Viernes','Sábado','Domingo'];
const FORTUNES=[
 ['大吉 Gran fortuna','¡Hoy todo te saldrá bien! Hasta el pelo.',2],['吉 Buena suerte','Un encuentro especial te espera cerca del agua.',1],
 ['中吉 Suerte media','Estudia un poco y el examen será tuyo.',1],['末吉 Suerte futura','Tu suerte llegará... más tarde. Paciencia.',0],
 ['凶 Mala suerte','Cuidado con las cáscaras de plátano. Y con Tanaka.',0]
];

// ---- Decorado extra v2: postes eléctricos, bicis, papeleras... ----
const POLE_CHAINS=[[[2,2],[2,7],[4,14],[11,14],[25,14],[35,14]],[[8,24],[16,24],[22,24],[28,25]]];
(function(){const m=MAPS.town;const add=(t,x,y,o)=>{const p=Object.assign({t,x,y,v:m.props.length},o||{});m.props.push(p);if(!p.noSolid)m.solidArr[y*m.w+x]=1;};
  POLE_CHAINS.forEach(ch=>ch.forEach(([x,y])=>add('pole',x,y)));
  [[8,22],[24,12],[25,12],[36,24],[37,24]].forEach(([x,y])=>add('bike',x,y,{say:'Una bici de paseo con cesta. Alguien le ha puesto una pegatina de un gato.'}));
  add('trash',1,22,{say:'Papeleras: "Combustible" y "Reciclable". En Japón se separa todo. Todo.'});
  add('planter',4,11);add('planter',8,11);
  add('mirror',17,13,{say:'Un espejo de tráfico. Te ves deformado. Sigues siendo guapo.'});
  add('lantern',13,13,{say:'Un farol de piedra cubierto de musgo. Huele a lluvia antigua.'});add('lantern',16,13,{say:'Un farol de piedra cubierto de musgo. Huele a lluvia antigua.'});
  add('capsule',29,21,{say:'Máquinas de cápsulas gashapon. Hoy toca... un llavero de onigiri con cara triste.'});add('capsule',30,21,{say:'Gashapon de "Gatos en cajas". Están todos agotados menos el gato sin caja.'});
})();
