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
const record={arcade:0,day:1,time:420,energy:85,links:{},chat:{},seen:{},stage:0,carp:0,baskets:0,voley:0,goles:0,choice:'',shells:[],area:'zen',intro:0,preparedDay:0,attendanceDay:0};
const cacheKey='riberaVida1';
try{const old=JSON.parse(localStorage.getItem(cacheKey)||localStorage.getItem('riberaOrigen1'));if(old){Object.assign(record,old);if(old.intro==null&&old.started)record.intro=4}}catch{}
// Restaurar nombres y conservar conversaciones de revisiones anteriores.
if(!record.roster92){
 for(let map of ['links','chat'])for(let [old,n] of [['Nora','Alba'],['Lía','Iris'],['Mika','Noa'],['Iris','Sora']].reverse()){
  if(record[map][old]!=null){if(record[map][n]==null)record[map][n]=record[map][old];delete record[map][old]}
 }
 const names={Nora:'Alba',Lía:'Iris',Mika:'Noa',Iris:'Sora'};
 const seen={...record.seen};
 for(let [old,n] of Object.entries(names))for(let suffix of ['visit','chat','call'])delete record.seen[old+suffix];
 for(let [old,n] of Object.entries(names))for(let suffix of ['visit','chat','call'])if(seen[old+suffix]!=null)record.seen[n+suffix]=seen[old+suffix];
 record.roster92=true
}
function save(){try{localStorage.setItem(cacheKey,JSON.stringify(record));return true}catch{return false}}
const objetivos=[
 ['casa','receptor','Escucha el mensaje en la radio del salón'],
 ['nara','bear','Busca la cinta en el peluche de Nara'],
 ['aula','desk','Lee la nota en el pupitre de 2º B'],
 ['radio','radio','Reproduce la cinta en la radio escolar'],
 ['centro','Vega','Encuentra a Vega en Gran Vía'],
 ['playa','faro','Inspecciona el faro'],
 ['nara','bear','Compara la letra con la nota del peluche'],
 ['casa','receptor','Escucha el mensaje de mamá'],
 ['casa','receptor','Pon la cinta del faro en el receptor']
];
const zonasTitulo={gym:'Gimnasio',comedor:'Comedor',vestibulo:'Vestíbulo',casa:'Casa de Zen',afueras:'Las afueras',centro:'Ciudad',instituto:'Instituto',aula:'Aula 2º B',radio:'Radio escolar',playa:'Playa',parque:'Parque',cine:'Cine Vela'};
const relatos=[
 ['Mensaje de mamá','Zen, he salido temprano. Nara ha dejado una cinta en el bolsillo de su peluche. Escúchala antes de ir a clase.'],
 ['Nota de Nara','A las 7:12 alguien ha dicho nuestros nombres. He grabado el final. Busca el horario de la radio en tu pupitre.'],
 ['Horario de 2º B','La emisión empieza a las ocho. A las siete la cabina estaba cerrada. ¿De dónde venía la señal?'],
 ['Radio escolar','La fecha de esta grabación es de hace quince años. Vega guarda las fotos del puerto de aquel año. Búscala en Contactos para saber dónde está.'],
 ['Vega','En el reverso de esta foto pone «tercer escalón, cara al mar». Es el viejo faro de la playa. Toma mi linterna.'],
 ['Zen · Bajo el escalón','Una caja de lata. Dentro hay una foto de mamá con una antena y otra cinta con la letra de Nara. ¿Cómo puede ser?'],
 ['Zen','Es la misma letra. ¿Le cuento a mamá que Nara también ha oído la señal?'],
 ['Mensaje de mamá','Esa era mi emisora. La cerraron la noche en que desapareció el barco de tu abuelo. Pon la cinta, Zen.'],
 ['La cinta · 07:12','«Aquí el Estrella del Norte. Si podéis oírnos, mañana a las siete y doce, dejad encendida la luz del muelle».']
];
const saludos={};
function casas(items){return items.map(([x,y,w,d,h,p,kind,sign])=>({x,y,w,d,h,p,kind,sign}))}
const fincas={
 afueras:casas([[-870,-200,180,156,207,2,'casa',''],[-540,-117,201,193,166,5,'cafe','HORNO'],[-124,-52,248,214,221,0,'hogar','CASA ZEN'],[361,-162,176,208,207,3,'casa',''],[650,-116,176,211,149,4,'casa','']]),
 instituto:casas([[-1680,-410,342,112,192,3,'cafe','PATIO'],[-1125,-424,280,109,182,1,'casa','GRADAS'],[-720,-296,265,186,222,2,'biblioteca','LIBROS'],[-455,-296,208,186,244,0,'comedor','CANTINA'],[-247,-217,494,252,282,0,'hall','INSTITUTO'],[247,-296,212,182,243,0,'emisora','RADIO'],[459,-296,260,184,212,2,'club','CLUB'],[928,-432,338,95,179,5,'gym','GIMNASIO'],[1430,-414,260,120,190,2,'cafe','KIOSCO']]),
 playa:casas([[-1230,-215,175,170,155,5,'cafe','HELADOS'],[912,-245,152,145,250,0,'faro','FARO']]),
 parque:casas([[-640,-283,195,143,156,5,'cafe','TÉ VERDE'],[470,-260,180,150,155,4,'club','CLUB']])
};
const limites={centro:[-2400,2400,-482,259],afueras:[-820,820,-440,228],instituto:[-1640,1640,-476,244],playa:[-1210,1210,-325,240],parque:[-795,795,-444,245]};
const puntos={gym:[0,115],comedor:[0,115],vestibulo:[0,112],
 casa:[0,98],afueras:[0,68],instituto:[0,62],aula:[80,163],radio:[0,99],playa:[0,78],centro:[86,56],parque:[0,80],cine:[0,98]
};
const saltos={gym:[['Patio','instituto']],comedor:[['Patio','instituto']],vestibulo:[['Aula 2º B','aula'],['Comedor','comedor'],['Radio','radio'],['Gimnasio','gym']],
 casa:[['Afueras','afueras']],afueras:[['Casa','casa'],['Dormitorio','zen'],['Cocina','cocina'],['Horno','horno']],
 instituto:[['Aula 2º B','aula'],['Radio','radio'],['Baloncesto','instituto',-1170,45],['Fútbol','instituto',1140,45],['Vestíbulo','vestibulo']],
 centro:[['Gran Vía','centro'],['Arcade','arcade'],['Neón','centro',2150,55],['Mercado','centro',-1310,27],['Muelle','centro',1470,42]],
 playa:[['Vóley','playa',-620,28],['Orilla','playa'],['Faro','playa',982,-152]],
 parque:[['Fuente','parque'],['Merendero','parque',-410,53]],
 aula:[['Patio','instituto'],['Radio','radio']],radio:[['Patio','instituto'],['2º B','aula']],cine:[['Gran Vía','centro']]
};
function solar(z){
 const im=document.createElement('canvas');im.width=5120;im.height=832;let c=im.getContext('2d');c.translate(2560,544);
 let seed=217;const rnd=n=>Math.floor((seed=seed*16807%2147483647)/2147483647*n);
 const r=(x,y,w,h,t)=>{c.fillStyle=t;c.fillRect(x,y,w,h)};
 if(z==='playa'){
  sand(r,rnd);
 }else{
  r(-2560,-544,5120,832,z==='afueras'?'#635860':'#48856c');
  for(let i=0;i<9500;i++)r(rnd(4420)-2210,rnd(832)-544,rnd(13)+2,2,rnd(2)?'#e5dc7533':'#24375a30');
  const path=(x,y,w,h)=>{for(let a=x;a<x+w;a+=32)for(let b=y;b<y+h;b+=16){r(a,b,31,15,z==='instituto'?['#b28b76','#c79e80','#ba9682'][rnd(3)]:['#aa7061','#9d6358','#b87d66'][rnd(3)]);r(a,b,31,1,'#ffdca681')}};
  path(-2250,14,4500,112);path(-94,-544,192,832);path(-820,-249,1640,96);
  if(z==='instituto'){
   for(let x of [-1170,1140]){
    const tint=x<0?'#396889':'#338465';
    r(x-270,-330,540,340,'#fff0bd');r(x-266,-326,532,332,tint);
    for(let i=-245;i<240;i+=49)r(x+i,-325,24,328,'#133b5022');
    r(x-267,-160,534,4,'#ffecbb');for(let j of [-330,-66]){r(x-98,j,196,76,'#ffefcc');r(x-94,j+4,188,68,x<0?'#bd5846':tint)}
    for(let i=0;i<6.3;i+=.02)r(x+Math.round(Math.cos(i)*65),-160+Math.round(Math.sin(i)*54),4,4,'#fff2c7')
   }
  }
 }
 return im
}
