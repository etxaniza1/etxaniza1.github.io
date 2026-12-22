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
const zonasTitulo={gym:'Gimnasio',arena:'Arena Orbit',comedor:'Comedor',vestibulo:'Vestíbulo',casa:'Casa de Zen',afueras:'Las afueras',centro:'Ciudad',instituto:'Instituto',aula:'Aula 2º B',radio:'Radio escolar',playa:'Playa',parque:'Parque',cine:'Cine Vela'};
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
const limites={centro:[-2400,2400,-482,259],afueras:[-820,820,-440,228],instituto:[-1640,1640,-476,244],playa:[-1210,1210,-325,240],parque:[-795,795,-444,245]};
const puntos={arena:[-800,-172],gym:[0,115],comedor:[0,115],vestibulo:[0,112],
 casa:[0,98],afueras:[0,68],instituto:[0,62],aula:[80,163],radio:[0,99],playa:[0,78],centro:[86,56],parque:[0,80],cine:[0,98]
};
const saltos={arena:[['Ciudad','centro']],gym:[['Patio','instituto']],comedor:[['Patio','instituto']],vestibulo:[['Aula 2º B','aula'],['Comedor','comedor'],['Radio','radio'],['Gimnasio','gym']],
 casa:[['Afueras','afueras']],afueras:[['Casa','casa'],['Dormitorio','zen'],['Cocina','cocina'],['Horno','horno']],
 instituto:[['Aula 2º B','aula'],['Radio','radio'],['Baloncesto','instituto',-1170,45],['Fútbol','instituto',1140,45],['Vestíbulo','vestibulo']],
 centro:[['Gran Vía','centro'],['Arcade','arcade'],['Neón','centro',2150,55],['Mercado','centro',-1310,27],['Muelle','centro',1470,42]],
 playa:[['Vóley','playa',-620,28],['Orilla','playa'],['Faro','playa',982,-152]],
 parque:[['Fuente','parque'],['Merendero','parque',-410,53]],
 aula:[['Patio','instituto'],['Radio','radio']],radio:[['Patio','instituto'],['2º B','aula']],cine:[['Gran Vía','centro']]
};
