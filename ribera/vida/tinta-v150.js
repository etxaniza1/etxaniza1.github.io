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
//EXTRA
function school(wall){
 const w=wall?398:834,h=215;
 return sheet(w,h+40,()=>{
 ctx.translate(0,40);
 rect(0,0,w,h,'#744451');rect(0,19,w,143,'#df9b71');rect(0,26,w,113,'#f3bf85');
 for(let i=0;i<w;i+=8){rect(i,141,7,70,'#934942');rect(i,143,1,69,'#b76047')}
 for(let y of [0,13,137,203]){rect(0,y,w,8,'#412638');rect(0,y,w,2,'#aa5c46')}
 for(let i=0;i<w;i+=104){
  box(i,0,9,h,'#67394a');rect(i+2,3,2,h-5,'#b9694d');
  if(!wall&&i>=312&&i<520)continue;
  if(!wall&&[104,624].includes(i)){
   box(i+20,51,70,164,'#804341');box(i+25,56,60,155,'#ab5e49');box(i+30,63,50,73,'#ffd77d');
   for(let j=0;j<4;j++)rect(i+30,69+j*17,50,2,'#f69a59');
   rect(i+34,144,5,16,gold);
   box(i+14,21,82,24,ink);text(i+55,34,i===104?'RADIO':'SALIDA',white,13);
   glow(i+56,90,58,gold,.34)
  }else{
   box(i+14,34,84,94,'#783841');box(i+17,37,78,87,'#263568');
   for(let j=0;j<18;j++)rect(i+19,50+j*4,74,4,'rgba(250,128,172,'+j/19+')');
   for(let j=0;j<9;j++){let v=rng(33)+78;rect(i+19+8*j,v,8,122-v,'#203050');for(let k=v+3;k<119;k+=5)rect(i+21+8*j,k,3,2,rng(2)?gold:'#626398')}
   for(let j of [42,67])rect(i+j,37,3,86,ink);
   rect(i+17,68,78,4,ink);rect(i+12,125,86,4,'#ffd693');
   for(let j of [13,84]){rect(i+j,32,14,92,'#633658');rect(i+j+3,34,4,88,'#a75262')}
  }
 }
 if(!wall){
  box(323,38,190,92,'#934634');box(327,42,182,84,'#194249');rect(331,46,174,76,'#28605d');
  text(419,63,'AULA  2º B',white,15);text(420,88,'ÁLGEBRA   x + 3 = 7',cyan,11);
  for(let i=0;i<3;i++){dot(361+i*57,107,6,'#ffd887');dot(361+i*57,107,4,'#205051')}
  rect(321,129,196,5,'#fba865');rect(470,126,17,3,white);
  dot(416,19,17,ink);dot(416,19,14,white);rect(415,9,2,11,ink);rect(406,18,10,2,ink)
 }
 for(let i=23;i<w;i+=208){box(i,8,73,8,white);glow(i+34,16,92,'#ffb246',.45)}
 if(wall)rect(0,0,w,h,'#44225255')
 })
}
function extra(k){
 return sheet(96,118,()=>{
  if(k==='pier'){
   box(42,85,12,33,'#713c48');rect(45,88,2,28,'#b77253');box(40,81,16,9,'#db8762');rect(42,82,12,3,white);glow(48,85,17,gold,.3)
  }else if(k==='sakura'){
   box(43,54,10,64,'#53263d');rect(44,55,2,61,'#97475a');
   for(let j=0;j<19;j++){rect(46-j,91-j*1.6,5,4,'#53263d');rect(49+j,90-j,4,4,'#53263d')}
   for(let [x,y] of [[23,55],[69,51],[42,62],[21,38],[55,38],[38,27],[63,24]]){
    dot(x,y,20,'#3e2148');dot(x,y-3,18,'#8a3760');
    for(let j=0;j<58;j++){let i=rng(31)-15,v=rng(31)-15;if(i*i+v*v<236)dot(x+i,y+v-6,rng(4)+1,v< -3?['#ec7c92','#ffb497','#ffcead'][rng(3)]:['#c64c73','#e2617c'][rng(2)])}
   }
  }else if(k==='desk'){
   for(let i of [17,71]){box(i,80,6,38,'#506083');rect(i,114,7,4,ink)}
   box(17,83,60,19,'#9b4b42');rect(18,85,58,3,'#653340');
   box(11,70,74,17,'#b55f45');rect(13,71,70,11,'#eb995d');rect(14,72,68,2,'#ffca85');
   box(32,68,26,10,'#fff0c3');rect(45,69,1,8,'#a65d4a');rect(35,71,8,1,'#ac7371');rect(49,73,6,1,'#ac7371')
  }else if(k==='chair'){
   for(let i of [32,59])box(i,83,5,35,'#65566b');
   box(28,92,40,9,'#a04a37');rect(30,93,36,3,'#ffb965');
   box(29,70,38,17,'#bc6040');rect(31,72,34,3,'#ee9953')
  }else if(k.startsWith('locker')){
   for(let i=0;i<3;i++){
    let x=4+29*i;box(x,9,29,108,'#346582');rect(x+2,11,24,96,'#548cad');rect(x+3,11,2,95,'#92c4ce');
    for(let j=0;j<3;j++)rect(x+7,20+j*4,15,2,ink);
    box(x+19,53,6,12,'#bec9d0');rect(x+10,35,10,5,white);
    if(k==='lockerOpen'&&i===1){box(x,12,27,96,'#1b243e');rect(x+1,60,25,4,'#6493a4');for(let j=0;j<3;j++)rect(x+3+j*6,39+j*4,5,21-j*4,['#b44241',gold,cyan][j]);box(x+22,12,15,100,'#548cad')}
   }
  }else if(k==='hoop'){
   box(44,23,8,95,'#596586');box(10,4,76,45,'#e6bca2');box(14,8,68,37,'#432338');rect(16,10,64,33,'#f2dcbc');box(34,24,29,21,'#f2dcbc','#b54746');
   for(let i=0;i<16;i++){rect(32+i/3,48+i,33-i*.66,1,i%4?'#ead9d664':'#fff4d8');for(let j=0;j<5;j++)rect(32+i/3+j*(8-i/6),48+i,1,1,white)}
   box(29,43,39,6,'#fb643f')
  }else if(k==='rod'){
   box(15,76,66,34,'#864748');box(11,71,74,9,'#ec9052');box(40,76,13,11,gold);
   for(let i=0;i<68;i++)rect(42+i*.53,81-i,4,2,ink);rect(79,15,1,46,white);dot(79,60,3,'#ff5961')
  }else if(['stand','tea','soup'].includes(k)){
   for(let x of [6,84])box(x,36,5,80,'#833c47');
   box(4,75,88,41,'#a84143');rect(6,84,84,4,gold);
   for(let i=0;i<10;i++){dot(11+i*8,72,4,i%2?gold:'#fc6949');rect(10+i*8,66,2,3,'#417351')}
   box(0,22,96,23,ink);for(let i=0;i<10;i++)rect(3+i*9,24,9,18,i%2?'#ffcd87':k==='tea'?'#287e80':k==='soup'?'#5065b2':'#cf414f');
   box(18,12,60,20,ink);text(48,22,k==='tea'?'YUZU':k==='soup'?'SOBA':'MOMO',gold,13);if(k!=='stand')for(let x of [15,39,63]){box(x,62,18,14,k==='tea'?'#56cdbc':'#bcb7fa');rect(x+1,63,16,2,white);rect(x+5,53,2,7,'#fffada89')};
   for(let x of [13,82]){dot(x,52,9,'#fb5448');rect(x-4,46,8,11,gold);glow(x,51,26,'#ff842f')}
  }else if(k==='light'||k==='lit'){
   box(41,63,14,55,'#483145');box(34,101,28,16,'#71485b');box(32,39,32,33,k==='lit'?gold:'#654465');
   for(let x of [36,56])rect(x,40,3,30,'#8e3841');
   for(let i=0;i<13;i++)rect(45-i*1.5,26+i,6+i*3,2,ink);
   rect(26,39,44,3,'#bd5956');rect(46,20,4,8,gold);if(k==='lit')glow(48,56,46,'#ff933c',.85)
  }
 })
}
function vista(tipo){
 return sheet(1408,335,(w,h)=>{
  const mar=tipo==='playa',campo=tipo==='afueras',sun=mar?880:652;
  let g=ctx.createLinearGradient(0,0,0,198);
  (mar?['#403979','#cd6481','#ff9664','#ffdc90']:campo?['#675d99','#e28a91','#ffc385','#ffdfa0']:['#36619b','#5faadb','#a4dfef','#fff3bd']).forEach((a,i)=>g.addColorStop(i/3,a));
  rect(0,0,w,h,g);
  for(let i=0;i<34;i++){let x=rng(w),y=rng(126);for(let n=0;n<6;n++)rect(x+rng(88),y-2*rng(6),27+rng(50),3,'#fffada29')}
  dot(sun,mar?122:79,27,white);glow(sun,mar?122:79,97,'#ffb363',.6);
  for(let k=0;k<3;k++)for(let x=0;x<w;x+=3){
   let y=Math.round(142+k*23+Math.sin(x*.022+k)*13+Math.sin(x*.008)*28+rng(5)+(mar?32:0));
   rect(x,y,3,200,(mar?['#b05574','#834567','#583b65']:campo?['#c36a75','#805075','#48395d']:['#86b4bd','#527a97','#365481'])[k])
  }
  if(mar){
   for(let y=163;y<335;y++){
    rect(0,y,w,1,y<175?'#734567':y<199?'#603f69':y<236?'#34567a':'#267283');
    for(let i=0;i<36;i++)rect(rng(w),y,3+rng(43),1,'#ffcdbe30');
    rect(sun-24+rng(20),y,24+rng(46),1,y%3?'#ffc88670':'#fff4b1')
   }
   for(let x of [502,775,1064]){rect(x,172,26,3,ink);rect(x+13,142,1,32,ink);for(let j=0;j<25;j++)rect(x+14,145+j,j*.55,1,white)}
  }else{
   for(let i=0;i<390;i++){let x=rng(w),y=195+rng(34)+Math.sin(x*.02)*15;rect(x,y,5,121,'#2c4156');for(let j=0;j<40;j++)rect(x-j/3,y+j,j*.66,1,campo?'#343151':'#274f62')}
  }
 })
}
function nueva(k){
 return sheet(96,118,()=>{
  switch(k){
   case 'panel':
    for(let x of [13,78])box(x,55,6,63,ink);
    box(1,21,94,77,'#9b5744');box(5,25,86,68,'#1d535e');text(48,38,'CLUBES',white,13);
    for(let i=0;i<4;i++){rect(9+i*20,49,17,29,i%2?gold:white);dot(17+i*20,51,2,'#de554a');for(let j=0;j<4;j++)rect(12+i*20,59+j*4,11,1,ink)}
    break;
   case 'couch':
    for(let x of [9,79])box(x,102,7,16,ink);
    box(6,63,84,46,'#255264');for(let x of [10,49]){box(x,66,38,28,'#469393');rect(x+2,68,34,2,'#83c4a4');box(x,93,38,10,'#62b39e')}
    for(let x of [1,82])box(x,82,13,28,'#337078');box(61,77,18,16,'#f2a856');rect(64,84,12,2,white);break;
   case 'table':
    for(let x of [12,78])box(x,86,6,32,'#753840');
    box(2,77,92,19,'#9b4944');rect(4,78,88,11,'#ed9961');rect(4,80,87,2,'#ffc586');
    for(let x of [10,61]){box(x,78,21,6,white);rect(x+3,75,14,6,'#b95533');rect(x+4,75,12,3,gold)}
    box(40,69,11,14,'#5abba7');rect(42,70,7,3,white);break;
   case 'radio':case 'camera':
    box(15,76,66,42,'#9b5243');box(13,72,70,8,'#e29054');box(20,84,56,25,'#703440');rect(44,88,8,2,gold);
    if(k==='radio'){for(let i=0;i<32;i++)rect(36-i*.48,51-i,2,1,ink);box(24,43,48,30,'#c54b39');dot(37,58,10,ink);dot(37,58,7,'#4e3750');box(51,48,16,9,cyan);dot(60,64,4,ink);dot(60,64,2,gold);glow(58,52,16,cyan)}
    else{box(25,48,46,25,'#606384');box(30,44,16,6,'#40455d');dot(50,60,11,ink);dot(50,60,7,'#4187aa');dot(48,58,3,white)}
    break;
   case 'net':
    for(let x of [1,89])box(x,40,6,78,'#ed9650');
    rect(6,44,84,36,'#1c243d68');for(let x=6;x<91;x+=7)rect(x,44,1,36,white);for(let y=44;y<81;y+=7)rect(6,y,84,1,white);rect(6,43,84,4,white);dot(72,107,9,ink);dot(72,107,8,gold);rect(70,100,4,14,'#4287b0');break;
   case 'shell':
    for(let i=0;i<10;i++){rect(35+i,102+i,27-i*2,2,'#9b4657');rect(37+i,102+i,23-i*2,1,'#ffae84')}
    for(let i=0;i<5;i++){dot(37+i*5,102,3,white);rect(37+i*5,103,2,4,'#ffb776')}glow(48,103,20,white,.4);break;
   case 'parasol':
    box(45,28,6,90,'#ac6549');
    for(let i=0;i<32;i++){let a=Math.floor(Math.sqrt(i)*8);rect(48-a,15+i,2*a,1,ink);for(let j=0;j<5;j++)rect(49-a+j*(2*a-2)/5,15+i,(2*a-2)/5,1,j%2?'#ffedbf':'#f56254')}
    for(let i=0;i<5;i++)rect(5+i*17,46,17,5,i%2?'#efd196':'#bc445a');break;
   case 'palm':
    for(let j=0;j<78;j++){let x=40+Math.floor(Math.sin(j*.031)*10);rect(x,117-j,11,1,ink);rect(x+1,117-j,7,1,j%8<2?'#7b4145':'#b86842')}
    for(let s of [-1,1])for(let n=0;n<3;n++)for(let j=0;j<39;j++){
     let x=47+s*j*(n===2?.62:1),y=40+Math.pow(j/39,2)*29-(1.4-n*.64)*j;
     rect(x,y,2,10+j%4,ink);rect(x,y,2,8+j%4,n%2?'#15676b':'#208475');rect(x,y,2,3,'#69b67c')
    }for(let x of [43,52])dot(x,44,5,'#733747');break;
   case 'goal':
    for(let i=0;i<9;i++)rect(6,56+i*7,84,1,white);for(let i=0;i<13;i++)rect(6+i*7,56,1,60,white);
    rect(3,53,90,4,white);for(let x of [3,89])rect(x,54,4,64,white);dot(45,110,7,white);dot(45,110,3,ink);break;
  }
 })
}
function interior(tipo,side){
 const casa=tipo==='casa',radio=tipo==='radio';
 return sheet(side?398:834,255,w=>{
  rect(0,0,w,255,casa?'#dc885f':radio?'#47456b':'#845051');
  for(let x=0;x<w;x+=11)rect(x,0,1,255,'#3b1a372b');
  for(let y of [40,54,202,242]){rect(0,y,w,13,'#4c2836');rect(0,y,w,3,'#ffb062')}
  for(let x=10;x<w-90;x+=103){
   if(!side&&(x===113||x===628)){
    box(x,92,91,163,'#834039');box(x+6,98,79,148,'#ad583c');box(x+11,106,69,75,'#ffc26a');rect(x+45,106,3,74,ink);rect(x+11,147,69,3,ink);dot(x+69,202,4,gold);
    box(x,68,91,22,ink);text(x+46,80,tipo==='vestibulo'&&x===113?'AULA 2º B':'SALIR',white,13);
   }else if(!side&&x>=319&&x<=422){
    if(x===422)continue;
    box(x,76,196,114,ink);rect(x+5,81,186,104,radio?'#151d41':'#75445c');
    if(casa){for(let j=0;j<104;j++)rect(x+5,81+j,186,1,j<30?'#ad688d':j<67?'#f68e77':'#ffce87');
     dot(x+129,130,19,white);for(let j=5;j<190;j++){let y=148+14*Math.sin(j/29)+rng(4);rect(x+j,y,1,185-y,'#723b57');rect(x+j,172+rng(5),1,12,'#423052')}
     for(let u of [60,130])rect(x+u,80,5,106,ink);rect(x,110,193,4,ink);
     for(let u of [0,167])for(let n=0;n<6;n++)rect(x+u+n*5,72,5,123,n%2?'#a83747':'#d45644')
    }else if(tipo==='cine'){
     rect(x+7,83,182,96,'#1c294a');for(let j=0;j<64;j++)rect(x+7,83+j,182,1,j<26?'#74628c':j<42?'#c98682':'#f1bc86');
     dot(x+133,112,18,'#ffdea4');for(let j=0;j<182;j++){let y=136+Math.round(Math.sin(j*.043)*9+Math.sin(j*.13)*5);rect(x+7+j,y,1,179-y,'#3b4e70');}
     for(let j=0;j<182;j++)rect(x+7+j,166+Math.round(Math.sin(j*.08)*3),1,14,'#26334e');
     rect(x+7,83,182,5,ink);rect(x+7,174,182,5,ink);
    }else{text(x+98,114,radio?'ON AIR':({vestibulo:'RIBERA',comedor:'CANTINA',gym:'DEPORTES'})[tipo]||'CINE  VELA',radio?'#ff696c':white,23);for(let j=0;j<40;j++)rect(x+18+j*4,153,3,1+rng(18),cyan)}
   }else if((x===216||x===525||side&&x===113)&&casa){
    box(x,94,83,78,'#a24e41');rect(x+4,98,75,70,white);rect(x+9,103,65,58,'#6a9c9b');dot(x+44,127,11,gold);
    for(let j=0;j<65;j++)rect(x+9+j,154-Math.abs(33-j)*.7,1,7+Math.abs(33-j)*.7,'#354265')
   }else if(tipo==='gym'){
    box(x+5,84,81,105,'#274764');for(let v=0;v<4;v++){rect(x+9+v*19,89,16,96,'#689bb4');rect(x+11+v*19,91,5,92,'#a4ced3')}
    rect(x+7,138,76,6,'#482834');rect(x+1,188,89,7,ink);
    box(x,206,92,47,'#245172');for(let i=1;i<5;i++)rect(x+i*18,207,2,44,'#4e79a1');
    box(x+25,66,42,60,'#942e44');for(let j=0;j<20;j++)rect(x+25+j,126+j,42-2*j,1,'#942e44');
    text(x+46,92,'R',gold,24);text(x+46,115,'07',white,14)
   }else if(tipo==='comedor'){
    box(x,87,98,153,'#a06242');for(let b=0;b<2;b++){box(x+4+b*42,94,41,46,'#58877d');rect(x+9+b*42,99,31,34,'#82a38b');dot(x+37+b*42,128,2,white)}
    for(let i=0;i<8;i++)for(let j=0;j<5;j++)rect(x+4+i*11,143+j*10,10,9,(i+j)%2?'#edc290':'#fff3d4');
    box(x,192,99,9,'#734047');for(let i=0;i<4;i++){box(x+8+i*20,169+i*3,16,23-i*3,['#af4b4c','#5fb3ab','#eeae5a','#823c4a'][i]);rect(x+8+i*20,167+i*3,16,3,ink)}
    box(x+6,203,83,34,'#6e473e');rect(x+38,207,20,3,gold)
   }else if(tipo==='radio'){
    box(x,82,92,161,'#252742');for(let j=0;j<14;j++)rect(x+6,88+j*6,80,3,'#484768');
    for(let j=0;j<2;j++){dot(x+23+j*45,193,20,ink);dot(x+23+j*45,193,16,'#3f416c');dot(x+23+j*45,193,8,ink);dot(x+23+j*45,193,4,cyan)}
    for(let j=0;j<9;j++)rect(x+7+j*9,222,6,6,j%3?gold:'#fa5264')
   }else if(tipo==='cine'){
    for(let j=0;j<9;j++){rect(x+11*j,54,11,190,'#731b3e');rect(x+11*j,54,6,190,'#ab3344');rect(x+11*j,54,2,190,'#e35e57')}
    rect(x,175,100,6,gold);glow(x+40,176,32,'#f98b41')
   }else{
    box(x,80,91,162,'#5b3039');for(let j=0;j<4;j++){let y=115+j*36;for(let u=5;u<81;u+=8){let h=16+rng(13);rect(x+u,y-h,7,h,['#d7714c','#5a9091','#ebbc68','#834859'][rng(4)]);rect(x+u,y-6,7,2,'#ffdc9b')}rect(x,y,91,5,'#b3583a')}
   }
  }
  for(let x=50;x<w;x+=232){rect(x,39,2,45,ink);dot(x,90,7,white);for(let j=0;j<15;j++)rect(x-9-j,75+j,18+j*2,1,'#2f5453');glow(x,94,68,'#ffb34e',.58)}
  if(side)rect(0,0,w,255,'#3e133448')
 })
}
function arquitectura(o,side){
 const p=palettes[o.p],h=o.h,w=side?o.d:o.w,m=Math.floor(w/2);
 if(o.kind==='faro')return sheet(w,h+40,()=>{
  const arc=(y,b,t)=>{rect(m-b,y,b*2,1,ink);rect(m-b+3,y,b*2-6,1,t);rect(m-b+4,y,6,1,'#ffecb499');rect(m+b-15,y,12,1,'#40204073')};
  for(let y=91;y<h+40;y++)arc(y,Math.floor(29+(y-90)*.18),Math.floor(y/36)%2?'#ffdab1':'#c83b49');
  for(let y of [125,177]){box(m-8,y,16,24,ink);rect(m-5,y+3,10,16,gold);rect(m-13,y+23,26,4,ink)}
  rect(m-3,3,6,31,ink);dot(m,7,5,gold);
  for(let i=0;i<30;i++)arc(17+i,7+i,'#ad2a49');
  box(m-39,46,78,40,'#ffb74b');for(let i=-33;i<36;i+=16)rect(m+i,47,3,39,ink);dot(m,65,15,white);
  box(m-55,86,110,12,'#293350');rect(m-55,85,110,3,'#ec9762');rect(m-52,70,104,3,ink);
  for(let i=-52;i<=52;i+=8)rect(m+i,70,2,16,ink);
  box(m-21,h-16,42,55,'#1c2740');box(m-14,h-11,28,47,'#21547a');dot(m,h,8,gold);rect(m-58,h+32,116,8,ink);glow(m,62,81,'#ffba43',.94);
  if(side)ctx.clearRect(0,0,w,h+40)
 });
 if(o.villa)return sheet(w,h+40,()=>{
  const roof=o.p===0?'#ab3a4b':p[1];
  ctx.translate(0,40);masonry(w,h,p);rect(0,36,w,h-36,o.p===0?'#ffd19d':'#edac81');
  for(let y=39;y<h;y+=7)rect(0,y,w,1,'#954d4344');
  box(w-58,-23,18,59,'#913a36');box(w-62,-26,26,7,'#c45746');
  for(let i=0;i<64;i++){let a=Math.floor((64-i)*.54);rect(a,i-19,w-2*a,1,i%10<2?'#622938':roof);if(i%10===2)rect(a,i-19,w-2*a,1,'#f68c69')}
  rect(0,44,w,9,ink);rect(1,45,w-2,3,'#b05642');rect(1,53,w-2,9,'#77413555');
  for(let i=0;i<52;i++){rect(m-i,1+i,2*i+1,2,ink);if(i>6)rect(m-i+6,3+i,2*i-11,3,'#efaa78')}
  box(m-14,31,28,22,gold);rect(m-1,31,3,22,ink);rect(m-14,41,28,2,ink);
  rect(0,h-11,w,12,'#673041');
  for(let x of [18,w-61]){glass(x,h-78,42,49,p,1);box(x-3,h-28,49,10,'#923d32');for(let n=0;n<12;n++){dot(x+n*4,h-29-rng(6),4,'#347450');dot(x+n*4,h-33-rng(5),2,n%2?'#ff5876':white)}}
  if(!side){box(m-24,h-76,48,76,'#6e3630');box(m-19,h-72,38,64,'#316361');box(m-13,h-67,26,26,white);rect(m,h-66,2,24,ink);rect(m-13,h-54,26,2,ink);dot(m+11,h-26,3,gold);
   box(m-39,h-98,78,18,ink);text(m,h-88,o.sign||'CASA',white,11);for(let i=0;i<3;i++)rect(m-24-i*5,h-10+4*i,48+i*10,3,'#cd8461')
  }else rect(0,0,w,h,'#43183c65')
 });
 const base=face(o,side);
 if(Math.abs(o.x)<1900&&o.kind!=='cine')return base;
 return sheet(w,h+40,()=>{
  ctx.drawImage(base,0,0);ctx.translate(0,40);
  const neon=o.p===4?'#ff7495':o.p===1?'#48eaff':'#f9c177';
  if(o.kind==='cine'){
   if(!side){
    box(15,h-109,w-30,44,'#901e47');box(21,h-103,w-42,32,'#ffdb93');text(m,h-86,'C I N E   V E L A',ink,18);
    for(let i=20;i<w-17;i+=9)for(let y of [h-107,h-70])rect(i,y,4,3,white);
    for(let i=0;i<5;i++){rect(9+i*6,27,3,h-136,'#ed5f56');rect(w-11-i*6,27,3,h-136,'#ed5f56')}
    glow(m,h-87,114,'#ff7749',.4)
   }
  }else{
   rect(0,0,w,h-89,'#152346');
   for(let x=3;x<w-14;x+=17)for(let y=h-109;y>0;y-=24){
    const t=rng(11);rect(x,y,15,20,t<2?neon:t===3?white:t<6?'#384f82':'#263565');rect(x,y+3,15,2,'#14173977');rect(x+2,y,1,20,'#ffffff30')
   }
   for(let x of [1,w-7,Math.floor(w*.32)]){rect(x,0,6,h-87,ink);rect(x+1,0,2,h-86,neon)}
   if(!side){
    box(w-53,h-250,43,143,ink,neon);
    [...(o.sign||'HOTEL')].forEach((a,i)=>text(w-32,h-235+i*18,a,neon,17));
    for(let j=0;j<4;j++)glow(w-32,h-227+j*34,38,neon,.27);
    if(o.p===4||o.p===3){box(8,h-221,w-69,79,'#51265b',neon);
     dot(m-30,h-182,29,'#ff8575');for(let j=0;j<6;j++)rect(10,h-184+j*6,w-75,1+j*.5,'#51265b');
     text(m-31,h-159,'NIGHT WAVE',white,14)}
   }else rect(0,0,w,h,'#0d153f8a')
  }
 })
}
return {sheet,rect,box,dot,glow,text,glass,rng,arquitectura,interior,vista,nueva,school,extra,sky,skyline,face,prop,palettes}
})()
