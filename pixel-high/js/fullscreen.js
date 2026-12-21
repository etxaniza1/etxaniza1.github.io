// Double-tap → fullscreen + landscape lock
(function(){
  const d=document,de=d.documentElement;
  function isFS(){return !!(d.fullscreenElement||d.webkitFullscreenElement);}
  async function goFS(){
    try{ if(!isFS()){ if(de.requestFullscreen) await de.requestFullscreen({navigationUI:'hide'}); else if(de.webkitRequestFullscreen) de.webkitRequestFullscreen(); } }catch(e){}
    try{ if(screen.orientation&&screen.orientation.lock) await screen.orientation.lock('landscape'); }catch(e){}
    upd();
  }
  window.PH_goFullscreen=goFS;
  function upd(){const h=d.getElementById('fsHint');if(h)h.style.display=isFS()?'none':'';}
  function blocked(t){return t&&t.closest&&t.closest('button,input,select,textarea,a,#touch,#dialog,.panel,#minimap');}
  function titleOpen(){return !!d.querySelector('.title');}
  let lt=0,lx=0,ly=0;
  d.addEventListener('pointerup',e=>{
    if(e.pointerType==='mouse')return;
    if(isFS()||blocked(e.target)){lt=0;return;}
    const now=performance.now();
    if(now-lt<400&&Math.hypot(e.clientX-lx,e.clientY-ly)<48){lt=0;goFS();}
    else{lt=now;lx=e.clientX;ly=e.clientY;}
  },{passive:true});
  d.addEventListener('dblclick',e=>{if(!isFS()&&!blocked(e.target)&&titleOpen())goFS();});
  ['fullscreenchange','webkitfullscreenchange'].forEach(ev=>d.addEventListener(ev,()=>{upd();setTimeout(()=>dispatchEvent(new Event('resize')),60);}));
  addEventListener('orientationchange',()=>setTimeout(()=>dispatchEvent(new Event('resize')),200));
  new MutationObserver(upd).observe(d.body,{childList:true,subtree:true});
})();
