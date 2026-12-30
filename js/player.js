import {MOVES} from './moves.js';
import {I,esc} from './ui.js';
// Turn a workout into steps. secs = countdown, otherwise the person taps to move on.
export function build(w){
 const out=[];
 if(w.mode==='emom'){for(let i=0;i<w.minutes;i++){const s=w.sets[i%w.sets.length];out.push({n:s.name,q:s.items.map(x=>`${x.n}, ${x.q}`),secs:60,of:`Minute ${i+1} of ${w.minutes}`,cue:'Finish the set, then rest until the minute is up.'})}return out}
 for(let r=1;r<=(w.rounds||1);r++){const of=w.rounds>1?`Round ${r} of ${w.rounds}`:'';
  w.items.forEach((x,i)=>{const last=r===(w.rounds||1)&&i===w.items.length-1;
   const m=/^(\d+) seconds$/i.exec(x.q||'');
   out.push({n:x.n,q:x.q?[x.q]:[],secs:x.secs||w.work||(m?+m[1]:0),of,cue:MOVES[x.n]||''});
   const rest=i===w.items.length-1?(w.roundRest??w.rest):w.rest;
   if(rest&&!last)out.push({n:'Rest',rest:true,q:[],secs:rest,of,cue:''})})}
 out.forEach((s,i)=>{if(s.rest)s.cue='Next: '+out[i+1].n});return out}
const fmt=s=>`${Math.floor(s/60)}:${String(Math.floor(s%60)).padStart(2,'0')}`;
let ac;const beep=(f=880,ms=110)=>{try{const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=f;g.gain.setValueAtTime(.25,ac.currentTime);g.gain.exponentialRampToValueAtTime(.001,ac.currentTime+ms/1000);o.connect(g).connect(ac.destination);o.start();o.stop(ac.currentTime+ms/1000)}catch{}};
export function play(w,onDone,o={}){
 const root=document.getElementById('player-root'),ready=(l,s=10)=>({n:l,rest:true,q:[],secs:s,of:'',cue:'Next: '}),steps=[...(o.warm?[ready('Warm-up first',5),...build(o.warm).map(x=>({...x,warm:true,of:'Warm-up'}))]:[]),ready('Get ready'),...build(w)];steps.forEach((x,k)=>{if(x.cue==='Next: ')x.cue+=steps[k+1].n});const main=steps.findIndex(x=>x.n==='Get ready');
 let i=0,left=steps[0].secs*1000,last=performance.now(),run=true,total=0,said=-1,voice=localStorage.getItem('redline-voice')!=='off',lock,raf,ended=false,skipped=false;
 try{ac||=new(window.AudioContext||window.webkitAudioContext)();ac.resume()}catch{}
 const wake=async()=>{try{lock=await navigator.wakeLock?.request('screen')}catch{}};wake();
 const vis=()=>{if(document.visibilityState==='visible')wake()};document.addEventListener('visibilitychange',vis);
 const say=t=>{if(!voice||!('speechSynthesis'in window))return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.lang='en-GB';speechSynthesis.speak(u)};
 const go=n=>{if(n<0)return;if(n>=steps.length)return finish();i=n;left=steps[i].secs*1000;said=-1;const s=steps[i];say(s.rest?s.n+'. '+s.cue:s.n+'. '+s.q.join('. '));draw()};
 const stop=()=>{ended=true;cancelAnimationFrame(raf);document.removeEventListener('visibilitychange',vis);lock?.release?.();if('speechSynthesis'in window)speechSynthesis.cancel()};
 const close=()=>{stop();root.innerHTML='';document.getElementById('view').focus()};
 function finish(){stop();const t=Math.round(total/1000);say(o.cool?'All done':'Workout complete');let eff=0;
  const rec=o.timed&&!skipped&&o.best&&t>=60&&t<o.best;
  root.innerHTML=`<div class="player rest" role="dialog" aria-modal="true" aria-label="${esc(w.name)} done"><div class="mid"><h2>${o.cool?'Nicely done':esc(w.name)+' done'}</h2>${o.cool||!o.quip?'':`<p class="q">${esc(o.quip)}</p>`}${o.cool?'':skipped?`<p class="q">${capped?'20 minutes, done.':o.kind==='hi'?'':'No time saved, because you skipped part of it.'}</p>`:`<div class="clock">${fmt(t)}</div>`}
  ${rec?`<p class="q">Your best yet, by ${o.best-t} second${o.best-t===1?'':'s'}</p>`:o.timed&&!skipped&&o.best?`<p class="q">Your best is ${fmt(o.best)}</p>`:''}
  ${o.cool?'':`<p class="cue">How hard was that?</p><div class="eff" role="radiogroup" aria-label="How hard was it">${['Easy','About right','Tough'].map((l,k)=>`<button role="radio" aria-checked="false" data-e="${k+1}">${l}</button>`).join('')}</div>${o.kind==='abs'?'':'<p class="cue">Have your post-workout shake within 30 minutes.</p>'}`}</div>
  <div class="ctl" style="flex-direction:column"><button class="btn" data-a="ok">${o.cool?'Finish':'Save and cool down'}</button>${o.cool?'':'<button class="plain" data-a="only">Save without cooling down</button>'}</div></div>`;
  root.querySelectorAll('[data-e]').forEach(b=>b.onclick=()=>{eff=+b.dataset.e;root.querySelectorAll('[data-e]').forEach(x=>x.setAttribute('aria-checked',x===b))});
  const done=c=>{root.innerHTML='';onDone(skipped?0:t,eff,c)};root.querySelector('[data-a=ok]').onclick=()=>done(!o.cool);const n=root.querySelector('[data-a=only]');if(n)n.onclick=()=>done(false);root.querySelector('[data-a=ok]').focus()}
 function draw(){const s=steps[i],k=steps.length>60?0:1,nx=steps.slice(i+1).find(x=>!x.rest),nxt=nx&&nx.n+(nx.q.length===1?', '+nx.q[0]:'');
  root.innerHTML=`<div class="player ${s.rest?'rest':''}" role="dialog" aria-modal="true" aria-label="${esc(w.name)}"><div class="top"><button class="icon" data-a="x" aria-label="End workout">${I.x}</button><b>${esc(s.of||w.name)}</b><button class="icon" data-a="v" aria-label="${voice?'Turn voice off':'Turn voice on'}">${voice?I.vol:I.mute}</button></div>
  ${k?`<div class="prog" aria-hidden="true">${steps.slice(1).map((_,j)=>`<i class="${j<i-1||(j===i-1)?'d':''}"></i>`).join('')}</div>`:''}
  <div class="mid"><h2>${esc(s.n)}</h2>${s.q.map(q=>`<div class="q">${esc(q)}</div>`).join('')}<div class="clock" aria-live="off"></div><p class="cue">${esc(s.cue)}</p>${!s.rest&&nxt?`<p class="then">Then ${esc(nxt)}</p>`:''}${o.timed&&o.best&&!s.rest&&!s.warm?`<p class="cue"><b>Beat ${fmt(o.best)}</b></p>`:''}</div>${s.warm||s.n==='Warm-up first'?'<button class="plain" data-a="sw">Skip the warm-up</button>':''}
  <div class="ctl"><button class="icon" data-a="b" aria-label="Previous">${I.back}</button><button class="btn" data-a="p"></button><button class="icon" data-a="n" aria-label="Skip">${I.fwd}</button></div></div>`;
  root.querySelector('[data-a=x]').onclick=()=>{const was=run;run=false;if(confirm('End this workout without saving it?'))close();else{run=was;label()}};
  root.querySelector('[data-a=v]').onclick=()=>{voice=!voice;localStorage.setItem('redline-voice',voice?'on':'off');if(!voice)speechSynthesis?.cancel();draw()};
  const sk=root.querySelector('[data-a=sw]');if(sk)sk.onclick=()=>go(main);
  root.querySelector('[data-a=b]').onclick=()=>go(i-1);root.querySelector('[data-a=n]').onclick=()=>{if(!steps[i].rest&&!steps[i].warm)skipped=true;go(i+1)};
  root.querySelector('[data-a=p]').onclick=()=>{if(!s.secs&&run)return go(i+1);run=!run;last=performance.now();label()};label();paint()}
 const label=()=>{const b=root.querySelector('[data-a=p]');if(b)b.textContent=!run?'Resume':steps[i].secs?'Pause':i===steps.length-1?'Finish':'Done, next'};
 const paint=()=>{const c=root.querySelector('.clock');if(c)c.textContent=steps[i].secs?(steps[i].secs>99?fmt(Math.ceil(left/1000)):Math.ceil(left/1000)):fmt(total/1000)};
 // Past the day's limit, offer a clean stop
 let capped=false;const limit=()=>{capped=true;run=false;beep(1320,350);say('That’s your twenty minutes.');const b=document.createElement('div');b.className='cap';b.innerHTML='<p>That’s your 20 minutes. Good work.</p><button class="btn" data-a="cs">Finish here</button><button class="plain" data-a="cc">Carry on</button>';root.querySelector('.player').append(b);b.querySelector('[data-a=cs]').onclick=()=>{skipped=true;finish()};b.querySelector('[data-a=cc]').onclick=()=>{b.remove();run=true;last=performance.now();label()}};
 function tick(){if(ended)return;const now=performance.now();let dt=now-last;last=now;
  if(run){if(i>main)total+=dt;if(o.cap&&!capped&&total>=o.cap*1000){limit();raf=requestAnimationFrame(tick);return}if(steps[i].secs){left-=dt;const s=Math.ceil(left/1000);if(s<=3&&s>0&&s!==said){said=s;beep()}
   if(left<=0){beep(1320,350);const o=-left;go(i+1);if(!ended)left-=steps[i].secs?Math.min(o,left-1):0}}paint()}
  if(!ended)raf=requestAnimationFrame(tick)}
 draw();say('Get ready. '+steps[0].cue);tick()}
