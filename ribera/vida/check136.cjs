const {chromium}=require('playwright'),fs=require('fs');
(async()=>{const b=await chromium.launch({executablePath:'/tmp/chromium',args:['--no-sandbox','--disable-gpu']})
try{
const p=await b.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true});
let errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
await p.route('**/luz.js*',r=>r.fulfill({contentType:'application/javascript',body:fs.readFileSync('luz.js','utf8').replace('new Phaser.Game','window.test=new Phaser.Game')}));
await p.goto('http://127.0.0.1:8765/ribera/vida/');await p.locator('#play').click({timeout:20000})
await p.waitForTimeout(600)
console.log('load errors',errors);
const report=await p.evaluate(()=>{
 const g=test.scene.getScene('Noche');test.loop.sleep();let failures=[],checks=[];
 const assert=(cond,msg)=>{if(!cond)failures.push(msg)};
 assert(g.zone==='zen','fresh spawn '+g.zone);
 assert(record.intro===0,'fresh intro');
 function interact(z,id){g.via(z);let a=g.actions.find(a=>a.label===id||a.k===id);assert(!!a,'missing '+id);if(!a)return;g.walk(a.x,a.y,a);assert(g.goal===a,'path '+id);g.use(a);assert(g.dialog,'dialog '+id);el('choices').firstChild?.click()}
 interact('cocina','Mara');assert(record.intro===1,'Mara objective');
 interact('casa','Nara');assert(record.intro===2,'Nara objective');
 interact('zen','closet');assert(record.intro===3,'wardrobe objective');
 interact('aula','desk');assert(record.intro===4,'first class');
 for(let [d,t] of [[1,445],[1,480],[1,750],[1,795],[1,900],[1,1140],[1,1260],[6,600]]){
  record.day=d;record.time=t;g.syncRoutines(true);let count=0;
  for(let [n,r] of Object.entries(g.roster)){
   let zs=Object.keys(g.worlds).filter(z=>g.worlds[z].things.includes(r.actor));let state=g.routines[n],want=destinoRutina(n,r.base,t,d)
   assert(zs.length===(want.zone?1:0),'location count '+n+' '+t+' '+zs+' wanted '+want.zone)
   assert(zs[0]===want.zone||!want.zone,'location '+n+' '+t)
   if(zs.length){count++;assert(g.freeAt(zs[0],r.actor.x,r.actor.y),'collision '+n+' '+t);assert(r.actor.skin===(n!=='Mara'&&uniformado()?g.schoolCast[n]:g.cast[n]),'outfit '+n)}
  }checks.push([d,t,count])
 }
 record.day=1;record.time=950;g.syncRoutines(true)
 for(let z in g.worlds){g.via(z);assert(g.free(g.player.x,g.player.y),'spawn '+z);for(let a of g.actions){g.walk(a.x,a.y,a);assert(g.goal===a,'path '+z+' '+a.label);g.goal=null;g.path=[]}}
 return {checks,failures,roster:Object.keys(g.roster).length}
})
console.log(JSON.stringify(report))
await p.evaluate(()=>{test.loop.wake();test.scene.getScene('Noche').ui.mobile('Mara')})
console.log('contacts',await p.locator('#list .person').count(),'errors',errors)
await p.screenshot({path:'/tmp/phone136.png'})
}finally{await b.close()}})()
