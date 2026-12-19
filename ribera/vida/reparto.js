'use strict';
// Patrón de cada persona: peinado, hombros, estatura, piel, pelo, ropa, acento, ojos y oficio.
const elenco={
 Lúa:['pixie',7,70,'#e2a577','#203f5b','#9c405f','#fbb755','#286486','cámara'],
 Bruno:['fade',9,74,'#b06952','#34233c','#307177','#ff8252','#457f78','skate'],
 Hana:['twin',6,66,'#ffb796','#522951','#5579a8','#ffe6ab','#4a466d','falda'],
 Eren:['surf',10,75,'#bd7956','#a74f2e','#d75136','#ffe392','#356375','sport'],
 Alma:['braid',8,72,'#a76141','#482237','#8e4046','#ffe3bd','#324a58','delantal'],
 Izan:['rock',7,72,'#f1ae93','#19223c','#4f428a','#4ed6c4','#52476c','rock'],
 Vera:['high',8,68,'#b8674f','#762239','#335070','#ee9e43','#724235','peto'],
 Teo:['fluff',7,70,'#f8bc92','#88422e','#1c7865','#ffdc78','#3b5f51','gafas'],
 Mara:['moño',8,74,'#c17e62','#402036','#48827e','#fadaab','#513348','delantal'],
 Nara:['coletas',5,52,'#b06954','#24203e','#df5a56','#ffcc57','#913ab4','peto'],
 Gael:['rizo',9,72,'#95523f','#382134','#2a6583','#ffd16a','#412332','sport'],
 Emi:['corte',6,66,'#ffb490','#c44340','#383658','#ff655f','#347088','falda'],
 Ivo:['punta',7,70,'#e3a06a','#426780','#54478b','#8cf1ec','#326a57','cascos'],
 Abril:['largo',7,72,'#bc6956','#49305f','#b34858','#fff3c2','#432841','falda'],
 Dani:['rapado',9,68,'#965438','#1a1b37','#dd6037','#ffe3a2','#574432','sport'],
 Yuna:['trenza',6,64,'#ffd3ab','#914435','#327981','#fbaf69','#264f61','peto'],
 Nil:['fleco',6,69,'#df9774','#7b3b40','#314567','#66e4c4','#55406e','gafas'],
 Sol:['ondas',8,68,'#9b543e','#ee9851','#4665a3','#ffdb5a','#402747','sport'],
 Rui:['punta',9,76,'#e5a078','#382435','#964258','#f3d09a','#63385e','delantal'],
 Inés:['corte',7,71,'#a85e49','#706393','#563e63','#ecb171','#66534a','gafas']
};
// Cada fotograma toma el paso, los pliegues y el contorno del atlas original.
function persona(name,source){
 const [style,b,H,skin,hair,coat,accent,eyes,look]=elenco[name];
 const boy=['Bruno','Eren','Izan','Teo','Gael','Ivo','Dani','Nil','Rui'].includes(name);
 const model=boy?3:({Mara:2,Nara:0,Emi:1,Abril:0,Yuna:2,Sol:0,Inés:1,Lúa:1,Hana:2,Alma:1,Vera:2})[name];
 const head=boy&&['Teo','Gael','Eren','Rui'].includes(name)?1:model;
 const rgb=h=>h.slice(1).match(/../g).map(x=>parseInt(x,16));
 const tint=(h,m,n=0)=>rgb(h).map((v,i)=>Math.min(255,Math.round(v*m+n*(i===2?1.18:1))));
 const hex=a=>'#'+a.map(v=>v.toString(16).padStart(2,'0')).join('');
 const ink='#160f20',shade=hex(tint(hair,.58)),shine=hex(tint(hair,1.14,41)),base=rgb(skin);
 return (()=>{
  const layer=document.createElement('canvas');layer.width=864;layer.height=240;
  const c=layer.getContext('2d');c.imageSmoothingEnabled=false;
  c.drawImage(source,0,model*240,864,240,0,0,864,240);
  if(head!==model)for(let v=0;v<3;v++){
   c.clearRect(0,80*v,864,28);c.drawImage(source,0,head*240+80*v,864,28,0,v*80,864,28)
  }
  const im=c.getImageData(0,0,864,240),d=im.data;
  const cache=new Map();
  for(let j=0;j<d.length;j+=4){
   if(!d[j+3])continue;
   let y=Math.floor(j/3456)%80,x=j/4%48,v=Math.floor(j/276480),r=d[j],g=d[j+1],u=d[j+2];
   if(boy&&y>=28&&y<45&&(v===1&&x<15||v===0&&(x<13||x>34))){d[j+3]=0;continue}
   if(r<27&&g<25)continue;
   let face=y<28+(head===0?3:0),key=(face?1:y>49?2:0)+':'+r+','+g+','+u;
   let color=cache.get(key);
   if(!color){
    const skinPixel=(face&&head!==3&&((r>218&&g>138&&u>125&&r-g>34&&g-u<41)||(r>160&&r>g*1.36&&g-u<29&&g-u>2))||r===255&&g===190&&u===161||r===207&&g===120&&u===105||r===188&&g===118&&u===89||r===229&&g===156&&u===115||r===138&&g===72&&u===66);
    if(skinPixel)color=r>222?base:tint(skin,r<150?.52:.74);
    else if(face){
     if(g>233&&u>210)color=[255,243,224];
     else if(u>r*1.35&&u>100&&g<90)color=rgb(eyes);
     else{
      let light=(r+g+u)/3/([180,105,49,49][head]);
      color=tint(hair,Math.min(1.13,light),Math.min(89,Math.max(0,light-1)*65))
     }
    }else if(r>136&&g<55)color=rgb(accent);
    else if(r>200&&g>180&&model!==2)color=[251,235,213];
    else if(model===3&&y>49)color=[r,g,u];
    else if(model===3&&u>g&&g>=27||model===1&&r>g*1.28||model===0&&r>g*1.5||model===2&&r>155)color=tint(coat,Math.min(1.3,((r+g+u)/3)/[101,88,214,72][model]));
    else color=[r,g,u];
    cache.set(key,color)
   }
   d.set(color,j)
  }
  c.putImageData(im,0,0);
  function r(x,y,w,h,t=ink){c.fillStyle=t;c.fillRect(x,y,w,h)}
  function tail(x,y,sign,len,wave){
   for(let j=0;j<len;j++){
    const a=x+Math.round(sign*(Math.sin(j*.19)*1.5+wave*j/12)),w=Math.max(1,Math.round(4-j*3/len));
    r(a-w,y+j,w*2+1,1);r(a-w+1,y+j,w*2-1,1,j>len-6?shade:hair);
    if(j%9<3)r(a-1,y+j,2,1,shine)
   }
   r(x-3,y,7,2,accent)
  }
  for(let v=0;v<3;v++)for(let f=0;f<18;f++){
   let top=2;
   while(top<16&&!d.slice(((v*80+top)*864+48*f)*4,((v*80+top)*864+48*f+48)*4).some((n,i)=>i%4===3&&n>128))top++;
   let offset=top-(head===0?10:7),wave=f<6?0:Math.sin((f-6)*Math.PI/6);
   c.save();c.translate(f*48+24,v*80+offset);
   if(boy){
    if(v===2){r(-10,26,21,5,ink);r(-9,26,19,3,shade);r(-7,30,15,12,coat);r(-6,30,13,2,accent)}
    if(v===1){r(-9,26,5,4,ink);r(-8,26,4,3,shade);for(let j=0;j<13;j++){let x=-6-Math.min(3,j>>1);r(x,30+j,8,1,ink);r(x+1,30+j,6,1,coat)}}
    if(!v){r(-6,30,2,9,coat);r(5,30,2,9,coat);r(-1,32,2,6,accent)}
    if(style==='fade'||style==='rapado'){
     r(-11,12,23,4,shade);r(-9,9,18,4,hair);r(-7,8,14,2,shine);
     if(style==='fade'){r(-10,9,21,5,coat);r(-11,13,26,2,ink);r(-10,12,24,2,accent)}
    }else if(['punta','rock','surf'].includes(style)){
     for(let j=-2;j<3;j++){
      let x=j*4,y=6+Math.abs(j)*2,m=style==='rock'?-1:1;
      for(let l=0;l<7;l++){r(x+m*Math.floor(l*.52)-2,y-l,6-l*.65|0,1,ink);if(l<5)r(x+m*Math.floor(l*.52)-1,y-l,4-l*.6|0,1,l===3?shine:hair)}
     }
    }else if(style==='rizo'||style==='fluff'){
     for(let j=-2;j<=2;j++){
      let x=j*4,y=7+Math.abs(j)*2;r(x-3,y-2,7,6);r(x-2,y-3,5,7);r(x-2,y-2,5,6,hair);r(x-1,y-2,3,1,shine)
     }
    }
    if(['sport','skate','rock'].includes(look)){r(-7,29,14,3,shade);r(-6,29,12,1,accent);if(!v){r(-4,32,2,5,'#fff2d6');r(3,32,2,6,'#fff2d6')}}
   }
   if(['twin','coletas','high','trenza','braid','largo'].includes(style)){
    for(let s of (v===1||['high','trenza','braid'].includes(style)?[-1]:[-1,1]))tail(s*(v===1?11:10),style==='high'?10:16, s,style==='coletas'?13:style==='largo'?27:21,wave);
   }
   if(style==='ondas'||style==='largo'||style==='coletas'){
    r(-9,18,4,2,accent);r(-8,17,2,4,accent)
   }
   if(style==='moño'){let x=v===1?-7:0;r(x-4,6,9,7);r(x-3,5,7,9);r(x-3,6,7,6,hair);r(x-2,7,4,1,shine);r(x-3,12,7,2,accent)}
   if(style==='pixie'||style==='corte'){r(-10,14,5,2,accent);r(-8,12,2,6,accent);r(-8,14,2,2,'#fff9d8')}
   if(look==='gafas'&&v!==2)for(let x of v?[6]:[-5,4]){r(x-3,18,7,1);r(x-3,19,1,4);r(x+3,19,1,4);r(x-2,23,5,1);r(x-2,19,1,1,'#ffeece')}
   if(look==='cascos')for(let x of v===1?[-2]:[-11,10]){r(x-2,17,5,8);r(x-1,18,3,6,accent)}
   if(look==='cámara'&&!v){for(let j=0;j<11;j++)r(5-j,31+j,2,2);r(-8,40,13,8);r(-7,41,11,5,'#645a75');r(-4,41,6,6);r(-3,42,3,3,accent)}
   if(look==='delantal'&&!v){r(-6,35,13,12,accent);r(-10,46,21,9,accent);r(-4,45,9,4,coat)}
   c.restore()
  }
  return layer
 })()
}
