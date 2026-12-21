/* Frontal HD-2D: the same camera as the street, simple low-detail pixel furniture
   with true projected faces, tall walls, and architectural portals. */
const HDArt=(()=>{
 const styles={
 salon:['#a68b70','#c6b8a0','#7e8d80','#b78e68','wood'],hall:['#9b826b','#c2b9a2','#858b7b','#9e8064','wood'],zen:['#8e8391','#b0c2c7','#647f90','#8d786a','wood'],nara:['#b9a090','#e1bfc4','#b88e9c','#a7897b','wood'],mara:['#a68e72','#c4cbb2','#82937c','#a88e6f','wood'],cocina:['#9eaaa5','#d0d5c9','#839c90','#b8ad96','tile'],aseo:['#83a3a6','#c5dcd5','#6a9698','#8ca9a8','tile'],vestibulo:['#a1aaa5','#d5d9d0','#78928d','#b3bab1','tile'],aula:['#bf9c73','#d7d9c7','#789387','#a58b68','wood'],comedor:['#bcb9a8','#e1d9bf','#99ab90','#aba799','tile'],gym:['#bb8d53','#ccd1c7','#627e8e','#c29b6d','wood'],radio:['#81758c','#a6a1b8','#62576d','#82768a','wood'],biblioteca:['#a38364','#d2c2a8','#8d7964','#b29a7a','wood'],club:['#88768a','#b4a1b8','#665976','#927e92','wood'],cine:['#69475b','#928096','#523d57','#7b5366','carpet'],arcade:['#665775','#9386a9','#55476f','#746587','carpet'],mika:['#a0b7b6','#e1ebe1','#73a3a1','#b0c6c2','tile'],horno:['#ba9b7c','#e4cdb0','#b39371','#c7aa83','tile'],cafe:['#ac8a69','#e1c9a9','#9c7959','#b29175','wood'],farol:['#91a7a3','#bfcec1','#709894','#91ada7','wood']};
 Object.assign(styles,{laboratorio:['#a4b8af','#d8e6e1','#729d99','#a1b9b1','tile'],arte:['#bb997d','#e3d3bd','#a08779','#c19f7e','wood'],terraza:['#8e9b9f','#b4c6ce','#748b97','#a1adb1','tile']});
 const tint=new Map();function tone(h,d){let key=h+d;if(tint.has(key))return tint.get(key);let v=parseInt(h.slice(1),16),s='#'+[v>>16,v>>8&255,v&255].map(n=>Math.max(0,Math.min(255,n+d)).toString(16).padStart(2,'0')).join('');tint.set(key,s);return s}
 function rect(c,x,y,w,h,co){if(w<=0||h<=0)return;c.fillStyle=co;c.fillRect(Math.round(x),Math.round(y),Math.max(1,Math.round(w)),Math.max(1,Math.round(h)))}
 function poly(c,pts,co){c.fillStyle=co;c.beginPath();pts.forEach((v,i)=>i?c.lineTo(...v):c.moveTo(...v));c.closePath();c.fill()}
 function grad(c,x,y,x2,y2,stops){const g=c.createLinearGradient(x,y,x2,y2);stops.forEach(([a,b])=>g.addColorStop(a,b));return g}
 function at(scene,project,x,y,z=0){let [u,v,k]=project(scene,x,y);return [u,Math.round(v-k*z)]}
 function plane(scene,project,x,y,w,d,col){poly(scene.c,[at(scene,project,x,y),at(scene,project,x+w,y),at(scene,project,x+w,y+d),at(scene,project,x,y+d)],col)}
 function base(scene,p,project){const c=scene.c,[floor,wall,trim,grain,kind]=styles[p.rooms[0].style]||styles.hall,[x,y,k]=project(scene,0,0),[right]=project(scene,p.w,0),height=174,top=y-height*k;
  // Ceiling and back wall have the full height of a building façade, not cutaway dollhouse walls.
  c.fillStyle=grad(c,0,0,0,432,[[0,'#192535'],[.55,'#263444'],[1,'#202938']]);c.fillRect(0,0,768,432);
  c.fillStyle=grad(c,0,0,0,Math.max(1,top+45),[[0,tone(wall,-56)],[.8,tone(wall,-41)],[1,tone(wall,-24)]]);c.fillRect(0,0,768,Math.max(0,top+45));
  // Overhead beams establish interior depth without showing a roof from above.
  for(let i=0;i<4;i++){let t=Math.max(0,top-i*24);rect(c,0,t,768,2,tone(wall,-62));rect(c,0,t+2,768,2,tone(wall,-31))}
  poly(c,[[x,top],[right,top],[right,y],[x,y]],grad(c,x,top,x,y,[[0,tone(wall,-12)],[.36,wall],[1,tone(wall,-27)]]));
  rect(c,x,top,right-x,5*k,tone(wall,15));rect(c,x,top+5*k,right-x,3*k,tone(wall,-34));
  rect(c,x,top+13*k,right-x,2*k,tone(wall,11));rect(c,x,top+15*k,right-x,2*k,tone(wall,-19));rect(c,x,y-50*k,right-x,50*k,trim);rect(c,x,y-51*k,right-x,3*k,tone(trim,20));
  rect(c,x,y-9*k,right-x,9*k,tone(trim,-28));rect(c,x,y-9*k,right-x,2*k,tone(trim,11));
  // Panel joints and fine trim, broad material shading without visual noise.
  for(let i=0;i<p.w;i+=84){const [u]=project(scene,i,0);rect(c,u,y-48*k,1,38*k,tone(trim,-12));rect(c,u+1,y-48*k,1,38*k,tone(trim,9))}
  for(let i=0;i<=p.w;i+=210){const [u]=project(scene,i,0);rect(c,u-2*k,top+17*k,4*k,99*k,tone(wall,4));rect(c,u+2*k,top+17*k,1*k,99*k,tone(wall,-14))}
  const lampWidth=Math.min(92,Math.max(42,(right-x)*.18));const lampX=(x+right)/2;const lampY=Math.max(9,top-29*k);rect(c,lampX-lampWidth/2-3,lampY-2,lampWidth+6,10,'#4e5860');rect(c,lampX-lampWidth/2,lampY,lampWidth,5,'#f8e9be');rect(c,lampX-lampWidth/2,lampY+5,lampWidth,2,'#b3b19f');
  const doors=p.links.filter(a=>a.k==='door');
  const st=p.rooms[0].style;
  // Large school board or screen; windows only in unused wall spans.
  if(st==='aula'||st==='laboratorio'||st==='cine'&&p.id==='cine'||st==='gym'){let [u]=project(scene,p.w/2,0),ww=(st==='cine'?255:st==='gym'?150:218)*k,t=top+20*k;rect(c,u-ww/2-3,t-3,ww+6,63*k+6,'#514c50');rect(c,u-ww/2,t,ww,63*k,['aula','laboratorio'].includes(st)?'#3e6659':st==='cine'?'#c5ceda':'#445b71');if(['aula','laboratorio'].includes(st)){rect(c,u-ww*.38,t+16*k,ww*.3,2,'#d7e4c4');rect(c,u-ww*.38,t+28*k,ww*.41,1,'#d7e4c4');rect(c,u+ww*.1,t+16*k,ww*.27,1,'#d7e4c4')}if(st==='gym'){c.font='bold '+Math.round(13*k)+'px sans-serif';c.textAlign='center';c.fillStyle='#e2e5df';c.fillText('RIBERA',u,t+37*k)}}
  else if(st==='terraza'){let [u]=project(scene,p.w/2,0),ww=(p.w-200)*k,t=top+18*k,hh=76*k;rect(c,u-ww/2-4,t-4,ww+8,hh+8,'#465766');rect(c,u-ww/2,t,ww,hh,'#90bac9');for(let i=0;i<16;i++){let bx=u-ww/2+i*ww/16,bh=(18+(i*19)%45)*k;rect(c,bx,t+hh-bh,ww/16-1,bh,['#738b9c','#4f6c83','#69849b'][i%3]);for(let y=t+hh-bh+5;y<t+hh-2;y+=8)rect(c,bx+4,y,3,3,'#e3ce9f')}for(let i=1;i<4;i++)rect(c,u-ww/2+i*ww/4-2,t,4,hh,'#465766');rect(c,u-ww/2,t+hh*.6,ww,3,'#465766');}
  else if(st==='arte'){for(let i=0;i<3;i++){let [u]=project(scene,210+i*150,0),t=top+24*k;rect(c,u-24*k,t,48*k,50*k,'#7c5d48');rect(c,u-21*k,t+3*k,42*k,44*k,'#e6d9bb');rect(c,u-17*k,t+10*k,34*k,18*k,['#9d876f','#7fada6','#a18bb0'][i]);rect(c,u-18*k,t+29*k,36*k,4*k,'#b79177');}}
  else if(!['vestibulo','hall','arcade','radio','club','cine'].includes(st)){
   for(let xx=110;xx<p.w-75;xx+=190){if(doors.some(a=>Math.abs(a.x-xx)<88))continue;let [cx]=project(scene,xx,0),ww=94*k,t=top+20*k,hh=56*k;rect(c,cx-ww/2-4,t-4,ww+8,hh+8,tone(trim,-35));rect(c,cx-ww/2,t,ww,hh,'#a4c6cf');rect(c,cx-ww/2+3,t+hh*.58,ww-6,hh*.42-2,'#84a4a4');rect(c,cx-ww/2+3,t+3,ww-6,2,'#d4e5e3');rect(c,cx-2*k,t,4*k,hh,tone(trim,-14));rect(c,cx-ww/2,t+hh*.55,ww,3*k,tone(trim,-14));rect(c,cx-ww/2-6,t+hh,ww+12,4*k,tone(trim,25))}
  }
  // True perspective floor mesh. Vertices use the same projection as characters and walls.
  const row=kind==='wood'?63:41,col=kind==='wood'?35:41;
  const [f0,f1,f2,f3]=[at(scene,project,0,0),at(scene,project,p.w,0),at(scene,project,p.w,p.h),at(scene,project,0,p.h)];
  poly(c,[f0,f1,f2,f3],floor);poly(c,[f3,f2,[f2[0]+250,432],[f3[0]-250,432]],tone(floor,-8));
  for(let ix=0;ix<p.w;ix+=col){let start=kind==='wood'?-((ix/col)%3)*21:0;for(let iy=start;iy<p.h;iy+=row){let a=Math.max(0,iy),b=Math.min(p.h,iy+row),w=Math.min(col,p.w-ix);if(b<=a)continue;const hash=(Math.floor(ix/col)*11+Math.floor(iy/row)*7+80)%5;plane(scene,project,ix,a,w,b-a,tone(floor,(hash-2)*3));if(kind!=='carpet'){plane(scene,project,ix,a,Math.min(1,w),b-a,tone(grain,-24));plane(scene,project,ix,a,w,1,tone(grain,-17));}}}
  if(st==='gym'){const l=126,r=p.w-126,t=61,b=p.h-44;const line=(x,y,w,d)=>plane(scene,project,x,y,w,d,'#eee4c6');line(l,t,r-l,3);line(l,b,r-l,3);line(l,t,3,b-t);line(r,t,3,b-t);line(l,(t+b)/2,r-l,3);const cx=p.w/2,cy=(t+b)/2;let pts=[];for(let i=0;i<=48;i++){let a=i*Math.PI/24;pts.push(at(scene,project,cx+Math.cos(a)*60,cy+Math.sin(a)*60));}c.strokeStyle='#eee4c6';c.lineWidth=2;c.beginPath();pts.forEach((v,i)=>i?c.lineTo(...v):c.moveTo(...v));c.stroke();}
  for(const [a,b,w,h,color] of p.rugs||[]){plane(scene,project,a,b,w,h,tone(color,-20));plane(scene,project,a+4,b+4,w-8,h-8,color)}
  // Visible side walls run to the foreground. The open front is the camera's viewing plane.
  for(const side of [0,p.w]){const a=at(scene,project,side,0),b=at(scene,project,side,p.h),aa=at(scene,project,side,0,height),bb=at(scene,project,side,p.h,height);poly(c,[a,b,bb,aa],tone(wall,side===0?-38:-26));poly(c,[a,b,at(scene,project,side,p.h,50),at(scene,project,side,0,50)],tone(trim,-24));poly(c,[at(scene,project,side,0,50),at(scene,project,side,p.h,50),at(scene,project,side,p.h,52),at(scene,project,side,0,52)],tone(trim,7));poly(c,[aa,bb,at(scene,project,side,p.h,height-4),at(scene,project,side,0,height-4)],tone(wall,3));poly(c,[a,b,at(scene,project,side,p.h,8),at(scene,project,side,0,8)],tone(trim,-42));for(let j=40;j<p.h;j+=84){poly(c,[at(scene,project,side,j,9),at(scene,project,side,j+2,9),at(scene,project,side,j+2,48),at(scene,project,side,j,48)],tone(trim,-34));}}
  // Contact darkening near the rear wall, subtle directional sunlight on floor.
  if(!['cine','arcade','radio'].includes(st)){const [lx,ly,lk]=project(scene,p.w/2,p.h*.43);c.save();c.translate(lx,ly);c.scale(1,.27);let g=c.createRadialGradient(0,0,0,0,0,180*lk);g.addColorStop(0,'#fff0c233');g.addColorStop(1,'#fff0c200');c.fillStyle=g;c.fillRect(-180*lk,-180*lk,360*lk,360*lk);c.restore()}
  poly(c,[f0,f1,at(scene,project,p.w,30),at(scene,project,0,30)],grad(c,0,y,0,project(scene,0,30)[1],[[0,'#20263755'],[1,'#20263700']]));
 }
 function marker(c,x,y,k,label){c.font='bold '+Math.max(9,Math.round(10*k))+'px sans-serif';c.textAlign='center';const w=c.measureText(label).width+14;rect(c,x-w/2,y-9,w,15,'#233243e8');c.fillStyle='#f9e9d1';c.fillText(label,x,y+2)}
 function portal(scene,a,project){const c=scene.c,p=scene.roomPlan,[x,y,k]=project(scene,a.x,a.k==='exit'?a.y:0);
  if(a.k==='exit'){const [u,v,s]=project(scene,a.x,a.y);plane(scene,project,a.x-32,a.y-15,64,28,'#5f7c7c');marker(c,u,v,s,a.label);scene.hits.push({x:u-45,r:u+45,y:v-18,b:v+18,to:a});return}
  // A full-size doorway: 112 world height, 54 world width (Zen is 69 tall).
  const w=61*k,h=112*k,top=y-h;rect(c,x-w/2-5*k,top-5*k,w+10*k,h+5*k,'#594e4d');rect(c,x-w/2-2*k,top-2*k,w+4*k,h+2*k,'#b3a28b');rect(c,x-w/2,top,w,h,'#503d37');rect(c,x-w/2+4*k,top+4*k,w-8*k,h-4*k,'#766255');rect(c,x-w/2+8*k,top+11*k,w-16*k,47*k,'#667b83');rect(c,x-w/2+10*k,top+13*k,w-20*k,43*k,'#a2bdc3');rect(c,x-w/2+10*k,top+13*k,w-20*k,2*k,'#e1e9d9');rect(c,x+w/2-12*k,y-43*k,6*k,3*k,'#e4c48f');rect(c,x-w/2,y-3*k,w,3*k,'#403e3b');
  marker(c,x,top-12*k,k,a.label);scene.hits.push({x:x-w/2-8,r:x+w/2+8,y:top-23*k,b:y+14,to:a});
 }
 function scale(a,p){if(a.k==='stairs'||a.k==='stairsDown')return .82;if(['bedzen','bednara','bedmara','couch','bath'].includes(a.k))return .88;if(a.k==='hoop')return 1.05;if(['locker','fridge','closet','books','shelf'].includes(a.k))return .9;if(a.k==='plant')return .60;if(a.k==='chair')return .80;return .78}
 function bounds(a,p){let d=RoomVolume.bounds(a.k)||[35,25,40],s=scale(a,p);if(a.low)s*=.72;return d.map(v=>v*s)}
 function blocks(a,x,y,p){const [w,d]=bounds(a,p);return a.solid!==false&&x>a.x-w/2-5&&x<a.x+w/2+5&&y>a.y-d-5&&y<a.y+6}
 function item(scene,a,project){const s=scale(a,scene.roomPlan)*(a.low?.72:1),wrapper={c:scene.c,eye:()=>a.x+(scene.floorView.eye-a.x)/s,project(x,y){const [u,v,k]=project(scene,a.x+(x-a.x)*s,a.y+(y-a.y)*s);return [u,v,k*s]}};RoomVolume.draw(wrapper,a)}
 function finish(scene,p,project){const c=scene.c;const vg=c.createRadialGradient(384,225,95,384,225,480);vg.addColorStop(0,'#111a2400');vg.addColorStop(.7,'#111a2410');vg.addColorStop(1,'#101d345b');c.fillStyle=vg;c.fillRect(0,0,768,432);if(scene.path?.length){const a=scene.path[0],[x,y,k]=project(scene,a.x,a.y);c.strokeStyle='#f6ecc1cc';c.lineWidth=1.5;c.beginPath();c.ellipse(x,y,7*k,3*k,0,0,Math.PI*2);c.stroke()}}
 return {base,portal,item,bounds,blocks,marker,finish};
})();
