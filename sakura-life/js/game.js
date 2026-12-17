/* Sakura Life — playable town build */
(function(){
"use strict";
var app=document.querySelector("#app"); if(!app)return;
var places=[
{id:"home",name:"Tu casa",icon:"🏡",x:90,y:95,desc:"Tu refugio. Descansa y organiza tu día.",actions:[["Descansar","rest"],["Ordenar habitación","tidy"]]},
{id:"school",name:"Instituto Sakura",icon:"🏫",x:320,y:82,desc:"Aprende cosas nuevas y conoce a tus compañeros.",actions:[["Estudiar","study"],["Hablar con compañeros","friends"],["Ayudar en clase","help"]]},
{id:"park",name:"Parque de los Cerezos",icon:"🌸",x:560,y:92,desc:"Un parque tranquilo bajo los cerezos.",actions:[["Pasear","walk"],["Dibujar el paisaje","draw"],["Charlar con alguien","friends"]]},
{id:"shop",name:"Tienda Neko",icon:"🏪",x:105,y:290,desc:"Pequeña tienda con objetos útiles y tentempiés.",actions:[["Comprar merienda · 5 monedas","snack"],["Mirar artículos","browse"]]},
{id:"cafe",name:"Cafetería Komorebi",icon:"🍡",x:330,y:300,desc:"Un lugar acogedor para hacer una pausa.",actions:[["Tomar un té · 4 monedas","tea"],["Conocer gente","friends"]]},
{id:"court",name:"Cancha deportiva",icon:"🏀",x:570,y:295,desc:"Entrena, juega y mejora tus habilidades.",actions:[["Practicar tiros","sport"],["Partido amistoso","match"]]}
];
var people=[
{id:"yui",name:"Yui",role:"Compañera de clase",x:276,y:180,emoji:"👧",lines:["¡Hola! ¿Has visto los cerezos del parque?","Estoy preparando un mural para clase. ¿Te apuntas?","¡Qué bien que hayas venido!"]},
{id:"ren",name:"Ren",role:"Compañero de clase",x:450,y:210,emoji:"🧑",lines:["¡Ey! Luego voy a practicar baloncesto.","¿Conoces ya todos los rincones del barrio?","Hoy hace un día genial para salir."]},
{id:"mika",name:"Mika",role:"Vecina",x:180,y:365,emoji:"👩",lines:["La cafetería tiene un té nuevo muy rico.","Me gusta pasear por aquí por las tardes."]}
];
function fresh(){return {day:1,minute:480,coins:25,energy:100,mood:82,knowledge:1,creativity:1,sports:1,kindness:1,location:"home",x:90,y:153,inventory:["Cuaderno"],friends:{yui:0,ren:0,mika:0},tasks:{visit:false,talk:false,activity:false},log:["Has llegado a Sakura Town. ¡Tu aventura comienza!"]};}
var state=fresh(),keys={},dialog=null,frame=0;
try{var old=JSON.parse(localStorage.getItem("sakura-life-save-v1"));if(old&&old.day)state=Object.assign(fresh(),old);}catch(e){}
function clamp(n,a,b){return Math.max(a,Math.min(b,n));}
function timeText(){return String(Math.floor(state.minute/60)%24).padStart(2,"0")+":"+String(state.minute%60).padStart(2,"0");}
function save(){try{localStorage.setItem("sakura-life-save-v1",JSON.stringify(state));}catch(e){}}
function log(s){state.log.unshift(s);state.log=state.log.slice(0,5);save();}
function current(){return places.find(function(p){return p.id===state.location;})||places[0];}
function advance(n){state.minute+=n;while(state.minute>=1440){state.minute-=1440;state.day++;state.energy=clamp(state.energy+35,0,100);state.mood=clamp(state.mood+15,0,100);state.tasks={visit:false,talk:false,activity:false};log("Ha comenzado un nuevo día. ¡Buenos días!");}}
function stat(k,n){state[k]=clamp(state[k]+n,0,100);}
function moveTo(p){state.location=p.id;state.x=p.x;state.y=p.y+58;state.tasks.visit=true;advance(8);log("Has llegado a "+p.name+".");render();}
function openDialog(title,body,buttons){dialog={title:title,body:body,buttons:buttons||[["Vale",closeDialog]]};renderDialog();}
function closeDialog(){dialog=null;renderDialog();}
function renderDialog(){var layer=document.querySelector("#dialog-layer");if(!layer)return;layer.innerHTML=dialog?'<div class="dialog-backdrop"><section class="dialog-card"><button class="dialog-x">×</button><p class="eyebrow">SAKURA LIFE</p><h2>'+dialog.title+'</h2><p>'+dialog.body+'</p><div class="dialog-actions">'+dialog.buttons.map(function(b,i){return '<button class="action-button" data-dialog="'+i+'">'+b[0]+'</button>';}).join("")+'</div></section></div>':"";if(dialog){layer.querySelector(".dialog-x").onclick=closeDialog;layer.querySelectorAll("[data-dialog]").forEach(function(b){b.onclick=function(){if(dialog)dialog.buttons[+b.dataset.dialog][1]();};});}}
function action(a){
var costs={rest:0,tidy:5,study:12,friends:8,help:10,walk:7,draw:8,snack:5,browse:0,tea:4,sport:12,match:15},cost=costs[a]||8;
if(state.energy<cost){openDialog("Necesitas descansar","Estás algo cansado. Vuelve a casa y descansa antes de continuar.");return;}
if(a==="snack"||a==="tea"){var price=a==="snack"?5:4;if(state.coins<price){openDialog("Te faltan monedas","Aún no tienes suficientes monedas. Completa actividades para conseguir algunas.");return;}state.coins-=price;state.inventory.push(a==="snack"?"Merienda":"Té");stat("energy",a==="snack"?16:8);stat("mood",8);log("Has comprado "+(a==="snack"?"una merienda":"un té")+".");}
else if(a==="rest"){stat("energy",45);stat("mood",5);log("Has descansado en casa.");}
else if(a==="tidy"){stat("mood",5);state.creativity++;log("Has ordenado tu habitación.");}
else if(a==="study"){stat("energy",-cost);state.knowledge++;stat("mood",2);state.coins+=3;log("Has estudiado y ganado 3 monedas.");}
else if(a==="friends"){stat("energy",-cost);stat("mood",12);state.tasks.talk=true;state.coins+=2;log("Has charlado un rato. +2 monedas.");}
else if(a==="help"){stat("energy",-cost);state.kindness++;stat("mood",8);state.coins+=4;log("Has ayudado en clase. +4 monedas.");}
else if(a==="walk"){stat("energy",-cost);stat("mood",14);log("Has disfrutado de un paseo.");}
else if(a==="draw"){stat("energy",-cost);state.creativity++;stat("mood",10);state.inventory.push("Boceto");log("Has creado un dibujo. Creatividad +1.");}
else if(a==="browse"){openDialog("Tienda Neko","La tienda está llena de pequeños objetos. Vuelve cuando quieras comprar algo.");return;}
else if(a==="sport"||a==="match"){stat("energy",-cost);state.sports++;stat("mood",12);log("Has practicado deporte. Habilidad deportiva +1.");}
state.tasks.activity=true;advance(20);save();render();
}
function talk(person){state.tasks.talk=true;state.friends[person.id]=Math.min(5,(state.friends[person.id]||0)+1);stat("mood",7);advance(6);var line=person.lines[(state.friends[person.id]-1)%person.lines.length];log("Has hablado con "+person.name+". Vuestra amistad ha crecido.");save();render();openDialog(person.name+" · "+person.role,line,[["Seguir hablando",function(){closeDialog();action("friends");}],["Despedirse",closeDialog]]);}
function meter(label,value,color){return '<div class="stat"><span>'+label+'</span><b>'+value+'%</b><i><em style="width:'+value+'%;background:'+color+'"></em></i></div>';}
function drawWorld(){
var c=document.querySelector("#town-canvas");if(!c)return;var x=c.getContext("2d"),w=c.width,h=c.height;x.clearRect(0,0,w,h);x.fillStyle="#8cae79";x.fillRect(0,0,w,h);
for(var yy=0;yy<h;yy+=32)for(var xx=0;xx<w;xx+=32){x.fillStyle=((xx+yy)/32)%2?"#8caf78":"#86a974";x.fillRect(xx,yy,32,32);}
x.fillStyle="#d8c99e";x.fillRect(0,205,w,66);x.fillRect(225,0,62,h);x.fillRect(485,0,58,h);
function building(bx,by,bw,bh,wall,roof,label){x.fillStyle="#0003";x.fillRect(bx+7,by+bh-2,bw,bh/5);x.fillStyle=roof;x.fillRect(bx-5,by-12,bw+10,23);x.fillStyle=wall;x.fillRect(bx,by,bw,bh);x.fillStyle="#e9dfc2";x.fillRect(bx+bw*.38,by+bh*.52,bw*.24,bh*.48);x.fillStyle="#9ec6c6";x.fillRect(bx+10,by+22,22,18);x.fillRect(bx+bw-32,by+22,22,18);x.fillStyle="#fff";x.font="bold 11px sans-serif";x.textAlign="center";x.fillText(label,bx+bw/2,by+bh+16);}
building(38,40,105,82,"#e8c9a8","#a9685c","CASA");building(345,35,112,92,"#d7e0d4","#647d91","INSTITUTO");building(600,38,95,78,"#ead3b0","#bd8568","PARQUE");building(45,305,108,75,"#e4c6a0","#a77c52","TIENDA");building(340,305,110,75,"#f0d7b8","#a66f59","CAFÉ");building(595,305,100,75,"#d7dfca","#637e82","CANCHA");
[[180,100],[520,120],[180,300],[520,350],[285,350],[555,245]].forEach(function(t){x.fillStyle="#76533f";x.fillRect(t[0]-4,t[1],8,22);x.fillStyle="#e7a5bb";x.fillRect(t[0]-17,t[1]-13,34,25);x.fillStyle="#f5c2cf";x.fillRect(t[0]-9,t[1]-20,18,14);});
people.forEach(function(p,i){x.fillStyle="#0003";x.fillRect(p.x-8,p.y+22,18,5);x.fillStyle=["#e9b5a9","#8299bb","#d5a5c1"][i];x.fillRect(p.x-7,p.y,15,20);x.fillStyle="#f0c8a9";x.fillRect(p.x-6,p.y-11,13,12);x.fillStyle="#42352f";x.fillRect(p.x-7,p.y-13,15,5);x.font="10px sans-serif";x.textAlign="center";x.fillStyle="#26372d";x.fillText(p.name,p.x,p.y-18);});
x.fillStyle="#0004";x.fillRect(state.x-9,state.y+22,20,6);x.fillStyle="#f3d18c";x.fillRect(state.x-8,state.y-12,16,16);x.fillStyle="#3d5265";x.fillRect(state.x-9,state.y+4,18,18);x.fillStyle="#2e2a2b";x.fillRect(state.x-8,state.y-15,16,6);x.fillStyle="#fff";x.fillRect(state.x-4,state.y-5,2,2);x.fillRect(state.x+3,state.y-5,2,2);
}
function render(){
var p=current();
app.innerHTML='<section class="game-shell"><header class="topbar"><div class="brand"><span>桜</span><strong>SAKURA LIFE</strong></div><div class="date-pill">🌸 DÍA '+state.day+' <b>'+timeText()+'</b></div><div class="wallet">🪙 <b>'+state.coins+'</b></div></header><div class="game-layout"><aside class="profile-panel"><p class="eyebrow">TU PERSONAJE</p><div class="avatar">🙂</div><h2>Alex</h2><p class="muted">Estudiante · 13 años</p>'+meter("Energía",state.energy,"#a7d6a0")+meter("Ánimo",state.mood,"#f2a9b8")+'<div class="skill-list"><p class="eyebrow">HABILIDADES</p><div>📚 Conocimiento <b>'+state.knowledge+'</b></div><div>🎨 Creatividad <b>'+state.creativity+'</b></div><div>🏀 Deporte <b>'+state.sports+'</b></div><div>💚 Amabilidad <b>'+state.kindness+'</b></div></div><div class="inventory"><p class="eyebrow">MOCHILA · '+state.inventory.length+'</p><div>'+state.inventory.map(function(v){return '<span>'+v+'</span>';}).join("")+'</div></div></aside><main class="play-area"><div class="world-heading"><div><p class="eyebrow">SAKURA TOWN · PRIMAVERA</p><h1>Tu pequeño mundo</h1><p class="muted">Muévete con WASD o las flechas. También puedes hablar con los personajes desde el panel Personas.</p></div><div class="weather">☀️ <span>18°<small>Despejado</small></span></div></div><div class="canvas-wrap"><canvas id="town-canvas" width="740" height="430"></canvas><div class="map-label">📍 '+p.name+'</div></div><div class="mobile-controls"><button data-move="up">▲</button><div><button data-move="left">◀</button><button data-move="down">▼</button><button data-move="right">▶</button></div></div><div class="world-columns"><section class="panel"><div class="panel-title"><h2>Lugares</h2><span>Explora el barrio</span></div><div class="place-list">'+places.map(function(q){return '<button data-go="'+q.id+'" class="'+(q.id===state.location?"selected":"")+'"><span>'+q.icon+'</span><b>'+q.name+'</b><small>Ir →</small></button>';}).join("")+'</div></section><section class="panel"><div class="panel-title"><h2>'+p.icon+' '+p.name+'</h2><span>Actividades</span></div><p class="place-description">'+p.desc+'</p><div class="activity-list">'+p.actions.map(function(a){return '<button data-action="'+a[1]+'">'+a[0]+' <span>＋</span></button>';}).join("")+'</div><div class="panel-title people-title"><h2>Personas</h2><span>Haz amistades</span></div><div class="people-list">'+people.map(function(q){return '<button data-person="'+q.id+'"><span>'+q.emoji+'</span><b>'+q.name+'</b><small>♡ '+(state.friends[q.id]||0)+'</small></button>';}).join("")+'</div></section></div><section class="journal"><div class="panel-title"><h2>Diario</h2><span>Lo que va pasando</span></div>'+state.log.map(function(q){return '<p>✦ '+q+'</p>';}).join("")+'</section></main></div><div id="dialog-layer"></div></section>';
drawWorld();
app.querySelectorAll("[data-go]").forEach(function(b){b.onclick=function(){moveTo(places.find(function(q){return q.id===b.dataset.go;}));};});
app.querySelectorAll("[data-action]").forEach(function(b){b.onclick=function(){action(b.dataset.action);};});
app.querySelectorAll("[data-person]").forEach(function(b){b.onclick=function(){talk(people.find(function(q){return q.id===b.dataset.person;}));};});
app.querySelectorAll("[data-move]").forEach(function(b){b.onpointerdown=function(){keys[b.dataset.move]=true;};});
renderDialog();
}
function welcome(){app.innerHTML='<section class="loading-screen"><div class="logo-mark">桜</div><p class="eyebrow">TU HISTORIA EMPIEZA AQUÍ</p><h1>Sakura Life</h1><p class="subtitle">Un pequeño mundo lleno de posibilidades.</p><button class="start-button" id="new-game">Comenzar aventura <span>→</span></button><button class="continue-button" id="continue-game">Continuar partida guardada</button><p class="loading-note">Día '+state.day+' · Primavera · '+timeText()+'</p></section>';document.querySelector("#new-game").onclick=function(){state=fresh();save();render();};document.querySelector("#continue-game").onclick=render;}
function tick(){if(document.querySelector("#town-canvas")){var dx=(keys.right||keys.d?1:0)-(keys.left||keys.a?1:0),dy=(keys.down||keys.s?1:0)-(keys.up||keys.w?1:0);if(dx||dy){state.x=clamp(state.x+dx*2,15,725);state.y=clamp(state.y+dy*2,28,410);if(++frame%3===0)drawWorld();}}requestAnimationFrame(tick);}
window.addEventListener("keydown",function(e){var k=e.key.toLowerCase();if(["arrowup","arrowdown","arrowleft","arrowright"," "].includes(k))e.preventDefault();keys[{arrowup:"up",arrowdown:"down",arrowleft:"left",arrowright:"right"}[k]||k]=true;});
window.addEventListener("keyup",function(e){var k=e.key.toLowerCase();keys[{arrowup:"up",arrowdown:"down",arrowleft:"left",arrowright:"right"}[k]||k]=false;});
window.addEventListener("pointerup",function(){keys={};});window.addEventListener("beforeunload",save);
welcome();tick();
})();