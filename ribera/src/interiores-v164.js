/* Interiores HD-2D. Cada sala es una imagen horneada con luz real (herramientas/salas) y un mapa
   de identificadores del que salen los recortes que tapan a los personajes.
   Escala unica: 40 unidades = 1 m, 1 unidad = 1,6 px logicos. Proyeccion frontal inclinada sin fuga. */
const FloorPlan=(()=>{
 const S=1.6,FY=.6,plans=SALAS.map(d=>{
  const xs=d.poly.map(p=>p[0]),ys=d.poly.map(p=>p[1]);
  return {...d,root:d.id,rooms:[{id:d.id}],zones:[d.id],x0:Math.min(...xs),x1:Math.max(...xs),y0:Math.min(...ys),y1:Math.max(...ys),
   outside:{entrada:'afueras',vestibulo:'instituto',comedor:'instituto',gym:'instituto',biblioteca:'instituto',cinehall:'centro',arcade:'centro',mika:'centro',horno:'afueras',cafe:'centro',farol:'playa',torre:'centro'}[d.id]||null}
 });
 const byZone=Object.fromEntries(plans.map(p=>[p.id,p])),get=z=>byZone[z];
 const inside=(p,x,y)=>{let c=false;const P=p.poly;for(let i=0,j=P.length-1;i<P.length;j=i++){const [a,b]=P[i],[u,v]=P[j];if((b>y)!==(v>y)&&x<(u-a)*(y-b)/(v-b)+a)c=!c}return c};
 function open(p,x,y){ // suelo pisable segun la forma real de la planta
  if(!inside(p,x,y))return false;const P=p.poly;
  for(let i=0;i<P.length;i++){const [a,b]=P[i],[c,d]=P[(i+1)%P.length],L=(c-a)**2+(d-b)**2,t=L?Math.max(0,Math.min(1,((x-a)*(c-a)+(y-b)*(d-b))/L)):0;
   const dist=Math.hypot(x-a-t*(c-a),y-b-t*(d-b)),m=Math.abs(c-a)<1?11:c>a?5:4;if(dist<m)return false}
  return true}
 const solid=(o,x,y)=>o.solid!==false&&x>o.x-o.w/2-6&&x<o.x+o.w/2+6&&y>o.y-o.d-3&&y<o.y+5;
 const free=(scene,z,x,y)=>{const p=get(z);return !!p&&open(p,x,y)&&!p.items.some(o=>solid(o,x,y))};
 const roomAt=(p,x,y)=>inside(p,x,y)?p.rooms[0]:null;
 function settle(p,x,y){if(free(null,p.id,x,y))return [x,y];for(let r=4;r<160;r+=4)for(let a=0;a<24;a++){const u=x+r*Math.cos(a*Math.PI/12),v=y+r*Math.sin(a*Math.PI/12);if(free(null,p.id,u,v))return [Math.round(u),Math.round(v)]}return [x,y]}
 for(const p of plans){
  const s=p.links.find(l=>l.side==='s'),[x,y]=settle(p,s?s.x:(p.x0+p.x1)/2,s?s.y-14:(p.y0+p.y1)/2);p.spawn={[p.id]:[x,y]};
  if(p.stairs)p.stairLanding=settle(p,p.stairs[0]-(p.id==='entrada'?14:18),p.stairs[1]+6)
 }
 function install(scene){
  for(const p of plans){let w=scene.worlds[p.id];const actors=w?w.things.filter(a=>a.skin):[];w=scene.worlds[p.id]={blocks:[],things:[],actions:[]};
   // Punto de uso: el lado hacia el que mira el mueble.
  for(const a of p.items){a.room=p.id;const r=a.rot||0;a.ux=r===90?a.x+a.w/2:r===270?a.x-a.w/2:a.x;a.uy=r===180?a.y-a.d:r===90||r===270?a.y-a.d/2:a.y}for(const a of p.links)a.room=p.id;
   w.things=[...actors,...p.items];w.actions=[...actors,...p.items.filter(a=>a.label),...p.links];w.plan=p;
   puntos[p.id]=p.spawn[p.id];zonasTitulo[p.id]=p.title;saltos[p.id]=p.links.filter(a=>a.to&&!a.lift).map(a=>[a.label,a.to]).concat(p.outside?[['Salir',p.outside]]:[],p.stairs?[[p.stairs[3],p.stairs[2]]]:[]);
   if(p.stairs){const [x,y,to,label]=p.stairs;w.actions.push({x,y,k:'door',to,label,room:p.id,stair:true})}
  }
 }
 const objects=(scene,p,f)=>scene.worlds[p.id][f].filter(a=>!a.found);
 function arrival(to,from){const p=get(to);if(!p)return undefined;const l=p.links.find(a=>a.to===from);if(l)return settle(p,l.x,l.side==='s'?l.y-12:l.y+8);if(p.stairs?.[2]===from)return p.stairLanding;return p.spawn[to]}
 // --- Asientos: el personaje queda dentro del mueble y mira hacia donde mira el asiento.
 const seats=['chair','bench','couch','armchair'];
 function seat(a,x=a.x){const r=a.rot||0,span=r===90||r===270?0:Math.max(0,a.w/2-15);let u=Math.max(a.x-span,Math.min(a.x+span,x));if(a.seats){const s=a.w/a.seats;u=a.x-a.w/2+s*(Math.max(0,Math.min(a.seats-1,Math.floor((x-a.x+a.w/2)/s)))+.5)}
  return {x:u,y:r===0?a.y+.5:r===180?a.y-3:a.y-Math.min(10,a.d*.35),turn:r===0?0:r===180?2:1,flip:r===270,lift:a.seats?24:0}}
 const turnOf=it=>it.rot||0;
 function npcSpot(scene,z,n){
  const p=get(z),others=scene.worlds[z].things.filter(a=>a.skin&&a.label!==n),j=[...n].reduce((a,c)=>a*7+c.charCodeAt(0)>>>0,record.day),act=scene.routines[n]?.activity||'';
  if(/Clase|Leyendo|Merendando|Desayunando|Descansando|Recreo/.test(act)){const list=p.items.filter(a=>a.k==='chair'&&a.label);for(let i=0;i<list.length;i++){const a=list[(j+i)%list.length];if(!others.some(b=>Math.hypot(b.x-a.x,b.y-a.y)<16)){const s=seat(a);return [s.x,s.y,0,s]}}}
  const c=[];for(let y=p.y0+16;y<p.y1-10;y+=22)for(let x=p.x0+18;x<p.x1-14;x+=22)if(free(scene,z,x,y)&&!others.some(b=>Math.hypot(b.x-x,b.y-y)<30)&&!p.links.some(l=>Math.hypot(l.x-x,l.y-y)<34))c.push([x,y]);
  if(!c.length)return null;const [x,y]=c[j%c.length];return [x,y,0]}
 // --- Imagenes: se cargan al entrar y se adelantan las de las salas contiguas.
 const cache=new Map();
 function load(id){let s=cache.get(id);if(s)return s;const p=get(id);s={ready:false,cut:new Map()};cache.set(id,s);
  const pic=u=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=u});
  Promise.all([pic('assets/salas/'+id+'.webp?v=164'),pic('assets/salas/'+id+'-id.png?v=164'),pic('assets/salas/'+id+'-n.webp?v=164')]).then(([img,map,dark])=>{
   s.img=img;s.dark=dark;const W=map.width,H=map.height,c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(map,0,0);const m=g.getImageData(0,0,W,H).data;g.clearRect(0,0,W,H);g.drawImage(img,0,0);const px=g.getImageData(0,0,W,H);g.clearRect(0,0,W,H);g.drawImage(dark,0,0);const pn=g.getImageData(0,0,W,H);
   const box=new Map();for(let i=0;i<W*H;i++){const n=m[i*4];if(!n)continue;const x=i%W,y=i/W|0;let b=box.get(n);if(!b)box.set(n,b=[x,y,x,y]);if(x<b[0])b[0]=x;if(x>b[2])b[2]=x;if(y>b[3])b[3]=y}
   for(const [n,[l,t,r,b]] of box){const w=r-l+1,h=b-t+1,k=document.createElement('canvas');k.width=w*2;k.height=h;const q=k.getContext('2d'),o=q.createImageData(w,h),u=q.createImageData(w,h);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(t+y)*W+l+x;if(m[i*4]===n){const j=(y*w+x)*4;o.data[j]=px.data[i*4];o.data[j+1]=px.data[i*4+1];o.data[j+2]=px.data[i*4+2];o.data[j+3]=255;u.data[j]=pn.data[i*4];u.data[j+1]=pn.data[i*4+1];u.data[j+2]=pn.data[i*4+2];u.data[j+3]=255}}q.putImageData(o,0,0);q.putImageData(u,w,0);s.cut.set(n,{c:k,x:l,y:t,w,h})}
   s.ready=true}).catch(()=>{cache.delete(id)});
  return s}
 function near(id){const p=get(id);load(id);for(const l of p.links)if(l.to&&get(l.to))setTimeout(()=>load(l.to),400);if(p.stairs)setTimeout(()=>load(p.stairs[2]),400)}
 // --- Camara y proyeccion
 function view(scene){const p=scene.roomPlan,h=scene.player,W=VIEW.w,H=432,fit=(size,screen,at,pad0,pad1)=>size+pad0+pad1<=screen?(size-screen+pad1-pad0)/2:Math.max(-pad0,Math.min(size-screen+pad1,at-screen/2));
  return {cx:Math.round(fit(p.W,W,(h.x-p.ox)*S,8,8)),cy:Math.round(fit(p.H,H,h.y*S*FY-p.oy-52,34,12)),eye:h.x}}
 function project(scene,x,y){const p=scene.roomPlan,v=scene.floorView||view(scene);return [Math.round((x-p.ox)*S-v.cx),Math.round(y*S*FY-p.oy-v.cy),S]}
 function unproject(scene,x,y){const p=scene.roomPlan,v=scene.floorView||view(scene);return [(x+v.cx)/S+p.ox,(y+v.cy+p.oy)/(S*FY)]}
 function tag(c,x,y,text,main){c.font='600 11px Figtree, sans-serif';c.textAlign='center';const w=Math.ceil(c.measureText(text).width)+14;x=Math.max(w/2+4,Math.min(VIEW.w-w/2-4,x));c.fillStyle=main?'#ffc857':'#1d1830e6';c.fillRect(x-w/2+2,y-9,w-4,18);c.fillRect(x-w/2,y-7,w,14);c.fillStyle=main?'#1d1830':'#fff6e4';c.fillText(text,x,y+4)}
 function draw(scene){
  const p=scene.roomPlan,c=scene.c,h=scene.player,v=scene.floorView=view(scene),s=load(p.id);scene.hits=[];
  c.fillStyle='#17122a';c.fillRect(0,0,VIEW.w,432);
  if(!s.ready){c.fillStyle='#b9aecb';c.font='600 14px Figtree, sans-serif';c.textAlign='center';c.fillText('Entrando…',VIEW.w/2,216);return}
  const n=Exterior.night(),cop=(q,x,y,al)=>{if(n<1){c.globalAlpha=al;c.drawImage(q.c,0,0,q.w,q.h,x,y,q.w,q.h)}if(n>0){c.globalAlpha=al*n;c.drawImage(q.c,q.w,0,q.w,q.h,x,y,q.w,q.h)}c.globalAlpha=1};
  if(n<1)c.drawImage(s.img,-v.cx,-v.cy);if(n>0){c.globalAlpha=n;c.drawImage(s.dark,-v.cx,-v.cy);c.globalAlpha=1}
  for(const a of p.links)if(a.side==='s'){const [x,y]=project(scene,a.x,a.y),b=Math.sin(scene.t*.005)*2;c.fillStyle='#fff6e4';for(let i=0;i<5;i++)c.fillRect(x-5+i,Math.round(y-4+i+b),10-2*i,1);scene.hits.push({x:x-40,r:x+40,y:y-22,b:y+26,to:a})}
   else{const [x,y]=project(scene,a.x,a.y);scene.hits.push({x:x-34,r:x+34,y:y-140,b:y,to:a})}
  const seen=[],queue=scene.things.concat(h).sort((a,b)=>a.y-b.y);
  for(const a of queue){
   if(a===h||a.skin){const [x,y]=project(scene,a.x,a.y);if(x<-60||x>VIEW.w+60)continue;scene.person(a,x,y,S);seen.push([x-36,y-116,x+36,y+6]);if(a.skin){scene.hits.push({x:x-22,r:x+22,y:y-108,b:y+6,to:a})}continue}
   const q=s.cut.get(a.n);if(!q)continue;const x=q.x-v.cx,y=q.y-v.cy;
   if(a.label)scene.hits.push({x:x-4,r:x+q.w+4,y:y-4,b:y+q.h+4,to:a});
   if(seen.some(b=>x<b[2]&&x+q.w>b[0]&&y<b[3]&&y+q.h>b[1])){
    // Si el mueble oculta por completo a Zen, se vuelve translucido.
    const [px,py]=project(scene,h.x,h.y),hide=a.y>h.y&&!scene.seat&&x<px-14&&x+q.w>px+14&&y<py-74&&y+q.h>py-10;cop(q,x,y,hide?.55:1)}
  }
  if(p.stairs){const t=scene.actions.find(q=>q.stair),it=p.items.find(i=>i.k.startsWith('stairs')),q=it&&s.cut.get(it.n);if(t&&q)scene.hits.unshift({x:q.x-v.cx,r:q.x+q.w-v.cx,y:q.y-v.cy,b:q.y+q.h-v.cy,to:t})}
  if(n>.1){for(const [x,y,z,col] of p.lamps){const [u,w]=project(scene,x,y);scene.halo(u,w-z*S,64,col,n*.1)}}
  else for(let i=0;i<16;i++){const x=(i*137+scene.t*.006)%VIEW.w,y=60+(i*71+Math.sin(scene.t*.0006+i)*22+scene.t*.003)%320;c.fillStyle='rgba(255,240,205,'+(.1+.12*Math.sin(scene.t*.001+i*2))+')';c.fillRect(Math.round(x),Math.round(y),2,2)}
  const g=scene.vignette||=(()=>{const g=c.createRadialGradient(VIEW.w/2,226,170,VIEW.w/2,226,VIEW.w*.62);g.addColorStop(0,'#120c2400');g.addColorStop(1,'#120c24a8');return g})();c.fillStyle=g;c.fillRect(0,0,VIEW.w,432);
  const dest=scene.path?.[0];if(dest){const [x,y]=project(scene,dest.x,dest.y);c.strokeStyle='#ffc857';c.lineWidth=2;c.beginPath();c.ellipse(x,y,9,5,0,0,7);c.stroke()}
  if(!scene.dialog&&!scene.seat){const a=scene.close();for(const l of scene.actions)if(!l.skin&&l!==a&&(l.k==='door'||l.k==='exit')&&Math.hypot(l.x-h.x,l.y-h.y)<120){const [x,y]=project(scene,l.x,l.y);tag(c,x,l.side==='s'?y+20:l.stair?y+12:y-142,l.label,false)}
   if(a){const [x,y]=project(scene,a.x,a.y),q=a.n&&s.cut.get(a.n),top=a.skin?y-(a.sit?98:126):a.side==='s'?y+20:a.k==='door'?a.stair?y+12:y-142:q?q.y-v.cy-14:y-60;tag(c,q&&a.n?q.x+q.w/2-v.cx:x,Math.max(60,top),a.label,true)}}
 }
 return {tag,get,install,objects,free,npcSpot,view,project,unproject,roomAt,draw,plans,arrival,near,seat,seats,settle};
})();
