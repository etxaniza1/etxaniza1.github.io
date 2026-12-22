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
 if(['aula','vestibulo','pasillo','alaeste','comedor','gym','radio'].includes(z))return 'instituto';
 if(z==='cine'||z==='cinehall')return 'centro';
 if(z==='entrada')return 'afueras';
 return interiores[z]?rootZone(interiores[z][1]):z
}
function amueblar(s,add,who){
 for(let k of ['fence','mail'])s.props[k]=detalle(k);
 for(let x of [-677,-580,-375,-183,-86,86,283,379,571,667])add('afueras',x,5,'fence');
 add('afueras',143,6,'mail','Buzón');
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
 if(['fridge','bath','bakery','table','coffee'].includes(k)||a.label==='Lavarse'){
  record.energy=Math.min(100,record.energy+15);record.time=Math.min(1439,record.time+15);save();s.say((k==='bath'||a.label==='Lavarse'?'Te has refrescado':'Has comido algo')+' · Energía '+record.energy);return true
 }
 if(k==='game'){s.source=a;s.challenge='game';s.since=s.t;s.say('Detén la barra en el centro');return true}
 if(k==='shelf'){record.lunch='Pan de leche';save();s.say('Pan de leche en la mochila');return true}
 if(k==='pc'&&z==='zen'){s.ui.journal();return true}
 if(k==='vending'){record.energy=Math.min(100,record.energy+5);save();s.say('Una bebida fría. Energía '+record.energy);return true}
 const msg={shower:'Agua caliente. Como nuevo.',drums:'Zen marca un ritmo de cuatro por cuatro.',piano:'Suenan los acordes de la sintonía de Ribera.',vanity:'Mara guarda aquí sus cartas y un perfume de azahar.',mail:'Una carta de la emisora para Mara.',guitar:'Zen practica los tres acordes de la sintonía.',bear:'Nara le ha cosido un bolsillo secreto.',bedmara:'La cama de mamá está recién hecha.',bednara:'Nara ha escondido una libreta bajo la almohada.',closet:'La ropa de la semana está preparada.',wc:'El depósito vuelve a llenarse.',books:z==='farol'?'Bitácora · El Estrella del Norte partió a las 7:12.':'En el margen alguien ha dibujado un faro.',till:'Gracias por pasarte, Zen.',speaker:'Suena la maqueta del club.',pc:'Grabación lista · Pista 01'};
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
