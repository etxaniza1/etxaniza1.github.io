'use strict';
// Plano cenital. Las posiciones de viaje se definen en barrio.js.
function atlas(){
 const im=document.createElement('canvas');im.width=384;im.height=216;const c=im.getContext('2d');
 const r=(x,y,w,h,t)=>{c.fillStyle=t;c.fillRect(Math.floor(x),Math.floor(y),w,h)};
 let seed=444;const rand=n=>Math.floor((seed=seed*16807%2147483647)/2147483647*n);
 r(0,0,384,216,'#194762');
 for(let i=0;i<800;i++)r(rand(384),rand(216),rand(7)+1,1,'#58a1aa59');
 for(let x=0;x<384;x+=2){
  let y=Math.round(139+26*Math.sin(x*.021)+9*Math.sin(x*.056));
  for(let [d,t] of [[13,'#337b8d'],[7,'#92d2c8'],[4,'#ffe7aa'],[-3,'#5e986a'],[-6,'#82b270']])r(x,0,2,y+d,t)
 }
 const road=(x,y,u,v,d,t)=>{for(let i=0;i<=200;i++)r(x+(u-x)*i/200-d,y+(v-y)*i/200-d,2*d,2*d,t)};
 const tree=(x,y)=>{r(x-3,y+1,8,2,'#386556');r(x,y-3,2,5,'#814d38');r(x-3,y-6,7,5,'#24565a');r(x-2,y-8,5,5,'#3b7856');r(x-1,y-9,3,3,'#9cc465')};
 for(let j=0;j<145;j++)tree(rand(374),rand(88)+20);
 for(let i=0;i<50;i++)tree(rand(125),rand(57)+91);
 for(let i=0;i<6;i++)road(114+i*4,0,164+i*4,177,3,['#ddcd8c','#54a99d','#4799a0','#4799a0','#54a99d','#ddcd8c'][i]);
 for(let [x,y,a,b] of [[0,94,105,94],[93,94,172,49],[172,49,278,49],[203,49,203,136],[90,94,204,136],[204,136,317,150],[275,49,317,150],[224,95,297,95]]){
  road(x,y,a,b,4,'#42635a');road(x,y,a,b,3,'#f3d299');road(x,y,a,b,2,'#c38b65')
 }
 function block(x,y,w,h,top,face){
  r(x-1,y-h-1,w+2,h+2,'#253858');r(x,y-h,w,h,face);r(x,y-h,w,4,top);r(x,y-h,w,1,'#fff5ce');r(x+w-3,y-h+4,3,h-4,'#21285566');
  for(let j=7;j<h-1;j+=5)for(let k=2;k<w-3;k+=5)r(x+k,y-h+j,2,3,rand(3)?'#ffe287':'#324866')
 }
 for(let x of [37,55,77])block(x,83+rand(4),14,15,'#ae4939','#ffcd88');
 for(let x of [163,188,213])block(x,53,24,x===188?27:18,'#8f4340','#cb714f');
 r(196,33,7,7,'#fff4c4');r(199,35,1,3,'#633548');
 for(let j=0;j<3;j++)for(let i=0;i<5;i++)block(170+i*14,94+15*j,11,rand(19)+13,'#6888aa',['#434978','#705474','#366581'][rand(3)]);
 block(196,110,15,45,'#ffb96a','#435491');r(202,56,2,9,'#feecd0');
 for(let x=265;x<322;x++)r(x,43,1,7+Math.sin(x*.2)*6,'#4499aa');
 for(let j=0;j<18;j++)tree(272+rand(43),rand(14)+39);
 r(308,134,28,5,'#af7452');r(331,129,6,16,'#e1a264');block(301,134,10,26,'#ff7149','#fff1ce');r(301,120,10,5,'#cd534b');
 for(let [x,y] of [[268,143],[357,119],[183,162]]){r(x,y,12,3,'#ffce99');for(let j=0;j<10;j++)r(x+6,y-11+j,1+j*.6,1,'#fffedf')}
 return im
}
const pins=[['afueras',132,193],['instituto',395,117],['centro',402,268],['parque',596,121],['playa',620,309]];
function mapa(){
 const c=this.c;c.drawImage(this.atlas,0,0,768,432);
 c.fillStyle='#0c234037';c.fillRect(0,0,768,432);c.font='bold 17px sans-serif';c.textAlign='center';
 this.pins=[];
 const button=(x,y,w,title,go,current=false)=>{
  c.fillStyle='#11162d';c.fillRect(x-w/2-2,y-21,w+4,46);c.fillStyle=current?'#f8cb76':'#122741';c.fillRect(x-w/2,y-19,w,38);
  c.fillStyle=current?'#291d31':'#fff3d2';c.fillText(title,x,y+6);this.pins.push({x,y,w,go})
 };
 for(let [id,x,y] of pins){
  const cur=(this.zone==='casa'?'afueras':['aula','radio','comedor','vestibulo','gym'].includes(this.zone)?'instituto':this.zone==='cine'?'centro':this.zone)===id;
  button(x,y,132,zonasTitulo[id],()=>this.via(id),cur)
 }
 const menu=saltos[this.zone];c.fillStyle='#09152bf5';c.fillRect(0,337,768,96);c.fillStyle='#88e2d4';c.font='bold 13px monospace';c.fillText('VIAJE DIRECTO   /   '+zonasTitulo[this.zone].toUpperCase(),384,359);
 c.font='bold 16px sans-serif';menu.forEach(([label,id,a,b],i)=>button(384+(i-(menu.length-1)/2)*136,393,128,label,()=>this.via(id,a,b)));
}
