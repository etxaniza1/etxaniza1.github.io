// Gráficos nativos en píxeles. Coordenadas relativas al origen de cada sprite.
function arte(scene){
let c,seed=182;
const rand=n=>{seed=seed*16807%2147483647;return Math.floor(seed*n/2147483647)};
const ink='332336',dark='593545',oak='985347',mid='c37850',sun='eeab62',lit='ffdf91',iv='fff0bf',teal='336064',blue='53888a',sea='96c4b1',grey='8d7773';
function art(name,w,h,fn){let t=scene.textures.createCanvas(name,w,h);c=t.context;fn();t.refresh()}
function r(x,y,w,h,k){c.fillStyle='#'+k;c.fillRect(x,y,w,h)}
function b(x,y,w,h,k,e=ink){r(x,y,w,h,e);r(x+1,y+1,w-2,h-2,k)}
function l(x,y,u,v,k){let n=Math.max(Math.abs(u-x),Math.abs(v-y),1);for(let i=0;i<=n;i++)r(x+Math.round((u-x)*i/n),y+Math.round((v-y)*i/n),1,1,k)}
function disk(x,y,a,k){for(let i=-a;i<=a;i++){let w=Math.floor(Math.sqrt(a*a-i*i));r(x-w,y+i,2*w+1,1,k)}}
function plank(x,y,w,h){b(x,y,w,h,mid,dark);r(x+1,y+1,w-2,2,sun);r(x+1,y+h-3,w-2,2,oak)}
art('tiles',256,16,()=>{
for(let i=0;i<16;i++){
 let x=i*16;
 if(i<10){for(let y of [0,8]){
 let color=['ce885e','d99261','e49c6a','df9563','d88e61'][rand(5)];
 r(x,y,16,8,'a65d50');r(x,y,16,7,color);r(x,y,16,1,'f3b573');
 for(let j=0;j<3;j++)r(x+rand(10),y+2+rand(5),rand(6)+1,1,rand(2)?'ebaa6c':'c17c58');
 if(i===y/8||i===8+y/8){r(x+4,y,1,7,'a45b4b');r(x+5,y,1,7,'f5b87b')}
 }}else if(i===10){r(x,0,16,16,'e0b283');r(x,0,1,16,'d6a27b');for(let j=0;j<7;j++)r(x+rand(15),rand(15),1,1,'ebbf90')}
 else if(i===11){b(x,0,16,16,oak,dark);r(x+1,0,2,16,mid);r(x+13,0,2,16,'703f41')}
 else if(i===12){plank(x,0,16,16);r(x,9,16,7,dark);r(x,11,16,1,oak)}
 else if(i===13){r(x,0,16,16,ink);r(x+3,0,10,16,dark);r(x+4,0,3,16,oak)}
 else {r(x,0,16,16,i===14?'703f41':ink);r(x,12,16,2,oak)}
}})
for(let n=0;n<3;n++)art('window'+n,146,111,()=>{
 b(2,0,142,107,oak);b(5,3,136,100,ink);r(8,6,130,94,'ffcf87');
 for(let [y,k] of [[6,'a695bd'],[19,'d39bb0'],[31,'f6aea0'],[44,'ffc08e']])r(8,y,130,13,k);
 for(let i=0;i<9;i++){let x=10+rand(98),y=14+rand(30);r(x,y,22,2,'ffd698');r(x+5,y-2,9,2,'ffd698')}
 if(n===2)disk(90,36,13,'fff3b1');
 for(let i=9;i<126;i+=12){let y=53+rand(19);r(i,y,12,99-y,'98758b');r(i,y,12,2,'775f7e');for(let j=0;j<3;j++)r(i+1+4*j,y+4,2,4,lit)}
 for(let i=0;i<2;i++)for(let x=8;x<138;x++)r(x,41+5*i+Math.round(9*Math.sin(x/48)),1,1,'53405b');
 for(let j=0;j<23;j++){let x=17+rand(110),y=79+rand(14);disk(x,y,9,'8c4749');disk(x,y-4,8,'cc5943');for(let k=0;k<15;k++)r(x-7+rand(14),y-13+rand(12),3,2,rand(2)?'f68c46':'ffb752')}
 for(let x of [6,49,92,135]){r(x,4,4,98,dark);r(x,5,1,96,lit)}
 for(let y of [4,27,98]){r(6,y,133,4,dark);r(6,y,133,1,lit)}
 for(let x of [0,124]){b(x,2,22,100,teal);for(let i=0;i<94;i++){let w=Math.round(Math.abs(i-65)/6);let u=x+(x?9-w:2);r(u,i+4,10+w,1,blue);r(u+3,i+4,3,1,sea);r(u+9,i+4,1,1,teal)}plank(x+1,65,20,6)}
 plank(0,0,146,6);plank(0,102,146,9)
})
art('shade',134,94,()=>{for(let i=0;i<94;i+=5){r(0,i,134,5,'79535b');r(0,i,134,3,'b37b64');r(0,i,134,1,'e8ac77')}r(5,0,1,94,dark);r(128,0,1,94,dark)})
art('board',213,91,()=>{
 b(0,0,213,91,dark);b(2,2,209,85,mid);b(6,6,201,77,'21444a');r(9,10,195,70,'315959')
 for(let j=0;j<75;j++)r(10+rand(165),11+rand(67),rand(24)+1,1,rand(2)?'395e5b':'2c5555');
 for(let y=21;y<=61;y+=8)r(18,y,44,1,'749484');
 for(let i=0;i<6;i++)r(19+i*7,21,1,41,'749484');
 for(let i of [1,4,10,13,16,18])r(21+i%6*7,24+Math.floor(i/6)*8,3,2,iv)
 plank(0,83,213,8);b(166,77,22,7,sun);r(169,79,16,2,lit);r(31,81,9,2,iv)
})
art('chalk',99,56,()=>{
 for(let x of [25,68]){disk(x,34,14,iv);disk(x,34,12,'315959');disk(x,35,3,iv)}
 for(let [x,y,a,z] of [[25,34,39,13],[39,13,65,13],[65,13,46,34],[46,34,25,34],[46,34,35,7],[30,7,40,7],[68,34,63,5],[63,5,74,5]])l(x,y,a,z,iv);
 for(let i=0;i<6;i++)r(rand(99),50+rand(4),7,1,sea)
})
art('clock',34,34,()=>{disk(16,16,16,ink);disk(16,16,14,oak);disk(16,16,12,iv);for(let i=0;i<12;i++)r(16+Math.round(Math.cos(i*Math.PI/6)*10),16+Math.round(Math.sin(i*Math.PI/6)*10),1,1,ink);r(16,8,2,9,ink);l(16,16,22,21,dark)})
art('desk',78,44,()=>{
 for(let x of [6,64]){b(x,13,7,30,blue);r(x+1,18,2,21,sea);r(x-1,40,9,4,ink)}
 b(9,16,58,14,oak);r(11,21,54,6,dark);r(13,25,16,2,iv);r(29,25,3,2,'d65b48');
 plank(0,0,78,19);r(2,3,74,11,'e99e5d');r(2,14,74,2,lit);
 for(let i=0;i<7;i++)r(3+rand(56),4+rand(9),rand(13)+2,1,'d68550')
})
art('chair',40,56,()=>{
 for(let x of [3,31]){b(x,6,5,49,blue);r(x+1,9,1,44,sea);r(x-1,52,7,4,ink)}
 plank(1,0,38,16);plank(0,26,40,9);r(2,27,36,4,sun);r(4,7,2,2,iv);r(33,7,2,2,iv)
})
art('book',22,12,()=>{b(0,1,22,11,iv);b(0,0,22,10,teal);r(2,1,1,8,sea);r(8,2,10,3,lit)})
art('shelf',83,97,()=>{
 b(0,0,83,97,oak);r(5,5,73,87,dark);
 for(let y of [28,57,86]){for(let x=7;x<73;x+=6){let h=12+rand(11);b(x,y-h,7,h,['b44a4d',blue,'758553','cb834c','655173'][rand(5)]);r(x+1,y-h+3,5,2,lit);r(x+1,y-4,5,1,lit)}plank(3,y,77,7)}plank(0,0,83,6)
})
for(let open of [0,1])art('locker'+open,69,105,()=>{
 b(1,2,66,103,teal);for(let x of [3,34]){b(x,6,31,94,blue);r(x+1,7,2,92,sea);b(x+8,12,16,8,iv);for(let i=0;i<4;i++)r(x+7,25+i*3,17,1,teal);b(x+22,48,5,10,lit);r(x+3,95,24,1,sea)}
 if(open){b(4,6,29,94,'273145');for(let i of [37,68,95])r(5,i,27,3,blue);b(8,26,19,11,iv);r(9,29,17,5,'e57754');b(0,5,7,96,sea)}
})
art('pot',48,68,()=>{
 for(let j=0;j<24;j++){let x=7+rand(34),y=7+rand(33);l(24,49,x,y,teal);disk(x,y,6,'294441');disk(x,y-1,5,'547754');r(x-3,y-3,5,2,'acc261')}
 b(11,45,26,22,oak);r(13,49,15,16,mid);plank(7,42,34,8);r(14,55,20,2,lit)
})
art('tank',94,79,()=>{
 b(3,34,88,45,oak);for(let x of [6,47]){b(x,40,40,35,mid,dark);r(x+6,44,28,26,oak);r(x+16,46,8,3,lit)}
 b(0,0,94,42,teal);r(3,5,88,31,'32848d');r(3,5,88,3,'89ddcf');r(4,33,86,4,sun);for(let x of [6,10,12,75,79,85])r(x,19+rand(11),3,14,'83b169');r(16,7,2,22,'89c6bb');r(20,7,1,18,sea);plank(0,37,94,7)
})
art('fish',14,8,()=>{r(0,1,3,6,'db553e');r(2,3,10,3,sun);disk(8,3,3,'ff7938');r(6,1,2,5,iv);r(10,2,1,2,ink)})
art('radio',54,26,()=>{b(9,0,36,13,grey);b(0,5,54,21,oak);for(let x of [11,42]){disk(x,15,8,ink);disk(x,15,5,dark);disk(x,15,2,grey)}b(21,8,12,6,lit);b(21,16,12,7,ink);r(23,18,8,2,blue)})
art('door',64,121,()=>{b(0,0,64,121,dark);b(4,5,56,116,mid);b(9,12,46,54,teal);r(12,15,40,47,sea);r(31,12,3,53,dark);r(9,38,46,3,dark);b(10,79,44,34,oak);b(47,69,10,5,lit)})
art('bag',23,29,()=>{
 b(7,0,10,9,oak);b(2,4,19,24,'4d4763');b(0,12,23,14,'312d46');b(2,6,19,12,'625673');r(3,8,17,1,'967884');b(5,15,13,9,'464261');r(7,17,9,1,lit);r(13,18,2,2,sun);r(7,9,8,4,iv)
})
art('poster',22,33,()=>{
 b(0,1,22,32,iv,oak);r(3,4,16,13,'c76c55');disk(11,10,4,lit);
 for(let i=0;i<4;i++)r(3,20+i*3,rand(7)+9,1,oak);r(9,0,5,4,dark)
})
art('vine',51,67,()=>{
 for(let x=3;x<49;x+=6){let h=rand(45)+9;r(x,0,1,h,'404840');for(let y=2;y<h;y+=5){let u=x+(y%2?1:-3);r(u,y,4,4,'375044');r(u,y,3,3,rand(2)?'829145':'667643');r(u+1,y+1,1,1,'d9bd61')}}
})
art('notebook',30,14,()=>{
 b(0,1,30,13,iv);r(14,2,2,11,'cba387');for(let i=0;i<3;i++){r(3,4+i*3,9,1,'b69a88');r(18,4+i*3,8,1,'b69a88')}l(20,12,29,3,'b04136')
})
art('hands',30,8,()=>{
 for(let x of [0,20]){b(x,0,10,6,'39405b');b(x+2,3,7,5,'c77a59');r(x+3,4,4,2,'efa875')}
})
art('knees',22,21,()=>{
 for(let x of [1,13]){b(x,0,8,19,'34344a');r(x+1,6,2,8,'515375');b(x-1,15,10,6,'432932');r(x+1,16,5,1,'8e5956')}
})
}
