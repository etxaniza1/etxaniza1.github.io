const fs=require('fs'),{createCanvas,loadImage}=require('@napi-rs/canvas'),assert=require('node:assert/strict');
const document={createElement:()=>createCanvas(1,1)};
const modular=Function('document',fs.readFileSync('modular.js','utf8')+';return ModularNPC;')(document);
const src=fs.readFileSync('luz.js','utf8'),code=src.slice(src.indexOf(' person(a,x,y,k){'),src.indexOf(' item(a){'));
const elenco=Function(fs.readFileSync('reparto.js','utf8')+';return elenco;')();
const record={time:480,preparedDay:1,day:1};
const render=Function('elenco','uniformado','escolar','record','return ({'+code+'}).person')(elenco,()=>record.time<900,()=>true,record);
(async()=>{
const keys=['identidades','colegio','piel',...Array.from({length:7},(_,i)=>'civil'+i)],textures={};
for(const k of keys)textures['mod-'+k]=await loadImage('assets/modular/'+k+'.png');
for(const k of ['civil','school'])textures['jade-rd-'+k]=await loadImage('assets/jade/'+k+'.png');
const config=JSON.parse(fs.readFileSync('assets/modular/identidades.json','utf8'));
const scene={textures:{get:k=>({getSourceImage:()=>textures[k]})},cache:{json:{get:()=>config}}};
const {cast,schoolCast}=modular.assemble(scene);assert.equal(Object.keys(cast).length,25);assert.equal(Object.keys(schoolCast).length,24);assert.equal(cast.Zen,undefined);
let count=0;fs.mkdirSync('/tmp/jade-game',{recursive:true});
for(let f=0;f<8;f++){
 const out=createCanvas(768,640),ctx=out.getContext('2d');ctx.fillStyle='#414f58';ctx.fillRect(0,0,768,640);ctx.imageSmoothingEnabled=false;
 for(let outfit=0;outfit<2;outfit++)for(let v=0;v<4;v++){
  const atlas=outfit?schoolCast.Jade:cast.Jade, actor={skin:atlas,label:'Jade',walk:true,distance:f*8.25+.01,facing:v===3?1:v,sign:v===3?-1:1},g={c:ctx,player:{},schoolCast,walking:false,t:150*f};
  const source=atlas.getContext('2d').getImageData((f+6)*96,(v===3?1:v)*160,96,160).data;let opaque=0;for(let i=3;i<source.length;i+=4)if(source[i])opaque++;assert(opaque>1800);
  render.call(g,actor,v*192+96,(outfit+1)*320-4,4.2);count++;
  // Idle in all orientations, never use a walking frame.
  actor.walk=false;render.call({...g,c:createCanvas(240,360).getContext('2d')},actor,120,350,4.2);
 }
 fs.writeFileSync('/tmp/jade-game/frame'+f+'.png',out.toBuffer('image/png'));
}
console.log('PASS:',count,'walking renders, '+count+' idle renders; 25 NPCs and 24 uniforms retained.');
})().catch(e=>{console.error(e);process.exit(1)});
