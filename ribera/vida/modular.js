/* NPC wardrobe renderer. Identity art is never repainted or rescaled.
   All cels share the original foot origin; only the uniform is fitted at
   the measured neck seam. Zen is intentionally not part of this module. */
const ModularNPC=(()=>{
 const W=96,H=160,F=18;
 const canvas=(w,h)=>{const a=document.createElement('canvas');a.width=w;a.height=h;return a};
 const ctx=a=>{const c=a.getContext('2d',{willReadFrequently:true});c.imageSmoothingEnabled=false;return c};
 const image=(s,k)=>s.textures.get(k).getSourceImage();
 function preload(s){
  const dir='assets/modular/';
  s.load.json('npc-config',dir+'identidades.json?v=141');
  for(const outfit of ['civil','school'])s.load.image('jade-rd-'+outfit,'assets/jade/'+outfit+'.png?v=142');
  for(const key of ['identidades','colegio','piel',...Array.from({length:7},(_,i)=>'civil'+i)])
   s.load.image('mod-'+key,dir+key+'.png?v=141');
 }
 function assemble(s){
  const config=s.cache.json.get('npc-config'),head=image(s,'mod-identidades'),school=image(s,'mod-colegio'),mask=image(s,'mod-piel');
  const body=canvas(school.width,school.height),bc=ctx(body),mc=ctx(canvas(mask.width,mask.height));
  mc.drawImage(mask,0,0);const skin=mc.getImageData(0,0,mask.width,mask.height).data;
  const frame=canvas(W,H),fc=ctx(frame),cast={},schoolCast={};
  const bob=f=>f===2||f===3||f>=6&&[2,3].includes((f-6)%6)?-1:0;
  const cache=new Map(),limit=30;
  function build(id,uniform){
   // Jade usa cels completos, sin recomponer extremidades ni cabeza.
   if(id.name==='Jade'){
    const atlas=canvas(F*W,3*H);ctx(atlas).drawImage(image(s,'jade-rd-'+(uniform?'school':'civil')),0,0);
    return atlas;
   }
   const variant=Number(id.female),civil=image(s,'mod-civil'+Math.floor(id.index/4));
   if(uniform){
    bc.clearRect(0,0,body.width,body.height);bc.drawImage(school,0,0);
    const p=bc.getImageData(0,0,body.width,body.height),a=p.data;
    for(let i=0;i<a.length;i+=4)if(skin[i+3]){
     const d=(skin[i]-225)*.82;
     for(let k=0;k<3;k++)a[i+k]=Math.max(0,Math.min(255,id.skin[k]+d));
    }
    bc.putImageData(p,0,0);
   }
   {
    const atlas=canvas(F*W,3*H),ac=ctx(atlas);
    for(let v=0;v<3;v++)for(let f=0;f<F;f++){
     fc.clearRect(0,0,W,H);
     if(uniform){
      const row=variant*3+v,top=config.neck[variant][v]-1;
      const [neckX,collar]=id.fit[v],dest=collar-3;
      // Original head is the master. Fit the collar under its neck,
      // with horizontal correction confined to the upper body.
      const sourceX=v===1?(variant?50:48):48,dx=neckX-sourceX;
      for(let y=dest;y<H;y++){
       const sy=Math.min(H-1,top+Math.floor((y-dest)*(H-top)/(H-dest)));
       const shift=Math.round(dx*Math.max(0,1-(y-dest)/48));
       fc.drawImage(body,f*W,row*H+sy,W,1,shift,y,W,1);
      }
     }else fc.drawImage(civil,f*W,(id.index%4*3+v)*H,W,H,0,0,W,H);
     fc.drawImage(head,id.index*W,v*H,W,H,0,bob(f),W,H);
     ac.drawImage(frame,f*W,v*H);
    }
    return atlas;
   }
  }
  function get(id,uniform){
   const key=id.name+':'+uniform;
   if(cache.has(key)){const hit=cache.get(key);cache.delete(key);cache.set(key,hit);return hit}
   const atlas=build(id,uniform);cache.set(key,atlas);
   while(cache.size>limit)cache.delete(cache.keys().next().value);
   return atlas;
  }
  for(const id of config.identities){
   Object.defineProperty(cast,id.name,{enumerable:true,get:()=>get(id,false)});
   if(id.school)Object.defineProperty(schoolCast,id.name,{enumerable:true,get:()=>get(id,true)});
  }
  return {cast,schoolCast};
 }
 return {preload,assemble};
})();
