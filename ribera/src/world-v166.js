/* Accesos del mapa, arroyo de la playa y ascensor de las torres. */
const World161=(()=>{
 const towers=[['TORRE ALBA',24],['TORRE LUZ',28],['TORRE MAR',27],['TORRE CIELO',30]].map(([sign,floors])=>({sign,floors}));
 saltos.centro.push(['Barrio de las torres','centro',-2770,55],['Plaza del horizonte','centro',2820,55],['Paseo litoral','playa',-1760,180],['Parque','parque']);
 saltos.playa.push(['Paseo oeste','playa',-1760,180],['Puente del arroyo','playa',1450,151],['Costa este','playa',1890,170],['Ciudad','centro',2820,55]);
 saltos.instituto.push(['Laboratorio','laboratorio'],['Aula de arte','arte'],['Aula 2º A','aula2'],['Sala común','salaestudio']);
 zonasTitulo.torre='Vestíbulo residencial';zonasTitulo.terraza='Mirador de las torres';
 interiores.torre=['Vestíbulo residencial','centro','#97b4c6','#30607d',[]];interiores.terraza=['Mirador','centro','#97b4c6','#30607d',[]];
 for(let z of ['alaciencias','laboratorio','arte','aula2','salaestudio'])interiores[z]=[z,'instituto','#97b4c6','#30607d',[]];
 // Wide estuary: a sinuous bank, continuous water except for a walkable timber bridge.
 function riverCenter(y){return 1440+38*Math.sin((y+295)*.007)}
 function water(x,y){return Math.abs(x-riverCenter(y))<100 && !(y>=112&&y<=206)}
 // Ascensor: cada torre conserva su número real de plantas; todas comparten tres espacios comunes.
 const common={planta:'Rellano',vivienda:'Vivienda de muestra',vecinos:'Sala de vecinos',estudio:'Estudio compartido'};
 for(const [z,title] of Object.entries(common))interiores[z]=[title,'centro','#97b4c6','#30607d',[]];
 const tower=()=>towers.find(a=>a.floors&&a.sign===record.tower)||towers.find(a=>a.floors);
 const floor=()=>Math.max(1,Math.min(tower().floors-1,Math.floor(record.towerFloor)||1));
 const tidy=s=>s.charAt(0)+s.slice(1).toLowerCase();
 function enter(z){
  if(z==='torre'||z==='terraza'){zonasTitulo[z]=tidy(tower().sign.replace('TORRE ',''));zonasTitulo[z]='Torre '+zonasTitulo[z]+(z==='torre'?', vestíbulo':', mirador');return}
  if(!common[z])return;zonasTitulo[z]=common[z]+', planta '+floor();
 }
 function ride(g,n){
  const top=tower().floors,z=n<=0?'torre':n>=top?'terraza':'planta';if(z==='planta')record.towerFloor=n;
  const p=FloorPlan.get(z),door=p.links.find(a=>a.lift);g.via(z,...FloorPlan.settle(p,door.x,door.y+8));g.say(zonasTitulo[z]);
 }
 function lift(g){
  const a=tower(),here=g.zone==='torre'?0:g.zone==='terraza'?a.floors:floor();
  const cell=(n,label,wide)=>'<button data-floor="'+n+'"'+(wide?' class="wide"':'')+(n===here?' disabled aria-current="true"':'')+'>'+label+'</button>';
  let html=cell(0,'Vestíbulo',true);for(let n=1;n<a.floors;n++)html+=cell(n,n);html+=cell(a.floors,'Mirador',true);
  g.ui.panel('Ascensor','<div class="lift">'+html+'</div>',{sub:'Torre '+tidy(a.sign.replace('TORRE ',''))+', '+a.floors+' plantas'});
  g.ui.o.querySelectorAll('[data-floor]').forEach(b=>b.onclick=()=>{g.ui.close();ride(g,Number(b.dataset.floor))});
 }
 return {towers,water,enter,lift,ride,tower,floor}
})();
