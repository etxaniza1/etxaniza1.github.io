/* Rutinas vivas y relaciones con memoria. */
const Social161=(()=>{
 const cast={
 Vega:['fotografía','buscar la luz entre los edificios','organizar una exposición','un paseo fotográfico','centro'],
 Jade:['atletismo','entrenar la salida','mejorar su marca sin agobiarse','entrenar juntos','gym'],
 Coral:['surf','observar las mareas','aprender sobre el litoral','pasear por la orilla','playa'],
 Sora:['dibujo','llenar una libreta de acuarelas','atreverse a exponer sus dibujos','dibujar en el parque','parque'],
 Ren:['fútbol','practicar los pases','organizar un torneo amistoso','jugar un partido','instituto'],
 Kaito:['lectura','buscar historias de misterio','crear un club de lectura','intercambiar libros','biblioteca'],
 Bruno:['baloncesto','practicar tiros libres','formar un equipo','jugar una canasta','gym'],
 Iker:['videojuegos','probar un juego de ritmo','diseñar un minijuego','jugar en el arcade','arcade'],
 Ada:['diseño','hacer bocetos','publicar su fanzine','diseñar una portada','arte'],
 Leire:['vóley','practicar saques','organizar un torneo en la playa','jugar al vóley','playa'],
 Hana:['organización','preparar actividades','mejorar el festival escolar','preparar el tablón','pasillo'],
 Nami:['exploración','dibujar mapas','descubrir rincones nuevos','explorar el barrio','afueras'],
 Darío:['arte urbano','mezclar colores','pintar un mural comunitario','dibujar un boceto','arte'],
 Elian:['naturaleza','observar pájaros','catalogar especies del parque','observar aves','parque'],
 Tao:['ciencias','construir una maqueta','hacer una ciudad sostenible','probar el puente de su maqueta','laboratorio'],
 Luan:['música','ensayar acordes','grabar una canción','ensayar una melodía','club'],
 Celia:['teatro','preparar decorados','estrenar la obra escolar','ensayar una escena','arte'],
 Yuna:['repostería','inventar recetas','preparar la feria del instituto','decorar bollos','horno'],
 Asha:['medio ambiente','observar la costa','hacer una exposición del litoral','recorrer el sendero costero','playa'],
 Mina:['animación','dibujar storyboards','terminar un cortometraje','crear un storyboard','cine'],
 Alba:['fotografía','preparar el anuario','guardar recuerdos de clase','hacer una foto del grupo','instituto'],
 Iris:['literatura','escribir relatos','terminar una historia','compartir un relato','biblioteca'],
 Noa:['comunicación','preparar entrevistas','grabar un programa escolar','hacer una entrevista','radio'],
 Nara:['dibujo','pintar en su cuaderno','terminar una ilustración','dibujar en familia','casa'],
 Mara:['repostería','preparar los pedidos','disfrutar de la tarde en familia','merendar en familia','cocina']
 };
 const safe=n=>!['Mara','Nara'].includes(n);
 const memory=n=>{record.social161??={};return record.social161[n]??={trust:0,met:0,topics:{},days:{},events:0,status:'conocido',mood:'tranquilo'}};
 function status(n){const p=memory(n);return p.status==='pareja'?'Pareja':p.status==='interes'?'Interés mutuo':p.trust>=8?'Amistad cercana':p.trust>=3?'Amistad':'Conocido'}
 function grant(n,key,value=1){let p=memory(n);if(p.days[key]===record.day)return false;p.days[key]=record.day;p.trust=Math.min(20,p.trust+value);if(p.status==='conocido'&&p.trust>=3)p.status='amistad';record.links[n]=Math.max(record.links[n]||0,Math.min(10,Math.floor(p.trust/2)));save();return true}
 function conversation(g,n){const p=memory(n),c=cast[n];if(!c)return false;const [interest,hobby,goal,event,place]=c;const activity=g.routines[n]?.activity||'Tiempo libre';let greeting=p.met?'Retomáis la conversación. '+n+' recuerda que ya habéis hablado antes.':n+' y Zen empiezan una conversación.';if(p.lastTopic)greeting+=' La última vez hablasteis de '+p.lastTopic+'.';if(p.lastDay&&record.day>p.lastDay+2)greeting+=' Han pasado unos días desde el último encuentro.';p.met++;p.lastDay=record.day;save();
 const ask=(type)=>{const repeat=p.topics[type]||0;p.topics[type]=repeat+1;p.lastTopic=type==='planes'?'sus planes':type==='aficion'?interest:'su día';const newPoint=grant(n,type,1);
 let texts=type==='aficion'?[n+' cuenta que disfruta de '+interest+' y explica cómo empezó.',n+' enseña a Zen algo que ha aprendido sobre '+interest+'.',n+' comparte una idea para '+goal+'.']:type==='planes'?[n+' quiere '+goal+'.',n+' está buscando una forma de '+goal+' con sus compañeros.',n+' recuerda que Zen se interesó por sus planes.']: [n+' comenta que hoy está '+activity.toLowerCase()+'.',n+' cuenta cómo le ha ido el día y pregunta por el de Zen.',n+' comparte una anécdota del instituto o del barrio.'];
 g.talk(n,texts[repeat%texts.length]+(newPoint?' Confianza +1.':''),[['Escuchar y apoyar',()=>{grant(n,'apoyo',1);p.mood='animado';save();g.talk(n,n+' agradece que Zen haya escuchado con atención.',[['Seguir hablando',()=>conversation(g,n)],['Despedirse',()=>{}]])}],['Volver',()=>conversation(g,n)],['Despedirse',()=>{}]]);save();};
 const shared=()=>{if(g.zone!==place){g.talk(n,n+' propone '+event+' en '+(zonasTitulo[place]||place)+'. ¿Reservar un rato?',p.trust>=3?[['Quedar allí',()=>{record.meet161??={};record.meet161[n]={zone:place,until:Math.min(1439,record.time+100),day:record.day};g.syncRoutines(true);g.via(place);let a=g.actions.find(a=>a.label===n);if(a)g.walk(a.x,a.y,a);g.say('Encuentro con '+n+' · '+zonasTitulo[place])}],['Otro día',()=>{}]]:[['Entendido',()=>{}]]);return}
 if(p.days.event===record.day){g.talk(n,'Ya habéis compartido una actividad hoy. Podéis quedar otro día.',[['Volver',()=>conversation(g,n)]]);return}
 grant(n,'event',2);p.events++;p.lastTopic=event;p.mood='contento';record.time=Math.min(1439,record.time+20);save();if(record.meet161?.[n])delete record.meet161[n];save();
 g.talk(n,'Zen y '+n+' pasan un rato '+hobby+'. Comparten '+event+' y terminan el día con un recuerdo agradable.',[['Continuar',()=>{}]]);
 };
 const feelings=()=>{if(!safe(n))return;if(p.status==='pareja'){g.talk('Relación',n+' y Zen siguen construyendo su relación con respeto y tiempo compartido.',[['Continuar',()=>{}],['Volver a ser amigos',()=>{p.status='amistad';save();g.say('Han decidido seguir como amigos.')}]]);return}if(p.trust<10||p.events<2){g.talk('Relación',n+' todavía quiere conocer mejor a Zen. La amistad necesita tiempo y actividades compartidas.',[['Respetar su decisión',()=>{}]]);return}if(p.status!=='interes'){p.status='interes';save();g.talk('Afinidad mutua','Zen y '+n+' descubren que se gustan. Acuerdan ir despacio y disfrutar de su amistad.',[['Dejar que siga creciendo',()=>{}]]);return}if(p.trust>=14&&p.events>=3){g.talk('Una decisión compartida','Zen y '+n+' han hablado sobre lo que sienten y ambos quieren empezar una relación.',[['Empezar una relación',()=>{p.status='pareja';save();g.say('Relación: pareja')}],['Seguir siendo amigos',()=>{p.status='amistad';save()}]]);}else g.talk('Afinidad mutua','Prefieren seguir conociéndose antes de tomar una decisión.',[['Entendido',()=>{}]])};
 g.talk(n,greeting+' '+activity+'.',[['Preguntar por su día',()=>ask('día')],['Hablar de '+interest,()=>ask('aficion')],['Preguntar por sus planes',()=>ask('planes')],['Compartir actividad',shared],...(safe(n)&&p.trust>=5?[['Hablar de sentimientos',feelings]]:[]),['Móvil',()=>g.ui.mobile(n)],['Despedirse',()=>{}]]);
 return true}
 return {conversation,status,memory,cast};
})();
