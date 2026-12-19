'use strict';
// Dibujos en cuadrícula local. Origen horizontal en el centro, suela en 77.
const elenco={
 Vega:{size:1.04,p:['50182d','922139','cd3241','fa5b4b','ffac79','ffbea2','ca7268','5c9db1','35314b','655474','e5ab65']},
 Jade:{size:1.01,p:['10101c','211d2b','383143','55445b','9b7384','b86e4c','814035','191421','20636a','42b9a2','bff194']},
 Coral:{size:.97,p:['813229','bb4c24','ef7529','ffac43','ffe694','ffbd8b','d67858','149e61','226a88','4ebfbe','ffeaa4']},
 Iris:{size:.99,p:['2a1c43','4e356c','70518f','a981c1','e7bfdf','efab93','c06865','9b4a67','82463c','d87941','ffca64']}
};
function persona(name){
 const canvas=document.createElement('canvas');canvas.width=864;canvas.height=240;
 const ctx=canvas.getContext('2d'),[D,S,H,L,G,F,B,E,U,V,A]=elenco[name].p.map(s=>'#'+s);
 const K='#160f20',W='#fff0d7',N='#242035',M='#3e3954',J='#615b7c',P='#c59ba0';
 const city=name==='Vega',run=name==='Jade',sea=name==='Coral',art=name==='Iris';
 const R=(x,y,w,h,t=K)=>{ctx.fillStyle=t;ctx.fillRect(Math.round(x),Math.round(y),w,h)};
 function line(t,x,y,...p){
  while(p.length){let u=p.shift(),v=p.shift(),n=Math.max(Math.abs(x-u),Math.abs(y-v),1);
   for(let j=0;j<=n;j++)R(x+(u-x)*j/n,y+(v-y)*j/n,1,1,t);x=u;y=v}
 }
 function shape(t,...p){
  let ys=p.filter((_,i)=>i%2);
  for(let y=Math.min(...ys);y<=Math.max(...ys);y++){
   let edges=[];
   for(let i=0;i<p.length;i+=2){let j=(i+2)%p.length,a=p[i+1],b=p[j+1];if(y>=Math.min(a,b)&&y<Math.max(a,b))edges.push(Math.round(p[i]+(p[j]-p[i])*(y-a)/(b-a)))}
   edges.sort((a,b)=>a-b);for(let i=0;i<edges.length;i+=2)R(edges[i],y,edges[i+1]-edges[i]+1,1,t)
  }
  line(t,...p,...p.slice(0,2))
 }
 function oval(x,y,w,h,t){
  for(let i=-h;i<=h;i++){let a=Math.round(w*Math.sqrt(1-i*i/(h+.35)**2));R(x-a,y+i,a*2+1,1,t)}
 }
 function gem(x,y){R(x-2,y,5,1,A);R(x,y-2,1,5,A);R(x,y,1,1,W)}
 for(let view=0;view<3;view++)for(let f=0;f<18;f++){
  const side=view===1,back=view===2,walk=f>=6,phase=(f-6)*Math.PI/6,s=walk?Math.sin(phase):0,
  lift=walk?Math.round(Math.cos(phase*2)):f===2||f===3?1:0,sway=walk?Math.round(2*Math.cos(phase)):f===2?1:0;
  ctx.save();ctx.translate(f*48+24,view*80);ctx.beginPath();ctx.rect(-24,0,48,80);ctx.clip();
  function leg(a){
   let far=side&&a===1,q=a*s,x=side?0:a*(run?5:4),ank=x+(side?Math.round(q*10):a),y=77-(walk?Math.round(Math.max(0,-a*Math.cos(phase))*4):0),knee=x+(side?Math.round(q*5+(77-y)*1.5):0);
   let jeans=city||art,base=jeans?M:run?N:F,shadow=jeans?N:run?'#141125':B;
   for(let j=46;j<y-3;j++){
    let u=Math.round(j<61?x+(knee-x)*(j-46)/15:knee+(ank-knee)*(j-61)/(y-64)),w=city?4:art?3:run&&j<60?4:3;
    R(u-w,j,w*2+1,1);R(u-w+1,j,w*2-1,1,far?shadow:base);
    R(u+w-1,j,1,1,shadow);
    if(city&&j<68)R(u-w+1,j,1,1,far?M:J);
    if(!side&&j<58&&j>49)R(u-w+1,j,w*2-1,1,shadow);
    if(run&&j<66)R(u-2,j,1,1,V);
    if(run&&j>65||sea&&j>y-8)R(u-2,j,5,1,far?P:j===68?V:W);
    if(art&&j>=y-12)R(u-2,j,5,1,j===y-12?A:U)
   }
   let left=ank-(side?3:4);
   R(left,y-5,8,6);R(left,y-3,side?11:8,4);R(left+1,y-4,6,3,city?N:art?U:far?P:W);R(left+2,y-2,side?8:5,2,city?M:art?V:far?P:W);R(left+2,y-3,4,1,sea?U:run?V:A)
  }
  function arm(a){
   let x=side?0:a*(run?9:8),end=side?-Math.round(a*s*8):x+a*(walk?3:2),bottom=(run?48:50)-Math.round(Math.abs(s)*2);
   for(let j=32;j<bottom;j++){
    let m=(j-32)/(bottom-32),u=Math.round(x+(end-x)*m+(side?Math.sin(m*Math.PI)*-2:0)),bare=run&&j>34||sea&&j>39,w=bare?2:city||art?4:3;
    R(u-w,j,w*2+1,1);R(u-w+1,j,w*2-1,1,bare?F:city?U:art?V:sea?W:N);
    R(u+w-1,j,1,1,bare?B:city?N:art?U:sea?P:V);
    if(!bare&&j>bottom-4)R(u-w+1,j,w*2-1,1,j===bottom-3?A:N);
    if(j===36&&city)R(u-2,j,5,2,A);
    if(run&&j===bottom-3)R(u-2,j,5,2,V)
   }
   R(end-2,bottom,5,4);R(end-1,bottom,3,3,B);R(end-1,bottom,2,2,F)
  }
  function hairBack(){
   if(city){
    let x=side?-5:0;
    shape(K,x-10,15,x+9,15,x+10,29,x+13+sway,42,x+8+sway,41,x+7+sway,46,x,43,x-9+sway,46,x-8+sway,42,x-15+sway,43,x-11,31);
    shape(S,x-9,15,x+8,15,x+10,33,x+11+sway,40,x+6,39,x+6,43,x-1,41,x-8+sway,44,x-7,40,x-13+sway,42,x-10,30);
    shape(H,x-9,17,x+8,16,x+9,34,x+6,29,x+4,41,x-1,37,x-4,41,x-5,37,x-10,40,x-8,28);
    line(L,x-7,19,x-7,30,x-10,38);line(L,x+4,18,x+5,29,x+4,34)
   }
   if(sea){
    let x=side?-10:-7;
    oval(x,10,7,6,K);oval(x,10,6,5,H);oval(x-1,8,4,2,L);R(x-3,6,4,1,G);
    shape(K,x-4,10,x-9,14,x-9+sway,22,x-12+sway,25,x-8+sway,25,x-7+sway,28,x-3,23,x,12);
    shape(H,x-4,12,x-8,15,x-8+sway,23,x-10+sway,24,x-6+sway,25,x-2,17);line(L,x-5,13,x-7,16,x-7+sway,21);R(x-5,10,7,3,U);R(x-4,10,5,1,V)
   }
   if(art)for(let a of side?[-1]:[-1,1]){
    let x=side?-11:10*a;
    for(let i=0;i<5;i++){let q=x+(i%2)*a+Math.round(i*sway*.32);oval(q,23+i*3,3,3,K);oval(q,23+i*3,2,2,i%2?H:S);R(q-1,22+i*3,2,1,L)}
    R(x+sway-2,36,5,2,A)
   }
  }
  function face(){
   let x=side?3:0,w=run?10:sea?11:10;
   oval(0,17,w+1,11,K);oval(0,17,w,10,S);oval(0,16,w-1,9,H);
   if(!back){
    shape(K,x-9,15,x+8,15,x+8,24,x+4,29,x-3,29,x-8,26);
    shape(B,x-8,15,x+7,15,x+7,24,x+4,28,x-3,28,x-7,25);
    shape(F,x-7,18,x+7,18,x+7,24,x+3,27,x-3,27,x-6,25);
    if(side){R(10,22,2,3,F);R(11,21,1,2);R(12,23,1,2);R(9,25,2,1,B)}
    for(let a of side?[1]:[-1,1]){
     let u=side?7:(city?5:4)*a,y=city?20:19;
     R(u-2,y-2,5,1,S);R(u-2,y,5,1);R(u+(a>0?2:-3),y-1,2,1);
     if(f!==4){R(u-2,y+1,5,3,W);R(u-1,y+1,3,3,K);R(u-1,y+2,3,2,E);R(u-1,y+1,1,1,W);R(u+1,y+2,1,1,K);R(u,y+4,2,1,B)}
     R(u-1,24,3,1,B);R(u-1,y+3,1,1,f===4?F:run?N:sea?'#62e589':E)
    }
    R(side?8:-1,26,city?3:2,1,'#84404b')
   }
   if(back){oval(0,20,9,7,H);line(S,-9,20,-7,26,-4,25,-2,27,3,26,7,24,8,21)}
   if(city){
    if(!back){
     shape(S,-9,12,-2,9,2,16,6,19,1,18,-2,15,-8,22,-9,30,-11,32);
     shape(H,-9,13,-2,10,2,16,-2,13,-9,20);shape(H,3,11,8,12,10,21,8,17,5,15);
     if(!side){line(D,9,18,8,25,10,32);line(L,10,16,10,24,11,28)}
     R(-8,23,1,4,A)
    }
    line(L,-9,15,-8,12,-4,9,0,9);R(-7,12,3,2,G);R(-4,11,2,1,G);R(4,12,4,1,L)
   }else if(run){
    shape(D,-10,15,-6,9,4,8,10,13,10,17,6,15,3,19,2,16,-3,19,-2,16,-7,19,-7,23,-10,20);
    shape(H,-10,14,-4,8,3,8,9,12,4,12,1,16,1,13,-5,17,-4,13);
    line(L,-8,13,-5,11,0,10,4,11);R(-5,11,3,1,G);R(4,12,2,1,L);
    if(!back){R(-9,21,2,3,B);R(-9,24,2,2,A);line(V,-10,16,-7,14);line(V,-10,18,-7,16)}
   }else if(sea){
    shape(H,-10,16,-6,10,3,8,9,12,9,18,6,15,1,18,3,14,-5,19,-4,16,-9,20);
    shape(L,-9,14,-5,10,3,9,6,11,0,11,-4,15,-4,12);R(-6,12,3,2,G);R(2,11,4,1,G);
    line(S,-9,17,-8,24,-6,26);line(L,-10,17,-9,23);gem(-9,17);
    if(!back){R(1,24,1,1,B);R(-2,24,1,1,B)}
   }else{
    shape(H,-10,15,-5,10,8,11,9,17,4,17,2,14,2,17,-5,17,-6,15,-8,21,-10,21);
    R(-7,14,5,1,L);R(4,14,3,1,L);
    shape(K,-12,12,-10,8,-4,5,4,5,11,9,10,13,-9,14);
    shape(V,-11,11,-9,8,-3,6,4,6,10,9,9,12,-9,13);
    line(A,-9,9,-4,7,1,7);R(-3,4,3,2,U);R(-9,12,18,2,U);gem(6,10)
   }
   if(back){
    line(L,-8,14,-4,12,1,11,6,13);R(-5,12,3,1,G);
    if(city){shape(H,-9,21,9,21,8,35,5,30,4,36,0,33,-4,38,-6,32,-8,35);line(S,-4,17,-5,25,-4,33);line(L,5,17,6,23,5,28)}
    else {line(S,-6,19,-5,23,-3,25);line(S,6,19,5,23,3,25)}
   }
   if(side&&!back){oval(-2,21,2,3,S);R(-3,20,2,3,F);R(-2,23,1,2,A)}
  }
  leg(1);leg(-1);ctx.translate(0,lift);
  hairBack();arm(1);if(!side)arm(-1);
  let w=side?6:run?8:7;
  shape(K,-w,32,-3,28,3,28,w,32,w+1,49,-w-1,49);
  if(city){
   shape(U,-w+1,32,-3,30,3,30,w-1,32,w,48,-w,48);
   if(!back){R(-3,31,7,14,W);R(-3,33,7,3,N);R(-3,40,7,2,N);line(V,-6,31,-3,38,-3,44);line(V,6,31,4,38,4,44)}
   R(-w,45,2*w+1,3,N);R(-2,45,4,2,A);R(-6,41,3,1,V);R(4,41,3,1,V);R(-6,53,4,2,J);R(2,56,4,1,J)
  }else if(run){
   R(-w+1,32,w*2-1,13,U);R(-w+1,33,w*2-1,5,V);
   if(!back){line(W,-6,35,0,39,6,35);R(3,34,2,2,A)}
   R(-w,44,w*2+1,5,N);R(-w,44,w*2+1,2,A);R(-w+1,39,2,5,N);R(w-2,39,2,5,N);
   for(let a of [-1,1])R(a*(w-1),46,2,side?3:7,V)
  }else if(sea){
   R(-w+1,31,w*2-1,15,W);
   for(let y of [34,39,44])R(-w+1,y,2*w-1,2,V);
   for(let a of [-1,1])R(a*(w-3),30,2,13,U);
   R(-w,42,2*w+1,10,U);R(-w,45,w*2,6,V);R(-1,49,2,4);R(-w,51,w*2+1,2,U);R(-1,46,2,6,U);R(-w+1,46,1,5,W);R(w-1,46,1,5,W);R(-3,43,6,1,A)
  }else{
   shape(V,-w+1,32,-4,30,4,30,w-1,32,w,47,-w,47);
   shape(K,-w,43,w,43,w+4,57,4,59,-w-4,57);
   shape(U,-w+1,44,w-1,44,w+3,56,4,58,-w-3,56);
   for(let j of [-5,0,5])line(V,j,46,j+Math.sign(j)*2,56);
   if(!back){line(N,-6,31,5,44);R(0,42,10,9);R(1,43,8,6,A);R(1,46,8,2,U);R(4,46,2,2,W)}
  }
  R(-2,27,5,5,B);R(-2,30,4,2,F);if(art)R(-6,30,12,4,'#40878b');
  if(side)arm(-1);
  if(back&&city)hairBack();
  face();ctx.restore()
 }
 return canvas
}
