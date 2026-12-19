const fs=require('fs'),{createCanvas}=require('@napi-rs/canvas');
process.chdir(__dirname)
let atlas=createCanvas(1024,1024),ctx=atlas.getContext('2d'),frames={},X=0,Y=0,max=0;
eval(fs.readFileSync('piezas.js','utf8')+';arte({textures:{createCanvas}})'.replace('createCanvas','createCanvas:build'));
function build(n,w,h){
 let im=createCanvas(w,h)
 return {context:im.getContext('2d'),refresh(){if(n==='tiles')return fs.writeFileSync('tiles.png',im.toBuffer('image/png'));
 if(X+w>1024){Y+=max+2;max=0;X=0}
 if(Y+h>1024)throw Error(n)
 frames[n]={frame:{x:X,y:Y,w,h},rotated:false,trimmed:false,sourceSize:{w,h},spriteSourceSize:{x:0,y:0,w,h}};
 ctx.drawImage(im,X,Y);max=Math.max(max,h);X+=w+2;
 }}
}
fs.writeFileSync('objetos.png',atlas.toBuffer('image/png'));fs.writeFileSync('objetos.json',JSON.stringify({frames,meta:{image:'objetos.png',size:{w:1024,h:1024},scale:1}}))
function map(name,w,h,fn){
 let data=[],objects=[],id=1;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)data.push(fn(x,y));
 function add(k,x,y,width=0,height=0,type='',note=''){
 objects.push({id:id++,name:k,type,x:x-width/2,y:y-height,width,height,visible:true,rotation:0,properties:[{name:'texto',type:'string',value:note}]})}
 function save(){
 const json={type:'map',version:'1.10',tiledversion:'1.10.2',orientation:'orthogonal',renderorder:'right-down',width:w,height:h,tilewidth:16,tileheight:16,nextlayerid:3,nextobjectid:id,tilesets:[{name:'barrio',firstgid:1,tilewidth:16,tileheight:16,tilecount:16,columns:16,image:'tiles.png',imagewidth:256,imageheight:16,margin:0,spacing:0}],layers:[{id:1,type:'tilelayer',name:'Suelo',x:0,y:0,width:w,height:h,data,visible:true,opacity:1},{id:2,type:'objectgroup',name:'Piezas',x:0,y:0,visible:true,opacity:1,objects}]}
 fs.writeFileSync(name+'.tmj',JSON.stringify(json))}
 return {add,save}
}
const yard=map('paseo',96,66,(x,y)=>{
 if(y>=55)return x>=45&&x<51&&y<64?11:9+(x+y)%2
 if(y<38&&x>2&&x<93&&y>4)return 1+(x*7+y*13+x*y)%3
 if(y>=38&&(Math.abs(y-45)<=2||Math.abs(x-48)<4||Math.abs(x-21)<4||Math.abs(x-69)<4||y>=52))return 7+x%2
 return 4+(x*3+y*5+x*y)%3
})
let a=yard.add
a('instituto',480,400,576,165,'hall','Instituto')
a('tienda',1152,400,288,134,'mika','Tienda 24/7')
a('club',1280,829,224,91,'club','Club del lago')
for(let i=0;i<16;i++){
 let x=i*96+48;
 if(i===3||i===11)a('escalera',x,610)
 else a('muro',x,610,96,72)
}
for(let x of [133,840,954,1370,1450,580,382,204,62,1070,1230])a('arbol'+x%3,x,75+x%18,30,18)
for(let x of [76,880,1438])for(let y of [281,435])a('arbol'+(x+y)%3,x,y,32,21)
for(let x of [248,693,1060,1255])a('flores',x,414,76,15,'flores','Regar')
for(let x of [154,663,996,1350])a('farol',x,513,16,13,'farol','Farola')
for(let x of [118,542,947,1440])a('farol',x,862,16,13,'farol','Farola')
for(let [x,y] of [[152,664],[488,675],[858,653],[1362,655],[241,823],[616,806],[992,827],[63,808],[1476,822],[1158,654]])a('arbol'+(x+y)%3,x,y,31,20)
for(let x of [513,903,276,1270])a('banco',x,519,94,23,'banco','Sentarse')
for(let x of [199,604,969,1381])a('banco',x,697,94,22,'banco','Sentarse')
for(let x of [724,812])for(let y of [885,952,1021])a('poste',x,y,14,9)
a('cartel',832,510,76,13,'guia','Indicaciones')
a('cartel',674,854,76,13,'guia','Indicaciones')
a('maquina',1333,401,54,24,'bebida','Refresco')
a('npc0',792,478,16,12,'hablar','Nora')
a('npc1',395,774,16,12,'hablar','Lía')
a('pesca',768,1018,0,0,'pesca','Pescar')
yard.save()
for(let room of ['hall','biblioteca','mika','club']){
 const m=map(room,48,27,(x,y)=>x===0||x===47||y===0||y===26?16:y<7?12:y<9?11:room==='mika'?14:room==='hall'?1+(x+y)%2:13)
 const o=m.add
 o('salida',384,414,0,0,'salida','Salir')
 if(room==='hall'){
 o('tablon',206,121,0,0,'aviso','Tablón')
 o('door',120,145,67,13,'biblioteca','Biblioteca')
 o('door',608,145,67,13,'aula','Aula 2B')
 o('board',363,131);o('clock',505,76)
 for(let x of [63,131,199,569,637,705])o('locker0',x,286,65,21,'taquilla','Taquilla')
 for(let x of [170,582])o('banco',x,372,94,19,'banco','Sentarse')
 o('npc0',457,205,16,12,'hablar','Nora')
 }else{
 for(let x of [144,384,624])o('window2',x,131)
 if(room==='biblioteca'){
 for(let x of [68,154,240,528,614,700])o('shelf',x,215,82,20,'libro','Leer')
 for(let x of [193,574]){o('alfombra',x,359);o('banco',x,301,94,20,'banco','Sentarse');o('mesa',x,365,155,28,'libro','Atlas')}
 }else if(room==='mika'){
 o('nevera',490,177,96,23,'bebida','Zumo');o('nevera',588,177,96,23,'bebida','Zumo')
 for(let x of [100,214,330])o('snacks',x,175,114,20,'compra','Elegir pan')
 for(let x of [135,291])for(let y of [272,365])o('snacks',x,y,115,22,'compra','Elegir pan')
 o('caja',620,245,102,24,'caja','Pagar');o('maquina',652,356,56,22,'bebida','Refresco')
 }else{
 o('alfombra',375,322);o('tablon',266,123,0,0,'aviso','Tablón');o('mesa',375,299,155,38,'mapa','Ver mapa');o('npc2',543,253,16,12,'mikaNPC','Mika');o('tank',118,185,94,20,'peces','Alimentar')
 o('shelf',670,198,83,21,'libro','Diario');o('banco',162,346,94,23,'banco','Sentarse')
 }
 }
 for(let x of [47,722])o('pot',x,393,40,16,'flores','Regar')
 m.save()
}
