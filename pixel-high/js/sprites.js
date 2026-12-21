'use strict';
// ===== Pixel High v2 · núcleo de arte: utilidades, personajes, retratos =====
const TS=16,OL='#1b1622';
function mkCanvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c;}
function R(x,c,a,b,w,h){if(w<=0||h<=0)return;x.fillStyle=c;x.fillRect(a|0,b|0,w|0,h|0);}
function hexRgb(h){h=String(h).replace('#','');if(h.length===3)h=h.split('').map(c=>c+c).join('');const n=parseInt(h,16);return[(n>>16)&255,(n>>8)&255,n&255];}
function toHex(a){return '#'+a.map(v=>Math.max(0,Math.min(255,Math.round(v))).toString(16).padStart(2,'0')).join('');}
function shade(h,a){return toHex(hexRgb(h).map(v=>v+a*255));}
function mix(a,b,t){const A=hexRgb(a),B=hexRgb(b);return toHex(A.map((v,i)=>v+(B[i]-v)*t));}
function hash(x,y,s){let h=(x*374761393+y*668265263+(s||0)*1442695041)|0;h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296;}
function rnd(a,b){return a+Math.floor(Math.random()*(b-a+1));}
function pick(a){return a[Math.floor(Math.random()*a.length)];}
// rampa de 4 tonos con desplazamiento de matiz (luces cálidas, sombras violáceas)
function ramp(c){return{hi:mix(c,'#fff2d6',0.24),b:c,sh:mix(c,'#2a1f3d',0.28),dk:mix(c,'#170f22',0.52)};}
function dith(x,c,a,b,w,h,ph){x.fillStyle=c;for(let j=0;j<h;j++)for(let i=(j+(ph||0))&1;i<w;i+=2)x.fillRect(a+i,b+j,1,1);}
function outlineCanvas(c,col){
  const x=c.getContext('2d'),W=c.width,H=c.height,d=x.getImageData(0,0,W,H),a=d.data,o=new Uint8ClampedArray(a);const k3=hexRgb(col||OL);
  for(let y=0;y<H;y++)for(let i=0;i<W;i++){const k=(y*W+i)*4;if(a[k+3]>0)continue;
    if((i>0&&a[k-1]>0)||(i<W-1&&a[k+7]>0)||(y>0&&a[k-W*4+3]>0)||(y<H-1&&a[k+W*4+3]>0)){o[k]=k3[0];o[k+1]=k3[1];o[k+2]=k3[2];o[k+3]=255;}}
  d.data.set(o);x.putImageData(d,0,0);return c;}
function disc(x,cx,cy,r,c){x.fillStyle=c;for(let j=-r;j<=r;j++){const w=Math.round(Math.sqrt(r*r-j*j));x.fillRect(cx-w,cy+j,w*2+1,1);}}
// glifos tipo kanji inventados (no son texto real)
function glyph(x,a,b,col,seed,s){s=s||5;const h=k=>hash(seed,k,77);
  if(h(1)<0.8)R(x,col,a,b,s,1);if(h(2)<0.7)R(x,col,a+(s>>1),b,1,s);if(h(3)<0.5)R(x,col,a,b+(s>>1),s,1);
  if(h(4)<0.5)R(x,col,a,b+s-1,s,1);if(h(5)<0.4)R(x,col,a,b,1,s);if(h(6)<0.4)R(x,col,a+s-1,b+1,1,s-1);if(h(7)<0.5)R(x,col,a+1,b+s-2,1,1);}

// ---------- opciones del creador ----------
const HAIR_STYLES=[['desp','Despeinado'],['pinchos','Pinchos shōnen'],['liso','Liso clásico'],['emo','Flequillo emo'],['melena','Melena rockera'],['coleta','Coleta samurái'],['rapado','Rapado']];
const OUTFITS=[['gakuran','Gakuran negro'],['blazer','Blazer con corbata'],['sudadera','Sudadera con capucha'],['chandal','Chándal deportivo'],['camisa','Camisa de verano']];
const ACCS=[['none','Ninguno'],['gafas','Gafas'],['cinta','Cinta en la frente'],['tirita','Tirita de pelea'],['auris','Auriculares'],['gorra','Gorra']];
const HAIR_COLORS=['#2a2230','#5a3a2c','#a8703c','#d8b866','#d6d2dc','#b04a58','#4a64a8','#4f9070','#d886a8','#7a5aa8'];
const EYE_COLORS=['#6a4430','#3a6ab0','#3a8a5a','#b03a4a','#7a4aa8','#c08a2a','#3a9aa8'];
const SKIN_TONES=['#f6dcc8','#ecc4a4','#d8a47e','#b98260','#8e5c40','#64402e'];
const OUTFIT_COLORS=['#262a40','#34446e','#3a3a42','#6e2e3a','#2f5a46','#cfcbd2','#c06a3a','#5a4a8e'];
const WHITE={hi:'#fbf8f0',b:'#e6e0d6',sh:'#b8aeb2',dk:'#857a8c'};
function pantsOf(of,O){return ramp({gakuran:mix(O.b,'#141018',0.3),blazer:'#4a4e62',sudadera:'#3e5478',chandal:O.b,camisa:'#3a3e52',suit:mix(O.b,'#141018',0.25),yankii:'#2e2c34',shop:'#3a3e52',apron:'#5a4a5e'}[of]||'#3a3a44');}
function shoesOf(of){return ramp((of==='chandal'||of==='sudadera'||of==='shop')?'#d8d2c8':'#2e2632');}

// ---------- SPRITE DE PERSONAJE 24x39 (≈2.7 cabezas) ----------
const SPR_W=24,SPR_H=39;
const SprCache={};
function lookKey(c){return [c.skin,c.hair,c.hairColor,c.eyes,c.outfit,c.outfitColor,c.acc,c.female?1:0].join('|');}
// pose: 0..3 ciclo de paseo, 4/5 respiración en reposo
function charSprite(cfg,dir,pose){
  const key=lookKey(cfg)+'|'+dir+'|'+pose;let c=SprCache[key];if(c)return c;
  c=mkCanvas(SPR_W,SPR_H);const x=c.getContext('2d');
  if(dir===3){x.translate(SPR_W,0);x.scale(-1,1);x.drawImage(charSprite(cfg,2,pose),0,0);}
  else{drawChar(x,cfg,dir,pose);outlineCanvas(c);}
  SprCache[key]=c;return c;
}
function drawChar(x,cfg,dir,pose){
  const bob=(pose===1||pose===3)?-1:0,br=pose===5?1:0;
  const S=ramp(cfg.skin),H=ramp(cfg.hairColor),O=ramp(cfg.outfitColor),E=ramp(cfg.eyes);
  const st=cfg.hair,of=cfg.outfit,fem=!!cfg.female,acc=cfg.acc;
  const P=pantsOf(of,O),SH=shoesOf(of),SK=ramp(of==='apron'?O.b:'#2f3352');
  const p=(a,b,w,h,c)=>R(x,c,a,b+3,w,h),pu=(a,b,w,h,c)=>p(a,b+bob,w,h,c),ph=(a,b,w,h,c)=>p(a,b+bob+br,w,h,c);
  const tri=(cx,by,h,c)=>{for(let i=0;i<h;i++){const w=Math.max(1,Math.round((h-i)*0.7));ph(cx-(w>>1),by-i,w,1,c);}};
  const T=(of==='camisa'||of==='sailor')?WHITE:O, A=of==='camisa'?WHITE:O;
  const longB={melena:7,long:13,twin:4,bob:3}[st]||0;
  const legState=pose===0?[1,-1]:pose===2?[-1,1]:[0,0];
  const pink='#e48f92',mouth='#8a4450';
  if(dir===0||dir===1){
    // pelo largo por detrás
    if(dir===0&&longB)ph(5,9,14,longB+3,H.sh);
    if(st==='twin'&&dir===0){ph(1,6,4,17,H.b);ph(1,6,1,15,H.hi);ph(19,6,4,17,H.sh);ph(1,6,4,2,'#d0607a');ph(19,6,4,2,'#d0607a');}
    if(st==='ponyf'&&dir===0){ph(18,4,4,13,H.sh);ph(18,4,4,2,WHITE.b);}
    // piernas
    [[8,legState[dir===0?0:1]],[12,legState[dir===0?1:0]]].forEach(([lx,s],k)=>{
      const top=24,bot=s===1?31:s===-1?29:30;
      if(fem){p(lx,top,4,bot-top+1,S.b);p(lx+3,top,1,bot-top+1,S.sh);p(lx,bot-2,4,3,WHITE.b);p(lx+3,bot-2,1,3,WHITE.sh);}
      else{p(lx,top,4,bot-top+1,P.b);p(lx+3,top,1,bot-top+1,P.sh);if(k===0)p(lx,top,1,3,P.hi);p(lx,bot-1,4,1,P.sh);}
      p(lx,bot+1,4,2,SH.b);p(lx,bot+1,2,1,SH.hi);p(lx,bot+2,4,1,SH.dk);
    });
    if(fem){pu(6,21,12,5,SK.b);pu(6,21,12,1,SK.hi);[7,10,13,16].forEach(i=>pu(i,22,1,4,SK.sh));pu(16,21,2,5,SK.sh);pu(6,25,12,1,SK.dk);}
    // torso
    pu(7,14,10,10,T.b);pu(7,14,10,1,T.hi);pu(15,15,2,9,T.sh);pu(16,16,1,8,T.dk);pu(8,15,1,4,T.hi);
    pu(10,21,1,2,T.sh);pu(13,20,1,2,T.sh);
    if(!fem&&of!=='yankii')pu(7,23,10,1,P.dk);
    // brazos con balanceo
    const la=pose===0?-1:pose===2?1:0,ra=-la;
    pu(5,15,2,8+la,A.b);pu(5,15,1,3,A.hi);pu(17,15,2,8+ra,A.sh);pu(18,16,1,6+ra,A.dk);
    if(of==='camisa'){pu(5,18,2,5+la,S.b);pu(17,18,2,5+ra,S.sh);}
    pu(5,23+la,2,2,S.b);pu(17,23+ra,2,2,S.sh);
    if(dir===0){
      switch(of){
        case 'gakuran':pu(9,14,6,2,O.dk);pu(9,14,6,1,O.sh);pu(11,16,2,8,O.sh);[17,19,21].forEach(r=>{pu(11,r,1,1,'#e0b050');pu(12,r,1,1,'#a87a30');});break;
        case 'blazer':case 'suit':pu(10,14,4,4,WHITE.b);pu(11,14,2,6,of==='suit'?'#2f3e66':'#b8434a');pu(11,19,2,1,of==='suit'?'#1f2a4a':'#86303a');pu(9,14,1,5,O.hi);pu(14,14,1,5,O.dk);if(of==='blazer')pu(8,18,1,1,'#e0b050');break;
        case 'sudadera':pu(7,14,10,2,O.sh);pu(10,16,1,3,WHITE.b);pu(13,16,1,3,WHITE.b);pu(9,20,6,3,O.sh);pu(9,20,6,1,O.dk);break;
        case 'chandal':pu(7,14,1,10,WHITE.b);pu(16,14,1,10,WHITE.sh);pu(11,14,1,10,O.hi);pu(9,14,6,1,WHITE.b);break;
        case 'camisa':pu(11,15,2,6,O.b);pu(11,15,2,1,O.hi);pu(10,14,4,1,WHITE.sh);pu(8,17,2,1,WHITE.sh);break;
        case 'sailor':pu(6,14,12,3,'#2f3352');pu(9,17,6,1,'#2f3352');pu(6,16,12,1,WHITE.hi);pu(10,16,4,2,'#c0485a');pu(11,18,2,1,'#90303e');break;
        case 'apron':pu(8,16,8,9,WHITE.b);pu(14,16,2,9,WHITE.sh);pu(8,14,1,2,WHITE.b);pu(15,14,1,2,WHITE.sh);pu(10,18,4,2,WHITE.sh);break;
        case 'yankii':pu(9,14,6,10,WHITE.b);pu(13,14,2,10,WHITE.sh);pu(8,14,1,13,O.hi);pu(15,14,1,13,O.dk);pu(7,23,3,4,O.b);pu(14,23,3,4,O.sh);pu(10,17,3,2,'#b8434a');break;
        case 'shop':pu(7,16,10,1,WHITE.b);pu(9,14,6,1,WHITE.b);pu(14,18,2,2,'#e8c860');break;
      }
    }else{
      if(of==='sailor'){pu(6,14,12,5,'#2f3352');pu(6,18,12,1,WHITE.hi);}
      if(of==='sudadera'){pu(7,14,10,4,O.sh);pu(8,17,8,1,O.dk);}
      pu(11,16,1,7,T.sh);
    }
    pu(10,12,4,2,S.sh);
    // cabeza
    if(dir===1){
      ph(8,0,8,1,H.b);ph(6,1,12,1,H.b);ph(5,2,14,10,H.b);ph(16,3,3,9,H.sh);ph(7,11,10,1,H.sh);ph(8,1,4,1,H.hi);ph(7,2,5,1,H.hi);ph(9,6,1,3,H.sh);ph(13,5,1,4,H.sh);
      if(longB)ph(5,12,14,longB,H.b),ph(16,12,3,longB,H.sh);
      if(st==='twin'){ph(1,5,4,17,H.b);ph(19,5,4,17,H.sh);ph(1,5,4,2,'#d0607a');ph(19,5,4,2,'#d0607a');}
      if(st==='ponyf'||st==='coleta'){ph(10,-1,4,3,H.sh);ph(10,1,4,1,st==='coleta'?'#b8434a':WHITE.b);if(st==='ponyf')ph(10,2,4,14,H.b),ph(12,2,2,14,H.sh);}
      if(st==='bun')ph(9,-2,6,4,H.b),ph(10,-2,2,1,H.hi);
      if(st==='pinchos'){tri(7,1,4,H.b);tri(11,0,5,H.b);tri(15,1,4,H.b);tri(4,4,3,H.b);tri(19,4,3,H.sh);}
      if(st==='desp'){ph(7,-1,1,1,H.b);ph(11,-1,2,1,H.b);ph(15,-1,1,1,H.b);ph(4,3,1,2,H.b);ph(19,3,1,2,H.sh);}
      if(st==='rapado'){ph(5,2,14,10,H.sh);dith(x,H.b,5,2+3+bob+br,14,9,0);ph(7,11,10,1,S.sh);}
    }else{
      ph(7,2,10,10,S.b);ph(6,4,12,7,S.b);ph(9,12,6,1,S.b);ph(16,5,2,6,S.sh);ph(15,11,2,1,S.sh);ph(9,12,6,1,S.sh);ph(10,12,4,1,S.b);
      if(st==='rapado'||st==='liso'||st==='coleta'){ph(5,7,1,3,S.b);ph(18,7,1,3,S.sh);}
      // ojos
      const eye=ex=>{ph(ex,7,3,1,OL);ph(ex,8,1,1,'#ffffff');ph(ex+1,8,2,1,E.dk);ph(ex,9,3,1,E.b);ph(ex+1,9,1,1,E.hi);};
      eye(8);eye(13);if(fem){ph(7,7,1,1,OL);ph(16,7,1,1,OL);}
      ph(12,10,1,1,S.sh);ph(11,11,2,1,mouth);ph(8,10,1,1,pink);ph(15,10,1,1,pink);
      // pelo
      if(st==='rapado'){ph(7,1,10,1,H.sh);ph(6,2,12,3,H.sh);dith(x,H.b,6,2+3+bob+br,12,3,1);ph(7,5,10,1,H.sh);}
      else{
        ph(8,0,8,1,H.b);ph(6,1,12,1,H.b);ph(5,2,14,4,H.b);
        if(st!=='coleta'&&st!=='bun'){ph(5,6,2,4,H.b);ph(17,6,2,4,H.sh);}
        ph(16,2,3,4,H.sh);ph(8,1,3,1,H.hi);ph(7,2,5,1,H.hi);ph(14,2,2,1,H.hi);ph(6,5,12,1,H.sh);
        const sb=a=>a.forEach(([sx,w,l])=>{ph(sx,5,w,l,H.b);ph(sx+w-1,5,1,Math.max(1,l-1),H.sh);});
        switch(st){
          case 'desp':sb([[6,2,3],[8,2,2],[10,2,3],[12,1,2],[13,2,3],[15,2,2],[17,1,3]]);ph(7,-1,1,1,H.b);ph(11,-1,2,1,H.b);ph(15,-1,1,1,H.b);ph(4,3,1,2,H.b);ph(19,3,1,2,H.sh);break;
          case 'pinchos':sb([[6,2,3],[9,2,4],[12,2,3],[14,2,4],[17,1,3]]);tri(7,1,4,H.b);tri(11,0,5,H.b);tri(15,1,4,H.sh);tri(4,4,3,H.b);tri(19,4,3,H.sh);ph(11,-3,1,2,H.hi);break;
          case 'liso':ph(6,5,12,2,H.b);ph(9,6,1,1,H.sh);ph(13,6,1,1,H.sh);ph(5,6,2,6,H.b);ph(17,6,2,6,H.sh);ph(10,5,1,1,H.dk);break;
          case 'emo':ph(11,5,7,4,H.b);ph(12,9,5,1,H.b);ph(16,5,2,5,H.sh);ph(13,6,1,3,H.sh);sb([[6,2,2],[8,2,3]]);break;
          case 'melena':ph(4,5,3,13,H.b);ph(17,5,3,13,H.sh);sb([[6,3,3],[9,2,2],[13,2,2],[15,3,3]]);break;
          case 'coleta':sb([[7,2,2],[10,4,1],[14,2,2]]);ph(10,-1,4,3,H.b);ph(10,-1,2,1,H.hi);ph(10,1,4,1,'#b8434a');break;
          case 'long':case 'twin':ph(6,5,12,2,H.b);ph(6,7,1,1,H.b);ph(17,7,1,1,H.sh);if(st==='long'){ph(4,5,3,17,H.b);ph(17,5,3,17,H.sh);}else{ph(5,5,2,6,H.b);ph(17,5,2,6,H.sh);}break;
          case 'bob':ph(6,5,12,2,H.b);ph(4,5,3,8,H.b);ph(17,5,3,8,H.sh);ph(5,12,2,1,H.b);ph(17,12,2,1,H.sh);break;
          case 'ponyf':sb([[6,3,3],[9,3,4],[12,2,3],[14,4,2]]);ph(5,6,2,5,H.b);break;
          case 'bun':ph(6,5,12,1,H.b);sb([[6,2,2],[16,2,2]]);ph(9,-2,6,4,H.b);ph(10,-2,2,1,H.hi);ph(13,-1,2,3,H.sh);break;
        }
      }
    }
  }else{ // perfil izquierdo
    if(longB)ph(11,9,8,longB+3,H.sh);
    if(st==='twin')ph(14,6,4,16,H.sh),ph(14,6,4,2,'#d0607a');
    if(st==='ponyf')ph(16,4,4,14,H.sh),ph(16,4,4,2,WHITE.b);
    const near=pose===2?'back':'front';
    if(pose===0||pose===2){
      // natural angled stride: back leg first, then front leg
      const drawLeg=(front,isNear)=>{
        const col=fem?(isNear?S.b:S.sh):(isNear?P.b:P.sh);
        const sock=isNear?WHITE.b:WHITE.sh;
        if(front){
          p(9,23,4,3,col);p(8,26,3,3,col);p(7,29,3,2,fem?sock:col);
          p(5,31,5,2,isNear?SH.b:SH.sh);if(isNear)p(5,31,2,1,SH.hi);p(5,32,5,1,SH.dk);
        }else{
          p(10,23,4,3,col);p(11,26,3,3,col);p(12,29,3,2,fem?sock:col);
          p(12,31,5,2,isNear?SH.b:SH.sh);p(12,32,5,1,SH.dk);
        }
      };
      if(near==='front'){drawLeg(false,false);drawLeg(true,true);}
      else{drawLeg(true,false);drawLeg(false,true);}
    }else{
      const col=fem?S:P;p(11,23,3,8,col.sh);p(9,23,3,8,col.b);if(fem)p(9,28,5,3,WHITE.b);p(8,31,6,2,SH.b);p(8,31,2,1,SH.hi);p(8,32,6,1,SH.dk);
    }
    if(fem){pu(7,21,10,5,SK.b);pu(14,21,3,5,SK.sh);pu(7,25,10,1,SK.dk);}
    pu(8,14,8,10,T.b);pu(14,15,2,9,T.sh);pu(8,15,1,6,T.hi);
    if(of==='blazer'||of==='suit'||of==='yankii')pu(8,14,2,9,of==='yankii'?WHITE.b:WHITE.b),pu(8,15,1,4,of==='blazer'?'#b8434a':of==='suit'?'#2f3e66':WHITE.b);
    if(of==='gakuran')pu(8,14,6,2,O.dk),pu(8,17,1,1,'#e0b050'),pu(8,20,1,1,'#e0b050');
    if(of==='sailor')pu(11,14,5,4,'#2f3352'),pu(7,16,2,2,'#c0485a');
    if(of==='apron')pu(7,16,3,9,WHITE.b);
    if(!fem&&of!=='yankii')pu(8,23,8,1,P.dk);
    const ax=pose===0?7:pose===2?13:10;
    pu(ax,15,3,8,A.sh);pu(ax,15,1,4,A.b);if(of==='camisa')pu(ax,18,3,5,S.sh);pu(ax,23,3,2,S.b);
    pu(10,12,4,2,S.sh);
    // cabeza perfil
    ph(7,2,10,10,S.b);ph(6,5,2,5,S.b);ph(5,8,1,2,S.b);ph(8,12,5,1,S.b);ph(13,9,3,3,S.sh);
    ph(7,7,2,1,OL);ph(7,8,1,1,'#ffffff');ph(8,8,1,1,E.dk);ph(7,9,2,1,E.b);if(fem)ph(6,7,1,1,OL);
    ph(6,11,2,1,mouth);ph(9,10,1,1,pink);
    if(st==='rapado'){ph(8,1,9,1,H.sh);ph(7,2,11,4,H.sh);dith(x,H.b,7,2+3+bob+br,11,4,0);ph(14,6,4,4,H.sh);}
    else{
      ph(8,0,8,1,H.b);ph(6,1,12,1,H.b);ph(6,2,13,4,H.b);ph(11,6,8,6,H.b);ph(16,3,3,9,H.sh);ph(6,6,3,2,H.b);ph(5,6,1,1,H.b);ph(8,1,4,1,H.hi);ph(7,2,5,1,H.hi);ph(13,7,1,4,H.sh);
      if(st==='melena')ph(11,12,8,6,H.b);
      if(st==='long')ph(11,12,8,12,H.b);
      if(st==='bob')ph(11,12,8,2,H.b);
      if(st==='emo')ph(5,5,5,4,H.b);
      if(st==='pinchos'){tri(8,1,4,H.b);tri(12,0,5,H.b);tri(16,1,5,H.sh);tri(19,5,4,H.sh);}
      if(st==='desp'){ph(9,-1,2,1,H.b);ph(14,-1,1,1,H.b);ph(19,4,1,2,H.sh);}
      if(st==='coleta'){ph(13,-1,4,3,H.b);ph(13,1,4,1,'#b8434a');ph(17,2,3,5,H.sh);}
      if(st==='bun')ph(13,-2,5,4,H.b);
    }
    if(st==='rapado'||st==='liso'||st==='coleta'||st==='desp'||st==='pinchos'){ph(12,7,2,3,S.b);ph(13,8,1,1,S.sh);}
  }
  // accesorios
  const G='#3a3446';
  if(acc==='gafas'){if(dir===0){ph(7,7,5,1,G);ph(12,7,5,1,G);ph(7,7,1,4,G);ph(11,7,1,4,G);ph(12,7,1,4,G);ph(16,7,1,4,G);ph(7,10,5,1,G);ph(12,10,5,1,G);ph(8,8,1,1,'#ffffff');}
    else if(dir===2){ph(6,7,4,1,G);ph(6,10,4,1,G);ph(6,7,1,4,G);ph(9,7,1,4,G);ph(10,8,3,1,G);}}
  if(acc==='cinta'){if(dir===0)ph(5,4,14,1,'#b8434a'),ph(5,3,14,1,'#d0646a');else if(dir===1)ph(5,4,14,2,'#b8434a'),ph(10,6,4,4,'#9a343c');else ph(6,4,13,2,'#b8434a'),ph(18,5,3,5,'#9a343c');}
  if(acc==='tirita'){if(dir===0)ph(13,10,3,1,'#e6c9a0'),ph(14,10,1,1,'#c8a880');else if(dir===2)ph(8,10,3,1,'#e6c9a0');}
  if(acc==='auris'){ph(5,0,14,1,G);if(dir===2)ph(11,6,3,4,'#c85a78'),ph(11,6,1,2,'#e888a0');else{ph(3,6,2,4,'#c85a78');ph(19,6,2,4,'#a84a66');}}
  if(acc==='gorra'){const g=ramp('#4a6a9a');ph(6,0,12,1,g.b);ph(5,1,14,4,g.b);ph(7,1,4,1,g.hi);ph(15,1,4,4,g.sh);if(dir===0)ph(5,5,14,1,g.dk);else if(dir===2)ph(2,4,6,1,g.dk);else ph(6,5,12,1,g.sh);}
}

// ---------- GATO ----------
const CatCache={};
function catSprite(frame,dir){const k=frame+'|'+dir;if(CatCache[k])return CatCache[k];
  const c=mkCanvas(22,18),x=c.getContext('2d'),w='#efe8dc',ws='#c8bcb4',o='#d08a48',os='#a86a38';
  R(x,w,5,8,11,6);R(x,ws,5,12,11,2);R(x,o,10,8,4,3);R(x,os,12,10,2,1);
  R(x,w,2,3,8,7);R(x,ws,7,6,3,4);R(x,w,2,1,2,2);R(x,w,7,1,2,2);R(x,'#e8a0a8',2,2,1,1);R(x,'#e8a0a8',8,2,1,1);R(x,o,6,3,3,2);
  R(x,OL,3,5,1,2);R(x,OL,6,5,1,2);R(x,'#e8a0a8',4,7,2,1);
  R(x,w,5,14,2,2);R(x,w,13,14,2,2);
  const t=frame%2;R(x,o,15,4+t,2,6);R(x,os,16,4+t,1,6);R(x,o,16,3+t,2,2);
  outlineCanvas(c);
  if(dir===3){const f=mkCanvas(22,18),fx=f.getContext('2d');fx.translate(22,0);fx.scale(-1,1);fx.drawImage(c,0,0);CatCache[k]=f;return f;}
  CatCache[k]=c;return c;}

// ---------- RETRATOS 48x48 con emociones ----------
const PortCache={};
function getPortrait(look,emo,cat){emo=emo||'neutral';const k=(cat?'cat':lookKey(look))+'|'+emo;if(PortCache[k])return PortCache[k];
  const c=mkCanvas(48,48),x=c.getContext('2d');if(cat)drawCatPortrait(x,emo);else drawPortraitArt(x,look,emo);outlineCanvas(c);PortCache[k]=c;return c;}
function drawPortrait(cv,look,cat,emo){const x=cv.getContext('2d');x.imageSmoothingEnabled=false;x.clearRect(0,0,cv.width,cv.height);if(!look&&!cat)return;x.drawImage(getPortrait(look,emo,cat),0,0,48,48,0,0,cv.width,cv.height);}
function drawCatPortrait(x,emo){
  const w=ramp('#efe8dc'),o=ramp('#d08a48'),r=(a,b,ww,h,c)=>R(x,c,a,b,ww,h);
  r(10,36,28,12,w.b);r(30,38,8,10,w.sh);
  // pointed triangular cat ears
  for(let i=0;i<9;i++){
    const ew=Math.max(2,9-i);
    r(9,12-i,ew,1,w.b);
    r(39-ew,12-i,ew,1,w.sh);
    if(i>=1&&i<=5){const iw=Math.max(1,6-i);r(11,12-i,iw,1,'#e8a0a8');r(37-iw,12-i,iw,1,'#d88890');}
  }
  r(8,12,32,24,w.b);r(34,14,6,20,w.sh);r(11,10,26,4,w.b);r(15,10,11,7,o.b);r(16,10,4,2,o.hi);
  if(emo==='happy'){r(14,22,6,2,OL);r(13,24,2,1,OL);r(19,24,2,1,OL);r(28,22,6,2,OL);r(27,24,2,1,OL);r(33,24,2,1,OL);}
  else{r(14,19,6,7,'#4a8a5a');r(15,20,4,5,'#7ac08a');r(16,21,2,3,OL);r(15,20,2,2,'#ffffff');r(28,19,6,7,'#4a8a5a');r(29,20,4,5,'#7ac08a');r(30,21,2,3,OL);r(29,20,2,2,'#ffffff');}
  r(22,27,4,2,'#e08890');r(23,29,2,2,OL);r(20,31,3,1,OL);r(25,31,3,1,OL);
  r(2,26,8,1,w.dk);r(2,29,8,1,w.dk);r(38,26,8,1,w.dk);r(38,29,8,1,w.dk);
  if(emo==='blush'){r(11,27,5,2,'#ef9aa0');r(32,27,5,2,'#ef9aa0');}
}
function drawPortraitArt(x,look,emo){
  const S=ramp(look.skin),H=ramp(look.hairColor),O=ramp(look.outfitColor),E=ramp(look.eyes);
  const st=look.hair,of=look.outfit,fem=!!look.female,acc=look.acc;const r=(a,b,w,h,c)=>R(x,c,a,b,w,h);
  const strand=(x0,w,len,c,cs)=>{for(let i=0;i<len;i++){const ww=Math.max(1,Math.round(w*(1-i/len)));r(x0+((w-ww)>>1),12+i,ww,1,c);}if(cs)r(x0+w-1,12,1,Math.floor(len*0.55),cs);};
  const triUp=(cx,by,h,w,c)=>{for(let i=0;i<h;i++){const ww=Math.max(1,Math.round(w*(1-i/h)));r(cx-(ww>>1),by-i,ww,1,c);}};
  const T=(of==='camisa'||of==='sailor')?WHITE:O;
  // pelo trasero
  if(st==='melena'){r(5,14,9,32,H.sh);r(34,14,9,32,H.dk);r(6,14,2,28,H.b);}
  if(st==='long'){r(6,14,8,34,H.sh);r(34,14,8,34,H.dk);r(7,16,2,30,H.b);}
  if(st==='twin'){r(0,10,7,38,H.b);r(1,12,2,30,H.hi);r(41,10,7,38,H.sh);r(0,10,7,3,'#d0607a');r(41,10,7,3,'#b04a66');}
  if(st==='ponyf'){r(37,6,9,34,H.sh);r(38,8,3,28,H.b);r(36,6,7,3,WHITE.b);}
  if(st==='coleta'){r(36,10,6,12,H.sh);}
  // busto
  r(11,38,26,2,T.b);r(5,40,38,8,T.b);r(34,40,9,8,T.sh);r(36,38,2,2,T.sh);r(8,40,8,1,T.hi);r(15,43,1,5,T.sh);r(33,42,1,6,T.dk);r(40,42,3,6,T.dk);
  r(20,31,8,8,S.sh);r(20,35,3,4,S.b);r(20,32,8,2,S.dk);
  switch(of){
    case 'gakuran':r(17,35,14,6,O.dk);r(17,35,14,1,O.sh);r(18,36,12,1,O.b);r(23,41,2,7,O.sh);[42,46].forEach(y=>{r(23,y,2,2,'#e0b050');r(24,y+1,1,1,'#a87a30');});break;
    case 'blazer':case 'suit':r(19,38,10,10,WHITE.b);r(26,38,3,10,WHITE.sh);r(22,38,4,10,of==='suit'?'#2f3e66':'#b8434a');r(22,38,4,2,of==='suit'?'#3f4e78':'#d05a60');r(16,38,4,10,O.hi);r(28,38,4,10,O.dk);if(of==='blazer'){r(11,43,3,3,'#e0b050');}break;
    case 'sudadera':r(14,36,20,5,O.sh);r(16,37,16,2,O.dk);r(20,41,1,6,WHITE.b);r(27,41,1,6,WHITE.sh);r(20,46,1,1,'#c0b8a8');break;
    case 'chandal':r(18,36,12,4,WHITE.b);r(23,40,1,8,O.hi);r(24,40,1,8,O.dk);r(6,41,2,7,WHITE.b);r(40,41,2,7,WHITE.sh);break;
    case 'camisa':r(17,36,6,5,WHITE.hi);r(25,36,6,5,WHITE.sh);r(22,39,4,9,O.b);r(22,39,4,1,O.hi);r(11,44,5,1,WHITE.sh);break;
    case 'sailor':r(8,38,32,7,'#2f3352');r(14,44,20,1,'#2f3352');r(8,43,32,1,WHITE.hi);r(19,40,10,6,'#2f3352');r(20,41,8,4,WHITE.b);r(20,44,8,4,'#c0485a');r(22,44,4,4,'#90303e');break;
    case 'apron':r(15,40,18,8,WHITE.b);r(29,40,4,8,WHITE.sh);r(15,38,2,2,WHITE.b);r(31,38,2,2,WHITE.sh);r(18,36,12,3,O.sh);break;
    case 'yankii':r(18,38,12,10,WHITE.b);r(26,38,4,10,WHITE.sh);r(14,38,5,10,O.hi);r(29,38,5,10,O.dk);r(22,42,2,2,'#e0e0e8');r(24,44,2,1,'#c0c0c8');break;
    case 'shop':r(18,36,12,3,WHITE.b);r(30,42,6,3,'#e8c860');r(31,43,4,1,'#a88a30');break;
  }
  // cara
  r(13,11,22,4,S.b);r(12,14,24,13,S.b);r(13,27,22,3,S.b);r(15,30,18,1,S.b);r(17,31,14,1,S.b);r(20,32,8,1,S.b);
  r(32,15,4,12,S.sh);r(33,27,2,3,S.sh);r(29,30,4,1,S.sh);r(27,31,4,1,S.sh);r(24,32,4,1,S.sh);r(14,22,2,3,S.hi);
  r(9,20,3,6,S.b);r(10,21,1,4,S.sh);r(36,20,3,6,S.sh);r(37,21,1,4,S.dk);
  r(12,12,24,4,S.sh);r(13,16,22,1,mix(S.b,S.sh,0.5));
  // gorro/cinta debajo del flequillo
  if(st==='rapado'){r(13,5,22,2,H.sh);r(11,7,26,7,H.sh);dith(x,H.b,11,6,26,8,0);r(12,13,24,1,H.sh);}
  else{
    r(17,3,14,1,H.b);r(14,4,20,1,H.b);r(12,5,24,1,H.b);r(10,6,28,4,H.b);r(9,10,30,4,H.b);
    r(33,6,5,8,H.sh);r(36,9,3,5,H.dk);r(16,6,6,1,H.hi);r(14,7,10,1,H.hi);r(13,8,4,1,H.hi);r(27,7,4,1,H.hi);r(29,8,3,1,H.hi);r(20,9,1,3,H.sh);r(26,8,1,4,H.sh);
    const shortS=st==='desp'||st==='pinchos'||st==='liso'||st==='emo'||st==='coleta'||st==='ponyf'||st==='bun';
    if(shortS){r(9,13,4,7,H.b);r(9,13,1,7,H.sh);r(35,13,4,7,H.sh);r(10,20,2,2,H.b);r(36,20,2,2,H.sh);}
    else{r(8,13,6,20,H.b);r(8,13,2,20,H.sh);r(34,13,6,20,H.sh);r(38,13,2,20,H.dk);}
  }
  if(acc==='gorra'){const g=ramp('#4a6a9a');r(11,2,26,10,g.b);r(13,3,8,2,g.hi);r(31,3,6,9,g.sh);r(22,5,5,3,WHITE.b);r(8,11,32,3,g.dk);r(8,11,32,1,g.sh);}
  if(acc==='cinta'){r(9,9,30,3,'#b8434a');r(9,9,30,1,'#d8666c');r(37,8,5,5,'#9a343c');r(40,12,3,8,'#86303a');}
  // flequillo según estilo
  switch(st){
    case 'desp':[[11,5,8],[15,5,10],[19,5,7],[23,5,10],[27,5,8],[31,5,9],[34,3,6]].forEach(a=>strand(a[0],a[1],a[2],H.b,H.sh));triUp(15,4,4,4,H.b);triUp(25,3,4,4,H.b);triUp(32,5,4,4,H.sh);break;
    case 'pinchos':[[11,6,9],[16,6,11],[21,6,8],[26,6,11],[31,6,9]].forEach(a=>strand(a[0],a[1],a[2],H.b,H.sh));triUp(13,6,7,7,H.b);triUp(20,5,8,8,H.b);triUp(28,5,8,8,H.b);triUp(35,7,7,6,H.sh);triUp(8,12,6,5,H.b);triUp(39,12,6,5,H.sh);r(20,0,1,3,H.hi);r(13,1,1,3,H.hi);break;
    case 'liso':r(12,12,24,6,H.b);for(let i=12;i<36;i+=4){r(i,18,2,1,H.b);r(i+3,14,1,4,H.sh);}r(22,12,1,4,H.dk);break;
    case 'emo':strand(11,4,6,H.b,H.sh);strand(15,4,7,H.b,H.sh);for(let y=12;y<29;y++){const a=Math.round(19+(y-12)*0.55),b=y>24?37-(y-24)*2:37;r(a,y,b-a+1,1,H.b);}for(let y=14;y<26;y+=3)r(Math.round(22+(y-12)*0.55),y,6,1,H.sh);break;
    case 'melena':[[12,6,9],[17,5,7]].forEach(a=>strand(a[0],a[1],a[2],H.b,H.sh));[[26,5,7],[30,6,9]].forEach(a=>strand(a[0],a[1],a[2],H.b,H.sh));r(23,11,2,3,S.sh);break;
    case 'coleta':[[13,5,5],[19,5,4],[25,5,5],[30,5,4]].forEach(a=>strand(a[0],a[1],a[2],H.b,H.sh));r(19,0,10,5,H.b);r(20,0,4,1,H.hi);r(19,4,10,1,'#b8434a');break;
    case 'long':case 'twin':case 'bob':r(12,12,24,6,H.b);for(let i=12;i<36;i+=3)r(i,18,2,1,H.b);r(12,18,3,(st==='bob'?8:12),H.b);r(33,18,3,(st==='bob'?8:12),H.sh);if(st==='bob'){r(8,13,6,18,H.b);r(34,13,6,18,H.sh);}break;
    case 'ponyf':[[12,6,8],[17,6,9],[22,6,7],[27,6,6],[32,4,5]].forEach(a=>strand(a[0],a[1],a[2],H.b,H.sh));r(12,18,3,9,H.b);break;
    case 'bun':r(12,12,24,4,H.b);[[12,4,7],[32,4,7]].forEach(a=>strand(a[0],a[1],a[2],H.b,H.sh));r(18,0,12,6,H.b);r(19,1,5,1,H.hi);r(26,2,3,4,H.sh);break;
  }
  // cejas
  const B=H.dk;
  if(emo==='angry'){r(15,14,2,1,B);r(17,15,2,1,B);r(19,16,2,1,B);r(31,14,2,1,B);r(29,15,2,1,B);r(27,16,2,1,B);}
  else if(emo==='blush'){r(15,16,2,1,B);r(17,15,2,1,B);r(19,14,2,1,B);r(31,16,2,1,B);r(29,15,2,1,B);r(27,14,2,1,B);}
  else if(emo==='happy'){r(16,14,4,1,B);r(15,15,1,1,B);r(20,15,1,1,B);r(28,14,4,1,B);r(27,15,1,1,B);r(32,15,1,1,B);}
  else{r(15,15,6,1,B);r(27,15,6,1,B);}
  // ojos
  const eyeN=(ex,right,gaze)=>{r(ex+1,19,6,1,OL);r(ex,20,7,1,OL);r(right?ex+7:ex-1,21,1,1,OL);if(fem){r(right?ex+7:ex-1,19,1,2,OL);}
    r(ex,21,1,4,'#f4efe6');r(ex+6,21,1,4,'#f4efe6');const g=gaze||0;
    r(ex+1+g,21,5,5,E.b);r(ex+1+g,21,5,2,E.dk);r(ex+2+g,24,3,2,E.hi);r(ex+3+g,22,1,2,OL);r(ex+1+g,21,2,2,'#ffffff');r(ex+5+g,24,1,1,'#ffffff');r(ex+2,26,3,1,S.dk);};
  if(emo==='happy'){[15,26].forEach(ex=>{r(ex+2,21,3,2,OL);r(ex+1,22,1,2,OL);r(ex+5,22,1,2,OL);r(ex,23,1,2,OL);r(ex+6,23,1,2,OL);});}
  else{eyeN(15,false,emo==='blush'?-1:0);eyeN(26,true,emo==='blush'?-1:0);
    if(emo==='angry'){r(18,21,4,1,OL);r(20,22,2,1,OL);r(26,21,4,1,OL);r(26,22,2,1,OL);}}
  if(acc==='gafas'){const g='#2e2838';const box=(a,b,w,h)=>{r(a,b,w,1,g);r(a,b+h-1,w,1,g);r(a,b,1,h,g);r(a+w-1,b,1,h,g);};box(13,18,10,10);box(25,18,10,10);r(23,21,2,1,g);r(10,21,3,1,g);r(35,21,3,1,g);r(15,26,2,1,'#ffffff');r(27,26,2,1,'#ffffff');}
  r(24,27,1,2,S.sh);r(25,28,1,1,S.dk);
  const M='#7a3a44';
  if(emo==='happy'){r(19,29,1,1,OL);r(28,29,1,1,OL);r(20,30,8,1,OL);r(21,31,6,2,'#6a2a36');r(23,32,3,1,'#d4707c');}
  else if(emo==='angry'){r(20,30,8,3,OL);r(21,31,6,1,'#f4efe6');r(23,31,1,1,'#c8c0b8');r(25,31,1,1,'#c8c0b8');}
  else if(emo==='blush'){r(21,31,2,1,M);r(23,30,2,1,M);r(25,31,2,1,M);}
  else{r(22,31,4,1,M);r(21,30,1,1,S.sh);}
  const bl=(a,str)=>{if(str)r(a,27,6,2,'#ef9a9a');for(let i=0;i<3;i++)r(a+i*2,27,1,2,'#d86a7a');};
  if(emo==='blush'){bl(14,1);bl(28,1);r(37,13,2,4,'#a8d4e8');r(36,15,4,2,'#a8d4e8');r(37,13,1,1,'#ffffff');}
  else if(emo==='happy'||fem){bl(14,0);bl(28,0);}
  if(emo==='angry'){const a='#c8404c';r(36,6,1,3,a);r(39,6,1,3,a);r(36,10,1,3,a);r(39,10,1,3,a);r(34,8,2,1,a);r(40,8,2,1,a);r(34,11,2,1,a);r(40,11,2,1,a);}
  if(acc==='tirita'){r(28,26,6,3,'#e6c9a0');r(30,26,2,3,'#c8a880');r(29,27,1,1,'#b89870');r(32,27,1,1,'#b89870');}
  if(acc==='auris'){r(10,1,28,2,'#3a3446');r(8,3,2,3,'#3a3446');r(38,3,2,3,'#3a3446');r(4,17,6,12,'#c85a78');r(5,18,2,4,'#e888a0');r(38,17,6,12,'#a84a66');}
}
