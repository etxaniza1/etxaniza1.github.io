'use strict';
const paths={
 pause:'M3 5h18M3 12h18M3 19h18',guide:'M5 3h14v18H5zM8 3v18M11 8h5M11 12h4',
 phone:'M6 2h12v20H6zM10 18h4M10 5h4',zoom:'M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3zM9 2v17M15 5v17',
 full:'M3 9V3h6M15 3h6v6M3 15v6h6M21 15v6h-6',x:'M5 5l14 14M19 5L5 19',go:'M6 3l14 9-14 9z',back:'M20 12H4M11 5l-7 7 7 7',
 gallery:'M3 5h18v14H3zM3 17l6-6 4 4 3-3 5 5M15 9h2',
 call:'M4 3l5 1 1 5-3 2 6 6 2-3 5 1 1 5C11 24 0 11 4 3Z',chat:'M3 3h18v14H9l-6 5zM7 8h10M7 12h6'
};
const icon=k=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[k]+'"/></svg>';
const contacts={
 Vega:['Fotógrafa','centro','Estoy buscando el mejor encuadre del cine. ¿Te apuntas?','Queda una foto en el carrete. La guardo para el atardecer.'],
 Jade:['Atletismo','gym','Estoy practicando la salida de los cien metros.','Hoy he bajado mi marca dos décimas.'],
 Coral:['Surf','playa','¿Ves la espuma junto a las rocas? Ahí empieza la corriente.','Mañana al amanecer habrá olas.'],
 Sora:['Ilustración','parque','Estoy dibujando los reflejos en la fuente.','Se me ha manchado el cuaderno de polen. Ha quedado bonito.'],
 Alba:['Compañera de clase','instituto','¿Hacemos una foto del grupo en el patio?','He guardado el anuario, queda un hueco para la foto.'],
 Iris:['Compañera de clase','instituto','El club de fotografía se reúne los viernes.','¿Has visto la cámara instantánea?'],
 Noa:['Compañera de clase','instituto','Estoy preparando el trípode. Nos vemos junto a la entrada.','Quiero imprimir una foto de este curso.'],
 Ren:['Fútbol','instituto','Hoy entrenamos en las pistas del instituto. Quiero mejorar mis pases.','Han pintado las líneas del campo. Por fin podemos volver a jugar.'],
 Kaito:['Club de lectura','biblioteca','Estoy buscando el último volumen de un manga. ¿Has leído algún misterio bueno?','He reservado dos novelas. La de la portada azul parece interesante.'],
 Bruno:['Baloncesto','gym','Estoy practicando tiros libres. Podemos echar una partida en la cancha.','Me quedan cinco minutos de entrenamiento. Luego voy a descansar.'],
 Iker:['Videojuegos','arcade','Estoy intentando superar mi récord en el arcade de reflejos.','Ese juego de ritmo es buenísimo. Tengo que aprender la canción del nivel tres.'],
 Ada:['Diseño y lectura','cafe','Estoy diseñando las ilustraciones de un fanzine para el club.','Hoy he terminado la portada. Me faltan los títulos de las páginas.'],
 Leire:['Vóley','playa','Hemos traído un balón para jugar en la arena. Siempre hay sitio para una persona más.','La marea está tranquila. Después del partido recogeremos las botellas de la playa.'],
 Hana:['Consejo estudiantil','vestibulo','Estoy preparando el tablón de actividades de esta semana.','El festival del instituto necesita ideas para los puestos de los clubes.'],
 Nami:['Exploradora del barrio','afueras','Conozco un sendero precioso junto a las casas. ¿Ya has dado una vuelta por aquí?','He dibujado un mapa de los árboles en flor para el cuaderno.'],
 Darío:['Arte urbano','centro','Estoy buscando colores para un mural que vamos a pintar con permiso del ayuntamiento.','El boceto ya está listo. Voy a enseñárselo a los demás antes de pintar.'],
 Elian:['Naturaleza','parque','¿Has visto los pájaros junto al estanque? Estoy haciendo un cuaderno de las especies del parque.','Hoy he dibujado un petirrojo. A veces aparecen cuando todo está tranquilo.'],
 Tao:['Club de ciencias','mika','He venido a buscar materiales para la maqueta de una ciudad sostenible.','El próximo día podemos enseñar la maqueta en clase. Tiene luces y un puente móvil.'],
 Luan:['Club de música','club','Estoy probando una melodía nueva para el festival del instituto.','Queremos grabar una canción con todos los instrumentos del club.'],
 Celia:['Teatro','instituto','Me toca diseñar la escenografía de la obra de fin de curso.','Ya tenemos el guion. Esta tarde vamos a dibujar los decorados.'],
 Yuna:['Repostería','horno','Estoy apuntando ideas para los dulces de la feria escolar. ¿Cuál llevarías tú?','Los bollos de canela han quedado genial. Tengo la receta en mi cuaderno.'],
 Asha:['Medio ambiente','playa','Estoy preparando una exposición de conchas y fotos del litoral. Las conchas se quedan aquí, en la playa.','El sábado el grupo de ciencias organizará una limpieza del paseo marítimo.'],
 Mara:['Madre de Zen','cocina','Ven a desayunar, Zen.','Nos vemos en casa esta tarde.'],
 Nara:['Hermana de Zen','casa','¿Has visto mi libreta de dibujos?','Te enseño lo que he hecho cuando vuelvas.'],
 Mina:['Animación','cine','Me encantan los cortometrajes animados. Estoy haciendo mi propio storyboard.','Cuando termine los dibujos, los montaré con música para mostrarlos en el club.']
};
const fresh=()=>({stage:0,arcade:0,carp:0,baskets:0,voley:0,goles:0,choice:'',shells:[],area:'zen',day:1,energy:85,links:{},chat:{},seen:{},time:420,intro:0,preparedDay:0,attendanceDay:0});
function bond(n,how){
 const id=n+how;if(record.seen[id]===record.day)return false;
 record.seen[id]=record.day;record.links[n]=Math.min(10,(record.links[n]||0)+1);save();return true
}
function titleArt(g){
 const {rect:r,box,dot,glow,sheet}=Tinta;
 return sheet(480,270,()=>{
   
  r(0,0,480,270,'#26365c');
  for(let y=0;y<177;y++)r(0,y,480,1,'rgba(249,112,118,'+Math.min(1,y/149)+')');
  for(let y=100;y<178;y++)r(0,y,480,1,'rgba(255,209,111,'+((y-100)/78)+')');
  for(let j=0;j<90;j++)r(j*173%480,j*31%107,j%4?1:2,1,'#ffecbcaa');
  for(let i=0;i<22;i++)for(let j=0;j<6;j++)r((i*73+j*9)%480,20+i*19%108+Math.floor(Math.sin(j)*4),26,3,'#ffaeac48');
  dot(337,119,38,'#ffefad');glow(337,119,72,'#ffb34e',.6);
  for(let i=0;i<2;i++)for(let x=0;x<480;x+=2){let y=148+i*12+Math.sin(x*.038+i)*10+Math.cos(x*.074)*4;r(x,y,2,47,i?'#604579':'#ae5980')}
  r(0,168,480,102,'#374c76');
  for(let i=0;i<550;i++)r(i*71%480,168+i*37%99,i%22+1,1,i%3?'#7988a550':'#222c5d81');
  for(let i=0;i<66;i++)r(324+Math.sin(i*12)*i*.44,169+i,18+i%22,1,i%3?'#ff9b72':'#ffce87');
  for(let i=0;i<26;i++){let x=i*10,y=90+(i*37)%57;box(x,y,16,170-y,'#293359');for(let j=y+5;j<163;j+=6)r(x+3,j,3,3,j%3?'#ffbf6a':'#77aec6')}
  for(let i=0;i<80;i++)r(369+i*2,176-34*Math.sin(i*.031),2,66,'#232a48');
  for(let i=0;i<66;i++){let w=10+Math.floor(i*.088);r(412-w,87+i,w*2,1,i%31<15?'#ffcf98':'#ae4259');r(412+w-7,87+i,7,1,'#25244180')}
  box(398,69,28,21,'#ffd961');r(392,87,40,4,"#281d3a");for(let i=0;i<17;i++)r(412-i,53+i,2*i+1,1,'#342644');dot(412,78,8,'#fffada');glow(412,78,35,'#ffd765',.86);
  for(let i=0;i<4;i++){let x=295+i*21,y=61+Math.sin(i*4)*11;for(let j=-5;j<=5;j++)r(x+j,y-Math.abs(j)*.52,1,1,'#403350')}
  for(let i=0;i<480;i+=2)r(i,224+Math.sin(i*.023)*7,2,56,'#131d35')
 })
}
function nuevoDia(){record.day++;record.time=420;record.energy=100;record.preparedDay=0;save()}
class Interface{
 constructor(g){
  this.g=g;this.o=el('overlay');this.cover=titleArt(g);
  for(let k of ['pause','guide','zoom','phone','gallery']){el(k).innerHTML=icon(k);el(k).title=el(k).getAttribute('aria-label')}
  el('pause').onclick=()=>this.menu();el('gallery').onclick=()=>this.gallery();el('phone').onclick=()=>this.mobile();el('guide').onclick=()=>this.journal();
  el('zoom').onclick=()=>this.world();el('leave').onclick=()=>g.salir();
  window.addEventListener('keydown',e=>{if(e.repeat)return;if(e.code==='Escape'){this.g.blocked?this.close():this.menu()}if(!g.blocked&&!g.dialog&&!g.challenge){if(e.code==='KeyM')this.world();if(e.code==='KeyP')this.mobile();if(e.code==='KeyJ')this.journal();if(e.code==='KeyG')this.gallery()}});
  this.menu(true)
 }
 show(html){
  release();this.g.blocked=true;this.o.hidden=false;this.o.innerHTML=html;document.body.classList.add('paused')
 }
 close(){this.g.blocked=false;this.o.hidden=true;this.o.replaceChildren();document.body.classList.remove('paused');release()}
 panel(title,html,tag='RIBERA',quit=()=>this.close()){
  this.show('<div class="panel"><div class="bar"><div><div class="eyebrow">'+tag+'</div><h2>'+title+'</h2></div><button id="close" aria-label="Cerrar">'+icon('x')+'</button></div>'+html+'</div>');el('close').onclick=quit
 }
 menu(first=false){
  this.show('<div class="cover"></div><div class="hero"><div><h1>RIBERA</h1><div class="eyebrow">Entre mareas</div></div><p>Día '+record.day+'　·　'+zonasTitulo[this.g.zone]+'</p><div class="row"><button id="play" class="primary">'+icon('go')+(first&&!record.started?'Empezar':'Continuar')+'</button><button id="options">Opciones</button></div><small class="tapHint">Doble toque para pantalla completa</small></div><button id="expand" class="corner" aria-label="Pantalla completa">'+icon('full')+'</button>');
  this.o.querySelector('.cover').append(this.cover);el('play').onclick=()=>{record.started=true;save();this.close();ambiente(this.g);if(first)this.g.say(objetivoInicio()?.[2]||objetivos[record.stage]?.[2]||'Explora Ribera')};
  el('expand').onclick=()=>el('full').click();
  el('options').onclick=()=>this.options()
 }
 options(){
  this.panel('Opciones','<div class="stack"><p class="muted">Toca para caminar o usar un objeto. En teclado, WASD o flechas para moverte, E para interactuar, M para el mapa y P para el móvil.</p><div class="grid"><button id="names">Nombres · '+(record.hideNames?'Ocultos':'Visibles')+'</button><button id="rain">Lluvia · '+(record.dry?'No':'Sí')+'</button><button id="audio">Ambiente · '+(record.silent?'No':'Sí')+'</button><button id="guardar">Guardar partida</button><button id="reset">Nueva partida</button></div></div>','MENÚ',()=>this.menu());
  for(let [k,v] of [['names','hideNames'],['rain','dry']])el(k).onclick=()=>{record[v]=!record[v];save();this.options()};
  el('audio').onclick=()=>{record.silent=!record.silent;save();ambiente(this.g);this.options()};el('guardar').onclick=()=>{el('guardar').textContent=save()?'Guardada en este navegador':'Sin espacio local'};
  el('reset').onclick=()=>{this.panel('¿Empezar de nuevo?','<p>Se borrará el progreso de Entre mareas en este navegador.</p><br><button id="yes">Borrar y empezar</button>','NUEVA PARTIDA',()=>this.options());el('yes').onclick=()=>{localStorage.setItem(cacheKey,JSON.stringify(fresh()));location.reload()}}
 }
 world(id){
  const g=this.g;id=id||rootZone(g.zone);
  this.panel('Mapa de Ribera','<div class="mapgrid"><div class="atlas"></div><div class="local"></div></div>','VIAJE RÁPIDO　 /　 ESTÁS EN '+zonasTitulo[g.zone]);
  let box=this.o.querySelector('.atlas');box.append(g.atlas);
  const local=this.o.querySelector('.local');
  for(let [z,x,y] of pins){
   let b=document.createElement('button');b.textContent=zonasTitulo[z];b.className='pin'+(z===id?' selected':'');b.style.left=x/3.84+'%';b.style.top=y/2.16+'%';b.onclick=()=>{this.close();g.via(z)};box.append(b)
  }
  local.innerHTML='<small class="eyebrow">'+zonasTitulo[id]+'</small>';
  for(let [label,z,x,y] of (saltos[id]||[])){let b=document.createElement('button');b.textContent=label;b.setAttribute('aria-label',label);b.onclick=()=>{this.close();g.via(z,x,y)};local.append(b)}
 }
 journal(){
  let target=objetivoInicio()||objetivos[record.stage];this.panel('Diario de Zen','<div class="stack"><p class="bubble">'+(target?target[2]:'Capítulo terminado · La luz del muelle')+'</p><p>Día '+record.day+'　·　Energía '+record.energy+' / 100　·　Mochila   '+(record.lunch||'Vacía')+'</p><p class="muted">Conchas '+record.shells.length+'/3　·　Canastas '+record.baskets+'　·　Goles '+record.goles+'　·　Saques '+record.voley+'　·　Carpas '+record.carp+'　·　Arcade '+record.arcade+'</p><div class="row">'+(target?'<button id="route" class="primary">Ir al objetivo</button>':'')+'<button id="travel">Mapa</button><button id="wait">Esperar</button></div></div>','DIARIO　 /　 CAPÍTULO 01');
  if(target)el('route').onclick=()=>{this.close();let [z,id]=target,g=this.g;if(contacts[id]){z=g.routines[id]?.zone;if(!z){g.say(id+' está en casa. Espera al siguiente horario.');return}}g.via(z);let a=g.actions.find(a=>a.label===id||a.k===id||id==='receptor'&&a.k==='radio');if(a)g.walk(a.x,a.y,a)};
  el('travel').onclick=()=>this.world();el('wait').onclick=()=>this.waitMenu()
 }
 waitMenu(){
  const next=siguienteHorario(),opts=[[Math.min(1439,record.time+15),'15 minutos'],[Math.min(1439,record.time+60),'Una hora']];
  if(next)opts.push([next,'Hasta '+hora(next)]);
  this.panel('Esperar','<p>Hora actual · '+hora()+'</p><div class="grid">'+opts.map(([t,l],i)=>'<button data-wait="'+i+'">'+l+'</button>').join('')+'</div>','RUTINA DIARIA',()=>this.journal());
  this.o.querySelectorAll('[data-wait]').forEach(b=>b.onclick=()=>{this.close();this.g.advanceTo(opts[Number(b.dataset.wait)][0]);});
 }
 face(n,big=false){
  let a=document.createElement('canvas');a.width=64;a.height=66;a.className='face'+(big?' big':'');
  a.getContext('2d').drawImage(this.g.cast[n],16,10,64,66,0,0,64,66);return a
 }
 hearts(n){let a=record.links[n]||0;return '<span class="hearts">'+'♥'.repeat(Math.floor(a/2))+'♡'.repeat(5-Math.floor(a/2))+'</span> <small>'+a+'/10</small>'}
 mobile(n=this.last||'Alba',page='profile',notice=''){
  this.last=n;let [role,zone,talk,reply]=contacts[n],state=this.g.routines[n],log=record.chat[n]||[],scroll=el('list')?.scrollTop||0;
  zone=state?.zone;const location=zone?zonasTitulo[zone]:'En casa';talk=textoRutina(n,state||{});
  let html='<div class="book"><div class="list" id="list"></div><div class="stack" style="align-content:start"><div class="row" id="bio"><div><h3>'+n+' · '+role+'</h3>'+this.hearts(n)+'</div></div>';
  if(page==='profile')html+='<p class="muted">'+location+'　·　'+(state?.activity||'Tiempo libre')+'<br>'+Social161.status(n)+' · Confianza '+Social161.memory(n).trust+'/20</p><div class="grid"><button id="ring" class="mint">'+icon('call')+'Llamar</button><button id="chat">'+icon('chat')+'Mensajes</button><button id="visit">'+icon('zoom')+'Visitar</button></div><small>Las conversaciones y actividades compartidas desarrollan la confianza.</small>';
  if(page==='call')html+='<p class="eyebrow">Llamada · Conversación por texto</p><p class="bubble">'+talk+'</p><small>'+notice+'</small><div class="row"><button id="reply">¿Qué planes tienes?</button><button id="hang">Colgar</button></div>';
  if(page==='chat')html+='<div class="feed" id="feed">'+(log.length?log.map(([a,b])=>'<p class="bubble mine">'+a+'</p><p class="bubble">'+b+'</p>').join(''):'Elige un mensaje para empezar.')+'</div><small>'+notice+'</small><div class="row"><button id="hi">¿Qué tal?</button><button id="where">¿Dónde estás?</button><button id="hang">Volver</button></div>';
  this.panel('Contactos',''+html+'</div></div>','MÓVIL　 /　 '+Object.keys(contacts).length+' PERSONAS');
  el('bio').prepend(this.face(n,true));
  for(let name of Object.keys(contacts)){
   let b=document.createElement('button');b.className='person'+(name===n?' active':'');b.innerHTML='<span>'+name+'<br><small>'+contacts[name][0]+'</small></span>';b.prepend(this.face(name));b.onclick=()=>this.mobile(name);el('list').append(b)
  }
  el('list').scrollTop=scroll;
  const gain=k=>bond(n,k)?'+1 de afinidad':'Ya habéis conectado hoy.';
  if(page==='profile'){
   el('ring').onclick=()=>this.mobile(n,'call',gain('call'));el('chat').onclick=()=>this.mobile(n,'chat');
   el('visit').disabled=!zone;el('visit').onclick=()=>{if(!zone)return;this.close();let g=this.g;g.via(zone);let a=g.actions.find(a=>a.label===n);if(a)g.walk(a.x,a.y,a)}
  }else{
   el('hang').onclick=()=>this.mobile(n);
   if(page==='call')el('reply').onclick=()=>{this.o.querySelector('.bubble').textContent=reply;el('reply').hidden=true};
   else{
    el('feed').scrollTop=el('feed').scrollHeight;
    for(let id of ['hi','where'])el(id).onclick=()=>{log.push([el(id).textContent,id==='hi'?reply:'Estoy en '+location+'.']);record.chat[n]=log.slice(-12);let note=gain('chat');save();this.mobile(n,'chat',note)}
   }
  }
 }
}
