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
