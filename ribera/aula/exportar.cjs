const fs=require('fs'),{createCanvas}=require('@napi-rs/canvas');
process.chdir(__dirname)
let atlas=createCanvas(512,512),ctx=atlas.getContext('2d'),frames={},X=0,Y=0,max=0;
eval(fs.readFileSync('arte.js','utf8')+';arte({textures:{createCanvas}})'.replace('createCanvas','createCanvas:build'));
function build(n,w,h){
 let im=createCanvas(w,h)
 return {context:im.getContext('2d'),refresh(){if(n==='tiles')return fs.writeFileSync('tiles.png',im.toBuffer('image/png'));
 if(X+w>512){Y+=max+2;max=0;X=0}
 if(Y+h>512)throw Error(n)
 frames[n]={frame:{x:X,y:Y,w,h},rotated:false,trimmed:false,sourceSize:{w,h},spriteSourceSize:{x:0,y:0,w,h}};
 ctx.drawImage(im,X,Y);max=Math.max(max,h);X+=w+2;
 }}
}
fs.writeFileSync('objetos.png',atlas.toBuffer('image/png'));fs.writeFileSync('objetos.json',JSON.stringify({frames,meta:{image:'objetos.png',size:{w:512,h:512},scale:1}}))
let data=[],objects=[],id=1;
for(let y=0;y<27;y++)for(let x=0;x<48;x++)data.push(x===0||x===47?14:y===0?15:y<6?11:y===6||y===8?13:y===7?12:y===26?16:1+(x*7+y*13+x*y*3)%10)
function add(name,x,y,width,height,type='objeto'){objects.push({name,x,y,width,height,id:id++,type,rotation:0,visible:true})}
for(let y of [228,333])for(let x of [154,248,520,614]){add('chair',x-20,y-12,40,16,'asiento');add('desk',x-39,y+6,78,23,'pupitre')}
add('door',24,130,64,14);add('window0',98,130,146,14);add('board',274,130,213,14);add('window2',518,130,146,14);add('locker0',681,134,69,20);add('tank',21,207,94,23);add('shelf',663,217,83,22);add('radio',358,193,54,24);add('pot',30,324,48,21);add('pot',685,325,48,21);
fs.writeFileSync('aula.tmj',JSON.stringify({type:'map',version:'1.10',tiledversion:'1.10.2',orientation:'orthogonal',renderorder:'right-down',width:48,height:27,tilewidth:16,tileheight:16,nextlayerid:3,nextobjectid:id,tilesets:[{name:'madera',firstgid:1,tilewidth:16,tileheight:16,tilecount:16,columns:16,image:'tiles.png',imagewidth:256,imageheight:16,margin:0,spacing:0}],layers:[{id:1,type:'tilelayer',name:'Aula',x:0,y:0,width:48,height:27,data,visible:true,opacity:1},{id:2,type:'objectgroup',name:'Muebles',x:0,y:0,visible:true,opacity:1,objects}]}))
