'use strict';
function coastProps(props){
 const {sheet,rect:r,box:b,dot:d}=Tinta;
 for(let k=0;k<2;k++)props['palma'+k]=sheet(150,185,()=>{
  const ink='#36263e';
  for(let j=0;j<133;j++){
   let x=74+Math.round((k?1:-1)*19*Math.pow(j/132,1.8)),w=9+Math.floor(j/18);
   r(x-w/2,52+j,w,1,ink);r(x-w/2+1,52+j,w-3,1,j%11<3?'#74424a':'#a45542');r(x-w/2+1,52+j,3,1,j%11<2?'#b36146':'#e89257')
  }
  for(let [vx,vy,h] of [[-60,-30,20],[45,-31,17],[72,6,26],[-70,11,30],[48,44,30],[-44,51,32],[17,56,28],[-15,33,23]]){
   for(let j=0;j<Math.abs(vx);j++){
    let f=j/Math.abs(vx),x=74+j*Math.sign(vx),y=51+Math.round(vy*f-h*4*f*(1-f)),a=1+Math.round(Math.sin(Math.PI*f)*13);
    if((j+vy)%9<2&&j>10)a=Math.ceil(a*.62);
    r(x,y,1,a+3,'#212b42');r(x,y,1,a+1,vy>10?'#204758':'#166166');
    r(x,y,1,a*.59,'#25857a');r(x,y,1,1+a*.19,k?'#7db679':'#acd276')
   }
  }
  for(let x of [65,75,83]){d(x,59+x%4,6,ink);d(x,58+x%4,4,'#91404a');r(x-2,56+x%4,3,2,'#ef9954')}
 });
 for(let k=0;k<2;k++)props['sol'+k]=sheet(128,120,()=>{
  b(62,23,5,97,'#ffd397');r(63,47,3,11,'#8e4050');d(64,7,4,'#643449');
  for(let j=-61;j<=61;j++){
   let q=Math.abs(j)/61,y=8+Math.round(34*q*q),end=42+Math.round(5*Math.sin(Math.PI*(j+61)/24.4)),stripe=Math.min(4,Math.floor((j+61)/24.4));
   r(j+64,y,1,end-y+4,'#732a43');
   for(let u=y+1;u<end+2;u++){
    let n=u>40?stripe:Math.abs(j)/(2.3+(u-8)*1.84)<.2?2:Math.abs(j)/(2.3+(u-8)*1.84)<.61?1:0;
    r(j+64,u,1,1,n%2?(u>40?'#e79b75':'#fff3c4'):k?(u>40?'#245167':'#3bbbb0'):(u>40?'#aa3351':j<-15?'#ff8462':'#ee514f'))
   }
  }
 });
 props.tumbona=sheet(86,49,()=>{
  for(let x of [9,69]){b(x,24,6,25,'#c5724e');r(x-3,46,12,3,'#65364a')}
  for(let i=0;i<32;i++){
   let x=7-Math.floor(i/5);r(x,2+i,86-x*2,1,'#573449');r(x+3,2+i,80-x*2,1,'#ffd98e');
   for(let j=0;j<9;j++)r(13+j*7,2+i,7,1,j%2?'#fff0c1':i<22?'#319292':'#5ec3ac')
  }
  b(2,34,82,5,'#c47048');r(5,35,74,1,'#ffcb83')
 });
 props.shell=sheet(22,16,()=>{
  for(let j=-3;j<=3;j++){for(let t=0;t<12;t++){let x=10+j*(12-t)*.23,y=2+t+Math.abs(j)*1.1;r(x,y,3,3,'#a64956');r(x,y,2,2,j%2?'#ff996a':'#fff6bc')}}
  r(8,13,6,2,'#f8bc74')
 })
}
function shore(x){return -300+40*Math.sin(x*.012)+14*Math.sin(x*.031)}
function sand(r,rnd){
 r(-2560,-544,5120,832,'#f5ba7b');
 for(let x=-2500;x<2500;x+=3){
  let y=Math.round(shore(x));
  for(let [a,t] of [[89,'#eda575'],[54,'#de8f71'],[25,'#ffcb94'],[9,'#ffefd0'],[0,'#83ced0'],[-26,'#469fae'],[-65,'#367891'],[-110,'#326382']])r(x,-544,3,544+y+a,t)
 }
 for(let i=0;i<3900;i++){let x=rnd(3600)-1800,y=rnd(800)-540;r(x,y,rnd(12)+2,2,y<shore(x)?'#fff5c65c':i%3?'#ffe9ac70':'#b9595140')}
 for(let y=121;y<288;y+=24)for(let x=-1800+(y%5)*41;x<1800;x+=168){
  r(x,y,168,24,'#59354a');r(x+1,y+1,166,21,['#aa6051','#99524b','#b86a50'][rnd(3)]);r(x,y+1,167,3,'#ec9966');
  for(let j=0;j<6;j++)r(x+4+rnd(99),y+5+rnd(14),rnd(54)+7,1,'#632e4555');
  for(let j of [5,161])r(x+j,y+10,2,4,'#60354b')
 }
 for(let x=-906;x<1000;x+=413){
  r(x,5,65,84,'#bd665744');r(x,0,62,81,x%2?'#46a8ac':'#df625c');
  for(let j of [5,13,66,74])r(x,j,62,4,'#ffe8ae')
 }
}

// Grabación sintética local. El audio sólo se inicia mediante un gesto.
const ambiente=(()=>{
 let ac,out,sea,scene,beat=0;
 function note(hz,len,vol,delay=0,end=hz){
  const o=ac.createOscillator(),env=ac.createGain(),t=ac.currentTime+delay;
  o.frequency.setValueAtTime(hz,t);o.frequency.exponentialRampToValueAtTime(end,t+len);
  env.gain.setValueAtTime(0,t);env.gain.linearRampToValueAtTime(vol,t+.025);env.gain.exponentialRampToValueAtTime(.0001,t+len);
  o.connect(env).connect(out);o.start(t);o.stop(t+len)
 }
 function update(){
  if(!ac)return;
  const muted=document.hidden||record.silent||scene.blocked;
  out.gain.setTargetAtTime(muted?0:.65,ac.currentTime,.12);
  sea.gain.setTargetAtTime(scene.zone==='playa'?.34+.18*Math.sin(ac.currentTime*1.21):scene.zone==='centro'&&!record.dry?.11:0,ac.currentTime,.44);
  if(muted)return;
  const i=beat++%32;
  if(['parque','afueras','playa'].includes(scene.zone)&&i===6){
   note(1490,.19,.021,0,2150);note(1930,.16,.016,.24,1610)
  }
  if(scene.zone!=='playa'&&i%8===0){
   const f=[146.83,110,130.81,98][(i/8+(scene.inside?1:0))%4];
   note(f,3.8,.047);note(f*1.5,2.4,.03,.35);note(f*2,2,.028,1.05);note(f*3,1.9,.015,1.4)
  }
 }
 document.addEventListener('visibilitychange',update);
 return g=>{
  scene=g;
  if(!ac&&!record.silent&&window.AudioContext){
   ac=new AudioContext();out=ac.createGain();out.gain.value=0;out.connect(ac.destination);
   const src=ac.createBufferSource(),buf=ac.createBuffer(1,ac.sampleRate*4,ac.sampleRate),a=buf.getChannelData(0);
   for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;
   src.buffer=buf;src.loop=true;const filter=ac.createBiquadFilter();filter.frequency.value=830;sea=ac.createGain();sea.gain.value=0;
   src.connect(filter).connect(sea).connect(out);src.start();setInterval(update,525)
  }
  if(ac){ac.resume().catch(()=>{});update()}
 }
})();
