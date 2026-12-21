'use strict';
// Coordenadas del atlas de viaje, independientes de las escenas de Phaser.
const pins=[['afueras',69,93],['instituto',192,69],['parque',312,83],['centro',145,175],['playa',291,174]];
function atlas(){
 const {sheet,rect:r,box:b,dot:d}=Tinta;
 let seed=427;const rand=n=>Math.floor((seed=seed*16807%2147483647)/2147483647*n);
 const ink='#283753',foam='#fff1bc';
 return sheet(384,216,()=>{
  r(0,0,384,216,'#286791');
  for(let j=0;j<620;j++)r(rand(384),rand(216),rand(9)+2,1,'#80e7dc52');
  for(let x=0;x<384;x++){
   let edge=150+Math.sin(x*.057)*7+Math.sin(x*.013)*15+Math.exp(-((x-293)**2)/1400)*32;
   for(let [dist,color] of [[15,'#358ca4'],[8,'#62c4bf'],[2,'#eeffda'],[0,'#ffd991'],[-6,'#ca8854'],[-8,'#619461'],[-11,'#98c476']])r(x,0,1,edge+dist,color);
  }
  for(let j=0;j<900;j++)r(rand(384),rand(134),rand(5)+1,1,j%2?'#ceeb7a88':'#6ba56777');
  function path(points,width,t){
   for(let i=2;i<points.length;i+=2){
    let [x,y,a,z]=points.slice(i-2,i+2),n=Math.max(Math.abs(x-a),Math.abs(y-z));
    for(let k=0;k<=n;k++)r(x+(a-x)*k/n-width,y+(z-y)*k/n-width,width*2,width*2,t)
   }
  }
  const river=[104,-10,123,33,119,63,149,91,204,107,223,131,222,149];
  for(let [w,t] of [[10,'#507e64'],[8,'#ffe4a3'],[7,'#3997aa'],[5,'#58beb8']])path(river,w,t);
  for(let j=0;j<16;j++)r(215-j*.5,147+j,14+j,1,j<5?'#58beb8':j<11?'#3997aa':'#358ca4');
  const routes=[[0,80,68,80,100,58,192,58,227,58,266,77,312,77,384,46],[67,80,67,113,106,138,178,138,206,121,261,121,294,155],[191,58,191,82,163,112,163,137],[310,78,310,106,274,136]];
  for(let p of routes)for(let [w,t] of [[4,'#748b58'],[3,'#fff0ac'],[2,'#d59c62']])path(p,w,t);
  for(let [x,y] of [[106,57],[203,121]]){b(x,y-5,30,11,'#985947');for(let j=1;j<29;j+=3)r(x+j,y-4,2,9,'#ffb770')}
  function tree(x,y){
   r(x-4,y,10,2,'#517b57');r(x-1,y-6,3,7,'#62403d');
   d(x,y-7,5,'#24595a');d(x,y-10,4,'#318463');d(x-1,y-11,3,'#72b857');r(x-2,y-14,3,2,'#c7e577')
  }
  for(let j=0;j<16;j++){
   let x=j*26,y=rand(16)-9;
   for(let k=0;k<33;k++){r(x-k,y+k,k*2+1,1,'#466973');r(x-k,y+k,k+1,1,'#698e79');if(k<8)r(x-k,y+k,k*2+1,1,'#e1e4be')}
  }
  for(let [x,y,w,h,n] of [[0,27,105,19,45],[230,24,150,15,49],[0,106,46,29,25],[326,101,57,20,19],[235,79,36,21,13],[71,57,17,14,5]])for(let j=0;j<n;j++)tree(x+rand(w),y+rand(h));
  function house(x,y,w,h,color,roof){
   r(x-1,y,w+6,3,'#4e745e');b(x,y-h,w,h,color);r(x+w-4,y-h+1,3,h-2,'#48274659');
   for(let i=3;i<w-3;i+=5)for(let j=5;j<h-3;j+=6){r(x+i,y-h+j,3,4,ink);r(x+i,y-h+j,2,3,rand(3)?'#ffcd72':'#6fcad4')}
   b(x-1,y-h-2,w+2,5,roof);r(x,y-h-1,w,1,foam);
   if(roof==='#bc5343')for(let j=0;j<6;j++){r(x+j,y-h-j,w-2*j,1,'#ac4341');r(x+j,y-h-j,w/2-j,1,'#f77d4e')}
  }
  for(let x of [44,61,79])house(x,x===61?64:70,17,x===61?21:15,'#ffe4a4','#bc5343');
  for(let j=0;j<5;j++)r(54,48+j*4,2,2,foam);
  for(let x of [157,199])house(x,49,28,21,'#c46448','#573a51');
  house(181,50,21,33,'#f39958','#bc5343');d(191,26,6,ink);d(191,26,5,foam);r(191,22,1,5,ink);r(191,26,4,1,ink);r(188,41,7,9,ink);
  d(311,53,19,'#578753');d(311,53,16,foam);d(311,53,14,'#5ebcbe');d(311,53,9,'#398f9e');
  for(let x of [281,290,332,340,348])tree(x,53+rand(12));
  r(310,44,2,10,foam);r(304,48,14,2,foam);
  for(let j=0;j<2;j++)for(let i=0;i<6;i++)house(97+15*i+j*4,136+j*15,14,15+rand(23),['#394975','#a54c61','#4c7396'][rand(3)],'#36365a');
  house(134,148,19,50,'#395780','#ffa154');r(141,84,4,13,ink);r(142,84,2,10,foam);d(143,84,2,'#f66966');
  for(let j=0;j<7;j++)r(263+j*7,151,6,17,'#dd8859');
  for(let j=0;j<33;j++)r(288-j*.16,118+j,9+j*.35,1,j%16<8?'#ef6150':foam);
  b(286,111,14,8,'#ffce58');r(285,109,16,3,ink);d(293,107,4,'#d74c4f');
  for(let [x,y] of [[32,190],[247,185],[355,162]]){r(x-8,y,17,2,foam);r(x-6,y+2,13,2,'#b85443');for(let j=0;j<13;j++)r(x,y-14+j,j*.65+1,1,foam);r(x-1,y-16,1,16,ink)}
 })
}
