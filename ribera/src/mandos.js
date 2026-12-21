'use strict';
const el=id=>document.getElementById(id);
let stick=[0,0],finger=null;
function release(){stick=[0,0];finger=null;el('dot').style.transform=''}
const pad=el('pad');
pad.onpointerdown=e=>{finger=e.pointerId;pad.setPointerCapture(finger);pad.onpointermove(e)};
pad.onpointermove=e=>{
 if(finger!==e.pointerId)return;
 const b=pad.getBoundingClientRect(),dx=e.clientX-b.x-b.width/2,dy=e.clientY-b.y-b.height/2,d=Math.max(b.width*.3,Math.hypot(dx,dy));
 stick=[dx/d,dy/d].map(v=>Math.abs(v)<.21?0:v);
 el('dot').style.transform='translate('+stick[0]*59+'%,'+stick[1]*59+'%)'
};
pad.onpointerup=pad.onpointercancel=pad.onlostpointercapture=window.onblur=release;
const rooms={paseo:'Ribera',hall:'Instituto',biblioteca:'Biblioteca',mika:'Mika 24/7',club:'Club del lago'};

// El segundo toque conserva el permiso de gesto del navegador.
let tapPrev,press;
window.addEventListener('pointerdown',e=>{
 if(!e.isPrimary||e.button!==0||e.target.closest('button,#pad,input')){press=tapPrev=null;return}
 press=[e.clientX,e.clientY,e.timeStamp]
},true);
window.addEventListener('pointerup',e=>{
 if(!press||!e.isPrimary)return;
 const [x,y,t]=press;press=null;
 if(e.timeStamp-t>280||Math.hypot(x-e.clientX,y-e.clientY)>16){tapPrev=null;return}
 if(tapPrev&&t-tapPrev[2]<365&&Math.hypot(x-tapPrev[0],y-tapPrev[1])<42){
  tapPrev=null;
  if(!document.fullscreenElement&&!document.webkitFullscreenElement)el('full').click()
 }else tapPrev=[x,y,t]
},true);
window.addEventListener('pointercancel',()=>{press=tapPrev=null});
