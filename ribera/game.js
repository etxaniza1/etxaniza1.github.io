'use strict';
const $=s=>document.querySelector(s),canvas=$('canvas'),ctx=canvas.getContext('2d'),dialog=$('article'),action=$('#action'),pad=$('#pad'),knob=$('#knob');
const keys=new Set(),clamp=(n,a,b)=>Math.max(a,Math.min(n,b)),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
let area=0,x=509,y=429,dir=0,flip=false,steps=0,t=0,last=0,joy=[0,0],finger=null,images,maps,quest=0,snack=false;
const names=['Ribera','Aula 2B','Instituto','Mika 24/7','Club del lago'];
const prompts=['Busca el mapa en el aula 2B','Lleva el mapa al club del lago','Mapa entregado · Explora Ribera'];
const actors=[[0,767,424,0,'Nora','El aula está subiendo la escalera del instituto.'],[0,958,737,1,'Lía','Baja al muelle. Desde allí se ven los peces entre los reflejos.'],[4,167,365,2,'Mika','¿Has visto el mapa del lago? Se me olvidó en la mesa del profe.']];
function hud(){$('#goal').innerHTML='<strong>'+names[area]+'</strong> · '+prompts[quest]}
function reset(){keys.clear();finger=null;joy=[0,0];knob.style.transform=''}
function say(who,msg){reset();dialog.innerHTML='<strong>'+who+'</strong><br>'+msg+'　▾';dialog.hidden=false;document.body.classList.add('talking')}
function closeBox(){dialog.hidden=true;document.body.classList.remove('talking')}
function nearby(){
 const objects=maps[area].layers[2].objects.concat(actors.filter(a=>a[0]===area).map(a=>({x:a[1],y:a[2],name:'Hablar',a})));
 return objects.filter(o=>dist(o,{x,y})<(o.width||53)).sort((a,b)=>dist(a,{x,y})-dist(b,{x,y}))[0]
}
function interact(){
 if(!dialog.hidden)return closeBox();
 const o=nearby();if(!o)return say(names[area],'Acércate a una puerta, persona u objeto marcado con un rombo dorado.');
 if(o.a){if(area===4&&quest===1){quest=2;hud();return say('Mika','¡Lo encontraste! Ya podemos marcar la ruta del club. Gracias, Zen.')}return say(o.a[4],o.a[5])}
 if(o.type==='door'){[area,x,y,dir]=o.properties[0].value.split(',').map(Number);reset();hud();return}
 if(o.name==='Mapa'){if(!quest){quest=1;hud();return say('Mapa del lago','Lo guardas en la mochila. Sal del instituto y baja las escaleras del paseo. El club está junto al muelle.')}return say('Aula 2B','En la mesa solo queda una caja de tizas.')}
 if(o.name==='Merienda'){say('Mika 24/7',snack?'Ya has recogido tu merienda de hoy.':'El dependiente te ofrece una mandarina de la cosecha de otoño.');snack=true;return}
 say(o.name,o.properties[0].value)
}
function valid(u,v){
 return maps[area].layers[1].objects.some(r=>u>=r.x&&u<=r.x+r.width&&v>=r.y&&v<=r.y+r.height)
}
function move(dt){
 if(!dialog.hidden||innerHeight>innerWidth)return false;
 const k=(a,b)=>+(keys.has(a)||keys.has(b));
 let u=k('ArrowRight','KeyD')-k('ArrowLeft','KeyA')+joy[0],v=k('ArrowDown','KeyS')-k('ArrowUp','KeyW')+joy[1];
 if(!u&&!v)return false;
 dir=Math.abs(u)>Math.abs(v)?1:v>0?0:2;flip=dir===1&&u<0;
 const pace=dt*(area===0?156:174)/Math.max(1,Math.hypot(u,v)),ox=x,oy=y;
 for(let j=0;j<3;j++){if(valid(x+pace*u/3,y))x+=pace*u/3;if(valid(x,y+pace*v/3))y+=pace*v/3}
 const delta=Math.hypot(x-ox,y-oy);steps+=delta;return delta>0
}
function frame(now){
 const dt=Math.min(.04,(now-last)/1000);last=now;t+=dt;
 const moving=move(dt),bg=images[area],w=canvas.width,h=canvas.height;
 const scale=Math.max(w/bg.width,h/bg.height,h/(area?490:525));
 const left=clamp(x*scale-w/2,0,bg.width*scale-w),top=clamp(y*scale-h*.56,0,bg.height*scale-h);
 ctx.setTransform(scale,0,0,scale,-Math.round(left),-Math.round(top));ctx.imageSmoothingEnabled=false;
 ctx.drawImage(bg,0,0);
 const near=nearby();action.textContent=near?near.name:'Acción';action.classList.toggle('ready',!!near);
 const idle=Math.floor(t*2.7)%6;
 const chars=actors.filter(a=>a[0]===area).map(a=>[...a,0,false,idle]);
 chars.push([area,x,y,3,'','',dir,flip,moving?6+Math.floor(steps/9)%12:idle]);
 for(const [,u,v,id,,,d,f,i] of chars.sort((a,b)=>a[2]-b[2])){
  ctx.save();ctx.translate(Math.round(u),Math.round(v));ctx.fillStyle='#27163159';ctx.beginPath();ctx.ellipse(0,-2,15,4,0,0,7);ctx.fill();
  ctx.scale(f?-1:1,1);if(area)ctx.scale(1.35,1.35);ctx.drawImage(images[5],48*i,80*(id*3+d),48,80,-24,-78,48,80);ctx.restore()
 }
 // Reponer el primer plano delante de los pies al caminar detrás de la barandilla.
 if(!area)for(const [u,b] of [[0,299],[402,684],[1199,337]])ctx.drawImage(bg,u,438,b,47,u,438,b,47);
 for(const o of maps[area].layers[2].objects){
  if(o.name==='Mapa'&&quest)continue;
  const u=o.x,v=o.y-32+Math.round(3*Math.sin(t*3));
  ctx.beginPath();ctx.moveTo(u,v-8);ctx.lineTo(u+6,v);ctx.lineTo(u,v+8);ctx.lineTo(u-6,v);ctx.closePath();ctx.fillStyle='#ffda78';ctx.fill();ctx.strokeStyle='#462e29';ctx.lineWidth=2;ctx.stroke()
 }
 requestAnimationFrame(frame)
}
function resize(){canvas.width=innerWidth;canvas.height=innerHeight;reset()}
window.onresize=resize;window.onblur=reset;resize();
onkeydown=e=>{if(!maps||e.target.tagName==='BUTTON'&&e.code==='Enter')return;if(['KeyE','Space','Enter'].includes(e.code)){e.preventDefault();if(!e.repeat)interact()}else if(e.code==='Escape')closeBox();else keys.add(e.code)};
onkeyup=e=>keys.delete(e.code);
pad.onpointerdown=e=>{finger=e.pointerId;pad.setPointerCapture(finger);pad.onpointermove(e)};
pad.onpointermove=e=>{if(finger!==e.pointerId)return;const b=pad.getBoundingClientRect(),u=e.clientX-b.x-b.width/2,v=e.clientY-b.y-b.height/2,r=Math.hypot(u,v),m=Math.max(r,b.width*.31);joy=[u/m,v/m].map(n=>Math.abs(n)<.23?0:n);knob.style.transform='translate('+u/m*60+'%,'+v/m*60+'%)'};
pad.onlostpointercapture=reset;pad.onpointerup=reset;pad.onpointercancel=reset;
action.onclick=()=>maps&&interact();dialog.onclick=closeBox;
$('#help').onclick=()=>say('Club del lago','Muévete con el joystick o las flechas. Junto al rombo dorado pulsa Acción o E. Busca el mapa en el instituto y entrégaselo a Mika en la caseta del parque.');
$('#full').onclick=async()=>{try{if(document.fullscreenElement)return await document.exitFullscreen();await document.documentElement.requestFullscreen();await screen.orientation?.lock?.('landscape').catch(()=>{})}catch{say('Pantalla completa','Gira el móvil y oculta la barra del navegador.')}};
elAula();
function elAula(){document.getElementById("aula").onclick=()=>{try{sessionStorage.setItem("ribera-v1",JSON.stringify({area,x,y,dir,quest,snack}))}catch{}location.href="aula/"}}
async function start(){
 const files=['ribera','sala0','sala1','sala2','sala3'];
 images=await Promise.all([...files.map(s=>s+'.webp'),'motion.png'].map(async s=>{const i=new Image();i.src=s;await i.decode();return i}));
 maps=await Promise.all(files.map(s=>fetch(s+'.tmj').then(r=>r.json())));
 try{const saved=JSON.parse(sessionStorage.getItem("ribera-v1"));if(saved){({area,x,y,dir,quest,snack}=saved);sessionStorage.removeItem("ribera-v1")}}catch{}
 hud();requestAnimationFrame(frame)
}
start().catch(()=>$('#goal').textContent='Error al cargar el barrio. Recarga la página.');
