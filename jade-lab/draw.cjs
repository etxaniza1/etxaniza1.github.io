/* Jade: native pixel cels. Authored key poses; no texture deformation,
 * no rotation or interpolation of a pre-existing garment sprite.
 * All new body pixels are rasterized from the pose's own contours. */
const {createCanvas,loadImage}=require('@napi-rs/canvas');
const fs=require('fs'),path=require('path');
const W=96,H=160,frames=8;
const ink='#150f1a',skin=['#694036','#9b5b43','#c57d58','#db966c'],shirt=['#202e36','#2b444a','#38575c','#4b686b','#68817c'],pants=['#1b1825','#282333','#332e40','#413b4b','#5b5260'],cream=['#786a66','#a49387','#dcc3ac','#f2d8be'],navy=['#13121e','#222234','#35384e','#484d65','#68718a'],bow=['#431f32','#6e263b','#983b4d'],shoe=['#1b1520','#352831','#58505a','#8e7c77','#d7c1aa'];
let pix,ctx;
const hex=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16),255];
function dot(x,y,c){x=Math.round(x);y=Math.round(y);if(x<0||x>=W||y<0||y>=H)return;pix.set(hex(c),(y*W+x)*4)}
function poly(points,c){const p=points.map(([x,y])=>[Math.round(x),Math.round(y)]);for(let y=Math.max(0,Math.min(...p.map(a=>a[1])));y<=Math.min(H-1,Math.max(...p.map(a=>a[1])));y++)for(let x=Math.max(0,Math.min(...p.map(a=>a[0])));x<=Math.min(W-1,Math.max(...p.map(a=>a[0])));x++){let inP=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[i],b=p[j];if((a[1]>y+.5)!=(b[1]>y+.5)&&x+.5<(b[0]-a[0])*(y+.5-a[1])/(b[1]-a[1])+a[0])inP=!inP}if(inP)dot(x,y,c)}}
function line(a,b,col,w=1){let x=Math.round(a[0]),y=Math.round(a[1]),X=Math.round(b[0]),Y=Math.round(b[1]),dx=Math.abs(X-x),sx=x<X?1:-1,dy=-Math.abs(Y-y),sy=y<Y?1:-1,e=dx+dy;while(true){for(let j=0;j<w;j++)for(let i=0;i<w;i++)dot(x+i-(w>>1),y+j-(w>>1),col);if(x===X&&y===Y)break;let e2=2*e;if(e2>=dy){e+=dy;x+=sx}if(e2<=dx){e+=dx;y+=sy}}}
function contour(p,c,edge=ink){poly(p,c);p.forEach((v,i)=>line(v,p[(i+1)%p.length],edge))}
function rect(x,y,w,h,c){poly([[x,y],[x+w,y],[x+w,y+h],[x,y+h]],c)}
function norm(a,b){let dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1;return [dy/l,-dx/l]}
function rails(points,widths){let L=[],R=[];for(let i=0;i<points.length;i++){let p=points[i],n=norm(points[Math.max(0,i-1)],points[Math.min(points.length-1,i+1)]),w=widths[i];L.push([p[0]+n[0]*w,p[1]+n[1]*w]);R.push([p[0]-n[0]*w,p[1]-n[1]*w])}return [L,R]}
function strip(points,widths,colors,far=false,band=false,lightSide=1){
 const [L,R]=rails(points,widths),p=[...L,...R.slice().reverse()];contour(p,colors[far?1:2]);
 const mid=points.map(([x,y],i)=>[x*.55+R[i][0]*.45,y*.55+R[i][1]*.45]);
 poly([...mid,...R.slice().reverse()],colors[far?0:1]);
 L.slice(0,-1).forEach((a,i)=>line([a[0]-.5,a[1]+1],[L[i+1][0]-.5,L[i+1][1]-1],colors[far?2:3]));
 if(band){const stripe=lightSide===-1?R:L;let border=stripe.map((v,i)=>[v[0]*.74+points[i][0]*.26,v[1]*.74+points[i][1]*.26]);let edge=stripe.map((v,i)=>[v[0]*.41+points[i][0]*.59,v[1]*.41+points[i][1]*.59]);poly([...border,...edge.reverse()],cream[far?1:2]);}
 p.forEach((a,i)=>line(a,p[(i+1)%p.length],ink));
 return [L,R];
}
function hand(p,q,far,band){const n=norm(p,q),l=Math.hypot(q[0]-p[0],q[1]-p[1]),u=[(q[0]-p[0])/l,(q[1]-p[1])/l];const at=(t,w)=>[p[0]+u[0]*t+n[0]*w,p[1]+u[1]*t+n[1]*w];
 let shape=[at(0,-3),at(0,3),at(5,3),at(7,1),at(7,-2),at(4,-4)];contour(shape,skin[far?1:2]);poly([at(2,-3),at(5,-3),at(7,-1),at(4,-1)],skin[far?0:1]);line(at(2,2),at(5,2),skin[far?2:3]);line(at(4,-1),at(6,-1),skin[1]);
 if(band){contour([at(-4,-4),at(-4,4),at(0,4),at(0,-4)],cream[far?1:2]);line(at(-3,-3),at(-3,3),cream[3]);}
}
function foot(ank,dir,far,school,side=0){let [x,y]=ank, p;if(dir===1){p=[[x-5,y-3],[x+3,y-3],[x+4,y],[x+9,y+3],[x+10,y+6],[x+9,y+8],[x-8,y+8],[x-8,y+2]]}else{p=[[x-5,y-3],[x+4,y-3],[x+6,y+1],[x+7,y+6],[x+6,y+8],[x-7,y+8],[x-8,y+5],[x-6,y+1]]}
 contour(p,school?shoe[far?0:1]:pants[far?0:2]);const left=x-(dir===1?7:6),right=x+(dir===1?9:6);
 poly([[left,y+4],[right,y+4],[right,y+7],[left,y+7]],school?shoe[1]:cream[far?1:2]);line([left,y+7],[right,y+7],ink);
 if(!school){poly([[x-5,y+1],[x-2,y-2],[x+2,y-1],[x+5,y+3],[x+1,y+4],[x-5,y+3]],pants[far?2:4]);let xx=x+(dir===1?3:0);line([xx-3,y],[xx+2,y],cream[far?1:2]);line([xx-3,y+2],[xx+3,y+2],cream[far?1:3]);line([left,y+5],[right,y+5],cream[far?2:3]);}
 else{line([x-3,y+1],[x+3,y+1],shoe[far?1:3]);line([x-3,y+2],[x+2,y+2],shoe[2]);}
}
const poseSide=[
 // [near knee x,y; ankle x,y; far knee x,y; ankle x,y; near elbow dx,dy; wrist dx,dy; far elbow/wrist], relative to hip
 [[-6,124],[-13,146],[8,121],[15,145],[7,83],[13,99],[-5,85],[-11,100]],
 [[-4,126],[-9,146],[8,120],[9,141],[5,84],[9,101],[-4,86],[-8,102]],
 [[2,124],[-3,146],[10,122],[3,136],[2,86],[4,104],[-1,86],[-3,104]],
 [[6,121],[6,143],[4,124],[-7,143],[-3,85],[-5,103],[4,83],[7,100]],
 [[8,121],[15,145],[-6,124],[-13,146],[-5,85],[-11,100],[7,83],[13,99]],
 [[8,120],[9,141],[-4,126],[-9,146],[-4,86],[-8,102],[5,84],[9,101]],
 [[10,122],[3,136],[2,124],[-3,146],[-1,86],[-3,104],[2,86],[4,104]],
 [[4,124],[-7,143],[6,121],[6,143],[4,83],[7,100],[-3,85],[-5,103]]
];
// Front/back each native pose draws a full garment from the projected
// hip, knee and shoe anchors; all hands have new explicit wrist angles.
const depth=[
 [0,6,0,-1, 6,-3], [0,3,1,-1, 4,-2], [0,0,4,0, 0,1], [1,-1,6,0,-3,5],
 [6,0,-1,0,-3,6], [3,0,-1,1,-2,4], [0,0,0,4,1,0], [-1,1,0,6,5,-3]
];
const bob=[0,1,0,-1,0,1,0,-1];
function drawLeg(h,k,a,dir,far,school,side){
 if(school){
  let cut=[k[0]+(a[0]-k[0])*.25,k[1]+(a[1]-k[1])*.25];
  strip([h,k,cut],[5,4.7,4.4],skin,far,false);
  strip([cut,a],[4.5,4.1],navy,far,false);
  let [L,R]=rails([cut,a],[4.5,4.1]);line(L[0],R[0],navy[4]);
 }else{
  let [L,R]=strip([h,k,a],[7.5,7.2,5.4],pants,far,true,dir===1?1:h[0]>48?1:-1);
  // New cloth folds follow knee pose, not translated source stripes.
  const dx=k[0]-h[0],dy=k[1]-h[1];line([k[0]-2,k[1]-2],[k[0]+2,k[1]+1],pants[1]);line([a[0]-4,a[1]-4],[a[0]+3,a[1]-4],pants[far?1:3]);line([a[0]-3,a[1]-2],[a[0]+3,a[1]-2],pants[0]);
 }
 foot(a,dir,far,school,side);
}
function sleeve(sh,e,w,dir,far,school){
 if(school){
  let [L,R]=strip([sh,e,w],[5.3,4.7,4.3],navy,far,false);
  const c=[w[0],w[1]-2];line([c[0]-3,c[1]],[c[0]+3,c[1]],navy[4]);dot(c[0]+2,c[1]-2,'#ac8c55');
  hand(w,[w[0]+(w[0]-e[0])*.15,w[1]+7],far,false);
 }else{
  let t=[sh[0]*.42+e[0]*.58,sh[1]*.42+e[1]*.58];
  strip([t,e,w],[3.6,3.8,3.3],skin,far,false);
  hand(w,[w[0]+(w[0]-e[0])*.15,w[1]+7],far,true);
  const end=[sh[0]*.37+e[0]*.63,sh[1]*.37+e[1]*.63];
  let [L,R]=strip([sh,t,end],[4.8,6.3,6],shirt,far,true,sh[0]>48?1:-1);
  line(L.at(-1),R.at(-1),shirt[0]);line([L.at(-1)[0],L.at(-1)[1]-2],[R.at(-1)[0],R.at(-1)[1]-2],shirt[3]);
 }
}
function torsoFront(y,back,school,sway){
 let n=48+sway, p=[[n-7,59+y],[n-14,62+y],[n-18,68+y],[n-14,85+y],[n-13,95+y],[n-14,99+y],[n+14,99+y],[n+13,94+y],[n+14,85+y],[n+18,68+y],[n+14,62+y],[n+7,59+y]];
 let pal=school?navy:shirt;contour(p,pal[2]);poly([[n-16,68+y],[n-13,80+y],[n-11,93+y],[n-6,98+y],[n-14,98+y],[n-15,87+y],[n-18,68+y]],pal[1]);poly([[n+12,63+y],[n+16,69+y],[n+11,87+y],[n+13,96+y],[n+4,98+y],[n+7,92+y],[n+7,79+y]],pal[1]);poly([[n-11,64+y],[n-7,62+y],[n-2,65+y],[n-7,68+y],[n-11,75+y]],pal[3]);line([n-12,94+y],[n-8,96+y],pal[3]);line([n+5,95+y],[n+10,93+y],pal[3]);
 if(school){
  if(!back){poly([[n-7,59+y],[n+7,59+y],[n+5,74+y],[n,85+y],[n-6,73+y]],cream[2]);contour([[n-9,60+y],[n-14,67+y],[n-7,72+y],[n-8,76+y],[n,88+y],[n-4,71+y]],navy[3],navy[1]);contour([[n+8,60+y],[n+14,67+y],[n+7,72+y],[n+8,76+y],[n,88+y],[n+4,71+y]],navy[3],navy[1]);poly([[n-6,67+y],[n-1,69+y],[n+5,67+y],[n+5,73+y],[n+1,72+y],[n+3,80+y],[n,78+y],[n-3,81+y],[n-1,72+y],[n-6,73+y]],bow[1]);rect(n-1,69+y,2,3,bow[2]);line([n,86+y],[n,97+y],navy[0]);for(let yy of [88,94]){dot(n+1,yy+y,'#c4a06b');dot(n+1,yy+y+1,'#826444')}line([n-11,91+y],[n-5,91+y],navy[4]);line([n+6,91+y],[n+11,91+y],navy[4]);}
  else {line([n-10,69+y],[n-6,86+y],navy[1]);line([n+9,69+y],[n+6,86+y],navy[1]);line([n,67+y],[n,97+y],navy[1]);line([n-7,61+y],[n+7,61+y],navy[4]);}
 }else{
  line([n-9,61+y],[n-13,66+y],cream[1]);line([n+9,61+y],[n+14,66+y],cream[1]);
  poly([[n-12,92+y],[n-8,94+y],[n-5,94+y],[n-6,96+y],[n-12,96+y]],shirt[4]);poly([[n+7,94+y],[n+11,92+y],[n+12,95+y],[n+7,96+y]],shirt[4]);
  if(!back){for(let a of [0,3])for(let b of [0,3])rect(n+5+a,70+y+b,2,2,cream[2]);line([n+4,81+y],[n+7,89+y],shirt[1]);}
 }
 line([n-12,98+y],[n+12,98+y],pal[0]); 
}
function torsoSide(y,school){
 const pal=school?navy:shirt;let p=[[47,59+y],[54,59+y],[58,63+y],[60,68+y],[60,77+y],[62,84+y],[63,94+y],[62,98+y],[42,98+y],[40,93+y],[42,83+y],[41,73+y],[43,65+y]];
 contour(p,pal[2]);poly([[43,64+y],[46,66+y],[45,82+y],[46,93+y],[49,97+y],[42,97+y],[41,92+y],[43,79+y]],pal[1]);poly([[55,66+y],[58,69+y],[58,80+y],[61,86+y],[60,94+y],[58,95+y],[56,84+y]],pal[3]);line([44,96+y],[60,96+y],pal[1]);
 if(school){poly([[51,59+y],[55,60+y],[60,65+y],[59,77+y],[55,71+y]],cream[2]);poly([[52,60+y],[48,64+y],[55,72+y],[58,78+y],[57,70+y],[55,66+y]],navy[3]);poly([[57,64+y],[60,65+y],[61,68+y],[58,70+y]],bow[1]);line([60,80+y],[61,95+y],navy[0]);dot(59,89+y,'#c7a474');}
 else {line([45,62+y],[51,60+y],cream[1]);line([59,91+y],[61,94+y],shirt[4]);}
}
function skirt(v,y,sway){let c=48+sway,side=v===1,p=side?[[43,97+y],[61,97+y],[64,111+y],[67,120+y],[42,122+y],[36,118+y],[40,108+y]]:[[c-13,97+y],[c+13,97+y],[c+17,112+y],[c+22,120+y],[c+16,122+y],[c-16,122+y],[c-22,120+y],[c-17,111+y]];
 contour(p,navy[2]);let l=side?40:c-18,r=side?64:c+18;for(let i=0;i<5;i++){let x=l+(r-l)*i/5,x2=l+(r-l)*(i+1)/5,topx=48+(x-48)*.55;poly([[topx,99+y],[topx+3,99+y],[x2,120+y],[x2-4,120+y]],i%2?navy[1]:navy[3]);}
 for(let k=0;k<4;k++)line([l+1,103+y+k*5],[r-1,103+y+k*5],'#414153');
 line([l,120+y],[r,120+y],navy[0]);}
let head,sourcePixels={};
function useOriginalCore(v,y,school,sway=0){
 const src=sourcePixels[school?'school':'civil'][v];
 // Draw only the stationary central garment and skirt, using exact source
 // texels. Sleeves, hands, legs and shoes are exclusively newly authored.
 let pts=v===1? (school?[[47,61],[55,60],[60,68],[61,82],[63,98],[62,102],[49,102],[49,68]]:[[47,60],[54,60],[59,67],[59,80],[62,93],[62,97],[46,97],[47,70]]) :
 school?[[39,61],[56,61],[60,66],[60,80],[62,100],[59,103],[37,103],[34,100],[36,81],[36,66]]:
 [[40,62],[56,62],[61,65],[60,79],[62,94],[60,97],[36,97],[34,94],[36,79],[35,66]];
 function inside(x,y,p){let f=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[i],b=p[j];if((a[1]>y)!=(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])f=!f}return f}
 for(let yy=60;yy<=103;yy++)for(let xx=30;xx<68;xx++){
  if(!inside(xx,yy,pts))continue;let off=(yy*96+xx)*4;if(src[off+3]!==255)continue;
  const r=src[off],g=src[off+1],b=src[off+2];
  // Never copy skin pixels or original hand fragments.
  if(r>g+18&&g>b+7&&r>95)continue;
  const tx=xx+sway,ty=yy+y;if(pix[(ty*96+tx)*4+3])pix.set(src.subarray(off,off+4),(ty*96+tx)*4)
 }
 if(school){
  // The plaid is a fixed skirt layer. Preserve the actual plaid weave;
  // top side zones are excluded where the original resting hands were.
  let skirt=v===1?[[45,103],[60,103],[63,111],[66,119],[62,121],[40,121],[36,118],[40,111]]:[[37,103],[59,103],[63,110],[66,120],[62,123],[34,123],[29,120],[33,109]];
  for(let yy=103;yy<=123;yy++)for(let xx=28;xx<69;xx++){
   if(!inside(xx,yy,skirt))continue;let off=(yy*96+xx)*4;let r=src[off],g=src[off+1],b=src[off+2];if(src[off+3]!==255||(r>g+12&&g>b+5))continue;
   let tx=xx+sway,ty=yy+y;if(pix[(ty*96+tx)*4+3])pix.set(src.subarray(off,off+4),(ty*96+tx)*4)
  }
 }
}
async function draw(v,k,school,idle=false){const c=createCanvas(W,H);ctx=c.getContext('2d');const data=ctx.createImageData(W,H);pix=data.data;let y=idle?0:bob[k],sway=idle?0:[0,-1,-1,0,0,1,1,0][k];let near,far;
 if(v===1){let pose=poseSide[k],hip=[49,99+y];const leg=(i,far)=>{const a=idle?[0,125]:pose[i],b=idle?[0,146]:pose[i+1];let h=[hip[0]+(far?-1:1),school?117+y:98+y];drawLeg(h,[49+a[0],a[1]],[49+b[0],b[1]],1,far,school);};leg(2,true);leg(0,false);
 const arm=(i,far)=>{let e=idle?[0,84]:pose[i],w=idle?[0,101]:pose[i+1];sleeve([48+(far?2:0),66+y],[48+e[0],e[1]+y],[48+w[0],w[1]+y],1,far,school)};
 arm(6,true);if(school)skirt(v,y,0);else contour([[43,96+y],[62,96+y],[61,103+y],[50,106+y],[42,103+y]],pants[2]);
 torsoSide(y,school);useOriginalCore(v,y,school);arm(4,false);
 }else{
 const back=v===2,d=idle?[0,0,0,0,0,0]:depth[k];let legs=[-1,1].map((s,i)=>{let lift=d[i],dr=d[i+2];let hx=48+s*7+sway,ax=48+s*(8+Math.round(dr/3)),a=[ax,146-lift],kn=[hx+s*.4,school?130-lift*.45:124-lift*.47];return {h:[hx,school?117+y:98+y],kn,a,lift,i}});
 legs.sort((a,b)=>b.lift-a.lift).forEach(l=>drawLeg(l.h,l.kn,l.a,v,l.lift>2,school));
 if(school)skirt(v,y,sway);else{contour([[35+sway,96+y],[61+sway,96+y],[62,106+y],[53,107+y],[48,104+y],[43,107+y],[34,106+y]],pants[2]);line([48+sway,98+y],[48+sway,104+y],pants[0]);if(back){line([37,101+y],[43,101+y],pants[3]);line([53,101+y],[59,101+y],pants[3]);}}
 // Draw arms as complete individual cels. Near shoulder is tucked under torso.
 const arms=[-1,1].map((s,i)=>{let lift=d[4+i];return {sh:[48+s*14+sway,66+y],e:[48+s*(18+(lift>0?1:0)),84+y-lift*.4],w:[48+s*(17+(lift>0?1:0)),102+y-lift],lift}});
 arms.forEach(a=>sleeve(a.sh,a.e,a.w,v,a.lift<0,school));torsoFront(y,back,school,sway);useOriginalCore(v,y,school,sway);
 }
 // Neck base is newly drawn underneath unchanged original head.
 if(v===1)contour([[45,52+y],[55,52+y],[56,60+y],[52,62+y],[45,59+y]],skin[2],skin[0]);else contour([[42,52+y],[54,52+y],[55,59+y],[52,62+y],[44,62+y],[41,59+y]],skin[2],skin[0]);
 ctx.putImageData(data,0,0);ctx.imageSmoothingEnabled=false;ctx.drawImage(head,0,v*160,96,160,0,y,96,160);
 return c}
(async()=>{
 head=await loadImage(path.join(__dirname,'jade-head.png'));
 for(let school of [false,true]){let im=await loadImage(path.join(__dirname,school?'original-school.png':'original-civil.png'));sourcePixels[school?'school':'civil']=Array.from({length:3},(_,v)=>{let q=createCanvas(96,160),cx=q.getContext('2d');cx.drawImage(im,0,v*160,96,160,0,0,96,160);return cx.getImageData(0,0,96,160).data})}
 for(let school of [false,true]){const a=createCanvas(W*9,H*3),ac=a.getContext('2d');for(let v=0;v<3;v++)for(let k=0;k<9;k++){const frame=await draw(v,k%8,school,k===8);ac.drawImage(frame,k*W,v*H)}fs.writeFileSync(path.join(__dirname,school?'jade-school.png':'jade-civil.png'),a.toBuffer('image/png'))}
 const c=createCanvas(864,480),cx=c.getContext('2d');cx.fillStyle='#ded7cd';cx.fillRect(0,0,864,480);cx.imageSmoothingEnabled=false;const a=await loadImage(path.join(__dirname,'jade-civil.png'));for(let v=0;v<3;v++)cx.drawImage(a,8*96,v*160,96,160,v*288,0,288,480);fs.writeFileSync('/tmp/jade-new.png',c.toBuffer('image/png'));
})()
