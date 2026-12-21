/* Ribera: geometría de mobiliario en espacio de habitación.
   El origen de cada mueble es el centro de su borde delantero en el suelo.
   Todas las caras usan la misma proyección que el jugador y las paredes. */
const RoomVolume=(()=>{
 const defs={
  armchair:[52,48,50],couch:[102,54,49],table:[80,47,45],desk:[66,40,47],artdesk:[66,40,47],vanity:[66,40,70],chair:[34,28,47],bench:[89,29,30],
  locker:[72,29,91],closet:[65,32,91],fridge:[55,31,87],bedzen:[78,75,43],bednara:[78,75,43],bedmara:[78,75,43],
  sink:[58,27,42],bath:[90,56,31],wc:[35,39,42],books:[80,30,85],shelf:[70,34,73],bakery:[78,35,65],
  till:[66,37,56],pc:[76,37,71],radio:[63,31,58],camera:[59,30,56],speaker:[43,24,71],game:[55,38,86],
  plant:[35,30,61],pot:[27,24,43],panel:[81,23,75],stand:[105,44,74],hoop:[74,28,99],
  coffee:[72,42,24],tv:[70,27,51],cabinet:[62,28,40],nightstand:[28,28,27],shoeRack:[48,25,29],lampfloor:[18,18,65],hamper:[24,23,32],towels:[22,8,50],bin:[20,20,26],counter:[62,34,41],counterSink:[62,34,43],counterStove:[62,34,43],rack:[62,31,76],teacherDesk:[92,42,45],bear:[26,20,25],guitar:[25,19,58],stairs:[92,78,66],stairsDown:[92,78,32],light:[21,21,64],lit:[21,21,64]
 };
 const P={ink:'#302638',wood:'#a86349',woodL:'#d49562',woodD:'#70433f',cream:'#f0d7b1',metal:'#64778c',teal:'#458a83',deep:'#304d62',cloth:'#659f92',blue:'#486b9a',warm:'#edb569',pink:'#ce7980',glass:'#4d899b',screen:'#26364f',floorShadow:'#241b3470'};
 const tintCache=new Map();
 function tone(hex,n){const key=hex+':'+n;if(tintCache.has(key))return tintCache.get(key);let v=parseInt(hex.slice(1),16),s=[v>>16,(v>>8)&255,v&255].map(x=>Math.max(0,Math.min(255,Math.round(x+n))));const out='#'+s.map(x=>x.toString(16).padStart(2,'0')).join('');tintCache.set(key,out);return out}
 const known=k=>Object.prototype.hasOwnProperty.call(defs,k);
 const bounds=k=>defs[k];
 function draw(scene,a){
  const c=scene.c,k=a.k,d=defs[k];if(!d)return false;
  const [W,D,H]=d;const X=a.x,Y=a.y;
  const point=(x,y,z=0)=>{const [u,v,s]=scene.project(X+x,Y+y);return [u,Math.round(v-z*s)]};
  function poly(points,col,line){c.beginPath();for(let i=0;i<points.length;i++){let p=point(...points[i]);i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1])}c.closePath();c.fillStyle=col;c.fill();if(line){c.strokeStyle=line;c.lineWidth=1;c.stroke()}}
  function front(x,y,z,w,h,col){poly([[x,y,z],[x+w,y,z],[x+w,y,z+h],[x,y,z+h]],col)}
  function top(x,y,z,w,dep,col){poly([[x,y,z],[x+w,y,z],[x+w,y-dep,z],[x,y-dep,z]],col)}
  function side(x,y,z,dep,h,col){poly([[x,y,z],[x,y-dep,z],[x,y-dep,z+h],[x,y,z+h]],col)}
  function box(x,y,z,w,dep,h,col,highlight=18){
   const b=y-dep,t=z+h,edge=tone(col,-38),face=tone(col,-8),light=tone(col,highlight);
   // Front and visible lateral planes meet at the same projected edge.
   if(X+x>scene.eye())side(x,y,z,dep,h,tone(col,-29));else if(X+x+w<scene.eye())side(x+w,y,z,dep,h,tone(col,-29));
   front(x,y,z,w,h,face);top(x,y,t,w,dep,light);
   front(x,y,t-1,w,1,tone(col,30));if(w>22&&dep>12){top(x+2,y-2,t,w-4,1,tone(col,highlight+10));top(x+2,y-dep+2,t,1,Math.max(1,dep-4),tone(col,highlight-12));}front(x,y,z,w,1,edge);
   if(w>12&&h>8){front(x+1,y,z+1,1,h-2,tone(col,8));front(x+w-2,y,z+1,1,h-2,edge);}
   if([P.wood,P.woodL,P.woodD].includes(col)){
    if(w>18&&dep>9){for(let j=1;j<=3;j++){let off=Math.floor(w/5)*j,dy=2+j*dep/5;top(x+off/2,y-dy,t,Math.min(w-off/2-2,11+j*5),1,tone(col,highlight-12));}}
    if(w>20&&h>12){for(let j=1;j<=3;j++){let xx=x+3+(j*13)%Math.max(4,w-14);front(xx,y,z+j*h/4,Math.min(w-xx+x-2,8+j*4),1,tone(col,-15))}}
   }
   if((col===P.cloth||col===P.teal||col===P.pink)&&w>18&&h>12){front(x+3,y,z+h-5,w-6,1,tone(col,10));front(x+3,y,z+3,w-6,1,tone(col,-18));}
  }
  function line(a,b,col,w=1){let u=point(...a),v=point(...b);c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(...u);c.lineTo(...v);c.stroke()}
  function disc(x,y,z,r,col){const [u,v]=point(x,y,z);c.fillStyle=col;c.beginPath();c.ellipse(u,v,Math.max(1,r*.97),Math.max(1,r*1.12),0,0,Math.PI*2);c.fill()}
  function feet(w,dep,h,col=P.woodD){for(const y of [-dep+4,-3])for(const x of [-w/2+4,w/2-9])box(x,y,0,5,5,h,col)}
  function desk(w,dep,h,col=P.wood){feet(w,dep,h-4,P.metal);box(-w/2+5,-dep+9,h-16,w-10,5,12,P.woodD);box(-w/2,0,h-4,w,dep,4,col)}
  function cabinet(w,dep,h,col){box(-w/2,0,0,w,dep,h,col);front(-w/2+2,0,2,w-4,4,tone(col,-30));front(-w/2+3,0,h-5,w-6,2,tone(col,20))}
  function drawer(x,y,z,w,h,col){front(x,y,z,w,h,tone(col,-20));front(x+1,y,z+1,w-2,h-2,tone(col,6));front(x+w/2-5,y,z+h/2,10,2,P.warm)}
  function screen(x,y,z,w,h,col=P.screen){box(x,y,z,w,5,h,P.deep);front(x+2,y,z+2,w-4,h-4,col);front(x+3,y,z+h-4,w-6,1,tone(col,30))}
  function bookcase(w,dep,h,isBread=false){
   cabinet(w,dep,h,P.woodD);
   for(let j=0;j<3;j++){let z=8+j*(h-12)/3;front(-w/2+3,0,z,w-6,(h-12)/3-3,'#493044');
    for(let n=0;n<Math.floor((w-8)/9);n++){let x=-w/2+5+n*9;const col=[P.blue,P.pink,P.teal,P.warm,P.cream][(n+j*3)%5];box(x,-2,z+2,isBread?8:6,Math.min(12,dep-5),isBread?7:13+(n%3)*3,isBread?P.warm:col);if(!isBread)front(x,-2,z+5,6,1,P.cream);}
    box(-w/2,1,z,w+1,dep,3,P.wood);
   }
   box(-w/2,1,0,3,dep,h,P.wood);box(w/2-3,1,0,3,dep,h,P.wood);
   box(-w/2-1,2,h-2,w+2,dep+2,4,P.woodL);
  }
  function leaves(z){box(-11,-3,0,22,22,18,'#ad7557');top(-11,-3,18,22,22,'#604536');box(-2,-13,17,4,4,33,'#795a45');for(let [x,y,h,r] of [[-11,-15,z-8,11],[10,-15,z-12,9],[-5,-20,z+3,11],[4,-5,z-5,10],[0,-12,z+8,9]]){disc(x,y,h,r,'#31594d');disc(x-2,y,h+2,r-2,'#52936c');disc(x-4,y,h+4,r-5,'#85b789')}}
  c.save();
  // A soft-edged contact shadow follows the furniture footprint, not its sprite canvas.
  top(-W/2-3,3,0,W+9,D+6,'#261e343b');top(-W/2,1,0,W+3,D+2,'#251d345a');
  switch(k){
   case 'coffee':{
    desk(W,D,24,P.woodL);box(-16,-16,24,17,13,2,P.cream);top(-13,-18,26,11,7,P.pink);
    box(9,-13,24,10,9,7,P.teal);top(10,-14,31,8,7,'#c7af91');box(-2,-30,24,13,12,3,P.warm);break;
   }
   case 'tv':{cabinet(W,D,22,P.woodD);drawer(-W/2+4,0,4,W-8,14,P.wood);box(-13,-14,22,26,9,3,P.deep);box(-3,-16,25,6,6,6,P.metal);if(a.reverse){box(-28,-20,31,56,7,30,'#435064');front(-24,-20,34,48,22,'#303a4b');for(let i=0;i<5;i++)front(-18+i*7,-20,47,5,1,'#67737b')}else{screen(-28,-20,31,56,30,'#35415a');front(-25,-20,56,50,2,'#7896a1')}break}
   case 'cabinet':case 'nightstand':case 'shoeRack':{
    cabinet(W,D,H,P.wood);for(let z=4;z<H-5;z+=Math.max(11,(H-8)/2))drawer(-W/2+4,0,z,W-8,Math.max(9,(H-8)/2-2),P.wood);
    if(k==='nightstand'){box(-5,-13,H,10,10,3,P.woodD);box(-1,-18,H+3,3,3,9,P.metal);box(-9,-12,H+12,18,12,9,P.cream)}
    if(k==='shoeRack'){for(let x of [-18,1])box(x,-4,4,15,12,8,P.deep);box(-W/2,1,16,W,9,3,P.woodL)}
    if(k==='cabinet'){box(-21,-10,H,13,12,4,P.cream);box(5,-16,H,11,9,12,P.teal)}break;
   }
   case 'lampfloor':box(-9,-1,0,18,18,4,P.woodD);box(-2,-8,4,4,4,49,P.metal);box(-12,-1,49,24,20,16,P.cream);top(-10,-2,65,20,18,'#eadeb8');break;
   case 'hamper':cabinet(W,D,H,'#a18c72');for(let z=6;z<H;z+=6)front(-W/2+2,0,z,W-4,2,'#c1ad8c');box(-W/2+2,-1,H-2,W-4,D-3,3,P.woodL);break;
   case 'towels':{box(-10,-3,26,20,6,4,P.metal);box(-8,0,7,17,5,20,P.cream);front(-5,0,8,2,18,'#b3a78c');break}
   case 'bin':cabinet(W,D,H,'#789097');box(-W/2-1,1,H,W+2,D+2,3,P.deep);top(-W/2+3,-2,H+3,W-6,D-5,'#546d78');break;
   case 'counter':case 'counterSink':case 'counterStove':{
    cabinet(W,D,36,'#808f78');for(let x of [-W/2+3,1])drawer(x,0,4,W/2-5,26,'#7c927e');box(-W/2-1,1,36,W+2,D+2,5,P.cream);
    if(k==='counterSink'){top(-20,-3,41,40,25,'#607e85');top(-17,-6,41,34,19,'#9bb2b4');box(-2,-23,41,4,4,12,P.metal);box(-2,-17,51,4,7,3,P.metal)}
    else if(k==='counterStove'){top(-22,-3,41,44,27,P.deep);for(let x of [-16,4])for(let y of [-7,-19]){top(x,y,42,12,9,'#171c2b');top(x+2,y-2,42,8,5,'#977d6c')}front(-20,0,22,40,12,P.deep);front(-16,0,24,32,8,'#566779')}
    else{box(-20,-10,41,16,13,4,P.woodL);box(9,-18,41,12,10,10,P.warm)}break;
   }
   case 'rack':bookcase(W,D,H,false);break;
   case 'teacherDesk':{desk(W,D,H,P.woodL);box(-30,-18,H,23,15,3,P.cream);box(13,-22,H,18,12,5,P.deep);break}
   case 'armchair':{
    feet(W,D,5,P.woodD);box(-24,-2,5,48,44,16,P.deep);const right=a.facing==='right';box(right?-24:16,-2,20,8,44,31,P.teal);box(-22,-7,21,44,32,8,P.cloth);box(-25,0,21,50,9,16,P.teal);break;
   }
   case 'couch':{
    if(a.style==='cinema'){
     feet(W,D,5,P.woodD);box(-49,-6,5,98,46,16,'#5d344c');
     for(let x of [-47,1]){box(x,-7,21,45,38,7,'#ad5b65');box(x,0,24,45,12,30,'#773c55');front(x+3,0,30,39,19,'#9b5061')}
     box(-51,0,18,8,50,16,'#63354d');box(43,0,18,8,50,16,'#63354d');box(-4,0,18,8,48,16,'#63354d');break;
    }
    feet(W,D,5,P.woodD);box(-49,-2,5,98,51,17,P.deep);box(-49,-39,22,98,14,30,P.teal);
    for(let x of [-46,1]){box(x,-38,24,45,11,25,P.cloth);box(x,-7,22,45,32,7,P.cloth)}
    box(-51,0,19,10,53,18,P.teal);box(41,0,19,10,53,18,P.teal);box(20,-32,31,16,10,14,P.warm);break;
   }
   case 'vanity':case 'artdesk':case 'table':case 'desk':{
    desk(W,D,H,k!=='table'?P.woodL:P.wood);
    if(k!=='table'){box(-14,-16,H,26,17,2,P.cream);top(-13,-17,H+2,12,15,'#fff0ce');top(0,-17,H+2,12,15,'#dfbd9e');if(k==='vanity'){box(-20,-D+4,H,40,5,32,P.woodD);front(-17,-D+4,H+3,34,26,'#adc7c9')}}
    else{box(-24,-15,H,18,13,2,P.cream);box(11,-15,H,18,13,2,P.cream);box(-4,-25,H,9,8,11,P.teal);box(-2,-24,H+11,5,5,3,P.warm)}
    break;
   }
   case 'chair':{
    feet(W,D,19,P.woodD);
    box(-17,0,18,34,28,4,P.woodL);
    const yy=a.facing==='back'?0:-D+4;box(-14,yy,18,4,4,25,P.woodD);box(10,yy,18,4,4,25,P.woodD);
    box(-16,yy+1,34,32,5,13,P.woodL);front(-13,yy+1,37,26,6,P.wood);break;
   }
   case 'bench':feet(W,D,22,P.woodD);box(-W/2,0,20,W,D,5,P.woodL);break;
   case 'closet':case 'locker':case 'fridge':{
    const col=k==='closet'?P.wood:k==='locker'?P.blue:'#c5d5cd';cabinet(W,D,H,col);
    if(k==='fridge'){drawer(-W/2+4,0,6,W-8,H*.53-7,col);drawer(-W/2+4,0,H*.53+1,W-8,H*.47-6,col);front(-W/2+9,0,22,3,18,P.metal);front(-W/2+9,0,58,3,16,P.metal)}
    else{const num=k==='locker'?3:2;for(let j=0;j<num;j++){let w=(W-6)/num,x=-W/2+3+j*w;drawer(x,0,6,w-2,H-12,col);
      if(k==='locker'){for(let i=0;i<3;i++)front(x+5,0,H-15-i*4,w-11,1,P.ink);if(a.open&&j===1){front(x+1,0,7,w-4,H-14,P.screen);front(x+2,0,42,w-5,2,P.metal);box(x+w-4,7,6,4,18,H-12,col)}}
      front(x+w-7,1,H*.5,3,10,P.cream);
    }}break;
   }
   case 'bedzen':case 'bednara':case 'bedmara':{
    const col=k==='bedzen'?P.blue:k==='bednara'?P.pink:P.teal;
    feet(W,D,8,P.woodD);box(-W/2,-D+7,2,W,7,41,P.wood);box(-W/2,0,6,W,D,13,P.wood);box(-W/2+2,-2,19,W-4,D-8,9,P.cream);
    for(let x of [-34,3])box(x,-D+25,28,30,19,5,'#f3d9b8');
    box(-W/2+2,0,24,W-4,D-31,8,col);front(-W/2+4,0,18,W-8,10,col);top(-W/2+2,-D+35,32,W-4,4,tone(col,30));for(let j=-28;j<31;j+=14)for(let q=-26;q<-2;q+=12){top(j,q,32,3,2,tone(col,18));top(j+1,q+1,32,1,4,tone(col,18))}break;
   }
   case 'books':case 'shelf':bookcase(W,D,H,false);break;
   case 'bakery':{
    cabinet(W,D,28,P.woodD);box(-W/2-1,1,28,W+2,D+2,5,P.woodL);
    for(let row=0;row<2;row++)for(let j=0;j<5;j++){let x=-W/2+6+j*13,y=-5-row*13;box(x,y,33+row*7,10,9,5,j%2?P.warm:'#d7a065');top(x+2,y-2,38+row*7,6,5,'#f4cd82')}
    box(-W/2,-D+3,33,3,3,23,P.metal);box(W/2-3,-D+3,33,3,3,23,P.metal);
    poly([[-W/2,0,33],[W/2,0,33],[W/2,-D+2,56],[-W/2,-D+2,56]],'#b6e4dd39','#789b9f');
    line([-W/2,0,33],[W/2,0,33],P.metal,2);line([-W/2,-D+2,56],[W/2,-D+2,56],P.metal,2);break;
   }
   case 'pc':case 'till':case 'radio':case 'camera':{
    if(k==='till')cabinet(W,D,36,P.wood);else desk(W,D,36,P.woodL);
    if(k==='pc'||k==='till'){
     box(-4,-20,36,8,7,8,P.metal);screen(-19,-24,44,38,24,P.screen);front(-14,-24,57,23,2,'#80c9b8');front(-14,-24,52,16,2,P.cream);box(-17,-6,36,30,11,2,P.metal);box(18,-7,36,7,8,2,P.deep)
    }else if(k==='radio'){box(-23,-10,36,46,16,20,'#a85e4b');disc(-12,-10,46,7,P.ink);disc(-12,-10,46,4,P.metal);front(0,-10,47,17,5,'#83baad');disc(15,-10,41,3,P.warm);line([-19,-23,56],[-24,-23,72],P.metal,2)}
    else{box(-20,-10,36,40,22,17,P.deep);box(-7,1,40,17,12,12,P.metal);disc(1,1,46,7,P.ink);disc(1,1,46,4,P.glass)}break;
   }
   case 'speaker':cabinet(W,D,H,P.deep);for(let z of [22,52]){disc(0,0,z,15,P.ink);disc(0,0,z,11,'#4e526c');disc(0,0,z,5,P.metal)}break;
   case 'game':{cabinet(W,D,H-9,'#5a477f');box(-W/2,0,H-9,W,D,9,P.pink);screen(-W/2+5,0,40,W-10,31,'#334d75');front(-15,0,63,29,3,P.teal);box(-W/2,6,33,W,13,5,'#98629a');box(-15,3,38,4,4,4,P.warm);for(let x of [3,12])box(x,3,38,5,5,2,P.pink);break}
   case 'bath':{feet(W,D,5,P.metal);box(-W/2,0,4,W,D,24,'#c7d7d2');top(-W/2+5,-5,28,W-10,D-10,'#7faaa9');top(-W/2+8,-8,28,W-16,D-16,'#70b5bb');for(let j=0;j<4;j++)top(-28+j*14,-12-j%2*13,28,8,2,'#b3d8d1');box(-W/2+5,-D+8,28,5,5,13,P.metal);box(-W/2+5,-D+3,41,5,13,3,P.metal);break}
   case 'wc':{box(-11,-8,0,22,21,23,'#d7e1d8');box(-17,-16,10,34,23,30,'#dfe3d3');box(-16,0,20,32,23,7,'#f0e2cc');top(-10,-3,27,20,17,'#789b9c');box(7,-20,40,5,5,2,P.metal);break}
   case 'sink':{cabinet(W,D,34,P.teal);drawer(-W/2+3,0,6,W-6,24,P.teal);box(-W/2-1,1,34,W+2,D+2,5,'#e1dfc5');top(-20,-3,39,40,20,'#819d9c');top(-16,-5,39,32,15,'#a3c6c2');top(-2,-11,39,4,3,'#637c83');box(-2,-21,39,4,4,14,P.metal);box(-2,-15,51,4,7,3,P.metal);break}
   case 'plant':case 'pot':leaves(k==='pot'?31:49);break;
   case 'panel':{feet(W,D,28,P.woodD);box(-W/2,-10,29,W,8,43,P.wood);front(-W/2+4,-10,33,W-8,35,P.deep);for(let j=0;j<4;j++){front(-W/2+8+j*18,-10,40,13,20,j%2?P.cream:P.warm);front(-W/2+10+j*18,-10,52,9,1,P.ink);front(-W/2+10+j*18,-10,48,9,1,P.ink)}break}
   case 'stand':{cabinet(W,D,35,P.wood);box(-W/2-2,1,35,W+4,D+2,5,P.cream);for(let x of [-W/2+5,W/2-8])box(x,-D+6,40,5,5,28,P.woodD);box(-W/2,-D+3,68,W,10,8,P.teal);for(let j=0;j<6;j++)box(-W/2+9+j*14,-12,40,10,12,5,j%2?P.warm:P.cream);break}
   case 'hoop':{box(-13,-9,0,26,18,5,P.deep);box(-3,-19,5,6,6,91,P.metal);box(-30,-18,70,60,5,30,P.cream);front(-21,-18,78,42,19,P.glass);front(-11,-18,79,22,13,P.cream);box(-14,-1,76,28,15,3,'#df7b50');for(let x=-11;x<=11;x+=5)line([x,-1,75],[x*.5,-5,62],P.cream);break}
   case 'guitar':{box(-7,-12,0,14,8,6,P.woodD);disc(0,-9,18,12,P.woodD);disc(0,-9,19,10,P.woodL);disc(0,-9,26,9,P.woodL);disc(0,-9,23,4,P.ink);box(-2,-9,26,4,4,29,P.woodD);box(-4,-9,53,8,4,7,P.woodL);line([-1,-8,20],[-1,-8,55],P.cream);break}
   case 'bear':{disc(-7,-12,23,6,P.woodD);disc(7,-12,23,6,P.woodD);disc(0,-10,10,11,P.wood);disc(0,-10,21,10,P.woodL);disc(0,-7,18,5,P.cream);disc(-4,-7,23,1.5,P.ink);disc(4,-7,23,1.5,P.ink);disc(0,-7,19,1.5,P.ink);break}
   case 'stairs':{
    // Floor-supported rising treads, with continuous stringers and guard rails.
    for(let j=8;j>=0;j--){let y=-j*8,z=j*7;box(-46,y,0,92,8,z+7,P.wood);top(-45,y,z+7,90,8,P.woodL)}
    for(let x of [-45,45]){for(let j=0;j<9;j+=2)box(x-2,-j*8,7+j*7,4,4,24,P.woodD);line([x,0,31],[x,-64,87],P.warm,3)}
    break;
   }
   case 'stairsDown':{
    top(-46,0,0,92,76,'#252135');
    for(let j=7;j>=0;j--){let y=-j*9;top(-43,y,0,86,8,tone(P.woodL,-j*9));line([-43,y,0],[43,y,0],tone(P.woodD,-j*4),2)}
    for(let x of [-45,45]){for(let j=0;j<8;j+=2)box(x-2,-j*9,0,4,4,22,P.woodD);line([x,0,23],[x,-63,23],P.warm,3)}
    break;
   }
   case 'light':case 'lit':box(-10,0,0,20,20,3,P.woodD);box(-2,-9,3,4,4,51,P.metal);box(-11,-3,48,22,17,16,k==='lit'?P.warm:P.cream);break;
  }
  c.restore();return true;
 }
 function blocks(a,x,y){const d=defs[a.k];if(!d||['stairs','stairsDown','towels'].includes(a.k))return false;return x>a.x-d[0]/2-5&&x<a.x+d[0]/2+5&&y>a.y-d[1]-4&&y<a.y+7}
 return {known,bounds,draw,blocks};
})();
