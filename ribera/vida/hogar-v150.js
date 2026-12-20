'use strict';
const interiores={
 casa:['Salón','afueras','#cf825f','#247977',[['cocina','Comedor'],['piso','Subir'],['afueras','Calle']]],
 cocina:['Cocina y comedor','casa','#ebb069','#368279',[['casa','Salón'],['aseo','Baño']]],
 aseo:['Baño','cocina','#9dbab0','#267580',[['cocina','Comedor']]],
 piso:['Planta alta','casa','#dd9968','#763f56',[['zen','Zen'],['nara','Nara'],['mara','Mara'],['casa','Bajar']]],
 zen:['Cuarto de Zen','piso','#637295','#233b62',[['piso','Pasillo']]],
 nara:['Cuarto de Nara','piso','#c87386','#713d62',[['piso','Pasillo']]],
 mara:['Cuarto de Mara','piso','#87a58d','#325953',[['piso','Pasillo']]],
 mika:['Mika 24/7','centro','#97b4c6','#30607d',[]],
 biblioteca:['Biblioteca','instituto','#bc7a4c','#663f3c',[]],
 club:['Club de música','instituto','#785780','#30294c',[]],
 cafe:['Cafetería','centro','#be7252','#583341',[]],
 horno:['Panadería','afueras','#e99a61','#843c36',[]],
 farol:['Interior del faro','playa','#88a196','#284a5e',[]],
 arcade:['Arcade Neón','centro','#574176','#201b47',[]]
};
function rootZone(z){
 if(['aula','vestibulo','comedor','gym','radio'].includes(z))return 'instituto';
 if(z==='cine')return 'centro';
 return interiores[z]?rootZone(interiores[z][1]):z
}
const Arte=(()=>{
const {rect:r,box:b,dot:d,glow:l,sheet,text:t,rng}=Tinta;
const i='#21182c',f='#ffedbd',g='#ffbe56',w='#803e39',p='#f46766',u='#48ccc7',n='#233557';
function plant(x,y){
 b(x-10,y-17,21,18,'#b95740');r(x-12,y-17,25,5,'#ffb070');
 for(let j=0;j<20;j++){let a=x+rng(29)-14,v=y-rng(21)-20;d(a,v,5,'#224447');d(a,v-2,4,j%2?'#579665':'#358267');r(a-1,v-5,2,2,'#b1ce73')}
}
function windowArt(x,y,W,H,sea=false){
 b(x,y,W,H,i);for(let j=3;j<H-3;j++)r(x+3,y+j,W-6,1,j<H*.29?'#9076a3':j<H*.49?'#e98a8c':j<H*.73?'#ffbf77':'#508197');
 d(x+Math.floor(W*.7),y+Math.floor(H*.54),12,f);
 for(let j=5;j<W-5;j+=3){let a=sea?12+rng(4):18+rng(8)+Math.floor(Math.sin(j*.13)*8);r(x+j,y+H-a,3,a-2,sea?'#387689':'#454465')}
 for(let a of [.33,.66])r(x+W*a,y,3,H,i);
 r(x,y+H*.36,W,3,i);b(x-5,y+H-1,W+10,7,'#ad6245');
 for(let j=0;j<5;j++)for(let a of [x-4,x+W-15])r(a+4*j,y-6,4,H+6,j%2?'#894153':'#a34c5b')
}
function stock(x,y,W,mode){
 b(x,y,W,132,mode==='mika'?'#345776':'#542e37');
 for(let j=0;j<4;j++){let v=y+j*32+29;for(let a=x+5;a<x+W-12;a+=mode==='horno'?20:9){
  let h=mode==='biblioteca'?18+rng(7):11+rng(8),q=[p,g,u,'#745688',f,'#5293a2'][rng(6)];
  if(mode==='horno'){d(a+6,v-7,8,'#bc5c32');d(a+6,v-9,7,'#ffb84f');r(a+3,v-14,4,2,f)}
  else{r(a,v-h,7,h,q);r(a+1,v-h+2,2,h-4,'#fff5c144');r(a,v-6,7,2,f);if(mode!=='biblioteca')r(a+1,v-h-3,5,3,i)}
 }r(x+1,v,W-2,5,'#331f33');r(x+1,v,W-2,2,'#eba765')}
}
function wall(z,side){
 const [title,,bg,edge,links]=interiores[z],W=side?398:834;
 return sheet(W,255,()=>{
  r(0,0,W,255,bg);
  for(let x=0;x<W;x+=12)r(x,44,2,175,'#41254418');
  if(['mika','cocina','aseo'].includes(z))for(let j=42;j<255;j+=17)for(let x=0;x<W;x+=22)r(x,j,21,16,'#fffde62b');
  r(0,188,W,67,edge);for(let x=0;x<W;x+=11)r(x,190,2,63,'#18123333');
  for(let y of [41,54,187,242]){r(0,y,W,12,i);r(0,y+1,W,7,edge);r(0,y+1,W,2,'#ffc980')}
  for(let x=0;x<W;x+=137){r(x,56,8,194,edge);r(x+1,60,2,181,'#ffcf9444')}
  for(let j=0;j<(side?3:6);j++){
   let x=j*137+20;
   if(z==='biblioteca'||z==='mika'||z==='horno'){stock(x,95,108,z);continue}
   if(z==='cocina'&&(side||j<3)){
    for(let k=0;k<2;k++){b(x+k*53,79,53,60,edge);b(x+5+k*53,85,43,47,'#669684');r(x+40+k*53,104,4,14,g)}
    b(x-5,182,117,64,edge);r(x-5,181,117,6,f);for(let k=0;k<3;k++)b(x+2+k*34,195,32,43,'#58867a');
    for(let k=0;k<4;k++){b(x+10+19*k,158+k*2,16,24-k*2,[p,g,f,u][k]);r(x+10+19*k,157+k*2,16,4,w)}
    continue
   }
   if(z==='club'||z==='arcade'){b(x,84,104,88,n);for(let k=0;k<16;k++)r(x+6+6*k,107+rng(21),4,31,[p,u,g][k%3]);l(x+54,134,60,u,.27);continue}
   if(z==='aseo'){
    b(x+9,92,87,72,edge);r(x+12,95,81,66,'#c7e9dc');
    if(j%2===0){r(x+15,102,76,5,i);for(let l=0;l<2;l++){b(x+20+l*36,101,29,53,l?p:u);r(x+22+l*36,145,25,4,f)}}
    else{r(x+13,151,78,6,w);for(let l=0;l<4;l++){b(x+18+17*l,125+l*3,13,26-l*3,[p,g,u,w][l]);r(x+20+l*17,122+l*3,9,3,i)}}
    continue
   }
   if(j%2===0&&z!=='aseo'){windowArt(x,87,104,91,z==='farol');continue}
   b(x+19,93,71,65,edge);r(x+23,97,63,57,f);r(x+29,103,51,44,z==='nara'?'#d88195':'#467f8a');d(x+62,117,9,g);
   for(let a=0;a<51;a++){let h=Math.floor(Math.sin(a*.12)*7)+14;r(x+29+a,147-h,1,h,n)}
   plant(x+56,243)
  }
  if(!side){
   if(['casa','zen','mara','nara'].includes(z)){r(268,68,295,119,bg);windowArt(287,79,256,99);l(425,136,135,'#ffb460',.24)}
   if(z==='nara'){for(let x=80;x<760;x+=12){let y=56+Math.floor(Math.abs(Math.sin(x*.024))*20);r(x,y,13,2,i);if(x%24===8){d(x,y+5,4,x%48===8?f:p);l(x,y,16,g)}}}
   if(z==='zen'){b(199,81,74,96,i);r(202,85,68,87,n);d(237,119,24,p);for(let j=0;j<7;j++)r(206,117+j*4,61,1+j*.35,n);t(236,156,'WAVE',f,15)}
   if(z==='aseo'){b(323,70,200,112,edge);r(331,79,184,94,'#9ccfd5');for(let j=0;j<90;j++)r(335+j,172-j,17,1,'#c6f3f5');r(332,181,180,5,edge)}
   if(z==='piso'){r(0,64,834,186,bg);r(0,187,834,62,edge)}
   if(!links.length||z==='casa'){b(318,59,199,26,i);t(418,73,z==='casa'?'FAMILIA  •  CASA 07':title.toUpperCase(),f,14)}
   for(let [a,label,x] of doors(z)){
    const X=x+417;
    if(a==='piso'&&z==='casa'||a==='casa'&&z==='piso'){
     b(X-60,68,120,187,'#242337');r(X-52,78,104,177,'#343044');r(X-52,78,104,13,'#1b192a');
     r(X-60,68,7,187,'#b77754');r(X+53,68,7,187,'#754a45');
    }else{
     b(X-45,90,90,165,w);b(X-39,97,78,156,'#b36042');b(X-32,106,64,74,'#713543');b(X-32,189,64,53,'#984637');r(X-27,111,54,64,edge);d(X+24,182,4,g)
    }
    b(X-45,67,90,23,i);t(X,79,label,f,13)
   }
  }
  for(let x=43;x<W;x+=247){r(x,48,2,30,i);d(x,84,6,f);for(let j=0;j<12;j++)r(x-8-j,70+j,16+j*2,1,edge);l(x,85,54,'#ffbe61',.5)}
  if(side)r(0,0,W,255,'#20123039')
 })
}
function doors(z){return interiores[z][4].map(([a,b],j,v)=>[a,b,({1:[-282],2:[-278,278],3:[-317,264,370],4:[-309,-103,103,309]})[v.length][j]])}
function floor(z){
 const [, ,bg,edge]=interiores[z],tiles=['aseo','cocina','mika','farol'].includes(z);
 return sheet(1408,832,()=>{
  for(let y=0;y<832;y+=tiles?28:15)for(let x=-80;x<1408;x+=tiles?28:89){
   let u=tiles?x:x+y%2*43;
   r(u,y,tiles?28:89,tiles?28:15,tiles?'#617684':'#552f3a');
   r(u,y,tiles?27:88,tiles?27:14,tiles?(rng(2)?'#adbbb6':'#b8c5bd'):['#aa5c40','#a15441','#b3694b'][rng(3)]);
   r(u+1,y+1,tiles?24:86,1,'#ffdb9266');r(u+6,y+5,16,1,'#fff3cd24')
  }
  if(!tiles&&['casa','zen','nara','mara'].includes(z)){b(493,427,422,243,edge);b(499,433,410,231,edge,'#f2b779');b(505,439,398,219,edge,'#ffc080');
   for(let x=511;x<900;x+=20)for(let y of [454,640])for(let j=-5;j<=5;j++)r(x-5+Math.abs(j),y+j,11-2*Math.abs(j),1,'#ffbf9688');
   for(let a=0;a<6.3;a+=.01)r(704+Math.round(93*Math.cos(a)),548+Math.round(58*Math.sin(a)),3,3,'#ffdb9677')}
 })
}
function item(k){
 return sheet(96,118,()=>{
  if(k==='sink')return;
  if(k.startsWith('bed')){
   const col={bedzen:'#4074a1',bednara:'#c54e71',bedmara:'#408578'}[k];
   b(5,36,86,82,w);b(10,41,76,45,'#ad5c40');b(4,64,88,45,'#ecdaba');
   for(let x of [11,49]){b(x,57,36,19,'#fff3c8');r(x+3,70,30,4,'#d7ad91')}
   b(4,77,88,32,col);r(6,79,84,4,f);r(6,99,84,4,'#17143755');
   for(let j=10;j<91;j+=12)r(j,83,2,16,'#ffffff3b')
  }else if(k==='plant')plant(46,117);
  else if(k==='pc'||k==='till'){
   for(let x of [10,78])b(x,87,7,31,w);
   b(6,75,84,17,'#b96245');r(7,76,82,5,g);b(24,36,48,34,n);r(27,39,42,27,'#398793');r(44,69,7,8,i);
   for(let j=0;j<5;j++)r(31,43+j*4,11+rng(20),2,j%2?u:f);b(27,80,40,6,n);l(49,50,45,u,.4)
  }else if(k==='fridge'||k==='closet'){
   b(16,6,66,112,k==='fridge'?'#c3d6c6':w);b(20,11,58,98,k==='fridge'?'#e3e3c9':'#b96346');
   if(k==='fridge'){r(20,48,59,3,n);b(39,23,20,19,f);d(47,24,3,p);r(53,16,11,12,u)}
   else r(48,11,2,98,w);for(let x of [23,70])r(x,55,4,21,n)
  }else if(k==='bath'){
   b(2,69,92,44,'#c5dad8');b(0,61,96,23,f);r(6,66,84,11,'#57bfc3');for(let x of [9,20,42,55,69])d(x,69,4,f);b(9,39,6,27,'#80a2bc');b(10,39,14,5,'#bce3ed');for(let x of [8,79])b(x,110,7,8,i)
  }else if(k==='wc'){b(24,44,47,37,f);r(28,48,14,3,u);b(32,86,31,32,'#d9d3bb');b(19,77,58,19,f);r(25,81,46,6,'#81acbb')}
  else if(k==='game'){b(17,7,62,110,n);b(20,11,56,14,p);t(48,18,'WAVE',f,10);b(23,29,50,39,'#49296a');d(48,47,11,p);for(let j=0;j<5;j++)r(30,48+j*3,36,1,n);b(11,70,74,14,'#75497f');d(30,68,5,p);r(56,73,11,3,u);r(22,86,52,4,u);l(48,46,39,p,.44)}
  else if(k==='speaker'){b(22,23,52,94,n);for(let y of [47,90]){d(48,y,20,i);d(48,y,14,'#46416f');d(48,y,7,u)}}
  else if(k==='bakery'||k==='shelf'||k==='books'){r(1,33,94,83,w);for(let j=0;j<3;j++){let y=52+j*27;for(let x=6;x<88;x+=11){if(k==='bakery'){d(x+1,y-7,6,g);r(x,y-10,3,2,f)}else{r(x,y-16,9,17,[p,u,g,f][rng(4)]);r(x,y-9,8,3,f)}}b(0,y,96,7,w);r(1,y+1,94,2,g)}}
 })
}
return {wall,floor,item,doors}
})();
function amueblar(s,add,who){
 for(let k of ['sink','plant','shelf','books','bakery','till','fridge','closet','pc','bedzen','bedmara','bednara','bath','wc','speaker','game'])s.props[k]=Arte.item(k);
 for(let [z,[title]] of Object.entries(interiores)){
  zonasTitulo[z]=title;puntos[z]=[0,117];
  let actions=Arte.doors(z).map(([to,label,x])=>({x,y:(z==='casa'&&to==='piso'||z==='piso'&&to==='casa')?-113:-157,k:'door',to,label}));
  if(!actions.length)actions.push({x:0,y:172,k:'exit',label:'Salir'});
  s.worlds[z]={blocks:[],things:[],actions,wall:Arte.wall(z,false),panel:Arte.wall(z,true)};lazySurface(s.worlds[z],()=>Arte.floor(z));
  const stair=actions.find(a=>a.k==='door'&&(z==='casa'&&a.to==='piso'||z==='piso'&&a.to==='casa'));if(stair)s.worlds[z].things.push({x:stair.x,y:stair.y,k:z==='casa'?'stairs':'stairsDown'});
 }
 for(let k of ['fence','mail','bear','guitar'])s.props[k]=detalle(k);
 for(let x of [-677,-580,-375,-183,-86,86,283,379,571,667])add('afueras',x,5,'fence');
 add('afueras',143,6,'mail','Buzón');add('zen',124,-64,'guitar','Guitarra');add('nara',-127,-66,'bear','Peluche');
 for(let [z,items] of Object.entries({
  casa:[[-202,-67,'couch','Sentarse'],[-190,21,'table','Merendar'],[181,-97,'radio','Receptor'],[311,51,'plant'],[-375,-76,'plant']],
  piso:[[0,-39,'couch','Sentarse'],[241,25,'plant'],[-247,25,'plant']],
  cocina:[[-380,-121,'fridge','Nevera'],[-147,-90,'table','Preparar'],[0,-6,'table','Comer'],[91,-6,'table','Comer'],[-44,35,'chair','Sentarse'],[113,35,'chair','Sentarse'],[316,-5,'plant']],
  aseo:[[189,-94,'bath','Bañera'],[-109,-97,'wc','Cisterna'],[0,-149,'sink','Lavarse']],
  farol:[[169,-55,'radio','Receptor'],[-134,-24,'camera','Observar'],[-266,-67,'books','Bitácora']],
  club:[[-220,-105,'speaker','Ensayar'],[220,-105,'speaker','Ensayar'],[0,-85,'pc','Mezclar'],[123,33,'couch','Sentarse'],[-138,34,'couch','Sentarse']],
  arcade:[[-164,-85,'game','Jugar'],[0,-85,'game','Jugar'],[164,-85,'game','Jugar'],[289,24,'speaker','Música'],[-289,24,'speaker','Música']],
  biblioteca:[[-239,-79,'books','Leer'],[240,-76,'books','Leer'],[0,-79,'books','Leer'],[127,23,'desk','Estudiar'],[-127,23,'desk','Estudiar'],[127,72,'chair','Sentarse'],[-127,72,'chair','Sentarse']],
  mika:[[-223,-103,'fridge','Bebida'],[-116,-34,'shelf','Pan'],[83,-32,'shelf','Pan'],[267,45,'till','Caja']],
  horno:[[-185,-68,'bakery','Bollo'],[83,-68,'bakery','Pan'],[178,-68,'till','Mostrador']],
  cafe:[[-193,-67,'till','Pedir'],[-106,-67,'bakery','Bollo'],[75,-54,'table','Comer'],[142,-4,'chair','Sentarse'],[284,-76,'couch','Sentarse']]
 }))for(let a of items)add(z,...a);
 for(let z of ['zen','nara','mara']){
  add(z,z==='nara'?-197:z==='mara'?0:217,-96,'bed'+z,z==='zen'?'Dormir':'Cama');add(z,z==='mara'?-190:308,-86,'closet','Armario');add(z,z==='zen'?-91:178,-96,z==='zen'?'pc':z==='nara'?'radio':'desk',z==='zen'?'Ordenador':z==='nara'?'Radio':'Escribir');add(z,z==='zen'?-97:180,-26,'chair','Sentarse');add(z,-343,14,'plant')
 }
}
function interact(s,a){
 if(objetivos[record.stage]?.[0]===s.zone&&objetivos[record.stage][1]===a.k)return false;
 const z=s.zone,k=a.k;
 if(k==='closet'&&z==='zen'){
  s.talk('Armario de Zen','Prepara la mochila antes de ir a clase.',[['Preparar mochila',()=>{record.preparedDay=record.day;if(record.intro===2)record.intro=3;save();s.say(objetivoInicio()?.[2]||'Mochila preparada')}],['Cerrar',()=>{}]]);return true
 }
 if(a.to){s.via(a.to);return true}
 const dest={mika:'mika',biblioteca:'biblioteca',club:'club',cafe:a.house?.sign==='HORNO'?'horno':a.house?.sign==='LUMEN'?'arcade':'cafe',faro:'farol'}[k];
 if(dest){
  if(k==='faro'&&record.stage===5)return false;
  record.returnTo={zone:z,x:a.x,y:a.y+12,dest};s.via(dest);return true
 }
 if(k==='bedzen'){
  s.talk('Descansar','¿Dormir hasta mañana? Recuperarás toda la energía.',[['Ahora no',()=>{}],['Dormir',()=>{nuevoDia();s.syncRoutines(true);s.cameras.main.fadeIn(800,18,24,46);s.say('Buenos días, Zen · Día '+record.day)}]]);return true
 }
 if(['fridge','bath','bakery','table'].includes(k)||a.label==='Lavarse'){
  record.energy=Math.min(100,record.energy+15);record.time=Math.min(1439,record.time+15);save();s.say((k==='bath'||a.label==='Lavarse'?'Te has refrescado':'Has comido algo')+' · Energía '+record.energy);return true
 }
 if(k==='game'){s.source=a;s.challenge='game';s.since=s.t;s.say('Detén la barra en el centro');return true}
 if(k==='shelf'){record.lunch='Pan de leche';save();s.say('Pan de leche en la mochila');return true}
 if(k==='pc'&&z==='zen'){s.ui.journal();return true}
 const msg={mail:'Una carta de la emisora para Mara.',guitar:'Zen practica los tres acordes de la sintonía.',bear:'Nara le ha cosido un bolsillo secreto.',bedmara:'La cama de mamá está recién hecha.',bednara:'Nara ha escondido una libreta bajo la almohada.',closet:'La ropa de la semana está preparada.',wc:'El depósito vuelve a llenarse.',books:z==='farol'?'Bitácora · El Estrella del Norte partió a las 7:12.':'En el margen alguien ha dibujado un faro.',till:'Gracias por pasarte, Zen.',speaker:'Suena la maqueta del club.',pc:'Grabación lista · Pista 01'};
 if(msg[k]){s.say(msg[k]);return true}
 return false
}
function chalet(o,side){
 const {rect:r,box:b,dot:d,glow:l,sheet,text:t,rng}=Tinta;
 const mine=o.kind==='hogar',bak=o.sign==='HORNO',W=side?o.d:o.w,H=o.h,M=Math.floor(W/2),i='#291a31',wood=mine?'#863e40':'#5f3940',roof=mine?'#325578':bak?'#963944':o.p===4?'#387671':'#73506a';
 return sheet(W,H+40,()=>{
  const base=H+40,a=mine?40:32;
  r(0,a,W,base-a,i);r(3,a+2,W-6,base-a-8,mine?'#ffd19c':bak?'#e79d67':'#e9b18a');
  for(let y=a+6;y<base-9;y+=6)r(3,y,W-6,1,'#81234326');
  for(let y of [base-12,base-104,a+32]){r(0,y,W,11,wood);r(0,y,W,2,i);r(0,y+4,W,2,'#c67556')}
  for(let x of [4,Math.floor(W*.32),Math.floor(W*.66),W-10]){r(x,66,8,base-70,wood);r(x+1,68,2,base-70,'#d7845d')}
  function pane(x,y){
   b(x-6,y-5,53,58,wood);b(x,y,41,46,'#ffb355');r(x+3,y+3,35,27,'#ffe997');
   for(let j of [1,32]){r(x+j,y+1,7,44,'#ec8260');r(x+j+2,y+2,2,42,'#ffb389')}
   r(x+19,y,3,46,i);r(x,y+24,41,3,i);r(x-7,y+44,55,5,i);r(x-5,y+46,50,2,'#ee9872');
   for(let j=0;j<13;j++){const v=y+48-rng(6);d(x+j*3,v,3,'#317057');d(x+j*3,v-3,2,j%2?'#ff6480':'#fff4cd')}
   b(x-4,y+49,49,8,'#a4523a');l(x+21,y+18,36,'#ffab3a',.26)
  }
  for(let x of [Math.floor(W*.17)-20,M-20,Math.floor(W*.84)-20]){
   if(mine||H>190)pane(x,base-172);
   if(x!==M-20||side)pane(x,base-73)
  }
  b(W-56,11,22,44,wood);b(W-59,7,28,8,'#b05f4b');
  function tiles(cx,y,w,h){
   for(let j=0;j<h;j++){const u=Math.floor(w/2-(h-j)*.46);
    r(cx-u,y+j,u*2,1,j%9<2?i:roof);if(j%9===2)r(cx-u,y+j,u*2,1,'#ffd7bc66');
    if(j%9>=3)for(let k=cx-u+5;k<cx+u-2;k+=19)r(k,y+j,2,1,'#23182d66')
   }
   r(cx-Math.floor(w/2),y+h,w,6,i);r(cx-Math.floor(w/2),y+h+1,w,2,'#b9684b')
  }
  tiles(M,22,W,mine?51:44);
  if(!side){
   let u=mine?M:Math.round(M*.7);
   for(let j=0;j<65;j++){r(u-j,6+j,2*j+1,1,i);if(j>6)r(u-j+6,7+j,2*j-11,1,'#ffcf94');if(j>9)r(u-j+9,8+j,2*j-18,1,wood)}
   d(u,50,15,i);d(u,50,12,'#ffc355');r(u-1,36,3,28,i);r(u-14,49,28,3,i);
   if(mine){r(M-50,base-131,100,4,i);for(let j=-49;j<52;j+=9)r(M+j,base-129,3,25,wood)}
   b(M-30,base-79,60,78,wood);b(M-23,base-74,46,68,roof);b(M-16,base-68,32,31,'#ffdc86');r(M-1,base-68,3,31,i);r(M-15,base-55,31,3,i);d(M+13,base-28,3,'#ffd064');
   if(bak){for(let j=0;j<16;j++)r(5+j*11,base-93,11,17,j%2?'#e74f4d':'#fff0ae')}
   else tiles(M,base-104,105,19);
   for(let j=0;j<3;j++){b(M-32-j*5,base-14+j*5,64+j*10,6,'#ac705a')}
   for(let x of [M-36,M+36]){b(x-5,base-65,11,20,'#fff09a');l(x,base-55,30,'#ffb147')}
   if(mine||bak){b(M-34,base-101,68,19,i);t(M,base-91,mine?'Nº  07':'HORNO','#ffdc99',12)}
  }else r(0,39,W,H,'#26112c57')
 })
}
function detalle(k){
 const {rect:r,box:b,dot:d,glow:l,sheet,text:t,rng}=Tinta;
 return sheet(96,118,()=>{
  if(k==='fence'){
   for(let j of [85,107])b(0,j,96,7,'#c07751');
   for(let x=3;x<96;x+=16){b(x,75,10,43,'#e79569');r(x+2,77,2,40,'#ffdc88');for(let j=0;j<5;j++)r(x+4-j,70+j,j*2+1,1,'#ffc889')}
   for(let j=0;j<25;j++){let v=112-rng(11);d(j*4,v,5,'#225143');d(j*4,v-4,4,'#529157');if(j%2)d(j*4,v-7,2,j%3?'#ffc248':'#ff8192')}
  }else if(k==='mail'){
   b(42,64,11,54,'#813344');b(27,45,43,33,'#d6424d');b(31,49,35,7,'#55253b');r(37,60,22,12,'#ffeacb');r(65,30,3,25,'#222036');r(67,30,12,8,'#ffcc6d')
  }else if(k==='bear'){
   for(let x of [32,61])d(x,69,9,'#803731');
   d(46,99,18,'#995039');d(46,81,20,'#dd884c');d(46,88,10,'#ffc889');
   for(let x of [37,55])d(x,79,3,'#2c1633');d(46,86,3,'#38243d');r(32,99,29,6,'#ce3864')
  }else if(k==='guitar'){
   d(44,100,17,'#262043');d(45,99,15,'#bf5a33');d(44,85,11,'#eb884b');r(40,40,9,47,'#462d34');r(42,41,2,49,'#fee998');d(44,91,7,'#322634');r(32,102,24,4,'#3b2539');b(38,28,13,16,'#985441')
  }
 })
}
