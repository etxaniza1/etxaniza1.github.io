/* Each original NPC retains their own palette, hair and clothes.
   Layout: 8 front walk, 8 profile walk, 8 back walk, 8 idle.
   Left profile is mirrored; all frames share a stable foot anchor. */
const MotionNPC=(()=>{
 const names=['Vega','Jade','Coral','Sora','Ren','Kaito','Bruno','Iker','Ada','Leire','Hana','Nami','Darío','Elian','Tao','Luan','Celia','Yuna','Asha','Mina','Alba','Iris','Noa','Nara','Mara'];
 function preload(s){for(let i=0;i<5;i++)s.load.image('motion160-'+i,'assets/motion160/npc-motion-'+i+'-v160.webp')}
 function assemble(s){
  const cast={},motion={};for(let i=0;i<names.length;i++){let name=names[i],source=s.textures.get('motion160-'+Math.floor(i/5)).getSourceImage(),offset=(i%5)*640;
   motion[name]={source,offset,phase:(i*137)%1000};const portrait=document.createElement('canvas');portrait.width=96;portrait.height=160;const c=portrait.getContext('2d');c.imageSmoothingEnabled=false;c.drawImage(source,0,offset+480,96,160,0,0,96,160);cast[name]=portrait;
  }return {cast,motion}
 }
 function frame(a,t){const dir=a.facing??0,move=a.walk&&a.distance!=null,phase=move?Math.floor(a.distance/12.8)%8:dir===0?Math.floor((t+(a.animPhase||0))/170)%8:dir===1?7:3;return {row:move?dir:dir===0?3:dir,frame:phase,mirror:dir===1&&(a.walk?a.sign:(a.lastSign??a.sign))<0}}
 return {preload,assemble,frame,names};
})();
