/* Dibujos sueltos en el mundo 3D: balones, marcas de equipo, particulas y mariposas. */
const FX=(()=>{
 let listo=null;const S={},T=512;let part=[];
 function lienzo(R){if(listo===R.fc)return;listo=R.fc;const c=R.fc.getContext('2d');c.clearRect(0,0,T,T);let x=0,y=0,h=0;
  const nuevo=(n,w,a,f)=>{if(x+w+2>T){x=0;y+=h+2;h=0}c.save();c.translate(x,y);f(c,w,a);c.restore();S[n]=[x/T,y/T,w/T,a/T,w,a];x+=w+2;h=Math.max(h,a)};
  const bola=(n,base,som,luz,lineas)=>{for(let k=0;k<4;k++)nuevo(n+k,28,28,c=>{for(let j=0;j<28;j++)for(let i=0;i<28;i++){const u=(i-13.5)/13.5,v=(j-13.5)/13.5,d=u*u+v*v;if(d>1)continue;const z=Math.sqrt(1-d),l=-.45*u-.6*v+.65*z;let q=d>.86?'#1a0f1c':l>.86?luz:l>.35?base:som;if(d<=.86){const a=k*Math.PI/4,X=u*Math.cos(a)+v*Math.sin(a),Y=-u*Math.sin(a)+v*Math.cos(a);q=lineas(X,Y,z,q)}c.fillStyle=q;c.fillRect(i,j,1,1)}})};
  bola('basket','#e8762c','#b04a1e','#ffa257',(X,Y,z,q)=>Math.abs(X)<.07||Math.abs(Y)<.07||Math.abs(Math.abs(X)-.62+Y*Y*.25)<.06?'#4a1c18':q);
  bola('futbol','#e8e6e2','#a8a6b4','#ffffff',(X,Y,z,q)=>{const P=[[0,0,1],[.78,.1,.6],[-.62,.52,.6],[-.3,-.78,.55],[.35,.8,.5],[-.86,-.2,.45],[.55,-.68,.45]];for(const [a,b,e] of P)if((X-a)**2+(Y-b)**2+(z-e)**2<.085)return '#22222e';return q});
  nuevo('anillo',64,64,c=>{c.strokeStyle='#fff';c.lineWidth=7;c.beginPath();c.arc(32,32,26,0,7);c.stroke();c.globalAlpha=.25;c.fillStyle='#fff';c.fill()});
  nuevo('flecha',22,16,c=>{c.fillStyle='#1a0f1c';c.fillRect(0,0,22,6);for(let j=0;j<10;j++)c.fillRect(j,6+j,22-2*j,1);c.fillStyle='#fff';c.fillRect(2,2,18,4);for(let j=0;j<8;j++)c.fillRect(3+j,6+j,16-2*j,1)});
  nuevo('corazon',18,16,c=>{const M=['.xx..xx.','xxxxxxxx','xxxxxxxx','xxxxxxxx','.xxxxxx.','..xxxx..','...xx...'];for(const [o,q] of [[0,'#1a0f1c'],[1,'#ff6f7e']])M.forEach((r,j)=>[...r].forEach((v,i)=>{if(v==='x'){c.fillStyle=q;o?c.fillRect(1+i*2,1+j*2,2,2):c.fillRect(i*2,j*2,4,4)}}));c.fillStyle='#ffd0d4';c.fillRect(3,3,2,2)});
  nuevo('punto',8,8,c=>{c.fillStyle='#fff';c.fillRect(1,0,6,8);c.fillRect(0,1,8,6)});
  nuevo('humo',24,24,c=>{c.fillStyle='#fff';for(const [a,b,r] of [[12,13,9],[7,15,6],[17,14,6],[13,8,6]]){c.beginPath();c.arc(a,b,r,0,7);c.fill()}});
  nuevo('estrella',20,20,c=>{c.fillStyle='#fff';c.fillRect(8,0,4,20);c.fillRect(0,8,20,4);c.fillRect(5,5,10,10)});
  nuevo('hoja',10,6,c=>{c.fillStyle='#fff';c.fillRect(1,1,8,4);c.fillRect(0,2,10,2)});
  nuevo('moneda',20,20,c=>{for(const [r,q] of [[9.5,'#5a3410'],[8,'#ffc857'],[5.5,'#e09a2c'],[4.5,'#ffe08a']]){c.fillStyle=q;c.beginPath();c.arc(10,10,r,0,7);c.fill()}});
  nuevo('rayo',18,24,c=>{const f=(q,o)=>{c.fillStyle=q;c.beginPath();for(const [a,b] of [[10,0],[2,13],[8,13],[5,24],[16,9],[10,9],[14,0]])c.lineTo(a+o,b+o*.5);c.fill()};f('#1a0f1c',1);f('#ffd34a',0)});
  nuevo('vida',22,22,c=>{c.fillStyle='#1a0f1c';c.fillRect(0,0,22,22);c.fillStyle='#f6f2ea';c.fillRect(2,2,18,18);c.fillStyle='#ff5f5e';c.fillRect(9,5,4,12);c.fillRect(5,9,12,4)});
  for(let k=0;k<3;k++)for(let f=0;f<2;f++)nuevo('mari'+k+f,14,12,c=>{const q=['#ffd45e','#f7f2ff','#7fc8ff'][k],s=['#d8862c','#c4a8e8','#3f7fd0'][k];c.fillStyle='#2a1a24';c.fillRect(6,2,2,9);const w=f?3:6;for(const e of [-1,1]){c.fillStyle=q;c.fillRect(e<0?6-w:8,1,w,5);c.fillStyle=s;c.fillRect(e<0?7-w:8,6,w-1,4)}});
  R.ft.needsUpdate=true}
 const uv=(s,m)=>m?[s[0]+s[2],s[1],-s[2],s[3]]:[s[0],s[1],s[2],s[3]];
 function pon(n,x,y,z,alto,col=[1,1,1],a=1,o={}){const R=Mundo3D.R;lienzo(R);const s=S[n];if(!s)return;Mundo3D.put(o.luz?R.luces:R.fx,[x,y,z],[alto*s[4]/s[5]*(o.ancho||1),alto,1],[...col,a],uv(s,o.esp),o.yaw||0)}
 // Particulas con gravedad
 function suelta(n,x,y,z,k,{col=[1,1,1],vel=1.6,sube=1.6,g=5,vida=600,tam=.09,luz=false}={}){for(let i=0;i<k&&part.length<240;i++){const a=Math.random()*6.283,v=vel*(.35+Math.random()*.65);part.push({n,x,y,z,vx:Math.cos(a)*v,vz:Math.sin(a)*v*.7,vy:sube*(.4+Math.random()*.8),g,t:0,vida:vida*(.7+Math.random()*.6),tam:tam*(.7+Math.random()*.7),col,luz})}}
 function particulas(dt,alt){const s=Math.min(dt,50)/1000;part=part.filter(p=>(p.t+=dt)<p.vida);for(const p of part){p.vy-=p.g*s;p.x+=p.vx*s;p.y+=p.vy*s;p.z+=p.vz*s;const h=alt?alt(p.x,p.z):-9;if(p.y<h+.02&&p.g>0){p.y=h+.02;p.vy*=-.35;p.vx*=.6;p.vz*=.6}pon(p.n,p.x,p.y,p.z,p.tam,p.col,1-Math.max(0,p.t/p.vida-.6)/.4*.9,{luz:p.luz})}}
 return {pon,suelta,uv(n){lienzo(Mundo3D.R);return uv(S[n])},particulas,limpia(){part=[]},lienzo}
})();
