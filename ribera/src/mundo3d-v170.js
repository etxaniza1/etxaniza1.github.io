/* Exteriores HD-2D: mundos 3D con luz horneada, personajes y plantas 2D. Se apagan en Ajustes (record.flatCity).
   Unidades del mundo: metros. x este, y arriba, z sur. 1 m = 40 unidades de juego. Datos: herramientas/salas/mundo3d.py. */
const Mundo3D=(()=>{
 const D=MUNDO,U=40,F=620,DIST=17,ALTO=6.9,HZ=86,VER='170';let R=null,fail=false,Z=null;
 const supported=(()=>{try{return !!document.createElement('canvas').getContext('webgl2')}catch{return false}})();
 const has=z=>!!D.zonas[z],on=(z='centro')=>supported&&!fail&&!record.flatCity&&has(z),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t)};
 // --- Zonas: plano, colisiones (mapa de bits de 4 unidades) y acciones
 const PINTURA=[[.82,.16,.13],[.93,.92,.88],[.12,.42,.5],[.95,.62,.12],[.16,.22,.34],[.36,.52,.3],[.72,.75,.78],[.36,.14,.24],[.2,.46,.78]];
 const C=4,zonas={};
 function zona(id){let q=zonas[id];if(q)return q;const d=D.zonas[id],A=d.area,GW=Math.ceil((A[1]-A[0])/C)+1,GH=Math.ceil((A[3]-A[2])/C)+1,bits=new Uint8Array(GW*GH);q=zonas[id]={id,d,A,GW,GH,bits,cars:[],ring:[]};
  const fill=(l,r,t,b)=>{if(r<A[0]||l>A[1])return;for(let y=Math.max(0,Math.ceil((t-A[2])/C));y<=Math.min(GH-1,Math.floor((b-A[2])/C));y++)bits.fill(1,y*GW+clamp(Math.ceil((l-A[0])/C),0,GW),y*GW+clamp(Math.floor((r-A[0])/C)+1,0,GW))};
  for(const b of d.edificios)if(!b.fondo||b.fondo===2){fill((b.x-b.w/2)*U-7,(b.x+b.w/2)*U+7,(b.y-b.d)*U-6,b.y*U+7);if(b.m==='c_gris')fill((b.x+3)*U,(b.x+6.3)*U+5,(b.y-5.6)*U,(b.y-.6)*U+7);if(b.m==='principal')fill((b.x-3.7)*U,(b.x+3.7)*U,b.y*U,(b.y+3.1)*U)}
  for(const o of d.objetos)if(o.c&&!o.f)fill((o.x-o.c[0]/2)*U-6,(o.x+o.c[0]/2)*U+6,(o.y-o.c[1])*U-4,o.y*U+5);
  for(const o of d.objetos)if(o.m==='porton')for(const k of [-1,1])fill((o.x+k*4.1)*U-24,(o.x+k*4.1)*U+24,o.y*U-34,o.y*U+6);
  for(const [l,r,t,b] of d.agua||[])fill(l-4,r+4,t-3,b+3);
  for(const [l,r,t,b] of d.bordes||[])fill(l-4,r+4,t-3,b+4);
  // Relieve: alturas en centimetros, celdas de 20 cm
  if(d.rel){const [x0,y0,c]=d.rel.o,t=d.rel.t;let gw=0,gh=0;for(let i=0;i<t.length;i+=5){gw=Math.max(gw,t[i+1]);gh=Math.max(gh,t[i+3])}const g=new Int16Array(gw*gh);for(let i=0;i<t.length;i+=5)for(let j=t[i+2];j<t[i+3];j++)g.fill(t[i+4],j*gw+t[i],j*gw+t[i+1]);q.rel={x0,y0,c,gw,gh,g}}
  q.alt=(x,y)=>{const r=q.rel;return r?r.g[clamp(Math.floor((y-r.y0)/r.c),0,r.gh-1)*r.gw+clamp(Math.floor((x-r.x0)/r.c),0,r.gw-1)]/100:0};
  for(const b of d.edificios)b.h0=b.z??q.alt(b.x,b.y+.3);for(const o of d.objetos)o.h0=q.alt(o.x,o.y-.1)+(o.z||0);
  if(d.anillo){const a=d.anillo;for(let j=0;j<a.n;j++)q.ring.push({m:'ring',f:j/a.n*6.283,v:0,s:a.v+j%3*.5,t:j%5===1?[.96,.96,.94]:PINTURA[[0,1,3,8,2][j%5]],g:['deportivo','taxi','compacto','clasico','suv'][j%5]})}
  // Trafico por la derecha, en ambos sentidos
  const L=(d.suelo[1]-d.suelo[0])/2+12;q.L=L;for(const {c,n} of d.trafico){const [a,b]=d.calles[c];for(const dir of [1,-1])for(let j=0;j<n;j++){const s=c*7+j*3;const g=(c*5+j*3+(dir>0?0:4))%9,bus=n>2&&c===0&&dir<0&&j===1,m=bus?'bus':['berlina','compacto','furgo','suv','taxi','clasico','camioneta','deportivo','compacto'][g];q.cars.push({m,dir,i:c,x:-L+2*L*((j+(dir>0?0:.45))/n),z:dir>0?b-.35:a+1.95,v:3,s:4.6+s%5*.45,t:m==='bus'?PINTURA[2]:m==='taxi'?[.96,.96,.94]:PINTURA[[0,3,8,1,5,2,7,6,4][(c*4+j*2+(dir>0?0:5))%9]]})}}
  return q}
 function free(z,x,y){const q=zona(z),A=q.A;return x>A[0]&&x<A[1]&&y>A[2]&&y<A[3]&&!q.bits[Math.round((y-A[2])/C)*q.GW+Math.round((x-A[0])/C)]}
 const enAnillo=(a,x,y)=>((x-a.cx)/(a.R[0]+.3))**2+((y-a.cy)/(a.R[1]+.3))**2<1&&((x-a.cx)/(a.r[0]-.2))**2+((y-a.cy)/(a.r[1]-.2))**2>1;
 const road=(z,x,y)=>{const d=D.zonas[z];return d.calles.some(([a,b])=>y>a*U-6&&y<b*U+6)||!!d.anillo&&enAnillo(d.anillo,x/U,y/U)};
 const flat={},solid={};
 function build(id){const d=D.zonas[id],w={blocks:[],things:[],actions:[],ext:{hd:true}};
  for(const o of d.objetos)if(o.label&&!o.f){const q={x:o.x*U,y:o.y*U,w:o.c?o.c[0]*U:40,d:o.c?o.c[1]*U:20,k:o.k,label:o.label,to:o.to,dice:o.dice,rot:0,obj:o};q.ux=q.x;q.uy=q.y;w.things.push(q);w.actions.push(q)}
  for(const b of d.edificios)for(const p of b.puertas||[])w.actions.push({x:(b.x+p.dx)*U,y:(b.y+(p.ey||0))*U+18,k:p.k,label:p.label,dice:p.dice,house:{sign:p.sign||'',kind:p.k},b});
  const ids=[-395,74,845];(d.loose||[]).forEach(([x,y],i)=>{const o={x:Math.round(x*U),y:Math.round(y*U),k:'shell',label:'Recoger',loose:true,concha:ids[i],found:record.shells.includes(ids[i])};w.things.push(o);w.actions.push(o)});
  return w}
 function install(scene){for(const id in D.zonas){flat[id]||=scene.worlds[id];const now=scene.worlds[id]||={blocks:[],things:[],actions:[]},next=on(id)?solid[id]||=build(id):flat[id]||now;if(now!==next){const actors=now.things.filter(a=>a.skin);now.things=now.things.filter(a=>!a.skin);now.actions=now.actions.filter(a=>!a.skin);next.things.push(...actors);next.actions.push(...actors);scene.worlds[id]=next}limites[id]=on(id)?D.zonas[id].area:Exterior.areas[id]||[-400,400,-180,185]}const f=saltos.playa.find(s=>s[0]==='Faro');if(f)f.splice(2,2,...(on('playa')?[1008,-690]:[982,-152]));
  const g=on('centro');saltos.centro=saltos.centro.filter(s=>s[0]!=='Barrio alto');for(const s of saltos.centro){if(['Neón','Gran Plaza'].includes(s[0])){s[0]=g?'Gran Plaza':'Neón';s.splice(2,2,...(g?[1520,-180]:[2150,55]))}if(s[0]==='Muelle')s.splice(2,2,...(g?[1160,600]:[1470,42]))}if(g)saltos.centro.push(['Barrio alto','centro',-1440,-1740])}
 // --- Camara
 let zo=1,Fz=F,Hz=HZ;const cam={x:0,z:0,y:0,ok:false},alt=(x,y)=>Z?.alt?Z.alt(x,y):0;
 function follow(scene,dt){const h=capa?.foco||scene.player,m=D.zonas[scene.zone].suelo[1]-11,x=clamp(h.x/U,-m,m),z=h.y/U+DIST,y=alt(h.x/U,h.y/U);if(!cam.ok||Math.abs(cam.x-x)>12||Math.abs(cam.z-z)>8){cam.x=x;cam.z=z;cam.y=y;cam.ok=true}else{const k=1-Math.pow(.0016,dt/1000);cam.x+=(x-cam.x)*k;cam.z+=(z-cam.z)*k;cam.y+=(y-cam.y)*(1-Math.pow(.02,dt/1000))}}
 function project(x,y,up=0){const d=Math.max(.6,cam.z-y/U);return [Math.round(VIEW.w/2+(x/U-cam.x)*Fz/d),Math.round(Hz+(ALTO+cam.y-alt(x/U,y/U)-up)*Fz/d),Fz/d/U]}
 function unproject(px,py){if(py<Hz+30)py=Hz+30;const k=(py-Hz)/Fz;let d=3;while(d<70&&ALTO+cam.y-k*d>alt(cam.x+(px-VIEW.w/2)*d/Fz,cam.z-d))d+=.1;return [(cam.x+(px-VIEW.w/2)*d/Fz)*U,(cam.z-d)*U]}
 const long=c=>c.l_||(c.l_=(COCHES[c.g||c.m]?.l||4.4)/2);
 function anillo(scene,dt){const q=zona(scene.zone),a=D.zonas[scene.zone].anillo;if(!a)return;const T=6.28319,gente=scene.things.filter(p=>p.skin).concat(scene.player).filter(p=>enAnillo(a,p.x/U,p.y/U)).map(p=>Math.atan2(-(p.y/U-a.cy)/a.ry,(p.x/U-a.cx)/a.rx));
  for(const c of q.ring){const g=Math.hypot(a.rx*Math.sin(c.f),a.ry*Math.cos(c.f));let go=c.s;for(const p of gente){const d=(((p-c.f)%T+T)%T);if(d*g<7.5||(T-d)*g<2.6)go=0}for(const o of q.ring)if(o!==c){const d=(((o.f-c.f)%T+T)%T)*g;if(d<9)go=Math.min(go,d<6.4?0:o.v)}
   c.v+=clamp(go-c.v,-14*dt,2.4*dt);if(c.v<.05)c.v=0;c.f=(c.f+c.v*dt/g)%T;c.x=a.cx+a.rx*Math.cos(c.f);c.z=a.cy-a.ry*Math.sin(c.f);c.h=Math.atan2(a.ry*Math.cos(c.f),-a.rx*Math.sin(c.f))}}
 function traffic(scene,dt){dt/=1000;anillo(scene,dt);const {cars,L}=zona(scene.zone),W=2*L,people=scene.things.filter(a=>a.skin).concat(scene.player);
  for(const c of cars){let go=c.s;for(const p of people){const d=(p.x/U-c.x)*c.dir,z=p.y/U;if(z>c.z-2.2&&z<c.z+.45){if(d>0&&d<long(c)+3.4||Math.abs(d)<=long(c))go=0}}
   for(const o of cars)if(o!==c&&o.i===c.i&&o.dir===c.dir){const d=((o.x-c.x)*c.dir+W)%W;if(d<long(c)+long(o)+2.6)go=Math.min(go,d<long(c)+long(o)+1.5?0:o.v)}
   c.v+=clamp(go-c.v,-16*dt,2.4*dt);if(c.v<.05)c.v=0;c.x+=c.v*dt*c.dir;if(c.x>L)c.x-=W;if(c.x<-L)c.x+=W}}
 const blocked=(z,x,y)=>zona(z).cars.some(c=>Math.abs(x/U-c.x)<long(c)+.15&&y/U>c.z-1.8&&y/U<c.z+.2)||zona(z).ring.some(c=>{const dx=x/U-c.x,dy=c.z-y/U,k=Math.cos(c.h),s=Math.sin(c.h);return Math.abs(dx*k+dy*s)<2.35&&Math.abs(dy*k-dx*s)<1.05});
 // --- WebGL
 const vert=`attribute vec3 iPos;attribute vec3 iScale;attribute vec4 iTint;attribute vec4 iUV;attribute float iRot;uniform float uUnit,uTime,uSway;varying vec2 vUv;varying vec4 vTint;varying float vZ;varying vec3 vP;
 void main(){vec3 p=position*uUnit*iScale;if(iRot!=0.){float a=cos(iRot),b=sin(iRot);p.xz=vec2(p.x*a+p.z*b,p.z*a-p.x*b);}p.x+=uSway*sin(uTime*1.1+iPos.x*1.7)*p.y*.012;vec4 m=viewMatrix*vec4(p+iPos,1.);vUv=iUV.xy+uv*iUV.zw;vTint=iTint;vZ=-m.z;vP=p+iPos;gl_Position=projectionMatrix*m;}`;
 const frag=`precision highp float;uniform sampler2D tD,tN;uniform float uN,uDusk,uWet,uCut,uGlow,uTime,uPinta;uniform vec3 uFog;varying vec2 vUv;varying vec4 vTint;varying float vZ;varying vec3 vP;
 float bayer(vec2 p){vec2 a=floor(mod(p,4.));float x=a.x,y=a.y;return fract((mod(x*2.+y*3.,4.)*4.+mod(x*3.+y,4.)+.5)/16.);}
 void main(){vec4 d=texture2D(tD,vUv),n=texture2D(tN,vUv);if(uCut>0.&&d.a<uCut)discard;if(vTint.a<.99&&vTint.a<=bayer(gl_FragCoord.xy))discard;
 vec3 T=vTint.rgb;if(uPinta>0.){float a=max(d.r,max(d.g,d.b)),b=min(d.r,min(d.g,d.b));T=mix(vec3(1.),T,smoothstep(.34,.5,a)*(1.-smoothstep(.2,.34,(a-b)/max(a,.01))));}
 vec3 c=mix(d.rgb*T*mix(vec3(1.),vec3(1.16,.83,.72),uDusk*(1.-uN)),n.rgb*mix(vec3(1.),T,.6)*1.04,uN);c*=mix(vec3(1.),vec3(.66,.72,.82),uWet);c+=c*uGlow;
 float f=smoothstep(22.,86.,vZ)*mix(.5,.46,uN);c=mix(c,uFog,f);gl_FragColor=vec4(c,1.);}`;
 // Agua: la mascara guarda la distancia a la orilla (R=.5 en la linea, 16 pasos por metro)
 const agua=frag.replace('varying vec2 vUv;','varying vec2 vUv;uniform sampler2D tM;uniform vec4 uM;uniform float uMar;').replace('vec3 c=mix(',`vec2 m=(vP.xz-uM.xy)/uM.zw;float sd=(texture2D(tM,clamp(m,.001,.999)).r-.502)*15.94;vec2 p=floor(vP.xz*11.)/11.;
 float ola=uMar*(.34*sin(p.x*.55+uTime*.8)+.2*sin(p.x*1.4-uTime*1.15+p.y*.5));float e=sd+ola+.05*sin(p.x*5.+uTime*2.);
 if(e>0.){float lejos=smoothstep(30.,110.,vZ),k=smoothstep(0.,mix(2.6,7.,uMar),e);vec3 dd=mix(mix(vec3(.45,.76,.72),d.rgb,.35*(1.-k)),mix(vec3(.25,.56,.58),vec3(.13,.40,.55),uMar),k),nn=mix(vec3(.13,.24,.42),vec3(.06,.13,.32),k);
  float w=sin(p.x*1.3+uTime*.9+sin(p.y*2.1+uTime*.6)*1.4)*sin(p.y*3.7-uTime*.7),w2=sin(p.x*.23+p.y*.9+uTime*.35)*sin(p.y*.33-uTime*.2);dd+=(step(.74,w)*vec3(.17,.19,.17)+step(.45,w2)*vec3(.03,.045,.04))*(1.-lejos);nn+=step(.8,w)*vec3(.16,.17,.24)*(1.-lejos);
  float sol=exp(-pow((vP.x-uSol)/(3.+vZ*.13),2.))*step(.35,sin(p.x*2.3+uTime*1.3)*sin(p.y*(4.-3.*lejos)-uTime*1.1)+lejos*.35)*smoothstep(14.,46.,vZ);dd+=sol*mix(vec3(.5,.46,.34),vec3(.7,.36,.16),uDusk);nn+=sol*vec3(.30,.32,.40);
  float f1=step(e,mix(.12,.3,uMar)),f2=uMar*step(abs(e-1.5-.35*sin(p.x*.8-uTime*.5)),.09)*step(-.2,sin(p.x*1.9+uTime*.6)),f3=uMar*step(abs(e-3.6-.5*sin(p.x*.5+uTime*.4)),.08)*step(.1,sin(p.x*1.1-uTime*.5));float fo=clamp(f1+f2*.75+f3*.5,0.,1.);d.rgb=mix(dd,vec3(.95,.99,.97),fo*.88);n.rgb=mix(nn,vec3(.42,.5,.72),fo*.8);}
 else if(uMar>.5&&e>-.5){d.rgb*=.86;n.rgb*=.8;}
 vec3 c=mix(`).replace('uniform vec3 uFog;','uniform vec3 uFog;uniform float uSol;');
 const cvert=`attribute vec4 aCol;attribute vec3 aNor;attribute vec3 iPos;attribute vec3 iScale;attribute vec4 iTint;attribute vec4 iUV;attribute float iRot;uniform float uUnit;varying vec4 vCol,vTint;varying vec3 vN,vP;varying float vZ;
 void main(){vec3 p=position*uUnit,n=aNor;float a=iUV.w,c=cos(a),s=sin(a);p.xy=vec2(c*p.x+s*p.y,c*p.y-s*p.x);n.xy=vec2(c*n.x+s*n.y,c*n.y-s*n.x);p*=iScale;n/=iScale;a=iUV.z;c=cos(a);s=sin(a);p.xz=vec2(c*p.x+s*p.z,c*p.z-s*p.x);n.xz=vec2(c*n.x+s*n.z,c*n.z-s*n.x);a=iUV.y;c=cos(a);s=sin(a);p.yz=vec2(c*p.y-s*p.z,s*p.y+c*p.z);n.yz=vec2(c*n.y-s*n.z,s*n.y+c*n.z);a=iUV.x;c=cos(a);s=sin(a);p.xy=vec2(c*p.x-s*p.y,s*p.x+c*p.y);n.xy=vec2(c*n.x-s*n.y,s*n.x+c*n.y);
  c=cos(iRot);s=sin(iRot);p.xz=vec2(p.x*c+p.z*s,p.z*c-p.x*s);n.xz=vec2(n.x*c+n.z*s,n.z*c-n.x*s);vP=p+iPos;vN=n;vCol=aCol;vTint=iTint;vec4 m=viewMatrix*vec4(vP,1.);vZ=-m.z;gl_Position=projectionMatrix*m;}`;
 const cfrag=`precision highp float;uniform float uN,uDusk,uWet;uniform vec3 uFog;uniform float uLuz;varying vec4 vCol,vTint;varying vec3 vN,vP;varying float vZ;
 float bayer(vec2 p){vec2 a=floor(mod(p,4.));return fract((mod(a.x*2.+a.y*3.,4.)*4.+mod(a.x*3.+a.y,4.)+.5)/16.);}
 void main(){if(vTint.a<.99&&vTint.a<=bayer(gl_FragCoord.xy))discard;float m=floor(vCol.a*255.+.5);vec3 N=normalize(vN),V=normalize(cameraPosition-vP),S=vec3(-.388,.576,.719),c=vCol.rgb;if(dot(N,V)<0.)N=reflect(N,V);
  bool pin=m==1.,cri=m==2.,cro=m==3.;if(pin)c*=vTint.rgb;float d=max(dot(N,S),0.),h=N.y*.5+.5;vec3 sol=mix(vec3(1.18,1.08,.94),vec3(1.2,.72,.5),uDusk)*(1.-uN)*(1.-.75*uWet),amb=mix(mix(vec3(.4,.38,.38),vec3(.62,.72,.86),h),mix(vec3(.17,.12,.13),vec3(.16,.2,.4),h),uN);
  vec3 L=c*(amb+sol*d*.82+uN*vec3(.34,.24,.15)*max(0.,.35+N.z*.5));vec3 r=reflect(-V,N);float k=r.y,ed=step(k,.16+.1*sin(r.x*9.)+.06*sin(r.x*23.+1.))*step(0.,k);vec3 cielo=mix(mix(vec3(.86,.92,.96),vec3(.34,.56,.82),smoothstep(0.,.75,k)),mix(vec3(.16,.17,.36),vec3(.05,.06,.18),smoothstep(0.,.7,k)),uN);cielo=mix(cielo,mix(vec3(.98,.66,.5),vec3(.5,.42,.62),smoothstep(0.,.6,k)),uDusk*(1.-uN));cielo=mix(cielo,mix(vec3(.44,.45,.5),vec3(.3,.22,.2),uN),ed*.7);vec3 sue=mix(vec3(.3,.29,.3),vec3(.07,.07,.13),uN);vec3 e=mix(sue,cielo,smoothstep(-.06,.05,k));float f=pow(1.-max(dot(N,V),0.),4.);float sp=pow(max(dot(r,S),0.),90.)*(1.-uN)*(1.-uWet);
  if(pin)L=mix(L,e,.09+.5*f)+sp*sol*.9;else if(cri)L=mix(c*(amb*.7+sol*d*.3),e,.34+.56*f)+sp*sol;else if(cro)L=mix(L,e*c*1.25,.6)+sp*sol*.6;
  if(uN>.1&&(pin||cro)){float lam=smoothstep(.93,.99,sin(r.x*7.+vP.x*.35)*.5+.5)*smoothstep(.1,.3,k)*(1.-smoothstep(.45,.7,k));L+=lam*vec3(.75,.5,.26)*uN*.7;}
  if(m==4.)L=c*mix(.92,1.35,max(uN,uWet*.5));if(m==5.)L=c*mix(.62,1.15,uN);if(m==7.)L=c*mix(.9,1.2,uN);
  L*=mix(vec3(1.),vec3(.74,.79,.88),uWet);float fo=smoothstep(22.,86.,vZ)*mix(.5,.46,uN)*uLuz;gl_FragColor=vec4(mix(L,uFog,fo),1.);}`;
 const quad=()=>{const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-.5,0,0,.5,0,0,.5,1,0,-.5,1,0]),3));g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array([0,1,1,1,1,0,0,0]),2));g.setIndex([0,1,2,0,2,3]);return g};
 function inst(g,max){for(const [k,s] of [['iPos',3],['iScale',3],['iTint',4],['iUV',4],['iRot',1]]){const a=new THREE.InstancedBufferAttribute(new Float32Array(max*s),s);a.setUsage(35048);g.setAttribute(k,a)}g.instanceCount=0;g.max=max;return g}
 function put(g,p,s,t,u,rot){const i=g.instanceCount;if(i>=g.max)return;const a=g.attributes;a.iPos.array.set(p,i*3);a.iScale.array.set(s,i*3);a.iTint.array.set(t,i*4);a.iUV.array.set(u||[0,0,1,1],i*4);a.iRot.array[i]=rot||0;g.instanceCount++}
 const flush=g=>{for(const k of ['iPos','iScale','iTint','iUV','iRot'])g.attributes[k].needsUpdate=true};
 const script=u=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=u;s.onload=ok;s.onerror=no;document.head.append(s)});
 const img=u=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>no(new Error(u));i.src='assets/mundo/'+u+'?v='+VER});
 // Cada zona pide sus atlas la primera vez; el resto de zonas suelta la memoria de la grafica.
 const pide=(m,k,f)=>m.get(k)||(m.set(k,f().catch(e=>{m.delete(k);throw e})),m.get(k)),cache=new Map();
 let naciendo=null;const motor=()=>R?Promise.resolve(R):naciendo||=(async()=>{if(!supported||fail)throw new Error('sin WebGL');if(!window.THREE)await pide(cache,'three',()=>script('lib/three-ribera.min.js'));
  const [pl,,co]=await Promise.all([pide(cache,'plantas',()=>Promise.all(['plantas-d','plantas-n','muro-d','muro-n'].map(k=>img(k+'.webp')))),document.fonts?.load('30px "Jersey 15"'),pide(cache,'coches',()=>Promise.all([fetch('assets/mundo/coches.bin?v='+VER).then(r=>{if(!r.ok)throw new Error('coches');return r.arrayBuffer()}),img('animales.webp')]))]);if(!R){R=make(pl,co);R.root.hidden=true}return R})().finally(()=>naciendo=null);
 function start(scene){const id=scene.zone,q=zona(id);if(q.pide)return;q.pide=true;
  (async()=>{try{
   await motor();
   const at=await Promise.all(q.d.atlas.map(a=>pide(cache,a,()=>Promise.all([fetch('assets/mundo/'+a+'.bin?v='+VER).then(r=>{if(!r.ok)throw new Error(a);return r.arrayBuffer()}),img(a+'-d.webp'),img(a+'-n.webp')]))));
   const su=await Promise.all([img('suelo-'+id+'-d.webp'),img('suelo-'+id+'-n.webp'),q.d.agua?img('agua-'+id+'.png'):null]);
   if(!R)return;q.d.atlas.forEach((a,i)=>R.atlas(a,...at[i]));q.mundo=R.zona(q,su);q.ready=true}
  catch(e){console.error('Mundo 3D',e);fail=true;R?.root.remove();R=null;install(scene);scene.syncRoutines(true);if(has(scene.zone))scene.via(scene.zone)}})()}
 // Precarga de la zona vecina: solo descarga, no ocupa memoria grafica.
 const visto=new Set();function near(id){if(!on(id)||visto.has(id))return;visto.add(id);const q=D.zonas[id];for(const a of q.atlas)for(const e of ['.bin','-d.webp','-n.webp'])fetch('assets/mundo/'+a+e+'?v='+VER).catch(()=>{})}
 function make(pl,[cbin,ani]){
  const root=document.createElement('div');root.id='hd';const gl=document.createElement('canvas'),top=document.createElement('canvas');root.append(gl,top);el('scene').append(root);
  const r=new THREE.WebGLRenderer({canvas:gl,antialias:false,powerPreference:'high-performance',stencil:false});r.outputColorSpace=THREE.LinearSRGBColorSpace;r.autoClear=false;r.setPixelRatio(1);
  gl.addEventListener('webglcontextlost',e=>{e.preventDefault();fail=true;root.remove();R=null;const g=el('scene').juego;if(g){install(g);g.syncRoutines(true);if(has(g.zone))g.via(g.zone)}});
  const max=r.capabilities.getMaxAnisotropy(),tex=(i,near=true,mip=true)=>{const t=new THREE.Texture(i);t.flipY=false;t.colorSpace=THREE.NoColorSpace;t.magFilter=near?THREE.NearestFilter:THREE.LinearFilter;t.minFilter=mip?THREE.LinearMipmapLinearFilter:THREE.LinearFilter;t.generateMipmaps=mip;t.anisotropy=mip?Math.min(4,max):1;t.needsUpdate=true;return t};
  const shared={uN:{value:0},uDusk:{value:0},uWet:{value:0},uFog:{value:new THREE.Vector3()},uTime:{value:0}};
  const mat=(d,n,o={})=>new THREE.ShaderMaterial({vertexShader:vert,fragmentShader:o.frag||frag,uniforms:{...shared,tD:{value:d},tN:{value:n||d},uUnit:{value:o.unit??1},uSway:{value:o.sway||0},uCut:{value:o.cut||0},uGlow:{value:o.glow||0},uPinta:{value:0}},side:THREE.DoubleSide,transparent:!!o.blend,blending:o.blend||THREE.NoBlending,depthWrite:!o.blend});
  const scene=new THREE.Scene(),add=(g,m,order=0)=>{const q=new THREE.Mesh(g,m);q.frustumCulled=false;q.renderOrder=order;scene.add(q);return g};
  const G={},M={},uso=new Map();
  // En moviles con poca memoria los atlas grandes se reducen antes de subirlos a la grafica.
  const cabe=i=>{if(!(navigator.deviceMemory<=4)||i.width<2500)return i;const c=document.createElement('canvas');c.width=Math.round(i.width*.72);c.height=Math.round(i.height*.72);const x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(i,0,0,c.width,c.height);return c};
  function atlas(a,bin,d,n){if(M[a])return;d=cabe(d);n=cabe(n);M[a]=mat(tex(d),tex(n),{unit:1/400});uso.set(a,[M[a].uniforms.tD.value,M[a].uniforms.tN.value]);const max={};for(const z of Object.values(D.zonas)){const c={};for(const b of z.edificios)c[b.m]=(c[b.m]||0)+1;for(const o of z.objetos)c[o.m]=(c[o.m]||0)+1;for(const o of z.flota||[])c[o.m]=(c[o.m]||0)+1;for(const k in c)max[k]=Math.max(max[k]||0,c[k])}
   for(const [k,m] of Object.entries(D.modelos)){if(m.a!==a)continue;const g=new THREE.InstancedBufferGeometry(),v=new Int16Array(bin,m.p,m.n*4);g.setAttribute('position',new THREE.BufferAttribute(v,4,false));g.setAttribute('uv',new THREE.BufferAttribute(new Uint16Array(bin,m.u,m.n*2),2,true));g.setIndex(new THREE.BufferAttribute(new Uint16Array(bin,m.x,m.i),1));const coche=/^(coche|furgo)/.test(k);let q=M[a];if(m.e||coche){q=q.clone();q.uniforms={...M[a].uniforms,uUnit:{value:1/(m.e||400)},uPinta:{value:coche?1:0}}}G[k]=add(inst(g,(max[k]||0)+(/^(coche|furgo|bus|moto)/.test(k)?12:1)),q)}}
  // coches: geometria completa, pintura con reflejo; las ruedas son una pieza aparte que gira
  const cmat=new THREE.ShaderMaterial({vertexShader:cvert,fragmentShader:cfrag,uniforms:{...shared,uUnit:{value:1/500},uLuz:{value:1}},side:THREE.DoubleSide,blending:THREE.NoBlending}),COC={},coches=(destino,max=14,cm=cmat)=>{const o={};for(const [k,m] of Object.entries(COCHES)){const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Int16Array(cbin,m.p,m.n*4),4,false));g.setAttribute('aNor',new THREE.BufferAttribute(new Int8Array(cbin,m.q,m.n*4),4,true));g.setAttribute('aCol',new THREE.BufferAttribute(new Uint8Array(cbin,m.c,m.n*4),4,true));g.setIndex(new THREE.BufferAttribute(new Uint16Array(cbin,m.x,m.i),1));inst(g,k[0]==='r'&&k[1]==='u'?max*4:max);const q=new THREE.Mesh(g,cm);q.frustumCulled=false;destino.add(q);o[k]=g}return o};Object.assign(COC,coches(scene));
  const px=(c)=>{const k=document.createElement('canvas');k.width=k.height=4;const q=k.getContext('2d');q.fillStyle=c;q.fillRect(0,0,4,4);return tex(k,true,false)};
  const plane=(x0,x1,z0,z1,y,m,uv)=>{const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([x0,y,z0,x1,y,z0,x1,y,z1,x0,y,z1]),3));const [a,b,c,d]=uv||[0,0,1,1];g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array([a,b,c,b,c,d,a,d]),2));g.setIndex([0,1,2,0,2,3]);inst(g,1);put(g,[0,0,0],[1,1,1],[1,1,1,1]);flush(g);return add(g,m,-5)};
  const pt=[tex(pl[0]),tex(pl[1])],hojas=o=>mat(pt[0],pt[1],{cut:.5,sway:1,...o}),trees=add(inst(quad(),520),hojas());
  // Una zona: suelo que continua en espejo mas alla del borde, agua, lejanias y hierba
  function monta(q,[sd,sn,ag]){const d=q.d,[X0,X1,Y0,Y1]=d.suelo,W=X1-X0,H=Y1-Y0,m=scene.children.length,T=[tex(sd),tex(sn)];for(const t of T){t.wrapS=t.wrapT=1002}
   const mar=d.cielo===1,ex=60,ny=mar?20:34,uv=[-ex/W,-ny/H,1+ex/W,1+(d.agua_sur?0:3)/H],o={};let mm;
   if(ag){mm=tex(ag,false,false);mm.wrapS=mm.wrapT=1001;const u={tM:{value:mm},uM:{value:new THREE.Vector4(X0,Y0,W,H)},uMar:{value:mar?1:0},uSol:R0.sol};o.frag=agua;const s=mat(T[0],T[1],o);Object.assign(s.uniforms,u);plane(X0-ex,X1+ex,Y0-ny,Y1+3,0,s,uv);if(mar){const l=mat(px('#4b9aa4'),px('#152a5c'),o);Object.assign(l.uniforms,u);plane(-900,900,-1100,Y0-ny,0,l)}}
   else if(!d.rel)plane(X0-ex,X1+ex,Y0-ny,Y1+(d.agua_sur?0:3),0,mat(T[0],T[1]),uv);
   if(d.rel){const malla=(P,V,I,m,tinte)=>{if(!I.length)return;const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(P),3));g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(V),2));g.setIndex(new THREE.BufferAttribute(new Uint32Array(I),1));inst(g,1);put(g,[0,0,0],[1,1,1],[tinte,tinte,tinte,1]);flush(g);add(g,m,-4)},cara=(o,p,v)=>{const k=o.P.length/3;p.forEach(a=>o.P.push(...a));v.forEach(a=>o.V.push(...a));o.I.push(k,k+1,k+2,k,k+2,k+3)},nuevo=()=>({P:[],V:[],I:[]}),r=d.rel,[x0,y0,c]=r.o,gh=q.rel.gh,e=.006;
    if(!ag){const g=nuevo();for(let i=0;i<r.t.length;i+=5){const [a,b,j,k,h]=r.t.slice(i,i+5),l=x0+a*c-e,m=x0+b*c+e,t=y0+j*c-e,u=y0+k*c+(k===gh&&!d.agua_sur?3:e),y=h/100,U=x=>(x-X0)/W,V=z=>(z-Y0)/H;cara(g,[[l,y,t],[m,y,t],[m,y,u],[l,y,u]],[[U(l),V(t)],[U(m),V(t)],[U(m),V(u)],[U(l),V(u)]])}malla(g.P,g.V,g.I,mat(T[0],T[1]),1)}
    else for(let i=0;i<r.t.length;i+=5){}
    const mu=R0.muro||=[0,1].map(i=>{const t=tex(pl[2+i]);t.wrapS=t.wrapT=1000;return t}),mm2=mat(mu[0],mu[1]),S=nuevo(),L=nuevo();
    for(let i=0;i<r.s.length;i+=5){const [j,a,b,lo,hi]=r.s.slice(i,i+5),z=y0+j*c,l=x0+a*c,m=x0+b*c,v=(hi-lo)/400;cara(S,[[l,hi/100,z],[m,hi/100,z],[m,lo/100,z],[l,lo/100,z]],[[l/4,0],[m/4,0],[m/4,v],[l/4,v]])}
    for(const k of ['e','w'])for(let i=0;i<r[k].length;i+=5){const [j,a,b,lo,hi]=r[k].slice(i,i+5),x=x0+j*c,l=y0+a*c,m=y0+b*c,v=(hi-lo)/400;cara(L,[[x,hi/100,l],[x,hi/100,m],[x,lo/100,m],[x,lo/100,l]],[[l/4,0],[m/4,0],[m/4,v],[l/4,v]])}
    if(d.agua_sur){const y=q.alt(0,Y1-.1),w=typeof d.agua_sur==='number'?d.agua_sur:-1.3;cara(S,[[X0-ex,y,Y1],[X1+ex,y,Y1],[X1+ex,w,Y1],[X0-ex,w,Y1]],[[-36,0],[36,0],[36,(y-w)/4],[-36,(y-w)/4]])}
    malla(S.P,S.V,S.I,mm2,1);malla(L.P,L.V,L.I,mm2,.78)}
   if(d.laderas){const v=mat(px('#64804f'),px('#1b2f42')),v2=mat(px('#768f58'),px('#20364a')),g=inst(quad(),420),K=Object.keys(D.spr).filter(k=>/^(mata|hortensia|juncos|verde|oscuro|olivo|otono)/.test(k));
    d.laderas.forEach(([y,l,r,a,b],i)=>{const f=d.laderas[i+1]?.[0]??y-22,m=y-2.6;const G=new THREE.InstancedBufferGeometry();G.setAttribute('position',new THREE.BufferAttribute(new Float32Array([l,b,m,r,b,m,r,a,y,l,a,y, r,b,f,r,b,m,r,0,m,r,0,f]),3));G.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(16).fill(.5),2));G.setIndex([0,1,2,0,2,3,4,5,6,4,6,7]);inst(G,1);put(G,[0,0,0],[1,1,1],[1,1,1,1]);flush(G);add(G,v,-4);plane(l,r,f-1,m,b,v2);
     for(let j=0;j<62;j++){const x=l+4+(r-l-5)*((j*.618+i*.31)%1),s=D.spr[K[(j*7+i*3)%K.length]],h=/^(verde|oscuro|olivo|otono)/.test(K[(j*7+i*3)%K.length])?2.6+j%4*.5:1.5,k=h/s[5],t=j%3;put(g,[x,(a+b)/2-(t-1)*(b-a)*.28-.2,m+1.3+(t-1)*.7],[s[4]*k,s[5]*k,1],[.86,.9,.86,1],s.slice(0,4))}});flush(g);add(g,hojas())}
   const lej={centro:['#6c6a70','#1c2350'],afueras:['#6f9a5b','#1b3350'],instituto:['#6f9a5b','#1b3350'],parque:['#6d8f62','#1b3350']}[q.id];if(lej){const l=mat(px(lej[0]),px(lej[1]));plane(-420,420,-420,Y0-ny,-.02,l);plane(-420,X0-ex,Y0-ny,Y1,-.02,l);plane(X1+ex,420,Y0-ny,Y1,-.02,l)}
   if(d.agua_sur)plane(-190,190,Y1,70,typeof d.agua_sur==='number'?d.agua_sur:-1.3,mat(px('#3f8496'),px('#152a5c'),{frag:frag.replace('vec3 c=mix(','float w=sin(vP.x*1.3+uTime*.9+sin(vP.z*2.1+uTime*.6)*1.4)*sin(vP.z*3.7-uTime*.7);d.rgb+=step(.72,w)*vec3(.22,.24,.22);n.rgb+=step(.78,w)*vec3(.3,.26,.24);vec3 c=mix(')}));
   const h=d.hierba,g=inst(quad(),h.length/4||1);for(let i=0;i<h.length;i+=4){const t=h[i+2],s=D.spr[t<4?'hierba'+t:'flor'+(t-4)],k=h[i+3]/12,f=(i>>2)%2,v=.9+(i*7%13)/60;put(g,[h[i]/20,-.03,h[i+1]/20],[s[4]*k,s[5]*k,1],[v,v,v,1],f?[s[0]+s[2],s[1],-s[2],s[3]]:[s[0],s[1],s[2],s[3]])}flush(g);add(g,hojas());
   const piezas=scene.children.slice(m);for(const p of piezas)p.visible=false;
   // luz nocturna del suelo, para iluminar a los personajes segun donde esten
   const lw=Math.round(W),lh=Math.round(H),lc=document.createElement('canvas');lc.width=lw;lc.height=lh;const lx=lc.getContext('2d',{willReadFrequently:true});lx.drawImage(sn,0,0,lw,lh);
   return {piezas,tex:mm?[...T,mm]:T,luz:lx.getImageData(0,0,lw,lh).data,lw,lh}}
  function entra(q){for(const z of Object.values(zonas))if(z.mundo){for(const p of z.mundo.piezas)p.visible=z===q;if(z!==q)z.mundo.tex.forEach(t=>t.dispose())}for(const [a,t] of uso){const s=q.d.atlas.includes(a);if(!s)t.forEach(x=>x.dispose())}for(const g of Object.values(G))g.instanceCount=0;rotulos(q)}
  // carteles
  const sc=document.createElement('canvas');sc.width=2048;sc.height=1024;const g2=sc.getContext('2d'),signs=[];let sx=4,sy=4,sh=0;
  let tx=4;const slot=(w,h)=>{if(h>100){const q=[tx,690,w,h];tx+=w+4;return q}if(sx+w>2044){sx=4;sy+=sh+4;sh=0}const q=[sx,sy,w,h];sx+=w+4;sh=Math.max(sh,h);return q},uv=q=>[(q[0]+.5)/2048,(q[1]+.5)/1024,(q[2]-1)/2048,(q[3]-1)/1024];
  const write=(t,x,y,size,c)=>{g2.font=size+'px "Jersey 15"';g2.textAlign='center';g2.textBaseline='middle';g2.shadowColor=c;g2.shadowBlur=size*.28;g2.fillStyle=c;g2.fillText(t,x,y);g2.shadowBlur=0;g2.fillStyle='rgba(255,255,255,.22)';g2.fillText(t,x,y)};
  const board=(q,c)=>{g2.fillStyle='#1b1a2a';g2.fillRect(...q);g2.strokeStyle=c;g2.globalAlpha=.55;g2.lineWidth=2;g2.strokeRect(q[0]+3,q[1]+3,q[2]-6,q[3]-6);g2.globalAlpha=1};
  const R0={sol:{value:0}};let lampara;
  function rotulos(q){g2.clearRect(0,0,sc.width,sc.height);signs.length=0;sx=sy=tx=4;sh=0;
   const pon=(b,r,x,y,z)=>{const n=Math.max(1,r.t.length),alto=r.h||.6,w=r.w||Math.max(150,n*20)/54,H=r.ty==='limpio'||r.ty==='grabado'?48:40,W=Math.round(w/alto*H),u=slot(W,H);
    if(r.ty==='placa'){g2.fillStyle='#23384a';g2.fillRect(...u);g2.strokeStyle='#e8d9b4';g2.globalAlpha=.6;g2.lineWidth=2;g2.strokeRect(u[0]+3,u[1]+3,u[2]-6,u[3]-6);g2.globalAlpha=1}else if(r.ty==='madera'){g2.fillStyle='#5a3626';g2.fillRect(...u);g2.fillStyle='#70462f';g2.fillRect(u[0],u[1],u[2],4)}else if(r.ty==='marq'){g2.fillStyle='#2b333d';g2.fillRect(...u)}else if(r.ty==='neon')board(u,r.c)
    let s=r.ty==='limpio'||r.ty==='grabado'?46:32;g2.font=s+'px "Jersey 15"';const k=g2.measureText(r.t).width;if(k>W-10)s=Math.floor(s*(W-10)/k);if(r.ty==='grabado'||r.ty==='limpio'){g2.font=s+'px "Jersey 15"';g2.textAlign='center';g2.textBaseline='middle';g2.fillStyle=r.c;g2.fillText(r.t,u[0]+W/2,u[1]+H/2+2)}else write(r.t,u[0]+W/2,u[1]+H/2+2,s,r.c);
    signs.push({b,q:u,x:x+r.dx,y:y+r.y+b.h0,z:z+r.dz,w,h:alto,c:r.c,luz:r.ty!=='grabado'})};
   for(const b of q.d.edificios){for(const r of b.rot||[])pon(b,r,b.x,0,b.y);if(!b.sign)continue;const c=b.neon,H=b.y;
    if(b.cine){const u=slot(210,184);board(u,c);write('CINE',u[0]+105,u[1]+52,72,'#ffd36b');write('VELA',u[0]+105,u[1]+128,86,'#ff8a6b');signs.push({b,q:u,x:b.x,y:4.95+b.h0,z:H+.26,w:4.6*b.sx,h:4.1,c,luz:true});const v=slot(300,34);g2.fillStyle='#fff2cf';g2.fillRect(...v);g2.fillStyle='#3a2a3a';g2.font='28px "Jersey 15"';g2.textAlign='center';g2.textBaseline='middle';g2.fillText('HOY: LA ISLA DE SAL',v[0]+150,v[1]+18);signs.push({b,q:v,x:b.x,y:3.14+b.h0,z:H+2.02,w:7*b.sx,h:.68,c,luz:true});continue}
    const w=Math.max(96,b.sign.length*23+26),u=slot(w,46);board(u,c);write(b.sign,u[0]+w/2,u[1]+25,38,c);signs.push({b,q:u,x:b.x,y:3.2+b.h0,z:H+.3,w:Math.min(b.w-.4,w/52),h:.84,c,luz:true});
    if(b.vert){const n=[...b.sign.replace(/ .*/,'')],h=n.length*36+18,v=slot(48,h);board(v,c);n.forEach((l,i)=>write(l,v[0]+24,v[1]+28+i*36,40,c));signs.push({b,q:v,x:b.x+(b.x%2>0?1:-1)*(b.w/2-.55),y:4.5+b.h0,z:H+1.12,w:.92,h:h/52,blade:true,c,luz:true})}}
   for(const o of q.d.objetos)for(const r of o.rot||[])pon(o,r,o.x,0,o.y);
   lampara=slot(24,30);g2.fillStyle='#e8705a';g2.beginPath();g2.arc(lampara[0]+12,lampara[1]+16,11,0,7);g2.fill();g2.fillStyle='#ffd9a0';g2.beginPath();g2.arc(lampara[0]+11,lampara[1]+15,6,0,7);g2.fill();g2.fillStyle='#3a2a33';g2.fillRect(lampara[0]+7,lampara[1]+3,10,3);out.lampara=lampara;stex.needsUpdate=true}
  const stex=tex(sc),sg=add(inst(quad(),260),mat(stex,stex,{cut:.4,glow:.0}),1),smat=scene.children.at(-1).material;
  const cube=(()=>{const g=new THREE.InstancedBufferGeometry(),P=[-.5,0,1,.5,0,1,.5,1,1,-.5,1,1,-.5,0,0,-.5,0,1,-.5,1,1,-.5,1,0,.5,0,0,.5,0,1,.5,1,1,.5,1,0,-.5,1,0,.5,1,0,.5,1,1,-.5,1,1];g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(P),3));g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(32).fill(.5),2));g.setIndex([0,1,2,0,2,3,4,5,6,4,6,7,8,9,10,8,10,11,12,13,14,12,14,15]);return add(inst(g,420),mat(px('#2a2838'),px('#161833')))})();
  // brillos aditivos, sombras y personajes
  const gc=document.createElement('canvas');gc.width=gc.height=64;{const q=gc.getContext('2d'),a=q.createRadialGradient(32,32,0,32,32,32);a.addColorStop(0,'rgba(255,255,255,1)');a.addColorStop(.25,'rgba(255,255,255,.38)');a.addColorStop(1,'rgba(255,255,255,0)');q.fillStyle=a;q.fillRect(0,0,64,64)}
  const gt=tex(gc,false,false),glow=add(inst(quad(),220),mat(gt,gt,{blend:THREE.AdditiveBlending,frag:'precision highp float;uniform sampler2D tD;varying vec2 vUv;varying vec4 vTint;void main(){float a=texture2D(tD,vUv).a*vTint.a;gl_FragColor=vec4(vTint.rgb*a,a);}'}),6);
  const disc=(()=>{const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-.5,0,-.5,.5,0,-.5,.5,0,.5,-.5,0,.5]),3));g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array([0,0,1,0,1,1,0,1]),2));g.setIndex([0,1,2,0,2,3]);return add(inst(g,260),mat(gt,gt,{blend:THREE.NormalBlending,frag:'precision highp float;uniform sampler2D tD;varying vec2 vUv;varying vec4 vTint;void main(){float a=smoothstep(.02,.55,texture2D(tD,vUv).a)*vTint.a;gl_FragColor=vec4(.05,.04,.12,a);}'}),2)})();
  const haz=(()=>{const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-.5,0,-.5,.5,0,-.5,.5,0,.5,-.5,0,.5]),3));g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array([0,0,1,0,1,1,0,1]),2));g.setIndex([0,1,2,0,2,3]);return add(inst(g,200),mat(gt,gt,{blend:THREE.AdditiveBlending,frag:'precision highp float;uniform sampler2D tD;varying vec2 vUv;varying vec4 vTint;void main(){vec2 q=abs(vUv-.5)*2.;float a=(1.-smoothstep(.2,1.,q.y))*(1.-smoothstep(.75,1.,q.x));gl_FragColor=vec4(mix(vTint.rgb,vec3(1.),step(q.y,.3)*.8*step(.995,vTint.a))*a*vTint.a,1.);}'}),7)})();
  const pool=[];const actor=(en)=>{const c=document.createElement('canvas');c.width=128;c.height=208;const x=c.getContext('2d');x.ellipse=()=>{};const t=tex(c,true,false),g=inst(quad(),1),m=mat(t,t,{cut:.35});m.fragmentShader=frag.replace('n.rgb*mix(vec3(1.),T,.6)*1.04','d.rgb*T');m.fragmentShader=m.fragmentShader.replace('d.rgb*T*mix','d.rgb*mix');if(en){const w=new THREE.Mesh(g,m);w.frustumCulled=false;w.renderOrder=3;en.add(w);return {c,x,t,g,m}}add(g,m,3);const o={c,x,t,g};pool.push(o);return o};
  // dibujos 2D sueltos: animales y un lienzo de efectos (balones, disparos, particulas)
  const at2=tex(ani,true,true),animales=add(inst(quad(),90),mat(at2,at2,{cut:.4}),2),am=scene.children.at(-1).material;am.fragmentShader=frag.replace('n.rgb*mix(vec3(1.),T,.6)*1.04','d.rgb*T');
  const fc=document.createElement('canvas');fc.width=fc.height=512;const ft=tex(fc,true,false),fx=add(inst(quad(),420),mat(ft,ft,{cut:.3}),4);scene.children.at(-1).material.fragmentShader=frag.replace('n.rgb*mix(vec3(1.),T,.6)*1.04','d.rgb*T');const luces=add(inst(quad(),260),mat(ft,ft,{blend:THREE.AdditiveBlending,frag:'precision highp float;uniform sampler2D tD;varying vec2 vUv;varying vec4 vTint;void main(){vec4 a=texture2D(tD,vUv);gl_FragColor=vec4(a.rgb*vTint.rgb,a.a*vTint.a);}'}),7);
  // cielo
  const sky={t:null,key:''},skyM=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{t:{value:null},a:{value:new THREE.Vector4()}},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'precision highp float;uniform sampler2D t;uniform vec4 a;varying vec2 v;void main(){gl_FragColor=vec4(texture2D(t,vec2(a.x+v.x*a.y,clamp(a.z+(1.-v.y)*a.w,.004,.985))).rgb,1.);}'}),tri=new THREE.PlaneGeometry(2,2);{const q=new THREE.Mesh(tri,skyM);q.frustumCulled=false;q.renderOrder=-10;scene.add(q)}
  // postproceso: profundidad de campo, resplandor y color
  const camera=new THREE.PerspectiveCamera(),ortho=new THREE.OrthographicCamera(-1,1,1,-1,0,1),rt=(w,h,depth)=>{const t=new THREE.WebGLRenderTarget(w,h,{minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,depthBuffer:!!depth,stencilBuffer:false,generateMipmaps:false});if(depth){t.depthTexture=new THREE.DepthTexture(w,h);t.depthTexture.type=THREE.UnsignedIntType}return t};
  const pv='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',pass=(f,u)=>{const s=new THREE.Scene(),m=new THREE.ShaderMaterial({vertexShader:pv,fragmentShader:'precision highp float;varying vec2 v;'+f,uniforms:u,depthTest:false,depthWrite:false}),q=new THREE.Mesh(tri,m);q.frustumCulled=false;s.add(q);return {s,u}};
  const down=pass('uniform sampler2D t;uniform vec2 p;void main(){vec3 c=texture2D(t,v+p*vec2(-1.,-1.)).rgb+texture2D(t,v+p*vec2(1.,-1.)).rgb+texture2D(t,v+p*vec2(-1.,1.)).rgb+texture2D(t,v+p).rgb;gl_FragColor=vec4(c*.25,1.);}',{t:{value:null},p:{value:new THREE.Vector2()}});
  const blur=pass('uniform sampler2D t;uniform vec2 p;uniform float k;void main(){vec3 c=texture2D(t,v).rgb*.227;for(int i=1;i<5;i++){float f=float(i),w=i==1?.195:i==2?.122:i==3?.054:.016;c+=(texture2D(t,v+p*f).rgb+texture2D(t,v-p*f).rgb)*w;}gl_FragColor=vec4(max(c-k,0.)*(1.+k),1.);}',{t:{value:null},p:{value:new THREE.Vector2()},k:{value:0}});
  const last=pass('uniform sampler2D t,b,g,z;uniform float near,far,uN,uD;uniform vec2 r;void main(){float d=texture2D(z,v).r,e=near*far/(far-d*(far-near));float f=max(smoothstep(23.,70.,e)*.8,smoothstep(12.5,7.,e))*uD;vec3 c=mix(texture2D(t,v).rgb,texture2D(b,v).rgb,f);c+=texture2D(g,v).rgb*mix(.3,.55,uN);float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.08);c=mix(c,c*c*(3.-2.*c),.22);vec2 q=v-.5;c*=1.-dot(q,q)*mix(.55,.8,uN);gl_FragColor=vec4(c,1.);}',{t:{value:null},b:{value:null},g:{value:null},z:{value:null},near:{value:1},far:{value:1200},uD:{value:1},uN:shared.uN,r:{value:new THREE.Vector2()}});
  const out={gt,discM:scene.children.find(m=>m.geometry===disc).material,M,frag,cfrag,cvert,vert,haz,COC,coches,cmat,animales,fx,luces,fc,ft,tex,mat,add,plane,px,hojas,pt,inst,quad,put,flush,tri,root,gl,top,r,scene,camera,ortho,rt,shared,G,trees,sg,smat,signs,uv,cube,glow,disc,pool,actor,sky,skyM,down,blur,last,q:2,slow:0,tc:top.getContext('2d'),atlas,zona:monta,entra,sol:R0.sol};return out
 }
 function size(){const k=R.q,w=Math.round(VIEW.w*k),h=Math.round(432*k),key=w+'x'+h+'x'+zo;if(R.key===key)return;R.key=key;for(const n of ['A','B','B2','E','E2'])R[n]?.dispose();R.r.setSize(w,h,false);R.A=R.rt(w,h,true);const a=w>>1,b=h>>1;R.B=R.rt(a>>1,b>>1);R.B2=R.rt(a>>1,b>>1);R.E=R.rt(a>>2,b>>2);R.E2=R.rt(a>>2,b>>2);R.top.width=VIEW.w*2;R.top.height=864;
  const n=1,f=1200,c=R.camera;c.projectionMatrix.makePerspective(-VIEW.w/2/Fz*n,VIEW.w/2/Fz*n,Hz/Fz*n,-(432-Hz)/Fz*n,n,f);c.projectionMatrixInverse.copy(c.projectionMatrix).invert()}
 function place(){const c=el('scene').querySelector('canvas'),b=c.getBoundingClientRect(),k=[b.left,b.top,b.width,b.height].map(Math.round).join();if(k!==R.box){R.box=k;Object.assign(R.root.style,{left:b.left+'px',top:b.top+'px',width:b.width+'px',height:b.height+'px'})}}
 const fades=new Map(),fade=(o,to,dt)=>{const v=fades.get(o)??to,n=v+clamp(to-v,-dt/260,dt/260);fades.set(o,n);return n};
 // Un coche con sus ruedas. o: gira (metros rodados), vira (volante), cab (cabeceo), bal (balanceo)
 function coche(G,m,x,y,z,yaw,t,a=1,o={}){const c=COCHES[m];if(!c)return;const k=Math.cos(yaw),s=Math.sin(yaw);put(G[m],[x,y,z],[1,1,1],[...t,a],[o.cab||0,o.bal||0,0,0],yaw);const r=c.r,g=-(o.gira||0)/r,w=m==='moto'?.55:1;
  for(let i=0;i<2;i++)for(const l of [1,-1]){const e=c.e[i],v=(c.v||.015)*l;put(G[(o.llanta||0)?'rueda_b':'rueda_a'],[x+k*e-s*v,y+r+.004,z-s*e-k*v],[r,r,r*w*l],[1,1,1,a],[0,0,i?0:(o.vira||0),g],yaw)}
  put(R.disc,[x,y+.035,z],[c.l*Math.abs(k)+c.w*Math.abs(s)+.7,1,c.l*Math.abs(s)+c.w*Math.abs(k)+.5],[1,1,1,.62*a])}
 function faros(m,x,y,z,yaw,n){if(n<.05)return;const c=COCHES[m],k=Math.cos(yaw),v=-Math.sin(yaw),l=c.l/2;put(R.glow,[x+k*l,y+.2,z+v*l],[1.7,1.4,1],[1,.92,.7,.7*n]);put(R.glow,[x+k*(l+1.7),y+.02,z+v*(l+1.4)],[4.6,.7,1],[1,.88,.62,.34*n]);put(R.glow,[x-k*l,y+.3,z-v*l],[1.1,1.1,1],[1,.22,.16,.6*n])}
 function revela(E3,cam3,n,dof){
  const r=R.r,T0=performance.now(),go=(p,to)=>{r.setRenderTarget(to);r.render(p.s,R.ortho)};r.setRenderTarget(R.A);r.clear();r.render(E3,cam3);R.stat=[r.info.render.calls,r.info.render.triangles];
  const {A,B,B2,E,E2,down,blur,last}=R;down.u.t.value=A.texture;down.u.p.value.set(1/A.width,1/A.height);go(down,B);blur.u.k.value=0;blur.u.t.value=B.texture;blur.u.p.value.set(1/B.width,0);go(blur,B2);blur.u.t.value=B2.texture;blur.u.p.value.set(0,1/B.height);go(blur,B);
  blur.u.k.value=n>.4?.62:.82;blur.u.t.value=B.texture;blur.u.p.value.set(1/E.width,0);go(blur,E);blur.u.k.value=0;blur.u.t.value=E.texture;blur.u.p.value.set(0,1/E.height);go(blur,E2);
  Object.assign(last.u.t,{value:A.texture});last.u.uD.value=dof;last.u.b.value=B.texture;last.u.g.value=E2.texture;last.u.z.value=A.depthTexture;go(last,null);
 }
 let capa=null;
 function draw(scene,dt){
  const c0=scene.c,q=zona(scene.zone);el('scene').juego=scene;start(scene);
  if(capa?.escena&&capa.listo&&R){if(R.root.hidden!==false||!R.shown){R.root.hidden=false;R.shown=true}size();place();capa.escena(scene,dt);return}
  if(!q.ready||!R){if(R&&R.shown)leave();c0.fillStyle='#17122a';c0.fillRect(0,0,VIEW.w,432);c0.fillStyle='#fff6e4';c0.font='600 14px Figtree, sans-serif';c0.textAlign='center';c0.fillText({centro:'Llegando a la ciudad…',playa:'Llegando a la playa…',parque:'Llegando al parque…',instituto:'Llegando al instituto…',afueras:'Llegando al barrio…'}[scene.zone],VIEW.w/2,216);scene.hits=[];return}
  if(Z!==q){Z=q;R.entra(q);cam.ok=false;fades.clear()}const Dz=q.d;
  if(R.root.hidden!==false||!R.shown){R.root.hidden=false;R.shown=true;cam.ok=false}
  zo=capa?.zoom||1;Fz=F*zo;Hz=Math.round(HZ-(zo-1)*205);size();place();follow(scene,dt);
  const t=scene.t/1000,n=Exterior.night(),dusk=Exterior.dusk(),wet=Exterior.rains()?1:0,h=scene.player,hx=h.x/U,hz=h.y/U,S=R.shared;S.uN.value=n;S.uDusk.value=dusk;S.uWet.value=wet;S.uTime.value=t;R.smat.uniforms.uGlow.value=n*.08;
  const mix=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k),fog=mix(mix([.72,.82,.88],[.93,.62,.52],dusk*(1-n)),[.13,.16,.36],n);S.uFog.value.set(...mix(fog,[.5,.55,.62].map(v=>v*(1-n*.7)),wet*.6));
  R.camera.position.set(cam.x,ALTO+cam.y,cam.z);R.camera.updateMatrixWorld();
  const seen=(x,z,m)=>{const d=cam.z-z;return d>-1&&Math.abs(x-cam.x)<(VIEW.w/2/Fz)*Math.max(d,2)+m};
  for(const g of Object.values(R.G))g.instanceCount=0;for(const g of [R.trees,R.sg,R.cube,R.glow,R.disc,R.animales,R.fx,R.luces,R.haz,...Object.values(R.COC)])g.instanceCount=0;
  const put_=put,q_alt=q.alt;
  for(const b of Dz.edificios){const back=b.y-b.d,hide=hz<back+1.2;b.a=fade(b,hide?0:1,dt);if(b.a<.03||!seen(b.x,back,b.w/2+4))continue;put_(R.G[b.m],[b.x,b.h0,b.y],[b.sx,b.sy||1,1],[...b.t,b.a])}
  for(const s of R.signs){if(!(s.b.a>=.03)||!seen(s.x,s.z,4))continue;put_(R.sg,[s.x,s.y,s.z],[s.w,s.h,1],[1,1,1,s.b.a],R.uv(s.q));if(s.blade)put_(R.cube,[s.x,s.y-.04,s.z-.32],[s.w+.08,s.h+.08,.31],[1,1,1,s.b.a]);if(n>.1&&s.luz&&s.b.a>.5){const c=[1,3,5].map(i=>parseInt(s.c.slice(i,i+2),16)/255);put_(R.glow,[s.x,s.y-s.h*.6,s.z+.1],[s.w*1.9+1,s.h*2.2,1],[...c,.17*n])}}
  Dz.objetos.forEach((o,i)=>{if(!seen(o.x,o.y,4)||capa?.frente<o.y&&o.m!=='banco'){o.a_=0;return}const front=o.y>hz+.9,dx=Math.abs(o.x-hx),cerca=o.y-hz>7.4;
   if(o.a!==undefined&&typeof o.a==='string'){const s=D.spr[o.a],planta=o.m==='planta',seto=planta&&o.a[0]==='s',a=fade(o,cerca&&!(planta&&o.y-hz<9.6)?0:front&&!planta?smooth(1.6,5.2,dx):seto&&o.y>hz+.1&&o.y-hz<2.8&&dx<o.c[0]/2+.7?.22:1,dt);if(a<.04)return;
    const k=planta?(o.h||1):o.h/s[5],w=seto?o.c[0]/s[4]:planta?k*1.25:k,h=seto?(o.h||.9)/s[5]:k,m=i%2&&!seto,u=m?[s[0]+s[2],s[1],-s[2],s[3]]:s,v=.94+(i*5%7)/50;
    if(seto)put_(R.trees,[o.x,o.h0-.02,o.y-.36],[s[4]*w,s[5]*h*1.06,1],[.72,.76,.78,a],u);put_(R.trees,[o.x+(m?-1:1)*s[6]*w,o.h0+s[7]*h-.05,o.y],[s[4]*w,s[5]*h,1],[v,v,v,a],u);if(o.y>hz-34&&!o.z)put_(R.disc,[o.x+(planta?0:.4),o.h0+.025,o.y-.1],planta?[s[4]*w*1.15,1,.9]:[2.6*k,1,1.3*k],[1,1,1,.34*a]);return}
   const g=o.m==='moto'?R.COC.moto:R.G[o.m];if(!g)return;const alto=!['balaustre','noray','banco','jardinera','picnic','tumbona','valla_b','valla_m','muro_i','muro_v','porton','baranda_c','bolardo','castillo'].includes(o.m),a=o.a_=fade(o,cerca&&(alto||o.y-hz>10)?0:front&&dx<(o.c?.[0]||1)/2+1.6&&alto?.25:1,dt);if(a<.04)return;if(o.m==='moto'){coche(R.COC,'moto',o.x,o.h0,o.y-.3,i%2?.12:Math.PI-.1,PINTURA[i%PINTURA.length],a,{cab:.05});return}put_(g,[o.x,o.h0,o.y],[1,1,1],[...(o.t||[1,1,1]),a]);
   if(n>.05&&(o.m==='farola'||o.m==='farol'||o.m==='farolillo')){const f=o.m!=='farola',b=o.m==='farolillo';put_(R.glow,[o.x+(f?0:.68),o.h0+(b?.4:f?2.0:2.05),o.y+.1],b?[1.6,1.6,1]:[2.6,2.4,1],[1,.78,.5,.62*n*a]);if(!b)put_(R.glow,[o.x+(f?0:.68),o.h0+.05,o.y+.3],[5,1.6,1],[1,.7,.4,.16*n*a])}
   if(n>.05&&o.m==='farola_g'){put_(R.glow,[o.x,o.h0+1.1,o.y+.15],[6.4,5.4,1],[1,.76,.46,.95*n*a]);put_(R.glow,[o.x,o.h0+.05,o.y+.3],[7,2,1],[1,.74,.44,.34*n*a])}});
  for(const o of Dz.objetos)if(o.rot)o.a=o.a_;
  // cables, barcos y tren
  for(const [x0,x1,z,y] of Dz.cables||[])for(let i=0;i<10;i++){const f=i/10,g=(i+1)/10,sag=k=>y-.55*4*k*(1-k),x=x0+(x1-x0)*(f+g)/2;if(z<hz+7&&seen(x,z,3))put_(R.cube,[x,(sag(f)+sag(g))/2,z],[(x1-x0)/10*1.03,.03,.03],[1,1,1,1])}
  for(const o of Dz.flota||[]){const L=o.l||0;let x=o.x+(o.v||0)*(o.p?t%(L*2/o.v+o.p):t);if(L&&!o.p)x=((x+L)%(2*L)+2*L)%(2*L)-L;if(o.p)x=-L+o.v*(t%(2*L/o.v+o.p));if(!seen(x,o.y,16))continue;const y=(o.z||0)+(o.b?-.12+.07*Math.sin(t*1.3+o.y):0);put_(R.G[o.m],[x,y,o.y],[(o.v||0)<0?-1:1,1,1],[...(o.t||[1,1,1]),1]);if(o.b)put_(R.disc,[x,(o.z||0)+.06,o.y-.4],[o.m==='ferry'?27:o.m==='pesquero'?8:4.6,1,1.8],[1,1,1,.4]);if(n>.05&&o.m!=='barca')put_(R.glow,[x,y+1,o.y+.2],[o.m==='ferry'||o.m==='tren'?22:4,3,1],[1,.8,.5,.32*n])}
  // farolillos en guirnaldas
  (Dz.guirnaldas||[]).forEach(([x0,x1,z,y0],q)=>{const gb=q_alt((x0+x1)/2,z);if(z<hz+6&&seen((x0+x1)/2,z,14))for(let i=0;i<13;i++){const f=i/12,x=x0+(x1-x0)*f,B=gb,y=B+y0-1.1*4*f*(1-f)+Math.sin(t+i+q)*.03;put_(R.sg,[x,y-.42,z],[.3,.38,1],[1,1,1,1],R.uv(R.lampara));if(i<12){const y2=B+y0-1.1*4*(f+1/12)*(1-f-1/12);put_(R.cube,[x+(x1-x0)/24,(y+y2)/2-.03,z],[(x1-x0)/12+.04,.03,.02],[1,1,1,1])}if(n>.05)put_(R.glow,[x,y-.85,z+.05],[1.3,1.3,1],[1,.55,.35,.4*n])}});
  if(scene.zone==='playa'){const f=Dz.edificios.find(b=>b.m==='faro'),g=t*.7;if(n>.1&&f.a>.5){put_(R.glow,[f.x,9.6,f.y-1],[7,5,1],[1,.88,.55,.7*n]);const c=Math.cos(g);put_(R.glow,[f.x+c*9,10.7,f.y-1],[18*Math.abs(c)+1,1.5,1],[1,.92,.65,.42*n*Math.abs(c)])}}
  const cars=q.cars;
  for(const c of q.ring){if(c.h===undefined||!seen(c.x,c.z,6))continue;const y=q.alt(c.x,c.z),front=c.z>hz+1.6&&Math.abs(c.x-hx)<3.4;c.gi=(c.gi||0)+c.v*dt/1000;coche(R.COC,c.g,c.x,y,c.z,c.h,c.t,fade(c,front?.3:1,dt),{gira:c.gi,vira:.14});faros(c.g,c.x,y,c.z,c.h,n)}
  for(const c of cars){if(!seen(c.x,c.z,7))continue;const y=q.alt(c.x,c.z-.6),front=c.z>hz+.9&&Math.abs(c.x-hx)<long(c)+1.4,a=fade(c,front?.3:1,dt),w=COCHES[c.m].w/2;c.gi=(c.gi||0)+c.v*dt/1000;const yaw=c.dir>0?0:Math.PI;coche(R.COC,c.m,c.x,y,c.z-w,yaw,c.t,a,{gira:c.gi});faros(c.m,c.x,y,c.z-w,yaw,n);}
  {const ctx={n,dusk,wet,hx,hz,seen,alt:q.alt,zona:q};if(typeof Fauna!=='undefined')Fauna.dibuja(scene,dt,ctx);capa?.dibuja?.(scene,dt,ctx)}
  // personajes 2D
  let k=0;const people=capa?.gente?capa.gente(scene).filter(a=>seen(a.x/U,a.y/U,1)):scene.things.filter(a=>a.skin&&seen(a.x/U,a.y/U,1)).concat(h);
  for(const a of people){const o=R.pool[k++]||R.actor(),x=o.x;x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,128,208);x.setTransform(2,0,0,2,0,0);x.imageSmoothingEnabled=false;scene.c=x;if(a.dibuja)a.dibuja(x,32,98,1.3);else scene.person(a,32,98,1.3);scene.c=c0;o.t.needsUpdate=true;
   const mx=a.x/U,mz=a.y/U,lz=q.mundo,i=(clamp(Math.floor(mz-Dz.suelo[2]),0,lz.lh-1)*lz.lw+clamp(Math.floor(mx-Dz.suelo[0]),0,lz.lw-1))*4,L=[0,1,2].map(j=>clamp(.3+lz.luz[i+j]/255*1.5,.78,1.15));o.g.instanceCount=0;const ah=q.alt(mx,mz),my=a.alto_=Math.abs((a.alto_??ah)-ah)>1?ah:(a.alto_??ah)+(ah-(a.alto_??ah))*Math.min(1,dt/70);put_(o.g,[mx,my-.115+(a.salto||0),mz+.04],[1.23,2,1],[...L.map((v,i)=>v*(a.tono?.[i]??1)),a.alfa??1]);flush(o.g);put_(R.disc,[mx+.12,my+.035,mz-.02],[1.0,1,.5],[1,1,1,.75])}
  for(;k<R.pool.length;k++)R.pool[k].g.instanceCount=0;
  for(const g of [...Object.values(R.G),R.trees,R.sg,R.cube,R.glow,R.disc,R.animales,R.fx,R.luces,R.haz,...Object.values(R.COC)])if(g.instanceCount)flush(g);
  // cielo compartido con las demas zonas
  const sk=Exterior.cielo(scene.zone),key=sk.width+'|'+Exterior.stamp();if(R.sky.key!==key){if(R.sky.w!==sk.width){R.sky.t?.dispose();const q=R.sky.t=new THREE.CanvasTexture(sk);q.flipY=false;q.magFilter=THREE.NearestFilter;q.minFilter=THREE.LinearFilter;q.generateMipmaps=false;R.sky.w=sk.width;R.skyM.uniforms.t.value=q}R.sky.t.needsUpdate=true;R.sky.key=key}
  const W2=sk.width*2,ex=Dz.suelo[1],bajo=Dz.cielo===1?16:Dz.id==='centro'?44:40,vx=clamp((cam.x+ex)/(2*ex),0,1)*(1-VIEW.w/W2);R.skyM.uniforms.a.value.set(vx,VIEW.w/W2,1-(Hz+bajo)/340,432/340);{const m=record.time,s=n>.5?.62:.16+.66*clamp((m-400)/790,0,1);R.sol.value=cam.x+((s-vx)*W2-VIEW.w/2)/F*110}
  revela(R.scene,R.camera,n,1);
  // calidad automatica
  if(dt>30)R.slow++;else if(R.slow>0)R.slow-=.5;if(R.slow>70&&R.q>1.1){R.q=R.q>1.6?1.5:1.1;R.slow=0}
  overlay(scene,n,wet,dusk)
 }
 function overlay(scene,n,wet,dusk){const c=scene.c=R.tc,h=scene.player;c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,R.top.width,R.top.height);c.setTransform(2,0,0,2,0,0);scene.hits=[];
  if(wet){c.fillStyle='rgba(206,226,246,.34)';for(let i=0;i<130;i++)c.fillRect(Math.floor((i*401-scene.t*.09+9e6)%VIEW.w),Math.floor((scene.t*.62+i*127)%432),1,9)}
  const z=scene.zone,T=scene.t;
  for(const o of scene.things){if(o.loose){const [x,y,k]=project(o.x,o.y);if(x<-20||x>VIEW.w+20)continue;for(let j=0;j<5;j++){c.fillStyle=j%2?'#ff9e7a':'#fff1d0';c.fillRect(x-5+j*2,y-7+Math.abs(j-2),2,7-Math.abs(j-2))}if(Math.sin(T*.004+o.x)>.6){c.fillStyle='#fff';c.fillRect(x+4,y-12,1,5);c.fillRect(x+2,y-10,5,1)}}
   if(o.k==='fuente'){const G=o.obj?.m==='fuente_g',m=G?2.6:1,[x,y,k0]=project(o.x,o.y-(G?112:46),G?3.5:1.75),k=k0*m;if(x>-90&&x<VIEW.w+90)for(let i=0;i<(G?70:30);i++){const f=(T/900+i/15)%1,s=i%2?1:-1;c.fillStyle=n>.5?i%3?'#5f86c0':'#b9d2f6':i%3?'#a6e2ee':'#f2fdff';c.fillRect(Math.round(x+s*(2+26*f)*k),Math.round(y+(-20*f+48*f*f)*k),1,2)}}}
  if(z==='playa'&&n<.6)for(let i=0;i<6;i++){const x=Math.round((i*173+T*.026)%(VIEW.w+80))-40,y=Math.round(52+i*9+12*Math.sin(i+T*.0011)),w=.3+.5*Math.sin(T*.006+i);c.fillStyle='#4a4560';for(let j=-5;j<=5;j++)c.fillRect(x+j,y-Math.round(Math.abs(j)*w),1,1)}
  if(z!=='centro'&&z!=='playa'&&!wet){if(n<.7)for(let i=0;i<13;i++){const f=(T*.00006*(1+i%3*.3)+i*.137)%1,x=((i*97+f*150+Math.sin(T*.001+i)*14-cam.x*22)%VIEW.w+VIEW.w)%VIEW.w;c.fillStyle=i%2?'#f6c6d2':'#eaa2b8';c.fillRect(Math.round(x),Math.round(40+f*360),i%3?2:3,2)}
   if(n>.5)for(let i=0;i<16;i++){const x=((i*211+Math.sin(T*.0005+i)*30-cam.x*30)%VIEW.w+VIEW.w)%VIEW.w,y=210+(i*47)%150+Math.sin(T*.0009+i*2)*12;scene.halo(x,y,8,'#d8e87a',.5*Math.max(0,Math.sin(T*.0016+i*1.7))*n)}}
  if(capa){scene.hits=[];capa.hud?.(c);return}
  const near=scene.close(),title=s=>s.toLowerCase().replace(/(^|\s)\S/g,m=>m.toUpperCase());
  for(const a of scene.actions){const [x,y,k]=project(a.x,a.y);if(x<-80||x>VIEW.w+80||y<Hz||k>4||a.b&&a.b.a<.5)continue;if(a.skin)scene.hits.push({x:x-18*k,r:x+18*k,y:y-68*k,b:y+5,to:a,d:a.y});else if(a.b)scene.hits.push({x:x-34*k,r:x+34*k,y:y-104*k,b:y+4,to:a,d:a.y});else{const w=(a.w||40)/2*k+4;scene.hits.push({x:x-w,r:x+w,y:y-(a.k==='bench'?26:a.loose?20:80)*k,b:y+5,to:a,d:a.y})}}
  scene.hits.sort((a,b)=>a.d-b.d);if(scene.dialog)return;
  for(const a of scene.actions){if(a===near)continue;const d=Math.hypot(a.x-h.x,a.y-h.y);if(a.skin?record.hideNames||d>170:!(a.b||a.to)||d>190||a.b?.a<.5)continue;const [x,y,k]=project(a.x,a.y);FloorPlan.tag(c,x,y-(a.skin?82:106)*k,a.b&&a.house.sign&&a.house.sign!=='CASA ZEN'?title(a.house.sign):a.label,false)}
  if(near&&!scene.seat){const [x,y,k]=project(near.x,near.y);FloorPlan.tag(c,x,Math.max(56,y-(near.skin?82:near.b?106:near.k==='bench'?34:near.loose?26:84)*k),near.label,true)}
  const dest=scene.path?.[0];if(dest){const [x,y,k]=project(dest.x,dest.y);c.strokeStyle='#ffc857';c.lineWidth=2;c.beginPath();c.ellipse(x,y,8*k,4*k,0,0,7);c.stroke()}
 }
 function leave(){if(R){R.root.hidden=true;R.shown=false}}
 return {motor,revela,flush,inst,coche,faros,D,vars:{F,DIST,ALTO,HZ,U},PINTURA,get R(){return R},get cam(){return cam},get zonaActual(){return Z},set capa(v){capa=v},get capa(){return capa},put,smooth,clamp,on,has,supported,free,road,install,draw,leave,near,project,unproject,traffic,blocked,slots:z=>D.zonas[z].slots,get info(){return R&&{q:R.q,escena:R.stat,zona:Z?.id,state:Z?.ready?'ready':'loading',set lock(v){R.q=v;R.slow=-1e9}}}};
})();
