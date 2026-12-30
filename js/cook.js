import {I,esc} from './ui.js';import {timers} from './coach.js';
const fmt=s=>s>=3600?`${Math.floor(s/3600)}:${String(Math.floor(s%3600/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`:`${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`;
let ac;const ding=()=>{try{[0,.35,.7].forEach(d=>{const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+d;o.frequency.value=988;g.gain.setValueAtTime(.3,t);g.gain.exponentialRampToValueAtTime(.001,t+.3);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+.3)})}catch{}};
// One step at a time, screen awake, with timers that keep running as you move between steps.
export function cook(r){
 const root=document.getElementById('player-root');let i=-1,run=[],lock,ended=false;
 try{ac||=new(window.AudioContext||window.webkitAudioContext)();ac.resume()}catch{}
 const wake=async()=>{try{lock=await navigator.wakeLock?.request('screen')}catch{}},vis=()=>{if(document.visibilityState==='visible')wake()};wake();document.addEventListener('visibilitychange',vis);
 const close=()=>{ended=true;clearInterval(iv);document.removeEventListener('visibilitychange',vis);lock?.release?.();root.innerHTML='';document.getElementById('view').focus()};
 const strip=()=>{const el=root.querySelector('.running');if(!el)return;el.innerHTML=run.map((t,k)=>{const s=Math.ceil((t.end-Date.now())/1000);return`<button data-k="${k}" class="${s<=0?'up':''}" aria-label="Clear timer"><b>${s>0?fmt(s):'Done'}</b><span>${esc(t.label)}, step ${t.step}</span></button>`}).join('');el.querySelectorAll('button').forEach(b=>b.onclick=()=>{const t=run[+b.dataset.k];if(t.end<=Date.now()||confirm('Stop this timer?')){run.splice(+b.dataset.k,1);strip()}})};
 const iv=setInterval(()=>{if(ended)return;let hit=false;run.forEach(t=>{if(!t.rung&&t.end<=Date.now()){t.rung=hit=true}else if(t.rung&&Date.now()-t.end<20000&&Math.floor((Date.now()-t.end)/1000)%4===0)hit=true});if(hit){ding();navigator.vibrate?.(300)}strip()},1000);
 function draw(){const n=r.steps.length,s=r.steps[i],list=i<0;
  root.innerHTML=`<div class="cook" role="dialog" aria-modal="true" aria-label="Cooking ${esc(r.title)}"><div class="top"><button class="icon" data-a="x" aria-label="Stop cooking">${I.x}</button><b>${list?'Get everything out':`Step ${i+1} of ${n}`}</b>${list?'<span class="icon"></span>':`<button class="undo" data-a="l">List</button>`}</div>
  <div class="running" role="status"></div><div class="mid">${list?`<h2>${esc(r.title)}</h2><ul class="ingr">${r.ingredients.map(x=>x.h?`<li class="h">${esc(x.h)}</li>`:`<li>${esc(x.t)}</li>`).join('')}</ul>`:`<p class="big">${esc(s)}</p><div class="chipsw">${timers(s).map((t,k)=>`<button class="btn alt" data-t="${k}">Start ${esc(t.label)}</button>`).join('')}</div>${i===n-1&&r.tip?`<div class="note">${esc(r.tip)}</div>`:''}`}</div>
  <div class="ctl"><button class="btn alt" data-a="b" ${list?'disabled':''}>Back</button><button class="btn" data-a="n">${list?'Start cooking':i===n-1?'Finish':'Next'}</button></div></div>`;
  root.querySelector('[data-a=x]').onclick=()=>{if(!run.some(t=>t.end>Date.now())||confirm('Stop cooking? Your timers will stop too.'))close()};
  const l=root.querySelector('[data-a=l]');if(l)l.onclick=()=>{i=-1;draw()};
  root.querySelector('[data-a=b]').onclick=()=>{i--;draw()};root.querySelector('[data-a=n]').onclick=()=>{if(i===n-1){if(!run.some(t=>t.end>Date.now())||confirm('A timer is still running. Finish anyway?'))close();return}i++;draw()};
  root.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>{const t=timers(s)[+b.dataset.t];run.push({end:Date.now()+t.secs*1000,label:t.label,step:i+1});strip()});strip();root.querySelector('[data-a=n]').focus({preventScroll:true})}
 draw()}
