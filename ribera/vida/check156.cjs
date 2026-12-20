const fs=require('fs'),{createCanvas,loadImage}=require('@napi-rs/canvas'),assert=require('node:assert/strict');
const document={createElement:()=>createCanvas(1,1)};
const points={};
const {FloorPlan,HomeArt}=Function('document','puntos','RoomVolume',fs.readFileSync('home-art-v156.js','utf8')+'\n'+fs.readFileSync('floorplan-v156.js','utf8')+';return {FloorPlan,HomeArt};')(document,points,{known:()=>false});
const src=fs.readFileSync('luz-v156.js','utf8'),code=src.slice(src.indexOf(' person(a,x,y,k){'),src.indexOf(' item(a){'));
const person=Function('elenco','return ({'+code+'}).person')({});
(async()=>{
 const atlas=await loadImage(Function(fs.readFileSync('home-atlas-v155.js','utf8')+';return HOME_ATLAS_DATA')());
 const hero=await loadImage(Function(fs.readFileSync('zen-preview-v5/atlas.js','utf8')+';return asset("zen-atlas")')());
 const scene={worlds:{},textures:{get:k=>({getSourceImage:()=>k===HomeArt.key?atlas:hero})},turn:0,walking:false,t:0,player:{},item(a){person.call(this,a,...FloorPlan.project(this,a.x,a.y))}};
 for(const p of FloorPlan.plans)for(const z of p.zones)scene.worlds[z]={things:[],actions:[]};
 FloorPlan.install(scene);
 for(const z of ['casa','piso']){const p=FloorPlan.get(z);assert(FloorPlan.free(scene,z,...p.stairLanding),z+' blocked landing');assert.equal(FloorPlan.roomAt(p,...p.stairLanding).id,z);}
 for(const z of ['casa','piso','zen','cocina','aseo','nara','mara']){
  const p=FloorPlan.get(z),[x,y]=p.spawn[z],q=[[x,y]],seen=new Set([x+':'+y]);
  assert(FloorPlan.free(scene,z,x,y),z+' blocked spawn');
  for(let i=0;i<q.length;i++)for(const [dx,dy] of [[12,0],[-12,0],[0,12],[0,-12]]){
    const a=q[i][0]+dx,b=q[i][1]+dy,key=a+':'+b;if(seen.has(key)||!FloorPlan.free(scene,z,a,b))continue;seen.add(key);q.push([a,b]);
  }
  const rooms=p.zones.filter(name=>q.some(([a,b])=>FloorPlan.roomAt(p,a,b)?.id===name));
  const inaccessible=FloorPlan.objects(scene,p,'actions').filter(a=>!a.skin&&!q.some(([x,y])=>FloorPlan.roomAt(p,x,y)?.id===a.room&&Math.hypot(x-a.x,y-a.y)<43)).map(a=>a.label+'@'+a.x+','+a.y);
  assert.equal(rooms.length,p.zones.length,z+' room connectivity');assert.equal(inaccessible.length,0,z+' inaccessible actions: '+inaccessible);console.log(z,q.length,rooms,inaccessible);
  if(['casa','zen'].includes(z)){const out=createCanvas(1536,864);scene.c=out.getContext('2d');scene.c.scale(2,2);scene.c.imageSmoothingEnabled=false;scene.roomPlan=p;scene.player={x,y};scene.things=FloorPlan.objects(scene,p,'things');scene.actions=FloorPlan.objects(scene,p,'actions');FloorPlan.draw(scene);fs.mkdirSync('/tmp/ribera-check156',{recursive:true});fs.writeFileSync('/tmp/ribera-check156/'+z+'.png',out.toBuffer('image/png'));}
 }
})().catch(e=>{console.error(e);process.exit(1)});
