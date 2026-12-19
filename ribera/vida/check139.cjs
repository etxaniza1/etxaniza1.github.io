const {chromium}=require('playwright'),fs=require('fs');
(async()=>{const b=await chromium.launch({executablePath:'/tmp/chromium',args:['--no-sandbox','--disable-gpu']})
try {
 const p=await b.newPage({viewport:{width:1280,height:720},hasTouch:true,deviceScaleFactor:1});
 let errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())});
 await p.route('**/luz.js*',r=>r.fulfill({contentType:'application/javascript',body:fs.readFileSync('luz.js','utf8').replace('new Phaser.Game','window.test=new Phaser.Game')}));
 await p.goto('http://127.0.0.1:8765/ribera/vida/?v=139');await p.locator('#play').click({timeout:20000});await p.waitForTimeout(300);
 const data=await p.evaluate(()=>{
 const g=test.scene.getScene('Noche');test.loop.sleep();record.day=1;record.time=470;g.syncRoutines(true);g.via('instituto',0,120);g.cam=0;g.t=740;g.draw();
 const out=document.createElement('canvas');out.width=768;out.height=432;const cc=out.getContext('2d');cc.imageSmoothingEnabled=false;cc.drawImage(g.c.canvas,0,0,768,432);
 const shots=[out.toDataURL()];
 // Exercise every school atlas using the same painter that the game uses.
 const orig=g.c,origHero=g.schoolCast.Zen;const cvs=document.createElement('canvas');cvs.width=25*96;cvs.height=160*6;g.c=cvs.getContext('2d');g.c.imageSmoothingEnabled=false;
 const names=Object.keys(g.cast);const zenCivil=g.civilZen;let checked=0;const frames=[];
 for(let f=0;f<18;f++){
  g.c.clearRect(0,0,cvs.width,cvs.height);
  for(let i=0;i<names.length;i++){
   g.schoolCast.Zen=g.schoolCast[names[i]]||g.cast[names[i]];g.civilZen=g.cast[names[i]];
   for(let mode=0;mode<2;mode++)for(let v=0;v<3;v++){record.time=mode?950:470;
    g.turn=v;g.flip=false;g.walking=f>=6;g.travel=(f-6)*11+.1;g.t=f*370;g.person(g.player,i*96+48,(mode*3+v+1)*160-2,2);
    const px=g.c.getImageData(i*96,(mode*3+v)*160,96,160).data;
    if(!px.some((x,j)=>j%4===3&&x))throw Error('Empty frame '+names[i]+' '+v+' '+f);
    checked++;
   }
  }
  frames.push(cvs.toDataURL())
 }
 g.schoolCast.Zen=origHero;g.civilZen=zenCivil;g.c=orig;g.walking=false;g.turn=0;
 return {checked,shots,frames,names};
 });
 if(errors.length)throw Error(errors.join('\n'));console.log('Rendered frames:',data.checked,'errors:',errors);
 fs.mkdirSync('/tmp/qa139',{recursive:true});data.frames.forEach((v,i)=>fs.writeFileSync('/tmp/qa139/'+i+'.png',Buffer.from(v.split(',')[1],'base64')));fs.writeFileSync('/tmp/qa139/school.png',Buffer.from(data.shots[0].split(',')[1],'base64'));fs.writeFileSync('/tmp/qa139/names.json',JSON.stringify(data.names));
}finally{await b.close()}})()
