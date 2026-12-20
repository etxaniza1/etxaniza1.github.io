'use strict';
const $=id=>document.getElementById(id),copy=d=>JSON.parse(JSON.stringify(d));
const initial=()=>({version:1,plans:copy(FloorPlan.rawHouse),assets:[]});
let doc=Draft.active?copy(Draft.active):initial(),floor=0,tool='select',selection=null,placing=null,drag=null,ghost=null,ready=false,view=null,history=[],future=[],dirty=false,toastTimer,zoneChoice='casa',pointChoice='spawn',doorWidth=72,rugColor='#87967a';
const canvas=$('canvas'),ctx=canvas.getContext('2d'),imgs=new Map(),atlas=new Image(),hero=new Image();
const names={couch:'Sofá',armchair:'Sillón',coffee:'Mesa baja',tv:'Televisión',books:'Estantería',radio:'Radio',bedzen:'Cama azul',bednara:'Cama rosa',bedmara:'Cama doble',closet:'Armario',pc:'Escritorio PC',chair:'Silla',counterSink:'Fregadero',counterStove:'Cocina',fridge:'Nevera',counter:'Encimera',table:'Mesa comedor',bath:'Bañera',wc:'Inodoro',sink:'Lavabo',plant:'Planta',nightstand:'Mesilla',shoeRack:'Zapatero',guitar:'Guitarra',bear:'Peluche',artdesk:'Escritorio arte',vanity:'Tocador'};
const roomNames={casa:'Salón / entrada',aseo:'Baño',cocina:'Cocina',zen:'Zen',nara:'Nara',mara:'Mara',piso:'Pasillo'};
const actionLabels={couch:'Sentarse',armchair:'Sentarse',coffee:'Merendar',books:'Leer',radio:'Receptor',bedzen:'Dormir',bednara:'Cama',bedmara:'Cama',closet:'Armario',pc:'Ordenador',chair:'Sentarse',counterSink:'Lavarse',counterStove:'Preparar',fridge:'Nevera',counter:'Preparar',table:'Comer',bath:'Bañera',wc:'Cisterna',sink:'Lavarse',guitar:'Guitarra',bear:'Peluche',artdesk:'Dibujar',vanity:'Escribir'};
const selected=()=>{const p=doc.plans[floor];if(!selection)return null;return selection.kind==='point'?selection:p[selection.kind]?.[selection.i]||null};
function say(msg){$('toast').hidden=false;$('toast').textContent=msg;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,3500)}
function snapshot(){return JSON.stringify(doc)}
function change(before){if(before===snapshot())return;history.push(before);if(history.length>60)history.shift();future=[];dirty=true;updateButtons()}
function restoreState(raw){doc=JSON.parse(raw);selection=null;placing=null;loadAssets();palette();inspect();render();dirty=true;updateButtons()}
function undo(){if(!history.length)return;future.push(snapshot());restoreState(history.pop())}
function redo(){if(!future.length)return;history.push(snapshot());restoreState(future.pop())}
function updateButtons(){$('undo').disabled=!history.length;$('redo').disabled=!future.length;$('save').textContent=dirty?'Guardar borrador *':'Guardar borrador';$('remove').disabled=!selection||selection.kind==='point'}
function loadAssets(){for(const a of doc.assets){if(!imgs.has(a.id)){const im=new Image();im.onload=()=>{palette();render()};im.src=a.data;imgs.set(a.id,im)}}}
function assetURL(k){if(k.startsWith('custom:'))return doc.assets.find(a=>a.id===k)?.data;const d=HomeArt.coords[k];if(!d||!atlas.complete)return '';const [x,y,w,h]=d,c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(atlas,x,y,w,h,0,0,w,h);return c.toDataURL()}
const urlCache=new Map();
function name(k){return names[k]||doc.assets.find(a=>a.id===k)?.name||k}
function palette(){const root=$('palette');root.replaceChildren();let terms=$('search').value.toLowerCase();for(const k of [...Draft.builtins,...doc.assets.map(a=>a.id)]){if(!name(k).toLowerCase().includes(terms))continue;const b=document.createElement('button');b.className='asset'+(k===placing?' active':'');const image=document.createElement('img');image.alt='';if(!urlCache.has(k)||k.startsWith('custom:'))urlCache.set(k,assetURL(k));image.src=urlCache.get(k)||'';const span=document.createElement('span');span.textContent=name(k);b.append(image,span);b.onclick=()=>{placing=k;setTool('place');palette()};root.append(b)}}
function setTool(t){tool=t;drag=null;ghost=null;if(t!=='place')placing=null;document.querySelectorAll('[data-tool]').forEach(b=>b.classList.toggle('active',b.dataset.tool===t));toolSettings();render();palette()}
function toolSettings(){const r=$('toolSettings');r.replaceChildren();const info=document.createElement('span');
 const select=(options,val,onchange)=>{let e=document.createElement('select');for(const [v,label] of options){const op=document.createElement('option');op.value=v;op.textContent=label;e.append(op)}e.value=val;e.onchange=()=>onchange(e.value);r.append(e)};
 if(tool==='room'){info.textContent='Arrastra un rectángulo. Zona:';r.append(info);select(Draft.ids[floor].map(z=>[z,roomNames[z]]),zoneChoice,v=>zoneChoice=v)}
 else if(tool==='door'){info.textContent='Toca una unión de paredes. Ancho:';r.append(info);const input=document.createElement('input');input.type='number';input.min=32;input.max=160;input.value=doorWidth;input.onchange=()=>doorWidth=Math.max(32,Math.min(160,+input.value||72));r.append(input)}
 else if(tool==='rug'){info.textContent='Arrastra un rectángulo de alfombra.';const e=document.createElement('input');e.type='color';e.value=rugColor;e.oninput=()=>rugColor=e.value;r.append(info,e)}
 else if(tool==='spawn'){info.textContent='Coloca:';r.append(info);select([['spawn','Aparición de habitación'],['stairs','Escaleras'],['landing','Descansillo'],...(floor?[]:[['exit','Salida']])],pointChoice,v=>pointChoice=v)}
 else {info.textContent=tool==='pan'?'Arrastra para recorrer el mapa ampliado.':tool==='place'?'Colocar '+name(placing)+' · toca sobre el suelo. Esc cancela.':'Arrastra muebles para moverlos. Selecciona habitaciones y puertas en la lista.';r.append(info)}}
function choose(kind,i){selection={kind,i};placing=null;tool='select';document.querySelectorAll('[data-tool]').forEach(b=>b.classList.toggle('active',b.dataset.tool==='select'));toolSettings();inspect();render();updateButtons()}
function addInput(parent,label,type,value,fn,opts={}){const wrap=document.createElement('label');wrap.className='field'+(opts.full?' full':'');wrap.textContent=label;let e;if(opts.options){e=document.createElement('select');for(const [v,l] of opts.options){const o=document.createElement('option');o.value=v;o.textContent=l;e.append(o)}e.value=value}else{e=document.createElement('input');e.type=type;if(type==='checkbox')e.checked=value;else e.value=value??'';if(type==='number'){e.min=opts.min??0;e.max=opts.max??1800;e.step=opts.step??1}}e.onchange=()=>{const old=snapshot();let v=type==='number'?+e.value:type==='checkbox'?e.checked:e.value;if(type==='number')v=Math.max(+e.min,Math.min(+e.max,v));fn(v);change(old);render();inspect()};wrap.append(e);parent.append(wrap)}
function inspect(){const r=$('inspector');r.replaceChildren();const a=selected();if(!a){let p=document.createElement('p');p.className='hint';p.textContent='Selecciona un mueble, habitación o puerta para editarlo.';r.append(p);layers();return}
 const heading=document.createElement('b');heading.textContent=selection.kind==='items'?name(a.k):selection.kind==='rooms'?roomNames[a.id]:selection.kind==='open'?'Puerta':selection.kind==='rugs'?'Alfombra':'Punto';r.append(heading);const form=document.createElement('div');form.className='form-grid';form.style.marginTop='12px';r.append(form);const p=doc.plans[floor];
 if(selection.kind==='items'){
  for(const key of ['x','y'])addInput(form,key.toUpperCase(),'number',a[key],v=>{a[key]=v;const rr=room(p,a.x,a.y);if(rr)a.room=rr.id});
  const d=HomeArt.coords[a.k]||[0,0,60,60],fp=HomeArt.footprint(a)||[d[2],24];
  addInput(form,'Ancho','number',a.width||d[2],v=>a.width=v,{min:4,max:500});
  addInput(form,'Alto','number',a.height||d[3],v=>a.height=v,{min:4,max:500});
  addInput(form,'Prof. colisión','number',a.depth||fp[1],v=>a.depth=v,{min:4,max:500});
  addInput(form,'Bloquea paso','checkbox',a.solid!==false,v=>a.solid=v);
  addInput(form,'Espejo','checkbox',!!a.flip||a.facing==='right',v=>{a.flip=v;delete a.facing});
  if(!a.k.startsWith('custom:'))addInput(form,'Interacción','checkbox',!!a.label,v=>{a.label=v?actionLabels[a.k]:undefined});
  const b=document.createElement('button');b.textContent='Duplicar';b.onclick=()=>{const old=snapshot();p.items.push({...a,x:a.x+12,y:a.y+12});selection.i=p.items.length-1;change(old);render();inspect()};r.append(b);
  }else if(selection.kind==='rooms'){
    for(const key of ['x','y','w','h'])addInput(form,({x:'X',y:'Y',w:'Ancho',h:'Fondo'})[key],'number',a[key],v=>a[key]=v,{min:['w','h'].includes(key)?24:0,max:['w','h'].includes(key)?1200:1600});
    addInput(form,'Acabado','text',a.style,v=>a.style=v,{full:true,options:Draft.styles.map(v=>[v,({hall:'Entrada / pasillo',salon:'Salón',stairs:'Escalera'})[v]||roomNames[v]||v])});
  }else if(selection.kind==='open'){
    addInput(form,'Eje','text',a.axis,v=>a.axis=v,{options:[['h','Horizontal'],['v','Vertical']]});
    addInput(form,'Pared','number',a.line,v=>a.line=v);addInput(form,'Desde','number',a.a,v=>a.a=Math.min(v,a.b-12));addInput(form,'Hasta','number',a.b,v=>a.b=Math.max(a.a+12,v))
  }else if(selection.kind==='rugs'){for(const [i,l] of [[1,'X'],[2,'Y'],[3,'Ancho'],[4,'Fondo']])addInput(form,l,'number',a[i],v=>a[i]=v,{min:i>2?12:0,max:1600});addInput(form,'Color','color',a[5],v=>a[5]=v,{full:true})}
 layers();updateButtons();
}
function layers(){const r=$('layers');r.className='layer-list';r.replaceChildren();const p=doc.plans[floor];for(const [kind,title,fn] of [['rooms','Habitaciones',a=>roomNames[a.id]+' · '+a.style],['open','Puertas',(a,i)=>'Puerta '+(i+1)],['rugs','Alfombras',(a,i)=>'Alfombra '+(i+1)],['items','Muebles',a=>name(a.k)]]){let h=document.createElement('h3');h.textContent=title;r.append(h);p[kind].forEach((a,i)=>{const b=document.createElement('button');b.textContent=fn(a,i);b.classList.toggle('active',selection?.kind===kind&&selection.i===i);b.onclick=()=>choose(kind,i);r.append(b)})}}
function remove(){const p=doc.plans[floor],a=selected();if(!a||selection.kind==='point')return;if(selection.kind==='rooms'&&p.rooms.filter(r=>r.id===a.id).length===1){say('Tiene que quedar al menos una sala de cada zona narrativa.');return}const old=snapshot();p[selection.kind].splice(selection.i,1);selection=null;change(old);inspect();render()}
const room=(p,x,y)=>p.rooms.find(r=>x>=r.x&&x<=r.x+r.w&&y>=r.y&&y<=r.y+r.h);
function sceneFor(p){
 const world={};for(const z of p.zones)world[z]={things:[],actions:[]};
 const stairs={x:p.stairs[0],y:p.stairs[1],k:floor?'stairsDown':'stairs',room:p.root};
 const action={x:stairs.x,y:stairs.y+8,k:'door',to:p.stairs[2],label:p.stairs[3],room:p.root};
 world[p.root].actions.push(action);if(p.exit)world[p.root].actions.push({x:p.exit[0],y:p.exit[1],k:'exit',label:'Salir',room:p.root});
 const point=p.spawn[p.root],player={x:point[0],y:point[1]};
 return {c:ctx,roomPlan:p,player,worlds:world,things:[...p.items,stairs],actions:[...p.items.filter(a=>a.label),...world[p.root].actions],textures:{get:k=>({getSourceImage:()=>k===HomeArt.key?atlas:imgs.get(k)})},item(a){if(a!==player||!hero.complete)return;const [x,y,k]=FloorPlan.project(this,a.x,a.y);ctx.drawImage(hero,0,1024,160,256,x-21*k,y-65*k,43*k,69*k)}}
}
function render(){if(!ready)return;try{
 FloorPlan.configure(doc.plans);const p=FloorPlan.plans[floor],scene=sceneFor(p);ctx.setTransform(2,0,0,2,0,0);ctx.imageSmoothingEnabled=false;FloorPlan.draw(scene);view=scene.floorView;
 const proj=(x,y)=>[view.x+x*view.k,view.y+y*view.sy];
 const box=(x,y,w,h,color,fill=false)=>{const [u,v]=proj(x,y);ctx.strokeStyle=color;ctx.fillStyle=color;ctx.lineWidth=1.3;if(fill)ctx.fillRect(u,v,w*view.k,h*view.sy);else ctx.strokeRect(u,v,w*view.k,h*view.sy)};
 if($('grid').checked){ctx.save();ctx.globalAlpha=.16;ctx.strokeStyle='#d3f0e2';ctx.lineWidth=.5;for(const r of p.rooms){ctx.beginPath();for(let x=r.x;x<r.x+r.w;x+=24){const [u,v]=proj(x,r.y);ctx.moveTo(u,v);ctx.lineTo(u,v+r.h*view.sy)}for(let y=r.y;y<r.y+r.h;y+=24){const [u,v]=proj(r.x,y);ctx.moveTo(u,v);ctx.lineTo(u+r.w*view.k,v)}ctx.stroke()}ctx.restore()}
 if($('collisions').checked){for(const a of p.items){const d=HomeArt.footprint(a);if(d)box(a.x-d[0]/2-5,a.y-d[1]-4,d[0]+10,d[1]+11,'#ff56555e',true)}for(const s of p.segments){if(s.axis==='h')box(s.a-7,s.line-7,s.b-s.a+14,14,'#ff56555e',true);else box(s.line-7,s.a-7,14,s.b-s.a+14,'#ff56555e',true)}}
 const marker=(x,y,label,col)=>{const [u,v]=proj(x,y);ctx.fillStyle=col;ctx.beginPath();ctx.arc(u,v,4,0,Math.PI*2);ctx.fill();ctx.font='10px sans-serif';ctx.fillText(label,u+5,v-5)};
 if(tool==='spawn'||$('collisions').checked){for(const [z,xy] of Object.entries(p.spawn))marker(...xy,roomNames[z],'#90d9ed');marker(...p.stairLanding,'Descansillo','#ffce7b');marker(...p.stairs.slice(0,2),'Escaleras','#ffce7b');if(p.exit)marker(...p.exit,'Salida','#ffce7b')}
 const a=selected();if(a&&selection.kind==='items'){const [x,y]=proj(a.x,a.y),d=HomeArt.coords[a.k]||[0,0,60,60],w=(a.width||d[2])*view.k,h=(a.height||d[3])*view.k;ctx.strokeStyle='#b8f1ee';ctx.lineWidth=1.4;ctx.strokeRect(x-w/2-2,y-h-2,w+4,h+4);marker(a.x,a.y,'','#b8f1ee')}
 else if(a&&selection.kind==='rooms'){box(a.x,a.y,a.w,a.h,'#b8f1ee');const [x,y]=proj(a.x+a.w,a.y+a.h);ctx.fillStyle='#b8f1ee';ctx.fillRect(x-4,y-4,8,8)}
 else if(a&&selection.kind==='open'){if(a.axis==='h')box(a.a,a.line-5,a.b-a.a,10,'#b8f1ee');else box(a.line-5,a.a,10,a.b-a.a,'#b8f1ee')}
 else if(a&&selection.kind==='rugs')box(a[1],a[2],a[3],a[4],'#b8f1ee');
 if(ghost&&tool==='place'&&placing){const a={x:ghost[0],y:ghost[1],k:placing};ctx.globalAlpha=.55;HomeArt.drawItem(scene,a,FloorPlan.project);ctx.globalAlpha=1}
 if(drag&&['room','rug'].includes(drag.kind)&&ghost){let [x,y]=drag.start;box(Math.min(x,ghost[0]),Math.min(y,ghost[1]),Math.abs(x-ghost[0]),Math.abs(y-ghost[1]),'#73d5d9')}
 }catch(e){console.error(e);$('status').textContent='Error en el plano: '+e.message}}
function pointer(e){const r=canvas.getBoundingClientRect(),px=(e.clientX-r.left)*768/r.width,py=(e.clientY-r.top)*432/r.height;const x=(px-view.x)/view.k,y=(py-view.y)/view.sy;const snap=$('snap').checked?n=>Math.round(n/6)*6:n=>Math.round(n);return {px,py,x:Math.max(0,snap(x)),y:Math.max(0,snap(y)),rawX:x,rawY:y}}
function addDoor(p,x,y){const segments=FloorPlan.plans[floor].segments.filter(a=>a.shared);let best=null,dist=Infinity;for(const s of segments){const mid=s.axis==='h'?x:y,along=s.axis==='h'?y:x,d=Math.abs(along-s.line);if(mid>=s.a&&mid<=s.b&&d<dist){best=s;dist=d}}if(!best||dist>27){say('Toca una pared que separa dos habitaciones.');return false}const w=Math.min(doorWidth,best.b-best.a-8);if(w<32){say('Ese tramo es demasiado corto.');return false}const m=best.axis==='h'?x:y,a=Math.max(best.a+4,Math.min(best.b-4-w,m-w/2));p.open.push({axis:best.axis,line:best.line,a:Math.round(a),b:Math.round(a+w)});selection={kind:'open',i:p.open.length-1};return true}
canvas.addEventListener('pointerdown',e=>{if(!view)return;canvas.setPointerCapture(e.pointerId);const q=pointer(e),p=doc.plans[floor],old=snapshot();ghost=[q.x,q.y];
 if(tool==='pan'){const w=canvas.parentElement;drag={kind:'pan',old,start:[e.clientX,e.clientY],scroll:[w.scrollLeft,w.scrollTop]};return}
 if(tool==='place'&&placing){const r=room(p,q.x,q.y);if(!r){say('Coloca el mueble dentro de una habitación.');return}const a={room:r.id,x:q.x,y:q.y,k:placing,label:actionLabels[placing]};if(placing.startsWith('custom:')){const im=imgs.get(placing);a.width=Math.min(100,im?.naturalWidth||60);a.height=Math.min(500,Math.max(4,Math.round(a.width*(im?.naturalHeight||60)/(im?.naturalWidth||60))));a.depth=24}p.items.push(a);change(old);selection={kind:'items',i:p.items.length-1};inspect();render();return}
 if(tool==='door'){if(addDoor(p,q.x,q.y)){change(old);inspect();render()}return}
 if(tool==='spawn'){const r=room(p,q.x,q.y);if(!r){say('El punto debe estar dentro de una habitación.');return}if(pointChoice==='spawn')p.spawn[r.id]=[q.x,q.y];else if(pointChoice==='stairs'){p.stairs[0]=q.x;p.stairs[1]=q.y}else if(pointChoice==='landing')p.stairLanding=[q.x,q.y];else if(pointChoice==='exit'&&!floor)p.exit=[q.x,q.y];change(old);render();return}
 if(tool==='room'||tool==='rug'){drag={kind:tool,start:[q.x,q.y],old};render();return}
 const sel=selected();if(selection?.kind==='rooms'&&sel&&Math.hypot(q.rawX-sel.x-sel.w,q.rawY-sel.y-sel.h)<15){drag={kind:'resize',old,a:sel};return}
 let hit=-1;for(const [i,a] of p.items.map((a,i)=>[i,a]).sort((a,b)=>b[1].y-a[1].y)){const d=HomeArt.coords[a.k]||[0,0,60,60],w=a.width||d[2],h=a.height||d[3],x=view.x+a.x*view.k,y=view.y+a.y*view.sy;if(q.px>=x-w*view.k/2&&q.px<=x+w*view.k/2&&q.py>=y-h*view.k&&q.py<=y+4){hit=i;break}}
 if(hit>=0){selection={kind:'items',i:hit};const a=p.items[hit];drag={kind:'item',old,a,offset:[a.x-q.x,a.y-q.y]}}
 else{const r=room(p,q.x,q.y);selection=r?{kind:'rooms',i:p.rooms.indexOf(r)}:null;drag=null}inspect();render();updateButtons();
});
canvas.addEventListener('pointermove',e=>{if(!view)return;const q=pointer(e);$('coords').textContent='X '+q.x+' · Y '+q.y;ghost=[q.x,q.y];if(drag?.kind==='pan'){const w=canvas.parentElement;w.scrollLeft=drag.scroll[0]+drag.start[0]-e.clientX;w.scrollTop=drag.scroll[1]+drag.start[1]-e.clientY;return}if(drag?.kind==='item'){const a=drag.a,p=doc.plans[floor],x=Math.max(0,q.x+drag.offset[0]),y=Math.max(0,q.y+drag.offset[1]),r=room(p,x,y);if(r){a.x=x;a.y=y;a.room=r.id}}else if(drag?.kind==='resize'){drag.a.w=Math.max(24,Math.min(1200,q.x-drag.a.x));drag.a.h=Math.max(24,Math.min(1200,q.y-drag.a.y))}if(drag||tool==='place')render()});
function finish(e){if(!drag)return;const d=drag,p=doc.plans[floor];drag=null;
 if(['room','rug'].includes(d.kind)&&ghost){const [x,y]=d.start,[a,b]=ghost,w=Math.abs(x-a),h=Math.abs(y-b),left=Math.min(x,a),top=Math.min(y,b);if(w>=24&&h>=24){if(d.kind==='room'){let style=zoneChoice==='casa'?'salon':zoneChoice==='piso'?'hall':zoneChoice;p.rooms.push({id:zoneChoice,style,x:left,y:top,w,h});selection={kind:'rooms',i:p.rooms.length-1}}else{const r=room(p,left+w/2,top+h/2);if(r){p.rugs.push([r.id,left,top,w,h,rugColor]);selection={kind:'rugs',i:p.rugs.length-1}}}}}
 change(d.old);inspect();render();
}
canvas.addEventListener('pointerup',finish);canvas.addEventListener('pointercancel',finish);canvas.addEventListener('pointerleave',()=>{if(!drag){ghost=null;render()}});
function validate(){
 if(!Draft.valid(doc))return ['El documento contiene datos no válidos.'];
 FloorPlan.configure(doc.plans);const errors=[];
 for(let i=0;i<2;i++){const p=FloorPlan.plans[i],raw=doc.plans[i],prefix=i?'P. alta: ':'P. baja: ';for(let j=0;j<p.rooms.length;j++)for(let k=j+1;k<p.rooms.length;k++){const a=p.rooms[j],b=p.rooms[k];if(Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x)>0&&Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y)>0)errors.push(prefix+'Habitaciones superpuestas: '+roomNames[a.id]+' / '+roomNames[b.id])}
 for(const a of p.items){if(room(p,a.x,a.y)?.id!==a.room)errors.push(prefix+name(a.k)+' fuera de su habitación')}
 for(const o of raw.open){const mid=(o.a+o.b)/2,x=o.axis==='h'?mid:o.line,y=o.axis==='h'?o.line:mid,z1=room(p,x+(o.axis==='v'?-1:0),y+(o.axis==='h'?-1:0)),z2=room(p,x+(o.axis==='v'?1:0),y+(o.axis==='h'?1:0));if(!z1||!z2||z1===z2)errors.push(prefix+'Puerta sin dos habitaciones a ambos lados')}
 for(const z of p.zones){const [x,y]=p.spawn[z];if(room(p,x,y)?.id!==z||!FloorPlan.free({},z,x,y)){errors.push(prefix+'Aparición bloqueada en '+roomNames[z]);continue}
 const q=[[x,y]],seen=new Set([x+':'+y]);for(let j=0;j<q.length&&j<40000;j++)for(const [dx,dy] of [[12,0],[-12,0],[0,12],[0,-12]]){const a=q[j][0]+dx,b=q[j][1]+dy,id=a+':'+b;if(!seen.has(id)&&FloorPlan.free({},z,a,b)){seen.add(id);q.push([a,b])}}
 const reached=new Set(q.map(([a,b])=>room(p,a,b)?.id));for(const target of p.zones)if(!reached.has(target))errors.push(prefix+roomNames[z]+' no conecta con '+roomNames[target]);
 if(z===p.root){for(const a of [...p.items.filter(a=>a.label),{x:p.stairs[0],y:p.stairs[1]+8,room:p.root,label:'Escaleras'},...(p.exit?[{x:p.exit[0],y:p.exit[1],room:p.root,label:'Salida'}]:[])]){if(!q.some(([x,y])=>room(p,x,y)?.id===a.room&&Math.hypot(x-a.x,y-a.y)<43))errors.push(prefix+'Acción inaccesible: '+a.label)}}
 }
 if(room(p,...p.stairLanding)?.id!==p.root||!FloorPlan.free({},p.root,...p.stairLanding))errors.push(prefix+'Descansillo bloqueado.');
 }return [...new Set(errors)];
}
function report(){const errs=validate();$('report').hidden=false;$('report').textContent=errs.length?'Revisa '+errs.length+' problemas:\n• '+errs.slice(0,30).join('\n• '):'✓ Las habitaciones, puntos de inicio, escaleras y acciones son accesibles en la prueba de colisiones.';return errs}
function save(){try{Draft.save(doc);dirty=false;updateButtons();say('Borrador guardado en este navegador.');return true}catch(e){say('No se pudo guardar: '+e.message);return false}}
$('undo').onclick=undo;$('redo').onclick=redo;$('remove').onclick=remove;$('save').onclick=save;$('validate').onclick=report;
$('play').onclick=()=>{const errors=report();if(errors.length){say('Corrige los problemas del mapa antes de probarlo.');return}if(save()){localStorage.removeItem('riberaEditorPreview1');window.open('play.html','ribera-preview')}};
$('export').onclick=()=>{if(!Draft.valid(doc)){say('No se puede exportar un documento inválido.');return}const url=URL.createObjectURL(new Blob([JSON.stringify(doc,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='ribera-casa.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)};
$('import').onclick=()=>$('mapFile').click();$('mapFile').onchange=async e=>{try{const f=e.target.files[0];if(!f)return;if(f.size>8000000)throw Error('Archivo demasiado grande');const next=JSON.parse(await f.text());if(!Draft.valid(next))throw Error('Formato de mapa incorrecto');const old=snapshot();doc=next;selection=null;placing=null;loadAssets();change(old);palette();inspect();render();say('Mapa importado.')}catch(e){say(e.message)}finally{e.target.value=''}};
$('assetImport').onclick=()=>$('assetFile').click();$('assetFile').onchange=async e=>{try{let f=e.target.files[0];if(!f)return;if(f.type!=='image/png'||f.size>850000)throw Error('Usa un PNG de menos de 850 KB');if(doc.assets.length>=40)throw Error('Límite de 40 PNG por mapa');const data=await new Promise((ok,no)=>{const reader=new FileReader();reader.onload=()=>ok(reader.result);reader.onerror=no;reader.readAsDataURL(f)});const im=new Image();im.src=data;await im.decode();if(im.width>1024||im.height>1024)throw Error('El PNG debe tener máximo 1024 × 1024 px');const old=snapshot(),id='custom:'+Date.now().toString(36);doc.assets.push({id,name:f.name.slice(0,100),data});imgs.set(id,im);change(old);placing=id;setTool('place');say('PNG importado. Toca el mapa para colocarlo.')}catch(e){say(e.message)}finally{e.target.value=''}};
$('reset').onclick=()=>{if(!confirm('¿Restaurar las dos plantas originales? Puedes deshacer antes de cerrar.'))return;const old=snapshot();doc=initial();selection=null;placing=null;change(old);palette();inspect();render()};
$('search').oninput=palette;$('canvasZoom').onchange=()=>{canvas.style.width=$('canvasZoom').value+'%'};for(const id of ['grid','collisions','snap'])$(id).onchange=render;
document.querySelectorAll('[data-tool]').forEach(b=>b.onclick=()=>setTool(b.dataset.tool));
document.querySelectorAll('[data-floor]').forEach(b=>b.onclick=()=>{floor=+b.dataset.floor;zoneChoice=Draft.ids[floor][0];pointChoice='spawn';selection=null;drag=null;document.querySelectorAll('[data-floor]').forEach(c=>c.classList.toggle('active',c===b));setTool('select');inspect();render()});
window.addEventListener('keydown',e=>{if(['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName))return;if(e.key==='Escape'){setTool('select');selection=null;inspect()}if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();remove()}if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();e.shiftKey?redo():undo()}if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='y'){e.preventDefault();redo()}if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){e.preventDefault();save()}});
window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}});
atlas.src=HOME_ATLAS_DATA;hero.src=asset('zen-atlas');Promise.all([atlas.decode(),hero.decode()]).then(()=>{ready=true;$('loading').hidden=true;loadAssets();palette();toolSettings();inspect();render();updateButtons()}).catch(e=>{$('loading').textContent='No se pudieron cargar los sprites: '+e.message});
