/* Muñeco articulado: toma los sprites originales de cada personaje, les separa los brazos y los vuelve a dibujar
   en cualquier postura (sujetar una marcadora, botar, tirar a canasta, conducir). No cambia el diseño de nadie. */
const Muneco=(()=>{
 const hechos=new Map();let armas=null;
 const cargaArmas=()=>{if(!armas){armas=new Image();armas.src='assets/mundo/armas.webp?v=170'}return armas};
 // Origen de los fotogramas: 0 frente, 1 perfil derecho, 2 espalda
 function tira(g,n){
  if(n==='Zen')return {src:g.textures.get('zen-casual-v5').getSourceImage(),ox:0,oy:0,w:160,h:256,anda:(d,f)=>[f,d],quieto:d=>d===0?[0,4]:d===1?[7,1]:[3,2],raya:'#efd8b4'};
  const m=g.motionCast[n];if(!m)return null;const trio=m.source.width<700;
  return trio?{src:m.source,ox:0,oy:m.offset,w:96,h:160,anda:(d,f)=>[f>>1,d],quieto:d=>[4,d]}:{src:m.source,ox:0,oy:m.offset,w:96,h:160,anda:(d,f)=>[f,d],quieto:d=>d===0?[0,3]:d===1?[7,1]:[3,2]}}
 function prepara(g,n){
  if(hechos.has(n))return hechos.get(n);const t=tira(g,n);if(!t)return null;const {w,h}=t,o=document.createElement('canvas');o.width=w*9;o.height=h*3;const c=o.getContext('2d',{willReadFrequently:true}),tmp=document.createElement('canvas');tmp.width=w;tmp.height=h;const q=tmp.getContext('2d',{willReadFrequently:true});
  const lee=([a,b])=>{q.clearRect(0,0,w,h);q.drawImage(t.src,t.ox+a*w,t.oy+b*h,w,h,0,0,w,h);return q.getImageData(0,0,w,h)};
  const P={o,w,h,t,dir:[]},op=(d,x,y)=>x>=0&&x<w&&d[(y*w+x)*4+3]>120,tramo=(d,y,cx)=>{let l=0,r=w-1;while(l<w&&!op(d,l,y))l++;while(r>=0&&!op(d,r,y))r--;return [l,r]};
  for(let dir=0;dir<3;dir++){
   const I=lee(t.quieto(dir)),d=I.data;let y0=0,y1=h-1;const fila=y=>{for(let x=0;x<w;x++)if(op(d,x,y))return true;return false};while(y0<h&&!fila(y0))y0++;while(y1>0&&!fila(y1))y1--;
   const H=y1-y0+1,Y=k=>Math.round(y0+k*H),[pl,pr]=tramo(d,Y(.77)),cx=(pl+pr)/2,A={y0,y1,H,cx};
   if(dir===0){ // colores de manga y mano, tomados del propio dibujo
    const med=(a,b)=>{const L=[];for(let y=Y(a);y<Y(b);y++)for(let x=0;x<w;x++)if((x<pl-2||x>pr+2)&&op(d,x,y)){const i=(y*w+x)*4,s=d[i]+d[i+1]+d[i+2];if(s>90)L.push([s,d[i],d[i+1],d[i+2]])}L.sort((p,q)=>p[0]-q[0]);return L.length?L[Math.floor(L.length*.55)].slice(1):[90,60,60]};
    const cara=[];for(let y=Y(.2);y<Y(.32);y++)for(let x=Math.round(cx-w*.1);x<cx+w*.1;x++){const i=(y*w+x)*4;if(op(d,x,y)&&d[i]>150&&d[i]>d[i+1]*1.15&&d[i+1]>d[i+2]*.95)cara.push([d[i]+d[i+1]+d[i+2],d[i],d[i+1],d[i+2]])}cara.sort((p,q)=>p[0]-q[0]);
    P.piel=cara.length?cara[Math.floor(cara.length*.6)].slice(1):[220,150,110];P.manga=med(.44,.55);const L=[];for(let y=Y(.74);y<Y(.86);y++)for(let x=pl;x<=pr;x++){const i=(y*w+x)*4,s=d[i]+d[i+1]+d[i+2];if(op(d,x,y)&&s>70)L.push([s,d[i],d[i+1],d[i+2]])}L.sort((p,q)=>p[0]-q[0]);P.pant=L.length?L[Math.floor(L.length*.6)].slice(1):[60,60,70]}
   const piel=(D,i)=>{const s=(D[i]+D[i+1]+D[i+2])/(P.piel[0]+P.piel[1]+P.piel[2]);return s>.45&&s<1.35&&[0,1,2].every(k=>Math.abs(D[i+k]-P.piel[k]*s)<20)&&D[i]>D[i+2]*1.25};
   const cad=Y(.615),fin=Y(.735),hom=Y(.415);
   const limpia=(D,soloPiernas)=>{ // quita brazos (frente y espalda) o manos (perfil)
    if(dir!==1){for(let y=soloPiernas?cad:hom;y<fin;y++){const m=y<Y(.6)?2:1;for(let x=0;x<w;x++)if(x<pl-m||x>pr+m)D[(y*w+x)*4+3]=0;for(const x of [pl-m,pr+m]){const i=(y*w+x)*4;if(D[i+3]>120&&y>hom+2){D[i]=26;D[i+1]=14;D[i+2]=28}}}}
    else for(let y=Y(.55);y<fin;y++){const lim=[pl-3,pr+3];for(let x=0;x<w;x++){const i=(y*w+x)*4;if(!D[i+3])continue;if(x<lim[0]-2||x>lim[1]+2){D[i+3]=0;continue}if(piel(D,i)){let j=0;for(let k=1;k<12&&!j;k++)for(const e of [-k,k]){const u=(y*w+x+e)*4;if(x+e>0&&x+e<w&&D[u+3]>120&&!piel(D,u)&&D[u]+D[u+1]+D[u+2]>70){j=u;break}}if(j){D[i]=D[j];D[i+1]=D[j+1];D[i+2]=D[j+2]}}}}};
   const base=new Uint8ClampedArray(d);limpia(base,false);
   for(let f=0;f<9;f++){const F=f<8?lee(t.anda(dir,f)):lee(t.quieto(dir)),D=F.data;limpia(D,true);let a0=0;while(a0<h&&!(()=>{for(let x=0;x<w;x++)if(op(D,x,a0))return true})())a0++;
    const sube=a0-y0;const out=c.createImageData(w,h);out.data.set(D);for(let y=0;y<cad;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4,ys=y-sube,j=(ys*w+x)*4;if(ys>=0&&ys<h){for(let k=0;k<4;k++)out.data[i+k]=base[j+k]}else out.data[i+3]=0}
    c.putImageData(out,f*w,dir*h);(A.sube||=[])[f]=sube}
   A.hombros=dir===1?[[cx+w*.0,Y(.43)],[cx+w*.03,Y(.43)]]:[[pl-1,Y(.432)],[pr+1,Y(.432)]];P.dir.push(A)}
  hechos.set(n,P);return P}
 const rgb=(c,k=1)=>'rgb('+c.map(v=>Math.min(255,Math.round(v*k))).join()+')';
 // Un brazo con codo: del hombro a la mano, ambos en pixeles del lienzo
 function brazo(c,P,H,s,m,codo){const L1=H*.155,L2=H*.15,g=H*.072;let dx=m[0]-s[0],dy=m[1]-s[1],d=Math.hypot(dx,dy)||.01;const D=Math.min(d,L1+L2-.5);if(d>D){m=[s[0]+dx*D/d,s[1]+dy*D/d];dx=m[0]-s[0];dy=m[1]-s[1];d=D}
  const a=(L1*L1-L2*L2+d*d)/(2*d),h=Math.sqrt(Math.max(0,L1*L1-a*a)),e=[s[0]+dx*a/d-dy/d*h*codo,s[1]+dy*a/d+dx/d*h*codo],u=.82,w=[e[0]+(m[0]-e[0])*u,e[1]+(m[1]-e[1])*u];
  const traza=(col,an,fin)=>{c.strokeStyle=col;c.lineWidth=an;c.beginPath();c.moveTo(...s);c.lineTo(...e);c.lineTo(...fin);c.stroke()};c.lineCap='round';c.lineJoin='round';
  c.fillStyle='#1a0f1c';c.beginPath();c.arc(m[0],m[1],g*.62+1,0,7);c.fill();traza('#1a0f1c',g+2,w);traza(rgb(P.manga,.72),g,w);c.save();c.translate(-.6,-.8);traza(rgb(P.manga,1.12),g*.62,w);c.restore();if(P.t.raya)traza(P.t.raya,g*.17,[e[0]+(m[0]-e[0])*.7,e[1]+(m[1]-e[1])*.7]);
  c.fillStyle=rgb(P.piel,.86);c.beginPath();c.arc(m[0],m[1],g*.6,0,7);c.fill();c.fillStyle=rgb(P.piel,1.06);c.beginPath();c.arc(m[0]-.5,m[1]-.7,g*.4,0,7);c.fill()}
 /* o: dir 0 frente 1 perfil 2 espalda, flip, f fotograma (8 = quieto), manos [[x,y],[x,y]] en alturas de cuerpo desde los pies,
    arma, ang (radianes en pantalla), retro 0..1, corte (0..1: solo se dibuja hasta esa altura), extra(c,H) entre cuerpo y brazos */
 function pinta(g,c,n,x,y,k,o){const P=prepara(g,n);if(!P)return;const d=o.dir||0,A=P.dir[d],K=(n==='Zen'?k*43/160:k*42/96*((typeof elenco!=='undefined'&&elenco[n]?.size)||1)),H=A.H*K,f=o.f??8,sub=(A.sube[f]||0)*K;
  c.save();c.translate(Math.round(x),Math.round(y));if(o.flip&&d===1)c.scale(-1,1);c.imageSmoothingEnabled=false;
  const px=(X,Y)=>[(X-A.cx)*K,(Y-A.y1)*K+sub],S=A.hombros.map(q=>px(...q)),esp=o.flip&&d===1?-1:1;let M=(o.manos||[[-.12,.4],[.12,.4]]).map(m=>[m[0]*H,-m[1]*H]);
  const cuerpo=()=>{if(o.sentado)piernas();const w=Math.round(P.w*K),h=Math.round(P.h*K),q=o.corte??1,top=Math.round((-A.y1)*K);if(q<1){const sh=Math.round(A.y0+A.H*(1-q));c.drawImage(P.o,f*P.w,d*P.h,P.w,sh,Math.round(-A.cx*K),top,w,Math.round(sh*K))}else c.drawImage(P.o,f*P.w,d*P.h,P.w,P.h,Math.round(-A.cx*K),top,w,h)};
  // piernas sentadas (moto y vehiculos abiertos)
  const piernas=()=>{const g=H*.088,l=(a,col,an)=>{c.strokeStyle=col;c.lineWidth=an;c.beginPath();a.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));c.stroke()};c.lineCap='round';c.lineJoin='round';const y=-H*.4,L=d===1?[[[0,y],[H*.2,y+H*.02],[H*.17,y+H*.25]]]:[[[-H*.05,y],[-H*.13,y+H*.07],[-H*.12,y+H*.25]],[[H*.05,y],[H*.13,y+H*.07],[H*.12,y+H*.25]]];for(const a of L){l(a,'#1a0f1c',g+2);l(a,rgb(P.pant,.82),g);l(a,rgb(P.pant,1.08),g*.5);const [x,z]=a[2];c.fillStyle='#1a0f1c';c.fillRect(x-g*.6-1,z-1,g*1.7+2,g*.8+2);c.fillStyle='#d9d2c8';c.fillRect(x-g*.6,z,g*1.7,g*.8)}};
  let arma=null;
  if(o.arma&&ARMAS_ATLAS.a[o.arma]){const a=ARMAS_ATLAS.a[o.arma],im=cargaArmas(),e=H/150*(o.tam||1);let t=o.ang||0;if(esp<0)t=Math.PI-t;const izq=Math.cos(t)<-.01,ca=Math.cos(t),sa=Math.sin(t),piv=[(d===1?.05:0)*H,-(d===1?.53:.5)*H+sub],av=H*(a.w>50?.02:.13)-(o.retro||0)*H*.05,gx=piv[0]+ca*av,gy=piv[1]+sa*av;
   const loc=(u,v)=>{const X=(u-a.g[0])*e,Y=(v-a.g[1])*e*(izq?-1:1);return [gx+X*ca-Y*sa,gy+X*sa+Y*ca]};M=[loc(...a.g),loc(...a.f)];if(d===2)M.reverse();o.boca=(()=>{const [X,Y]=loc(...a.b);return [x+X*esp,y+Y]})();
   arma=()=>{if(!im.complete||!im.naturalWidth)return;c.save();c.translate(gx,gy);c.rotate(t);if(izq)c.scale(1,-1);c.drawImage(im,a.x,a.y,a.w,a.h,-a.g[0]*e,-a.g[1]*e,a.w*e,a.h*e);c.restore()}}
  const cod=o.codo||(d===1?[1,1]:[1,-1]);
  if(d===2){if(arma)arma();o.extra?.(c,H);if(o.manos&&o.delante){cuerpo();brazo(c,P,H,S[0],M[0],cod[0]);brazo(c,P,H,S[1],M[1],cod[1])}else{brazo(c,P,H,S[0],M[0],cod[0]);brazo(c,P,H,S[1],M[1],cod[1]);cuerpo()}}
  else if(d===1){brazo(c,P,H,S[1],M[1],cod[1]);cuerpo();arma?.();o.extra?.(c,H);brazo(c,P,H,S[0],M[0],cod[0])}
  else{cuerpo();if(!arma)o.extra?.(c,H);if(arma){brazo(c,P,H,S[1],M[1],cod[1]);arma();brazo(c,P,H,S[0],M[0],cod[0])}else{brazo(c,P,H,S[0],M[0],cod[0]);brazo(c,P,H,S[1],M[1],cod[1])}}
  c.restore();return H}
 return {pinta,prepara,cargaArmas,get armas(){return cargaArmas()}};
})();
