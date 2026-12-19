/* Run the game's actual wardrobe compositor and character painter against
   all frames without needing a web browser. Uses Canvas2D via napi-rs. */
const fs=require('fs'),{createCanvas,loadImage}=require('@napi-rs/canvas');
const assert=require('node:assert/strict');
const document={createElement:(tag)=>{assert.equal(tag,'canvas');return createCanvas(1,1)}};
const modular=Function('document',fs.readFileSync('modular.js','utf8')+';return ModularNPC;')(document);
const src=fs.readFileSync('luz.js','utf8');
const code=src.slice(src.indexOf(' person(a,x,y,k){'),src.indexOf(' item(a){'));
const elenco=Function(fs.readFileSync('reparto.js','utf8')+';return elenco;')();
const record={time:480,preparedDay:1,day:1};
const render=Function('elenco','uniformado','escolar','record','return ({'+code+'}).person')(elenco,()=>record.time<900,()=>true,record);
(async()=>{
 const keys=['identidades','colegio','piel',...Array.from({length:7},(_,i)=>'civil'+i)];
 const textures={};for(const k of keys)textures['mod-'+k]=await loadImage('assets/modular/'+k+'.png');
 const config=JSON.parse(fs.readFileSync('assets/modular/identidades.json','utf8'));
 const scene={textures:{get:k=>({getSourceImage:()=>textures[k]})},cache:{json:{get:()=>config}}};
 const {cast,schoolCast}=modular.assemble(scene);assert.equal(Object.keys(cast).length,25);assert.equal(Object.keys(schoolCast).length,24);assert.equal(cast.Zen,undefined);
 let checked=0;fs.mkdirSync('/tmp/qa141',{recursive:true});
 for(let mode=Number(process.env.MODE||0);mode<=Number(process.env.MODE||0);mode++)for(let f=0;f<18;f++){
  if(process.env.RESUME&&fs.existsSync("/tmp/qa141/"+mode+"-"+f+".png"))continue;
  const out=createCanvas(25*96,3*160),ctx=out.getContext('2d');ctx.imageSmoothingEnabled=false;
  for(const [i,id] of config.identities.entries()){
   const atlas=mode||!id.school?cast[id.name]:schoolCast[id.name];
   const ac=atlas.getContext('2d');
   for(let v=0;v<3;v++){
    const pix=ac.getImageData(f*96,v*160,96,160).data;
    let count=0;for(let p=3;p<pix.length;p+=4)if(pix[p]>0)count++;
    assert(count>700, id.name+' '+v+' '+f);
    const player={},actor={skin:atlas,label:id.name,walk:f>=6,distance:(f-6)*5.5+.1,facing:v,sign:1};record.time=mode?950:470;
    const g={c:ctx,player,schoolCast:{Zen:atlas},civilZen:atlas,turn:v,flip:false,walking:f>=6,travel:(f-6)*11+.1,t:f*370};
    render.call(g,actor,i*96+48,(v+1)*160-5,2.25/(elenco[id.name]?.size||({Mara:1.10,Nara:.88}[id.name]||1)));checked++;
   }
  }
  fs.writeFileSync('/tmp/qa141/'+mode+'-'+f+'.png',out.toBuffer('image/png'));
 }
 console.log('Wardrobe compositor and actual game painter:',checked,'nonempty frames');
})().catch(e=>{console.error(e);process.exit(1)});
