'use strict';
// Each character has its own 48×80 frames, 6 idle + 12 walking, 3 views.
// These are separate original designs (not recolors of the existing cast).
const elenco={Vega:{size:1},Jade:{size:1},Coral:{size:1},Sora:{size:1}};
function persona(name,source){
 const i=Object.keys(elenco).indexOf(name);
 if(i<0)throw new Error('NPC no encontrado: '+name);
 const canvas=document.createElement('canvas');
 canvas.width=864;canvas.height=240;
 const ctx=canvas.getContext('2d');ctx.imageSmoothingEnabled=false;
 ctx.drawImage(source,0,i*240,864,240,0,0,864,240);
 return canvas;
}
