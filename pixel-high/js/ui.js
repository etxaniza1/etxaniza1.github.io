'use strict';
// ===== Interfaz: diálogos, menús, creador, minijuegos =====
const $=id=>document.getElementById(id);
const UI=(()=>{
  const U={dialogOpen:false,screenOpen:false,onAct:null,onDir:null,onBack:null};
  Object.defineProperty(U,'busy',{get(){return U.dialogOpen||U.screenOpen;}});
  let typing=null;
  function emoFor(t){const s=t.toLowerCase();
    if(/b-b|n-no|♡|sonroj|tonto|no es que|e-es|¿una cita|guap|me gustas|^\.\.\./.test(s))return 'blush';
    if(/grr|castigo|¡oye|llegas tarde|ni hablar|¡no corras|cállate|molest|enfad|maldit|¡fuera|imperdonable/.test(s))return 'angry';
    if(/jaja|jeje|¡genial|¡gracias|♪|¡bien|¡hola|¡buen|¡qué bien|¡sí|¡yay|¡increíble|¡perfecto|¡bienvenid|nya|miau|☆|★|¡ánimo|irasshai/.test(s))return 'happy';
    return 'neutral';}
  const fmt=t=>String(t).replace(/\{name\}/g,(window.G&&G.s)?G.s.name:'');
  function speaker(who){
    if(!who)return null;
    if(who==='player')return{name:G.s.name,look:G.s.look};
    const n=NPC_BY_ID[who]||NPC_BY_ID[String(who).toLowerCase()];return n?{name:n.name,look:n.look,cat:n.cat}:{name:String(who).charAt(0).toUpperCase()+String(who).slice(1)};
  }
  function showLine(l,choices){
    return new Promise(res=>{
      U.dialogOpen=true;const d=$('dialog');d.classList.remove('hidden');
      const sp=speaker(l.who);
      $('dName').textContent=sp?sp.name:'';$('dName').style.display=sp?'':'none';
      $('portrait').style.display=(sp&&(sp.look||sp.cat))?'':'none';
      const full=fmt(l.text);let shown=0;
      const emo=l.emo||emoFor(full);
      if(sp)drawPortrait($('portrait'),sp.look,sp.cat,emo);
      $('dialog').classList.toggle('noPortrait',!(sp&&(sp.look||sp.cat)));
      const pitch=!l.who?0:l.who==='player'?620:(sp&&sp.cat)?1300:420+Math.floor(hash(String(l.who).length,String(l.who).charCodeAt(0),String(l.who).charCodeAt(1)||3)*9)*70;
      $('dText').textContent='';$('dChoices').innerHTML='';$('dNext').style.visibility='hidden';
      clearTimeout(typing);
      const done=()=>{
        if(choices){
          let idx=0;const box=$('dChoices');box.innerHTML='';
          const btns=choices.map((c,i)=>{const b=document.createElement('button');b.className='choice';b.textContent=c;
            b.onclick=e=>{e.stopPropagation();sel(i);};box.appendChild(b);return b;});
          const hl=()=>btns.forEach((b,i)=>b.classList.toggle('sel',i===idx));hl();
          const sel=i=>{U.onAct=null;U.onDir=null;Sfx.select();res(i);};
          U.onDir=dir=>{if(dir===1)idx=(idx+btns.length-1)%btns.length;else if(dir===0)idx=(idx+1)%btns.length;else return;Sfx.blip();hl();};
          U.onAct=()=>sel(idx);
        }else{$('dNext').style.visibility='visible';U.onAct=()=>{U.onAct=null;res();};}
      };
      const tick=()=>{shown+=1;$('dText').textContent=full.slice(0,shown);const ch=full[shown-1]||'';
        if(shown%2===0&&/[^\s.,!?¡¿…]/.test(ch)){if(pitch)Sfx.voice(pitch);else Sfx.blip();}
        if(shown>=full.length){typing=null;done();return;}
        const nx=full[shown];const wait=/[.!?…]/.test(ch)&&nx===' '?260:ch===','&&nx===' '?130:ch==='.'?90:28;typing=setTimeout(tick,wait);};
      typing=setTimeout(tick,60);
      U.onAct=()=>{if(typing){clearTimeout(typing);typing=null;$('dText').textContent=full;done();}};
    });
  }
  function hideDialog(){$('dialog').classList.add('hidden');U.dialogOpen=false;U.onAct=null;U.onDir=null;}
  U.say=async function(lines){if(!Array.isArray(lines))lines=[lines];for(const l of lines)await showLine(typeof l==='string'?{text:l}:l);hideDialog();};
  U.ask=async function(who,text,opts){const r=await showLine({who,text},opts);hideDialog();return r;};
  $('dialog').addEventListener('click',()=>{if(U.onAct&&!$('dChoices').children.length)U.onAct();});
  let toastT=null;
  U.toast=function(msg){const t=$('toast');const el=document.createElement('div');el.className='toastItem';el.textContent=msg;t.appendChild(el);setTimeout(()=>el.remove(),2600);};
  U.openScreen=function(html,cls){const s=$('screen');document.body.classList.toggle('mg',/\bmg\b/.test(cls||''));U.onAct=null;U.onDir=null;U.onBack=null;s.className='screen '+(cls||'');s.innerHTML=html;s.classList.remove('hidden');U.screenOpen=true;return s;};
  U.closeScreen=function(){const s=$('screen');document.body.classList.remove('mg');s.classList.add('hidden');s.innerHTML='';U.screenOpen=false;U.onAct=null;U.onDir=null;U.onBack=null;};
  U.fade=function(cb){const f=$('fade');f.classList.add('on');setTimeout(()=>{cb&&cb();setTimeout(()=>f.classList.remove('on'),60);},260);};
  return U;
})();

// ---------- Creador de personaje ----------
function openCreator(onDone){
  const look=Object.assign({hair:'desp',hairColor:HAIR_COLORS[0],eyes:EYE_COLORS[1],skin:SKIN_TONES[1],outfit:'gakuran',outfitColor:OUTFIT_COLORS[0],acc:'none',female:0},(G.s&&G.s.look)||{});
  let name=(G.s&&G.s.name)||'Haruto';
  const s=UI.openScreen(
   '<div class="panel creator"><h2>✦ Crea a tu protagonista ✦</h2><div class="sub">Estudiante de 2º del Instituto Sakuragaoka</div>'+
   '<div class="crow"><div class="pvcol"><canvas id="prev" width="96" height="156"></canvas><canvas id="prevP" width="48" height="48"></canvas></div><div class="opts">'+
   '<label class="lbl">Nombre<input id="cName" maxlength="12" value="'+name.replace(/"/g,'')+'"></label>'+
   '<div class="cyc" data-k="hair"></div><div class="cyc" data-k="outfit"></div><div class="cyc" data-k="acc"></div></div></div>'+
   '<div class="sw" data-k="hairColor"><span>Pelo</span></div><div class="sw" data-k="eyes"><span>Ojos</span></div><div class="sw" data-k="skin"><span>Piel</span></div><div class="sw" data-k="outfitColor"><span>Uniforme</span></div>'+
   '<div class="btns"><button id="cRand" class="btn alt">🎲 Aleatorio</button><button id="cGo" class="btn">¡A clase! ▶</button></div></div>','dim');
  const lists={hair:HAIR_STYLES,outfit:OUTFITS,acc:ACCS};const labels={hair:'Peinado',outfit:'Ropa',acc:'Accesorio'};
  const cols={hairColor:HAIR_COLORS,eyes:EYE_COLORS,skin:SKIN_TONES,outfitColor:OUTFIT_COLORS};
  function render(){
    s.querySelectorAll('.cyc').forEach(el=>{const k=el.dataset.k,L=lists[k];const i=L.findIndex(o=>o[0]===look[k]);
      el.innerHTML='<span class="cl">'+labels[k]+'</span><button class="arr" data-d="-1">◀</button><span class="cv">'+L[i][1]+'</span><button class="arr" data-d="1">▶</button>';
      el.querySelectorAll('.arr').forEach(b=>b.onclick=()=>{look[k]=L[(i+Number(b.dataset.d)+L.length)%L.length][0];Sfx.blip();render();});});
    s.querySelectorAll('.sw').forEach(el=>{const k=el.dataset.k;el.querySelectorAll('i').forEach(i=>i.remove());
      cols[k].forEach(c=>{const i=document.createElement('i');i.style.background=c;if(c===look[k])i.className='on';i.onclick=()=>{look[k]=c;Sfx.blip();render();};el.appendChild(i);});});
  }
  let t=0,raf;const pv=s.querySelector('#prev'),px=pv.getContext('2d');px.imageSmoothingEnabled=false;
  (function anim(){t++;px.clearRect(0,0,96,156);const dir=[0,2,1,3][Math.floor(t/90)%4];const fr=Math.floor(t/10)%4;
    px.fillStyle='rgba(27,22,34,0.3)';px.fillRect(22,140,52,8);px.fillRect(18,142,60,4);px.drawImage(charSprite(look,dir,Math.floor(t/150)%2&&Math.floor(t/360)%3===2?4+Math.floor(t/40)%2:fr),0,0,24,39,0,0,96,156);if(t%12===1)drawPortrait(s.querySelector('#prevP'),look,0,['neutral','happy','blush','angry'][Math.floor(t/120)%4]);
    if(!UI.screenOpen)return;raf=requestAnimationFrame(anim);})();
  render();
  s.querySelector('#cRand').onclick=()=>{look.hair=pick(HAIR_STYLES)[0];look.outfit=pick(OUTFITS)[0];look.acc=pick(ACCS)[0];look.hairColor=pick(HAIR_COLORS);look.eyes=pick(EYE_COLORS);look.skin=pick(SKIN_TONES);look.outfitColor=pick(OUTFIT_COLORS);Sfx.select();render();};
  s.querySelector('#cGo').onclick=()=>{const n=(s.querySelector('#cName').value||'').trim()||'Haruto';Sfx.good();cancelAnimationFrame(raf);UI.closeScreen();onDone(n,look);};
}

// ---------- Tienda ----------
function openShop(title,ids,mult,who){
  return new Promise(res=>{
    const s=UI.openScreen('<div class="panel shop"><h2>'+title+'</h2><div class="money">¥ <b id="shM"></b></div><div id="shL"></div><button class="btn" id="shX">Salir</button></div>','dim');
    function draw(){$('shM').textContent=G.s.money;const L=$('shL');L.innerHTML='';
      ids.forEach(id=>{const it=ITEMS[id],price=Math.round(it.p*mult);const r=document.createElement('div');r.className='srow';
        r.innerHTML='<div><b>'+it.n+'</b><small>'+it.d+'</small></div><button class="btn sm">¥'+price+'</button>';
        r.querySelector('button').onclick=()=>{if(G.s.money<price){Sfx.bad();UI.toast('No tienes suficiente dinero');return;}
          G.s.money-=price;G.s.inv[id]=(G.s.inv[id]||0)+1;Sfx.coin();UI.toast('+1 '+it.n);draw();};L.appendChild(r);});}
    draw();const close=()=>{UI.closeScreen();res();};$('shX').onclick=close;UI.onBack=close;
  });
}

// ---------- Minijuego: tiros a canasta (timing) ----------
function miniHoops(shots){
  return new Promise(res=>{
    const s=UI.openScreen('<div class="panel mini"><h2>🏀 Club de baloncesto</h2><canvas id="mg" width="160" height="110"></canvas><div class="sub" id="mgT">Pulsa ACCIÓN cuando la barra esté en la zona verde</div><button class="btn big" id="mgB">¡LANZAR!</button></div>','dim mg');
    const cv=$('mg'),x=cv.getContext('2d');x.imageSmoothingEnabled=false;
    let pos=0,dirv=1,speed=1.1,zone=0.5,zw=0.2,shot=0,hits=0,anim=0,result='',done=false,last=performance.now();
    const newZone=()=>{zone=0.15+Math.random()*0.7;zw=Math.max(0.1,0.22-shot*0.02);speed=1.1+shot*0.25;};newZone();
    const fire=()=>{if(anim>0||done)return;const ok=Math.abs(pos-zone)<zw/2;result=ok?'¡CANASTA!':'¡Fallo!';if(ok){hits++;Sfx.good();}else Sfx.bad();anim=1;};
    UI.onAct=fire;$('mgB').onclick=fire;
    (function loop(now){const dt=Math.min(0.05,(now-last)/1000);last=now;
      if(anim>0){anim-=dt*0.9;if(anim<=0){anim=0;shot++;if(shot>=shots){done=true;}else newZone();}}
      else{pos+=dirv*speed*dt;if(pos>1){pos=1;dirv=-1;}if(pos<0){pos=0;dirv=1;}}
      x.fillStyle='#e2b273';x.fillRect(0,0,160,110);x.fillStyle='#cf9c5c';for(let i=0;i<110;i+=8)x.fillRect(0,i,160,1);
      x.fillStyle='#fff';x.fillRect(110,10,40,28);x.fillStyle='#d03030';x.fillRect(122,22,16,12);x.fillStyle='#fff';x.fillRect(124,24,12,8);
      x.fillStyle='#ff6a1a';x.fillRect(118,38,24,3);
      let bx=30,by=80;if(anim>0){const k=1-anim;bx=30+k*100;by=80-Math.sin(k*Math.PI)*60+(result==='¡Fallo!'?k*k*20:k*-20);}
      x.fillStyle='#e8731a';x.fillRect(bx-5,by-5,10,10);x.fillStyle='#7a3a0a';x.fillRect(bx-5,by,10,1);x.fillRect(bx,by-5,1,10);
      x.fillStyle='#333';x.fillRect(10,98,140,8);x.fillStyle='#4fd46a';x.fillRect(10+(zone-zw/2)*140,98,zw*140,8);x.fillStyle='#fff';x.fillRect(10+pos*140-1,95,3,14);
      x.fillStyle='#222';x.font='8px monospace';x.fillText('Tiro '+Math.min(shot+1,shots)+'/'+shots+'   Canastas: '+hits,6,10);
      if(anim>0){x.fillStyle=result==='¡Fallo!'?'#d03030':'#2a8a3a';x.font='bold 12px monospace';x.fillText(result,52,56);}
      if(done){UI.closeScreen();res(hits);return;}
      requestAnimationFrame(loop);})(last);
  });
}

// ---------- Minijuego arcade: Sakura Catch ----------
function miniCatch(){
  return new Promise(res=>{
    const s=UI.openScreen('<div class="panel mini"><h2>🕹 SAKURA CATCH</h2><canvas id="mg" width="160" height="200"></canvas><div class="sub">◀ ▶ para moverte (o arrastra). Coge ★ y 🍙, ¡esquiva las bombas!</div></div>','dim mg');
    const cv=$('mg'),x=cv.getContext('2d');x.imageSmoothingEnabled=false;
    let px=80,items=[],t=0,spawn=0,score=0,flash=0,last=performance.now(),drag=null,over=false;
    const T=25;
    cv.addEventListener('pointerdown',e=>{drag=e;move(e);});cv.addEventListener('pointermove',e=>{if(drag||e.pointerType==='mouse')move(e);});window.addEventListener('pointerup',()=>drag=null);
    function move(e){const r=cv.getBoundingClientRect();px=(e.clientX-r.left)/r.width*160;}
    UI.onAct=()=>{if(over&&UI.screenOpen){UI.closeScreen();res(score);}};
    (function loop(now){const dt=Math.min(0.05,(now-last)/1000);last=now;
      if(!over){t+=dt;px+=Input.axisX()*140*dt;px=Math.max(10,Math.min(150,px));
        spawn-=dt;if(spawn<=0){spawn=Math.max(0.22,0.5-t*0.01);const r=Math.random();items.push({x:10+Math.random()*140,y:-8,k:r<0.68?'star':r<0.82?'oni':'bomb',v:55+t*3+Math.random()*25});}
        items.forEach(it=>{it.y+=it.v*dt;if(it.y>172&&it.y<188&&Math.abs(it.x-px)<14){it.dead=1;if(it.k==='bomb'){score=Math.max(0,score-3);flash=0.3;Sfx.bad();}else{score+=it.k==='oni'?3:1;Sfx.coin();}}if(it.y>210)it.dead=1;});
        items=items.filter(i=>!i.dead);if(t>=T){over=true;Sfx.good();}}
      flash=Math.max(0,flash-dt);
      const g=x.createLinearGradient(0,0,0,200);g.addColorStop(0,'#1a1040');g.addColorStop(1,'#6a3a8a');x.fillStyle=g;x.fillRect(0,0,160,200);
      for(let i=0;i<30;i++){x.fillStyle='rgba(255,255,255,'+(0.3+0.5*hash(i,2,3))+')';x.fillRect(hash(i,1,1)*160,(hash(1,i,2)*200+t*10*hash(i,i,4))%200,1,1);}
      x.fillStyle='#ffb7cf';for(let i=0;i<6;i++){x.fillRect((hash(i,9,9)*160+Math.sin(t+i)*10+160)%160,(t*20+i*40)%200,2,2);}
      items.forEach(it=>{if(it.k==='star'){x.fillStyle='#ffd84a';x.fillRect(it.x-1,it.y-4,3,9);x.fillRect(it.x-4,it.y-1,9,3);x.fillStyle='#fff';x.fillRect(it.x,it.y-1,1,1);}
        else if(it.k==='oni'){x.fillStyle='#fff';x.fillRect(it.x-4,it.y-3,8,7);x.fillRect(it.x-2,it.y-5,4,2);x.fillStyle='#1a3a1a';x.fillRect(it.x-4,it.y+1,8,3);}
        else{x.fillStyle='#222';x.fillRect(it.x-4,it.y-3,8,8);x.fillStyle='#ff4a2a';x.fillRect(it.x,it.y-6,1,3);x.fillStyle='#fff';x.fillRect(it.x-2,it.y-1,1,1);}});
      const spr=charSprite(G.s.look,1,Math.floor(t*8)%4);x.drawImage(spr,px-12,161);
      x.fillStyle='#c89a6a';x.fillRect(px-10,168,20,4);
      if(flash>0){x.fillStyle='rgba(255,60,60,0.35)';x.fillRect(0,0,160,200);}
      x.fillStyle='#fff';x.font='bold 9px monospace';x.fillText('PUNTOS '+score,6,12);x.fillText('⏱ '+Math.max(0,Math.ceil(T-t)),124,12);
      if(over){x.fillStyle='rgba(0,0,0,0.6)';x.fillRect(10,70,140,60);x.fillStyle='#ffd84a';x.font='bold 12px monospace';x.fillText('¡FIN! '+score+' pts',38,96);x.fillStyle='#fff';x.font='8px monospace';x.fillText('Récord: '+Math.max(score,G.s.hi||0),50,110);x.fillText('Pulsa ACCIÓN',50,122);}
      if(UI.screenOpen)requestAnimationFrame(loop);})(last);
    s.firstElementChild.addEventListener('click',()=>{if(over&&UI.screenOpen){UI.closeScreen();res(score);}});
  });
}

// ---------- Mapa de la ciudad ----------
const TCOL={grass:'#79c35a',flower:'#86c860',path:'#dccba6',road:'#5c5e6a',roadH:'#5c5e6a',roadV:'#5c5e6a',water:'#4a9fe0',sand:'#f1dca2',dirt:'#d2ae74',bridge:'#b67d47',rail:'#8d857b',plaza:'#e7ddcb',platform:'#f5c542'};
const BCOL={house:'#d0504a',apt:'#6a788e',school:'#7d8ba0',konbini:'#2fae6b',ramen:'#c0392b',bookstore:'#4a7a58',cafe:'#4a88a8',arcade:'#ff4fa3',station:'#2d5cbf',shrine:'#d0302a',tower:'#4c76a8',mall:'#d86c98',karaoke:'#9a48d8',cinema:'#d89638'};
function drawTownMap(cv,sc,labels){
  const m=MAPS.town,x=cv.getContext('2d');cv.width=m.w*sc;cv.height=m.h*sc;x.imageSmoothingEnabled=false;
  for(let j=0;j<m.h;j++)for(let i=0;i<m.w;i++){x.fillStyle=TCOL[m.tile(i,j)]||'#79c35a';x.fillRect(i*sc,j*sc,sc,sc);}
  m.props.forEach(p=>{if(p.t==='sakura'||p.t==='tree'){x.fillStyle=p.t==='sakura'?'#ffb7cf':'#3a8a3a';x.fillRect(p.x*sc,p.y*sc,sc,sc);}});
  m.buildings.forEach(b=>{x.fillStyle=b.roof||BCOL[b.type];x.fillRect(b.x*sc,b.y*sc,b.w*sc,b.h*sc);x.fillStyle='rgba(0,0,0,0.25)';x.fillRect(b.x*sc,(b.y+b.h)*sc-2,b.w*sc,2);});
  if(labels){x.font='bold '+Math.max(9,sc*0.9)+'px sans-serif';x.textAlign='center';
    m.buildings.forEach(b=>{if(b.id.startsWith('n'))return;const tx=(b.x+b.w/2)*sc,ty=(b.y+b.h/2)*sc+4;x.fillStyle='rgba(0,0,0,0.65)';const w=x.measureText(b.name).width+6;x.fillRect(tx-w/2,ty-10,w,14);x.fillStyle='#fff';x.fillText(b.name,tx,ty);});
    [['Barrio Residencial',16,12],['Campus Instituto',61,17],['Plaza Sakura',36,33],['Distrito Urbano',91,42],['Gran Parque Sakura',17,54],['Playa Hoshikawa',30,74],['Muelles',72,78]].forEach(l=>{x.fillStyle='rgba(0,0,0,0.55)';const w=x.measureText(l[0]).width+6;x.fillRect(l[1]*sc-w/2,l[2]*sc-10,w,14);x.fillStyle='#fff';x.fillText(l[0],l[1]*sc,l[2]*sc);});}
}
