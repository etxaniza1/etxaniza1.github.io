/* Original pixel sprites, transparent individual assets. */
const ExtraArt=(()=>{
 const defs={},cache=new Map();
 function add(id,label,category,w,h,depth,paint){defs[id]={label,category,w,h,depth,paint}}
 const wood=['#3c2a29','#67422f','#9a633c','#c68c51','#e8bd7c'],cream=['#3e4144','#687579','#9faaa3','#d6d6c3','#f4e8d0'],green=['#293e3b','#45625b','#65877a','#94b0a0','#d3debd'];
 function pen(c){return (x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))}}
 function cabinet(r,w,h,p,drawers=2){r(3,h-9,w-6,7,p[0]);r(5,h-5,4,5,p[1]);r(w-9,h-5,4,5,p[0]);r(2,7,w-4,h-15,p[0]);r(4,8,w-8,h-17,p[2]);r(w-8,9,4,h-18,p[1]);for(let i=0;i<drawers;i++){let y=12+i*Math.floor((h-24)/drawers),dh=Math.floor((h-24)/drawers);r(6,y,w-15,dh-2,p[1]);r(7,y+1,w-17,dh-4,p[2]);r(8,y+2,w-19,1,p[3]);r(w/2-5,y+dh/2,8,2,p[4])}r(1,2,w-2,9,p[0]);r(3,1,w-6,7,p[3]);r(4,2,w-8,2,p[4]);r(3,8,w-6,2,p[1]);}
 add('dresser','Cómoda','Dormitorio',70,55,26,(r)=>cabinet(r,70,55,wood,3));
 add('whiteCabinet','Cómoda clara','Dormitorio',63,54,24,r=>cabinet(r,63,54,cream,3));
 add('kitchenIsland','Isla de cocina','Cocina',94,58,43,r=>{cabinet(r,94,58,green,2);r(1,0,92,14,wood[0]);r(3,1,88,10,wood[3]);r(4,2,86,2,wood[4]);r(3,11,88,2,wood[1]);r(56,4,18,5,'#e1c4a0');r(63,2,4,5,'#9b6041')});
 add('washer','Lavadora','Baño',53,63,27,r=>{cabinet(r,53,63,cream,1);r(5,15,42,38,'#59696e');r(9,18,34,32,'#d3d9d3');r(13,21,26,26,'#344e5b');r(17,25,18,18,'#587c85');r(18,26,12,4,'#a4c5c6');r(9,8,21,5,'#777e78');r(35,8,8,5,'#435c62')});
 add('shower','Ducha','Baño',67,92,48,r=>{r(5,66,59,25,'#4e686b');r(7,66,55,18,'#bdcec7');r(12,69,44,11,'#8eaaa8');r(4,1,4,69,'#657a77');r(59,1,4,74,'#466368');r(7,2,52,4,'#c7ddd4');r(8,6,50,59,'#90c3c344');r(31,6,2,59,'#bad7d5');r(12,9,6,48,'#d9ecea55');r(38,32,12,3,'#f1e4c9');r(44,11,3,18,'#6a7771');r(37,10,15,3,'#b3bdb3');r(39,13,11,2,'#859d9e')});
 add('basket','Cesta de ropa','Baño',36,34,23,r=>{r(3,5,30,26,wood[0]);r(5,8,26,22,wood[2]);for(let y=10;y<29;y+=4){r(6,y,24,1,wood[3]);for(let x=6;x<30;x+=6)r(x+(y%3),y,2,3,wood[1])}r(3,4,30,7,wood[1]);r(6,5,24,4,'#c6c3b6');r(8,1,13,5,'#91a8af');r(20,2,10,4,'#d7b4a1')});
 add('floorLamp','Lámpara de pie','Decoración',31,83,15,r=>{r(3,76,25,5,wood[0]);r(6,74,19,3,wood[2]);r(14,29,4,48,'#795b43');r(15,29,1,47,'#d8ae6d');r(7,4,17,5,'#7f5e49');r(4,9,23,19,'#9d744e');r(2,13,27,17,'#e9c88d');r(5,14,21,13,'#f2dfac');r(8,14,4,13,'#fff0c8');r(2,28,27,3,'#906243')});
 add('cactus','Cactus','Decoración',30,43,17,r=>{r(11,2,9,26,'#314e42');r(13,3,5,23,'#769c61');r(4,10,7,14,'#496e4e');r(6,11,3,10,'#86a766');r(19,15,7,10,'#4d7651');r(3,27,24,6,wood[0]);r(5,28,20,4,'#d09a68');r(7,32,16,10,'#a26348');r(8,33,3,7,'#db9570');r(20,33,3,7,'#7f493b')});
 add('benchWood','Banco de madera','Salón',76,40,27,r=>{r(4,25,6,15,wood[0]);r(66,25,6,15,wood[0]);r(2,4,72,16,wood[0]);r(4,5,68,6,wood[3]);r(4,13,68,5,wood[2]);r(2,18,72,10,wood[0]);r(4,18,68,6,wood[3]);r(4,25,68,2,wood[1])});
 add('sideboard','Aparador','Salón',95,54,27,r=>{cabinet(r,95,54,wood,2);r(46,12,3,30,wood[0]);r(14,22,5,2,wood[4]);r(67,22,5,2,wood[4])});
 add('shoeBench','Banco de entrada','Entrada',65,40,25,r=>{cabinet(r,65,40,wood,1);r(4,1,57,9,'#667b73');r(5,2,55,3,'#a8b8a0');r(13,22,13,8,'#393337');r(32,22,13,8,'#7a5742');r(15,23,8,1,'#c6b5a0')});
 add('storageBox','Caja de almacenaje','Decoración',36,30,24,r=>{r(3,6,30,23,wood[0]);r(5,8,26,19,wood[2]);r(6,9,24,3,wood[4]);r(5,22,26,3,wood[1]);r(2,2,32,9,wood[3]);r(2,9,32,2,wood[0]);r(14,14,8,3,wood[0])});
 add('workbench','Mesa de trabajo','Estudio',90,62,37,r=>{r(4,30,7,31,wood[0]);r(79,30,7,31,wood[0]);r(7,43,76,5,wood[1]);r(1,22,88,13,wood[0]);r(3,18,84,11,wood[3]);r(4,19,82,2,wood[4]);r(12,10,26,13,'#646e67');r(14,11,22,9,'#b9c9b0');r(51,11,23,11,'#e2cb9c');r(56,13,12,1,'#88765c');r(76,4,6,18,'#824f35')});
 add('stool','Taburete','Cocina',32,35,17,r=>{r(5,14,4,20,wood[0]);r(23,14,4,20,wood[0]);r(9,27,14,3,wood[1]);r(2,5,28,11,wood[0]);r(4,3,24,10,wood[3]);r(6,4,20,2,wood[4]);r(4,13,24,2,wood[1])});
 add('microwave','Microondas','Cocina',49,33,18,r=>{r(2,3,45,28,'#394346');r(4,4,41,24,'#c2c7bd');r(6,6,29,20,'#253f48');r(8,8,25,16,'#547079');r(9,9,12,2,'#9fb5b8');r(38,8,5,5,'#3f554e');r(38,17,5,5,'#71867b');r(5,27,39,2,'#717b76')});
 add('ottoman','Puf','Salón',37,30,25,r=>{r(4,8,29,20,'#4b353a');r(2,10,33,14,'#80534f');r(4,5,29,15,'#af7867');r(7,3,23,11,'#d79f87');r(8,5,21,2,'#e6b7a1');r(5,19,27,3,'#80534f');r(17,8,3,2,'#9c6658')});
 function stair(down,style='wood'){const id='stair:'+down+style;if(cache.has(id))return cache.get(id);const c=document.createElement('canvas');c.width=64;c.height=76;const r=pen(c.getContext('2d'));let p=style==='stone'?cream:style==='modern'?green:wood;
 const g=c.getContext('2d');const poly=(pts,col)=>{g.fillStyle=col;g.beginPath();for(let i=0;i<pts.length;i++)i?g.lineTo(...pts[i]):g.moveTo(...pts[i]);g.closePath();g.fill()};
 const shade=(col,n)=>'#'+[1,3,5].map(i=>Math.max(0,Math.min(255,parseInt(col.slice(i,i+2),16)+n)).toString(16).padStart(2,'0')).join('');
 if(down){r(2,2,60,72,p[0]);r(5,5,54,66,'#191d23');poly([[7,7],[57,7],[53,67],[11,67]],'#29292b');for(let i=0;i<7;i++){let y=12+i*8,light=-45+i*6;r(9,y,46,5,shade(p[2],light));r(10,y,44,1,shade(p[3],light));r(9,y+5,46,3,shade(p[1],light-15));r(13+(i*7)%28,y+3,10,1,shade(p[2],light-10))}r(1,1,62,5,p[3]);r(1,6,6,64,p[2]);r(2,7,2,60,p[4]);r(57,6,6,64,p[1]);r(1,70,62,5,p[3]);r(3,70,58,1,p[4]);}
 else{
 poly([[4,5],[58,5],[62,69],[2,69]],p[0]);
 r(9,4,46,8,p[2]);r(10,4,44,2,p[4]);r(10,9,44,2,p[1]);
 for(let i=0;i<7;i++){let y=12+i*8,light=-17+i*3;const l=8-Math.floor(i/4),w=48+2*Math.floor(i/4);r(l,y,w,5,shade(p[3],light));r(l+1,y,w-2,1,shade(p[4],light));r(l,y+5,w,3,shade(p[1],light));r(l+4+(i*11)%24,y+3,13,1,shade(p[2],light));r(l+2,y+7,w-4,1,p[0]);}
 poly([[1,7],[8,8],[7,65],[1,74]],p[1]);poly([[56,8],[62,7],[63,74],[57,65]],p[0]);
 r(2,7,3,61,p[3]);r(58,7,3,61,p[2]);r(1,5,7,10,p[0]);r(2,5,5,3,p[4]);r(56,5,7,10,p[0]);r(57,5,5,3,p[3]);
 for(const x of [1,56]){r(x,58,7,16,p[0]);r(x+1,60,5,12,p[2]);r(x,58,7,4,p[3]);r(x+1,58,5,1,p[4]);}
 r(8,68,48,4,p[1]);r(9,68,46,1,p[3]);
 }
 cache.set(id,c);return c}
 function image(id){if(cache.has(id))return cache.get(id);const d=defs[id];if(!d)return null;const c=document.createElement('canvas');c.width=d.w;c.height=d.h;d.paint(pen(c.getContext('2d')));cache.set(id,c);return c}
 return {defs,image,stair};
})();
