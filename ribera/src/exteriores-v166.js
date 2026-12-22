/* Exteriores HD-2D. Cada zona se hornea por tramos, de dia y de noche (herramientas/salas/hornear_calles.py).
   Aqui solo se compone: cielo por hora, tramos visibles, personajes, recortes que tapan y efectos. */
const Exterior=(()=>{
 const S=1.1,KY=.66,TILE=704,norte={afueras:-8.5,parque:-11.5,instituto:-11.5,playa:-15,centro:-9.2},data=CALLES,ids=Object.keys(norte);
 const areas={afueras:[-870,870,-190,226],parque:[-830,830,-430,236],instituto:[-1650,1650,-400,236],playa:[-2090,2090,-420,268],centro:[-3190,3190,-300,262]};
 const mix=(a,b,t)=>a+(b-a)*t,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),ease=(t,a,b)=>clamp((t-a)/(b-a),0,1);
 const night=(t=record.time)=>t<330?1:t<430?1-ease(t,330,430):ease(t,1145,1250);
 const dusk=(t=record.time)=>Math.max(1-Math.abs(t-415)/75,1-Math.abs(t-1165)/115,0);
 const rains=()=>!record.dry&&record.day%4===3;
 // --- Colisiones por franjas
 const BAND=96,index={};
 for(const z of ids){const m=index[z]=new Map(),add=(l,r,t,b)=>{for(let i=Math.floor(l/BAND);i<=Math.floor(r/BAND);i++){if(!m.has(i))m.set(i,[]);m.get(i).push([l,r,t,b])}},d=data[z];
  for(const b of d.blocks)add(b.x-8,b.x+b.w+8,-9999,b.y+6);
  for(const o of d.items)if(o.solid!==false)add(o.x-o.w/2-6,o.x+o.w/2+6,o.y-o.d-4,o.y+5)}
 function free(z,x,y){const a=areas[z];if(!a||x<a[0]||x>a[1]||y<a[2]||y>a[3])return false;
  if(z==='playa'){if(World161.water(x,y))return false;if(y<shore(x)+12&&!(x>528&&x<576&&y>-405))return false}
  if(z==='centro'&&x>1314&&x<1630&&y<18&&!(x>1438&&x<1554&&y>-200))return false;
  const near=index[z].get(Math.floor(x/BAND));if(near)for(const b of near)if(x>b[0]&&x<b[1]&&y>b[2]&&y<b[3])return false;return true}
 function install(scene){for(const z of ids){const d=data[z],w=scene.worlds[z]={blocks:[],things:[],actions:[],ext:d};limites[z]=areas[z];
  for(const o of d.items){const r=o.rot||0;o.ux=r===90?o.x+o.w/2:r===270?o.x-o.w/2:o.x;o.uy=r===180?o.y-o.d:r===90||r===270?o.y-o.d/2:o.y;w.things.push(o);if(o.label)w.actions.push(o)}
  for(const b of d.blocks)if(b.label){const ajeno=b.kind==='club'&&z!=='instituto';w.actions.push({x:b.door,y:b.y+16,k:ajeno?'visita':b.kind,label:b.label,house:b,dice:ajeno?'Hoy está cerrado. El club de música ensaya en el instituto.':undefined})}
  const old=[-395,74,845];d.loose.forEach(([x,y],i)=>{const o={x:old[i],y:Math.round(y*40),k:'shell',label:'Recoger',loose:true,found:record.shells.includes(old[i])};w.things.push(o);w.actions.push(o)})}}
 // --- Imagenes: solo los tramos cercanos; los lejanos se liberan.
 const pics=new Map();let tick=0;
 function pic(name){let p=pics.get(name);if(!p){p={ok:false,img:new Image()};p.img.onload=()=>{p.ok=true};p.img.onerror=()=>{if(!p.retry){p.retry=true;setTimeout(()=>pics.delete(name),1500)}};p.img.src='assets/calles/'+name+'.webp?v=164';pics.set(name,p)}p.use=tick;return p}
 function prune(){if(pics.size<26)return;for(const [k,p] of pics)if(tick-p.use>900)pics.delete(k)}
 function view(scene){const d=data[scene.zone],h=scene.player;return {cx:Math.round(clamp((h.x-d.ox)*S-VIEW.w/2,0,Math.max(0,d.W-VIEW.w))),cy:Math.round(clamp(h.y*KY-d.oy-342,-170,d.H-432))}}
 function project(scene,x,y){const d=data[scene.zone],v=scene.extView||view(scene);return [Math.round((x-d.ox)*S-v.cx),Math.round(y*KY-d.oy-v.cy),S]}
 function unproject(scene,x,y){const d=data[scene.zone],v=scene.extView||view(scene);return [(x+v.cx)/S+d.ox,(y+v.cy+d.oy)/KY]}
 // --- Cielo
 const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),blend=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t)),css=(c,a=1)=>'rgba('+c.map(Math.round).join()+','+a+')';
 const pal={dia:['#4a97d6','#7dbde6','#bfe2ee','#e6f1ea'],ocaso:['#4b4687','#b45c8c','#f58f70','#ffd08c'],noche:['#0c1130','#18204c','#2c3868','#46507f']};for(const k in pal)pal[k]=pal[k].map(hex);
 let skyKey='',sky=null,skyH=170;
 function cielo(z){const t=record.time,key=z+Math.floor(t/3)+VIEW.w+rains();if(key===skyKey)return sky;skyKey=key;
  const W=Math.ceil(VIEW.w/2)+260,H=skyH,c=sky||document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d'),n=night(),k=dusk(),wet=rains()?.55:0;let seed=[...z].reduce((a,b)=>a*31+b.charCodeAt(0)>>>0,7);const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
  const stops=pal.dia.map((v,i)=>blend(blend(blend(v,pal.noche[i],n),pal.ocaso[i],k*(1-n*.45)),[112,124,140].map(q=>q*(1-n*.7)),wet)),tone=q=>{const f=clamp(q,0,.999)*3,i=Math.floor(f);return blend(stops[i],stops[i+1],f-i)};
  for(let y=0;y<H;y+=2){g.fillStyle=css(tone(y/(H-24)));g.fillRect(0,y,W,2);if(y%8===6){g.fillStyle=css(tone((y+6)/(H-24)));for(let x=(y/2)%4;x<W;x+=4)g.fillRect(x,y,2,1)}}
  if(n>.05&&!wet)for(let i=0;i<120;i++){const b=rnd();g.fillStyle='rgba(255,246,225,'+(n*(.3+.7*b)).toFixed(2)+')';g.fillRect(rnd()*W|0,rnd()*H*.75|0,b>.93?2:1,b>.93?2:1)}
  const horizon=H-6,day=clamp((t-400)/790,0,1),sx=W*(.16+.66*day),sy=horizon-12-Math.sin(Math.PI*day)*110,disc=(x,y,r,co)=>{g.fillStyle=co;for(let j=-r;j<=r;j++){const q=Math.round(Math.sqrt(r*r-j*j));g.fillRect(Math.round(x-q),Math.round(y+j),q*2+1,1)}};
  if(t>380&&t<1235&&!wet){const a=g.createRadialGradient(sx,sy,4,sx,sy,90);a.addColorStop(0,'rgba(255,232,180,'+(.45+.3*k)+')');a.addColorStop(1,'rgba(255,214,150,0)');g.fillStyle=a;g.fillRect(0,0,W,H);disc(sx,sy,k>.3?13:10,k>.3?'#ffe2a0':'#fff8e2')}
  if(n>.3&&!wet){const mx=W*.62,my=42;disc(mx,my,9,'rgba(244,240,222,'+n+')');disc(mx+4,my-3,8,css(tone(my/(H-24))))}
  for(let i=0;i<(wet?22:11);i++){const x=rnd()*W,y=16+rnd()*(H-86),w=22+rnd()*56,co=blend(blend([255,252,244],[255,178,150],k),[70,80,126],n);for(let j=0;j<7;j++){g.fillStyle=css(blend(co,tone(y/H),wet?.5:.12+j*.07),.8);const q=w*Math.sin(Math.PI*(j+1)/8)*(.6+rnd()*.4);g.fillRect(x-q/2+rnd()*8|0,y+j*2|0,q|0,2)}}
  const haze=tone(.98),land=(base,f)=>css(blend(blend(base,haze,f),[18,24,58],n*.72*(1-f*.4)));
  if(z==='centro'){for(let l=0;l<3;l++)for(let x=-10;x<W;){const w=10+rnd()*20|0,h=(30+rnd()*42)*(1.45-l*.34)|0;g.fillStyle=land([[126,140,168],[96,108,140],[70,82,112]][l],.55-l*.2);g.fillRect(x,horizon-h,w,h+8);if(rnd()<.3)g.fillRect(x+w/2|0,horizon-h-8,1,8);for(let u=x+2;u<x+w-2;u+=3)for(let v=horizon-h+3;v<horizon;v+=4)if(rnd()<.34){g.fillStyle=n>.1?'rgba(255,208,130,'+(n*(.35+l*.25)).toFixed(2)+')':'rgba(255,255,255,.10)';g.fillRect(u,v,1,2)}x+=w+(rnd()*3|0)}}
  else if(z==='playa'){for(let x=0;x<W;x++){const h=8+7*Math.sin(x*.021+1)+4*Math.sin(x*.06);if(x<W*.42&&h>2){g.fillStyle=land([110,122,142],.5);g.fillRect(x,horizon-h*Math.min(1,(W*.42-x)/40),1,h+2)}}}
  else for(let l=0;l<3;l++){for(let x=0;x<W;x++){const h=[56,38,22][l]+[15,10,5][l]*Math.sin(x*[.017,.026,.05][l]+l*2.3)+[5,4,3][l]*Math.sin(x*[.05,.081,.17][l]+l);g.fillStyle=land([[128,152,176],[98,132,138],[62,100,82]][l],.5-l*.2);g.fillRect(x,horizon-h|0,1,h+10)}if(l===2)for(let x=0;x<W;x+=3){const h=6+rnd()*9|0,b=22+5*Math.sin(x*.05+4.6);g.fillStyle=land([50,86,70],.12);g.fillRect(x,horizon-b-h*.5|0,3,h);g.fillRect(x-1,horizon-b|0,5,h)}}
  return sky=c}
 // --- Trafico: un sentido, se detiene ante personas y ante el coche de delante.
 const fleet={centro:5,afueras:2},cars={};
 function traffic(scene,dt){const z=scene.zone,n=fleet[z];if(!n)return [];const [x0,x1]=areas[z],L=x1-x0+700,list=cars[z]||=Array.from({length:n},(_,i)=>({k:'coche',m:1+(i*2)%5,x:x0+L*i/n,y:200,v:.2}));
  const people=scene.things.filter(a=>a.skin).concat(scene.player);
  for(const c of list){let go=.15+c.m*.012;for(const p of people){const d=p.x-c.x;if(d>60&&d<215&&p.y>112&&p.y<222)go=0;else if(Math.abs(d)<=88&&p.y>120&&p.y<212)go=0}for(const o of list)if(o!==c){const d=(o.x-c.x+L)%L;if(d<235)go=Math.min(go,d<205?0:o.v)}
   c.v+=clamp(go-c.v,-.0011*dt,.00028*dt);if(c.v<.004)c.v=0;c.x+=c.v*dt;if(c.x>x1+350)c.x-=L}
  return list}
 const blocked=(scene,x,y)=>(cars[scene.zone]||[]).some(c=>Math.abs(x-c.x)<86&&y>c.y-52&&y<c.y+6);
 function drawCar(c,v,a,n){const cut=data.coches.cut[a.m],it=data.coches.items[a.m-1],d=data.coches,x=Math.round((a.x-data[v.z].ox)*S-v.cx+cut[4]-(it.x-d.ox)*S),y=Math.round(a.y*KY-data[v.z].oy-v.cy+cut[5]-(it.y*KY-d.oy));if(x>VIEW.w+40||x+cut[2]<-160)return null;
  c.fillStyle='rgba(16,14,34,.42)';c.fillRect(x+6,y+cut[3]-11,cut[2]-12,12);const D=pic('coches-objd'),N=pic('coches-objn');if(D.ok&&n<1)c.drawImage(D.img,cut[0],cut[1],cut[2],cut[3],x,y,cut[2],cut[3]);if(N.ok&&n>0){c.globalAlpha=n;c.drawImage(N.img,cut[0],cut[1],cut[2],cut[3],x,y,cut[2],cut[3]);c.globalAlpha=1}
  if(n>.2){const g=c.createLinearGradient(x+cut[2],0,x+cut[2]+120,0);g.addColorStop(0,'rgba(255,238,190,'+n*.34+')');g.addColorStop(1,'rgba(255,238,190,0)');c.fillStyle=g;c.beginPath();c.moveTo(x+cut[2]-3,y+cut[3]-26);c.lineTo(x+cut[2]+120,y+cut[3]-34);c.lineTo(x+cut[2]+120,y+cut[3]+8);c.lineTo(x+cut[2]-3,y+cut[3]-14);c.fill()}
  return [x,y,x+cut[2],y+cut[3]]}
 // --- Personajes con la luz de la hora
 let pad,pc;
 function person(scene,a,x,y,n,k){if(n<.04&&k<.08){scene.person(a,x,y,S);return}
  if(!pad){pad=document.createElement('canvas');pad.width=200;pad.height=220;pc=pad.getContext('2d')}
  pc.setTransform(1,0,0,1,0,0);pc.globalCompositeOperation='source-over';pc.clearRect(0,0,200,220);pc.setTransform(2,0,0,2,0,0);pc.imageSmoothingEnabled=false;const c=scene.c;scene.c=pc;scene.person(a,50,100,S);scene.c=c;
  pc.globalCompositeOperation='source-atop';pc.fillStyle='rgba(255,132,84,'+(k*.2*(1-n)).toFixed(3)+')';pc.fillRect(0,0,100,110);pc.fillStyle='rgba(16,18,58,'+(n*.36).toFixed(3)+')';pc.fillRect(0,0,100,110);c.drawImage(pad,x-50,y-100,100,110)}
 function draw(scene,dt=16){
  const z=scene.zone,d=data[z],c=scene.c,h=scene.player,v=scene.extView=view(scene),n=night(),k=dusk();v.z=z;tick++;scene.hits=[];
  // cielo y lejanias, ancladas al borde norte del suelo
  const row=norte[z]*40*KY-d.oy-v.cy+(z==='playa'?40:2),img=cielo(z),off=Math.round((d.W>VIEW.w?v.cx/(d.W-VIEW.w):.5)*510);c.fillStyle=css(blend(blend(pal.dia[0],pal.noche[0],n),pal.ocaso[0],k*(1-n*.45)));c.fillRect(0,0,VIEW.w,432);c.drawImage(img,-off,row-skyH*2+12,img.width*2,skyH*2);
  if(z==='playa'){const g=c.createLinearGradient(0,row,0,row+110),a=blend(blend([92,160,184],[232,140,120],k*.75),[22,34,82],n),b=blend(blend([47,115,137],[120,92,120],k*.4),[18,40,78],n);g.addColorStop(0,css(a));g.addColorStop(1,css(b));c.fillStyle=g;c.fillRect(0,row,VIEW.w,130);const sx=VIEW.w*.5;for(let i=0;i<46;i++){const y=row+2+i*2,w=6+i*1.3;c.fillStyle='rgba(255,236,190,'+(.34*(1-i/50)*(1-n*.5)).toFixed(3)+')';c.fillRect(Math.round(sx-w/2+Math.sin(i*2.1+scene.t*.002)*(5+i*.4)),y,w,1)}}
  // tramos
  let ready=true;const a=Math.floor(v.cx/TILE),b=Math.floor((v.cx+VIEW.w-1)/TILE);
  for(let q=Math.max(0,a-1);q<=Math.min(d.tiles-1,b+1);q++){const vis=q>=a&&q<=b,D=n<1?pic(z+'-'+q+'d'):null,N=n>0||record.time>1090?pic(z+'-'+q+'n'):null;if(!vis)continue;const x=q*TILE-v.cx;if(D){if(D.ok)c.drawImage(D.img,x,-v.cy);else ready=false}if(N&&n>0){if(N.ok){c.globalAlpha=n;c.drawImage(N.img,x,-v.cy);c.globalAlpha=1}else if(!D)ready=false}}
  if(!ready){c.fillStyle='#17122acc';c.fillRect(0,0,VIEW.w,432);c.fillStyle='#fff6e4';c.font='600 14px Figtree, sans-serif';c.textAlign='center';c.fillText('Llegando…',VIEW.w/2,216)}
  const OD=n<1?pic(z+'-objd'):null,ON=n>0?pic(z+'-objn'):null,copy=(q,al)=>{if(OD?.ok){c.globalAlpha=al;c.drawImage(OD.img,q[0],q[1],q[2],q[3],q[4]-v.cx,q[5]-v.cy,q[2],q[3])}if(ON?.ok){c.globalAlpha=al*n;c.drawImage(ON.img,q[0],q[1],q[2],q[3],q[4]-v.cx,q[5]-v.cy,q[2],q[3])}c.globalAlpha=1};
  if(z==='playa')waves(scene,n);
  for(const o of scene.actions)if(o.house){const [x,y]=project(scene,o.x,o.y);scene.hits.push({x:x-40,r:x+40,y:y-112,b:y+4,to:o})}
  const seen=[],queue=scene.things.concat(h,cars[z]||[]).sort((p,q)=>p.y-q.y),[hx,hy]=project(scene,h.x,h.y);
  for(const o of queue){
   if(o.k==='coche'){const r=drawCar(c,v,o,n);if(r)seen.push(r);continue}
   if(o===h||o.skin){const [x,y]=project(scene,o.x,o.y);if(x<-50||x>VIEW.w+50)continue;person(scene,o,x,y,n,k);seen.push([x-25,y-80,x+25,y+5]);if(o.skin){scene.hits.push({x:x-20,r:x+20,y:y-76,b:y+6,to:o});if(!record.hideNames&&Math.abs(o.x-h.x)<170&&Math.abs(o.y-h.y)<130&&scene.close()!==o)FloorPlan.tag(c,x,y-88,o.label,false)}continue}
   if(o.loose){const [x,y]=project(scene,o.x,o.y);for(let j=0;j<5;j++){c.fillStyle=j%2?'#ff9e7a':'#fff1d0';c.fillRect(x-5+j*2,y-7+Math.abs(j-2),2,7-Math.abs(j-2))}const s=Math.sin(scene.t*.004+o.x);if(s>.6){c.fillStyle='#fff';c.fillRect(x+4,y-12,1,5);c.fillRect(x+2,y-10,5,1)}scene.hits.push({x:x-16,r:x+16,y:y-20,b:y+8,to:o});continue}
   const q=d.cut[o.n];if(!q)continue;const x=q[4]-v.cx,y=q[5]-v.cy;if(x>VIEW.w||x+q[2]<0)continue;
   if(o.label)scene.hits.push({x:x-4,r:x+q[2]+4,y:y-4,b:y+q[3]+4,to:o});
   if(o.k==='fuente'&&!o.dry)jets(c,scene.t,x+q[2]/2,y,o.w/110);
   if(seen.some(b=>x<b[2]&&x+q[2]>b[0]&&y<b[3]&&y+q[3]>b[1])){const hide=o.y>h.y&&x<hx-9&&x+q[2]>hx+9&&y<hy-52&&y+q[3]>hy-14;copy(q,hide?.45:1)}
  }
  ambience(scene,z,n,k);
  const near=scene.close();
  if(!scene.dialog&&!scene.seat){for(const o of scene.actions)if(o!==near&&(o.house||o.to)&&Math.hypot(o.x-h.x,o.y-h.y)<175){const [x,y]=project(scene,o.x,o.y);FloorPlan.tag(c,x,y-(o.house?104:112),o.house?.sign&&o.house.sign!=='CASA ZEN'?o.house.sign.toLowerCase().replace(/(^|\s)\S/g,m=>m.toUpperCase()):o.label,false)}
   if(near){const [x,y]=project(scene,near.x,near.y),q=near.n&&d.cut[near.n];FloorPlan.tag(c,q?q[4]+q[2]/2-v.cx:x,Math.max(60,near.skin?y-88:near.house?y-104:q?q[5]-v.cy-12:y-30),near.label,true)}}
  const dest=scene.path?.[0];if(dest){const [x,y]=project(scene,dest.x,dest.y);c.strokeStyle='#ffc857';c.lineWidth=2;c.beginPath();c.ellipse(x,y,8,5,0,0,7);c.stroke()}
  if(tick%240===0)prune()}
 function jets(c,t,x,y,r){for(let i=0;i<30;i++){const f=(t/900+i/15)%1,s=i%2?1:-1;c.fillStyle=i%3?'#a6e2ee':'#f2fdff';c.fillRect(Math.round(x+s*(3+20*r*f)),Math.round(y+3-26*f+52*f*f),1,2)}}
 function waves(scene,n){const c=scene.c;for(let j=0;j<2;j++)for(let u=-Math.ceil(VIEW.w/2/S)-20;u<VIEW.w;u+=5){const x=scene.player.x+u,p=scene.t*.0011+j*1.9,[a,b]=project(scene,x,shore(x)+4+14*Math.sin(p+x*.004)-46*j);if(a<-6||a>VIEW.w+6||x>810&&x<1165||x>526&&x<578||data.playa.blocks.some(q=>x>q.x-12&&x<q.x+q.w+12&&q.y>shore(x)))continue;c.fillStyle=j?'rgba(230,250,246,'+(.34-n*.2)+')':'rgba(255,255,250,'+(.62-n*.36)+')';c.fillRect(a,b,6,j?1:2)}
  if(n<.6)for(let i=0;i<6;i++){const x=Math.round((i*173+scene.t*.026)%(VIEW.w+80))-40,y=Math.round(74+i*11+12*Math.sin(i+scene.t*.0011)),w=.3+.5*Math.sin(scene.t*.006+i);c.fillStyle='#3a3550';for(let j=-5;j<=5;j++)c.fillRect(x+j,y-Math.round(Math.abs(j)*w),1,1)}}
 function ambience(scene,z,n,k){const c=scene.c,t=scene.t;
  if(k>.05){c.save();c.globalCompositeOperation='multiply';c.fillStyle='rgba(255,168,124,'+(k*.5*(1-n*.75)).toFixed(3)+')';c.fillRect(0,0,VIEW.w,432);c.restore()}
  if(rains()){c.save();c.globalCompositeOperation='multiply';c.fillStyle='rgba(120,132,160,.42)';c.fillRect(0,0,VIEW.w,432);c.restore();c.fillStyle='rgba(206,226,246,.34)';for(let i=0;i<130;i++){const x=Math.floor((i*401-t*.09+9e6)%VIEW.w),y=Math.floor((t*.62+i*127)%432);c.fillRect(x,y,1,9)}for(let i=0;i<34;i++){const f=(t/420+i*.37)%1,x=(i*233+Math.floor(t/420+i*.37)*71)%VIEW.w,y=250+(i*53)%170;c.fillStyle='rgba(222,238,250,'+(.5*(1-f)).toFixed(2)+')';c.fillRect(x-f*4,y,2+f*8,1)}return}
  if(['parque','afueras','instituto'].includes(z)&&n<.7)for(let i=0;i<13;i++){const f=(t*.00006*(1+i%3*.3)+i*.137)%1,x=(i*97+f*150+Math.sin(t*.001+i)*14+VIEW.w-scene.extView.cx*.6%VIEW.w)%VIEW.w;c.fillStyle=i%2?'#f6c6d2':'#eaa2b8';c.fillRect(Math.round(x),Math.round(40+f*360),i%3?2:3,2)}
  if(n>.5&&z!=='centro'&&z!=='playa')for(let i=0;i<14;i++){const x=(i*211+Math.sin(t*.0005+i)*30-scene.extView.cx%VIEW.w+2*VIEW.w)%VIEW.w,y=210+(i*47)%150+Math.sin(t*.0009+i*2)*12;scene.halo(x,y,8,'#d8e87a',.5*Math.max(0,Math.sin(t*.0016+i*1.7))*n)}
  const g=scene.extVig||=(()=>{const g=c.createRadialGradient(VIEW.w/2,216,210,VIEW.w/2,216,VIEW.w*.66);g.addColorStop(0,'#120c2400');g.addColorStop(1,'#120c2466');return g})();c.fillStyle=g;c.fillRect(0,0,VIEW.w,432)}
 return {cielo,stamp:()=>skyKey,areas,has:z=>ids.includes(z),free,install,view,project,unproject,draw,traffic,blocked,night,dusk,rains,person};
})();
