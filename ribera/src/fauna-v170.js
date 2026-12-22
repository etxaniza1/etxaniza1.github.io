/* Animales de la calle. Cada zona tiene los suyos; huyen, se acercan, nadan o levantan el vuelo segun su especie. */
const Fauna=(()=>{
 const U=40,A=ANIMALES,rnd=(a,b)=>a+Math.random()*(b-a),lista={};
 // [especie, x, y, cuantos, radio] en metros. 'aire' vuela en circulos sobre la zona.
 const SITIOS={
  centro:[['gato0',-39.8,-9.4,1,5],['gato1',-55,-19.4,1,7],['gato2',-20,14.6,1,8],['gato0',-54,-44.6,1,7],['gato1',2,-45,1,6],['gato2',66,-19.6,1,5],['gato0',24,-24.4,1,5],['gato1',-46,-10.6,1,6],['gato0',-14,-46,1,5],['gato2',8,1.4,1,4],['perro0',-33,-18.8,1,9],['perro1',50,-26,1,7],['perro1',-5,10.6,1,9],['paloma',38,-4.4,7,3.4],['paloma',31,-14,4,2.4],['paloma',-30,-43.6,6,3],['paloma',-52,-11,5,3],['paloma',4,-11,4,3],['gorrion',-36,-2.6,4,1.8],['gorrion',18.6,-24.6,4,1.6],['gorrion',-3.4,-17.4,4,1.6],['gaviota',-34,15.2,3,4],['gaviota',20,15.2,3,4],['gaviota',56,15,3,4],['gaviota',0,20,4,34,'aire'],['paloma',0,-30,3,30,'aire']],
  playa:[['gaviota',-14,-3,5,5],['gaviota',14.6,.2,4,4],['gaviota',38,-1.4,4,5],['gaviota',-46,-1.2,3,3],['gaviota',14,-12,2,1.2],['gaviota',0,-16,7,40,'aire'],['cangrejo',-8,-4.4,3,3],['cangrejo',6,-4.2,2,3],['cangrejo',36,-4,2,3],['perro0',4,-.6,1,12],['gato2',-58,-7.6,1,4],['gato1',52,2,1,5],['gorrion',-20,5.2,4,2]],
  parque:[['pato',17,-11,5,6,'agua'],['pato',20,-14.4,2,3,'agua'],['pato',10.6,-3.4,2,2],['ardilla',-10,-14,1,6],['ardilla',-28,-13,1,6],['ardilla',8,-23.4,1,6],['ardilla',34,-14,1,5],['conejo',-36,-14,2,5],['conejo',24,-24,2,5],['paloma',-3,-1.6,5,3],['gorrion',-14,1.6,5,2.4],['gorrion',22,1.8,4,2],['perro1',-20,2,1,9],['gato0',38,-1.6,1,4],['mariposa',-8,-13,4,5],['mariposa',30,-6,3,4],['mariposa',-30,-3,3,4]],
  afueras:[['gato0',-6,2.4,1,5],['gato2',18,2.2,1,6],['gato1',-22,2.4,1,5],['perro0',8,2.6,1,10],['gorrion',-12,2.2,5,2.4],['gorrion',12,2.4,4,2],['conejo',-20,-12.6,2,4],['conejo',20,-12.6,1,4],['mariposa',4,-10,3,6],['mariposa',-16,-9,3,5],['ardilla',28,-12,1,5],['paloma',0,-6,2,26,'aire']],
  instituto:[['gorrion',-9,1.6,5,2.2],['gorrion',10,-20.4,5,2.4],['paloma',0,-1.6,6,3],['gato0',-23,-16,1,6],['ardilla',18,-21,1,5],['ardilla',-31,-22,1,5],['mariposa',-15,-3.4,3,3],['mariposa',12,-22,3,4],['perro1',23,2,1,7],['paloma',0,-10,2,30,'aire']]};
 const VEL={gato:.75,perro:1.1,paloma:.5,gaviota:.5,gorrion:.6,pato:.4,ardilla:2.4,conejo:1.7,cangrejo:.5};
 const TAM={gorrion:1.5,paloma:1.35,gaviota:1.22,gato:1.2,ardilla:1.4,conejo:1.3,cangrejo:1.4,pato:1.25};
 const mojado=(d,x,y)=>(d.agua||[]).some(([l,r,t,b])=>x*U>l+16&&x*U<r-16&&y*U>t&&y*U<b);
 function nace(id){const d=MUNDO.zonas[id],L=[];for(const [e,x,y,n,r,modo] of SITIOS[id]||[])for(let i=0;i<n;i++){const k=e.replace(/\d/,''),b={e,k,cx:x,cy:y,r,modo,x:x+rnd(-r,r)*.7,y:y+rnd(-r,r)*.4,alt:0,an:'',t:rnd(0,3000),ms:rnd(500,4000),dir:Math.random()<.5?-1:1,fase:Math.random()*9,est:'quieto'};
   if(modo==='aire'){b.ang=rnd(0,6.28);b.rad=rnd(.4,1)*r;b.h=rnd(5.5,10)+(id==='playa'?0:4);b.vel=rnd(3,5)*(Math.random()<.5?-1:1)}
   else if(k==='mariposa'){b.col=Math.floor(Math.random()*3)}
   else for(let j=0;j<30&&!vale(id,d,b,b.x,b.y);j++){b.x=x+rnd(-r,r);b.y=y+rnd(-r,r)*.6}
   L.push(b)}return L}
 const vale=(id,d,b,x,y)=>b.modo==='agua'?mojado(d,x,y)&&!Mundo3D.free(id,x*U,y*U)||mojado(d,x,y):Mundo3D.free(id,x*U,y*U)&&(b.k==='gaviota'||b.k==='cangrejo'||!mojado(d,x,y));
 const pone=(b,e)=>{if(b.est!==e){b.est=e;b.t=0}};
 function piensa(b,id,d,dt,P,corre){const s=dt/1000;b.t+=dt;b.ms-=dt;
  if(b.modo==='aire'){b.ang+=b.vel/b.rad*s;const x=b.cx+Math.cos(b.ang)*b.rad*1.6,y=b.cy+Math.sin(b.ang)*b.rad*.35;b.dir=x>b.x?1:-1;b.x=x;b.y=y;b.alt=b.h+Math.sin(b.ang*3+b.fase)*.8;b.an='vuela';b.plana=b.k==='gaviota'&&Math.sin(b.ang*5+b.fase)>-.2;return}
  if(b.k==='mariposa'){b.fase+=s;b.x=b.cx+Math.sin(b.fase*.7+b.t*0)*b.r*.6+Math.sin(b.fase*2.3)*.5;b.y=b.cy+Math.cos(b.fase*.5)*b.r*.4;b.alt=.7+Math.sin(b.fase*3.1)*.3+Math.sin(b.fase*1.3)*.25;return}
  const ave=['paloma','gaviota','gorrion'].includes(b.k),dx=b.x-P.x,dy=b.y-P.y,dist=Math.hypot(dx,dy*1.2);
  if(b.est==='vuela'){const f=Math.min(1,b.t/b.dur),g=f*f*(3-2*f);b.x=b.ox+(b.dx-b.ox)*g;b.y=b.oy+(b.dy-b.oy)*g;const h0=b.h0||0;b.alt=Math.sin(Math.PI*Math.min(1,f*1.02))*b.alza;b.dir=b.dx>b.ox?1:-1;b.an='vuela';b.plana=false;if(f>=1){b.alt=0;pone(b,'quieto');b.ms=rnd(400,1500)}return}
  if(ave&&(dist<(corre?2.6:1.5)||b.susto)){b.susto=0;for(let j=0;j<20;j++){const a=Math.atan2(dy,dx)+rnd(-1.1,1.1),r=rnd(4,8)+j*.2,x=Math.abs(b.x-b.cx)>9?b.cx+rnd(-b.r,b.r):b.x+Math.cos(a)*r,y=Math.abs(b.y-b.cy)>5?b.cy+rnd(-b.r,b.r)*.5:b.y+Math.sin(a)*r*.5;if(vale(id,d,b,x,y)||j===19){if(j===19){b.dx=b.cx;b.dy=b.cy}else{b.dx=x;b.dy=y}break}}b.ox=b.x;b.oy=b.y;b.alza=rnd(1.4,3);b.dur=rnd(1300,2100);pone(b,'vuela');if(Math.random()<.4&&Mundo3D.R)FX.suelta('hoja',b.x,(b.sue||0)+.3,b.y,1,{col:[.8,.8,.86],vel:.4,sube:.6,g:1.2,vida:1400,tam:.05});return}
  const huye=(['ardilla','conejo','cangrejo'].includes(b.k)&&dist<(corre?3.2:2))||(b.k==='gato'&&corre&&dist<1.5);
  if(huye&&b.est!=='anda'||huye&&b.ms<200){const a=Math.atan2(dy,dx)+rnd(-.5,.5);b.tx=b.x+Math.cos(a)*3.4;b.ty=b.y+Math.sin(a)*1.6;b.prisa=b.k==='gato'?2.6:1.5;pone(b,'anda');b.ms=1500}
  if(b.k==='perro'&&b.amigo>0){b.amigo-=dt;if(dist>1.5){b.tx=P.x+(dx>0?.9:-.9);b.ty=P.y+.1;b.prisa=dist>3?2.2:1.4;if(b.est!=='anda')pone(b,'anda');b.ms=600}else if(b.est==='anda'){pone(b,'quieto');b.ms=1500;b.dir=dx>0?-1:1}}
  if(b.est==='anda'){let ex=b.tx-b.x,ey=b.ty-b.y,l=Math.hypot(ex,ey);const v=(VEL[b.k]||.6)*(b.prisa||1)*s;if(l<.12||b.ms<-4000){pone(b,b.k==='gato'&&Math.random()<.35?'tumbado':'quieto');b.ms=rnd(1800,7000)*(ave?.4:1);b.prisa=1}else{const nx=b.x+ex/l*v,ny=b.y+ey/l*v;if(vale(id,d,b,nx,ny)){b.x=nx;b.y=ny;if(Math.abs(ex)>.08)b.dir=ex>0?1:-1;b.paso=(b.paso||0)+v}else{pone(b,'quieto');b.ms=rnd(500,1500);b.prisa=1}}}
  else if(b.ms<0){if(Math.random()<.7){const lejos=ave?1.4:b.r;for(let j=0;j<8;j++){b.tx=b.x+rnd(-lejos,lejos);b.ty=b.y+rnd(-lejos,lejos)*.35;if(Math.abs(b.tx-b.cx)<b.r&&Math.abs(b.ty-b.cy)<b.r*.6&&vale(id,d,b,b.tx,b.ty))break;b.tx=b.cx;b.ty=b.cy}b.prisa=1;pone(b,'anda')}else b.t=0;b.ms=rnd(1500,5000)}
  b.an=b.modo==='agua'?'nada':b.est==='anda'?'anda':ave?'picotea':b.k==='pato'?'anda':b.k==='cangrejo'?'anda':b.est==='tumbado'?'tumbado':'quieto'}
 function dibuja(scene,dt,c){const id=scene.zone,d=MUNDO.zonas[id];if(!SITIOS[id])return;const L=lista[id]||=nace(id),R=Mundo3D.R,h=scene.player,P={x:h.x/U,y:h.y/U},corre=scene.walking&&(scene.running||scene.keys?.SHIFT?.isDown),quieta=Mundo3D.capa,T=scene.t/1000;
  const coches=c.zona.ring.concat(c.zona.cars);
  for(const b of L){if(!c.seen(b.x,b.y,b.modo==='aire'?30:9)){if(b.modo==='aire')piensa(b,id,d,Math.min(dt,60),P,false);continue}
   piensa(b,id,d,Math.min(dt,60),quieta?{x:999,y:999}:P,corre);if(b.k!=='mariposa'&&b.modo!=='aire'&&b.est!=='vuela'&&coches.some(o=>Math.abs(o.x-b.x)<3&&Math.abs(o.z-b.y)<1.6&&o.v>1))b.susto=1;
   const sue=b.modo==='aire'?0:b.modo==='agua'?-.02:c.alt(b.x,b.y),luz=[1,1,1].map((v,i)=>v*(1-c.n*[.45,.38,.2][i])*(c.wet?.85:1));b.sue=b.sue===undefined||Math.abs(b.sue-sue)>1?sue:b.sue+(sue-b.sue)*Math.min(1,dt/90);
   if(b.k==='mariposa'){if(c.n<.6&&!c.wet)FX.pon('mari'+b.col+(Math.sin(T*22+b.fase*5)>0?1:0),b.x,b.sue+b.alt,b.y,.17,luz);continue}
   if(b.modo==='aire'&&(c.n>.7||c.wet))continue;
   const q=A.esp[b.e][b.an]||A.esp[b.e].quieto||A.esp[b.e].anda,n=q.f.length;let f;if(b.an==='anda')f=b.est==='anda'?Math.floor((b.paso||0)*({gato:9,perro:7,paloma:22,gaviota:16,gorrion:26,pato:18,ardilla:8,conejo:5.4,cangrejo:26}[b.k]||10))%n:0;else if(b.an==='vuela')f=b.plana?6%n:Math.floor(b.t/({gaviota:85,gorrion:45}[b.k]||60)+b.fase+T*0)%n;else if(b.an==='picotea')f=Math.sin(T*.9+b.fase*3)>.1?Math.floor(b.t/110)%n:0;else f=Math.floor((b.t+b.fase*300)/({tumbado:420,nada:240}[b.an]||170))%n;
   if(b.modo==='aire')b.t+=0;const [u,v]=q.f[f],Q=TAM[b.k]||1,w=q.w/100*Q,al=q.h/100*Q,m=b.dir<0,W=A.tam[0],H=A.tam[1];
   Mundo3D.put(R.animales,[b.x+(m?-1:1)*q.ox/100*Q,b.sue+b.alt+q.oy/100*Q-.02,b.y],[w,al,1],[...luz,1],m?[(u+q.w)/W,v/H,-q.w/W,q.h/H]:[u/W,v/H,q.w/W,q.h/H]);
   if(b.modo!=='aire'&&b.modo!=='agua')Mundo3D.put(R.disc,[b.x,b.sue+.03,b.y-.03],[w*.95,1,.22+w*.18],[1,1,1,.55/(1+b.alt)]);
   if(b.modo==='agua'&&Math.sin(T*2+b.fase)>-.6)Mundo3D.put(R.luces,[b.x,-.03,b.y+.02],[w*1.5,.05,1],[.5,.62,.66,.5],[0,0,.001,.001])}
  if(!quieta){acciones(scene,L);FX.particulas(dt,c.alt)}}
 // Gatos y perros se pueden acariciar
 function acciones(scene,L){for(const b of L)if(b.k==='gato'||b.k==='perro'){const a=b.accion||={k:'animal',label:'Acariciar',b_:b,w:30};a.x=a.ux=b.x*U;a.y=b.y*U;a.uy=a.y+14;if(!scene.actions.includes(a))scene.actions.push(a)}}
 function acaricia(g,a){Son.son('mimo');const b=a.b_;pone(b,b.k==='gato'&&Math.random()<.4?'tumbado':'quieto');b.ms=5000;b.dir=g.player.x/U>b.x?1:-1;FX.suelta('corazon',b.x,(b.sue||0)+.55,b.y+.1,4,{vel:.5,sube:1.1,g:.4,vida:1300,tam:.15});const j=Juego.datos();j.mimos=(j.mimos||0)+1;
  if(b.k==='perro'){b.amigo=14000;g.say(['Mueve la cola tan rápido que se le va el cuerpo entero.','Te ofrece la pata. Trato hecho.','Decide acompañarte un rato.'][j.mimos%3])}else g.say(['Ronronea y se frota contra tu pierna.','Te mira, bosteza y se deja rascar la barbilla.','Finge que no le importas. Pero no se va.'][j.mimos%3]);save()}
 return {dibuja,acaricia,lista}
})();
