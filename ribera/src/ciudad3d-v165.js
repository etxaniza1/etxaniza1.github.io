/* Ciudad HD-2D: mundo 3D con luz horneada y personajes 2D. Prueba conmutable en Ajustes (record.flatCity).
   Unidades del mundo: metros. x este, y arriba, z sur. 1 m = 40 unidades de juego. */
const City3D=(()=>{
 const D=CIUDAD,U=40,AREA=[-3180,3180,-1535,372],F=620,DIST=17,ALTO=6.9,HZ=86;let state='off',R=null,fail=false;
 const supported=(()=>{try{return !!document.createElement('canvas').getContext('webgl2')}catch{return false}})();
 const on=()=>supported&&!fail&&!record.flatCity,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t)};
 // --- Colisiones: mapa de bits de 4 unidades
 const C=4,GW=Math.ceil((AREA[1]-AREA[0])/C)+1,GH=Math.ceil((AREA[3]-AREA[2])/C)+1,bits=new Uint8Array(GW*GH);
 const fill=(l,r,t,b)=>{for(let y=Math.max(0,Math.ceil((t-AREA[2])/C));y<=Math.min(GH-1,Math.floor((b-AREA[2])/C));y++)bits.fill(1,y*GW+clamp(Math.ceil((l-AREA[0])/C),0,GW),y*GW+clamp(Math.floor((r-AREA[0])/C)+1,0,GW))};
 for(const b of D.edificios)if(!b.fondo){b.w=D.an[b.m]*b.sx;fill((b.x-b.w/2)*U-7,(b.x+b.w/2)*U+7,(b.y-D.fondo)*U-6,b.y*U+7)}
 for(const o of D.objetos)if(o.c)fill((o.x-o.c[0]/2)*U-6,(o.x+o.c[0]/2)*U+6,(o.y-o.c[1])*U-4,o.y*U+5);
 const free=(x,y)=>x>AREA[0]&&x<AREA[1]&&y>AREA[2]&&y<AREA[3]&&!bits[Math.round((y-AREA[2])/C)*GW+Math.round((x-AREA[0])/C)];
 const road=(x,y)=>D.calles.some(([a,b])=>y>a*U-6&&y<b*U+6)||y<80&&D.cruces.some(c=>Math.abs(x-c*U)<78);
 // --- Mundo de juego
 let flat=null,solid=null;
 function build(){const w={blocks:[],things:[],actions:[],ext:{hd:true}};
  for(const o of D.objetos)if(o.label){const q={x:o.x*U,y:o.y*U,w:o.c?o.c[0]*U:40,d:o.c?o.c[1]*U:20,k:o.k,label:o.label,to:o.to,rot:0,obj:o};q.ux=q.x;q.uy=q.y;w.things.push(q);w.actions.push(q)}
  for(const b of D.edificios)if(b.label){const tower=b.kind==='tower';w.actions.push({x:b.x*U,y:b.y*U+18,k:b.kind,label:b.sign==='LUMEN'?'Arcade':b.label,house:{sign:b.sign,kind:b.kind},b})}
  return w}
 function install(scene){flat||=scene.worlds.centro;solid||=build();const now=scene.worlds.centro,next=on()?solid:flat;if(now!==next){const actors=now.things.filter(a=>a.skin);now.things=now.things.filter(a=>!a.skin);now.actions=now.actions.filter(a=>!a.skin);next.things.push(...actors);next.actions.push(...actors);scene.worlds.centro=next}limites.centro=on()?AREA:Exterior.areas.centro}
 // --- Camara
 const cam={x:0,z:0,ok:false};
 function follow(scene,dt){const h=scene.player,x=clamp(h.x/U,-73,73),z=h.y/U+DIST;if(!cam.ok||Math.abs(cam.x-x)>12||Math.abs(cam.z-z)>8){cam.x=x;cam.z=z;cam.ok=true}else{const k=1-Math.pow(.0016,dt/1000);cam.x+=(x-cam.x)*k;cam.z+=(z-cam.z)*k}}
 function project(x,y,up=0){const d=Math.max(.6,cam.z-y/U);return [Math.round(VIEW.w/2+(x/U-cam.x)*F/d),Math.round(HZ+(ALTO-up)*F/d),F/d/U]}
 function unproject(px,py){if(py<HZ+30)py=HZ+30;const d=F*ALTO/(py-HZ);return [(cam.x+(px-VIEW.w/2)*d/F)*U,(cam.z-d)*U]}
 // --- Trafico en tres calles, por la derecha
 const cars=[];D.calles.forEach(([a,b],i)=>{for(const dir of [1,-1])for(let j=0;j<(i===0?4:i===1?3:2);j++)cars.push({m:i===0&&dir<0&&j===1||i===2&&j===0&&dir>0?'bus':j%3===2?'furgo':'coche',dir,i,x:-95+190*((j+(dir>0?0:.45))/(i===0?4:i===1?3:2)),z:dir>0?b-.35:a+1.95,v:3,s:4.6+((i*7+j*3)%5)*.45,t:[[1,.98,.93],[.86,.34,.28],[.36,.55,.68],[.92,.72,.32],[.44,.5,.46],[.8,.82,.86]][(i*2+j+(dir>0?0:3))%6]})});
 const long=c=>c.m==='bus'?4.9:c.m==='furgo'?2.7:2.2;
 function traffic(scene,dt){dt/=1000;const people=scene.things.filter(a=>a.skin).concat(scene.player);
  for(const c of cars){let go=c.s;for(const p of people){const d=(p.x/U-c.x)*c.dir,z=p.y/U;if(z>c.z-2.2&&z<c.z+.45){if(d>0&&d<long(c)+3.4||Math.abs(d)<=long(c))go=0}}
   for(const o of cars)if(o!==c&&o.i===c.i&&o.dir===c.dir){const d=((o.x-c.x)*c.dir+190)%190;if(d<long(c)+long(o)+2.6)go=Math.min(go,d<long(c)+long(o)+1.5?0:o.v)}
   c.v+=clamp(go-c.v,-16*dt,2.4*dt);if(c.v<.05)c.v=0;c.x+=c.v*dt*c.dir;if(c.x>95)c.x-=190;if(c.x<-95)c.x+=190}}
 const blocked=(x,y)=>cars.some(c=>Math.abs(x/U-c.x)<long(c)+.15&&y/U>c.z-1.8&&y/U<c.z+.2);
 // --- WebGL
 const vert=`attribute vec3 iPos;attribute vec3 iScale;attribute vec4 iTint;attribute vec4 iUV;uniform float uUnit,uTime,uSway;varying vec2 vUv;varying vec4 vTint;varying float vZ;varying vec3 vP;
 void main(){vec3 p=position*uUnit*iScale;p.x+=uSway*sin(uTime*1.1+iPos.x*1.7)*p.y*.012;vec4 m=viewMatrix*vec4(p+iPos,1.);vUv=iUV.xy+uv*iUV.zw;vTint=iTint;vZ=-m.z;vP=p+iPos;gl_Position=projectionMatrix*m;}`;
 const frag=`precision highp float;uniform sampler2D tD,tN;uniform float uN,uDusk,uWet,uCut,uGlow,uTime;uniform vec3 uFog;varying vec2 vUv;varying vec4 vTint;varying float vZ;varying vec3 vP;
 float bayer(vec2 p){vec2 a=floor(mod(p,4.));float x=a.x,y=a.y;return fract((mod(x*2.+y*3.,4.)*4.+mod(x*3.+y,4.)+.5)/16.);}
 void main(){vec4 d=texture2D(tD,vUv),n=texture2D(tN,vUv);if(uCut>0.&&d.a<uCut)discard;if(vTint.a<.99&&vTint.a<=bayer(gl_FragCoord.xy))discard;
 vec3 c=mix(d.rgb*vTint.rgb*mix(vec3(1.),vec3(1.16,.83,.72),uDusk*(1.-uN)),n.rgb*mix(vec3(1.),vTint.rgb,.6)*1.04,uN);c*=mix(vec3(1.),vec3(.66,.72,.82),uWet);c+=c*uGlow;
 float f=smoothstep(22.,86.,vZ)*mix(.5,.46,uN);c=mix(c,uFog,f);gl_FragColor=vec4(c,1.);}`;
 const quad=()=>{const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-.5,0,0,.5,0,0,.5,1,0,-.5,1,0]),3));g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array([0,1,1,1,1,0,0,0]),2));g.setIndex([0,1,2,0,2,3]);return g};
 function inst(g,max){for(const [k,s] of [['iPos',3],['iScale',3],['iTint',4],['iUV',4]]){const a=new THREE.InstancedBufferAttribute(new Float32Array(max*s),s);a.setUsage(35048);g.setAttribute(k,a)}g.instanceCount=0;g.max=max;return g}
 function put(g,p,s,t,u){const i=g.instanceCount;if(i>=g.max)return;const a=g.attributes;a.iPos.array.set(p,i*3);a.iScale.array.set(s,i*3);a.iTint.array.set(t,i*4);a.iUV.array.set(u||[0,0,1,1],i*4);g.instanceCount++}
 const flush=g=>{for(const k of ['iPos','iScale','iTint','iUV'])g.attributes[k].needsUpdate=true};
 const script=u=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=u;s.onload=ok;s.onerror=no;document.head.append(s)});
 const img=u=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>no(new Error(u));i.src='assets/ciudad/'+u+'?v=165'});
 async function start(scene){
  if(state!=='off')return;state='loading';
  try{const names=['bajos','altos','cosas','suelo','arboles'],[bin,...pics]=await Promise.all([fetch('assets/ciudad/modelos.bin?v=165').then(r=>{if(!r.ok)throw new Error('modelos');return r.arrayBuffer()}),...names.flatMap(n=>[img(n+'-d.webp'),img(n+'-n.webp')]),window.THREE?0:script('lib/three-ribera.min.js')]);
   R=make(bin,Object.fromEntries(names.map((n,i)=>[n,[pics[i*2],pics[i*2+1]]])));state='ready'}
  catch(e){console.error('Ciudad 3D',e);fail=true;state='off';el('hd')?.remove();install(scene);scene.syncRoutines(true);if(scene.zone==='centro')scene.via('centro')}
 }
 function make(bin,pics){
  const root=document.createElement('div');root.id='hd';const gl=document.createElement('canvas'),top=document.createElement('canvas');root.append(gl,top);el('scene').append(root);
  const r=new THREE.WebGLRenderer({canvas:gl,antialias:false,powerPreference:'high-performance',stencil:false});r.outputColorSpace=THREE.LinearSRGBColorSpace;r.autoClear=false;r.setPixelRatio(1);
  gl.addEventListener('webglcontextlost',e=>{e.preventDefault();fail=true;state='off';root.remove();R=null});
  const max=r.capabilities.getMaxAnisotropy(),tex=(i,near=true,mip=true)=>{const t=new THREE.Texture(i);t.flipY=false;t.colorSpace=THREE.NoColorSpace;t.magFilter=near?THREE.NearestFilter:THREE.LinearFilter;t.minFilter=mip?THREE.LinearMipmapLinearFilter:THREE.LinearFilter;t.generateMipmaps=mip;t.anisotropy=mip?Math.min(4,max):1;t.needsUpdate=true;return t};
  const shared={uN:{value:0},uDusk:{value:0},uWet:{value:0},uFog:{value:new THREE.Vector3()},uTime:{value:0}};
  const mat=(d,n,o={})=>new THREE.ShaderMaterial({vertexShader:vert,fragmentShader:o.frag||frag,uniforms:{...shared,tD:{value:d},tN:{value:n||d},uUnit:{value:o.unit??1},uSway:{value:o.sway||0},uCut:{value:o.cut||0},uGlow:{value:o.glow||0}},side:THREE.DoubleSide,transparent:!!o.blend,blending:o.blend||THREE.NoBlending,depthWrite:!o.blend});
  const scene=new THREE.Scene(),add=(g,m,order=0)=>{const q=new THREE.Mesh(g,m);q.frustumCulled=false;q.renderOrder=order;scene.add(q);return g};
  const M={};for(const a of ['bajos','altos','cosas'])M[a]=mat(tex(pics[a][0]),tex(pics[a][1]),{unit:1/400});
  const G={},count={};for(const b of D.edificios)count[b.m]=(count[b.m]||0)+1;for(const o of D.objetos)count[o.m]=(count[o.m]||0)+1;for(const c of cars)count[c.m]=(count[c.m]||0)+1;
  for(const [k,m] of Object.entries(D.modelos)){const g=new THREE.InstancedBufferGeometry(),p=new Int16Array(bin,m.p,m.n*4),v=new Int16Array(m.n*4);v.set(p);const q=new THREE.BufferAttribute(v,4,false);g.setAttribute('position',q);g.setAttribute('uv',new THREE.BufferAttribute(new Uint16Array(bin,m.u,m.n*2),2,true));g.setIndex(new THREE.BufferAttribute(new Uint16Array(bin,m.x,m.i),1));G[k]=add(inst(g,count[k]||1),M[m.a])}
  // suelo, lejania y agua
  const [X0,X1,Y0,Y1]=D.suelo,plane=(x0,x1,z0,z1,y,m)=>{const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([x0,y,z0,x1,y,z0,x1,y,z1,x0,y,z1]),3));g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array([0,0,1,0,1,1,0,1]),2));g.setIndex([0,1,2,0,2,3]);inst(g,1);put(g,[0,0,0],[1,1,1],[1,1,1,1]);flush(g);return add(g,m,-5)};
  plane(X0,X1,Y0,Y1,0,mat(tex(pics.suelo[0]),tex(pics.suelo[1])));
  const px=(c)=>{const k=document.createElement('canvas');k.width=k.height=4;const q=k.getContext('2d');q.fillStyle=c;q.fillRect(0,0,4,4);return tex(k,true,false)};
  plane(-190,190,-120,Y0,-.02,mat(px('#6c6a70'),px('#1c2350')));plane(X1,190,Y0,Y1,-.02,mat(px('#6c6a70'),px('#1c2350')));plane(-190,X0,Y0,Y1,-.02,mat(px('#6c6a70'),px('#1c2350')));
  plane(-190,190,Y1,70,-1.3,mat(px('#3f8496'),px('#152a5c'),{frag:frag.replace('vec3 c=mix(','float w=sin(vP.x*1.3+uTime*.9+sin(vP.z*2.1+uTime*.6)*1.4)*sin(vP.z*3.7-uTime*.7);d.rgb+=step(.72,w)*vec3(.22,.24,.22);n.rgb+=step(.78,w)*vec3(.3,.26,.24);vec3 c=mix(')}));
  // arboles 2D
  const trees=add(inst(quad(),160),mat(tex(pics.arboles[0]),tex(pics.arboles[1]),{cut:.5,sway:1}));
  // carteles
  const sc=document.createElement('canvas');sc.width=2048;sc.height=1024;const g2=sc.getContext('2d'),signs=[];let sx=4,sy=4,sh=0;
  const slot=(w,h)=>{if(sx+w>2044){sx=4;sy+=sh+4;sh=0}const q=[sx,sy,w,h];sx+=w+4;sh=Math.max(sh,h);return q},uv=q=>[(q[0]+.5)/2048,(q[1]+.5)/1024,(q[2]-1)/2048,(q[3]-1)/1024];
  const write=(t,x,y,size,c)=>{g2.font=size+'px "Jersey 15"';g2.textAlign='center';g2.textBaseline='middle';g2.shadowColor=c;g2.shadowBlur=size*.28;g2.fillStyle=c;g2.fillText(t,x,y);g2.shadowBlur=0;g2.fillStyle='rgba(255,255,255,.22)';g2.fillText(t,x,y)};
  const board=(q,c)=>{g2.fillStyle='#1b1a2a';g2.fillRect(...q);g2.strokeStyle=c;g2.globalAlpha=.55;g2.lineWidth=2;g2.strokeRect(q[0]+3,q[1]+3,q[2]-6,q[3]-6);g2.globalAlpha=1};
  for(const b of D.edificios)if(b.sign){const c=b.neon,H=(b.y);
   if(b.kind==='cine'){const q=slot(210,184);board(q,c);write('CINE',q[0]+105,q[1]+52,72,'#ffd36b');write('VELA',q[0]+105,q[1]+128,86,'#ff8a6b');signs.push({b,q,x:b.x,y:4.95,z:H+.26,w:4.6*b.sx,h:4.1});const u=slot(300,34);g2.fillStyle='#fff2cf';g2.fillRect(...u);g2.fillStyle='#3a2a3a';g2.font='28px "Jersey 15"';g2.textAlign='center';g2.textBaseline='middle';g2.fillText('HOY: LA ISLA DE SAL',u[0]+150,u[1]+18);signs.push({b,q:u,x:b.x,y:3.14,z:H+2.02,w:7*b.sx,h:.68});continue}
   if(b.kind==='tower'){const q=slot(Math.max(150,b.sign.length*20),34);g2.fillStyle='#2b333d';g2.fillRect(...q);write(b.sign,q[0]+q[2]/2,q[1]+18,30,c);signs.push({b,q,x:b.x,y:3.28,z:H+1.29,w:q[2]/54,h:.5});continue}
   const w=Math.max(96,b.sign.length*23+26),q=slot(w,46);board(q,c);write(b.sign,q[0]+w/2,q[1]+25,38,c);signs.push({b,q,x:b.x,y:3.2,z:H+.3,w:Math.min(b.w-.4,w/52),h:.84});
   if(b.vert){const n=[...b.sign.replace(/ .*/,'')],h=n.length*36+18,v=slot(48,h);board(v,c);n.forEach((l,i)=>write(l,v[0]+24,v[1]+28+i*36,40,c));signs.push({b,q:v,x:b.x+(b.x%2>0?1:-1)*(b.w/2-.55),y:4.5,z:H+1.12,w:.92,h:h/52,blade:true})}}
  const lampara=slot(24,30);g2.fillStyle='#e8705a';g2.beginPath();g2.arc(lampara[0]+12,lampara[1]+16,11,0,7);g2.fill();g2.fillStyle='#ffd9a0';g2.beginPath();g2.arc(lampara[0]+11,lampara[1]+15,6,0,7);g2.fill();g2.fillStyle='#3a2a33';g2.fillRect(lampara[0]+7,lampara[1]+3,10,3);
  const stex=tex(sc),sg=add(inst(quad(),260),mat(stex,stex,{cut:.4,glow:.0}),1),smat=scene.children.at(-1).material;
  const cube=(()=>{const g=new THREE.InstancedBufferGeometry(),P=[-.5,0,1,.5,0,1,.5,1,1,-.5,1,1,-.5,0,0,-.5,0,1,-.5,1,1,-.5,1,0,.5,0,0,.5,0,1,.5,1,1,.5,1,0,-.5,1,0,.5,1,0,.5,1,1,-.5,1,1];g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(P),3));g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(32).fill(.5),2));g.setIndex([0,1,2,0,2,3,4,5,6,4,6,7,8,9,10,8,10,11,12,13,14,12,14,15]);return add(inst(g,200),mat(px('#2a2838'),px('#161833')))})();
  // brillos aditivos, sombras y personajes
  const gc=document.createElement('canvas');gc.width=gc.height=64;{const q=gc.getContext('2d'),a=q.createRadialGradient(32,32,0,32,32,32);a.addColorStop(0,'rgba(255,255,255,1)');a.addColorStop(.25,'rgba(255,255,255,.38)');a.addColorStop(1,'rgba(255,255,255,0)');q.fillStyle=a;q.fillRect(0,0,64,64)}
  const gt=tex(gc,false,false),glow=add(inst(quad(),220),mat(gt,gt,{blend:THREE.AdditiveBlending,frag:'precision highp float;uniform sampler2D tD;varying vec2 vUv;varying vec4 vTint;void main(){float a=texture2D(tD,vUv).a*vTint.a;gl_FragColor=vec4(vTint.rgb*a,a);}'}),6);
  const disc=(()=>{const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-.5,0,-.5,.5,0,-.5,.5,0,.5,-.5,0,.5]),3));g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array([0,0,1,0,1,1,0,1]),2));g.setIndex([0,1,2,0,2,3]);return add(inst(g,60),mat(gt,gt,{blend:THREE.NormalBlending,frag:'precision highp float;uniform sampler2D tD;varying vec2 vUv;varying vec4 vTint;void main(){float a=smoothstep(.02,.55,texture2D(tD,vUv).a)*vTint.a;gl_FragColor=vec4(.05,.04,.12,a);}'}),2)})();
  const pool=[];const actor=()=>{const c=document.createElement('canvas');c.width=128;c.height=208;const x=c.getContext('2d');x.ellipse=()=>{};const t=tex(c,true,false),g=inst(quad(),1),m=mat(t,t,{cut:.35});m.fragmentShader=frag.replace('n.rgb*mix(vec3(1.),vTint.rgb,.6)*1.04','d.rgb*vTint.rgb');m.fragmentShader=m.fragmentShader.replace('d.rgb*vTint.rgb*mix','d.rgb*mix');add(g,m,3);const o={c,x,t,g};pool.push(o);return o};
  // luz nocturna del suelo, para iluminar a los personajes segun donde esten
  const lc=document.createElement('canvas');lc.width=168;lc.height=61;const lx=lc.getContext('2d',{willReadFrequently:true});lx.drawImage(pics.suelo[1],0,0,168,61);const light=lx.getImageData(0,0,168,61).data;
  // cielo
  const sky={t:null,key:''},skyM=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{t:{value:null},a:{value:new THREE.Vector4()}},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'precision highp float;uniform sampler2D t;uniform vec4 a;varying vec2 v;void main(){gl_FragColor=vec4(texture2D(t,vec2(a.x+v.x*a.y,clamp(a.z+(1.-v.y)*a.w,.004,.985))).rgb,1.);}'}),tri=new THREE.PlaneGeometry(2,2);{const q=new THREE.Mesh(tri,skyM);q.frustumCulled=false;q.renderOrder=-10;scene.add(q)}
  // postproceso: profundidad de campo, resplandor y color
  const camera=new THREE.PerspectiveCamera(),ortho=new THREE.OrthographicCamera(-1,1,1,-1,0,1),rt=(w,h,depth)=>{const t=new THREE.WebGLRenderTarget(w,h,{minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,depthBuffer:!!depth,stencilBuffer:false,generateMipmaps:false});if(depth){t.depthTexture=new THREE.DepthTexture(w,h);t.depthTexture.type=THREE.UnsignedIntType}return t};
  const pv='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',pass=(f,u)=>{const s=new THREE.Scene(),m=new THREE.ShaderMaterial({vertexShader:pv,fragmentShader:'precision highp float;varying vec2 v;'+f,uniforms:u,depthTest:false,depthWrite:false}),q=new THREE.Mesh(tri,m);q.frustumCulled=false;s.add(q);return {s,u}};
  const down=pass('uniform sampler2D t;uniform vec2 p;void main(){vec3 c=texture2D(t,v+p*vec2(-1.,-1.)).rgb+texture2D(t,v+p*vec2(1.,-1.)).rgb+texture2D(t,v+p*vec2(-1.,1.)).rgb+texture2D(t,v+p).rgb;gl_FragColor=vec4(c*.25,1.);}',{t:{value:null},p:{value:new THREE.Vector2()}});
  const blur=pass('uniform sampler2D t;uniform vec2 p;uniform float k;void main(){vec3 c=texture2D(t,v).rgb*.227;for(int i=1;i<5;i++){float f=float(i),w=i==1?.195:i==2?.122:i==3?.054:.016;c+=(texture2D(t,v+p*f).rgb+texture2D(t,v-p*f).rgb)*w;}gl_FragColor=vec4(max(c-k,0.)*(1.+k),1.);}',{t:{value:null},p:{value:new THREE.Vector2()},k:{value:0}});
  const last=pass('uniform sampler2D t,b,g,z;uniform float near,far,uN;uniform vec2 r;void main(){float d=texture2D(z,v).r,e=near*far/(far-d*(far-near));float f=max(smoothstep(23.,70.,e)*.8,smoothstep(12.5,7.,e));vec3 c=mix(texture2D(t,v).rgb,texture2D(b,v).rgb,f);c+=texture2D(g,v).rgb*mix(.3,.55,uN);float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.08);c=mix(c,c*c*(3.-2.*c),.22);vec2 q=v-.5;c*=1.-dot(q,q)*mix(.55,.8,uN);gl_FragColor=vec4(c,1.);}',{t:{value:null},b:{value:null},g:{value:null},z:{value:null},near:{value:1},far:{value:140},uN:shared.uN,r:{value:new THREE.Vector2()}});
  return {root,gl,top,r,scene,camera,ortho,rt,shared,G,trees,sg,smat,signs,uv,lampara,cube,glow,disc,pool,actor,light,sky,skyM,down,blur,last,q:2,slow:0,tc:top.getContext('2d')}
 }
 function size(){const k=R.q,w=Math.round(VIEW.w*k),h=Math.round(432*k),key=w+'x'+h;if(R.key===key)return;R.key=key;for(const n of ['A','B','B2','E','E2'])R[n]?.dispose();R.r.setSize(w,h,false);R.A=R.rt(w,h,true);const a=w>>1,b=h>>1;R.B=R.rt(a>>1,b>>1);R.B2=R.rt(a>>1,b>>1);R.E=R.rt(a>>2,b>>2);R.E2=R.rt(a>>2,b>>2);R.top.width=VIEW.w*2;R.top.height=864;
  const n=1,f=140,c=R.camera;c.projectionMatrix.makePerspective(-VIEW.w/2/F*n,VIEW.w/2/F*n,HZ/F*n,-(432-HZ)/F*n,n,f);c.projectionMatrixInverse.copy(c.projectionMatrix).invert()}
 function place(){const c=el('scene').querySelector('canvas'),b=c.getBoundingClientRect(),k=[b.left,b.top,b.width,b.height].map(Math.round).join();if(k!==R.box){R.box=k;Object.assign(R.root.style,{left:b.left+'px',top:b.top+'px',width:b.width+'px',height:b.height+'px'})}}
 const fades=new Map(),fade=(o,to,dt)=>{const v=fades.get(o)??to,n=v+clamp(to-v,-dt/260,dt/260);fades.set(o,n);return n};
 function draw(scene,dt){
  if(state==='off')start(scene);const c0=scene.c;
  if(state!=='ready'){c0.fillStyle='#17122a';c0.fillRect(0,0,VIEW.w,432);c0.fillStyle='#fff6e4';c0.font='600 14px Figtree, sans-serif';c0.textAlign='center';c0.fillText('Llegando a la ciudad…',VIEW.w/2,216);scene.hits=[];return}
  if(R.root.hidden!==false||!R.shown){R.root.hidden=false;R.shown=true;cam.ok=false}
  size();place();follow(scene,dt);
  const t=scene.t/1000,n=Exterior.night(),dusk=Exterior.dusk(),wet=Exterior.rains()?1:0,h=scene.player,hx=h.x/U,hz=h.y/U,S=R.shared;S.uN.value=n;S.uDusk.value=dusk;S.uWet.value=wet;S.uTime.value=t;R.smat.uniforms.uGlow.value=n*.08;
  const mix=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k),fog=mix(mix([.72,.82,.88],[.93,.62,.52],dusk*(1-n)),[.13,.16,.36],n);S.uFog.value.set(...mix(fog,[.5,.55,.62].map(v=>v*(1-n*.7)),wet*.6));
  R.camera.position.set(cam.x,ALTO,cam.z);R.camera.updateMatrixWorld();
  const seen=(x,z,m)=>{const d=cam.z-z;return d>-1&&Math.abs(x-cam.x)<(VIEW.w/2/F)*Math.max(d,2)+m};
  for(const g of Object.values(R.G))g.instanceCount=0;for(const g of [R.trees,R.sg,R.cube,R.glow,R.disc])g.instanceCount=0;
  const put_=put;
  for(const b of D.edificios){const back=b.y-D.fondo,hide=!b.fondo&&hz<back+1.2;b.a=fade(b,hide?0:1,dt);if(b.a<.03||!seen(b.x,back,7))continue;put_(R.G[b.m],[b.x,0,b.y],[b.sx,b.sy||1,1],[...b.t,b.a])}
  for(const s of R.signs){if(s.b.a<.03||!seen(s.x,s.z,4))continue;put_(R.sg,[s.x,s.y,s.z],[s.w,s.h,1],[1,1,1,s.b.a],R.uv(s.q));if(s.blade)put_(R.cube,[s.x,s.y-.04,s.z-.32],[s.w+.08,s.h+.08,.31],[1,1,1,s.b.a]);if(n>.1&&s.b.a>.5){const c=[1,3,5].map(i=>parseInt(s.b.neon.slice(i,i+2),16)/255);put_(R.glow,[s.x,s.y-s.h*.6,s.z+.1],[s.w*1.9+1,s.h*2.2,1],[...c,.17*n])}}
  D.objetos.forEach((o,i)=>{if(!seen(o.x,o.y,4))return;const front=o.y>hz+.9,dx=Math.abs(o.x-hx);
   if(o.m==='arbol'){const a=fade(o,front?smooth(1.6,5.2,dx)*(o.y-hz>9?.0:1):1,dt);if(a<.04)return;const w=o.h/4.6,k=o.a==='verde'?0:o.a==='oscuro'?1:o.a==='cerezo'?2:o.a==='olivo'?3:4,m=i%2;put_(R.trees,[o.x,-.12,o.y],[4*w,5.09*w,1],[1,1,1,a],[k/5+(m?.2:0),0,m?-.2:.2,1]);put_(R.disc,[o.x+.5,.03,o.y-.1],[2.6,1,1.3],[1,1,1,.32]);return}
   const g=R.G[o.m];if(!g)return;const a=fade(o,front&&dx<2.4&&o.m!=='banco'&&o.m!=='jardinera'?.25:1,dt);put_(g,[o.x,0,o.y],[1,1,1],[1,1,1,a]);
   if(n>.05&&(o.m==='farola'||o.m==='farol')){const f=o.m==='farol';put_(R.glow,[o.x+(f?0:.68),f?2.0:2.05,o.y+.1],[2.6,2.4,1],[1,.78,.5,.62*n*a]);put_(R.glow,[o.x+(f?0:.68),.05,o.y+.3],[5,1.6,1],[1,.7,.4,.16*n*a])}});
  // farolillos del mercado
  if(seen(-34,-4,14))for(let q=0;q<3;q++)for(let i=0;i<13;i++){const f=i/12,x=-41+15.5*f,z=[-7.6,-5,-2.2][q],y=4.5-1.1*4*f*(1-f)+Math.sin(t+i+q)*.03;put_(R.sg,[x,y-.42,z],[.3,.38,1],[1,1,1,1],R.uv(R.lampara));if(i<12){const y2=4.5-1.1*4*(f+1/12)*(1-f-1/12);put_(R.cube,[x+.65,(y+y2)/2-.03,z],[1.33,.03,.02],[1,1,1,1])}if(n>.05)put_(R.glow,[x,y-.85,z+.05],[1.3,1.3,1],[1,.55,.35,.4*n])}
  for(const c of cars){if(!seen(c.x,c.z,6))continue;const front=c.z>hz+.9&&Math.abs(c.x-hx)<long(c)+1.4;put_(R.G[c.m],[c.x,0,c.z],[c.dir,1,1],[...(c.m==='bus'?[1,1,1]:c.t),fade(c,front?.3:1,dt)]);put_(R.disc,[c.x,.03,c.z-.85],[long(c)*2.25,1,2.5],[1,1,1,.55]);if(n>.05){put_(R.glow,[c.x+c.dir*(long(c)+.05),.05,c.z-.2],[1.5,1.3,1],[1,.92,.7,.8*n]);put_(R.glow,[c.x+c.dir*(long(c)+1.7),.0,c.z-.6],[4.6,.7,1],[1,.88,.62,.34*n]);put_(R.glow,[c.x-c.dir*long(c),.2,c.z-.2],[.9,.9,1],[1,.25,.2,.6*n])}}
  // personajes 2D
  let k=0;const people=scene.things.filter(a=>a.skin&&seen(a.x/U,a.y/U,1)).concat(h);
  for(const a of people){const o=R.pool[k++]||R.actor(),x=o.x;x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,128,208);x.setTransform(2,0,0,2,0,0);x.imageSmoothingEnabled=false;scene.c=x;scene.person(a,32,98,1.3);scene.c=c0;o.t.needsUpdate=true;
   const mx=a.x/U,mz=a.y/U,i=(clamp(Math.floor((mz-D.suelo[2])),0,60)*168+clamp(Math.floor(mx-D.suelo[0]),0,167))*4,L=[0,1,2].map(j=>clamp(.3+R.light[i+j]/255*1.5,.78,1.15));o.g.instanceCount=0;put_(o.g,[mx,-.115,mz+.04],[1.23,2,1],[...L,1]);flush(o.g);put_(R.disc,[mx+.12,.035,mz-.02],[1.0,1,.5],[1,1,1,.75])}
  for(;k<R.pool.length;k++)R.pool[k].g.instanceCount=0;
  for(const g of [...Object.values(R.G),R.trees,R.sg,R.cube,R.glow,R.disc])flush(g);
  // cielo compartido con las demas zonas
  const sk=Exterior.cielo('centro'),key=sk.width+'|'+Exterior.stamp();if(R.sky.key!==key){if(R.sky.w!==sk.width){R.sky.t?.dispose();const q=R.sky.t=new THREE.CanvasTexture(sk);q.flipY=false;q.magFilter=THREE.NearestFilter;q.minFilter=THREE.LinearFilter;q.generateMipmaps=false;R.sky.w=sk.width;R.skyM.uniforms.t.value=q}R.sky.t.needsUpdate=true;R.sky.key=key}
  const W2=sk.width*2;R.skyM.uniforms.a.value.set((cam.x+80)/160*(1-VIEW.w/W2),VIEW.w/W2,1-(HZ+44)/340,432/340);
  const r=R.r,T0=performance.now(),go=(p,to)=>{r.setRenderTarget(to);r.render(p.s,R.ortho)};r.setRenderTarget(R.A);r.clear();r.render(R.scene,R.camera);R.stat=[r.info.render.calls,r.info.render.triangles];
  const {A,B,B2,E,E2,down,blur,last}=R;down.u.t.value=A.texture;down.u.p.value.set(1/A.width,1/A.height);go(down,B);blur.u.k.value=0;blur.u.t.value=B.texture;blur.u.p.value.set(1/B.width,0);go(blur,B2);blur.u.t.value=B2.texture;blur.u.p.value.set(0,1/B.height);go(blur,B);
  blur.u.k.value=n>.4?.62:.82;blur.u.t.value=B.texture;blur.u.p.value.set(1/E.width,0);go(blur,E);blur.u.k.value=0;blur.u.t.value=E.texture;blur.u.p.value.set(0,1/E.height);go(blur,E2);
  Object.assign(last.u.t,{value:A.texture});last.u.b.value=B.texture;last.u.g.value=E2.texture;last.u.z.value=A.depthTexture;go(last,null);
  // calidad automatica
  if(dt>30)R.slow++;else if(R.slow>0)R.slow-=.5;if(R.slow>70&&R.q>1.1){R.q=R.q>1.6?1.5:1.1;R.slow=0}
  overlay(scene,n,wet)
 }
 function overlay(scene,n,wet){const c=scene.c=R.tc,h=scene.player;c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,R.top.width,R.top.height);c.setTransform(2,0,0,2,0,0);scene.hits=[];
  if(wet){c.fillStyle='rgba(206,226,246,.34)';for(let i=0;i<130;i++)c.fillRect(Math.floor((i*401-scene.t*.09+9e6)%VIEW.w),Math.floor((scene.t*.62+i*127)%432),1,9)}
  const near=scene.close(),title=s=>s.toLowerCase().replace(/(^|\s)\S/g,m=>m.toUpperCase());
  for(const a of scene.actions){const [x,y,k]=project(a.x,a.y);if(x<-80||x>VIEW.w+80||y<HZ||k>4||a.b&&a.b.a<.5)continue;if(a.skin)scene.hits.push({x:x-18*k,r:x+18*k,y:y-68*k,b:y+5,to:a,d:a.y});else if(a.b)scene.hits.push({x:x-34*k,r:x+34*k,y:y-104*k,b:y+4,to:a,d:a.y});else{const w=(a.w||40)/2*k+4;scene.hits.push({x:x-w,r:x+w,y:y-(a.k==='bench'?26:80)*k,b:y+5,to:a,d:a.y})}}
  scene.hits.sort((a,b)=>a.d-b.d);if(scene.dialog)return;
  for(const a of scene.actions){if(a===near)continue;const d=Math.hypot(a.x-h.x,a.y-h.y);if(a.skin?record.hideNames||d>170:!(a.b||a.to)||d>190||a.b?.a<.5)continue;const [x,y,k]=project(a.x,a.y);FloorPlan.tag(c,x,y-(a.skin?82:106)*k,a.b?.sign?title(a.b.sign):a.label,false)}
  if(near&&!scene.seat){const [x,y,k]=project(near.x,near.y);FloorPlan.tag(c,x,Math.max(56,y-(near.skin?82:near.b?106:near.k==='bench'?34:84)*k),near.label,true)}
  const dest=scene.path?.[0];if(dest){const [x,y,k]=project(dest.x,dest.y);c.strokeStyle='#ffc857';c.lineWidth=2;c.beginPath();c.ellipse(x,y,8*k,4*k,0,0,7);c.stroke()}
 }
 function leave(){if(R){R.root.hidden=true;R.shown=false}}
 return {on,supported,free,road,install,draw,leave,project,unproject,traffic,blocked,slots:[34,58,322,-420,-712,-1230,-1470],get info(){return R&&{q:R.q,escena:R.stat,state,set lock(v){R.q=v;R.slow=-1e9}}}};
})();
