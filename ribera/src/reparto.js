'use strict';
// Cada NPC cuenta con un diseño propio, su atlas y 54 fotogramas de 96×160.
// Los atlas previos permanecen independientes, sin volver a generar los sprites.
const elenco={
 Vega:{size:1,sheet:'nuevos',index:0},Jade:{size:1,sheet:'nuevos',index:1},
 Coral:{size:1,sheet:'nuevos',index:2},Sora:{size:1,sheet:'nuevos',index:3},
 Ren:{size:1.04,sheet:'chicos',index:0},Kaito:{size:1.03,sheet:'chicos',index:1},
 Bruno:{size:1.06,sheet:'chicos',index:2},Iker:{size:1.02,sheet:'chicos',index:3},
 Ada:{size:.98,sheet:'chicas',index:0},Leire:{size:1.02,sheet:'chicas',index:1},
 Hana:{size:1,sheet:'chicas',index:2},Nami:{size:.99,sheet:'chicas',index:3},
 Darío:{size:1.04,sheet:'chicos2',index:0},Elian:{size:1.05,sheet:'chicos2',index:1},
 Tao:{size:1,sheet:'chicos2',index:2},Luan:{size:1.03,sheet:'chicos2',index:3},
 Celia:{size:1,sheet:'chicas2',index:0},Yuna:{size:.99,sheet:'chicas2',index:1},
 Asha:{size:1.03,sheet:'chicas2',index:2},Mina:{size:.98,sheet:'chicas2',index:3}
};
function persona(name,source){
 const data=elenco[name];
 if(!data)throw new Error('NPC no encontrado: '+name);
 const canvas=document.createElement('canvas');
 canvas.width=1728;canvas.height=480;
 const ctx=canvas.getContext('2d');ctx.imageSmoothingEnabled=false;
 ctx.drawImage(source,0,data.index*480,1728,480,0,0,1728,480);
 return canvas;
}
