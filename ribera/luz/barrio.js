'use strict';
// Cada variante comparte la cadencia y los puntos de apoyo de su fila original.
const vecinos=[
 ['Iris',0,'b14a4f','286673','pin',-105,112,112,'Dejé mi partitura en la taquilla de la izquierda.'],
 ['Leo',3,'805235','276677','cap',128,44,74,'Busca la clave del festival en las taquillas.'],
 ['Noa',1,'24496b','b04a58','phones',-1525,39,95,'Prueba la canasta. Tira cuando la marca esté en el centro.'],
 ['Enzo',3,'a04830','683656','glasses',-1180,-293,85,'Las luces de la plaza se encienden al terminar la ruta.'],
 ['Vera',2,'79446a','489281','pin',-1360,-64,74,'Los melocotones del puesto de Momo son de mi huerto.'],
 ['Kai',3,'256775','8a4133','phones',1180,38,95,'El embarcadero está al este, junto al farol.'],
 ['Sora',0,'6959a0','49619d','cap',1710,-268,94,'La boya se hunde justo cuando pica una carpa.'],
 ['Teo',3,'735788','4473a2','glasses',32,-399,116,'Sube por el callejón del instituto para llegar a Libros.'],
 ['Alba',1,'ab553a','357552','pin',-200,48,90,'El festival empieza en la taquilla del aula. Entra por el reloj.']
];
function traje(base,[name,id,hair,coat,style]){
 const im=document.createElement('canvas');im.width=864;im.height=240;
 const c=im.getContext('2d');c.drawImage(base,0,id*240,864,240,0,0,864,240);
 const pic=c.getImageData(0,0,864,240),d=pic.data;
 for(let i=0;i<d.length;i+=4){
  const y=Math.floor(i/3456)%80,l=d[i]*.32+d[i+1]*.53+d[i+2]*.15;
  if(!d[i+3]||l<27||y>49)continue;
  if(y>=19&&y<=31&&d[i]>d[i+1]*1.17&&d[i+1]>70&&d[i+2]<d[i+1])continue;
  if(y>=31&&(d[i]>200&&d[i+1]<200||y>46&&d[i]>178))continue;
  const tone=y<31?hair:coat,v=l/(y<31?[147,104,57,58][id]:[120,80,209,64][id]);
  for(let j=0;j<3;j++)d[i+j]=Math.min(255,parseInt(tone.slice(2*j,2*j+2),16)*Math.min(1.45,v)+Math.max(0,v-1.25)*41);
 }
 c.putImageData(pic,0,0);
 for(let row=0;row<3;row++)for(let f=0;f<18;f++){
  let x=48*f,y=80*row;let top=0;
  outer:for(let j=0;j<22;j++)for(let a=7;a<41;a++)if(d[((y+j)*864+x+a)*4+3]){top=j;break outer}
  y+=top;
  const r=(u,v,w,h,col='#160f20')=>{c.fillStyle=col;c.fillRect(x+u,y+v,w,h)};
  if(style==='cap'){
   for(let j=0;j<9;j++){let w=[5,7,8,9,10,10,11,11,11][j];r(24-w,j,2*w,1);r(25-w,j,2*w-2,1,j<4?'#da684d':'#9c3c4e')}
   r(row===1?22:14,9,row===1?19:20,2);r(23,3,4,4,'#ffe7a4');r(25,4,2,2,'#9b3641')
  }else if(style==='phones'){
   for(let u of row===1?[21]:[12,32]){r(u,10,5,9);r(u+1,11,3,6,'#4286bc');r(u+1,13,3,2,'#88ffff')}
   if(row===1)r(22,0,2,12,'#273148')
  }else if(style==='pin'){
   let u=row===1?20:16;r(u,6,2,6,'#fff0a3');r(u-2,8,6,2,'#ffb452');r(u,8,2,2,'#fffad3')
  }else if(row!==2){
   for(let u of row?[29]:[17,25]){r(u,13,7,1);r(u,14,1,4);r(u+6,14,1,4);r(u+1,18,5,1);r(u+1,14,2,1,'#ffefdf')}
   r(row?23:23,14,row?6:3,1)
  }
 }
 return im
}
const record={stage:0,carp:0,baskets:0,notes:false};
try{Object.assign(record,JSON.parse(localStorage.getItem('riberaFestival')))}catch{}
function save(){try{localStorage.setItem('riberaFestival',JSON.stringify(record))}catch{}}
const pasos=['Instituto · Abre las taquillas del aula','Mercado · Enciende el farol oeste','Parque · Enciende el farol de la fuente','Lago · Enciende el farol del muelle','Festival encendido · Mira el cielo'];
function zonas(put){
 for(let x of [-1830,-1555,-1040,1144,1386,1788])put(x,79,'lamp','Farola');
 for(let x of [-1650,-1123,1204,1806])put(x,-330,'lamp','Farola');
 for(let x of [-1805,-1725,-1440,-1080,1100,1255,1744,1808])put(x,-225,'tree');
 for(let x of [-1700,-1280,-1080,1170,1680,1780])put(x,67,'tree');
 for(let x of [-1460,-1330,-1200])put(x,-146,'stand',x===-1460?'Yuzu':x===-1200?'Soba':'Momo');
 put(-1635,-142,'hoop','Lanzar');put(1470,-181,'rod','Pescar');
 put(-1130,-63,'light','Farol',1);put(831,-35,'light','Farol',2);put(1540,-185,'light','Farol',3);
 for(let x of [-1790,1210,1710])put(x,12,'bench','Sentarse');
}
function decor(c,r,rand){
 r(-1872,-305,900,352,'#47304a');
 for(let y=-302;y<42;y+=13)for(let x=-1870;x< -980;x+=25)r(x+y%2*12,y,24,12,rand(3)?'#69404e':'#553648')
 r(-1760,-176,241,207,'#d58b7a');r(-1757,-173,235,201,'#42627a');r(-1698,-173,126,97,'#edb08b');r(-1695,-173,120,94,'#9c4e51');
 for(let a=0;a<6.3;a+=.02)r(-1635+46*Math.cos(a),-76+44*Math.sin(a),3,3,'#ffd397')
 r(1296,-310,362,327,'#957171');r(1300,-306,354,319,'#112947');
 for(let i=0;i<860;i++){let x=1300+rand(331),y=rand(310)-304;r(x,y,rand(23)+2,rand(3)+1,['#214869','#194364','#356b83','#245575'][rand(4)])}
 for(let i=0;i<105;i++)r(1530+rand(30),rand(190)-183,rand(17)+2,2,'#c89471');
 for(let y=-218;y<20;y+=13){r(1420,y,150,13,'#311f37');r(1421,y,148,11,rand(2)?'#945451':'#ab6551');r(1421,y,148,1,'#e28e66');for(let x of [1427,1560])r(x,y+5,3,2,'#352844')}
 for(let y=-195;y<=30;y+=24)for(let x=645;x<1295;x+=22)if(Math.abs(y+26)<23||Math.abs(x-795)<24||Math.abs(y+130)<22)r(x,y,21,23,'#615068')
}
