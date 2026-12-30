import {I,esc} from './ui.js';
let ac;const beep=(f=880,ms=90)=>{try{const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime;o.frequency.value=f;g.gain.setValueAtTime(.25,t);g.gain.exponentialRampToValueAtTime(.001,t+ms/1000);o.connect(g).connect(ac.destination);o.start();o.stop(t+ms/1000)}catch{}};
const KEY='redline-camera',pref=()=>{try{return JSON.parse(localStorage.getItem(KEY))||{}}catch{return{}}};
export const canCamera=()=>!!navigator.mediaDevices?.getUserMedia;
// Full-screen camera. ghost: object URL of an earlier photo to line up with. Resolves with JPEG bytes, or null if closed.
// Throws if the camera can't be opened, so the caller can fall back to the phone's own camera.
export async function camera(title,ghost){
 const root=document.getElementById('player-root'),p={face:'user',wait:10,ghost:true,...pref()};let stream,timer,alive=true;
 try{ac||=new(window.AudioContext||window.webkitAudioContext)();ac.resume()}catch{}
 const stopCam=()=>stream?.getTracks().forEach(t=>t.stop()),keep=()=>{try{localStorage.setItem(KEY,JSON.stringify(p))}catch{}};
 const open=async()=>{stopCam();stream=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:p.face,width:{ideal:1920},height:{ideal:1440}}})};
 await open();
 return new Promise((done,fail)=>{
  const end=v=>{alive=false;clearInterval(timer);stopCam();document.removeEventListener('visibilitychange',vis);root.innerHTML='';done(v)};
  const vis=()=>{if(document.visibilityState==='hidden'){clearInterval(timer);timer=null;stopCam()}else if(alive&&root.querySelector('video'))live()};document.addEventListener('visibilitychange',vis);
  const live=async()=>{try{if(!stream?.active)await open()}catch(e){alive=false;document.removeEventListener('visibilitychange',vis);root.innerHTML='';return fail(e)}if(!alive)return stopCam();draw()};
  function draw(){const mir=p.face==='user'?'mir':'';
   root.innerHTML=`<div class="cam" role="dialog" aria-modal="true" aria-label="Take a photo"><div class="top"><button class="icon" data-a="x" aria-label="Close camera">${I.x}</button><b>${esc(title)}</b><button class="icon" data-a="f" aria-label="Switch camera">${I.flip}</button></div>
   <div class="view ${mir}"><video playsinline muted autoplay></video>${ghost&&p.ghost?`<img class="ghost" alt="" src="${ghost}">`:''}<div class="count" aria-live="assertive"></div></div>
   <div class="opts"><button data-a="t">${p.wait?`Timer ${p.wait}s`:'Timer off'}</button>${ghost?`<button data-a="g" aria-pressed="${p.ghost}">Last photo ${p.ghost?'on':'off'}</button>`:''}</div>
   <button class="shutter" data-a="s" aria-label="Take photo"><i></i></button></div>`;
   const q=a=>root.querySelector(`[data-a=${a}]`),v=root.querySelector('video'),n=root.querySelector('.count');v.srcObject=stream;v.play().catch(()=>{});
   const idle=()=>{clearInterval(timer);timer=null;n.textContent='';q('s').classList.remove('on');q('s').setAttribute('aria-label','Take photo')};
   q('x').onclick=()=>end(null);q('f').onclick=async()=>{idle();p.face=p.face==='user'?'environment':'user';keep();stopCam();live()};
   q('t').onclick=()=>{idle();p.wait={0:3,3:10,10:0}[p.wait];keep();q('t').textContent=p.wait?`Timer ${p.wait}s`:'Timer off'};if(q('g'))q('g').onclick=()=>{idle();p.ghost=!p.ghost;keep();draw()};
   q('s').onclick=()=>{if(timer)return idle();if(!p.wait)return snap(v);let k=p.wait;n.textContent=k;beep();q('s').classList.add('on');q('s').setAttribute('aria-label','Cancel timer');timer=setInterval(()=>{k--;if(k>0){n.textContent=k;beep(k<=3?1175:880)}else{idle();snap(v)}},1000)}}
  function snap(v){const vw=v.videoWidth,vh=v.videoHeight;if(!vw)return;beep(1568,220);
   const w=Math.min(vw,vh*.75),h=w/.75,c=document.createElement('canvas'),s=Math.min(1,1400/h);c.width=Math.round(w*s);c.height=Math.round(h*s);c.getContext('2d').drawImage(v,(vw-w)/2,(vh-h)/2,w,h,0,0,c.width,c.height);
   c.toBlob(b=>{const u=URL.createObjectURL(b);stopCam();
    root.innerHTML=`<div class="cam" role="dialog" aria-modal="true" aria-label="Check your photo"><div class="top"><span class="icon"></span><b>Happy with it?</b><span class="icon"></span></div><div class="view"><img alt="The photo you just took" src="${u}"></div><div class="btns"><button class="btn alt" data-a="r">Retake</button><button class="btn" data-a="k">Use photo</button></div></div>`;
    root.querySelector('[data-a=r]').onclick=()=>{URL.revokeObjectURL(u);live()};root.querySelector('[data-a=k]').onclick=async()=>{const d=await b.arrayBuffer();URL.revokeObjectURL(u);end(d)}},'image/jpeg',.88)}
  draw()})}
