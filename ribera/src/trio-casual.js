'use strict';
// Cada fila contiene cuatro pasos, reposo y una apertura mínima de boca.
// El perfil izquierdo comparte la fila del derecho, como en MotionNPC.
const TrioCasual=(()=>{
 const key='trio-casual-v1';
 const people=[
  {name:'Lía',home:['parque',320,48,55],lesson:['arte','biblioteca','Ilustración'],
   phone:['Ilustración','En el parque hay un gato que posa si le enseñas el lápiz.','¡Por fin dibujé al gato! Justo cuando se giró de espaldas.'],
   social:['ilustración','dibujar a los gatos del parque','publicar una tira de humor','dibujar juntos en el parque']},
  {name:'Rina',home:['centro',620,52,62],lesson:['radio','club','Música'],
   phone:['Batería','El semáforo de la plaza tiene el ritmo perfecto para mi canción.','Grabé el ritmo con el móvil. Ahora me falta el estribillo.'],
   social:['percusión','grabar los sonidos del centro','tocar en directo con su grupo','grabar un ritmo en la plaza']},
  {name:'Violeta',home:['playa',690,70,48],lesson:['biblioteca','radio','Literatura'],
   phone:['Relatos','¿Has visto la luz que parpadea en el agua? Ya tengo el comienzo de un cuento.','He escrito dos finales. En uno de ellos el faro desaparece.'],
   social:['misterio','buscar pistas junto al mar','terminar su primer cuento','inventar una leyenda junto al mar']}
 ];
 const names=new Set(people.map(p=>p.name));
 for(const {name,home,lesson,phone,social} of people){
  contacts[name]=[phone[0],home[0],phone[1],phone[2]];
  lecciones[name]=lesson;
  chicas.add(name);
  Social161.cast[name]=[...social,home[0]];
 }
 function spawn(who){for(const {name,home:[zone,x,y,stride]} of people)who(zone,name,x,y,stride)}
 function preload(scene){scene.load.image(key,'assets/motion160/trio-casual-v1.webp?v=168')}
 function attach(scene,wardrobes){
  const source=scene.textures.get(key).getSourceImage();
  people.forEach(({name},i)=>{
   const offset=i*480,portrait=document.createElement('canvas');
   portrait.width=96;portrait.height=160;
   portrait.getContext('2d').drawImage(source,384,offset,96,160,0,0,96,160);
   wardrobes.cast[name]=portrait;
   wardrobes.motion[name]={source,offset,phase:0};
  });
 }
 function frame(a,t){
  if(!names.has(a.label))return MotionNPC.frame(a,t);
  const row=a.facing??0,dialog=el('dialog');
  const speaking=!dialog.hidden&&el('speaker').textContent===a.label;
  const open=speaking&&row!==2&&dialog.classList.contains('typing')&&Math.floor(t/300)%4===1;
  const moving=!speaking&&a.walk&&a.distance!=null;
  return {row,frame:moving?Math.floor(a.distance/12.8)%4:open?5:4,
   mirror:row===1&&(a.walk?a.sign:(a.lastSign??a.sign))<0};
 }
 return {spawn,preload,attach,frame};
})();
