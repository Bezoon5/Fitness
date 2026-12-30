// Turns progress photos into a short film on the phone. Nothing is uploaded.
import {paintLogo,paintStripe} from './brand.js';
const W=1080,H=1920,MAX=24,INK='#0f2a47',SOFT='#2f4a66',RED='#c8420a',TEAL='#12568f',BG='#a8d4e8';
const TYPES=['video/mp4;codecs=avc1.42E01F','video/mp4;codecs=avc1.4D0028','video/mp4','video/webm;codecs=vp9','video/webm'];
const type=()=>typeof MediaRecorder==='undefined'?null:TYPES.find(t=>MediaRecorder.isTypeSupported?.(t));
export const canFilm=()=>!!type()&&!!HTMLCanvasElement.prototype.captureStream;
// Evenly spread, always keeping the first and the last
export const spread=(days,max=MAX)=>days.length<=max?days:Array.from({length:max},(_,i)=>days[Math.round(i*(days.length-1)/(max-1))]);
export const timeline=n=>{const D=Math.max(.3,Math.min(1.1,14/n)),S=[{k:'open',s:1.3}];for(let i=0;i<n;i++)S.push({k:'photo',i,s:D+(i===0||i===n-1?.6:0)});S.push({k:'end',s:2.8});let t=0;S.forEach(x=>{x.t=t;t+=x.s});return{S,total:t}};
async function load(buf){const u=URL.createObjectURL(new Blob([buf],{type:'image/jpeg'})),i=new Image();i.src=u;try{await i.decode()}finally{URL.revokeObjectURL(u)}
 const c=document.createElement('canvas');c.width=900;c.height=1200;const k=Math.max(900/i.width,1200/i.height),w=i.width*k,h=i.height*k;c.getContext('2d').drawImage(i,(900-w)/2,(1200-h)/2,w,h);return c}
// photos: [{d, buf}] in day order. on(progress 0 to 1). signal.off = true stops it. Resolves with a video Blob, or null if stopped.
export async function film(c,photos,on,signal){
 c.width=W;c.height=H;const x=c.getContext('2d'),P=[];for(const p of photos){if(signal.off)return null;P.push({d:p.d,c:await load(p.buf)})}
 await Promise.all(['italic 700','600'].map(f=>document.fonts.load(f+' 90px "Instrument Sans"'))).catch(()=>{});
 const say=(t,px,py,s,w,col,it='',tight)=>{x.font=`${it} ${w} ${s}px "Instrument Sans", sans-serif`;try{x.fontStretch=tight?'extra-condensed':'normal'}catch{}x.fillStyle=col;x.textAlign='center';x.fillText(t,px,py)};
 const {S,total}=timeline(P.length),a=P[0],z=P.at(-1);
 const base=()=>{x.globalAlpha=1;x.fillStyle=BG;x.fillRect(0,0,W,H);};
 const frame=t=>{const i=Math.max(0,S.findLastIndex(s=>s.t<=t)),s=S[i],q=t-s.t;base();
  if(s.k==='open'){paintStripe(x,830,250,W);paintLogo(x,W/2,830,860,'#fff');say(`Day ${a.d} to day ${z.d}`,W/2,1090,60,600,SOFT);return}
  if(s.k==='end'){paintStripe(x,220,180,W);paintLogo(x,W/2,220,620,'#fff');[[a,40],[z,550]].forEach(([p,px])=>{x.drawImage(p.c,px,480,490,653);say(`Day ${p.d}`,px+245,1240,76,700,p===z?RED:INK,'italic',1)});const n=z.d-a.d;say(`${n} day${n===1?'':'s'} apart`,W/2,1440,60,600,SOFT);return}
  const p=P[s.i],b=P[s.i-1],f=b?Math.min(1,q/.18):1;if(f<1)x.drawImage(b.c,0,230,W,1440);x.globalAlpha=f;x.drawImage(p.c,0,230,W,1440);x.globalAlpha=1;
  paintStripe(x,115,150,W);paintLogo(x,W/2,115,520,'#fff');say(`Day ${p.d}`,W/2,1800,120,700,RED,'italic',1);x.fillStyle='#e4f1f7';x.fillRect(80,1850,W-160,14);x.fillStyle=TEAL;x.fillRect(80,1850,(W-160)*p.d/76,14)};
 frame(0);const st=c.captureStream(30),ty=type(),r=new MediaRecorder(st,{mimeType:ty,videoBitsPerSecond:8e6}),bits=[];r.ondataavailable=e=>{if(e.data.size)bits.push(e.data)};
 const done=new Promise((ok,no)=>{r.onstop=ok;r.onerror=e=>no(e.error||new Error('record'))});
 const vis=()=>{if(document.visibilityState==='hidden')signal.off='hidden'};document.addEventListener('visibilitychange',vis);
 try{r.start(500);let t0;await new Promise(ok=>{const go=n=>{t0??=n;const t=(n-t0)/1000;if(signal.off)return ok();frame(Math.min(t,total-.01));on(Math.min(1,t/total));t<total+.15?requestAnimationFrame(go):ok()};requestAnimationFrame(go);
   // Animation frames stop when the app is in the background, so check separately
   const w=setInterval(()=>{if(signal.off){clearInterval(w);ok()}else if(r.state==='inactive')clearInterval(w)},300)});
  if(r.state!=='inactive')r.stop();await done}
 finally{document.removeEventListener('visibilitychange',vis);st.getTracks().forEach(t=>t.stop())}
 return signal.off?null:new Blob(bits,{type:ty.split(';')[0]})}
