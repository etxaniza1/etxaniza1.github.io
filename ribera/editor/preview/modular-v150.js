/* NPC: únicamente ropa casual. Las identidades y cels originales se conservan. */
const ModularNPC=(()=>{
 const W=96,H=160,F=18;
 const canvas=(w,h)=>{const a=document.createElement('canvas');a.width=w;a.height=h;return a};
 const ctx=a=>{const c=a.getContext('2d',{willReadFrequently:true});c.imageSmoothingEnabled=false;return c};
 const image=(s,k)=>s.textures.get(k).getSourceImage();
 function preload(s){
  const dir='assets/modular/';
  s.load.json('npc-config',dir+'identidades.json?v=141');
  s.load.image('jade-rd-civil','assets/jade/civil.png?v=144');
  for(const key of ['identidades',...Array.from({length:7},(_,i)=>'civil'+i)])
   s.load.image('mod-'+key,dir+key+'.png?v=141');
 }
 function assemble(s){
  const config=s.cache.json.get('npc-config'),head=image(s,'mod-identidades');
  const frame=canvas(W,H),fc=ctx(frame),cast={};
  const bob=f=>f===2||f===3||f>=6&&[2,3].includes((f-6)%6)?-1:0;
  const cache=new Map(),limit=30;
  function build(id){
   const atlas=canvas(F*W,3*H),ac=ctx(atlas);
   if(id.name==='Jade'){ac.drawImage(image(s,'jade-rd-civil'),0,0);return atlas}
   const civil=image(s,'mod-civil'+Math.floor(id.index/4));
   for(let v=0;v<3;v++)for(let f=0;f<F;f++){
    fc.clearRect(0,0,W,H);
    fc.drawImage(civil,f*W,(id.index%4*3+v)*H,W,H,0,0,W,H);
    fc.drawImage(head,id.index*W,v*H,W,H,0,bob(f),W,H);
    ac.drawImage(frame,f*W,v*H);
   }
   return atlas;
  }
  function get(id){
   const key=id.name;
   if(cache.has(key)){const hit=cache.get(key);cache.delete(key);cache.set(key,hit);return hit}
   const atlas=build(id);cache.set(key,atlas);
   while(cache.size>limit)cache.delete(cache.keys().next().value);
   return atlas;
  }
  for(const id of config.identities)Object.defineProperty(cast,id.name,{enumerable:true,get:()=>get(id)});
  return {cast,schoolCast:cast};
 }
 return {preload,assemble};
})();
