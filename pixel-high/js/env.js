'use strict';
// ===== Pixel High v2 · entorno: tilesets, edificios, decorado, interiores =====
const C={g1:'#36563c',g2:'#456c45',g3:'#557f4e',g4:'#6c995c',g5:'#8db26c',
 st0:'#5e5752',st1:'#776e66',st2:'#8f8578',st3:'#a99e8c',st4:'#c4b9a2',
 rd0:'#2e2d38',rd1:'#383744',rd2:'#42414f',rdL:'#bdb49a',
 w0:'#1e3a52',w1:'#27506c',w2:'#336684',w3:'#4f86a0',w4:'#8fbcc6',
 sd1:'#a8906e',sd2:'#bea47e',sd3:'#d2bc92',dt1:'#8e7052',dt2:'#a3845e',dt3:'#b8996c',
 wd0:'#3e2a22',wd1:'#573a2a',wd2:'#714c34',wd3:'#8d6442',wd4:'#ab825a',
 sk1:'#8e5068',sk2:'#b56e86',sk3:'#d896a8',sk4:'#efc0c8',warm:'#f2b45a',warm2:'#ffd98a'};
const BAYER=[[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]];
const bay=(i,j)=>BAYER[j&3][i&3]/16;
function pix(x,i,j,c){x.fillStyle=c;x.fillRect(i,j,1,1);}
function boxO(x,a,b,w,h,c){R(x,c||OL,a,b,w,1);R(x,c||OL,a,b+h-1,w,1);R(x,c||OL,a,b,1,h);R(x,c||OL,a+w-1,b,1,h);}

// ---------- variantes de tiles base (16x16, generadas píxel a píxel una vez) ----------
const TVC={};
function tileVar(name,v){const k=name+v;if(TVC[k])return TVC[k];const c=mkCanvas(16,16),x=c.getContext('2d');TGEN[name](x,v);TVC[k]=c;return c;}
const TGEN={
  grass(x,v){for(let j=0;j<16;j++)for(let i=0;i<16;i++){const n=hash((i>>2)+v*5,(j>>2),3)*0.6+hash(i,j,v+9)*0.4+bay(i,j)*0.25;pix(x,i,j,n<0.38?C.g2:n>0.86?C.g4:C.g3);}
    for(let t=0;t<3;t++){const tx=1+Math.floor(hash(v,t,1)*14),ty=2+Math.floor(hash(t,v,2)*12);pix(x,tx,ty-1,C.g5);pix(x,tx-1,ty,C.g4);pix(x,tx+1,ty,C.g4);pix(x,tx,ty+1,C.g1);}
    if(v===5){pix(x,4,5,'#e8dcc8');pix(x,11,10,'#e0b860');}},
  path(x,v){R(x,C.st2,0,0,16,16);for(let j=0;j<16;j++)for(let i=0;i<16;i++){const n=hash(i,j,v+20);if(n<0.12)pix(x,i,j,C.st1);else if(n>0.9)pix(x,i,j,C.st3);}
    R(x,C.st1,0,0,16,1);R(x,C.st1,0,8,16,1);R(x,C.st1,0,0,1,8);R(x,C.st1,8,0,1,8);R(x,C.st1,4,8,1,8);R(x,C.st1,12,8,1,8);
    R(x,C.st3,1,1,7,1);R(x,C.st3,9,1,7,1);R(x,C.st3,5,9,7,1);R(x,C.st3,0,9,4,1);R(x,C.st3,13,9,3,1);
    if(v===2){pix(x,10,4,C.st0);pix(x,11,5,C.st0);pix(x,11,6,C.st0);}if(v===3){dith(x,C.st1,2,11,3,3,0);}},
  road(x,v){R(x,C.rd1,0,0,16,16);for(let j=0;j<16;j++)for(let i=0;i<16;i++){const n=hash(i,j,v+40);if(n<0.18)pix(x,i,j,C.rd0);else if(n>0.86)pix(x,i,j,C.rd2);}if(v===1)pix(x,6,9,'#5a5866');},
  sand(x,v){R(x,C.sd2,0,0,16,16);for(let j=0;j<16;j++)for(let i=0;i<16;i++){const n=hash(i,j,v+60)+bay(i,j)*0.2;if(n<0.2)pix(x,i,j,C.sd1);else if(n>1.0)pix(x,i,j,C.sd3);}if(v===2){pix(x,9,6,'#e8dcc8');pix(x,10,6,'#c8b8a0');}if(v===3){pix(x,4,11,C.st2);pix(x,5,11,C.st1);}},
  dirt(x,v){R(x,C.dt2,0,0,16,16);for(let j=0;j<16;j++)for(let i=0;i<16;i++){const n=hash(i,j,v+80)+bay(i,j)*0.2;if(n<0.2)pix(x,i,j,C.dt1);else if(n>1.0)pix(x,i,j,C.dt3);}if(v===1){pix(x,3,5,C.dt1);pix(x,4,5,C.dt1);pix(x,9,11,C.dt1);pix(x,10,11,C.dt1);}},
  plaza(x,v){R(x,'#a29d92',0,0,16,16);R(x,'#b8b3a6',0,0,15,1);R(x,'#b8b3a6',0,0,1,15);R(x,'#86817a',15,0,1,16);R(x,'#86817a',0,15,16,1);for(let i=0;i<4;i++)pix(x,2+Math.floor(hash(v,i,3)*12),2+Math.floor(hash(i,v,4)*12),'#96918a');},
  rail(x,v){for(let j=0;j<16;j++)for(let i=0;i<16;i++){const n=hash(i,j,v+90);pix(x,i,j,n<0.3?'#5e5850':n<0.7?'#726a60':'#8a8276');}
    [1,9].forEach(a=>{R(x,C.wd1,a,0,5,16);R(x,C.wd2,a,0,5,1);R(x,C.wd0,a+4,0,1,16);});R(x,'#4a4652',0,3,16,2);R(x,'#b8b8c4',0,3,16,1);R(x,'#4a4652',0,11,16,2);R(x,'#b8b8c4',0,11,16,1);},
  bridge(x,v){R(x,C.wd2,0,0,16,16);for(let j=0;j<16;j+=4){R(x,C.wd3,0,j,16,1);R(x,C.wd1,0,j+3,16,1);pix(x,2,j+1,C.wd0);pix(x,13,j+1,C.wd0);}for(let i=0;i<10;i++)pix(x,Math.floor(hash(i,v,5)*16),Math.floor(hash(v,i,6)*16),C.wd1);},
  flower(x,v){x.drawImage(tileVar('grass',v),0,0);const cols=['#e3a3b4','#e8dcc8','#e0b860','#a890c8'];for(let k=0;k<3;k++){const fx=2+Math.floor(hash(k,v,7)*11),fy=2+Math.floor(hash(v,k,8)*11),c=cols[(k+v)%4];pix(x,fx,fy-1,c);pix(x,fx-1,fy,c);pix(x,fx+1,fy,c);pix(x,fx,fy+1,c);pix(x,fx,fy,'#7a5a3a');pix(x,fx+1,fy+2,C.g1);}}
};
const WaterC={};
function waterTile(f,top,bot){const k=f+''+top+bot;if(WaterC[k])return WaterC[k];const c=mkCanvas(16,16),x=c.getContext('2d');
  for(let j=0;j<16;j++)for(let i=0;i<16;i++){const n=hash((i>>2),(j>>1),5)*0.5+bay(i,j)*0.5;pix(x,i,j,n<0.35?C.w0:n<0.8?C.w1:C.w2);}
  for(let k2=0;k2<4;k2++){const wx=(Math.floor(hash(k2,1,9)*16)+f*3)%16,wy=2+k2*4;R(x,C.w3,wx,wy,3,1);R(x,C.w3,(wx+3)%16,wy,1,1);if(k2%2===f)pix(x,(wx+1)%16,wy-1,C.w4);}
  if(top){R(x,C.w3,0,0,16,2);for(let i=0;i<16;i++)if((i+f)%3===0)pix(x,i,1,C.w4);dith(x,'#d8e4e0',0,0,16,1,f);}
  if(bot){R(x,C.w2,0,14,16,2);for(let i=0;i<16;i++)if((i+f)%3===1)pix(x,i,14,C.w4);dith(x,'#d8e4e0',0,15,16,1,f);}
  WaterC[k]=c;return c;}

// ---------- ventanas, tejados, carteles ----------
function windowPane(x,a,b,w,h,wins,cur,night){
  R(x,'#3a3446',a-1,b-1,w+2,h+2);
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){const t=j/h+bay(i,j)*0.3;pix(x,a+i,b+j,t<0.45?'#2c3752':t<0.9?'#3c4e6e':'#506888');}
  for(let k=0;k<h;k++){const xx=a+w-2-k;if(xx>=a&&xx<a+w)pix(x,xx,b+k,'#7890ac');if(xx+1>=a&&xx+1<a+w)pix(x,xx+1,b+k,'#62789a');}
  if(cur){const cr=ramp(cur);R(x,cr.b,a,b,2,h);R(x,cr.sh,a+1,b+1,1,h-1);R(x,cr.b,a+w-2,b,2,h);R(x,cr.sh,a+w-2,b+1,1,h-1);R(x,cr.hi,a,b,w,1);}
  R(x,'#3a3446',a+(w>>1),b,1,h);R(x,'#cfc6b4',a-1,b+h+1,w+2,1);R(x,'#7a7060',a-1,b+h+2,w+2,1);
  if(wins)wins.push([a,b,w,h,cur?'#ffcf7a':'#ffd98a']);
}
function roofTiles(x,a,b,w,h,col){const P=ramp(col);R(x,P.b,a,b,w,h);
  for(let yy=b+1,row=0;yy<b+h-2;yy+=4,row++){R(x,P.hi,a,yy,w,1);R(x,P.sh,a,yy+2,w,1);for(let xx=a+(row&1)*2;xx<a+w;xx+=4){pix(x,xx,yy+3,P.dk);pix(x,xx,yy+2,P.dk);}}
  R(x,P.dk,a,b+h-2,w,2);for(let xx=a+1;xx<a+w-1;xx+=4)R(x,P.sh,xx,b+h-2,2,1);}
function signBoard(x,a,b,w,h,bg,fg,seed,vert,gs){R(x,shade(bg,-0.25),a-1,b-1,w+2,h+2);R(x,bg,a,b,w,h);R(x,mix(bg,'#ffffff',0.15),a,b,w,1);gs=gs||5;
  if(vert){for(let k=0;k*(gs+2)+2<h-1;k++)glyph(x,a+((w-gs)>>1),b+2+k*(gs+2),fg,seed+k,gs);}else{for(let k=0;k*(gs+2)+2<w-1;k++)glyph(x,a+2+k*(gs+2),b+((h-gs)>>1),fg,seed+k,gs);}}
function acUnit(x,a,b){R(x,'#d8d4cc',a,b,11,8);R(x,'#b0aaa4',a,b+7,11,1);R(x,'#ece8e0',a,b,11,1);disc(x,a+4,b+4,2,'#8a847e');pix(x,a+4,b+4,'#5a5452');R(x,'#9a948e',a+8,b+2,2,1);R(x,'#9a948e',a+8,b+4,2,1);boxO(x,a-1,b-1,13,10);R(x,'#8a847e',a+11,b+3,3,1);}

// ---------- EDIFICIOS ----------
function drawBuildingV2(x,b,ox,oy,wins,lights){
  const W=b.w*16,H=b.h*16,dx=(b.door.x-b.x)*16;
  // sombra proyectada
  x.fillStyle='rgba(22,12,34,0.35)';x.fillRect(ox+4,oy+H,W,5);x.fillRect(ox+W,oy+8,4,H-3);
  if(b.type==='house'){
    const rh=Math.round(H*0.5),wall=ramp(b.wall);
    R(x,wall.b,ox+1,oy+rh,W-2,H-rh);for(let yy=oy+rh+2;yy<oy+H-4;yy+=3)R(x,wall.sh,ox+1,yy,W-2,1);R(x,wall.hi,ox+1,oy+rh,2,H-rh-4);R(x,wall.sh,ox+W-4,oy+rh,3,H-rh);
    x.fillStyle='rgba(22,12,34,0.35)';x.fillRect(ox+1,oy+rh,W-2,3);
    R(x,C.st1,ox+1,oy+H-4,W-2,4);R(x,C.st2,ox+1,oy+H-4,W-2,1);for(let i=ox+4;i<ox+W;i+=7)pix(x,i,oy+H-2,C.st0);
    roofTiles(x,ox-2,oy+3,W+4,rh-3,b.roof);const rr=ramp(b.roof);R(x,rr.dk,ox+3,oy,W-6,4);R(x,rr.sh,ox+3,oy,W-6,1);R(x,rr.dk,ox,oy,4,5);R(x,rr.dk,ox+W-4,oy,4,5);pix(x,ox,oy,rr.hi);pix(x,ox+W-1,oy,rr.hi);
    windowPane(x,ox+6,oy+rh+6,12,10,wins,b.cur||'#c8a070');if(W>=80)windowPane(x,ox+W-19,oy+rh+6,12,10,wins,b.cur2||'#a8b0c0');
    // puerta corredera genkan
    const dX=ox+dx+2;R(x,C.wd0,dX-1,oy+H-17,14,17);R(x,C.wd2,dX,oy+H-16,12,16);for(let yy=oy+H-15;yy<oy+H-1;yy+=3){R(x,'#d8d0bc',dX+1,yy,4,2);R(x,'#d8d0bc',dX+7,yy,4,2);}R(x,C.wd1,dX+6,oy+H-16,1,16);
    R(x,'#f0d890',dX+13,oy+H-21,2,2);lights.push([dX+14,oy+H-20,20,'warm']);
    signBoard(x,dX-7,oy+H-14,4,7,'#e8e0cc','#3a3446',b.x*7,true,2);
    if(b.id==='home'||b.id==='n1')acUnit(x,ox+W-14,oy+H-13);
    R(x,'#8a8a90',ox+2,oy+rh,2,H-rh-4);R(x,'#aaaab0',ox+2,oy+rh,1,H-rh-4);
    boxO(x,ox-3,oy,W+6,rh+1);boxO(x,ox,oy+rh,W,H-rh);
  }else if(b.type==='school'){
    const f=ramp('#c4beb2');R(x,f.b,ox,oy+8,W,H-8);
    for(let j=oy+8;j<oy+H;j++)for(let i=ox;i<ox+W;i++){const n=hash(i,j,4);if(n<0.06)pix(x,i,j,f.sh);else if(n>0.97)pix(x,i,j,f.hi);}
    R(x,'#4a4e5a',ox-2,oy+4,W+4,5);R(x,'#5e6270',ox-2,oy+4,W+4,1);for(let i=ox-2;i<ox+W+2;i+=5)R(x,'#6a6e7a',i,oy,1,4);R(x,'#6a6e7a',ox-2,oy,W+4,1);
    [oy+44,oy+80].forEach(y=>{R(x,f.sh,ox,y,W,2);R(x,f.hi,ox,y+2,W,1);});
    for(let fl=0;fl<3;fl++)for(let i=0;i<b.w;i++){const wx=ox+i*16+3,wy=oy+18+fl*36;if(fl===2&&Math.abs(i*16-dx)<24)continue;if(fl===0&&(i===6))continue;
      windowPane(x,wx,wy,10,14,wins,(i+fl)%3===0?'#d8d0b0':null);for(let k=wy+17;k<wy+24&&k<oy+H;k++)if(hash(i,k,fl)<0.4)pix(x,wx+2+Math.floor(hash(k,i,2)*6),k,f.sh);}
    const cx=ox+W/2;disc(x,cx,oy+14,8,OL);disc(x,cx,oy+14,7,'#e8e4d8');disc(x,cx,oy+14,5,'#f4f0e6');R(x,OL,cx,oy+9,1,5);R(x,OL,cx,oy+14,4,1);pix(x,cx,oy+14,'#b8434a');
    // pancarta vertical
    R(x,'#3a3446',ox+20,oy+9,12,1);R(x,'#ece6da',ox+21,oy+10,10,44);R(x,'#c8c0b0',ox+29,oy+10,2,44);for(let k=0;k<5;k++)glyph(x,ox+23,oy+13+k*8,'#8a2e38',k+50,6);R(x,'#ece6da',ox+21,oy+54,2,2);R(x,'#ece6da',ox+29,oy+54,2,2);
    R(x,'#3a3446',ox+W-34,oy+9,12,1);R(x,'#ece6da',ox+W-33,oy+10,10,36);for(let k=0;k<4;k++)glyph(x,ox+W-31,oy+13+k*8,'#2e4a7a',k+60,6);
    // entrada
    const ex=ox+dx-16;R(x,'#545866',ex-6,oy+H-30,44,5);R(x,'#6a6e7c',ex-6,oy+H-30,44,1);x.fillStyle='rgba(22,12,34,0.4)';x.fillRect(ex-6,oy+H-25,44,3);
    R(x,'#3a3446',ex-1,oy+H-25,34,25);for(let i=0;i<4;i++){const gx=ex+i*8;for(let j=0;j<24;j++)for(let k=0;k<7;k++)pix(x,gx+k,oy+H-24+j,(j/24+bay(k,j)*0.3)<0.6?'#3c4e6e':'#56708e');R(x,'#7890ac',gx+5,oy+H-24,1,24);}
    lights.push([ex+16,oy+H-12,28,'cool']);
    signBoard(x,ex+40,oy+H-26,8,22,'#2e2a36','#d8b868',8,true,4);
    R(x,C.st3,ex-4,oy+H-2,40,2);
    boxO(x,ox-3,oy-1,W+6,H+1);
  }else if(b.type==='konbini'){
    const f=ramp('#d8d4cc');R(x,f.b,ox,oy+4,W,H-4);R(x,'#7a7670',ox-1,oy,W+2,4);R(x,'#9a968e',ox-1,oy,W+2,1);
    R(x,'#ece8e0',ox,oy+4,W,14);R(x,'#4f8f6a',ox,oy+10,W,2);R(x,'#d08a4a',ox,oy+12,W,2);R(x,'#4a6aa0',ox,oy+14,W,2);
    R(x,'#ffffff',ox+4,oy+5,12,12);boxO(x,ox+4,oy+5,12,12,'#4a6aa0');R(x,'#b8434a',ox+7,oy+7,6,2);R(x,'#b8434a',ox+11,oy+9,2,6);R(x,'#4f8f6a',ox+7,oy+12,3,2);
    for(let k=0;k<6;k++)glyph(x,ox+22+k*8,oy+5,'#3a3446',k+20,4);
    const gy=oy+22,gh=H-26;
    for(const [a,w] of [[ox+3,dx-5],[ox+dx+17,W-dx-20]]){if(w<4)continue;R(x,'#3a3446',a-1,gy-1,w+2,gh+2);R(x,'#e8f0e8',a,gy,w,gh);R(x,'#fff8e0',a,gy,w,2);
      for(let s=0;s<3;s++){const sy=gy+5+s*10;R(x,'#9a9aa6',a,sy+6,w,1);for(let i=a+1;i<a+w-1;i+=2)R(x,['#c8584a','#e0b050','#5a9a6a','#5a7ab0','#d886a8','#e8e0cc'][Math.floor(hash(i,sy,3)*6)],i,sy+2,1,4);}
      for(let k=0;k<gh;k++){const xx=a+w-3-k;if(xx>=a)pix(x,xx,gy+k,'rgba(255,255,255,0.5)');}
      R(x,'#d886a8',a+2,gy+gh-10,6,8);R(x,'#ffffff',a+3,gy+gh-9,4,2);wins.push([a,gy,w,gh,'#fff4d0']);}
    R(x,'#3a3446',ox+dx+1,oy+H-20,14,20);R(x,'#cfe0e4',ox+dx+2,oy+H-19,12,19);R(x,'#9ab0b8',ox+dx+7,oy+H-19,2,19);R(x,'#ffffff',ox+dx+3,oy+H-18,1,8);
    lights.push([ox+W/2,oy+H-10,40,'cool']);boxO(x,ox-1,oy,W+2,H);
  }else if(b.type==='ramen'){
    const wd=ramp(C.wd1);R(x,wd.b,ox+1,oy+16,W-2,H-16);for(let i=ox+3;i<ox+W;i+=4)R(x,wd.sh,i,oy+16,1,H-16);R(x,wd.hi,ox+1,oy+16,W-2,1);
    roofTiles(x,ox-3,oy+2,W+6,15,'#3e3848');R(x,'#2a2632',ox-3,oy,W+6,3);
    const lat=(a,bb,w,h)=>{R(x,'#2a1e18',a-1,bb-1,w+2,h+2);R(x,'#e8c890',a,bb,w,h);for(let i=a+2;i<a+w;i+=3)R(x,C.wd1,i,bb,1,h);for(let j=bb+2;j<bb+h;j+=3)R(x,C.wd1,a,j,w,1);wins.push([a,bb,w,h,'#ffc070']);};
    lat(ox+5,oy+24,16,12);lat(ox+W-21,oy+24,16,12);
    const dX=ox+dx;R(x,'#1e1612',dX+1,oy+H-18,14,18);R(x,'#3a2a20',dX+2,oy+H-17,12,17);
    R(x,'#2e3a5a',dX-3,oy+H-24,22,10);for(let k=0;k<3;k++){R(x,'#24304c',dX-3+k*7+6,oy+H-24,1,10);}glyph(x,dX+1,oy+H-22,'#e8e0cc',3,5);glyph(x,dX+9,oy+H-22,'#e8e0cc',4,5);R(x,C.wd3,dX-4,oy+H-25,24,1);
    [[dX-10,oy+H-24],[dX+20,oy+H-24]].forEach(([lx,ly])=>{R(x,'#b8433a',lx,ly+1,6,8);R(x,'#d8604a',lx+1,ly+1,4,8);R(x,'#2a2632',lx+1,ly,4,1);R(x,'#2a2632',lx+1,ly+9,4,1);glyph(x,lx+1,ly+3,'#2a1e18',lx,3);lights.push([lx+3,ly+5,22,'red']);});
    signBoard(x,ox+W-8,oy+18,6,30,'#d8c8a0','#2a1e18',9,true,4);
    boxO(x,ox-4,oy-1,W+8,18);boxO(x,ox,oy+16,W,H-16);
  }else if(b.type==='arcade'){
    const f=ramp('#2e2438');R(x,f.b,ox,oy+4,W,H-4);for(let j=oy+4;j<oy+H;j++)for(let i=ox;i<ox+W;i++)if(hash(i,j,8)<0.08)pix(x,i,j,f.sh);
    R(x,'#1e1828',ox-1,oy,W+2,5);R(x,'#3a2e48',ox+4,oy+7,W-8,13);boxO(x,ox+4,oy+7,W-8,13,'#1e1828');
    for(let k=0;k<8;k++)glyph(x,ox+8+k*10,oy+10,'#6a4a6a',k+70,6);
    [[ox+4,'#5ac0c8'],[ox+W-26,'#e06a9a']].forEach(([a,c],k)=>{R(x,'#1e1828',a-1,oy+25,24,24);R(x,'#141020',a,oy+26,22,22);for(let i=0;i<5;i++)R(x,c,a+2+Math.floor(hash(i,k,3)*16),oy+28+Math.floor(hash(k,i,4)*16),3,2);wins.push([a,oy+26,22,22,c]);});
    R(x,'#d8b868',ox+30,oy+25,10,14);R(x,'#b04a58',ox+31,oy+27,8,6);R(x,'#ffffff',ox+33,oy+28,2,2);R(x,'#5a7ab0',ox+31,oy+34,8,3);
    R(x,'#1e1828',ox+dx+1,oy+H-20,14,20);R(x,'#4a3a6a',ox+dx+2,oy+H-19,12,19);R(x,'#7a6a9a',ox+dx+7,oy+H-19,1,19);
    boxO(x,ox-1,oy,W+2,H);
  }else if(b.type==='station'){
    const f=ramp('#bab4aa');R(x,f.b,ox,oy+12,W,H-12);for(let j=oy+12;j<oy+H;j++)for(let i=ox;i<ox+W;i++)if(hash(i,j,6)<0.05)pix(x,i,j,f.sh);
    R(x,'#3e4452',ox-5,oy+2,W+10,9);R(x,'#545a6a',ox-5,oy+2,W+10,2);R(x,'#2a2e3a',ox-5,oy+9,W+10,2);x.fillStyle='rgba(22,12,34,0.35)';x.fillRect(ox,oy+11,W,3);
    R(x,'#34507a',ox+8,oy+15,W-16,9);R(x,'#4a6a98',ox+8,oy+15,W-16,1);disc(x,ox+14,oy+19,3,'#ffffff');disc(x,ox+14,oy+19,2,'#4f8f6a');for(let k=0;k<9;k++)glyph(x,ox+22+k*9,oy+17,'#f0ece4',k+80,5);
    disc(x,ox+W-10,oy+32,5,OL);disc(x,ox+W-10,oy+32,4,'#f0ece4');R(x,OL,ox+W-10,oy+29,1,3);R(x,OL,ox+W-10,oy+32,2,1);
    windowPane(x,ox+6,oy+30,12,12,wins,null);windowPane(x,ox+22,oy+30,12,12,wins,null);
    const ex=ox+dx-12;R(x,'#3a3446',ex-1,oy+H-25,42,25);for(let j=0;j<24;j++)for(let k=0;k<40;k++)pix(x,ex+k,oy+H-24+j,(j/24+bay(k,j)*0.3)<0.55?'#3c4e6e':'#56708e');
    for(let k=0;k<5;k++){R(x,'#8a8a96',ex+3+k*8,oy+H-11,3,11);R(x,'#5ac0c8',ex+3+k*8,oy+H-11,3,1);}R(x,'#fff4d0',ex,oy+H-24,40,1);wins.push([ex,oy+H-24,40,13,'#e8f4ff']);
    lights.push([ex+20,oy+H-10,36,'cool']);boxO(x,ox-6,oy+1,W+12,11);boxO(x,ox,oy+11,W,H-11);
  }else if(b.type==='shrine'){
    R(x,C.st1,ox,oy+H-8,W,8);R(x,C.st2,ox,oy+H-8,W,1);for(let i=ox+3;i<ox+W;i+=8)R(x,C.st0,i,oy+H-7,1,7);
    R(x,'#5a3a2e',ox+5,oy+18,W-10,H-26);for(let i=ox+7;i<ox+W-6;i+=3)R(x,'#4a2e24',i,oy+18,1,H-26);
    [ox+4,ox+W/2-1,ox+W-7].forEach(px=>{R(x,'#b8433a',px,oy+17,3,H-24);R(x,'#d8604a',px,oy+17,1,H-24);R(x,'#2a2632',px,oy+H-9,3,2);});
    roofTiles(x,ox-4,oy+4,W+8,14,'#34303e');R(x,'#24202c',ox+2,oy,W-4,5);R(x,'#d8b060',ox+W/2-2,oy+1,4,3);
    R(x,'#24202c',ox-6,oy+14,3,2);R(x,'#24202c',ox-7,oy+12,2,2);R(x,'#24202c',ox+W+3,oy+14,3,2);R(x,'#24202c',ox+W+5,oy+12,2,2);
    R(x,'#c8b07a',ox+2,oy+19,W-4,3);for(let i=ox+2;i<ox+W-2;i+=3)pix(x,i,oy+20,'#9a8456');
    for(let k=0;k<4;k++){const sx=ox+8+k*((W-18)/3);R(x,'#f4f0e8',sx,oy+22,2,2);R(x,'#f4f0e8',sx+1,oy+24,2,2);R(x,'#f4f0e8',sx,oy+26,2,2);}
    R(x,'#c0485a',ox+W/2-1,oy+22,2,10);R(x,'#f4f0e8',ox+W/2-1,oy+24,2,1);R(x,'#f4f0e8',ox+W/2-1,oy+28,2,1);disc(x,ox+W/2,oy+21,2,'#d8b060');
    R(x,C.wd1,ox+W/2-8,oy+H-16,16,8);R(x,C.wd3,ox+W/2-8,oy+H-16,16,2);for(let i=0;i<5;i++)R(x,C.wd0,ox+W/2-7+i*3,oy+H-13,1,4);glyph(x,ox+W/2-2,oy+H-13,'#e8d8a0',2,3);
    lights.push([ox+W/2,oy+22,18,'warm']);boxO(x,ox-5,oy-1,W+10,20);
  }
}
const SignNeon={};

// ---------- PROPS (sprites prerenderizados) ----------
function blobTree(x,W,Hh,blobs,cols,seed){
  for(let j=0;j<Hh;j++)for(let i=0;i<W;i++){let best=0,bl=null;for(const b of blobs){const d=Math.hypot(i-b[0],(j-b[1])*1.05);const v=1-d/b[2];if(v>best){best=v;bl=b;}}
    if(!bl)continue;const nx=(i-bl[0])/bl[2],ny=(j-bl[1])/bl[2];let l=0.5-(nx*0.55+ny*0.75)*0.5+best*0.25+bay(i,j)*0.22-0.11+(hash(i,j,seed)-0.5)*0.12;
    const edge=best<0.12&&hash(i,j,seed+1)<0.5;if(edge&&best<0.06)continue;pix(x,i,j,l<0.32?cols[0]:l<0.52?cols[1]:l<0.72?cols[2]:cols[3]);}}
const PropC={};
function propSprite(p){const k=p.t+'|'+(p.v%4);if(PropC[k])return PropC[k];let c,ox=0,oy=0;const v=p.v%4;
  const mk=(w,h,a,b)=>{c=mkCanvas(w,h);ox=a;oy=b;return c.getContext('2d');};
  switch(p.t){
  case 'sakura':case 'tree':{const x=mk(44,52,-14,-35),sk=p.t==='sakura';
    R(x,C.wd1,20,30,5,21);R(x,C.wd2,20,30,2,21);R(x,C.wd0,24,32,1,19);R(x,C.wd1,17,48,10,3);R(x,C.wd1,14,32,7,2);R(x,C.wd1,25,30,6,2);
    const bl=[[22,16,12],[12,22,9],[32,22,9],[22,25,10],[15,11,7],[29,11,7]].map(b=>[b[0]+(hash(v,b[0],1)*3|0)-1,b[1],b[2]]);
    blobTree(x,44,40,bl,sk?[C.sk1,C.sk2,C.sk3,C.sk4]:[C.g1,C.g2,C.g4,C.g5],v+1);
    if(sk)for(let i=0;i<10;i++)pix(x,6+Math.floor(hash(i,v,3)*32),6+Math.floor(hash(v,i,4)*28),'#fbe4e8');
    else for(let i=0;i<6;i++)pix(x,8+Math.floor(hash(i,v,3)*28),8+Math.floor(hash(v,i,4)*24),'#a8c878');
    break;}
  case 'bush':{const x=mk(18,16,-1,0);blobTree(x,18,15,[[6,9,6],[12,9,6],[9,6,6]],[C.g1,C.g2,C.g3,C.g4],v+7);if(v%2){pix(x,5,7,'#e3a3b4');pix(x,12,9,'#e8dcc8');pix(x,9,5,'#e3a3b4');}break;}
  case 'lamp':{const x=mk(18,46,0,-30);R(x,'#3a3446',7,8,3,36);R(x,'#5a5466',7,8,1,36);R(x,'#3a3446',5,42,7,3);R(x,'#3a3446',8,4,7,2);R(x,'#3a3446',13,4,2,4);R(x,'#4a4456',10,7,7,3);R(x,'#ffe8b0',11,10,5,2);R(x,'#5a5466',10,7,7,1);break;}
  case 'pole':{const x=mk(22,66,-3,-50);R(x,'#7a7470',9,2,4,64);R(x,'#9a948e',9,2,1,64);R(x,'#5a5452',12,2,1,64);R(x,'#4a4456',1,8,20,2);R(x,'#d8d4cc',2,6,2,2);R(x,'#d8d4cc',18,6,2,2);R(x,'#d8d4cc',10,0,2,2);
    R(x,'#8a8a92',13,16,6,9);R(x,'#aaaab2',13,16,6,1);R(x,'#6a6a72',18,16,1,9);for(let i=26;i<60;i+=5)R(x,'#5a5452',10,i,2,1);R(x,'#d8b860',8,40,6,5);glyph(x,9,40,'#3a3446',v,4);break;}
  case 'vending':{const x=mk(16,30,0,-14),col=ramp(v%2?'#3a5a9a':'#a83a44');R(x,col.b,1,0,14,30);R(x,col.hi,1,0,14,1);R(x,col.sh,12,1,3,29);R(x,'#dfe8ea',3,3,9,14);
    for(let r2=0;r2<3;r2++)for(let i=0;i<4;i++){const cc=['#c8584a','#e0b050','#5a9a6a','#5a7ab0','#d886a8','#8a5a3a'][(r2*4+i+v)%6];R(x,cc,4+i*2,4+r2*5,1,3);pix(x,4+i*2,4+r2*5,'#ffffff');}
    for(let i=0;i<4;i++)R(x,'#e8c860',4+i*2,8+0,1,1);R(x,'#2a2632',3,19,9,1);R(x,'#c8c0b8',11,19,2,4);R(x,'#1e1828',3,23,9,4);R(x,'#3a3446',3,23,9,1);glyph(x,4,0,'#ffffff',v,2);break;}
  case 'mailbox':{const x=mk(14,24,1,-8),r=ramp('#b83a3a');R(x,r.b,2,2,10,15);R(x,r.b,3,1,8,1);R(x,r.hi,3,2,2,13);R(x,r.sh,10,2,2,15);R(x,'#1e1828',4,6,6,1);R(x,'#ece6da',4,9,6,4);glyph(x,5,9,'#b83a3a',3,4);R(x,'#3a3446',5,17,4,7);R(x,'#2a2632',2,16,10,1);break;}
  case 'bench':{const x=mk(16,14,0,2);R(x,C.wd2,1,2,14,3);R(x,C.wd3,1,2,14,1);R(x,C.wd2,1,6,14,3);R(x,C.wd3,1,6,14,1);R(x,'#3a3446',2,9,2,5);R(x,'#3a3446',12,9,2,5);R(x,'#3a3446',2,1,1,8);R(x,'#3a3446',13,1,1,8);break;}
  case 'sign':{const x=mk(16,24,0,-8);R(x,C.wd1,7,10,2,14);signBoard(x,1,1,14,10,C.wd3,C.wd0,v+30,false,4);break;}
  case 'umbrella':{const x=mk(32,34,-8,-18);R(x,'#8a8a90',15,8,2,26);for(let j=0;j<9;j++){const w=6+j*3;for(let i=0;i<w;i++){const xx=16-(w>>1)+i;pix(x,xx,1+j,(Math.floor(i/(w/6))%2)?'#e8dcc8':'#b8505a');}}R(x,'#8a3a44',2,10,28,1);break;}
  case 'torii':{const x=mk(52,48,-2,-32),r=ramp('#b8433a');R(x,r.b,6,10,4,38);R(x,r.hi,6,10,1,38);R(x,r.sh,9,10,1,38);R(x,r.b,42,10,4,38);R(x,r.hi,42,10,1,38);R(x,r.sh,45,10,1,38);
    R(x,'#2a2632',5,44,6,4);R(x,'#2a2632',41,44,6,4);R(x,'#2a2632',1,2,50,3);R(x,'#2a2632',0,1,3,2);R(x,'#2a2632',49,1,3,2);R(x,r.b,3,5,46,3);R(x,r.hi,3,5,46,1);R(x,r.b,4,14,44,3);R(x,r.sh,4,16,44,1);R(x,'#2a2632',22,7,8,8);glyph(x,23,8,'#d8b060',5,6);break;}
  case 'bike':{const x=mk(24,18,-4,0),fc=['#5a7ab0','#b85a5a','#5a9a6a','#d8b868'][v];disc(x,5,12,4,'#2a2632');disc(x,5,12,3,'#8a8a92');disc(x,5,12,2,'#2a2632');disc(x,18,12,4,'#2a2632');disc(x,18,12,3,'#8a8a92');disc(x,18,12,2,'#2a2632');
    for(let i=0;i<9;i++){pix(x,6+i,11-Math.floor(i/3),fc);pix(x,9+i,8,fc);}R(x,fc,9,6,2,6);R(x,'#2a2632',8,5,4,1);R(x,fc,17,4,1,8);R(x,'#3a3446',15,3,4,1);R(x,'#c8c0b0',18,4,5,4);R(x,'#9a948e',18,7,5,1);break;}
  case 'trash':{const x=mk(16,18,0,-2);[[1,'#4a6aa0'],[8,'#5a8a5a']].forEach(([a,c2])=>{const r=ramp(c2);R(x,r.b,a,3,7,15);R(x,r.hi,a,3,7,1);R(x,r.sh,a+5,4,2,14);R(x,r.dk,a,2,7,2);R(x,'#ece6da',a+1,8,4,3);});break;}
  case 'planter':{const x=mk(16,18,0,-2);R(x,C.wd2,1,10,14,8);R(x,C.wd3,1,10,14,1);R(x,C.wd1,1,14,14,1);blobTree(x,16,12,[[5,8,4],[11,8,4],[8,6,4]],[C.g1,C.g2,C.g3,C.g4],v);[[4,5,'#e3a3b4'],[10,6,'#e0b860'],[7,4,'#e8dcc8'],[12,4,'#e3a3b4']].forEach(a=>{pix(x,a[0],a[1],a[2]);pix(x,a[0]+1,a[1],a[2]);});break;}
  case 'mirror':{const x=mk(16,36,0,-20);R(x,'#d8783a',7,10,2,26);R(x,'#f0985a',7,10,1,26);disc(x,8,6,6,'#d8783a');disc(x,8,6,5,'#8ab0c0');R(x,'#d8f0f0',5,3,3,2);pix(x,10,8,'#5a7a90');break;}
  case 'lantern':{const x=mk(16,28,0,-12);const s=ramp('#8e8a82');R(x,s.b,4,22,8,6);R(x,s.b,6,14,4,8);R(x,s.b,3,8,10,6);R(x,'#2a2632',6,10,4,3);R(x,'#ffd98a',7,10,2,2);R(x,s.b,1,4,14,4);R(x,s.hi,1,4,14,1);R(x,s.b,6,1,4,3);R(x,s.sh,11,4,4,4);break;}
  case 'capsule':{const x=mk(16,26,0,-10);for(let k=0;k<2;k++){const yy=k*12;R(x,k?'#5a7ab0':'#b8505a',2,yy+6,12,6);R(x,'#cfe4ea',3,yy,10,7);for(let i=0;i<5;i++)disc(x,5+Math.floor(hash(i,k,1)*6),yy+2+Math.floor(hash(k,i,2)*4),1,['#e06a9a','#e0b050','#5ac0c8','#7ab060'][i%4]);R(x,'#ffffff',4,yy+1,1,3);R(x,'#d8d4cc',6,yy+8,4,2);}break;}
  default:{const x=mk(16,16,0,0);R(x,'#ff00ff',4,4,8,8);}
  }
  outlineCanvas(c);PropC[k]={c,ox,oy};return PropC[k];
}
function lampLight(p){return p.t==='lamp'?[p.x*16+13,p.y*16-20,34,'warm']:p.t==='vending'?[p.x*16+8,p.y*16-6,18,'cool']:p.t==='lantern'?[p.x*16+8,p.y*16-1,14,'warm']:null;}

// ---------- TREN ----------
let TrainC=null;
function trainSprite(){if(TrainC)return TrainC;const c=mkCanvas(240,26),x=c.getContext('2d');
  for(let k=0;k<4;k++){const ox=k*60;const b=ramp('#d8d2c4');R(x,b.b,ox,1,58,21);R(x,b.hi,ox,1,58,1);R(x,b.sh,ox,18,58,4);R(x,'#4f8a6a',ox,14,58,3);R(x,'#3a6a52',ox,16,58,1);
    for(let i=0;i<5;i++){R(x,'#2c3752',ox+4+i*11,4,8,8);R(x,'#506888',ox+5+i*11,5,6,3);if(hash(i,k,2)<0.5){R(x,'#3a3446',ox+7+i*11,7,2,4);}}
    R(x,'#2a2632',ox+7,22,9,4);R(x,'#2a2632',ox+42,22,9,4);boxO(x,ox,0,58,22);if(k===0){R(x,'#3a6a52',ox+1,2,6,18);R(x,'#ffe8a0',ox+2,15,3,2);}}
  TrainC=c;return c;}

// ---------- capa estática de la ciudad ----------
const CROSS=[[16,16,'h'],[17,16,'h'],[16,17,'h'],[17,17,'h'],[22,16,'h'],[23,16,'h'],[22,17,'h'],[23,17,'h'],[19,14,'v'],[20,14,'v'],[19,19,'v'],[20,19,'v']];
function bakeTown(){
  const m=MAPS.town,W=m.w,Hh=m.h,c=mkCanvas(W*16,Hh*16),x=c.getContext('2d');const wins=[],lights=[];
  const T=(i,j)=>(i<0||j<0||i>=W||j>=Hh)?null:m.tile(i,j);const isG=t=>t==='grass'||t==='flower';const isR=t=>t==='road'||t==='roadH'||t==='roadV';
  for(let j=0;j<Hh;j++)for(let i=0;i<W;i++){const t=T(i,j),ox=i*16,oy=j*16,v=Math.floor(hash(i,j,7)*6);
    if(t==='water')continue;
    const base=isR(t)?'road':t==='platform'?'plaza':t==='grass'?'grass':t;
    x.drawImage(tileVar(base,base==='grass'?v:v%4),ox,oy);
    if(t==='platform'){R(x,'#c8a040',ox,oy+9,16,4);for(let k=0;k<16;k+=3)pix(x,ox+k+1,oy+10,'#a8842e');R(x,'#e8e4d8',ox,oy+13,16,1);R(x,'#3a3446',ox,oy+14,16,2);}
    if(t==='roadH'){for(let k=2;k<13;k++)if(hash(i*16+k,j,3)>0.12)pix(x,ox+k,oy+15,C.rdL);}
    if(t==='roadV'){for(let k=2;k<13;k++)if(hash(i,j*16+k,3)>0.12)pix(x,ox+15,oy+k,C.rdL);}
    // bordes vecinos
    const nb=[[0,-1],[0,1],[-1,0],[1,0]];
    nb.forEach(([dx2,dy2],d)=>{const n=T(i+dx2,j+dy2);if(n==null)return;
      if(!isG(t)&&isG(n)&&t!=='water'){for(let k=0;k<16;k++){const hgt=1+Math.floor(hash(i*16+k,j*16+d,5)*2.6);for(let q=0;q<hgt;q++){const px2=d<2?ox+k:(d===2?ox+q:ox+15-q),py2=d<2?(d===0?oy+q:oy+15-q):oy+k;pix(x,px2,py2,q===hgt-1?C.g4:C.g3);}}}
      if((t==='path'||t==='plaza')&&isR(n)){if(d===1){R(x,C.st4,ox,oy+13,16,1);R(x,C.st0,ox,oy+14,16,2);}if(d===0){R(x,C.st0,ox,oy,16,1);R(x,C.st4,ox,oy+1,16,1);}if(d===2){R(x,C.st0,ox,oy,1,16);R(x,C.st4,ox+1,oy,1,16);}if(d===3){R(x,C.st4,ox+13,oy,1,16);R(x,C.st0,ox+14,oy,2,16);}}
      if(isR(t)&&(n==='path'||n==='plaza')){if(d===0)R(x,C.rd0,ox,oy,16,1);if(d===1)R(x,C.rd0,ox,oy+15,16,1);if(d===2)R(x,C.rd0,ox,oy,1,16);if(d===3)R(x,C.rd0,ox+15,oy,1,16);}
      if(t==='sand'&&n==='water'){if(d===1){dith(x,C.sd1,ox,oy+12,16,4,0);R(x,C.sd1,ox,oy+14,16,2);}if(d===0){dith(x,C.sd1,ox,oy,16,4,1);R(x,C.sd1,ox,oy,16,2);}}
      if(isG(t)&&n==='water'){const s2=d===0?[ox,oy,16,2]:d===1?[ox,oy+14,16,2]:d===2?[ox,oy,2,16]:[ox+14,oy,2,16];R(x,C.st2,s2[0],s2[1],s2[2],s2[3]);for(let k=0;k<16;k+=4){if(d<2)R(x,C.st3,ox+k,s2[1],3,1);else R(x,C.st3,s2[0],oy+k,1,3);}}
    });
    if(t==='bridge'){if(i===18){R(x,C.wd0,ox,oy,3,16);R(x,C.wd3,ox,oy,3,1);for(let k=0;k<16;k+=8)R(x,C.wd1,ox,oy+k,3,3);}if(i===21){R(x,C.wd0,ox+13,oy,3,16);for(let k=0;k<16;k+=8)R(x,C.wd1,ox+13,oy+k,3,3);}x.fillStyle='rgba(22,12,34,0.25)';x.fillRect(ox,oy+15,16,1);}
  }
  CROSS.forEach(([i,j,o])=>{const ox=i*16,oy=j*16;for(let k=1;k<16;k+=4){for(let q=0;q<16;q++){if(hash(i*16+q,j*16+k,9)<0.12)continue;if(o==='h'){pix(x,ox+q,oy+k,'#c8c0a6');pix(x,ox+q,oy+k+1,'#c8c0a6');}else{pix(x,ox+k,oy+q,'#c8c0a6');pix(x,ox+k+1,oy+q,'#c8c0a6');}}}});
  [[8,17],[30,16],[20,8],[19,26],[4,16]].forEach(([i,j])=>{const cx=i*16+8,cy=j*16+8;disc(x,cx,cy,5,'#24232c');disc(x,cx,cy,4,'#4a4856');for(let k=-3;k<=3;k+=2)R(x,'#33323e',cx-3,cy+k,7,1);});
  [[19,12],[20,21]].forEach(([i,j],k)=>{for(let q=0;q<2;q++)glyph(x,i*16+3+q*0,j*16+1+q*7,'#b8b09a',k*3+q+11,6);});
  m.buildings.forEach(b=>drawBuildingV2(x,b,b.x*16,b.y*16,wins,lights));
  return{c,wins,lights};
}

// ---------- INTERIORES ----------
const DECOR={
 bedroom:[['poster',4,0,'#5a7ab0'],['poster',5,0,'#b8505a'],['calendar',6,0],['clock',8,0],['clothes',2,2],['bag',6,2],['books',1,4],['guitar',8,3],['slippers',6,5]],
 kitchen:[['shelfwall',5,0],['clock',9,0],['calendar',10,0],['cushion',2,3],['cushion',5,3],['cushion',2,4],['cushion',5,4],['shoes',4,5],['shoes',6,5]],
 entrance:[['board',3,0],['board',10,0],['ustand',1,1],['sunoko',5,5],['sunoko',8,5]],
 hallway:[['extinguisher',2,0],['board',6,0],['poster',10,0,'#5a9a6a'],['poster',14,0,'#d8b868'],['clock',15,0],['ustand',1,1]],
 classroom:[['clock',9,0],['schedule',12,0],['flag',3,0]],
 cafeteria:[['menu',2,0],['menu',9,0],['poster',10,0,'#d08a4a']],
 gym:[['banner',2,0],['banner',10,0],['score',12,0],['balls',12,6]],
 konbini:[['poster',2,0,'#d886a8'],['poster',9,0,'#5a9a6a'],['sunoko',5,6],['sunoko',6,6],['baskets',1,6]],
 ramen:[['menu',2,0],['menu',3,0],['menu',9,0],['plaque',10,0]],
 arcade:[['neon',3,0,'#e06a9a'],['neon',8,0,'#5ac0c8'],['poster',10,0,'#d8b868']],
 station:[['timetable',3,0],['timetable',4,0],['clock',8,0],['mapb',12,0]],
 rooftop:[]
};
const TALL='SfVLAZMpX';
function floorTile(x,m,i,j,ox,oy){const f=m.floor,v=Math.floor(hash(i,j,3)*4);
  if(f==='wood'){for(let r=0;r<4;r++){const tone=[C.wd3,mix(C.wd3,C.wd2,0.22),mix(C.wd3,C.wd4,0.18),mix(C.wd3,C.wd2,0.1)][Math.floor(hash(i+(r*7),j,r)*4)];R(x,tone,ox,oy+r*4,16,4);R(x,mix(tone,C.wd4,0.25),ox,oy+r*4,16,1);R(x,mix(tone,C.wd1,0.55),ox,oy+r*4+3,16,1);
      if(hash(i,j*4+r,5)<0.3){const sx=Math.floor(hash(i,j*4+r,6)*14)+1;R(x,mix(tone,C.wd1,0.6),ox+sx,oy+r*4,1,3);}
      const gx=Math.floor(hash(r+i,j,11)*12);R(x,mix(tone,C.wd1,0.22),ox+gx,oy+r*4+1+(r+i)%2,3+Math.floor(hash(i,r,j)*3),1);}}
  else if(f==='tile'){R(x,'#cfcac0',ox,oy,16,16);[[0,0],[8,0],[0,8],[8,8]].forEach(([a,b2],k)=>{R(x,(hash(i*2+a,j*2+b2,1)<0.5)?'#d8d4ca':'#c8c2b8',ox+a,oy+b2,7,7);pix(x,ox+a,oy+b2,'#e8e4dc');pix(x,ox+a+1,oy+b2,'#e2ded4');});R(x,'#aca69c',ox+7,oy,1,16);R(x,'#aca69c',ox,oy+7,16,1);R(x,'#aca69c',ox+15,oy,1,16);R(x,'#aca69c',ox,oy+15,16,1);}
  else if(f==='carpet'){R(x,'#2e2440',ox,oy,16,16);const k=Math.floor(hash(i,j,4)*4);const cc=['#c85a8a','#4aa8b0','#d8b050','#7a5ab0'];pix(x,ox+3,oy+3,cc[k]);pix(x,ox+4,oy+4,cc[k]);pix(x,ox+5,oy+3,cc[k]);R(x,cc[(k+1)%4],ox+10,oy+10,2,1);R(x,cc[(k+1)%4],ox+11,oy+11,1,2);pix(x,ox+12,oy+5,cc[(k+2)%4]);pix(x,ox+5,oy+12,cc[(k+3)%4]);pix(x,ox+6,oy+11,cc[(k+3)%4]);}
  else if(f==='gym'){for(let q=0;q<4;q++){const tone=hash(i*4+q,j>>1,2)<0.5?'#c49a68':'#b88e5e';R(x,tone,ox+q*4,oy,4,16);R(x,'#a07a4e',ox+q*4+3,oy,1,16);}if(hash(i,j,9)<0.3)pix(x,ox+6,oy+5,'#d8b080');}
  else if(f==='roof'){R(x,'#86847e',ox,oy,16,16);for(let q=0;q<16;q++)for(let k=0;k<16;k++)if(hash(ox+q,oy+k,1)<0.1)pix(x,ox+q,oy+k,'#78766f');R(x,'#9a9892',ox,oy,16,1);R(x,'#6e6c66',ox,oy+15,16,1);if(v===2)dith(x,'#6e6c66',ox+4,oy+6,6,4,0);}
  else if(f==='plaza')x.drawImage(tileVar('plaza',v),ox,oy);
}
function wallFace(x,m,ox,oy,i){const w=ramp(m.wall);R(x,w.b,ox,oy,16,32);
  if(m.id==='bedroom'||m.id==='kitchen'){for(let q=0;q<16;q+=4)R(x,w.sh,ox+q,oy+4,1,18);}else if(m.id==='arcade'){for(let q=0;q<32;q+=6)dith(x,w.sh,ox,oy+q,16,2,q);}else{dith(x,w.hi,ox,oy+4,16,1,0);}
  R(x,'#231c2c',ox,oy,16,4);R(x,'#3a3044',ox,oy+4,16,1);
  if(m.id==='arcade'||m.id==='station'){R(x,w.dk,ox,oy+26,16,6);}else{R(x,C.wd2,ox,oy+22,16,10);R(x,C.wd3,ox,oy+22,16,1);R(x,C.wd1,ox,oy+26,16,1);if(i%2===0)R(x,C.wd1,ox,oy+22,1,10);}
  R(x,C.wd0,ox,oy+30,16,2);}
function darkWall(x,ox,oy,edge){R(x,'#231c2c',ox,oy,16,16);if(edge==='r')R(x,'#463a52',ox+15,oy,1,16);if(edge==='l')R(x,'#463a52',ox,oy,1,16);if(edge==='t')R(x,'#463a52',ox,oy,16,1);if(edge==='b')R(x,'#463a52',ox,oy+15,16,1);}
function flatFurn(x,ch,ox,oy,m,i,j){const v=Math.floor(hash(i,j,3)*4);const shd=(a,b,w,h)=>{x.fillStyle='rgba(22,12,34,0.3)';x.fillRect(a,b,w,h);};
  switch(ch){
  case 'B':{const first=m.ch(i,j-1)!=='B';if(first){shd(ox+1,oy+2,15,14);R(x,C.wd1,ox,oy,16,16);R(x,C.wd2,ox,oy,16,2);R(x,'#ece6da',ox+2,oy+3,12,7);R(x,'#c8beb4',ox+2,oy+8,12,2);R(x,'#ffffff',ox+3,oy+4,4,1);R(x,'#4a6a9a',ox+1,oy+11,14,5);R(x,'#6a8aba',ox+1,oy+11,14,1);}
      else{shd(ox+14,oy,2,16);R(x,C.wd1,ox,oy,16,16);R(x,'#4a6a9a',ox+1,oy,14,14);R(x,'#3a5a8a',ox+12,oy,3,14);R(x,'#6a8aba',ox+2,oy+3,6,1);R(x,'#3a5a8a',ox+5,oy+6,1,5);R(x,'#3a5a8a',ox+9,oy+2,1,6);R(x,'#e0b050',ox+4,oy+9,2,2);R(x,C.wd0,ox,oy+14,16,2);}break;}
  case 'K':shd(ox+2,oy+12,14,4);R(x,C.wd2,ox,oy+3,16,9);R(x,C.wd3,ox,oy+3,16,2);R(x,C.wd1,ox+1,oy+12,2,4);R(x,C.wd1,ox+13,oy+12,2,4);R(x,'#b8505a',ox+2,oy+4,5,3);R(x,'#ece6da',ox+8,oy+5,5,4);R(x,'#3a3446',ox+9,oy+6,3,1);R(x,'#3a3446',ox+12,oy,1,5);R(x,'#d8b868',ox+10,oy,4,2);boxO(x,ox,oy+3,16,9);break;
  case 'P':shd(ox+2,oy+12,14,4);R(x,C.wd2,ox,oy+6,16,6);R(x,C.wd3,ox,oy+6,16,1);R(x,C.wd1,ox+1,oy+12,2,4);R(x,C.wd1,ox+13,oy+12,2,4);R(x,'#2a2632',ox+3,oy,10,8);R(x,'#5ab0c8',ox+4,oy+1,8,5);R(x,'#a8e0e8',ox+5,oy+2,3,1);R(x,'#2a2632',ox+7,oy+8,2,1);R(x,'#c8c0b8',ox+4,oy+9,8,2);boxO(x,ox,oy+6,16,6);break;
  case 'Y':shd(ox+2,oy+13,14,3);R(x,C.wd1,ox+1,oy+9,14,7);R(x,C.wd2,ox+1,oy+9,14,1);R(x,'#1e1828',ox+1,oy+1,14,9);R(x,'#3a5a8a',ox+2,oy+2,12,7);R(x,'#7aa0c8',ox+3,oy+3,4,1);R(x,'#d886a8',ox+8,oy+5,4,3);boxO(x,ox+1,oy+1,14,15);break;
  case 'T':shd(ox+2,oy+2,14,14);R(x,C.wd1,ox,oy+1,16,14);R(x,C.wd3,ox+1,oy+1,14,12);R(x,C.wd4,ox+1,oy+1,14,1);if(v%2){R(x,'#ece6da',ox+4,oy+4,7,6);R(x,'#d8b060',ox+5,oy+5,5,3);R(x,'#b8505a',ox+11,oy+3,2,3);}else{R(x,'#e8a050',ox+6,oy+6,3,3);}break;
  case 'k':shd(ox+2,oy+13,14,3);R(x,C.wd1,ox,oy+2,16,12);R(x,C.wd2,ox,oy+2,16,3);R(x,'#ece6da',ox+3,oy+3,6,2);R(x,'#ece6da',ox+4,oy+2,5,1);R(x,'#5a9a6a',ox+11,oy,2,3);R(x,'#e3a3b4',ox+10,oy-1,4,2);boxO(x,ox,oy+2,16,12);break;
  case 'C':shd(ox,oy+14,16,2);R(x,'#d8ccb4',ox,oy+2,16,12);R(x,'#ece2cc',ox,oy+2,16,2);R(x,'#b8a888',ox,oy+8,16,6);R(x,'#9a8a6c',ox,oy+13,16,1);if(v%3===0){R(x,'#3a3446',ox+4,oy-2,8,5);R(x,'#7ac08a',ox+5,oy-1,6,2);}else if(v%3===1){R(x,'#e0b050',ox+3,oy+1,3,2);R(x,'#c8584a',ox+9,oy,4,3);}break;
  case 'R':shd(ox,oy+14,16,2);R(x,C.wd0,ox,oy+3,16,12);R(x,C.wd1,ox,oy+3,16,3);R(x,C.wd2,ox,oy+3,16,1);R(x,'#ece6da',ox+4,oy,8,4);R(x,'#b8433a',ox+4,oy+3,8,1);R(x,'#e8c060',ox+5,oy+1,6,1);R(x,'#7a9a5a',ox+6,oy,2,1);break;
  case 'd':case 'Q':shd(ox+3,oy+14,12,2);R(x,'#6a6a7a',ox+5,oy+10,6,5);R(x,C.wd1,ox+5,oy+11,6,3);R(x,C.wd3,ox+1,oy+1,14,8);R(x,C.wd4,ox+1,oy+1,14,1);R(x,'#5a5a6a',ox+2,oy+9,1,5);R(x,'#5a5a6a',ox+13,oy+9,1,5);boxO(x,ox+1,oy+1,14,8);if(ch==='Q'){R(x,'#ece6da',ox+4,oy+3,5,4);R(x,'#b8505a',ox+10,oy+3,2,4);R(x,'#3a3446',ox+5,oy+4,3,1);}else if(v===1){R(x,'#ece6da',ox+6,oy+3,4,3);}break;
  case 'o':shd(ox+1,oy+14,15,2);R(x,'#8a8a94',ox+1,oy+2,14,13);R(x,'#aaaab4',ox+1,oy+2,14,1);R(x,'#2a2632',ox+3,oy+4,4,4);R(x,'#2a2632',ox+9,oy+4,4,4);R(x,'#c85a3a',ox+4,oy+5,2,2);R(x,'#5a5a64',ox+9,oy+1,5,4);R(x,'#6a6a74',ox+1,oy+10,14,5);R(x,'#3a3446',ox+3,oy+12,10,1);boxO(x,ox+1,oy+2,14,13);break;
  case 'H':shd(ox+1,oy+13,15,3);R(x,C.wd2,ox+1,oy+5,14,3);R(x,C.wd3,ox+1,oy+5,14,1);R(x,C.wd2,ox+1,oy+9,14,3);R(x,C.wd3,ox+1,oy+9,14,1);R(x,'#3a3446',ox+2,oy+12,2,3);R(x,'#3a3446',ox+12,oy+12,2,3);break;
  case 's':shd(ox+4,oy+13,8,2);R(x,'#3a3446',ox+7,oy+8,2,6);R(x,'#b8433a',ox+4,oy+5,8,4);R(x,'#d8604a',ox+4,oy+5,8,1);boxO(x,ox+4,oy+5,8,4);break;
  case 'U':for(let q=0;q<4;q++){R(x,C.wd3,ox,oy+q*4,16,3);R(x,C.wd1,ox,oy+q*4+3,16,1);}R(x,C.wd0,ox,oy,2,16);R(x,C.wd0,ox+14,oy,2,16);break;
  case 'D':R(x,'#5a4a5a',ox+1,oy+2,14,12);R(x,'#7a6a7a',ox+2,oy+3,12,10);for(let q=oy+4;q<oy+13;q+=2)R(x,'#6a5a6a',ox+2,q,12,1);break;
  case 'F':R(x,'#3a5a4a',ox,oy+12,16,2);for(let q=0;q<16;q+=3)R(x,'#5a8a6a',ox+q,oy,1,12);R(x,'#5a8a6a',ox,oy+5,16,1);R(x,'#3a5a4a',ox,oy,16,1);break;
  }
}
function tallSprite(ch,v,mid){const k=ch+v+mid;if(PropC['F'+k])return PropC['F'+k];let c,ext=0;const mk=(e)=>{ext=e;c=mkCanvas(16,16+e);return c.getContext('2d');};
  switch(ch){
  case 'S':{const x=mk(14);if(mid==='konbini'){R(x,'#9a9aa6',0,2,16,28);R(x,'#e8e4dc',1,3,14,26);for(let s=0;s<4;s++){R(x,'#9a9aa6',1,9+s*6,14,1);for(let i=1;i<15;i+=3)R(x,['#c8584a','#e0b050','#5a9a6a','#5a7ab0','#d886a8','#e8e0cc'][Math.floor(hash(i,s,v)*6)],i,4+s*6,2,5);}}
     else{R(x,C.wd1,0,0,16,30);R(x,C.wd2,1,1,14,28);for(let s=0;s<4;s++){R(x,C.wd0,1,7+s*7,14,1);let i=1;while(i<14){const w=1+Math.floor(hash(i,s,v)*2);R(x,['#b8505a','#4a6aa0','#d8b868','#5a9a6a','#7a5aa8','#c87a4a'][Math.floor(hash(s,i,v+1)*6)],i,2+s*7+(hash(i,s,2)<0.2?1:0),w,5);i+=w+(hash(i,s,3)<0.2?1:0);}}}break;}
  case 'f':{const x=mk(14);R(x,'#d8dee4',1,0,14,30);R(x,'#f0f4f8',1,0,14,1);R(x,'#a8b2bc',12,1,3,29);R(x,'#a8b2bc',1,11,14,1);R(x,'#7a8490',11,3,1,5);R(x,'#7a8490',11,14,1,6);R(x,'#d886a8',3,4,3,3);R(x,'#e0b050',4,15,4,3);break;}
  case 'V':{const x=mk(14);const col=ramp(v%2?'#3a5a9a':'#a83a44');R(x,col.b,1,0,14,30);R(x,col.hi,1,0,14,1);R(x,col.sh,12,1,3,29);R(x,'#dfe8ea',3,3,9,14);for(let r2=0;r2<3;r2++)for(let i=0;i<4;i++)R(x,['#c8584a','#e0b050','#5a9a6a','#5a7ab0','#d886a8'][(r2+i+v)%5],4+i*2,4+r2*5,1,3);R(x,'#1e1828',3,22,9,4);break;}
  case 'L':{const x=mk(10);R(x,'#5a6a88',0,0,16,26);R(x,'#7a8aa8',0,0,16,1);for(let r2=0;r2<4;r2++)for(let q=0;q<2;q++){R(x,'#3a4a66',1+q*8,1+r2*6,6,5);R(x,'#6a7a98',1+q*8,1+r2*6,6,1);if(hash(r2,q,v)<0.6){R(x,'#ece6da',2+q*8,3+r2*6,4,2);}}break;}
  case 'A':{const x=mk(14);const cc=['#b8505a','#4a6aa0','#5a9a6a','#7a5aa8'][v];const r=ramp(cc);R(x,r.sh,1,0,14,30);R(x,r.b,2,0,11,29);R(x,r.hi,2,0,11,1);R(x,'#141020',3,3,10,9);R(x,['#e06a9a','#5ac0c8','#e0b050'][v%3],4,4,8,7);R(x,'#ffffff',5,5,2,1);R(x,'#141020',5,7,6,2);R(x,'#2a2632',3,15,10,4);R(x,'#e05a5a',5,16,2,1);R(x,'#e0b050',9,16,2,1);R(x,'#3a3446',6,22,4,3);break;}
  case 'Z':{const x=mk(14);R(x,'#d886a8',1,0,14,30);R(x,'#f0a8c0',1,0,14,1);R(x,'#cfe8f0',2,2,12,14);for(let i=0;i<4;i++)disc(x,4+i*3,13,1,['#e0b050','#7a5aa8','#e8dcc8','#5ac0c8'][i]);R(x,'#3a3446',7,2,1,5);R(x,'#3a3446',6,7,3,1);R(x,'#b8608a',2,18,12,10);R(x,'#2a2632',6,22,4,3);break;}
  case 'M':{const x=mk(12);R(x,'#34507a',2,0,12,28);R(x,'#4a6a98',2,0,12,1);R(x,'#cfe0e8',4,3,8,6);R(x,'#e0b050',5,12,6,2);R(x,'#1e1828',5,17,6,1);glyph(x,5,21,'#ffffff',4,5);break;}
  case 'p':{const x=mk(8);R(x,'#9a5a3a',4,15,8,9);R(x,'#b8724a',4,15,8,1);R(x,'#7a4a2e',10,16,2,8);blobTree(x,16,17,[[5,9,4],[11,8,4],[8,5,4],[8,11,4]],[C.g1,C.g2,C.g3,C.g4],v+3);break;}
  case 'X':{const x=mk(10);R(x,'#7a5a3a',0,0,16,22);R(x,'#2f4a3e',0,1,16,19);R(x,'#3a5a4c',0,1,16,1);for(let q=0;q<3;q++)R(x,'#c8d4c8',2+Math.floor(hash(v,q,1)*8),4+q*5,3+Math.floor(hash(q,v,2)*6),1);if(v===1){R(x,'#e8b0b8',8,8,3,3);}R(x,'#a8885a',0,20,16,2);R(x,'#ece6da',4,20,2,1);break;}
  }
  outlineCanvas(c);PropC['F'+k]={c,ext};return PropC['F'+k];}
function drawDecor(x,d,ox,oy){const [t,,,c1]=d;const fy=oy+6;switch(t){
  case 'poster':{const r=ramp(c1||'#5a7ab0');R(x,OL,ox+2,fy,12,16);R(x,r.b,ox+3,fy+1,10,14);R(x,r.hi,ox+3,fy+1,10,4);R(x,'#ece6da',ox+5,fy+6,6,5);R(x,r.dk,ox+6,fy+7,4,3);glyph(x,ox+5,fy+12,'#ece6da',ox,3);break;}
  case 'calendar':R(x,OL,ox+3,fy+2,10,12);R(x,'#ece6da',ox+4,fy+3,8,10);R(x,'#b8505a',ox+4,fy+3,8,3);for(let q=0;q<3;q++)for(let k=0;k<3;k++)pix(x,ox+5+k*2,fy+7+q*2,'#5a5466');break;
  case 'clock':disc(x,ox+8,fy+5,5,OL);disc(x,ox+8,fy+5,4,'#ece6da');R(x,OL,ox+8,fy+2,1,3);R(x,OL,ox+8,fy+5,3,1);break;
  case 'shelfwall':R(x,C.wd1,ox+1,fy+8,14,2);R(x,'#b8505a',ox+3,fy+3,2,5);R(x,'#d8b868',ox+6,fy+4,2,4);disc(x,ox+11,fy+6,2,'#5a9a6a');break;
  case 'board':R(x,C.wd1,ox,fy,16,15);R(x,'#b89a6a',ox+1,fy+1,14,13);R(x,'#ece6da',ox+2,fy+2,5,6);R(x,'#e8d070',ox+8,fy+3,6,5);R(x,'#a8c8e0',ox+4,fy+9,7,4);pix(x,ox+4,fy+2,'#b8433a');pix(x,ox+10,fy+3,'#4a6aa0');break;
  case 'extinguisher':R(x,'#b8433a',ox+6,fy+6,4,12);R(x,'#d8604a',ox+6,fy+6,1,12);R(x,OL,ox+6,fy+4,3,2);break;
  case 'schedule':R(x,OL,ox+1,fy+1,14,14);R(x,'#ece6da',ox+2,fy+2,12,12);for(let q=0;q<4;q++)R(x,'#a8a0b0',ox+3,fy+4+q*3,10,1);R(x,'#b8505a',ox+2,fy+2,12,1);break;
  case 'flag':R(x,'#ece6da',ox+3,fy+2,10,7);disc(x,ox+8,fy+5,2,'#b8433a');R(x,OL,ox+2,fy+1,1,12);break;
  case 'menu':R(x,C.wd0,ox+1,fy,14,14);R(x,C.wd3,ox+2,fy+1,12,12);for(let q=0;q<2;q++)glyph(x,ox+3+q*6,fy+3,C.wd0,ox+q,4);R(x,'#b8433a',ox+3,fy+9,10,2);break;
  case 'plaque':R(x,'#e8dcc0',ox+5,fy-2,6,18);for(let q=0;q<3;q++)glyph(x,ox+6,fy+q*5,'#2a1e18',ox+q,4);break;
  case 'banner':R(x,'#2e4a7a',ox+2,fy-2,12,18);R(x,'#d8b868',ox+2,fy+14,12,2);glyph(x,ox+5,fy+2,'#ece6da',ox,6);break;
  case 'score':R(x,OL,ox,fy,16,10);R(x,'#141020',ox+1,fy+1,14,8);R(x,'#e05a5a',ox+2,fy+3,4,4);R(x,'#e0b050',ox+10,fy+3,4,4);break;
  case 'neon':{x.fillStyle=c1;for(let q=0;q<10;q++)x.fillRect(ox+3+q,fy+4+Math.round(Math.sin(q*0.9)*2),1,1);x.fillRect(ox+4,fy+10,8,1);x.fillRect(ox+4,fy+10,1,3);break;}
  case 'timetable':R(x,OL,ox,fy,16,12);R(x,'#141c2e',ox+1,fy+1,14,10);for(let q=0;q<3;q++){R(x,'#e0b050',ox+2,fy+2+q*3,4,1);R(x,'#7ac08a',ox+8,fy+2+q*3,5,1);}break;
  case 'mapb':R(x,OL,ox,fy,16,13);R(x,'#d8e4d8',ox+1,fy+1,14,11);R(x,'#4f8f6a',ox+2,fy+6,12,1);R(x,'#b8433a',ox+8,fy+2,1,9);disc(x,ox+8,fy+6,1,'#ffffff');break;
  case 'clothes':R(x,'#5a7ab0',ox+3,oy+6,7,4);R(x,'#4a6aa0',ox+6,oy+9,5,3);R(x,'#ece6da',ox+9,oy+5,3,2);break;
  case 'bag':R(x,'#3a3446',ox+4,oy+6,8,7);R(x,'#5a5466',ox+4,oy+6,8,1);R(x,'#3a3446',ox+6,oy+4,4,2);R(x,'#e0b050',ox+7,oy+9,2,1);break;
  case 'books':R(x,'#b8505a',ox+3,oy+10,9,2);R(x,'#4a6aa0',ox+4,oy+8,8,2);R(x,'#d8b868',ox+3,oy+6,7,2);break;
  case 'guitar':R(x,'#a8603a',ox+4,oy+4,7,7);R(x,'#c87a4a',ox+5,oy+5,5,5);disc(x,ox+7,oy+7,1,'#3a2a20');R(x,C.wd0,ox+7,oy-6,2,10);R(x,'#2a2632',ox+6,oy-8,4,2);break;
  case 'slippers':R(x,'#d886a8',ox+3,oy+8,4,6);R(x,'#d886a8',ox+9,oy+8,4,6);R(x,'#f0a8c0',ox+3,oy+8,4,2);R(x,'#f0a8c0',ox+9,oy+8,4,2);break;
  case 'cushion':R(x,'#8a4a6a',ox+2,oy+3,12,10);R(x,'#a85a7a',ox+3,oy+4,10,8);pix(x,ox+8,oy+8,'#6a3a5a');break;
  case 'shoes':R(x,'#2e2632',ox+3,oy+6,4,7);R(x,'#2e2632',ox+8,oy+6,4,7);R(x,'#d8d2c8',ox+4,oy+7,2,2);break;
  case 'ustand':R(x,'#5a5466',ox+4,oy+4,8,10);R(x,'#7a7486',ox+4,oy+4,8,1);R(x,'#4a6aa0',ox+5,oy-2,1,7);R(x,'#b8505a',ox+8,oy-1,1,6);R(x,'#d8b868',ox+10,oy-3,1,8);break;
  case 'sunoko':for(let q=0;q<16;q+=3)R(x,C.wd3,ox+q,oy+2,2,12);R(x,C.wd1,ox,oy+5,16,1);R(x,C.wd1,ox,oy+10,16,1);break;
  case 'balls':R(x,'#7a7a86',ox+2,oy+4,12,10);R(x,'#9a9aa6',ox+2,oy+4,12,1);disc(x,ox+5,oy+5,2,'#d8783a');disc(x,ox+10,oy+5,2,'#d8783a');disc(x,ox+8,oy+3,2,'#e8883a');break;
  case 'baskets':R(x,'#b8433a',ox+3,oy+6,10,8);R(x,'#d8604a',ox+3,oy+6,10,1);R(x,'#b8433a',ox+3,oy+3,10,2);break;
}}
function bakeInterior(m){
  const W=m.w,Hh=m.h,c=mkCanvas(W*16,(Hh+1)*16),x=c.getContext('2d');const tall=[],wins=[],lights=[];
  for(let j=0;j<Hh;j++)for(let i=0;i<W;i++){const ch=m.ch(i,j),ox=i*16,oy=(j+1)*16;
    if(j===0&&m.id==='rooftop'){continue;}
    if(j===0){wallFace(x,m,ox,oy-16,i);
      if(ch==='w'){const cur={bedroom:'#5a7ab0',kitchen:'#c8a050',classroom:'#d8d0b0',hallway:'#d8d0b0',cafeteria:'#c87a4a',konbini:null,ramen:'#b8433a',station:null}[m.id];
        R(x,OL,ox+1,oy-11,14,19);for(let q=0;q<17;q++)R(x,q<8?'#8ab4cc':q<13?'#a8c8d8':'#c8dce4',ox+2,oy-10+q,12,1);R(x,'#ece6da',ox+5,oy-8,4,2);R(x,'#ece6da',ox+4,oy-7,6,1);R(x,OL,ox+8,oy-10,1,17);R(x,OL,ox+2,oy-2,12,1);if(cur){const r=ramp(cur);R(x,r.b,ox+2,oy-10,3,17);R(x,r.sh,ox+3,oy-9,1,16);R(x,r.b,ox+11,oy-10,3,17);R(x,r.sh,ox+12,oy-9,1,16);}R(x,'#cfc6b4',ox,oy+8,16,2);wins.push(i);}
      if(ch==='D'){R(x,OL,ox+1,oy-13,14,29);R(x,C.wd2,ox+2,oy-12,12,28);for(let q=oy-10;q<oy+14;q+=4){R(x,'#d8d0bc',ox+3,q,4,3);R(x,'#d8d0bc',ox+9,q,4,3);}R(x,C.wd1,ox+8,oy-12,1,28);}
      if(ch==='U'){R(x,OL,ox+1,oy-13,14,29);for(let q=0;q<7;q++){R(x,mix('#3a3044','#8a7a6a',q/7),ox+2,oy-12+q*4,12,3);R(x,'#231c2c',ox+2,oy-9+q*4,12,1);}}
      if(ch==='h'){R(x,'#ece6da',ox,oy-12,16,12);boxO(x,ox,oy-12,16,12);R(x,'#b8433a',ox+5,oy-8,6,5);R(x,'#ece6da',ox+6,oy-7,4,3);R(x,'#d8683a',ox+3,oy,10,2);for(let q=0;q<4;q++)R(x,'#ece6da',ox+4+q*2,oy+2,1,4);}
      continue;}
    const edgeX=i===0||i===W-1,bottom=j===Hh-1;
    if((ch==='#'||ch==='F')&&(edgeX||bottom)){if(ch==='F'){floorTile(x,m,i,j,ox,oy);flatFurn(x,'F',ox,oy,m,i,j);}else darkWall(x,ox,oy,i===0?'r':i===W-1?'l':'t');continue;}
    floorTile(x,m,i,j,ox,oy);
    if(ch==='c'){R(x,'#7a3e52',ox,oy,16,16);R(x,'#8e4a60',ox+1,oy+1,14,14);if(m.ch(i,j-1)!=='c')R(x,'#c8a070',ox,oy,16,2);if(m.ch(i,j+1)!=='c')R(x,'#c8a070',ox,oy+14,16,2);dith(x,'#9a5a6e',ox+4,oy+4,8,8,0);}
    if(ch==='D'){if(edgeX){R(x,'#231c2c',ox,oy,16,3);R(x,'#231c2c',ox,oy+13,16,3);}R(x,'#4a3e52',ox+2,oy+3,12,10);for(let q=oy+4;q<oy+13;q+=2)R(x,'#5a4e62',ox+2,q,12,1);continue;}
    if(TALL.indexOf(ch)>=0){const s=tallSprite(ch,Math.floor(hash(i,j,3)*4),m.id);x.fillStyle='rgba(22,12,34,0.3)';x.fillRect(ox+2,oy+13,14,3);tall.push({c:s.c,x:i*16,y:j*16-s.ext,base:(j+1)*16-1});if(ch==='V'||ch==='A')lights.push([i*16+8,j*16-2,22,ch==='A'?'neon':'cool']);continue;}
    flatFurn(x,ch,ox,oy,m,i,j);
  }
  if(m.id==='rooftop'){const oy=0;for(let q=0;q<32;q++)R(x,mix('#9ab8cc','#e8d4c4',q/32),0,q,W*16,1);
    for(let i=0;i<W*16;i+=1){const hgt=6+Math.floor(hash(i>>3,1,2)*14);R(x,'#7a8a9a',i,30-hgt,1,hgt+2);if(hash(i>>3,2,3)<0.3&&((i&7)===3))pix(x,i,30-hgt+4,'#e8e0b0');}
    for(let i=0;i<W*16;i+=1){const hgt=3+Math.floor(hash(i>>2,5,2)*7);R(x,'#5e6c7a',i,32-hgt,1,hgt);}
    for(let i=0;i<W;i++)flatFurn(x,'F',i*16,16,m,i,0);}
  if(m.id==='gym'){x.fillStyle='rgba(236,230,218,0.75)';const gx=16,gy=32,gw=(W-2)*16,gh=(Hh-2)*16;x.fillRect(gx+4,gy+4,gw-8,1);x.fillRect(gx+4,gy+gh-5,gw-8,1);x.fillRect(gx+4,gy+4,1,gh-8);x.fillRect(gx+gw-5,gy+4,1,gh-8);x.fillRect(gx+gw/2,gy+4,1,gh-8);x.fillStyle='rgba(184,67,58,0.6)';for(let a=0;a<6.3;a+=0.05)x.fillRect(Math.round(gx+gw/2+Math.cos(a)*14),Math.round(gy+gh/2+Math.sin(a)*14),1,1);}
  (DECOR[m.id]||[]).forEach(d=>{const ox=d[1]*16,oy=(d[2]+1)*16;if(d[2]===0)drawDecor(x,d,ox,oy-16);else drawDecor(x,d,ox,oy);});
  for(let i=0;i<W;i+=4)for(let j=2;j<Hh;j+=4)lights.push([i*16+24,j*16,40,m.dark?'neon':'warm']);
  return{c,tall,wins,lights};
}
// brillo y viñeta prerenderizados
const GlowC={};
function glowSprite(kind){if(GlowC[kind])return GlowC[kind];const c=mkCanvas(64,64),x=c.getContext('2d');const col={warm:'255,190,110',cool:'190,220,255',red:'255,110,90',neon:'230,120,200'}[kind]||'255,200,120';
  const g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba('+col+',0.9)');g.addColorStop(0.35,'rgba('+col+',0.35)');g.addColorStop(1,'rgba('+col+',0)');x.fillStyle=g;x.fillRect(0,0,64,64);GlowC[kind]=c;return c;}
let VigC=null;function vignette(){if(VigC)return VigC;const c=mkCanvas(160,100),x=c.getContext('2d');const g=x.createRadialGradient(80,50,30,80,50,100);g.addColorStop(0,'rgba(20,10,30,0)');g.addColorStop(1,'rgba(20,10,30,0.55)');x.fillStyle=g;x.fillRect(0,0,160,100);VigC=c;return c;}
