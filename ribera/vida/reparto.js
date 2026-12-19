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
function persona(name){
 const [style,b,H,skin,hair,coat,accent,eyes,look]=elenco[name];
 const sheet=document.createElement('canvas');sheet.width=864;sheet.height=240;
 const fabricWhite="#fff2cd",c=sheet.getContext('2d'),ink='#170f25';
 const shade=(s,n)=>'#'+s.slice(1).match(/../g).map(a=>Math.min(255,Math.max(0,Math.round(parseInt(a,16)*n))).toString(16).padStart(2,'0')).join('');
 const r=(x,y,w,h,t=ink)=>{c.fillStyle=t;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))};
 const blob=(x,y,w,h,t)=>{for(let i=-h;i<=h;i++){let k=Math.round(w*Math.sqrt(1-i*i/h/h));r(x-k,y+i,2*k+1,1,t)}};
 function limb(x,y,u,v,d,t){for(let j=y;j<=v;j++){let i=Math.round(x+(u-x)*(j-y)/(v-y||1));r(i-d,j,2*d+1,1);r(i-d+1,j,2*d-1,1,t);r(i-d+1,j,1,1,shade(t,1.26))}}
 for(let view=0;view<3;view++)for(let f=0;f<18;f++){
  const side=view===1,back=view===2,t=(f-6)*Math.PI/6,s=f<6?0:Math.sin(t),dy=f<6?+(f===2||f===3):Math.round(1.7*Math.abs(s));
  c.save();c.translate(f*48+24,view*80+78-H+dy);
  const waist=Math.floor(H*.59),w=side?Math.ceil(b*.68):b,deep=shade(hair,.66),hi=shade(hair,1.53),low=shade(skin,.69);
  function locks(){
   if(['largo','trenza','ondas','corte'].includes(style)){
    let len={largo:22,trenza:14,ondas:13,corte:6}[style];
    for(let i=0;i<len;i++){let x=(side?-5:0)+Math.round(s*i*.13),u=(side?6:11)-(i>len-4?2:0);r(x-u,13+i,u*2,1);r(x-u+1,13+i,u*2-2,1,deep);r(x-u+2,13+i,2,1,hair)}
   }
   if(style==='trenza')for(let j=0;j<5;j++){let x=(side?-9:-11)+Math.round(j*s);blob(x,22+j*4,3,3,ink);blob(x,22+j*4,2,2,hair);if(j===4)r(x-2,21+j*4,5,2,accent)}
   if(style==='moño'||style==='coletas')for(let a of style==='moño'?[-1]:[-1,1]){
    let x=style==='moño'?(side?-8:-4):a*11,y=style==='moño'?4:12;
    blob(x,y,5,5,ink);blob(x,y,4,4,hair);r(x-2,y-3,4,1,hi);r(x-3,y+3,6,2,accent);
    if(style==='coletas')for(let j=0;j<10;j++)r(x-2+Math.round(s*j*.3),y+5+j,5-j*.28,1,deep)
   }
  }
  locks();
  for(let a of [-1,1]){
   const h=H-dy-Math.round(Math.max(0,a*Math.cos(t))*4*(f>=6)),x=side?0:a*Math.floor(b*.55),u=side?Math.round(s*a*9):x,y=waist+Math.floor((h-waist)*.48);
   const fabric=look==='falda'||look==='sport'?skin:a<0?'#282441':'#353450';
   limb(x,waist,side?Math.round(u*.5)+2:x,y,3,fabric);limb(side?Math.round(u*.5)+2:x,y,u,h-4,2,fabric);
   if(look==='falda'||look==='sport'){r(u-2,h-10,5,7);r(u-1,h-10,3,6,'#ebdace')}
   r(u-2,h-4,6,4);r(u-2,h-3,7,3);r(u-1,h-3,4,1,'#804452');r(u-2,h-1,7,1,'#373048')
  }
  const arm=a=>{let u=side?-Math.round(a*s*7):a*(b+2),v=waist+3+(side?0:Math.round(s*a*2));limb(side?0:a*(b-1),23,u,v-4,3,shade(coat,a===1?.83:1));r(u-2,v-5,5,2,accent);blob(u,v-1,2,3,ink);blob(u,v-1,1,2,skin)};
  arm(1);if(!side)arm(-1);
  for(let j=21;j<=waist+2;j++){let u=w-(j>27&&j<waist-2?1:0);r(-u,j,2*u+1,1);r(-u+1,j,2*u-1,1,coat);r(-u+1,j,2,1,shade(coat,1.28));r(u-2,j,2,1,shade(coat,.65))}
  r(-3,19,7,5,low);r(-4,23,9,2,accent);
  if(look==='sport'){r(-w,waist,2*w+1,8);r(-w+1,waist+1,w*2-1,6,'#303353');r(-w+1,waist+1,2,6,accent);r(0,waist+5,1,3)}
  if(look==='falda'||look==='delantal'){
   for(let j=0;j<10;j++){let u=w+Math.floor(j/3);r(-u,waist-2+j,2*u+1,1);if(j<9)r(1-u,waist-2+j,2*u-1,1,look==='falda'?'#37334c':coat);if(j===7)r(1-u,waist-2+j,2*u-1,1,accent)}
  }
  if(['peto','delantal'].includes(look)){for(let i of [-4,3])r(i,24,2,10,accent);r(-4,30,9,waist-27,accent);r(-3,waist-4,6,3,shade(accent,.72))}
  else if(look==='sport'){r(-w+1,27,w*2-1,3,accent);r(-w+1,waist-1,w*2-1,2,accent)}
  else if(!back){r(-1,25,3,5,accent);r(-1,31,2,waist-31,'#ebded5')}
  if(side)arm(-1);
  if(back)locks();
  let fw=style==='rapado'?8:name==='Nara'?9:7;
  blob(0,11,fw+2,10,ink);blob(0,11,fw+1,9,hair);
  if(!back){
   for(let j=7;j<=21;j++){
    const u=fw-Math.max(0,[1,2,4,6][j-18]||0),x=side?Math.min(j-7,5)-3:-u;
    r(x-1,j,u-x+2,1);r(x,j,u-x+1,1,j===21?low:skin);r(x,j,1,1,low)
   }
   if(side){r(fw+1,15,2,2,low);blob(0,15,2,2,low);r(-1,14,2,2,skin)}
   for(let x of side?[5]:[-4,4]){
    let tall=style==='coletas'||style==='corte'||style==='ondas'?4:3;
    r(x-2,11,4,1,deep);r(x-2,13,5,1);
    if(f!==4){r(x-2,14,4,tall-1,'#ffefd8');r(x,14,2,tall,ink);r(x,15,2,tall-1,eyes);r(x,14,1,1,'#fff')}
    if(look==='gafas'){r(x-3,12,7,1);r(x-3,13,1,5);r(x+3,13,1,5);r(x-3,17,7,1);r(-1,14,3,1)}
   }
   r(side?5:-1,19,3,1,'#713746');if(name==='Mara'||name==='Emi')r(side?3:-6,17,2,1,'#a4494b')
  }
  if(style==='rizo'||style==='ondas')for(let i=-2;i<=2;i++){let y=3+Math.abs(i)*2;blob(i*4,y,4,4,ink);blob(i*4,y,3,3,hair);r(i*4-2,y-2,3,1,hi)}
  if(style==='punta')for(let j=0;j<5;j++)for(let i=0;i<6;i++)r(-11+j*4+Math.floor(i*.35),Math.abs(j-2)+i,2+i,1,i<2?ink:hair);
  if(!back){
   let fringe={punta:[4,3,5,2],fleco:[2,5,8,2],coletas:[4,4,4,4],corte:[7,4,1,5],rapado:[1,0,0,1],moño:[6,2,0,3],trenza:[2,1,3,7]}[style]||[4,2,1,4];
   for(let j=0;j<4;j++)for(let i=0;i<=fringe[j];i++)r(-8+j*4+Math.floor(i*.38),6+i,5-Math.floor(i*.45),1,i===fringe[j]?deep:hair);
   if(style!=='rapado')r(-8,9,side?6:2,side?10:7,hair)
  }
  r(-6,5,4,1,hi);r(-3,4,4,1,hi);r(3,5,2,1,hi);
  if(look==='cascos')for(let x of side?[-1]:[-9,9]){r(x-2,11,5,8);r(x-1,12,3,6,accent)}
  if(style==='fade'){r(-10,6,21,5,'#275763');r(-8,3,17,5,'#428c87');r(-5,1,12,3,accent);r(side?1:-11,9,13,2,ink);r(-3,6,6,3,accent)}
  if(style==='rock'||style==='pixie'){
   for(let j=0;j<5;j++){let v=style==='rock'?j:4-j;r(-10+j*4,4+j%2,5,4+v,deep);r(-9+j*4,3+j%2,3,4+v,j===1?accent:hair)}
   for(let j=0;j<3;j++)r(-10+j*2,8,2,11-j*3,hair);
   r(-9,16,2,3,accent)
  }
  if(style==='rock'){r(-5,24,10,3,ink);r(-1,28,2,3,accent);r(-3,32,7,2,accent);r(-2,34,4,2,accent)}
  if(style==='twin'||style==='high'||style==='braid'){
   for(let a of style==='twin'?[-1,1]:[-1]){
    let v=a*10;blob(v,7,4,4,ink);blob(v,7,3,3,hair);r(v-2,7,5,2,accent);
    for(let j=0;j<19;j++){let x=v+Math.round(Math.sin(j*.24)+s*j*.21)+a*2;r(x-3,j+10,6,1);r(x-2,j+10,4,1,j%5===0?hi:hair)}
    r(v-1,27,4,2,accent)
   }
   if(style==='braid'){r(-10,5,20,3,fabricWhite);r(-8,2,16,3,fabricWhite);r(-6,1,11,1,fabricWhite)}
   if(style==='high'){r(-9,5,18,3,accent);for(let x of [-7,1]){r(x,4,7,5);r(x+1,5,5,3,'#4e9aab')}}
  }
  if(style==='fluff'||style==='surf')for(let j=0;j<6;j++){let x=-9+j*3,y=4+Math.floor(Math.abs(2-j)*1.3);blob(x,y,4,4,ink);blob(x,y,3,3,hair);r(x-2,y-2,4,1,style==='surf'?'#ffba58':hi)}
  if(look==='skate'){r(-6,23,13,4,accent);r(-3,27,1,6,fabricWhite);r(3,27,1,6,fabricWhite);r(-4,37,10,4,deep)}
  if(look==='cámara'&&!back){for(let j=0;j<11;j++)r(5-j,24+j,2,1);r(-7,33,12,9);r(-6,34,10,5,'#645a75');blob(-1,37,3,3,ink);r(-2,36,3,3,accent)}
  c.restore()
 }
 return sheet
}
