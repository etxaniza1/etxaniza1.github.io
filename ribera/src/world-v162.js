/* Extended districts are contiguous with the existing street; beach river has a real bridge. */
const World161=(()=>{
 const e=[[-3210,-498,240,136,704,1,'tower','TORRE ALBA',24],[-2880,-498,255,140,784,3,'tower','TORRE LUZ',28],[-3170,0,205,190,155,4,'cafe','BRISA'],[-2840,0,184,190,162,5,'cafe','CAFÉ'],[2600,-498,238,140,760,2,'tower','TORRE MAR',27],[2890,-498,265,135,848,1,'tower','TORRE CIELO',30],[2670,0,195,173,170,4,'cafe','PLAZA'],[2980,0,175,180,185,3,'cafe','MIRA'],[2730,-210,155,105,130,0,'cafe','KIOSCO']];
 const towers=e.map(([x,y,w,d,h,p,kind,sign,floors])=>({x,y,w,d,h,p,kind,sign,floors,newDistrict:true}));
 limites.centro=[-3200,3200,-482,259];limites.playa=[-2100,2100,-320,265];
 saltos.centro.push(['Barrio de las torres','centro',-2770,55],['Plaza del horizonte','centro',2820,55],['Paseo litoral','playa',-1760,180],['Parque','parque']);
 saltos.playa.push(['Paseo oeste','playa',-1760,180],['Puente del arroyo','playa',1450,151],['Costa este','playa',1890,170],['Ciudad','centro',2820,55]);
 saltos.instituto.push(['Laboratorio','laboratorio'],['Aula de arte','arte'],['Aula 2º A','aula2'],['Sala común','salaestudio']);
 fincas.playa.push(...casas([[-2070,0,180,106,132,5,'cafe','PASEO'],[1800,-82,172,140,144,2,'cafe','MIRADOR']]));
 zonasTitulo.torre='Vestíbulo residencial';zonasTitulo.terraza='Mirador de las torres';
 interiores.torre=['Vestíbulo residencial','centro','#97b4c6','#30607d',[]];interiores.terraza=['Mirador','centro','#97b4c6','#30607d',[]];
 for(let z of ['alaciencias','laboratorio','arte','aula2','salaestudio'])interiores[z]=[z,'instituto','#97b4c6','#30607d',[]];
 // Wide estuary: a sinuous bank, continuous water except for a walkable timber bridge.
 function riverCenter(y){return 1440+38*Math.sin((y+295)*.007)}
 function water(x,y){return Math.abs(x-riverCenter(y))<100 && !(y>=112&&y<=206)}
 const oldSand=sand;sand=function(r,rnd){oldSand(r,rnd);
 for(let y=-544;y<288;y+=3){let x=Math.round(riverCenter(y)),w=112+Math.floor(10*Math.cos(y*.014));r(x-w-10,y,2*w+20,3,'#da9670');r(x-w,y,2*w,3,'#7dc2bd');r(x-w+10,y,2*w-20,3,'#398b9d');r(x-w+40,y,2*w-80,3,'#317891');for(let j=0;j<4;j++)r(x-w+16+rnd(2*w-40),y,rnd(24)+3,1,'#a5e5d75c')}
 for(let y=108;y<208;y+=10){let x=riverCenter(y);r(x-145,y,290,10,'#4e3442');r(x-141,y+1,282,8,y%3?'#ae7955':'#c28959');r(x-141,y+1,282,1,'#e1b784');for(let q of [-138,138])r(x+q,y,4,10,'#744a43')}
 for(let x=-2180;x<2180;x+=16)if(Math.abs(x-riverCenter(227))>125)r(x,225,15,2,'#d7aa83');
 };
 function facade(a,side){if(!a.floors)return a.newDistrict?Tinta.face(a,side):Tinta.arquitectura(a,side);const {sheet,rect:r,box:b,text:t}=Tinta,w=side?a.d:a.w,h=a.h;
 return sheet(w,h+40,()=>{let colors=[['#263953','#65909e','#a6c4c6'],['#27334d','#8298a7','#bac9cd'],['#403b54','#857b93','#bfa9a4'],['#4b465a','#9a8293','#d9b7aa']][a.p%4];r(0,20,w,h+20,colors[0]);r(4,23,w-8,h+14,colors[1]);for(let f=0;f<a.floors;f++){let y=26+Math.floor(f*(h-62)/a.floors),height=Math.floor((h-62)/a.floors)-5;r(3,y,w-6,2,colors[2]);for(let x=10;x<w-15;x+=27){r(x,y+5,21,height,colors[0]);r(x+2,y+7,17,Math.max(3,height-4),(x*7+f*19)%9<3?'#ffcd90':'#42627a');r(x+4,y+7,2,Math.max(3,height-4),'#a6c7d988')}}for(let x of [3,w-9])r(x,24,7,h-25,colors[2]);r(0,14,w,10,colors[0]);r(3,14,w-6,3,colors[2]);r(w*.3,1,w*.4,13,colors[0]);r(0,h-18,w,58,colors[0]);if(!side){b(w/2-30,h-12,60,52,'#30445b');r(w/2-24,h-7,48,42,'#789ba8');r(w/2-2,h-7,4,42,'#263b4d');t(w/2,h-26,a.sign,'#f8e1b2',12);t(w/2,h-43,a.floors+' PLANTAS','#e9e9d8',10)}else r(0,20,w,h+20,'#162a4b33')})}
 function cityProps(put){for(let x of [-3090,-2810,-2690,2670,2830,3090]){put(x,72,'lamp','Farola');put(x,-339,'tree');put(x,219,'post')}
 // Todo queda en los claros entre edificios: nada dentro de una huella construida.
 for(let [x,y] of [[-3140,-225],[-2890,-126],[-2625,-250],[2650,-255],[3150,-215],[2985,-330]])put(x,y,'bench','Sentarse');
 for(let [x,y] of [[-3150,-325],[-2935,-95],[-2620,-330],[2690,-335],[2890,-95],[3170,-330]])put(x,y,'sakura');
 put(-2720,-265,'fuente','Fuente');put(3060,-262,'fuente','Fuente');put(2930,-225,'table','Merendar');put(3125,-345,'camera','Foto');put(-2960,-260,'hoop','Lanzar');put(2790,-335,'camera','Foto');
 put(3120,54,'panel','Paseo a la playa',null,'playa');put(-3110,57,'panel','Camino al parque',null,'parque')}
 function beachProps(add){for(let x of [-1950,-1700,-1420,1260,1780,2030]){add('playa',x,-97,'palma'+(Math.abs(x)%2));add('playa',x+55,43,'bench','Sentarse');add('playa',x,211,'lamp','Farola')}
 for(let x of [-1750,-1510,1830,2040])add('playa',x,-50,'sol1');add('playa',-1580,-106,'net','Sacar');add('playa',1920,41,'camera','Foto');add('playa',1335,153,'post','Puente');add('playa',1570,153,'post','Puente');add('playa',-2010,175,'panel','Paseo a la ciudad',{to:'centro'})}
 function scenery(r,rnd){r(-3090,-298,275,145,'#b5a494');r(-3087,-295,269,139,'#416877');r(-3084,-292,263,3,'#e1d7bc');r(-3084,-160,263,3,'#e1d7bc');r(-3084,-292,3,135,'#e1d7bc');r(-2824,-292,3,135,'#e1d7bc');r(-2955,-292,3,135,'#e1d7bc');for(let x of [-2715,3060]){r(x-95,-352,190,150,'#627b73');for(let y=-349;y<-209;y+=20)for(let u=x-90;u<x+90;u+=20)r(u,y,19,19,(u+y)%3?'#60746e':'#758079');r(x-95,-353,190,3,'#c7af91');r(x-95,-203,190,3,'#c7af91')}}
 // Ascensor: cada torre conserva su número real de plantas; todas comparten tres espacios comunes.
 const common={planta:'Rellano',vivienda:'Vivienda de muestra',vecinos:'Sala de vecinos',estudio:'Estudio compartido'};
 for(const [z,title] of Object.entries(common))interiores[z]=[title,'centro','#97b4c6','#30607d',[]];
 const finishes={planta:['hall','salon','cafe'],vivienda:['salon','mara','zen','cafe'],vecinos:['cafe','farol','salon'],estudio:['zen','farol','mara']};
 const tower=()=>towers.find(a=>a.floors&&a.sign===record.tower)||towers.find(a=>a.floors);
 const floor=()=>Math.max(1,Math.min(tower().floors-1,Math.floor(record.towerFloor)||1));
 const tidy=s=>s.charAt(0)+s.slice(1).toLowerCase();
 function enter(z){
  if(z==='torre'||z==='terraza'){zonasTitulo[z]=tidy(tower().sign.replace('TORRE ',''));zonasTitulo[z]='Torre '+zonasTitulo[z]+(z==='torre'?' · Vestíbulo':' · Mirador');return}
  if(!common[z])return;const n=floor(),list=finishes[z];
  FloorPlan.get(z).rooms[0].style=list[(n+tower().p)%list.length];
  zonasTitulo[z]=common[z]+' · Planta '+n;
 }
 function ride(g,n){
  const top=tower().floors,z=n<=0?'torre':n>=top?'terraza':'planta';if(z==='planta')record.towerFloor=n;
  const door=FloorPlan.get(z).links.find(a=>a.lift);g.via(z,door.x,52);g.say(zonasTitulo[z]);
 }
 function lift(g){
  const a=tower(),here=g.zone==='torre'?0:g.zone==='terraza'?a.floors:floor();
  const cell=(n,label,wide)=>'<button data-floor="'+n+'"'+(wide?' class="wide"':'')+(n===here?' disabled aria-current="true"':'')+'>'+label+'</button>';
  let html=cell(0,'Vestíbulo',true);for(let n=1;n<a.floors;n++)html+=cell(n,n);html+=cell(a.floors,'Mirador',true);
  g.ui.panel('Ascensor','<div class="lift">'+html+'</div>','TORRE '+a.sign.replace('TORRE ','')+' · '+a.floors+' PLANTAS');
  g.ui.o.querySelectorAll('[data-floor]').forEach(b=>b.onclick=()=>{g.ui.close();ride(g,Number(b.dataset.floor))});
 }
 return {towers,water,facade,cityProps,beachProps,scenery,enter,lift,ride,tower,floor}
})();
