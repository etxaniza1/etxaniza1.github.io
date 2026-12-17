'use strict';
// ===== Sonido chiptune (WebAudio) =====
const Sfx=(()=>{
  let ac=null,master=null,muted=localStorage.getItem('ph_mute')==='1',timer=null;
  function ctx(){
    if(!ac){try{ac=new (window.AudioContext||window.webkitAudioContext)();master=ac.createGain();master.gain.value=0.22;master.connect(ac.destination);}catch(e){ac=null;}}
    if(ac&&ac.state==='suspended')ac.resume();
    return ac;
  }
  function tone(f,d,type,vol,when,slide){
    const a=ctx();if(!a||muted)return;
    const t=a.currentTime+(when||0);
    const o=a.createOscillator(),g=a.createGain();
    o.type=type||'square';o.frequency.setValueAtTime(f,t);
    if(slide)o.frequency.linearRampToValueAtTime(Math.max(30,f+slide),t+d);
    g.gain.setValueAtTime(vol==null?0.25:vol,t);g.gain.exponentialRampToValueAtTime(0.001,t+d);
    o.connect(g);g.connect(master);o.start(t);o.stop(t+d+0.03);
  }
  const mel=[659,784,880,784,659,587,523,0,587,659,784,659,587,523,440,0,523,587,659,784,880,1047,880,784,659,587,659,784,659,0,0,0];
  const bass=[131,110,87,98];
  function startMusic(){
    if(muted||timer)return;const a=ctx();if(!a)return;
    let i=0,next=a.currentTime+0.1;const step=0.21;
    timer=setInterval(()=>{
      while(next<a.currentTime+0.35){
        const w=next-a.currentTime,n=mel[i%mel.length];
        if(n)tone(n,0.17,'square',0.05,w);
        if(i%4===0)tone(bass[Math.floor(i/8)%bass.length],0.38,'triangle',0.13,w);
        if(i%2===1)tone(1800,0.02,'square',0.015,w);
        i++;next+=step;
      }
    },90);
  }
  function stopMusic(){clearInterval(timer);timer=null;}
  return {
    blip(){tone(900,0.025,'square',0.05);},
    voice(f){tone(f*(0.94+Math.random()*0.12),0.035,'square',0.035);},
    select(){tone(660,0.05,'square',0.18);tone(990,0.07,'square',0.18,0.05);},
    coin(){tone(988,0.07,'square',0.2);tone(1319,0.14,'square',0.2,0.07);},
    door(){tone(260,0.14,'triangle',0.35,0,-120);},
    bad(){tone(220,0.25,'sawtooth',0.15,0,-120);},
    good(){[523,659,784,1047].forEach((f,i)=>tone(f,0.1,'square',0.16,i*0.08));},
    heart(){tone(784,0.08,'triangle',0.3);tone(1175,0.16,'triangle',0.3,0.08);},
    hit(){tone(440,0.06,'square',0.2,0,300);},
    unlock(){ctx();startMusic();},
    toggleMute(){muted=!muted;localStorage.setItem('ph_mute',muted?'1':'0');if(muted)stopMusic();else startMusic();return muted;},
    get muted(){return muted;}
  };
})();
