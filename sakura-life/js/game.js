'use strict';
// Sakura Life - original pixel art world, rendered in a fixed-resolution canvas.
const $=id=>document.getElementById(id), cv=$('view'), screen=cv.getContext('2d',{alpha:false});
const W=640,H=360,WW=1184,WH=864;let g=screen;
const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))};
function poly(points,c){g.fillStyle=c;g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(Math.round(x),Math.round(y)):g.moveTo(Math.round(x),Math.round(y)));g.closePath();g.fill()}
function ellipse(x,y,rx,ry,c){g.fillStyle=c;g.beginPath();g.ellipse(Math.round(x),Math.round(y),rx,ry,0,0,Math.PI*2);g.fill()}
function line(x,y,x2,y2,c,w=1){g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(x+.5,y+.5);g.lineTo(x2+.5,y2+.5);g.stroke()}
function label(s,x,y,c='#f5e1ae',size=8,align='center'){g.font='bold '+size+'px monospace';g.textAlign=align;g.fillStyle=c;g.fillText(s,x,y)}
function rnd(seed){return()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}}
const shade=(hex,n)=>'#'+hex.slice(1).match(/../g).map(v=>Math.max(0,Math.min(255,parseInt(v,16)+n)).toString(16).padStart(2,'0')).join('');
const ground=document.createElement('canvas');ground.width=WW;ground.height=WH;const objects=[],solids=[],places=[];
const add=(x,y,draw,solid)=>{objects.push({x,y,draw});if(solid)solids.push(solid)};
function sidewalk(x,y,w,h,kind=0){
 rect(x,y,w,h,'#7f796a');rect(x+2,y+2,w-4,h-4,kind?'#beb29a':'#b8ab96');
 for(let yy=y+3;yy<y+h-2;yy+=12){for(let xx=x+3;xx<x+w-3;xx+=24){const offset=((yy-y)/12|0)%2*12;let tx=xx+offset;if(tx>=x+w-3)continue;
 rect(tx,yy,Math.min(23,x+w-tx-3),10,((tx*7+yy*3)%29<12)?'#c7b9a2':'#b6aa95');rect(tx,yy,Math.min(23,x+w-tx-3),1,'#d0c3aa');}}
 rect(x,y+h-3,w,2,'#ded1b6');rect(x,y+h-1,w,1,'#766f63');
}
function grass(x,y,w,h,seed){let r=rnd(seed);rect(x,y,w,h,'#76894a');for(let i=0;i<w*h/42;i++){let px=x+r()*w,py=y+r()*h;rect(px,py,2+r()*4,1+r()*2,['#809752','#6a7e44','#8d9d59','#9ba765'][r()*4|0]);}}
function road(x,y,w,h,horizontal){rect(x,y,w,h,'#777c7d');let r=rnd(x+y+84);for(let i=0;i<w*h/115;i++){rect(x+r()*w,y+r()*h,2+r()*7,1,['#818587','#6f7578','#898a85'][r()*3|0])}
 if(horizontal){rect(x,y+3,w,1,'#979994');rect(x,y+h-4,w,1,'#969895');for(let i=x+10;i<x+w;i+=34)rect(i,y+h/2-1,18,2,'#d8c8a4')}
 else{rect(x+3,y,1,h,'#a1a39b');rect(x+w-4,y,1,h,'#a1a39b');for(let i=y+8;i<y+h;i+=29)rect(x+w/2-1,i,2,15,'#d8c8a4')}
}
function crosswalk(x,y,horizontal){for(let i=0;i<7;i++){if(horizontal)rect(x+i*7,y,4,36,'#e2d9be');else rect(x,y+i*7,36,4,'#e2d9be')}}
function build(x,y,w,h,type,wall,roof,name,id){
 const base=y+h; const rr=rnd(x*31+y*11); const bricks=[];for(let i=0;i<w*h/45;i++)bricks.push([rr()*w,rr()*h,rr()]);
 add(x,base,()=>{
 // shadow, side brick plane, front facade and stone foundation
 poly([[x+5,base],[x+w+12,base],[x+w+27,base+12],[x+19,base+12]],'#666d62');
 poly([[x+w,y-31],[x+w+13,y-39],[x+w+13,base-8],[x+w,base]],shade(wall,-39));
 rect(x-1,y-1,w+2,h+2,'#514c43');rect(x,y,w,h,wall);
 bricks.forEach(([bx,by,r])=>{if(by>4&&by<h-5)rect(x+bx,y+by,Math.min(5+(r*7|0),w-bx),1,shade(wall,r<.5?-13:12))});
 for(let yy=y+10;yy<base-4;yy+=10){rect(x,yy,w,1,shade(wall,-14));for(let xx=x+((yy-y)%20?4:0);xx<x+w;xx+=16)rect(xx,yy-7,1,7,shade(wall,-12))}
 rect(x,base-5,w,5,shade(wall,-31));rect(x,base-6,w,1,shade(wall,23));
 // elevated rooftop, lip and terrace equipment
 poly([[x-4,y],[x+9,y-38],[x+w+12,y-38],[x+w+4,y]],'#484f48');
 poly([[x-1,y-5],[x+11,y-34],[x+w+9,y-34],[x+w+1,y-5]],roof);
 for(let k=0;k<5;k++)line(x+5+k*2,y-9-k*5,x+w+3+k,y-9-k*5,shade(roof,k%2?-14:12));
 rect(x-4,y-4,w+9,5,shade(roof,-25));rect(x-4,y-5,w+9,1,shade(roof,32));rect(x-2,y+1,w+4,3,'#554c45');if(type==='school'){rect(x+w/2-24,y-37,48,29,'#82675c');rect(x+w/2-24,y-40,48,4,'#d7c5a5');rect(x+w/2-15,y-33,30,18,'#e1caa4');label('2B',x+w/2,y-20,'#5b6358',12);}
 if(type==='home'){poly([[x-4,y-8],[x+w/2,y-46],[x+w+12,y-8]],shade(roof,14));poly([[x+w/2,y-46],[x+w+12,y-8],[x+w/2,y-15]],shade(roof,-15));for(let j=0;j<4;j++)line(x+8+j*10,y-12-j*7,x+w-5-j*7,y-12-j*7,shade(roof,-12));rect(x+13,y-43,9,21,'#8e7261');rect(x+11,y-44,13,3,'#554d43')} if(w>75&&type!=='home'){let ax=x+w-35;rect(ax,y-30,20,13,'#595954');rect(ax+1,y-33,19,4,'#a4a194');rect(ax+2,y-29,16,10,'#c7c0ae');for(let i=0;i<5;i++)rect(ax+4,y-28+i*2,11,1,'#8a8b82');rect(ax+20,y-29,3,13,'#717466');}
 // upper windows, lintels and ledges
 let rows=type==='school'?2:Math.max(1,Math.floor((h-24)/28));let win=Math.max(2,Math.floor(w/25));
 for(let row=0;row<rows;row++){for(let j=0;j<win;j++){let wx=x+7+j*(w-14)/win,wy=y+8+row*23;windowArt(wx,wy,Math.min(18,(w-15)/win-4),15,wall,(j+row)%3===0)}}
 if(id==='cafe'||id==='book'){let by=y+29;rect(x+5,by,w-10,3,'#cfbda2');rect(x+4,by-9,w-8,2,'#556961');for(let z=x+5;z<x+w-5;z+=7)rect(z,by-8,1,9,'#556961');rect(x+8,by-4,17,5,'#8d6e50');for(let z=0;z<5;z++){rect(x+9+z*3,by-8,3,4,'#6d8d59');rect(x+10+z*3,by-9,2,2,'#d0a19d')}}
 if(type==='shop'){
 let sy=base-34;rect(x+3,sy-2,w-6,32,shade(wall,-35));rect(x+5,sy,w-10,32,'#695443');let dw=17;
 for(let j=0;j<2;j++){let wx=x+8+j*(w-23)/2;let sw=(w-33)/2;rect(wx,sy+6,sw,20,'#343f3b');rect(wx+2,sy+8,sw-4,16,'#92a7a1');rect(wx+3,sy+15,sw-6,8,'#d7b681');for(let k=0;k<sw-8;k+=6){rect(wx+4+k,sy+16,4,6,['#f2d5a0','#b57559','#82956c'][k%3]);}
 line(wx+2,sy+16,wx+12,sy+9,'#d9e1d3',1);rect(wx,sy+24,sw,1,'#d7c09a');}
 let dx=x+w/2-7;door(dx,base-24,15,24);
 rect(x+1,sy-4,w-2,8,'#4c443c');rect(x+3,sy-6,w-6,7,shade(roof,30));label(name,x+w/2,sy,'#fff0c8',7);
 for(let i=0;i<w-4;i+=8){let c=i%16===0?shade(roof,45):'#d9c7a6';poly([[x+2+i,sy+2],[x+10+i,sy+2],[x+12+i,sy+8],[x+4+i,sy+8]],c);rect(x+4+i,sy+8,8,2,shade(c,-25))}
 }else{
 let dx=x+w/2-10;door(dx,base-30,21,30);rect(dx-3,base-2,27,3,'#a99477');rect(dx-5,base+1,31,2,'#c6b59b');
 if(name){rect(dx-12,base-39,45,9,'#3e5048');rect(dx-11,base-38,43,7,'#667b65');label(name,x+w/2,base-31,'#fff0cf',7)}
 for(let j=0;j<2;j++)windowArt(x+9+j*(w-31),base-25,17,16,wall,false);
 }
 },{x:x-2,y:y-12,w:w+15,h:h+13});
 if(id)places.push({id,name,x:x+w/2,y:base+8});
}
function windowArt(x,y,w,h,wall,lit){rect(x-2,y-2,w+4,h+5,shade(wall,-34));rect(x-1,y-1,w+2,h+2,'#d7c8ad');rect(x,y,w,h,'#485c5d');rect(x+1,y+1,w-2,h-2,lit?'#bdb99b':'#8fa6a5');poly([[x+1,y+1],[x+w-2,y+1],[x+1,y+h-2]],lit?'#e1d8b7':'#bdcfca');rect(x+Math.floor(w/2),y,1,h,'#e4d7b8');rect(x,y+h/2,w,1,'#575d53');rect(x-2,y+h+1,w+4,2,'#eee0bd')}
function door(x,y,w,h){rect(x-2,y-2,w+4,h+2,'#393e36');rect(x,y,w,h,'#926448');rect(x+2,y+2,w-4,h-4,'#c19365');rect(x+3,y+3,w-6,h/2,'#455d5e');rect(x+4,y+4,w-8,h/2-2,'#9fb5ae');line(x+4,y+10,x+w-5,y+4,'#d8e0cd');rect(x+3,y+h-7,w-6,5,'#a77750');rect(x+w-4,y+h/2+2,2,2,'#ebd69f')}
function tree(x,y,seed,flower=false){let r=rnd(seed),clusters=[];for(let i=0;i<70;i++){let a=r()*Math.PI*2,rad=Math.sqrt(r())*20;clusters.push([Math.cos(a)*rad,Math.sin(a)*rad*.74,3+r()*5,r()])}clusters.sort((a,b)=>a[1]-b[1]);add(x,y,()=>{
 ellipse(x+4,y+2,19,6,'#526658');rect(x-3,y-28,7,28,'#65503a');rect(x-2,y-27,3,26,'#93734d');poly([[x,y-8],[x-8,y+1],[x+6,y+1]],'#6b523b');line(x,y-16,x-12,y-31,'#765c3f',3);line(x,y-19,x+11,y-32,'#765c3f',3);
 const pal=flower?['#6f6354','#ac747c','#cd9294','#e3b0aa','#efd0b2']:['#375c42','#477449','#658c4f','#83a45b','#a1b76a'];ellipse(x,y-30,24,19,pal[0]);clusters.forEach(([dx,dy,s,v])=>{let px=x+dx,py=y-32+dy;let i=Math.min(4,Math.max(0,Math.floor(v*4+(dy<0?1:0))));rect(px-s/2,py-s/2,s,s,pal[i]);rect(px-s/2+1,py-s/2-1,s-2,2,pal[Math.min(i+1,4)]);});}, {x:x-6,y:y-7,w:12,h:9})}
function planter(x,y,w=30){add(x,y,()=>{rect(x,y-9,w,11,'#645440');rect(x+1,y-11,w-2,4,'#bc9870');rect(x+2,y-9,w-4,6,'#856748');for(let i=3;i<w-2;i+=5){rect(x+i,y-15,4,7,'#4c7944');rect(x+i-1,y-16,3,3,['#e2b67d','#c37985','#e1b5b2'][i%3]);rect(x+i,y-6,1,5,'#b38962')}}, {x,y:y-10,w,h:12})}
function lamp(x,y){add(x,y,()=>{ellipse(x+3,y+1,7,2,'#777b68');rect(x-3,y-2,7,3,'#536161');rect(x-1,y-24,3,23,'#394e53');rect(x,y-24,1,20,'#9bac9e');rect(x-4,y-33,9,10,'#364b52');rect(x-2,y-32,5,7,'#fff0bc');rect(x-5,y-34,11,2,'#6b8586');poly([[x-5,y-34],[x,y-39],[x+6,y-34]],'#435e64');rect(x-1,y-40,3,2,'#8ca2a0')},{x:x-3,y:y-3,w:6,h:5})}
function bench(x,y){add(x,y,()=>{ellipse(x+5,y+1,20,4,'#70775e');rect(x,y-11,32,7,'#514f42');rect(x+1,y-10,30,2,'#ba9366');rect(x+1,y-7,30,2,'#ccaa7b');rect(x,y-3,32,4,'#8e6e4f');rect(x+1,y-3,30,1,'#d3b287');rect(x+2,y+1,3,4,'#425653');rect(x+27,y+1,3,4,'#425653');rect(x,y-8,2,8,'#536960');rect(x+30,y-8,2,8,'#536960')},{x,y:y-10,w:32,h:14})}
function umbrella(x,y,c){add(x,y,()=>{ellipse(x+2,y+3,18,5,'#79765e');rect(x-12,y-5,24,6,'#815f45');rect(x-11,y-4,22,2,'#c7a176');rect(x-1,y-23,2,24,'#696756');ellipse(x,y-25,17,10,'#786951');ellipse(x,y-26,16,9,c);poly([[x,y-35],[x-9,y-19],[x-16,y-26]],'#f6e5c4');poly([[x,y-35],[x+9,y-19],[x+16,y-26]],'#f6e5c4');rect(x-1,y-36,3,2,'#edc789')},{x:x-12,y:y-6,w:24,h:9})}
function createWorld(){
 g=ground.getContext('2d');g.imageSmoothingEnabled=false;grass(0,0,WW,WH,17);
 // intersection and continuous walkable streets
 sidewalk(0,0,WW,277);sidewalk(0,363,WW,252);sidewalk(0,701,WW,163);
 road(0,277,WW,86,true);road(0,615,WW,86,true);road(522,0,84,WH,false);
 // intersections over markings
 rect(522,277,84,86,'#777c7d');rect(522,615,84,86,'#777c7d');
 crosswalk(465,299,true);crosswalk(620,299,true);crosswalk(546,224,false);crosswalk(546,372,false);
 crosswalk(465,638,true);crosswalk(620,638,true);
 sidewalk(0,228,522,49);sidewalk(606,228,578,49);sidewalk(0,363,522,44);sidewalk(606,363,578,44);
 // north block: residences and a compact shopping street
 build(18,103,112,105,'home','#bd9075','#738475','CASA','home');
 build(149,103,105,105,'shop','#b98b68','#a1765d','PAN & MIEL','bakery');
 build(270,87,104,121,'shop','#a99476','#607a70','CAFÉ ROBLE','cafe');
 build(390,85,114,123,'shop','#a96760','#786b77','LIBRERÍA','book');
 build(633,79,201,129,'school','#a9645b','#667b71','INSTITUTO','school');
 build(856,102,135,106,'shop','#b8a489','#777d62','MERCADO','market');build(1012,98,145,110,'home','#b09176','#7b7470','RESIDENCIA');
 // courtyards, lawns, playground and apartments
 grass(18,423,294,173,92);sidewalk(36,442,254,26,1);sidewalk(139,432,27,159,1);rect(80,492,108,66,'#677f70');rect(82,494,104,62,'#9ba577');rect(88,500,92,50,'#657c63');rect(90,502,88,46,'#819d73');rect(133,502,1,46,'#ded5b4');ellipse(134,525,13,13,'#d1ceaa');ellipse(134,525,12,12,'#819d73');rect(90,517,12,16,'#ded5b4');rect(92,519,10,12,'#819d73');
 places.push({id:'park',name:'Parque',x:151,y:472});
 build(336,469,165,113,'home','#bb8b6a','#7f6d69','TALLER','workshop');
 build(634,476,136,104,'shop','#c0a184','#a67f68','FLORERÍA','flowers');build(789,464,170,116,'shop','#a77c70','#6f8278','ARCADE','arcade');build(979,464,180,116,'home','#b5a68b','#737573','VIVIENDAS');
 build(30,772,195,79,'shop','#b08a6b','#637f76','ESTACIÓN','station');build(248,773,245,80,'home','#ad7766','#78675d','CENTRO');build(633,772,261,80,'home','#c0a187','#778070','BIBLIOTECA');build(923,772,235,80,'home','#a58d76','#6b7b76','DEPORTES');
 // street furnishings; deliberately placed to preserve walking lanes
 [[29,253],[236,257],[385,252],[491,255],[644,253],[817,255],[952,252],[1146,255],[36,388],[260,389],[495,389],[650,389],[990,389],[1140,389],[40,594],[292,593],[642,598],[942,597],[1141,598]].forEach(([x,y])=>lamp(x,y));
 [[65,238,11,true],[249,233,12,false],[474,238,13,false],[615,241,14,true],[846,238,15,false],[1092,239,16,true],[82,410,17,false],[300,410,18,true],[440,406,19,false],[680,410,20,false],[1080,410,21,true],[35,475,22,false],[273,477,23,false],[42,572,24,true],[272,573,25,false],[198,446,26,true],[114,581,27,false],[622,599,28,false],[963,599,29,true],[1117,599,30,false]].forEach(a=>tree(...a));
 [[102,245,30],[302,242,28],[433,242,28],[730,241,36],[896,243,29],[1025,241,30],[310,416,30],[678,590,34],[1006,591,34]].forEach(a=>planter(...a));
 [[138,246],[745,243],[182,424],[208,580],[18,538],[720,593],[1076,590]].forEach(a=>bench(...a));umbrella(347,245,'#ce9f61');umbrella(992,250,'#759a84');
 // bollards and curb drains
 for(let x=14;x<WW;x+=61){if(x>500&&x<627)continue;rect(x,273,5,2,'#5e6057');rect(x+1,270,3,4,'#485a58');rect(x,269,5,1,'#b6bdad');rect(x,364,7,2,'#666960')}
 g=screen;
}
createWorld();
const colors=['#446f80','#ad6c63','#657b46','#876b99','#c39b57','#424e56'];
const player={x:365,y:267,name:'Alex',shirt:colors[0],skin:'#e0b189',hair:'#48392f',dir:'down',walk:false};
let started=false,paused=false,dialogue=null,minute=460,day=1,energy=100,money=25,quest=0,scene='city',camX=0,camY=0,last=0,saveTimer=0,toastTimer=0,selected=0;
const keys=new Set();
function person(p,t){let x=Math.round(p.x),y=Math.round(p.y),b=p.walk?Math.floor(t*9)%4:0,step=b===1?2:b===3?-2:0,dir=p.dir||'down',c=p.shirt,skin=p.skin,hair=p.hair;
 ellipse(x,y,7,3,'#544f4a66');let side=dir==='left'||dir==='right';
 // shoes and shaded trouser legs
 rect(x-5,y-8+step,4,7,'#313b40');rect(x+1,y-8-step,4,7,'#3f5055');rect(x-6,y-2+step,5,2,'#242a2c');rect(x+1,y-2-step,5,2,'#242a2c');rect(x-5,y-7+step,1,4,'#748080');
 // body and sleeves
 rect(x-6,y-18,12,11,'#303a3b');rect(x-5,y-18,10,9,c);rect(x-4,y-17,3,7,shade(c,24));rect(x+3,y-17,2,7,shade(c,-25));
 rect(x-8,y-17,3,7,c);rect(x+5,y-17,3,7,shade(c,-19));rect(x-8,y-11+(step/2),3,3,skin);rect(x+5,y-11-(step/2),3,3,shade(skin,-13));
 if(p.bag||p===player){if(dir==='up'){rect(x-5,y-18,10,9,'#80604d');rect(x-4,y-17,8,7,'#b19167');rect(x-3,y-14,6,3,'#8e6e52')}else{rect(x-5,y-17,1,7,'#b9a17d');rect(x+3,y-17,1,7,'#b9a17d');}}
 // head, hair and individual pixels
 rect(x-6,y-29,12,11,'#42362e');rect(x-5,y-28,10,10,skin);rect(x-6,y-29,12,5,hair);rect(x-5,y-30,10,2,hair);rect(x-4,y-30,5,1,shade(hair,32));rect(x-5,y-26,2,5,hair);rect(x+4,y-26,2,5,hair);rect(x-3,y-25,3,2,hair);
 if(dir==='up'){rect(x-5,y-26,10,8,hair);rect(x-4,y-26,5,2,shade(hair,24));rect(x+3,y-23,2,4,shade(hair,-14))}
 else if(side){let s=dir==='right'?1:-1;rect(x+s*3-1,y-23,2,2,'#302b28');rect(x+s*5-1,y-22,2,2,skin);rect(x-s*4-1,y-24,3,5,hair)}
 else{rect(x-3,y-23,1,2,'#32302b');rect(x+2,y-23,1,2,'#32302b');rect(x-1,y-20,2,1,'#a86b5c');rect(x-4,y-20,2,1,shade(skin,-12));}
 if(p===player){rect(x-1,y-35,3,2,'#fff2bb');rect(x,y-33,1,2,'#fff2bb')}
}
const names=['Mika','Ren','Yui','Hana','Leo','Aiko','Noa','Sora','Emi','Taro','Nora','Dani','Kai','Iris','Hugo','Mina','Luz','Sami','Riku','Aya','Liam','Vera','Olga','Nico','Eva','Álex','Lina','Toni','Sio','Nai','Ari','Héctor','Inés','Marc','Sara','Lola'];
const paths=[
 [[17,264],[501,264]],[[630,265],[1160,265]],[[14,374],[504,374]],[[626,374],[1162,374]],
 [[511,18],[511,265]],[[616,25],[616,265]],[[510,374],[510,600]],[[619,374],[619,602]],
 [[25,609],[495,609]],[[636,609],[1165,609]],[[15,713],[507,713]],[[625,713],[1164,713]]
];
const npcs=names.map((name,i)=>{let r=rnd(i+209),path=paths[i%paths.length],a=path[0],b=path[1],u=r();return {name,shirt:colors[i%colors.length],skin:['#e4b694','#b87d56','#f1c9a1','#9d684e'][i%4],hair:['#4b382d','#92714c','#3e3537','#694b43','#c2a277'][i%5],x:a[0]+(b[0]-a[0])*u,y:a[1]+(b[1]-a[1])*u,path,u,sign:i%2?1:-1,speed:.035+r()*.025,dir:'down',walk:true,bag:i%3===0};});
const cars=[{x:100,y:300,c:'#6ba8a4',s:40},{x:850,y:302,c:'#a76d60',s:48},{x:650,y:345,c:'#c8ae77',s:-34,bus:true},{x:240,y:345,c:'#748b9a',s:-45},{x:100,y:638,c:'#b8a178',s:43},{x:850,y:684,c:'#7d9a83',s:-43}];
function car(p){let x=p.x,y=p.y,flip=p.s<0,w=p.bus?63:36,c=p.c;ellipse(x+w/2,y+2,w/2+3,4,'#555a5a');rect(x+3,y-3,8,5,'#383841');rect(x+w-11,y-3,8,5,'#383841');rect(x+5,y-1,4,2,'#a5a1a0');rect(x+w-9,y-1,4,2,'#a5a1a0');
 rect(x,y-15,w,13,'#374c4f');rect(x+1,y-15,w-2,11,c);rect(x+1,y-6,w-2,3,shade(c,-26));rect(x+3,y-18,w-6,5,shade(c,25));
 if(p.bus){rect(x+2,y-24,w-4,9,c);rect(x+4,y-24,w-8,3,shade(c,39));for(let i=5;i<w-8;i+=10){rect(x+i,y-19,7,9,'#44595e');rect(x+i+1,y-18,5,2,'#a8c2c1')}rect(x+w-13,y-19,8,14,'#536b6e');rect(x+w-10,y-19,1,14,'#d7c9a7')}
 else{poly([[x+7,y-15],[x+11,y-25],[x+w-11,y-25],[x+w-5,y-15]],shade(c,18));rect(x+12,y-23,w-23,7,'#40565e');rect(x+13,y-22,w-25,2,'#a8bebd');rect(x+w/2,y-23,2,8,shade(c,-16));rect(x+12,y-25,w-23,2,shade(c,40))}
 rect(x+(flip?0:w-3),y-13,3,4,'#fff0af');rect(x+(flip?w-3:0),y-12,3,3,'#d47760');}
const rooms={
 home:{name:'Tu habitación',spawn:[190,173],exit:[190,208],items:[{x:99,y:94,w:77,h:37,c:'#8e7664',kind:'bed'},{x:246,y:84,w:48,h:35,c:'#977654',kind:'desk'}]},
 school:{name:'Instituto · Aula 2B',spawn:[190,177],exit:[190,208],items:[{x:80,y:65,w:56,h:24,c:'#b19364',kind:'desk'},{x:160,y:65,w:56,h:24,c:'#b19364',kind:'desk'},{x:240,y:65,w:56,h:24,c:'#b19364',kind:'desk'},{x:80,y:117,w:56,h:24,c:'#b19364',kind:'desk'},{x:240,y:117,w:56,h:24,c:'#b19364',kind:'desk'}]},
 cafe:{name:'Café Roble',spawn:[190,177],exit:[190,208],items:[{x:78,y:71,w:210,h:24,c:'#9b7553',kind:'counter'},{x:90,y:132,w:50,h:27,c:'#9b7553',kind:'table'},{x:244,y:132,w:50,h:27,c:'#9b7553',kind:'table'}]}
};
let returnPoint=null;
function roomArt(){const r=rooms[scene];rect(0,0,W,H,'#202e29');g.save();g.translate(130,53);
 rect(18,10,344,216,'#504c43');rect(22,16,336,206,'#b5a180');for(let y=18;y<222;y+=11){rect(22,y,336,1,'#8d7f68');for(let x=22+(y%22?10:0);x<356;x+=33)rect(x,y,1,10,'#9b8a6e')}
 rect(24,18,332,42,'#78917b');rect(24,18,332,5,'#a7b49b');rect(24,54,332,7,'#4e6152');
 for(let i=0;i<3;i++)windowArt(55+104*i,27,42,23,'#78917b',false);
 if(scene==='school'){rect(149,22,82,30,'#354e46');rect(151,24,78,26,'#49685c');label('2B',190,41,'#d9d4b8',10)}
 if(scene==='home'){rect(26,65,41,75,'#64523e');rect(29,68,35,69,'#b99568');rect(45,69,2,66,'#796048');rect(40,100,2,5,'#e6cc98');rect(50,100,2,5,'#e6cc98');rect(233,145,86,45,'#8c6c54');rect(236,148,80,39,'#c7a582');rect(240,152,72,31,'#af876e')}
 const layers=[];r.items.forEach(o=>layers.push({y:o.y+o.h,draw:()=>{ellipse(o.x+o.w/2,o.y+o.h,o.w/2,4,'#7f725c');rect(o.x,o.y,o.w,o.h,o.c);rect(o.x,o.y,o.w,3,shade(o.c,36));rect(o.x,o.y+o.h-5,o.w,5,shade(o.c,-23));if(o.kind==='bed'){rect(o.x+4,o.y+3,o.w-8,o.h-8,'#dfd2b1');rect(o.x+6,o.y+6,16,o.h-13,'#f4e8d0');rect(o.x+26,o.y+5,o.w-30,o.h-10,'#819c9b');rect(o.x+27,o.y+8,o.w-32,3,'#b3c5b6')}else{rect(o.x+5,o.y+4,15,12,'#e7d8b7');rect(o.x+7,o.y+6,11,1,'#b0a481');rect(o.x+7,o.y+9,11,1,'#b0a481');rect(o.x+o.w-9,o.y+o.h,4,8,'#65503e');rect(o.x+4,o.y+o.h,4,8,'#65503e')}}}));
 layers.push({y:player.y,draw:()=>person(player,last/1000)});layers.sort((a,b)=>a.y-b.y).forEach(o=>o.draw());rect(176,220,28,5,'#d5af77');g.restore();
}
function collision(x,y){if(scene!=='city')return x<27||x>351||y<62||y>220||rooms[scene].items.some(o=>x>o.x-3&&x<o.x+o.w+3&&y>o.y-3&&y<o.y+o.h+3);
 return x<8||y<8||x>WW-8||y>WH-8||solids.some(o=>x>o.x-3&&x<o.x+o.w+3&&y>o.y-2&&y<o.y+o.h+2)}
function near(){if(scene!=='city'){let r=rooms[scene];if(Math.hypot(player.x-r.exit[0],player.y-r.exit[1])<24)return {id:'exit',name:'Salir'};if(scene==='home'&&Math.hypot(player.x-145,player.y-135)<36)return {id:'rest',name:'Descansar'};if(scene==='school'&&player.y<174)return {id:'class',name:'Asistir a clase'};if(scene==='cafe'&&player.y<130)return {id:'food',name:'Pedir merienda · 4 €'};return null}
 let candidates=places.map(p=>({...p,d:Math.hypot(p.x-player.x,p.y-player.y)})).filter(p=>p.d<29);npcs.forEach(p=>{let d=Math.hypot(p.x-player.x,p.y-player.y);if(d<20)candidates.push({id:'npc',name:'Hablar con '+p.name,p,d})});return candidates.sort((a,b)=>a.d-b.d)[0]}
function say(name,text,callback){dialogue=callback||(()=>{});$('speaker').textContent=name;$('speech').textContent=text;$('dialog').hidden=false;$('hint').hidden=true;keys.clear()}
function notify(s){$('toast').textContent=s;$('toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,2400)}
function enter(id){returnPoint={x:player.x,y:player.y};scene=id;[player.x,player.y]=rooms[id].spawn;$('zone').textContent=rooms[id].name;player.dir='up';}
function interact(){
 if(!started||paused||!$('mapPanel').hidden)return;if(dialogue){const f=dialogue;dialogue=null;$('dialog').hidden=true;f();return}let n=near();if(!n)return;
 if(n.id==='exit'){scene='city';Object.assign(player,returnPoint);$('zone').textContent='Barrio de los Olmos';return}
 if(n.id==='school'){enter('school');if(quest===0){quest=1;say('Profesora Vega','¡Buenos días, '+player.name+'! Bienvenido a 2B. Acércate a una mesa para comenzar tu primera clase.');}return}
 if(n.id==='class'){if(quest<2){quest=2;minute+=65;energy-=12;say('Profesora Vega','¡Buen trabajo! Por hoy hemos terminado. Te esperan nuevas amistades fuera del instituto.',()=>{notify('Primera clase completada · +5 €');money+=5});}else say('Profesora Vega','La siguiente clase será mañana. Disfruta de tu tiempo libre.');return}
 if(n.id==='home'||n.id==='cafe'){enter(n.id);return}
 if(n.id==='rest'){energy=100;minute+=30;notify('Has recuperado toda la energía.');return}
 if(n.id==='food'){if(money>=4){money-=4;energy=Math.min(100,energy+20);notify('Merienda comprada · +20 energía')}else notify('No tienes suficiente dinero.');return}
 if(n.id==='npc'){let p=n.p;p.met=true;const lines=['¡Hola! ¿Eres nuevo por aquí? Nos vemos en el instituto.','El parque es mi lugar favorito después de clase.','La cafetería está abierta toda la mañana.','¡Qué día tan bonito para pasear!'];say(p.name,lines[names.indexOf(p.name)%lines.length]);return}
 say(n.name,n.id==='park'?'Un lugar tranquilo para pasar la tarde.': 'El local aún no está abierto. Podrás visitarlo en una próxima actualización.');
}
function update(dt){
 if(!started||paused||dialogue||!$('mapPanel').hidden){player.walk=false;return}
 let dx=(keys.has('ArrowRight')||keys.has('d')?1:0)-(keys.has('ArrowLeft')||keys.has('a')?1:0),dy=(keys.has('ArrowDown')||keys.has('s')?1:0)-(keys.has('ArrowUp')||keys.has('w')?1:0);
 player.walk=!!(dx||dy);if(player.walk){let len=Math.hypot(dx,dy),speed=71*dt;dx/=len;dy/=len;player.dir=Math.abs(dy)>=Math.abs(dx)?dy>0?'down':'up':dx>0?'right':'left';if(!collision(player.x+dx*speed,player.y))player.x+=dx*speed;if(!collision(player.x,player.y+dy*speed))player.y+=dy*speed}
 minute+=dt*.32;if(minute>=1440){minute-=1440;day++;}if(player.walk)energy=Math.max(0,energy-dt*.017);
 npcs.forEach(p=>{if(Math.hypot(p.x-player.x,p.y-player.y)<15&&scene==='city'){p.walk=false;return}p.walk=true;p.u+=p.sign*p.speed*dt;if(p.u>1||p.u<0){p.u=Math.max(0,Math.min(1,p.u));p.sign*=-1}let [a,b]=p.path;p.x=a[0]+(b[0]-a[0])*p.u;p.y=a[1]+(b[1]-a[1])*p.u;p.dir=b[0]!==a[0]?(p.sign>0?'right':'left'):(p.sign>0?'down':'up')});
 cars.forEach(p=>{p.x+=p.s*dt;if(p.x>WW+70)p.x=-75;if(p.x< -80)p.x=WW+70});
 saveTimer+=dt;if(saveTimer>10){save();saveTimer=0}
}
function save(){try{localStorage.setItem('sakura-v2',JSON.stringify({name:player.name,shirt:player.shirt,x:scene==='city'?player.x:returnPoint.x,y:scene==='city'?player.y:returnPoint.y,minute,day,quest,money,energy}))}catch{}}
function draw(t){g=screen;g.imageSmoothingEnabled=false;g.clearRect(0,0,W,H);
 if(scene==='city'){camX=Math.round(Math.max(0,Math.min(WW-W,player.x-W/2)));camY=Math.round(Math.max(0,Math.min(WH-H,player.y-H*0.61)));
 g.drawImage(ground,camX,camY,W,H,0,0,W,H);g.save();g.translate(-camX,-camY);
 let layers=objects.filter(o=>o.x>camX-270&&o.x<camX+W+60&&o.y>camY-20&&o.y<camY+H+170);
 for(const p of cars)layers.push({y:p.y,draw:()=>car(p)});for(const p of npcs)layers.push({y:p.y,draw:()=>person(p,t)});layers.push({y:player.y,draw:()=>person(player,t)});
 layers.sort((a,b)=>a.y-b.y).forEach(o=>o.draw());if(quest<2){let school=places.find(p=>p.id==='school');let y=school.y-44+Math.round(Math.sin(t*3)*2);poly([[school.x-5,y],[school.x+5,y],[school.x,y+6]],'#fbe5a0')}
 g.restore();
 let night=minute>1100?Math.min(.48,(minute-1100)/350):minute<360?.45:0;if(night)rect(0,0,W,H,'rgba(38,51,88,'+night+')');
 }else roomArt();
 const n=started&&!dialogue&&!paused&&$('mapPanel').hidden?near():null;$('hint').hidden=!n;if(n)$('hint').textContent='[ E ]  '+n.name;
 $('clock').textContent=String(Math.floor(minute/60)).padStart(2,'0')+':'+String(Math.floor(minute%60)).padStart(2,'0');$('date').textContent=['LUN','MAR','MIÉ','JUE','VIE','SÁB','DOM'][(day-1)%7]+' · DÍA '+day;$('money').textContent=money+' €';$('energy').textContent=Math.round(energy)+'%';$('bar').style.width=energy+'%';$('objective').textContent=['Ve al instituto, al este del barrio.','Acércate a una mesa y asiste a clase.','¡Primer día completo! Explora la ciudad.'][quest];
}
function loop(ms){let dt=Math.min(.05,(ms-last)/1000||0);last=ms;update(dt);draw(ms/1000);requestAnimationFrame(loop)}
function mapToggle(){if(!started||dialogue)return;let p=$('mapPanel');p.hidden=!p.hidden;keys.clear();if(p.hidden)return;let mc=$('map'),old=g;g=mc.getContext('2d');const sx=360/WW,sy=250/WH;g.drawImage(ground,0,0,360,250);objects.forEach(o=>{if(solids.some(s=>s.x===o.x-2&&s.y<o.y))rect(o.x*sx,o.y*sy-10,15,10,'#a18c75')});places.forEach(p=>{rect(p.x*sx-2,p.y*sy-2,5,5,'#d3a365');label(p.name,p.x*sx,p.y*sy-5,'#293a31',7)});let pp=scene==='city'?player:returnPoint;label('★',pp.x*sx,pp.y*sy,'#fff4c2',13);g=old;}
function portrait(){let c=$('portrait'),old=g;g=c.getContext('2d');rect(0,0,96,96,'#25392e');g.save();g.translate(48,76);g.scale(2.4,2.4);person({...player,x:0,y:0,walk:false},0);g.restore();g=old}
colors.forEach((c,i)=>{let b=document.createElement('button');b.style.background=c;b.className=i===0?'active':'';b.setAttribute('aria-label','Color '+(i+1));b.onclick=()=>{selected=i;player.shirt=c;[...$('colors').children].forEach((a,j)=>a.classList.toggle('active',j===i));portrait()};$('colors').appendChild(b)});portrait();
function start(resume=false){if(resume){try{let s=JSON.parse(localStorage.getItem('sakura-v2'));if(s){['name','shirt','x','y'].forEach(k=>player[k]=s[k]);({minute,day,quest,money,energy}=s)}}catch{}}else{player.name=$('name').value.trim()||'Alex';player.shirt=colors[selected];player.x=365;player.y=267;minute=460;day=1;quest=0;money=25;energy=100;scene='city';returnPoint=null}
 started=true;paused=false;$('start').hidden=true;$('zone').textContent='Barrio de los Olmos';cv.focus();if(!resume)say('Primer día','Hoy comienzas un nuevo curso, '+player.name+'. El instituto está al este, al otro lado de la avenida. Explora el barrio a tu ritmo.');save();}
try{$('resume').hidden=!localStorage.getItem('sakura-v2')}catch{}
$('play').onclick=()=>start(false);$('resume').onclick=()=>{if(paused){paused=false;$('start').hidden=true;cv.focus()}else start(true)};$('next').onclick=interact;$('act').onclick=interact;$('mapBtn').onclick=mapToggle;$('mapClose').onclick=mapToggle;
window.addEventListener('keydown',e=>{if(e.target.tagName==='INPUT')return;let k=e.key.length===1?e.key.toLowerCase():e.key;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(k))e.preventDefault();if(!e.repeat){if(k==='e'||k==='Enter'){if(started&&!paused){e.preventDefault();interact()}return}if(k==='m'){mapToggle();return}if(k==='Escape'&&started){if(dialogue){interact();return}if(!$('mapPanel').hidden){mapToggle();return}paused=!paused;$('start').hidden=!paused;$('resume').hidden=false;keys.clear();return}}keys.add(k)});
window.addEventListener('keyup',e=>keys.delete(e.key.length===1?e.key.toLowerCase():e.key));window.addEventListener('blur',()=>keys.clear());document.querySelectorAll('[data-key]').forEach(b=>{b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);keys.add(b.dataset.key)});['pointerup','pointercancel','lostpointercapture'].forEach(ev=>b.addEventListener(ev,()=>keys.delete(b.dataset.key)))});
requestAnimationFrame(loop);
