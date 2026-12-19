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
const slate='44415a',stone='bfb4a0',rose='c44946',leaf='506042';
function beam(x,y,w){b(x,y,w,9,oak);r(x+1,y+1,w-2,3,'f3c88a');r(x+1,y+5,w-2,2,'a3725a')}
function brick(x,y,w,h){
 r(x,y,w,h,'7b4347');
 for(let j=0;j<h-5;j+=6)for(let i=0;i<w;i+=14){
 let u=x+i+(j%12?0:-7),a=Math.max(x,u),z=Math.min(x+w,u+13);
 if(z>a)r(a,y+j,z-a,5,['aa5e50','b76852','995054','c77659','b05e4a'][rand(5)])
 }
}
art('tiles',256,16,()=>{
for(let j=0;j<16;j++){
 let x=j*16;
 if(j<3){r(x,0,16,16,'958d86');r(x,0,15,15,['c9bbaa','d3c4ae','c2b9a7'][j]);r(x,0,15,1,'e8d6b7');r(x,0,1,14,'ded0b3');r(x+2,13,12,1,'baaa99')}
 else if(j<6){r(x,0,16,16,['979345','9c984a','a39a4e'][j-3]);for(let k=0;k<10;k++){let a=x+rand(14),v=rand(14);r(a,v,2,2,'878844');r(a+2,v,1,1,'d7bc61')}}
 else if(j<8){r(x,0,16,16,'d7ac70');for(let i=0;i<5;i++)r(x+rand(12),rand(16),4,1,i%2?'c69463':'eac085')}
 else if(j<10){r(x,0,16,16,'387783');r(x+2,j===8?4:11,11,1,'539791');r(x+6,3,7,1,'3b8087')}
 else if(j===10)plank(x,0,16,16)
 else if(j===11){r(x,0,16,16,'dec592');r(x,0,1,16,'c4a87c')}
 else if(j===12){r(x,0,16,16,'ac664a');for(let i=0;i<16;i+=8){r(x,i,16,6,'d78c59');r(x,i,16,1,sun);r(x+rand(12),i+4,4,1,mid)}}
 else if(j===13){r(x,0,16,16,sea);r(x,1,15,15,'e0dcba')}
 else if(j===14)brick(x,0,16,16);else r(x,0,16,16,ink)
}})
art('ala',96,209,()=>{
 brick(0,0,96,209);for(let y of [0,95,193])beam(0,y,96)
 for(let y of [19,115]){
 b(12,y,72,65,dark);b(15,y+2,66,59,'74434a');r(18,y+4,60,55,lit);
 for(let i=0;i<3;i++){r(18+20*i,y+4,17,14,'ffedaf');r(18+20*i,y+22,16,35,'e9a364');r(18+20*i,y+23,4,30,'ffca7b');r(28+20*i,y+39,2,18,'c07951')}
 for(let a of [17,36,56,75])r(a,y+4,3,55,slate);
 for(let a of [4,20,37,57])r(17,y+a,61,3,dark);
 beam(9,y+60,78);r(9,y+69,78,3,'783e44')
 }
})
art('tejado',96,62,()=>{
 r(0,0,96,62,ink);for(let y=0;y<53;y+=9)for(let x=0;x<96;x+=8){r(x,y,8,7,'474659');r(x+1,y,2,7,'65657b');r(x,y+6,8,1,'737284')}
 r(0,0,96,3,'92818a');r(0,55,96,3,stone)
})
art('torre',174,309,()=>{
 brick(15,77,144,230);for(let x of [15,147]){b(x,75,12,233,mid);r(x+2,77,4,227,lit)}
 for(let y=0;y<83;y++){let d=Math.floor(y*.99);r(87-d,y,d*2+1,1,ink);if(d>9)r(96-d,y,2*d-17,1,oak);if(y>18)r(104-d,y,d*2-33,1,'c77c59')}
 for(let j=0;j<6;j++){l(87,2+j,4,85+j,slate);l(87,2+j,170,85+j,slate)}
 beam(6,84,162);b(43,96,88,67,oak);b(47,100,80,59,dark);for(let i=0;i<5;i++)for(let j=0;j<3;j++)b(50+i*15,103+j*18,15,18,lit,dark)
 for(let x of [24,135]){b(x,195,15,110,stone);r(x+2,198,5,104,iv)}
 b(40,197,94,105,ink);for(let x of [44,88]){b(x,201,42,96,oak);b(x+4,207,34,61,teal);r(x+7,210,28,53,sea);r(x+19,209,3,55,slate);r(x+5,226,32,3,slate);b(x+6,274,30,17,mid,dark)}
 for(let x of [78,90])b(x,253,5,19,lit)
 for(let j=0;j<5;j++)r(9-j*2,167+j*6,156+j*4,7,j===4?ink:slate)
 b(17,169,140,21,teal);beam(20,300,134)
})
art('local',288,192,()=>{
 brick(0,0,288,192);beam(0,0,288);b(0,16,288,52,teal);r(1,21,286,4,'89d3b2');r(1,57,286,4,sun);
 for(let x of [10,188]){
 b(x,85,90,90,dark);b(x+4,88,82,80,lit);for(let j=0;j<3;j++){for(let i=0;i<11;i++){let h=rand(6)+8;r(x+8+i*7,122+j*20-h,5,h,[teal,rose,sun,mid,blue][rand(5)])}r(x+6,122+j*20,78,3,oak)}
 r(x+42,90,4,77,slate);beam(x-2,170,94)
 }
 b(104,79,80,113,ink);for(let x of [108,145]){b(x,90,35,99,teal);r(x+3,94,29,79,sea);r(x+4,96,4,71,'cee3c1');r(x+2,132,31,7,iv);b(x+13,142,8,17,lit)}
 for(let j=0;j<18;j++){let x=j*16;b(x,65,17,30,j%2?blue:iv);r(x+1,85,15,8,j%2?teal:stone)}
})
art('ac',63,39,()=>{b(0,0,63,39,grey);r(2,2,59,10,stone);b(3,13,57,23,slate);for(let x=5;x<60;x+=4)r(x,14,2,20,grey)})
art('club',224,177,()=>{
 b(10,55,204,122,oak);for(let j=62;j<170;j+=10)plank(11,j,202,10)
 for(let y=0;y<68;y++){let u=31-Math.floor(y*.44);r(u,y,224-2*u,1,y%9<2?ink:y%9===3?blue:teal)}
 beam(0,67,224);for(let x of [24,147]){b(x,87,53,60,lit);for(let j=1;j<3;j++)r(x+17*j,88,3,57,dark);r(x,110,53,4,dark);beam(x-3,146,59)}
 b(84,84,56,93,dark);b(88,87,48,90,mid);for(let i=0;i<4;i++){l(91,92+i,132,164+i,oak);l(132,92+i,91,164+i,oak)}disk(127,136,3,lit)
 disk(50,137,16,rose);r(46,121,8,32,iv);r(34,133,32,8,iv);disk(50,137,9,dark)
})
art('muro',96,111,()=>{
 brick(0,43,96,68);r(0,43,96,15,dark);beam(0,42,96);for(let x=0;x<96;x+=8){r(x,16,3,26,ink);r(x,17,1,24,grey)}
 b(0,12,96,5,slate);b(0,0,9,45,slate);r(1,1,3,41,grey);b(0,50,12,61,grey);r(2,53,3,58,stone);beam(0,101,96)
})
art('escalera',96,93,()=>{
 for(let j=0;j<10;j++){r(0,23+j*7,96,7,grey);r(0,23+j*7,96,3,stone);r(2,23+j*7,92,1,iv)}
 for(let x of [0,86]){b(x,0,10,93,dark);r(x+2,0,4,90,stone);b(x,78,10,15,oak)}
})
art('banco',94,54,()=>{
 for(let x of [6,79]){b(x,4,8,49,teal);r(x+2,6,2,45,sea)}
 for(let y of [0,10,20,29])plank(0,y,94,10)
 for(let x of [3,83]){b(x,23,8,25,dark);b(x-1,21,10,10,blue)}
})
art('farol',28,102,()=>{
 b(10,20,8,80,slate);r(11,30,2,62,grey);b(5,94,18,8,slate);b(7,84,14,11,slate);
 b(4,9,20,25,lit);r(8,11,10,20,iv);r(12,9,3,25,slate);for(let i=0;i<11;i++)r(13-i,i,2*i+2,2,ink);r(0,10,28,3,grey)
})
for(let n=0;n<3;n++)art('arbol'+n,122,148,()=>{
 let col=[['583441','953f3c','c25937','e47c36','ffb947'],['483341','71384a','ac4244','d55043','fd8c52'],['323343','38514a','527248','809448','bbba53']][n];
 for(let i=0;i<14;i++){l(57+i,145,48+i,104,dark);l(48+i,104,52+i,59,dark);l(54+i,112,82+i,76,dark)}
 for(let j=0;j<6;j++)l(57+j,131,54+j,109,oak);
 for(let j=0;j<64;j++){
 let y=89-Math.floor(j*1.08)+rand(10)-5,spread=Math.floor(44*Math.sqrt(1-((y-55)/49)**2)),x=61+rand(2*spread)-spread,z=11+rand(6);
 disk(x,y,z,col[0]);disk(x,y-3,z-2,col[1]);disk(x-2,y-6,z-4,col[2]);
 for(let k=0;k<36;k++){let u=x+rand(19)-10,v=y+rand(16)-16;r(u,v,4,3,col[2+rand(2)]);r(u,v,2,1,col[3+rand(2)])}
 }
})
art('flores',78,37,()=>{plank(0,23,78,14);for(let j=0;j<32;j++){let x=4+rand(68),y=8+rand(14);disk(x,y,5,leaf);disk(x,y-3,3,j%3?rose:sun);r(x-1,y-4,2,2,iv)}})
art('poste',16,40,()=>{plank(1,0,14,40);r(0,9,16,4,dark);r(0,16,16,3,dark)})
art('caja',102,58,()=>{plank(0,19,102,39);b(3,26,96,29,teal);r(7,32,88,4,sea);b(54,0,37,24,slate);b(57,3,31,12,sea);r(61,5,20,6,teal)})
art('snacks',115,75,()=>{b(0,0,115,75,teal);for(let y of [18,40,62]){for(let x=5;x<108;x+=9){let h=11+rand(6);b(x,y-h,9,h,[rose,mid,blue,leaf,sun][rand(5)]);r(x+2,y-h+4,5,3,iv)}b(1,y,113,6,stone)}})
art('maquina',58,102,()=>{b(0,0,58,102,'ac3941');b(4,5,50,52,iv);for(let j=0;j<3;j++)for(let i=0;i<6;i++)b(7+i*7,10+15*j,7,12,[rose,teal,blue][rand(3)]);b(34,60,18,11,sea);b(9,79,40,17,ink)})
art('mesa',155,64,()=>{for(let x of [8,136])b(x,25,10,39,oak);plank(0,0,155,40);b(28,4,92,28,iv);for(let i=0;i<5;i++)disk(40+rand(70),13+rand(10),7,sea);l(40,12,102,19,rose)})

art('ribera',48,22,()=>{
 r(0,0,48,20,dark);
 for(let i=0;i<3;i++){plank(i*16,0,16,7);b(i*16,7,16,11,slate);r(i*16+1,8,12,2,grey)}
 r(0,19,48,2,sea);r(3,18,17,2,iv)
})
art('hierba',38,24,()=>{
 for(let j=0;j<20;j++){let x=4+rand(30),y=8+rand(13);l(x,y,x-3,y-5,leaf);l(x,y,x+2,y-6,'62743f');if(j%2){r(x-1,y-7,4,3,j%3?lit:'f49642');r(x,y-7,2,2,iv)}}
})
art('cartel',82,72,()=>{
 for(let x of [8,67])plank(x,12,7,60);
 b(0,3,82,45,mid);b(3,6,76,39,teal);beam(0,0,82)
})
art('tablon',133,78,()=>{
 b(0,0,133,78,mid);b(4,4,125,70,oak);for(let i=0;i<5;i++){let x=9+i*23,y=10+rand(16);b(x,y,21,34+rand(12),i%2?iv:lit,dark);r(x+8,y,4,3,rose);r(x+4,y+6,12,7,i%2?blue:mid);for(let j=0;j<4;j++)r(x+4,y+17+j*4,rand(8)+6,1,grey)}
})
art('alfombra',174,83,()=>{
 b(0,0,174,83,dark);b(3,3,168,77,teal,lit);b(7,7,160,69,teal,sea);
 for(let j=0;j<13;j++){let x=14+j*12;for(let y of [12,69]){r(x-2,y,5,1,sun);r(x,y-2,1,5,sun)}}
})
art('nevera',98,104,()=>{
 b(0,0,98,104,blue);b(3,3,92,17,iv);r(10,9,78,5,teal);
 for(let i=0;i<2;i++){let x=4+i*45;b(x,22,44,77,slate);for(let j=0;j<4;j++){for(let a=0;a<5;a++){let u=x+3+a*8,v=31+j*17;b(u,v-3,7,13,[rose,sun,blue,sea][rand(4)]);r(u+1,v,5,3,iv)}r(x+2,41+j*17,40,2,stone)}r(x+4,25,2,70,sea);b(x+36,54,6,14,grey)}
})
}
