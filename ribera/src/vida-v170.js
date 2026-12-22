'use strict';
// Iconos de 12x12 dibujados a pixel; cada # es un punto.
const GLYPHS={
 movil:'...######...|..#......#..|..#.####.#..|..#.####.#..|..#.####.#..|..#.####.#..|..#.####.#..|..#.####.#..|..#......#..|..#..##..#..|..#......#..|...######...',
 mapa:'............|###......###|#..##..##..#|#...##...#.#|#...#...#..#|#.#.#.#.#..#|#..##..#.#.#|#.#.#...#..#|#...#...#..#|#..##..##..#|###..##..###|............',
 menu:'............|.##########.|.##########.|............|............|.##########.|.##########.|............|............|.##########.|.##########.|............',
 diario:'.##########.|.#..#.....#.|.#..#.....#.|.#..#.###.#.|.#..#.....#.|.#..#.###.#.|.#..#.....#.|.#..#.....#.|.#..#.....#.|.#..#.....#.|.##########.|............',
 gente:'...###......|..#####.##..|..#####.###.|..#####.###.|...###..##..|............|.#######.##.|#########.##|#########.##|#########.##|#########.##|............',
 mano:'.....##.....|..##.##.##..|..##.##.##..|..##.##.##..|..##.##.####|..##########|#.##########|###########.|.##########.|..########..|...#######..|...#######..',
 balon:'....####....|..###..###..|.###.##.###.|.##.####.##.|###.####.###|#..######..#|###.####.###|###..##..###|.##.####.##.|.##.####.##.|..########..|....####....',
 rayo:'......###...|.....###....|....###.....|...###......|..###.......|..########..|......###...|.....###....|....###.....|...###......|..###.......|..#.........',
 equipo:'............|............|.##########.|############|############|####..######|####.####...|.##..##.....|###.........|###.........|###.........|............',
 ajustes:'............|..#.........|.###########|..#.........|............|.......#....|###########.|.......#....|............|....#.......|.###########|....#.......',
 cerrar:'............|.##......##.|.###....###.|..###..###..|...######...|....####....|....####....|...######...|..###..###..|.###....###.|.##......##.|............',
 volver:'............|....##......|...###......|..###.......|.##########.|###########.|.##########.|..###.......|...###......|....##......|............|............',
 puerta:'..########..|..#......#..|..#......#..|..#......#..|..#......#..|..#....#.#..|..#....#.#..|..#......#..|..#......#..|..#......#..|..#......#..|############',
 hablar:'.##########.|#..........#|#..........#|#..#..#..#.#|#..........#|#..........#|.#####..###.|.....#.#....|.....##.....|.....#......|............|............',
 sentar:'..##........|..##........|..##........|..##........|..##........|..########..|..########..|..##....##..|..##....##..|..##....##..|..##....##..|............',
 comer:'.#.#.#...##.|.#.#.#..###.|.#.#.#..###.|.#.#.#..###.|.#####..###.|..###...###.|...#.....#..|...#.....#..|...#.....#..|...#.....#..|...#.....#..|............',
 libro:'............|.####..####.|#....##....#|#.##.##.##.#|#....##....#|#.##.##.##.#|#....##....#|#.##.##.##.#|#....##....#|.####..####.|.....##.....|............',
 dormir:'......#####.|.........#..|........#...|.......#....|......#####.|.####.......|...#........|..#.........|.####.......|............|............|............',
 jugar:'............|..###..###..|.##########.|##.######.##|#...####.#.#|##.######.##|############|###......###|##........##|.#........#.|............|............',
 mirar:'............|............|....####....|..##....##..|.#...##...#.|#...####...#|#...####...#|.#...##...#.|..##....##..|....####....|............|............',
 correr:'......##....|......##....|...####.....|..#.###.....|.#..##.##...|....###.....|....####....|...##..##...|..##....#...|.##.....#...|.......##...|............',
 levantar:'.....##.....|....####....|...######...|..########..|.....##.....|.....##.....|.....##.....|.....##.....|.....##.....|............|.##########.|............',
 diana:'....####....|..##....##..|.#........#.|.#..####..#.|#..#....#..#|#..#.##.#..#|#..#.##.#..#|#..#....#..#|.#..####..#.|.#........#.|..##....##..|....####....',
 llamar:'.###........|.####.......|.####.......|.###........|..##........|..###.......|...###..##..|....#######.|.....######.|......####..|............|............',
 ir:'....####....|..########..|..###..###..|..##....##..|..###..###..|..########..|...######...|...######...|....####....|....####....|.....##.....|.....##.....',
 agua:'.....##.....|.....##.....|....####....|....####....|...######...|...######...|..########..|..########..|..########..|..########..|...######...|....####....',
 completa:'####....####|#..........#|#..........#|#..........#|............|............|............|............|#..........#|#..........#|#..........#|####....####',
 corazon:'............|..##....##..|.####..####.|############|############|############|.##########.|..########..|...######...|....####....|.....##.....|............'
};
const icon=k=>'<svg class="ic" viewBox="0 0 12 12" aria-hidden="true"><path fill="currentColor" d="'+(GLYPHS[k]||GLYPHS.mirar).split('|').map((r,y)=>[...r].map((c,x)=>c==='#'?'M'+x+' '+y+'h1.02v1.02h-1.02z':'').join('')).join('')+'"/></svg>';
const actionIcon=a=>{if(a==='aim')return 'diana';if(a==='up')return 'levantar';if(!a)return 'mirar';if(a.skin)return 'hablar';const k=a.k;
 if(a.house||['door','exit','panel'].includes(k)&&k!=='panel')return 'puerta';if(['chair','bench','couch','armchair'].includes(k))return 'sentar';if(['fridge','bakery','table','stand','coffee','shelf','vending','tea','counterStove','till'].includes(k))return 'comer';
 if(['books','desk','vanity'].includes(k))return 'libro';if(k==='bedzen')return 'dormir';if(['game','hoop','goal','net','rod','airhockey'].includes(k))return 'jugar';if(a.label==='Lavarse'||['bath','wc','fuente'].includes(k))return 'agua';return 'mirar'};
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
const objetivoActual=()=>objetivoInicio()||objetivos[record.stage]||null;
const calma=matchMedia('(prefers-reduced-motion: reduce)');
class Interface{
 constructor(g){
  this.g=g;this.o=el('overlay');this.cover=titleArt(g);
  for(const [k,i,n] of [['phone','gente','Gente'],['zoom','mapa','Mapa'],['pause','menu','Menú'],['run','correr','Correr']]){el(k).innerHTML=icon(i);el(k).setAttribute('aria-label',n);el(k).title=n}
  for(const k of ['journal','mobile','world']){const f=this[k].bind(this);this[k]=(...a)=>Modos.activo?Modos.pausa():f(...a)}
  el('pause').onclick=()=>this.journal();el('phone').onclick=()=>this.mobile();el('zoom').onclick=()=>this.world();el('leave').onclick=()=>g.salir();el('goal').onclick=()=>this.journal();el('dial').onclick=()=>this.journal();
  el('dialog').addEventListener('click',e=>{if(!e.target.closest('button'))this.finishType()});
  window.addEventListener('keydown',e=>{if(e.repeat)return;if(e.code==='Escape'){g.blocked?this.title||this.close():this.journal()}if(!g.blocked&&!g.dialog&&!g.challenge){if(e.code==='KeyM')this.world();if(e.code==='KeyP')this.mobile();if(e.code==='KeyJ')this.journal()}});
  this.leave(g.roomPlan?.outside?'Salir':'Volver');this.menu(true)
 }
 // --- Marcador de la partida
 hud(){
  const t=Math.floor(record.time),key=record.day+'|'+t+'|'+record.energy+'|'+record.stage+'|'+record.intro;if(key===this.hudKey)return;this.hudKey=key;
  el('clock').textContent=['Lunes','Martes','Miércoles','Jueves','Viernes','Sábado','Domingo'][(record.day-1)%7]+', '+hora();
  const f=(t-360)/900,day=f>0&&f<1,g=day?f:((t<360?t+1440:t)-1260)/540,x=6+36*g,y=30-20*Math.sin(Math.PI*Math.max(0,Math.min(1,g))),lvl=45-32*record.energy/100;
  const wave=(o,c)=>'<path fill="'+c+'" d="M0 48V'+(lvl+o)+'q6-4 12 0t12 0t12 0t12 0V48z"/>';
  el('dial').innerHTML='<svg viewBox="0 0 48 48"><rect width="48" height="48" fill="'+(day?t<480||t>1080?'#ff8f6b':'#7fd0e0':'#2b2247')+'"/><rect x="'+(x-5)+'" y="'+(y-5)+'" width="10" height="10" fill="'+(day?'#ffc857':'#fff6e4')+'"/>'+wave(0,'#3fb6a8')+wave(4,'#23857f')+'</svg><b>'+record.energy+'</b>';el('dial').setAttribute('aria-label','Energía '+record.energy+' de 100. Abrir diario');
  const o=objetivoActual();el('goal').hidden=!o;if(o)el('goal').lastElementChild.textContent=o[2]
 }
 place(n){el('task').textContent=n}
 leave(t){el('leave').innerHTML=icon(t==='Salir'?'puerta':'volver')+'<span>'+t+'</span>'}
 action(label,a){const b=el('use');b.disabled=!label;b.innerHTML=label?icon(actionIcon(a))+'<span>'+label+'</span>':''}
 // --- Dialogos con retrato y texto progresivo
 speak(n){const who=n==='Mensaje de mamá'?'Mara':n==='Nota de Nara'?'Nara':contacts[n]?n:null,p=el('portrait');p.replaceChildren();p.hidden=!who;if(who){const c=document.createElement('canvas');c.width=80;c.height=84;c.getContext('2d').drawImage(this.g.cast[who],8,8,80,84,0,0,80,84);p.append(c)}}
 type(t){clearInterval(this.typer);const l=el('line'),d=el('dialog');this.full=t;if(calma.matches){l.textContent=t;d.classList.remove('typing');return}
  let i=0;l.textContent='';d.classList.add('typing');this.typer=setInterval(()=>{i+=2;l.textContent=t.slice(0,i);if(i>=t.length)this.finishType()},22)}
 finishType(){clearInterval(this.typer);el('line').textContent=this.full;el('dialog').classList.remove('typing')}
 // --- Ventanas
 show(html){release();this.title=false;this.g.blocked=true;this.o.hidden=false;this.o.innerHTML=html;document.body.classList.add('paused')}
 close(){this.g.blocked=false;this.title=false;this.o.hidden=true;this.o.replaceChildren();document.body.classList.remove('paused');release()}
 panel(title,html,{tab='',sub='',back=null}={}){
  const tabs=[['mapa','Mapa',()=>this.world()],['diario','Diario',()=>this.journal()],['gente','Gente',()=>this.mobile()],['equipo','Equipo',()=>Juego.equipo(this)],['ajustes','Ajustes',()=>this.options()]];
  this.show('<div class="sheet'+(tab?'':' small')+'">'+(tab?'<nav>'+tabs.map(([k,n])=>'<button data-tab="'+k+'"'+(k===tab?' aria-current="page"':'')+'>'+icon(k)+'<span>'+n+'</span></button>').join('')+'<button data-tab="titulo" class="low">'+icon('volver')+'<span>Portada</span></button></nav>':'')+'<section class="content"><div class="head"><div><h2>'+title+'</h2>'+(sub?'<p>'+sub+'</p>':'')+'</div><button id="close" class="sq" aria-label="Cerrar">'+icon('cerrar')+'</button></div><div class="body">'+html+'</div></section></div>');
  el('close').onclick=()=>back?back():this.close();this.o.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>b.dataset.tab==='titulo'?this.menu():tabs.find(t=>t[0]===b.dataset.tab)[2]())
 }
 menu(first=false){
  this.show('<div class="cover"></div><div class="title"><h1>Ribera</h1><p class="sub">Entre mareas</p><div class="list"><button id="play">'+(record.started?'Continuar':'Empezar')+'</button><button id="options">Ajustes</button><button id="expand">Pantalla completa</button></div><p class="save">'+(record.started?'Día '+record.day+', '+hora()+'. '+zonasTitulo[this.g.zone]:'Un verano, una emisora y un faro apagado')+'</p></div>');this.title=true;
  this.o.querySelector('.cover').append(this.cover);el('play').onclick=()=>{record.started=true;save();this.close();ambiente(this.g);const o=objetivoActual();if(first&&o)this.g.say(o[2])};
  el('expand').onclick=()=>el('full').click();el('options').onclick=()=>this.options();el('play').focus({preventScroll:true})
 }
 options(){
  const sw=(id,t,d,on)=>'<button class="switch" id="'+id+'" role="switch" aria-checked="'+on+'"><span><b>'+t+'</b><small>'+d+'</small></span><i></i></button>';
  this.panel('Ajustes','<div class="rows">'+sw('names','Nombres','Sobre los personajes cercanos',!record.hideNames)+sw('rain','Lluvia','Algunos días llueve en la calle',!record.dry)+(Mundo3D.supported?sw('sw3d','Exteriores HD-2D','Calles en 3D con profundidad. Apágalo si el móvil va justo',!record.flatCity):'')+sw('audio','Sonido ambiente','Mar, pájaros y sintonía',!record.silent)+'</div><div class="btns"><button id="guardar" class="main">Guardar partida</button><button id="expand">Pantalla completa</button><button id="reset">Nueva partida</button></div><p class="hint">Toca el suelo para caminar y un objeto para usarlo. Con teclado: WASD para moverte, E para actuar, Mayús para correr.</p>',{tab:'ajustes'});
  for(const [k,v] of [['names','hideNames'],['rain','dry'],['audio','silent']])el(k).onclick=()=>{record[v]=!record[v];save();if(k==='audio')ambiente(this.g);this.options()};
  if(el('sw3d'))el('sw3d').onclick=()=>{record.flatCity=!record.flatCity;save();const g=this.g;Mundo3D.install(g);g.syncRoutines(true);if(Mundo3D.has(g.zone))g.via(g.zone);this.options()};
  el('expand').onclick=()=>el('full').click();el('guardar').onclick=()=>{el('guardar').textContent=save()?'Partida guardada':'No queda espacio en el navegador'};
  el('reset').onclick=()=>{this.panel('¿Empezar de nuevo?','<p>Se borrará todo tu progreso en este navegador. No se puede deshacer.</p><div class="btns"><button id="yes" class="danger">Borrar y empezar</button><button id="no" class="main">Conservar mi partida</button></div>',{back:()=>this.options()});el('no').onclick=()=>this.options();el('yes').onclick=()=>{localStorage.setItem(cacheKey,JSON.stringify(fresh()));location.reload()}}
 }
 world(id){
  const g=this.g,here=rootZone(g.zone);id=id||here;
  this.panel('Mapa','<div class="mapgrid"><div class="atlas"></div><div class="local"><h3>'+(zonasTitulo[id]||'')+'</h3></div></div>',{tab:'mapa',sub:'Estás en: '+zonasTitulo[g.zone]});
  const box=this.o.querySelector('.atlas'),local=this.o.querySelector('.local');box.append(g.atlas);
  for(const [z,x,y] of pins){const b=document.createElement('button');b.innerHTML=(z===here?icon('ir'):'')+zonasTitulo[z];b.className='pin'+(z===id?' on':'');b.style.left=x/3.84+'%';b.style.top=y/2.16+'%';b.onclick=()=>this.world(z);box.append(b)}
  const go=document.createElement('button');go.className='main';go.textContent=id===here?'Volver al centro de la zona':'Viajar a '+zonasTitulo[id];go.onclick=()=>{this.close();g.via(id)};local.append(go);
  for(const [label,z,x,y] of saltos[id]||[]){const b=document.createElement('button');b.className='row';b.textContent=label;b.onclick=()=>{this.close();g.via(z,x,y)};local.append(b)}
 }
 journal(){
  const target=objetivoActual(),n=(k,v)=>'<li><b>'+v+'</b>'+k+'</li>',next=siguienteHorario(),opts=[[Math.min(1439,record.time+15),'15 minutos'],[Math.min(1439,record.time+60),'1 hora']];if(next)opts.push([next,'Hasta las '+hora(next)]);
  this.panel('Diario','<div class="diary"><div><div class="quest"><h3>'+(target?'Ahora':'Capítulo terminado')+'</h3><p>'+(target?target[2]:'La luz del muelle vuelve a brillar. Explora Ribera a tu ritmo.')+'</p>'+(target?'<button id="route" class="main">Ir al objetivo</button>':'')+'</div><h3>Dejar pasar el tiempo</h3><div class="btns">'+opts.map(([t,l],i)=>'<button data-wait="'+i+'">'+l+'</button>').join('')+'</div></div><div><h3>Energía</h3><div class="bar"><i style="width:'+record.energy+'%"></i><b>'+record.energy+'</b></div><p class="bag">Mochila: '+(record.lunch||'vacía')+'</p><h3>Marcas personales</h3><ul class="stats">'+n('canastas',record.baskets)+n('goles',record.goles)+n('monedas',Juego.datos().monedas)+n('victorias en la arena',Juego.datos().marcas.arena||0)+n('carreras ganadas',Juego.datos().marcas.carreras||0)+n('saques',record.voley)+n('carpas',record.carp)+n('arcade',record.arcade)+n('de 3 conchas',record.shells.length)+'</ul></div></div>',{tab:'diario',sub:'Día '+record.day+', '+hora()+'. '+faseTexto[periodo()]});
  if(target)el('route').onclick=()=>{this.close();let [z,id]=target;const g=this.g;if(contacts[id]){z=g.routines[id]?.zone;if(!z){g.say(id+' está en casa. Espera al siguiente horario.');return}}g.via(z);const a=g.actions.find(a=>a.label===id||a.k===id||id==='receptor'&&a.k==='radio');if(a)g.walk(a.x,a.y,a)};
  this.o.querySelectorAll('[data-wait]').forEach(b=>b.onclick=()=>{this.close();this.g.advanceTo(opts[Number(b.dataset.wait)][0])})
 }
 face(n,big=false){const a=document.createElement('canvas');a.width=big?80:56;a.height=big?96:56;a.className='face'+(big?' big':'');a.getContext('2d').drawImage(this.g.cast[n],big?8:20,big?6:12,a.width,a.height,0,0,a.width,a.height);return a}
 hearts(n){const v=Math.round((record.links[n]||0)/2);return '<span class="hearts" role="img" aria-label="Afinidad '+v+' de 5">'+[0,1,2,3,4].map(i=>'<i class="'+(i<v?'full':'')+'">'+icon('corazon')+'</i>').join('')+'</span>'}
 mobile(n=this.last||'Alba',page='profile',notice=''){
  this.last=n;const [role,,,reply]=contacts[n],state=this.g.routines[n],log=record.chat[n]||[],scroll=el('list')?.scrollTop||0,zone=state?.zone,where=zone?zonasTitulo[zone]:'En casa',talk=textoRutina(n,state||{});let html='';
  if(page==='profile')html='<dl><dt>Dónde</dt><dd>'+where+'</dd><dt>Haciendo</dt><dd>'+(state?.localActivity||state?.activity||'Tiempo libre')+'</dd><dt>Relación</dt><dd>'+Social161.status(n)+'</dd></dl><div class="btns"><button id="visit" class="main"'+(zone?'':' disabled')+'>'+icon('ir')+(zone?'Ir a verle':'No disponible')+'</button><button id="chat">'+icon('hablar')+'Mensajes</button><button id="ring">'+icon('llamar')+'Llamar</button></div>';
  if(page==='call')html='<p class="bubble" id="said">'+talk+'</p><p class="hint">'+notice+'</p><div class="btns"><button id="reply" class="main">Preguntar por sus planes</button><button id="hang">Colgar</button></div>';
  if(page==='chat')html='<div class="feed" id="feed">'+(log.length?log.map(([a,b])=>'<p class="bubble mine">'+a+'</p><p class="bubble">'+b+'</p>').join(''):'<p class="hint">Todavía no os habéis escrito. Rompe el hielo.</p>')+'</div><p class="hint">'+notice+'</p><div class="btns"><button id="hi" class="main">¿Qué tal?</button><button id="where">¿Dónde estás?</button><button id="hang">Volver</button></div>';
  this.panel('Gente','<div class="book"><div class="people" id="list"></div><div class="who"><div class="card" id="bio"><div><h3>'+n+'</h3><p>'+role+'</p>'+this.hearts(n)+'</div></div>'+html+'</div></div>',{tab:'gente'});
  el('bio').prepend(this.face(n,true));
  for(const name of Object.keys(contacts)){const b=document.createElement('button');b.className='person';if(name===n)b.setAttribute('aria-current','true');b.innerHTML='<span><b>'+name+'</b><small>'+contacts[name][0]+'</small></span>';b.prepend(this.face(name));b.onclick=()=>this.mobile(name);el('list').append(b)}
  if(scroll)el('list').scrollTop=scroll;else el('list').querySelector('[aria-current]')?.scrollIntoView({block:'center'});
  const gain=k=>bond(n,k)?'Vuestra afinidad ha subido.':'Hoy ya habéis hablado.';
  if(page==='profile'){el('ring').onclick=()=>this.mobile(n,'call',gain('call'));el('chat').onclick=()=>this.mobile(n,'chat');el('visit').onclick=()=>{this.close();const g=this.g;g.via(zone);const a=g.actions.find(a=>a.label===n);if(a)g.walk(a.x,a.y,a)}}
  else{el('hang').onclick=()=>this.mobile(n);
   if(page==='call')el('reply').onclick=()=>{el('said').textContent=reply;el('reply').hidden=true};
   else{el('feed').scrollTop=1e4;for(const id of ['hi','where'])el(id).onclick=()=>{log.push([el(id).textContent,id==='hi'?reply:'Estoy en '+where+'.']);record.chat[n]=log.slice(-12);const note=gain('chat');save();this.mobile(n,'chat',note)}}}
 }
}
