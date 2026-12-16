'use strict';
// ===== Pixel art procedural: tiles, muebles, edificios, personajes =====
const TS=16;
function mkCanvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c;}
function R(x,c,a,b,w,h){x.fillStyle=c;x.fillRect(a|0,b|0,w|0,h|0);}
function hexRgb(h){h=h.replace('#','');if(h.length===3)h=h.split('').map(c=>c+c).join('');const n=parseInt(h,16);return[(n>>16)&255,(n>>8)&255,n&255];}
function shade(h,a){const c=hexRgb(h).map(v=>Math.max(0,Math.min(255,Math.round(v+a*255))));return '#'+c.map(v=>v.toString(16).padStart(2,'0')).join('');}
function hash(x,y,s){let h=(x*374761393+y*668265263+(s||0)*1442695041)|0;h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296;}
function rnd(a,b){return a+Math.floor(Math.random()*(b-a+1));}
function pick(a){return a[Math.floor(Math.random()*a.length)];}

// ---------- TILES ----------
const TILE_FN={
  grass(x,v){R(x,'#79c35a',0,0,16,16);for(let i=0;i<10;i++)R(x,i%2?'#69b04c':'#8fd46b',hash(i,v,1)*16,hash(v,i,2)*16,1,i%3?1:2);if(v===3){R(x,'#ffffff',4,5,1,1);R(x,'#ffd84a',11,10,1,1);}},
  flower(x,v){TILE_FN.grass(x,v);const cols=['#ff8fb1','#ffffff','#ffd84a','#c88cff'];for(let i=0;i<4;i++){const px=(hash(i,v,3)*13|0)+1,py=(hash(v,i,4)*13|0)+1;R(x,cols[(i+v)%4],px,py,2,2);R(x,'#ffef9a',px,py,1,1);}},
  path(x,v){R(x,'#dccba6',0,0,16,16);R(x,'#c9b68c',0,7,16,1);R(x,'#c9b68c',v%2?4:10,0,1,7);R(x,'#c9b68c',v%2?11:5,8,1,8);R(x,'#e9dcbc',1,1,2,1);R(x,'#e9dcbc',7,9,2,1);},
  road(x,v){R(x,'#5c5e6a',0,0,16,16);for(let i=0;i<6;i++)R(x,'#686a76',hash(i,v,5)*16,hash(v,i,6)*16,1,1);},
  roadH(x,v){TILE_FN.road(x,v);R(x,'#eee6c4',3,15,10,1);},
  roadV(x,v){TILE_FN.road(x,v);R(x,'#eee6c4',15,3,1,10);},
  water(x,v){R(x,'#4a9fe0',0,0,16,16);R(x,'#7cc4f4',(v*5)%12,4,4,1);R(x,'#7cc4f4',(v*5+7)%12,11,3,1);R(x,'#3d8acb',(v*3+2)%13,8,3,1);},
  sand(x,v){R(x,'#f1dca2',0,0,16,16);for(let i=0;i<5;i++)R(x,'#dcc184',hash(i,v,7)*16,hash(v,i,8)*16,1,1);if(v===2)R(x,'#ffffff',9,6,2,1);},
  dirt(x,v){R(x,'#d2ae74',0,0,16,16);for(let i=0;i<6;i++)R(x,'#c29e64',hash(i,v,9)*16,hash(v,i,10)*16,2,1);},
  bridge(x,v){R(x,'#b67d47',0,0,16,16);for(let i=0;i<16;i+=4)R(x,'#94603a',0,i+3,16,1);R(x,'#c98f58',0,0,16,1);},
  rail(x,v){R(x,'#8d857b',0,0,16,16);for(let i=0;i<5;i++)R(x,'#a29a8e',hash(i,v,13)*16,hash(v,i,14)*16,1,1);R(x,'#6b4a2f',2,0,3,16);R(x,'#6b4a2f',10,0,3,16);R(x,'#c8c8d0',0,4,16,1);R(x,'#c8c8d0',0,11,16,1);},
  plaza(x,v){R(x,'#e7ddcb',0,0,16,16);R(x,'#d4c8b2',0,0,16,1);R(x,'#d4c8b2',0,0,1,16);R(x,'#d4c8b2',8,8,8,1);R(x,'#d4c8b2',8,8,1,8);},
  platform(x,v){TILE_FN.plaza(x,v);R(x,'#f5c542',0,12,16,2);R(x,'#c9a030',0,14,16,2);},
  wood(x,v){R(x,'#c8925a',0,0,16,16);for(let i=0;i<16;i+=4){R(x,'#b07a45',0,i+3,16,1);R(x,'#b07a45',(i*5+v*3)%16,i,1,3);}},
  tile(x,v){R(x,'#ececf2',0,0,16,16);R(x,'#d8d8e4',0,0,8,8);R(x,'#d8d8e4',8,8,8,8);},
  carpet(x,v){R(x,'#d86a7a',0,0,16,16);R(x,'#e88a98',2,2,2,2);R(x,'#e88a98',10,10,2,2);R(x,'#c05a6a',0,15,16,1);},
  gym(x,v){R(x,'#e2b273',0,0,16,16);for(let i=0;i<16;i+=4)R(x,'#cf9c5c',0,i,16,1);R(x,'#cf9c5c',(v*4)%16,0,1,16);},
  roof(x,v){R(x,'#b9b9b2',0,0,16,16);for(let i=0;i<5;i++)R(x,'#a8a8a0',hash(i,v,15)*16,hash(v,i,16)*16,1,1);R(x,'#a3a39b',0,15,16,1);R(x,'#a3a39b',15,0,1,16);}
};
const TileCache={};
function getTile(name,v,extra){
  const k=name+'|'+v+'|'+(extra||'');let c=TileCache[k];
  if(!c){c=mkCanvas(16,16);const x=c.getContext('2d');
    if(TILE_FN[name])TILE_FN[name](x,v);else R(x,'#f0f',0,0,16,16);
    TileCache[k]=c;}
  return c;
}

// ---------- MUEBLES (interiores) ----------
function drawWall(x,col,face){
  if(!face){R(x,shade(col,-0.38),0,0,16,16);R(x,shade(col,-0.3),0,0,16,2);return;}
  R(x,col,0,0,16,12);R(x,shade(col,0.06),0,0,16,2);R(x,shade(col,-0.18),0,12,16,4);R(x,shade(col,-0.28),0,15,16,1);
}
function drawFurn(x,ch,part,wall,floorFn){
  const wd='#a8743f',wdD='#7d5228';
  switch(ch){
  case '#':drawWall(x,wall,part.top);break;
  case 'w':drawWall(x,wall,true);R(x,'#ffffff',2,1,12,10);R(x,'#9fd4ff',3,2,10,8);R(x,'#c9e8ff',4,3,3,2);R(x,'#ffffff',8,2,1,8);R(x,'#ffffff',3,6,10,1);break;
  case 'X':drawWall(x,wall,true);R(x,'#7a5a3a',0,1,16,11);R(x,'#2f5a3f',0,2,16,9);R(x,'#e8f0e8',(part.v*5)%10+2,4,4,1);R(x,'#e8f0e8',3,7,(part.v*3)%8+3,1);break;
  case 'h':drawWall(x,wall,true);R(x,'#ffffff',2,0,12,8);R(x,'#d03030',5,3,6,4);R(x,'#ffffff',6,4,4,2);R(x,'#ff6a1a',4,8,8,2);R(x,'#ffffff',5,10,1,3);R(x,'#ffffff',10,10,1,3);R(x,'#ffffff',7,10,2,4);break;
  case 'D':
    if(part.top){drawWall(x,wall,true);R(x,'#7a4a2a',2,0,12,16);R(x,'#9a6236',3,1,10,15);R(x,'#ffd84a',11,8,1,2);}
    else if(part.edge){R(x,'#6a4a3a',0,0,16,16);R(x,'#8a6a4a',2,2,12,12);R(x,'#a07a52',2,2,12,2);}
    else {R(x,'#4a3a3a',1,3,14,10);R(x,'#7a5a4a',2,4,12,8);}
    break;
  case 'U':R(x,'#8a6a4a',0,0,16,16);for(let i=0;i<4;i++){R(x,'#b08a62',0,i*4,16,3);R(x,'#6a4a32',0,i*4+3,16,1);}break;
  case 'B':
    if(part.first){R(x,wdD,0,0,16,16);R(x,'#ffffff',2,2,12,7);R(x,'#e6e6f0',2,7,12,2);R(x,'#4a7bd0',1,10,14,6);R(x,'#6a9be8',1,10,14,2);}
    else{R(x,wdD,0,0,16,16);R(x,'#4a7bd0',1,0,14,13);R(x,'#3a6bc0',1,4,14,1);R(x,'#6a9be8',3,6,4,4);R(x,'#ffd84a',4,7,2,2);}
    break;
  case 'K':R(x,wd,0,3,16,9);R(x,shade(wd,0.12),0,3,16,2);R(x,wdD,1,12,2,4);R(x,wdD,13,12,2,4);R(x,'#e84a5f',3,4,5,3);R(x,'#ffffff',9,4,4,4);R(x,'#3a3a3a',10,5,2,1);break;
  case 'P':R(x,wd,0,6,16,6);R(x,wdD,1,12,2,4);R(x,wdD,13,12,2,4);R(x,'#2a2a3a',3,0,10,8);R(x,'#5ad0ff',4,1,8,5);R(x,'#ffffff',5,2,3,1);R(x,'#2a2a3a',7,8,2,1);R(x,'#cfcfd8',4,9,8,2);break;
  case 'Y':R(x,'#5a3a2a',1,9,14,7);R(x,'#1a1a24',1,1,14,9);R(x,'#3a6ad0',2,2,12,7);R(x,'#ffffff',3,3,4,1);R(x,'#ff8fb1',8,5,4,3);break;
  case 'S':if(part.map==='konbini'){R(x,'#c8ccd4',0,0,16,16);R(x,'#f4f6fa',1,1,14,14);R(x,'#a8acb4',1,7,14,1);R(x,'#a8acb4',1,14,14,1);{const cs=['#ff8f3a','#2fae6b','#e84a5f','#ffd84a','#3d6fd6','#ff8fb1'];for(let i=0;i<4;i++){R(x,cs[(i+part.v)%6],2+i*3,3,3,4);R(x,'#ffffff',2+i*3,4,3,1);R(x,cs[(i+part.v+3)%6],2+i*3,9,3,5);}}break;}R(x,wdD,0,0,16,16);R(x,wd,1,1,14,14);R(x,wdD,1,7,14,1);{const cs=['#e84a5f','#4a7bd0','#ffd84a','#2fae6b','#9b59d6','#ff8f3a'];for(let i=0;i<5;i++){R(x,cs[(i+part.v)%6],2+i*3,2,2,5);R(x,cs[(i+part.v+2)%6],2+i*3,9,2,5);}}break;
  case 'T':R(x,wdD,0,0,16,16);R(x,'#c88a52',1,1,14,13);R(x,'#d89a62',1,1,14,2);if(part.v%2){R(x,'#ffffff',5,5,6,5);R(x,'#ffcf6a',6,6,4,3);}break;
  case 'k':R(x,'#6a4a32',0,2,16,12);R(x,'#8a6242',0,2,16,3);R(x,'#ffffff',3,3,6,2);R(x,'#3a3a3a',11,3,2,1);break;
  case 'L':R(x,'#6a7a9a',0,0,16,16);R(x,'#8a9aba',0,0,16,1);for(let j=0;j<2;j++)for(let i=0;i<2;i++){R(x,'#4a5a78',1+i*8,1+j*8,6,6);R(x,'#ffffff',2+i*8,4+j*8,4,2);}break;
  case 'C':R(x,'#e8d8b8',0,2,16,14);R(x,'#c8b088',0,2,16,3);R(x,'#b89870',0,10,16,6);if(part.v%3===0){R(x,'#3a3a4a',4,0,8,5);R(x,'#7ad07a',5,1,6,2);}break;
  case 'R':R(x,'#4a2a1a',0,3,16,13);R(x,'#6a3a24',0,3,16,3);R(x,'#ffffff',5,0,6,4);R(x,'#c0392b',5,3,6,1);R(x,'#f5d36a',6,1,4,1);break;
  case 'A':{const c=['#d6455b','#3d6fd6','#2fae6b','#9b59d6'][part.v%4];R(x,shade(c,-0.25),1,0,14,16);R(x,c,2,0,12,15);R(x,'#1a1a24',3,2,10,7);R(x,['#ff4fa3','#5ad0ff','#ffd84a'][part.v%3],4,3,8,5);R(x,'#ffffff',5,4,2,2);R(x,'#2a2a2a',3,10,10,3);R(x,'#ff3a3a',5,11,2,1);R(x,'#ffd84a',9,11,2,1);}break;
  case 'Z':R(x,'#ff8fc8',1,0,14,16);R(x,'#cfefff',2,1,12,9);R(x,'#ffd84a',4,7,3,3);R(x,'#9b59d6',8,6,3,4);R(x,'#ffffff',6,1,1,3);R(x,'#3a3a3a',5,4,3,1);R(x,'#d65a9a',2,11,12,4);break;
  case 'V':R(x,'#c0303e',1,0,14,16);R(x,'#e0404e',2,0,12,1);R(x,'#cfefff',3,2,10,7);for(let i=0;i<4;i++){R(x,['#ff8f3a','#2fae6b','#3d6fd6','#ffd84a'][i],4+i*2,3,1,2);R(x,['#9b59d6','#ff4fa3','#ffffff','#2fae6b'][i],4+i*2,6,1,2);}R(x,'#1a1a24',4,11,8,3);break;
  case 'd':case 'Q':R(x,'#8a6242',5,9,6,6);R(x,'#c89a6a',1,1,14,8);R(x,'#d8aa7a',1,1,14,2);R(x,'#6a6a7a',2,9,1,5);R(x,'#6a6a7a',13,9,1,5);if(ch==='Q'){R(x,'#ffffff',4,3,5,3);R(x,'#e84a5f',10,3,2,4);}break;
  case 'f':R(x,'#e8eef4',2,0,12,16);R(x,'#ffffff',3,0,10,1);R(x,'#b8c2cc',2,7,12,1);R(x,'#8a98a8',11,3,1,3);R(x,'#8a98a8',11,9,1,3);break;
  case 'o':R(x,'#8a8a96',1,2,14,14);R(x,'#3a3a44',3,4,4,4);R(x,'#3a3a44',9,4,4,4);R(x,'#e85a3a',4,5,2,2);R(x,'#6a6a76',1,10,14,6);break;
  case 'p':R(x,'#b8643a',5,10,6,6);R(x,'#d8845a',5,10,6,1);R(x,'#2f8a4a',3,2,4,8);R(x,'#3fae5a',7,0,4,10);R(x,'#2f8a4a',10,3,3,7);break;
  case 'M':R(x,'#2d5cbf',2,0,12,16);R(x,'#4d7cdf',3,1,10,1);R(x,'#cfefff',4,3,8,5);R(x,'#ffd84a',5,10,6,2);R(x,'#1a1a24',5,13,6,1);break;
  case 'H':R(x,'#8a5a32',1,6,14,3);R(x,'#a87a4a',1,10,14,3);R(x,'#5a3a22',2,13,2,3);R(x,'#5a3a22',12,13,2,3);break;
  case 's':R(x,'#5a3a2a',7,8,2,7);R(x,'#c0392b',4,5,8,4);R(x,'#e05a4a',4,5,8,1);break;
  case 'F':R(x,'#3a7a5a',0,0,16,2);R(x,'#3a7a5a',0,14,16,2);for(let i=0;i<16;i+=3){R(x,'#5aa07a',i,2,1,12);}R(x,'#5aa07a',0,8,16,1);break;
  }
}

// ---------- PERSONAJES (chibi anime 16x26) ----------
const HAIR_STYLES=[['desp','Despeinado'],['pinchos','Pinchos shōnen'],['liso','Liso clásico'],['emo','Flequillo emo'],['melena','Melena rockera'],['coleta','Coleta samurái'],['rapado','Rapado']];
const OUTFITS=[['gakuran','Gakuran negro'],['blazer','Blazer con corbata'],['sudadera','Sudadera con capucha'],['chandal','Chándal deportivo'],['camisa','Camisa de verano']];
const ACCS=[['none','Ninguno'],['gafas','Gafas'],['cinta','Cinta en la frente'],['tirita','Tirita de pelea'],['auris','Auriculares'],['gorra','Gorra']];
const HAIR_COLORS=['#2b2233','#5a3a24','#c9893a','#f2d16b','#e8e8f0','#d6455b','#3d6fd6','#4fbf7a','#ff8fc8','#8a5cd6'];
const EYE_COLORS=['#3a2a20','#3d7be0','#2fae6b','#d6455b','#9b59d6','#e0a020','#30c0c8'];
const SKIN_TONES=['#ffe3cf','#f8d0b0','#e8b48c','#c98e62','#9a6440','#6e4630'];
const OUTFIT_COLORS=['#1f2440','#2c3e70','#3a3a3a','#7a2d3a','#2f6b4a','#d9d9e0','#e07b39','#6a4fb0'];
const CharCache={};
function charSprite(cfg,dir,frame){
  const key=cfg.skin+cfg.hair+cfg.hairColor+cfg.eyes+cfg.outfit+cfg.outfitColor+cfg.acc+(cfg.female?1:0)+'|'+dir+'|'+frame;
  let c=CharCache[key];if(c)return c;
  c=mkCanvas(16,26);const x=c.getContext('2d');
  if(dir===3){x.translate(16,0);x.scale(-1,1);x.drawImage(charSprite(cfg,2,frame),0,0);}
  else drawChar(x,cfg,dir,frame);
  CharCache[key]=c;return c;
}
function drawChar(x,cfg,dir,frame){
  const p=(a,b,w,h,c)=>R(x,c,a,b+2,w,h);
  const s=cfg.skin,sD=shade(s,-0.1),h=cfg.hairColor,hD=shade(h,-0.16),hL=shade(h,0.2);
  const o=cfg.outfitColor,oD=shade(o,-0.13),st=cfg.hair,of=cfg.outfit,fem=!!cfg.female,acc=cfg.acc;
  const white='#f4f4f8',shoe='#2a2a35',eyeC=cfg.eyes,dark='#1e1a24';
  const pants={gakuran:oD,blazer:'#4b4f63',sudadera:'#3d5a8a',chandal:o,camisa:'#3a3f55',suit:oD,apron:shade(o,-0.25),yankii:'#2a2a30',shop:'#3a3f55'}[of]||'#333';
  const torso=(of==='camisa'||of==='sailor')?white:o;
  const longBack=st==='melena'||st==='long'||st==='twin';
  const lUp=frame===1?1:0,rUp=frame===3?1:0;
  // pelo trasero largo
  if(dir!==1&&longBack){p(dir===2?6:2,5,dir===2?9:12,st==='melena'?7:11,hD);}
  if(st==='twin'&&dir!==1){p(0,4,2,10,h);p(14,4,2,10,h);p(0,4,2,1,'#ff4fa3');p(14,4,2,1,'#ff4fa3');}
  // piernas
  if(dir===2){
    if(fem){p(4,16,8,3,'#2a3050');}else p(5,17,6,2,pants);
    if(frame===1||frame===3){p(4,19,3,2,fem?s:pants);p(9,19,3,2,fem?s:pants);p(3,21,4,2,shoe);p(9,21,4,2,shoe);}
    else{p(6,19,4,2,fem?s:pants);p(5,21,5,2,shoe);}
  }else{
    if(fem){p(3,16,10,3,of==='apron'?pants:'#2a3050');p(5,19,2,2-lUp,'#f4f4f4');p(9,19,2,2-rUp,'#f4f4f4');}
    else{p(4,17,8,2,pants);p(4,19,3,2-lUp,pants);p(9,19,3,2-rUp,pants);}
    p(4,21-lUp,3,2,shoe);p(9,21-rUp,3,2,shoe);
  }
  // torso y brazos
  if(dir===2){
    p(4,11,8,6,torso);p(10,11,2,6,shade(torso,-0.1));
    const armC=of==='camisa'?white:oD;
    p(6,11,3,4,armC);p(6,15,3,1,of==='camisa'?s:armC);p(6,16,3,1,s);
  }else{
    p(3,11,10,6,torso);p(11,11,2,6,shade(torso,-0.1));
    const armC=of==='camisa'?white:o;
    const la=frame===1?-1:0,ra=frame===3?-1:0;
    p(1,11,2,5+la,armC);p(13,11,2,5+ra,armC);
    if(of==='camisa'){p(1,13,2,3+la,s);p(13,13,2,3+ra,s);}
    p(1,16+la,2,1,s);p(13,16+ra,2,1,s);
    if(dir===0){
      switch(of){
        case 'gakuran':p(5,11,6,1,shade(o,-0.25));p(7,12,2,1,'#f2c94c');p(7,14,2,1,'#f2c94c');p(7,16,2,1,'#f2c94c');break;
        case 'blazer':case 'suit':p(6,11,4,3,white);p(7,11,2,4,of==='suit'?'#2c3e70':'#c0392b');p(5,11,1,5,oD);p(10,11,1,5,oD);break;
        case 'sudadera':p(4,11,8,1,oD);p(6,12,1,2,white);p(9,12,1,2,white);p(5,14,6,2,oD);break;
        case 'chandal':p(3,11,1,6,white);p(12,11,1,6,white);p(7,11,2,6,oD);p(7,11,2,1,white);break;
        case 'camisa':p(7,11,2,4,o);p(6,11,4,1,shade(white,-0.08));break;
        case 'sailor':p(3,11,10,2,'#2a3050');p(5,13,6,1,'#2a3050');p(6,12,4,2,'#d6455b');break;
        case 'apron':p(4,12,8,5,white);p(4,12,8,1,'#e0e0e8');p(6,11,4,1,white);break;
        case 'yankii':p(6,11,4,6,white);p(5,11,1,6,oD);p(10,11,1,6,oD);p(7,13,2,1,'#c0392b');break;
        case 'shop':p(3,13,10,1,white);p(5,11,6,1,white);p(9,14,2,2,'#ffd84a');break;
      }
    }else if(of==='sailor'){p(3,11,10,3,'#2a3050');p(4,13,8,1,white);}
  }
  // cabeza
  if(dir===1){
    p(5,10,6,1,sD);
    p(2,0,12,2,h);p(1,1,14,9,h);p(3,9,10,1,hD);p(4,0,5,1,hL);
    if(longBack)p(2,9,12,st==='melena'?3:7,hD);
    if(st==='coleta'||st==='ponyf'){p(6,-2,4,2,hD);p(7,8,2,st==='ponyf'?8:4,hD);}
    if(st==='bun')p(5,-2,6,3,hD);
    if(st==='pinchos'){p(2,-1,2,2,h);p(6,-2,2,2,h);p(10,-1,2,2,h);p(0,2,2,2,h);p(14,2,2,2,h);}
    if(st==='desp'){p(3,-1,2,1,h);p(9,-1,3,1,h);p(0,4,1,2,h);p(15,4,1,2,h);}
  }else if(dir===0){
    p(3,3,10,7,s);p(2,4,12,5,s);p(4,10,8,1,s);p(5,10,6,1,sD);
    // ojos grandes anime
    p(4,6,2,1,dark);p(10,6,2,1,dark);p(4,7,2,2,eyeC);p(10,7,2,2,eyeC);p(4,7,1,1,'#ffffff');p(10,7,1,1,'#ffffff');p(5,8,1,1,shade(eyeC,-0.25));p(11,8,1,1,shade(eyeC,-0.25));
    p(3,9,1,1,'#f4a3a3');p(12,9,1,1,'#f4a3a3');p(7,9,2,1,'#b5524a');
    if(fem){p(3,5,1,1,dark);p(12,5,1,1,dark);}
    // pelo
    if(st==='rapado'){p(3,1,10,2,h);p(2,2,12,2,hD);}
    else{
      p(2,0,12,2,h);p(1,1,14,4,h);p(4,0,5,1,hL);p(3,1,3,1,hL);
      if(st!=='bun'&&st!=='coleta'){p(1,4,2,4,h);p(13,4,2,4,h);}
      if(st==='bob'||st==='long'||st==='twin'||st==='ponyf'){p(1,4,2,7,h);p(13,4,2,7,h);}
      if(st==='melena'){p(0,3,2,9,h);p(14,3,2,9,h);}
      if(st==='emo'){p(7,4,6,4,h);p(11,8,2,1,h);p(3,5,2,1,h);}
      else if(st==='liso'){p(3,5,10,1,h);p(3,6,1,1,h);p(12,6,1,1,h);p(7,5,2,1,hD);}
      else{p(3,5,3,1,h);p(7,5,2,1,h);p(10,5,3,1,h);p(3,6,1,1,h);p(8,6,1,1,h);p(12,6,1,1,h);}
      if(st==='pinchos'){p(2,-1,2,2,h);p(6,-2,2,2,h);p(10,-1,2,2,h);p(13,0,2,2,h);p(0,1,2,2,h);p(7,-2,1,1,hL);}
      if(st==='desp'){p(3,-1,2,1,h);p(9,-1,3,1,h);p(0,3,1,2,h);p(15,3,1,2,h);}
      if(st==='coleta'){p(6,-2,4,2,hD);}
      if(st==='bun'){p(5,-2,6,3,hD);p(6,-2,2,1,h);}
      if(st==='ponyf'){p(13,1,3,9,h);p(12,2,2,1,'#ffffff');}
    }
  }else{ // lateral (izquierda)
    p(3,3,10,7,s);p(2,4,11,5,s);p(3,10,7,1,s);p(4,10,5,1,sD);
    p(3,6,2,1,dark);p(3,7,2,2,eyeC);p(3,7,1,1,'#ffffff');p(2,9,1,1,'#b5524a');p(5,9,1,1,'#f4a3a3');
    if(st==='rapado'){p(3,1,10,2,h);p(9,2,5,3,hD);}
    else{
      p(2,0,12,2,h);p(2,1,13,4,h);p(8,4,7,5,h);p(2,5,3,1,h);p(5,0,5,1,hL);
      if(st==='melena'||st==='long'||st==='bob'||st==='twin')p(8,4,7,8,h);
      if(st==='emo')p(1,4,5,3,h);
      if(st==='pinchos'){p(4,-2,2,2,h);p(8,-2,2,2,h);p(12,-1,3,2,h);p(14,2,2,2,h);}
      if(st==='desp'){p(5,-1,3,1,h);p(14,3,2,2,h);}
      if(st==='coleta'||st==='ponyf'){p(13,1,3,2,hD);p(14,2,2,st==='ponyf'?10:6,h);}
      if(st==='bun')p(11,-1,4,4,hD);
    }
    p(9,6,2,2,s);p(9,6,1,1,sD);
  }
  // accesorios
  if(acc==='gafas'){
    if(dir===0){p(3,6,4,1,dark);p(9,6,4,1,dark);p(3,6,1,3,dark);p(6,6,1,3,dark);p(9,6,1,3,dark);p(12,6,1,3,dark);p(3,8,4,1,dark);p(9,8,4,1,dark);p(7,7,2,1,dark);}
    else if(dir===2){p(2,6,4,1,dark);p(2,8,4,1,dark);p(5,6,1,3,dark);p(6,7,4,1,dark);}
  }
  if(acc==='cinta'){p(dir===2?2:1,3,dir===2?13:14,1,'#e74c3c');if(dir!==0){p(dir===1?7:14,4,2,3,'#e74c3c');}}
  if(acc==='tirita'&&dir!==1){if(dir===0){p(10,9,3,1,'#f5d6a0');p(11,9,1,1,'#e0b880');}else{p(4,9,3,1,'#f5d6a0');}}
  if(acc==='auris'){p(2,-1,12,1,'#333344');if(dir===0){p(0,5,2,3,'#e84393');p(14,5,2,3,'#e84393');}else if(dir===2){p(8,5,3,3,'#e84393');}else{p(0,5,2,3,'#e84393');p(14,5,2,3,'#e84393');}}
  if(acc==='gorra'){p(2,0,12,3,'#2d6cdf');p(5,0,6,1,'#5d9cff');if(dir===0)p(2,3,12,1,'#1d4caf');else if(dir===2)p(0,3,5,1,'#1d4caf');else p(3,3,10,1,'#1d4caf');}
}
function drawCat(x,px,py,frame,dir){
  const c='#f4f0e8',o='#e0903a',d='#2a2a2a';const f=dir===3;
  const P=(a,b,w,h,col)=>R(x,col,px+(f?16-a-w:a),py+b,w,h);
  P(3,9,10,5,c);P(9,10,3,2,o);P(2,5,6,6,c);P(2,4,2,2,c);P(6,4,2,2,c);P(2,4,1,1,'#ff9fb1');P(3,7,1,1,d);P(6,7,1,1,d);P(4,9,2,1,'#ff9fb1');
  P(12,6+(frame%2),2,5,o);P(4,14,2,1,c);P(10,14,2,1,c);
}
function drawPortrait(cv,look,cat){
  const x=cv.getContext('2d');x.imageSmoothingEnabled=false;x.clearRect(0,0,cv.width,cv.height);
  if(cat){const t=mkCanvas(16,16);drawCat(t.getContext('2d'),0,0,0,0);x.drawImage(t,0,0,16,16,0,0,cv.width,cv.height);return;}
  if(!look)return;x.drawImage(charSprite(look,0,0),0,0,16,16,0,0,cv.width,cv.height);
}

// ---------- EDIFICIOS Y DECORADO (ciudad) ----------
function drawBuilding(x,b,ox,oy,night,t,lights){
  const W=b.w*16,H=b.h*16,dx=(b.door.x-b.x)*16;
  const win=(wx,wy,ww,wh)=>{R(x,'#ffffff',wx-1,wy-1,ww+2,wh+2);R(x,night?'#ffd97a':'#9fd4ff',wx,wy,ww,wh);if(!night){R(x,'#d4ecff',wx+1,wy+1,Math.max(1,ww/3),1);}R(x,'#ffffff',wx+(ww>>1),wy,1,wh);if(night)lights.push([wx+ww/2,wy+wh/2,14]);};
  // sombra
  R(x,'rgba(0,0,0,0.18)',ox+2,oy+H-2,W,4);
  if(b.type==='house'){
    const rh=Math.round(H*0.46);
    R(x,b.wall,ox+2,oy+rh-2,W-4,H-rh+2);R(x,shade(b.wall,-0.15),ox+2,oy+H-3,W-4,3);
    win(ox+6,oy+rh+4,10,8);win(ox+W-16,oy+rh+4,10,8);
    R(x,shade(b.roof,0.12),ox+6,oy,W-12,4);R(x,b.roof,ox,oy+4,W,rh-4);
    for(let i=oy+7;i<oy+rh-2;i+=3)R(x,shade(b.roof,-0.12),ox,i,W,1);
    R(x,shade(b.roof,-0.3),ox-1,oy+rh-3,W+2,2);
    R(x,'#7a4a2a',ox+dx+3,oy+H-14,10,14);R(x,'#9a6236',ox+dx+4,oy+H-13,8,13);R(x,'#ffd84a',ox+dx+10,oy+H-7,1,2);
    if(b.id==='home'){R(x,'#ff8fb1',ox+dx+5,oy+H-11,6,3);R(x,'#ffffff',ox+dx+6,oy+H-10,4,1);}
  }else if(b.type==='school'){
    R(x,'#f1f1ee',ox,oy+8,W,H-8);R(x,'#7d8ba0',ox-2,oy,W+4,10);R(x,'#5d6b80',ox-2,oy+8,W+4,2);
    R(x,'#dcdcd6',ox,oy+H-4,W,4);
    for(let fl=0;fl<3;fl++)for(let i=0;i<b.w;i++){if(Math.abs(i*16-dx)<20&&fl===2)continue;win(ox+i*16+3,oy+16+fl*34,10,12);}
    R(x,'#ffffff',ox+W/2-7,oy+1,14,14);R(x,'#2a2a3a',ox+W/2-6,oy+2,12,12);R(x,'#ffffff',ox+W/2-5,oy+3,10,10);
    const ang=t/4000;R(x,'#2a2a3a',ox+W/2,oy+5,1,3);R(x,'#d6455b',ox+W/2+Math.round(Math.cos(ang)*3),oy+8+Math.round(Math.sin(ang)*3),1,1);
    R(x,'#3a5a8a',ox+dx-14,oy+H-22,44,20);R(x,'#9fd4ff',ox+dx-12,oy+H-20,40,18);R(x,'#ffffff',ox+dx+6,oy+H-20,1,18);
    R(x,'#2d5cbf',ox+dx-16,oy+H-30,48,7);R(x,'#ffffff',ox+dx-12,oy+H-28,40,1);R(x,'#ffd84a',ox+dx-10,oy+H-26,4,1);
  }else if(b.type==='konbini'){
    R(x,'#fbfbf6',ox,oy+6,W,H-6);R(x,'#dcdcd6',ox-1,oy,W+2,7);
    R(x,'#2fae6b',ox,oy+8,W,3);R(x,'#f39c12',ox,oy+11,W,3);R(x,'#2d6cdf',ox,oy+14,W,3);
    R(x,'#9fd4ff',ox+4,oy+24,W-8,H-28);R(x,'#ffffff',ox+4,oy+36,W-8,1);
    for(let i=0;i<W-12;i+=6)R(x,['#e84a5f','#ffd84a','#2fae6b','#ff8fb1'][(i/6)%4],ox+6+i,oy+37,4,4);
    R(x,'#cfefff',ox+dx+2,oy+H-18,12,18);R(x,'#ffffff',ox+dx+7,oy+H-18,1,18);
    if(night)lights.push([ox+W/2,oy+H-8,36]);
  }else if(b.type==='ramen'){
    R(x,'#7a4a2a',ox+1,oy+20,W-2,H-20);for(let i=4;i<W;i+=6)R(x,'#6a3a1e',ox+i,oy+20,1,H-20);
    R(x,'#3a3a4a',ox-2,oy+4,W+4,18);for(let i=oy+7;i<oy+20;i+=3)R(x,'#2a2a3a',ox-2,i,W+4,1);R(x,'#4a4a5a',ox+4,oy,W-8,5);
    win(ox+5,oy+28,12,10);win(ox+W-17,oy+28,12,10);
    R(x,'#2a1a10',ox+dx+2,oy+H-16,12,16);
    R(x,'#c0392b',ox+dx-1,oy+H-20,18,8);for(let i=0;i<3;i++)R(x,'#ffffff',ox+dx+2+i*5,oy+H-18,2,3);
    R(x,'#e74c3c',ox+dx-8,oy+H-22,6,8);R(x,'#ffd84a',ox+dx-7,oy+H-19,4,1);
    if(night)lights.push([ox+dx-5,oy+H-18,18]);
  }else if(b.type==='arcade'){
    R(x,'#3a2a5a',ox,oy+8,W,H-8);R(x,'#2a1a4a',ox-1,oy,W+2,10);
    const blink=Math.floor(t/400)%2;
    R(x,blink?'#ff4fa3':'#ff8fd0',ox+4,oy+12,W-8,9);for(let i=0;i<W-14;i+=6)R(x,'#ffffff',ox+8+i,oy+15,3,3);
    R(x,'#5ad0ff',ox+5,oy+26,14,14);R(x,'#ffd84a',ox+W-19,oy+26,14,14);R(x,'#1a1a2a',ox+7,oy+28,10,10);R(x,'#1a1a2a',ox+W-17,oy+28,10,10);
    R(x,'#ff4fa3',ox+9,oy+31,3,3);R(x,'#5ad0ff',ox+W-13,oy+31,3,3);
    R(x,'#1a1a2a',ox+dx+2,oy+H-16,12,16);R(x,'#9b59d6',ox+dx+3,oy+H-15,10,15);
    lights.push([ox+W/2,oy+16,night?40:0]);
  }else if(b.type==='station'){
    R(x,'#d8d4cc',ox,oy+12,W,H-12);R(x,'#556070',ox-4,oy,W+8,12);R(x,'#3d4858',ox-4,oy+10,W+8,3);
    R(x,'#2d5cbf',ox+10,oy+16,W-20,8);R(x,'#ffffff',ox+14,oy+19,W-28,2);
    R(x,'#ffffff',ox+W-14,oy+14,10,10);R(x,'#2a2a3a',ox+W-10,oy+16,1,4);R(x,'#2a2a3a',ox+W-10,oy+19,3,1);
    win(ox+6,oy+30,12,12);win(ox+W-18,oy+30,12,12);
    R(x,'#4a5a6a',ox+dx-6,oy+H-20,28,20);R(x,'#9fd4ff',ox+dx-4,oy+H-18,24,18);R(x,'#ffffff',ox+dx+8,oy+H-18,1,18);
  }else if(b.type==='shrine'){
    R(x,'#c8b89a',ox,oy+H-6,W,6);
    R(x,'#f4efe4',ox+6,oy+18,W-12,H-24);R(x,'#d0302a',ox+5,oy+18,3,H-22);R(x,'#d0302a',ox+W-8,oy+18,3,H-22);
    R(x,'#3a3036',ox-4,oy+6,W+8,12);R(x,'#3a3036',ox-6,oy+14,W+12,4);R(x,'#5a4a52',ox+4,oy+2,W-8,6);R(x,'#d0302a',ox-6,oy+17,W+12,2);
    R(x,'#e8d8a8',ox+8,oy+20,W-16,2);for(let i=0;i<4;i++)R(x,'#ffffff',ox+10+i*((W-20)/3),oy+22,2,4);
    R(x,'#7a4a2a',ox+W/2-6,oy+H-14,12,8);R(x,'#5a3218',ox+W/2-6,oy+H-14,12,2);
    if(night)lights.push([ox+W/2,oy+20,16]);
  }
}
function drawProp(x,pr,px,py,night,t,lights){
  const cx=px+8,base=py+16;
  switch(pr.t){
  case 'sakura':case 'tree':{
    const sk=pr.t==='sakura';const c1=sk?'#ffb7cf':'#4fa64a',c2=sk?'#ffd6e4':'#6cc45f',c3=sk?'#e98aac':'#3a8a3a';
    R(x,'rgba(0,0,0,0.2)',cx-9,base-3,18,4);R(x,'#6b4226',cx-2,base-12,4,12);R(x,'#5a3218',cx-2,base-12,1,12);
    const top=base-34;R(x,c1,cx-10,top+6,20,14);R(x,c1,cx-7,top+2,14,22);R(x,c1,cx-12,top+9,24,8);
    R(x,c3,cx-11,top+16,22,3);R(x,c3,cx-6,top+21,12,2);R(x,c2,cx-6,top+4,6,3);R(x,c2,cx+2,top+9,4,3);R(x,c2,cx-9,top+10,3,2);
    if(sk){R(x,'#ffffff',cx-3,top+7,1,1);R(x,'#ffffff',cx+5,top+13,1,1);}
  }break;
  case 'bush':R(x,'#3a8a3a',px+1,py+5,14,10);R(x,'#4fa64a',px+2,py+3,12,9);R(x,'#6cc45f',px+4,py+4,4,2);if(pr.v%2)R(x,'#ff8fb1',px+9,py+7,2,2);break;
  case 'lamp':R(x,'#3a3a48',px+7,py-14,2,30);R(x,'#3a3a48',px+4,py-16,8,3);R(x,night?'#fff3b0':'#dcdcc0',px+5,py-13,6,2);if(night)lights.push([cx,py-10,30]);break;
  case 'bench':R(x,'#8a5a32',px+1,py+4,14,3);R(x,'#a87a4a',px+1,py+8,14,3);R(x,'#5a3a22',px+2,py+11,2,4);R(x,'#5a3a22',px+12,py+11,2,4);break;
  case 'vending':R(x,'rgba(0,0,0,0.2)',px+1,base-2,15,3);R(x,'#c0303e',px+2,py-10,12,26);R(x,'#e0404e',px+2,py-10,12,2);R(x,night?'#fff8d0':'#cfefff',px+4,py-6,8,10);for(let i=0;i<4;i++){R(x,['#ff8f3a','#2fae6b','#3d6fd6','#ffd84a'][i],px+4+i*2,py-5,1,3);R(x,['#9b59d6','#ff4fa3','#ffffff','#2fae6b'][i],px+4+i*2,py,1,3);}R(x,'#1a1a24',px+5,py+8,6,3);if(night)lights.push([cx,py,16]);break;
  case 'mailbox':R(x,'#5a3a22',px+7,py+6,2,10);R(x,'#d03030',px+4,py,8,7);R(x,'#ffffff',px+5,py+2,6,1);break;
  case 'sign':R(x,'#6b4226',px+7,py+6,2,10);R(x,'#c89a6a',px+1,py-2,14,9);R(x,'#a87a4a',px+1,py+6,14,1);R(x,'#5a3a22',px+3,py+1,10,1);R(x,'#5a3a22',px+3,py+3,7,1);break;
  case 'umbrella':R(x,'#8a8a8a',px+7,py-6,1,20);for(let i=0;i<5;i++)R(x,i%2?'#ffffff':'#e84a5f',px-4+i*5,py-10+Math.abs(2-i),5,4);R(x,'#d6455b',px-3,py-6,22,1);break;
  case 'torii':R(x,'#d0302a',px+5,py-18,4,34);R(x,'#d0302a',px+39,py-18,4,34);R(x,'#2a2a2a',px-1,py-23,50,3);R(x,'#d0302a',px,py-20,48,3);R(x,'#d0302a',px+4,py-13,40,2);R(x,'#2a2a2a',px+22,py-16,4,4);break;
  }
}
function drawTrain(x,px,py,t){
  const cars=4;for(let c=0;c<cars;c++){const ox=px+c*58;
    R(x,'#e8eef4',ox,py,56,22);R(x,'#2fae6b',ox,py+13,56,3);R(x,'#c8d2dc',ox,py+20,56,2);
    for(let i=0;i<5;i++){R(x,'#3a4a6a',ox+4+i*10,py+4,7,7);R(x,'#9fd4ff',ox+5+i*10,py+5,5,4);}
    R(x,'#2a2a2a',ox+8,py+22,8,3);R(x,'#2a2a2a',ox+40,py+22,8,3);
    if(c===0){R(x,'#2fae6b',ox,py,6,22);R(x,'#ffd84a',ox+1,py+15,3,2);}
  }
}
