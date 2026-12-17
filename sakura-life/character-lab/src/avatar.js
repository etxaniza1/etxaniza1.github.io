// Each PNG atlas has six frames across, four rows S W N E, 40×64 native px.
export const W=40,H=64,parts=['hair','skin','eye','jacket','shirt','pants','shoe','bag'];
export const palettes={hair:['#70472f','#312226','#9a6846','#c09360','#873e33','#5c526b'],skin:['#edb47b','#f2c8a4','#c48a59','#a16e51','#80533d','#55392f'],eye:['#70452d','#3d8290','#567759','#594b82','#403843'],jacket:['#a27b2a','#537c78','#9b4a47','#596476','#806383','#453a3a'],shirt:['#efdaba','#e3e3da','#a7b3b0','#bc775a','#343239'],pants:['#514757','#465d77','#5f6b49','#71624b','#282933'],shoe:['#473534','#403e52','#635746','#584138']};
export const initial={hairStyle:'hair',hair:palettes.hair[0],skin:palettes.skin[0],eye:palettes.eye[0],jacket:palettes.jacket[0],shirt:palettes.shirt[0],pants:palettes.pants[0],shoe:palettes.shoe[0],bag:false,height:'1',name:'Alex'};
const rgb=h=>[parseInt(h.substr(1,2),16),parseInt(h.substr(3,2),16),parseInt(h.substr(5,2),16)];
const levels={hair:[[48,29,30],[76,45,38],[105,65,49],[137,87,63],[166,112,83]],skin:[[134,69,55],[180,103,71],[218,144,90],[247,183,120],[255,212,159]],eye:[[46,33,30],[92,58,43],[250,224,182]],jacket:[[76,53,22],[116,86,28],[162,123,42],[190,150,62],[220,179,93]],shirt:[[116,88,66],[189,164,117],[239,218,170],[255,239,203]],pants:[[43,35,44],[58,49,60],[79,69,81],[105,94,105]],shoe:[[48,33,38],[70,53,52],[158,125,94],[234,208,158],[255,236,198]]};
export function compose(scene,c){
 const canvas=document.createElement('canvas');canvas.width=W*6;canvas.height=H*4;const ctx=canvas.getContext('2d');const temp=document.createElement('canvas');temp.width=canvas.width;temp.height=canvas.height;const t=temp.getContext('2d',{willReadFrequently:true});ctx.imageSmoothingEnabled=false;
 for(const part of parts){if(part==='bag'&&!c.bag)continue;const tex=scene.textures.get(part==='hair'?c.hairStyle:part).getSourceImage();t.clearRect(0,0,temp.width,temp.height);t.drawImage(tex,0,0);
 if(part!=='bag'&&c[part]!==initial[part]){
 const d=t.getImageData(0,0,temp.width,temp.height),p=d.data,v=rgb(c[part]),ps=levels[part],mid=ps[Math.floor(ps.length/2)];
 for(let i=0;i<p.length;i+=4){if(!p[i+3])continue;let index=ps.findIndex(q=>q.every((x,j)=>x===p[i+j]));if(index<0)continue;
 // Preserve shoe soles, eye whites and outline colors.
 if(part==='shoe'&&index>=2||part==='eye'&&index===2)continue;
 const l=ps[index].reduce((a,b)=>a+b)/mid.reduce((a,b)=>a+b);
 for(let j=0;j<3;j++)p[i+j]=Math.round(Math.min(255,v[j]*l));}
 t.putImageData(d,0,0);}
 ctx.drawImage(temp,0,0);
 }
 return canvas;
}
