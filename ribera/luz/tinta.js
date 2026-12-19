// Cada pieza se pinta una vez en una textura independiente, en píxeles enteros.
const Tinta=(()=>{
let seed=71,ctx;
const rng=n=>Math.floor((seed=seed*16807%2147483647)/2147483647*n);
const ink='#10132b',black='#0c1125',wine='#512746',gold='#ffd37c',white='#fff6bf',cyan='#75ecff';
function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(Math.floor(x),Math.floor(y),Math.ceil(w),Math.ceil(h))}
function box(x,y,w,h,c,d=ink){rect(x,y,w,h,d);rect(x+1,y+1,w-2,h-2,c)}
function dot(x,y,R,c){for(let j=-R;j<=R;j++){let v=Math.floor(Math.sqrt(R*R-j*j));rect(x-v,y+j,2*v+1,1,c)}}
function glow(x,y,r,col,a=.52){
 const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,col+'00');ctx.save();ctx.globalAlpha=a;ctx.globalCompositeOperation='lighter';ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);ctx.restore()
}
function sheet(w,h,draw){
 const old=ctx,im=document.createElement('canvas');im.width=w;im.height=h;ctx=im.getContext('2d');ctx.imageSmoothingEnabled=false;draw(w,h);ctx=old;return im
}
function text(x,y,str,color,size){ctx.font='bold '+size+'px monospace';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=color;ctx.fillText(str,x,y)}
const palettes=[
 ['#853446','#b74948','#e47756','#53223c','#ffd580'],
 ['#263368','#354489','#6d76b0','#1b2045','#77edff'],
 ['#335574','#487394','#75a7b3','#23334d','#ffcd81'],
 ['#57445e','#88657a','#bd8291','#37263f','#62e0ff'],
 ['#792f4e','#b64059','#ef6a62','#412346','#ffa052'],
 ['#26606a','#347883','#6dbbb9','#1a394f','#ffca63']
];
function masonry(w,h,p){
 rect(0,0,w,h,p[0]);for(let y=1;y<h;y+=5)for(let x=(y%2)*6-10;x<w;x+=12){
 const q=rng(14);if(q<4)rect(x,y,10,3,q===0?'#ffe9b219':'#0f123523')
 }
 for(let x=0;x<w;x+=3)rect(x,0,3,h,'#10173b'+Math.floor(12+35*x/w).toString(16).padStart(2,'0'))
}
function cornice(x,y,w,p){
 rect(x,y,w,12,p[3]);rect(x,y,w,7,p[1]);rect(x,y,w,2,p[2]);rect(x,y+5,w,2,p[0]);rect(x,y+10,w,3,'#15143075')
}
function glass(x,y,w,h,p,lit,shop=false){
 const cold=lit===2,light=cold?'#66dcff':'#ffb441';
 rect(x-3,y-3,w+6,h+9,p[3]);rect(x-2,y-2,w+4,h+5,p[1]);
 rect(x,y,w,h,black);rect(x+2,y+2,w-4,h-4,lit?light:'#13213a');
 rect(x+2,y+2,w-4,Math.floor(h*.38),lit?(cold?'#b4fcfa':'#ffeb99'):'#20304b');
 if(lit){
 rect(x+3,y+3,3,h-6,cold?'#4586c1':'#de603a');
 rect(x+w-6,y+3,4,h-6,cold?'#3273b3':'#d4793b');
 rect(x+5,y+3,w-12,3,white);
 if(!shop&&rng(3)===0)for(let j=0;j<4;j++)rect(x+2,y+2+j*3,w-4,2,'#37153578')
 }
 if(shop){
 for(let j=0;j<2;j++){let a=y+h-7-11*j;for(let i=3;i<w-5;i+=5){let v=rng(6)+4;rect(x+i,a-v,4,v,['#9d4244','#32638a','#5a9295','#ec9c39','#ffeba5'][rng(5)])}rect(x+1,a,w-2,2,ink)}
 }
 rect(x,y+Math.floor(h*.4),w,2,ink);if(w>25)rect(x+Math.floor(w/2),y,2,h,ink);
 rect(x-4,y-5,w+8,4,p[2]);rect(x-3,y-2,w+6,2,p[1]);
 rect(x-4,y+h,w+8,3,p[2]);rect(x-3,y+h+3,w+6,2,p[3]);
 if(lit)glow(x+w/2,y+h/2,w*.97,cold?'#2ba5fd':'#ff811c',.26)
}
function face(o,side){
 const p=palettes[o.p],w=side?o.d:o.w,h=o.h,k=o.kind;
 return sheet(w,h+40,()=>{
 ctx.translate(0,40);
 if(!side){
  let x=12+rng(w-75);
  box(x,-22,46,23,p[3]);rect(x,-22,45,2,p[1]);rect(x+37,-21,8,21,ink);
  for(let i=0;i<5;i++)rect(x+5,-17+3*i,22,1,ink);
  for(let i=0;i<2;i++)box(w-32+10*i,-14-i*12,7,27,p[1]);
  rect(w-38,-15,37,2,ink);
  for(let i=0;i<w-8;i+=11)rect(i+4,-10,2,12,ink);rect(4,-11,w-9,2,ink)
 }
 masonry(w,h,p);cornice(0,0,w,p);
 for(let i=4;i<w-6;i+=15){rect(i,9,5,7,p[3]);rect(i,9,4,4,p[1])}
 const n=Math.max(2,Math.round(w/43)),floors=Math.max(1,Math.round((h-101)/57)),dy=(h-108)/floors;
 for(let j=0;j<floors;j++){
  const y=25+Math.floor(dy*j);
  for(let i=0;i<n;i++){
   let x=Math.floor(w*(i+.5)/n)-10;
   glass(x,y,21,Math.floor(dy)-19,p,[0,0,0,1,1,2][rng(6)]);
   if(!side&&j===floors-1&&[2,3].includes(o.p)){
    const a=y+Math.floor(dy)-27;rect(x-7,a,35,2,black);
    for(let b=0;b<35;b+=5)rect(x-7+b,a,2,13,black);
    rect(x-8,a+11,37,4,ink)
   }
  }
 }
 for(let x of [2,w-7]){rect(x,12,5,h-12,p[3]);rect(x,13,2,h-12,p[1])}
 cornice(0,h-88,w,p);rect(0,h-76,w,76,p[3]);
 for(let x=0;x<w;x+=9)rect(x,h-72,1,67,'#120d2850');
 if(side){
  for(let x=17;x<w-32;x+=46)glass(x,h-59,27,34,p,rng(2));
  for(let x of [9,w-13]){rect(x,4,4,h-4,ink);rect(x,8,1,h-8,p[2]);for(let y=22;y<h;y+=28)rect(x-1,y,6,3,p[3])}
  rect(0,0,w,h,'#090f3080');rect(0,h-6,w,6,ink);return
 }
 const m=w/2;
 for(let x of [2,w-13]){rect(x,h-76,11,76,p[0]);rect(x,h-76,3,76,p[2])}
 const dw=k==='hall'?62:37;
 const gap=Math.floor((w-dw)/2)-23;
 if(gap>13)for(let x of [17,w-17-gap])glass(x,h-53,gap,42,p,rng(4)===0?2:1,k==='mika'||k==='cafe');
 rect(m-dw/2-4,h-61,dw+8,61,p[1]);box(m-dw/2,h-58,dw,56,black);
 for(let i=0;i<(k==='hall'?2:1);i++){
  let a=k==='hall'?31:dw,x=m-dw/2+i*a;
  box(x+1,h-57,a-2,51,p[0]);box(x+5,h-52,a-10,32,k==='hall'?gold:'#163253');
  rect(x+7,h-50,a-14,12,k==='hall'?white:p[4]);rect(x+5,h-37,a-9,2,ink);rect(x+a-7,h-23,2,7,gold)
 }
 for(let i=0;i<3;i++){rect(m-dw/2-2*i,h-8+3*i,dw+4*i,3,[p[2],p[0],p[3]][i]);rect(m-dw/2-2*i,h-8+3*i,dw+4*i,1,p[2])}
 if(k==='hall'){
  box(m-52,h-93,104,24,ink);rect(m-49,h-91,98,1,gold);text(m,h-80,'INSTITUTO',white,14);
  for(let x of [m-49,m+39]){box(x,h-69,12,68,p[2]);rect(x+2,h-68,3,66,gold)}
  dot(m,39,23,p[3]);dot(m,39,19,p[2]);dot(m,39,16,white);rect(m,27,2,13,ink);rect(m-8,39,10,2,ink);
 }else{
  let a=o.p===1?'#7391c9':o.p===5?'#22b1ac':p[1];
  for(let i=10;i<w-10;i+=9){let col=(i-10)%18?a:o.p===4?'#ec615c':'#f3c7a6';rect(i,h-75,9,16,col);rect(i,h-64,9,6,'#34163248');rect(i+1,h-59,7,2,col)}
  if(o.sign){box(m-42,h-94,84,20,ink,p[2]);text(m,h-83,o.sign,p[4],13);glow(m,h-86,47,p[4],.15)}
 }
 rect(m-18,h-58,36,2,p[4]);glow(m,h-53,49,p[4],.45);
 for(let x of [13,w-16])glow(x,h-19,28,'#ff9348',.22)
 })
}
function sky(){
 return sheet(1408,265,(w,h)=>{
 const stops=[[0,[11,23,60]],[54,[32,49,102]],[105,[102,73,137]],[151,[219,104,145]],[205,[251,162,133]],[266,[99,119,164]]];
 for(let y=0;y<h;y++){let j=stops.findIndex(v=>v[0]>y),a=stops[j-1],z=stops[j];rect(0,y,w,1,'rgb('+a[1].map((n,i)=>Math.floor(n+(z[1][i]-n)*(y-a[0])/(z[0]-a[0]))).join(',')+')')}
 for(let j=0;j<400;j++){let x=rng(w),y=rng(148);rect(x,y,1+rng(2),1+rng(2),['#5dc4ec','#ffffff','#ffa9ab','#979ce1'][rng(4)]);if(j%14===0)glow(x,y,6,cyan,.36)}
 for(let i=0;i<30;i++){
 let x=rng(w),y=rng(118)+15;
 for(let j=0;j<6;j++)rect(x+rng(71),y-rng(5)*2,22+rng(34),4,'#888dd036');
 rect(x+10,y,92,2,'#ff98ba40')
 }
 dot(821,53,18,white);dot(828,48,17,'#203267');glow(821,53,70,'#66c5ff',.27)
 })
}
function skyline(){
 return sheet(2000,310,(w,h)=>{
 for(let j=0;j<3;j++){
  for(let x=0;x<w;){
   let a=20+rng(45),y=94+j*47+rng(73),color=['#44447e','#263562','#14254a'][j];
   rect(x,y,a,h-y,color);rect(x+5,y-7,a*.6,10,color);rect(x+a-6,y,6,h-y,'#f77c8d44');
   for(let b=x+5;b<x+a-8;b+=9)for(let i=y+8;i<h;i+=12)if(rng(4)===0)rect(b,i,4,6,[gold,'#75dbff','#bcedff','#6f6699'][rng(4)]);
   x+=a+2
  }
  if(j===0){
   let x=1000;
   rect(x-2,12,4,52,'#63dfce');dot(x,11,2,'#ff7668');glow(x,11,9,'#ff8276');
   for(let i=0;i<5;i++){let a=[6,12,21,28,37][i],y=[32,49,65,101,142][i];rect(x-a,y,a*2,220,i<2?'#24bcb1':'#facfb9');rect(x-a,y,a*2,4,white);rect(x+a-5,y+4,5,175,'#bf8898');
    for(let u=x-a+5;u<x+a-6;u+=10)for(let v=y+11;v<210;v+=17)rect(u,v,5,10,rng(3)?'#68567b':white)
   }
   glow(x,67,75,'#ffb762',.42)
  }
 }
 })
}
function prop(k){
 return sheet(96,118,()=>{
 if(k==='lamp'){
  rect(45,28,6,90,ink);rect(46,27,1,82,'#a0645a');box(40,105,16,13,'#24213a');box(43,96,10,10,wine);box(40,14,16,23,gold);rect(43,17,10,15,white);
  for(let i=0;i<11;i++)rect(47-i,i+4,2+2*i,2,ink);rect(47,1,2,6,gold);glow(48,22,46,'#ffac49',.78)
 }else if(k==='tree'||k==='pot'){
  const a=k==='tree'?1:.45;ctx.translate(48,117);ctx.scale(a,a);
  box(-13,-21,26,21,'#4e3244');rect(-14,-21,28,4,'#bd6451');rect(-4,-68,8,48,'#281931');
  for(let i=0;i<76;i++){
   let u=rng(47)-23,v=rng(51)-94;if(u*u+(v+68)**2>770)continue;
   dot(u,v,8,'#0d2032');dot(u-1,v-2,7,u>6?'#185052':'#344444');
   for(let j=0;j<10;j++)rect(u-6+rng(12),v-10+rng(12),3,2,u+v< -75?['#d06838','#dd8947','#7d4644'][rng(3)]:['#497055','#267060','#22424f'][rng(3)])
  }
 }else if(k==='fuente'){
  box(6,103,84,15,'#343865');box(1,98,94,12,'#736689');rect(3,99,90,3,'#b3accb');
  box(6,94,84,6,'#25759b');rect(12,95,71,2,'#83ecff');
  box(39,64,18,31,'#695e84');rect(41,65,4,27,'#c7afab');box(34,90,28,6,'#524a75');
  box(30,63,36,8,'#67658c');box(24,56,48,9,'#9384a0');rect(26,57,44,2,'#ffe0ae');
  dot(48,49,7,ink);dot(48,49,6,gold);dot(46,47,3,white)
 }else if(k==='bench'){
  for(let x of [11,76])box(x,78,7,40,'#302d46');
  for(let y of [71,80,89,96]){box(2,y,92,9,'#804143');rect(4,y+1,88,2,'#d58456')}
 }else if(k==='bin'){box(36,81,24,37,'#273149');rect(34,80,28,5,'#527188');rect(38,88,19,6,ink)}
 else if(k==='post'){box(44,91,9,27,'#273149');rect(44,94,9,4,gold)}
 })
}
return {sky,skyline,face,prop,palettes}
})()
