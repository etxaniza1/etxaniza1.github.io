'use strict';
// Horarios en minutos del día; los personajes conservan una sola instancia.
// Día 1 = lunes. Los fines de semana no hay uniforme ni clase.
const semana=['LUN','MAR','MIÉ','JUE','VIE','SÁB','DOM'];
const escolar=(day=record.day)=>(day-1)%7<5;
const hora=(t=record.time)=>String(Math.floor(t/60)).padStart(2,'0')+':'+String(Math.floor(t%60)).padStart(2,'0');
function periodo(t=record.time,day=record.day){
 if(t<445)return 'desayuno';
 if(escolar(day)){
  if(t<480)return 'llegada';if(t<750)return 'clase';if(t<795)return 'recreo';if(t<900)return 'clase2';
 }else if(t<540)return 'desayuno';
 if(t<1140)return 'libre';if(t<1260)return 'tarde';return 'noche';
}
const uniformado=(t=record.time,day=record.day)=>escolar(day)&&t>=445&&t<900;
const faseTexto={desayuno:'Antes de salir',llegada:'Camino al instituto',clase:'Clases de la mañana',recreo:'Descanso y comida',clase2:'Clases de la tarde',libre:'Tiempo libre',tarde:'Vuelta a casa',noche:'Descanso nocturno'};
const escuelaZonas=new Set(['instituto','aula','vestibulo','comedor','gym','radio','biblioteca','club']);
const lecciones={
 Vega:['radio','aula','Fotografía'],Jade:['gym','aula','Educación física'],Coral:['aula','gym','Ciencias'],
 Sora:['aula','biblioteca','Dibujo'],Alba:['aula','radio','Lengua'],Iris:['aula','biblioteca','Literatura'],Noa:['aula','radio','Comunicación'],
 Ren:['gym','aula','Educación física'],Kaito:['biblioteca','aula','Literatura'],Bruno:['gym','vestibulo','Deporte'],Iker:['vestibulo','aula','Tecnología'],
 Ada:['biblioteca','aula','Arte'],Leire:['gym','aula','Deporte'],Hana:['vestibulo','biblioteca','Consejo estudiantil'],Nami:['radio','vestibulo','Geografía'],
 Darío:['aula','club','Arte'],Elian:['biblioteca','gym','Biología'],Tao:['aula','biblioteca','Ciencias'],Luan:['club','radio','Música'],
 Celia:['club','vestibulo','Teatro'],Yuna:['vestibulo','club','Economía doméstica'],Asha:['biblioteca','radio','Ciencias'],Mina:['radio','club','Animación'],
 Nara:['vestibulo','aula','Lengua']
};
const chicas=new Set(['Vega','Jade','Coral','Sora','Alba','Iris','Noa','Ada','Leire','Hana','Nami','Celia','Yuna','Asha','Mina','Nara']);
function destinoRutina(n,base,t=record.time,day=record.day){
 const p=periodo(t,day),i=Object.keys(lecciones).indexOf(n);
 if(n==='Mara'){
  if(t<480)return {zone:'cocina',activity:'Preparando el desayuno'};
  if(t<1050)return {zone:'horno',activity:'Trabajando en la panadería'};
  if(t<1170)return {zone:'casa',activity:'Descansando en el salón'};
  if(t<1260)return {zone:'cocina',activity:'Preparando la cena'};
  return {zone:'mara',activity:'En su habitación'};
 }
 if(n==='Nara'&&!uniformado(t,day)){
  if(t<445)return {zone:'casa',activity:'Preparándose para salir'};
  if(t<540)return {zone:'cocina',activity:'Desayunando'};
  if(t<1080)return {zone:'parque',activity:'Dibujando junto a la fuente'};
  if(t<1200)return {zone:'casa',activity:'Pasando tiempo en familia'};
  return {zone:'nara',activity:'Leyendo en su habitación'};
 }
 if(p==='desayuno')return {zone:null,activity:'Preparándose en casa'};
 if(p==='llegada')return {zone:i%4===0?'afueras':'instituto',activity:'De camino a clase'};
 if(p==='clase'||p==='clase2'){const lesson=lecciones[n],slot=p==='clase'?0:1;let zone=lesson[slot];if(zone==='aula'&&['Coral','Tao','Asha','Elian'].includes(n))zone='laboratorio';else if(['Ada','Sora','Darío','Celia'].includes(n)&&slot===1)zone='arte';else if(zone==='aula'&&['Ren','Bruno','Iker','Hana','Noa','Iris'].includes(n))zone='aula2';return {zone,activity:'Clase · '+lesson[2]}}
 if(p==='recreo'){let z=['instituto','comedor','salaestudio','pasillo'][i%4];return {zone:z,activity:'Recreo con compañeros'}}
 if(p==='libre'){
  // Cada estudiante tiene una segunda parada; no todos salen al mismo sitio.
  const second=['parque','centro','cafe','biblioteca','playa','arcade','club'];
  if(t>=990||(!escolar(day)&&t>=660)){
   const z=second[(i*3+Math.floor((day-1)/2)+Math.floor((t-990)/65)+second.length*10)%second.length];
   const activities={parque:'Dando un paseo',centro:'Paseando por la ciudad',cafe:'Merendando con compañeros',biblioteca:'Leyendo',playa:'Paseando junto al mar',arcade:'Jugando en el salón recreativo',club:'Preparando las actividades del club'};
   return {zone:z,activity:activities[z]};
  }
  return {zone:base,activity:contacts[n][0]};
 }
 if(p==='tarde')return {zone:i%4===0?'parque':i%4===1?'centro':null,activity:i%4<2?'Paseo de la tarde':'En casa'};
 return {zone:null,activity:'Descansando en casa'};
}
function textoRutina(n,state){
 const p=periodo();
 if(n==='Mara')return state.zone==='horno'?'Estoy terminando los pedidos de hoy. Luego cenamos juntos.':state.zone==='cocina'?'¿Has preparado la mochila? Hay desayuno para los tres.':'Me alegra verte, Zen. Cuéntame cómo ha ido tu día.';
 if(n==='Nara')return uniformado()?'¡Zen! Hoy tengo un dibujo nuevo para enseñarte después de clase.':'¿Vienes a ver lo que he dibujado? Lo he guardado en mi libreta.';
 if(p==='llegada')return '¡Buenos días, Zen! Vamos al instituto antes de que suene el timbre.';
 if(p==='clase'||p==='clase2')return 'Ahora toca '+lecciones[n][2].toLowerCase()+'. Nos vemos cuando termine la clase.';
 if(p==='recreo')return '¡Por fin el descanso! ¿Qué tal ha ido la mañana?';
 if(p==='tarde')return 'Mañana nos vemos. Ha sido un día largo.';
 if(p==='libre'&&state.zone&&state.zone!==contacts[n][1])return 'Estoy '+state.activity.toLowerCase()+'. ¿Qué tal te ha ido el día, Zen?';
 return contacts[n][2];
}
function objetivoInicio(){
 if(record.intro===0)return ['cocina','Mara','Baja a desayunar y habla con mamá.'];
 if(record.intro===1)return ['casa','Nara','Saluda a Nara antes de salir.'];
 if(record.intro===2)return ['zen','closet','Prepara la mochila en el armario de tu habitación.'];
 if(record.intro===3)return ['aula','desk','Ve a 2º B y asiste a tu primera clase.'];
 return null;
}
function siguienteHorario(){
 const t=record.time,steps=escolar()?[445,480,750,795,900,1050,1140,1260]:[540,660,900,1050,1140,1260];
 return steps.find(v=>v>t);
}
