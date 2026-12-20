/* Private draft, isolated from the published game. */
const Draft=(()=>{
 const key='ribera.editor.house.v1';
 const ids=[['aseo','casa','cocina'],['zen','nara','mara','piso']], styles=['aseo','hall','salon','cocina','zen','nara','mara','stairs','studio','laundry','modern','warm','library'];
 const num=(v,min,max)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;
 const point=a=>Array.isArray(a)&&a.length===2&&a.every(n=>num(n,0,1800));
 const text=(x,len)=>typeof x==='string'&&x.length<=len;
 const builtins=['couch','armchair','coffee','tv','books','radio','bedzen','bednara','bedmara','closet','pc','chair','counterSink','counterStove','fridge','counter','table','bath','wc','sink','plant','nightstand','shoeRack','guitar','bear','artdesk','vanity',...Object.keys(ExtraArt.defs)];
 function valid(d){
  if(!d||d.version!==1||!Array.isArray(d.plans)||d.plans.length!==2||!Array.isArray(d.assets)||d.assets.length>40)return false;
  if(!d.assets.every(a=>a&&/^custom:[a-z0-9-]{1,60}$/.test(a.id)&&text(a.name,100)&&text(a.data,1500000)&&/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(a.data)))return false;
  const assetIds=new Set(d.assets.map(a=>a.id));
  return d.plans.every((p,i)=>{
   const allowed=ids[i],root=i?'piso':'casa';
   if(!p||p.id!==(i?'casa-alta':'casa-baja')||p.root!==root||p.outside!==(i?null:'afueras')||!Array.isArray(p.rooms)||p.rooms.length<allowed.length||p.rooms.length>30||!Array.isArray(p.open)||p.open.length>70||!Array.isArray(p.items)||p.items.length>300||!Array.isArray(p.rugs)||p.rugs.length>50)return false;
   if(!p.rooms.every(r=>allowed.includes(r.id)&&styles.includes(r.style)&&num(r.x,0,1600)&&num(r.y,0,1600)&&num(r.w,24,1200)&&num(r.h,24,1200))||!allowed.every(id=>p.rooms.some(r=>r.id===id)))return false;
   if(!p.open.every(o=>['h','v'].includes(o.axis)&&num(o.line,0,1800)&&num(o.a,0,1800)&&num(o.b,o.a+12,1800)))return false;
   if(!p.items.every(a=>allowed.includes(a.room)&&(builtins.includes(a.k)||assetIds.has(a.k))&&num(a.x,0,1800)&&num(a.y,0,1800)&&(a.label==null||text(a.label,100))&&['width','height','depth'].every(k=>a[k]==null||num(a[k],4,500))))return false;
   if(!p.rugs.every(r=>Array.isArray(r)&&r.length===6&&allowed.includes(r[0])&&r.slice(1,5).every(n=>num(n,0,1600))&&/^#[a-fA-F0-9]{6}$/.test(r[5])))return false;
   if(!p.spawn||!allowed.every(id=>point(p.spawn[id]))||!point(p.stairLanding)||!Array.isArray(p.stairs)||p.stairs.length!==4||!point(p.stairs.slice(0,2))||p.stairs[2]!== (i?'casa':'piso')||!text(p.stairs[3],30))return false;
   if(p.stairConfig&&(!['wood','stone','modern'].includes(p.stairConfig.style)||!num(p.stairConfig.width,24,150)||!num(p.stairConfig.height,24,160)))return false;
   return i?p.exit==null:point(p.exit);
  });
 }
 function load(){try{const d=JSON.parse(localStorage.getItem(key));return valid(d)?d:null}catch{return null}}
 function save(d){if(!valid(d))throw Error('Datos del mapa no válidos.');localStorage.setItem(key,JSON.stringify(d));}
 return {key,load,save,valid,ids,styles,builtins,active:load()};
})();
