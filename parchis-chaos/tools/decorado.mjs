// Uso: node decorado.mjs <carpeta de salida> <carpeta con los repos kaykit-*-1.0>
// Necesita (npm i): @gltf-transform/core @gltf-transform/functions @gltf-transform/extensions meshoptimizer sharp
// Junta los modelos elegidos de cada pack KayKit en un GLB por tema (una textura, una malla por modelo)
import {NodeIO,Document} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';import {mergeDocuments,unpartition,dedup,prune,quantize,meshopt,textureCompress,flatten,join,weld,dequantize} from '@gltf-transform/functions';import {MeshoptDecoder,MeshoptEncoder} from 'meshoptimizer';import sharp from 'sharp';import fs from 'fs';import path from 'path';
await MeshoptEncoder.ready;
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder,'meshopt.encoder':MeshoptEncoder});
const [,, OUT, R] = process.argv;
const walk=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(d+'/'+e.name):/\.(gltf|glb)$/.test(e.name)?[d+'/'+e.name]:[]);
const C=['red','blue','green','yellow'];const c4=n=>C.map(c=>n+'_'+c);
const kits={
 isla:['medieval-hexagon-pack',[...c4('building_castle'),...c4('building_home_A'),...c4('building_home_B'),...c4('building_tower_A'),...c4('flag'),'building_windmill_red','building_market_yellow','building_church_blue','building_tavern_green','building_well_blue','building_blacksmith_red','building_grain','building_bridge_A',
  'mountain_A_grass_trees','mountain_B_grass_trees','mountain_C_grass','mountain_B','hills_A_trees','hills_B_trees','hills_C','hill_single_B','tree_single_A','tree_single_B','trees_A_medium','trees_B_medium','rock_single_A','rock_single_C','rock_single_D','rock_single_E','waterlily_A','waterplant_B','waterplant_C','cloud_big','cloud_small',
  'fence_wood_straight','fence_stone_straight','tent','barrel','crate_A_big','crate_B_small','crate_open','sack','target','wheelbarrow','resource_lumber','weaponrack']],
 castillo:['dungeon-remastered',['wall','wall_arched','wall_cracked','wall_archedwindow_gated','wall_pillar','wall_corner_small','wall_half','pillar','pillar_decorated','column','barrier','barrier_half','box_large','box_small','barrel_large','barrel_small','keg','crates_stacked','floor_tile_large','floor_tile_big_grate','floor_tile_small_weeds_A','rubble_large','torch_mounted','torch_lit','chest_gold','coin_stack_medium','sword_shield_gold','stairs_narrow',...c4('banner_patternA'),...c4('banner_shield')]],
 ciudad:['city-builder-bits',['building_A_withoutBase','building_B_withoutBase','building_C_withoutBase','building_D_withoutBase','building_E_withoutBase','building_F_withoutBase','building_G_withoutBase','building_H_withoutBase','bench','bush','streetlight','trafficlight_A','trafficlight_C','firehydrant','dumpster','watertower','trash_A','box_A','car_sedan','car_hatchback','car_police','car_taxi','car_stationwagon']]};
for(const [kit,[repo,names]] of Object.entries(kits)){
 const files=walk(`${R}/kaykit-${repo}-1.0`);const find=n=>files.find(f=>path.basename(f).replace(/\.gl.*/,'')===n);
 const doc=new Document();doc.createBuffer();const scene=doc.createScene(kit);let tris=0;
 for(const n of names){const f=find(n);if(!f){console.log('FALTA',n);continue}
  const d=await io.read(f);
  const nodes=d.getRoot().listNodes().filter(x=>x.getMesh());
    const keep=n.includes('windmill')?nodes.find(x=>/fan|blade|sail/i.test(x.getName())):null;
  const map=mergeDocuments(doc,d);
  const add=(name,list)=>{const node=doc.createNode(name),mesh=doc.createMesh(name);node.setMesh(mesh);scene.addChild(node);
   // une las piezas en una sola primitiva
   let P=[],N=[],U=[],I=[],base=0;for(const s of list){const m=s.getWorldMatrix();for(const p of s.getMesh().listPrimitives()){const a=p.getAttribute('POSITION'),b=p.getAttribute('NORMAL'),u=p.getAttribute('TEXCOORD_0'),ix=p.getIndices();const e=[0,0,0];
     for(let i=0;i<a.getCount();i++){a.getElement(i,e);P.push(m[0]*e[0]+m[4]*e[1]+m[8]*e[2]+m[12],m[1]*e[0]+m[5]*e[1]+m[9]*e[2]+m[13],m[2]*e[0]+m[6]*e[1]+m[10]*e[2]+m[14]);b.getElement(i,e);const q=[m[0]*e[0]+m[4]*e[1]+m[8]*e[2],m[1]*e[0]+m[5]*e[1]+m[9]*e[2],m[2]*e[0]+m[6]*e[1]+m[10]*e[2]],l=Math.hypot(...q)||1;N.push(q[0]/l,q[1]/l,q[2]/l);u.getElement(i,e);U.push(e[0],e[1])}
     for(let i=0;i<ix.getCount();i++)I.push(base+ix.getScalar(i));base+=a.getCount()}}
   const buf=doc.getRoot().listBuffers()[0];const acc=(t,A)=>doc.createAccessor().setType(t).setArray(A).setBuffer(buf);
   tris+=I.length/3;mesh.addPrimitive(doc.createPrimitive().setAttribute('POSITION',acc('VEC3',new Float32Array(P))).setAttribute('NORMAL',acc('VEC3',new Float32Array(N))).setAttribute('TEXCOORD_0',acc('VEC2',new Float32Array(U))).setIndices(acc('SCALAR',base<65536?new Uint16Array(I):new Uint32Array(I))).setMaterial(doc.__mat||(doc.__mat=map.get(nodes[0].getMesh().listPrimitives()[0].getMaterial()))));};
  if(keep){const m=nodes.filter(x=>x!==keep);add(n,m);add(n+'_aspas',[keep]);
   // las aspas se guardan centradas en su eje
   const w=keep.getWorldTranslation();const node=doc.getRoot().listNodes().find(x=>x.getName()===n+'_aspas');const a=node.getMesh().listPrimitives()[0].getAttribute('POSITION').getArray();for(let i=0;i<a.length;i+=3){a[i]-=w[0];a[i+1]-=w[1];a[i+2]-=w[2]}}
  else add(n,nodes);
  for(const s of doc.getRoot().listScenes())if(s!==scene)s.dispose();
 }
 doc.getRoot().setDefaultScene(scene);
 for(const n of doc.getRoot().listNodes())if(!scene.listChildren().includes(n))n.dispose();
 await doc.transform(prune(),dedup(),weld(),unpartition(),textureCompress({encoder:sharp,targetFormat:'webp',lossless:true}),meshopt({encoder:MeshoptEncoder,level:'high'}));
 fs.mkdirSync(OUT,{recursive:true});await io.write(`${OUT}/${kit}.glb`,doc);console.log(kit,doc.getRoot().listMeshes().length,'mallas',tris,'tris',doc.getRoot().listTextures().length,'tex',(fs.statSync(`${OUT}/${kit}.glb`).size/1024|0)+'KB');
}
