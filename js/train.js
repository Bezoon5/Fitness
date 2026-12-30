// Weights HIIT, runs, the training week and targets. No DOM, so testable in Node.
const it=(n,secs)=>({n,q:'',secs});
// Every session is six moves. The short one uses the first four, so those cover legs, push, pull and heart rate
export const SESS=[
 {id:'hi-press',name:'Press and Squat',moves:['Goblet Squats','Dumbbell Bench Press','Bent-Over Rows','Dumbbell Swings','Shoulder Press','Mountain Climbers']},
 {id:'hi-pull',name:'Pull and Hinge',moves:['Romanian Deadlifts','One-Arm Rows, left','One-Arm Rows, right','Thrusters','Bench Dips','High Knees']},
 {id:'hi-full',name:'Full Throttle',moves:['Thrusters','Renegade Rows','Reverse Lunges','Push Ups','Dumbbell High Pulls','Plank Shoulder Taps']},
 {id:'hi-arms',name:'Arms and Engine',moves:['Step-Ups','Push Press','Hammer Curls','Dumbbell Swings','Tricep Extensions','Fast Punches']}];
export const LV=[[30,30],[35,25],[40,20],[45,15]];
export const WARMS={items:[it('Standing Marches',30),it('Arm Circles',30),it('Hip Circles',30),it('Half Squats',30),it('Step Jacks',30)]};
export const COOLS={name:'Cool-down',mode:'interval',items:[it('Slow Walk on the Spot',30),it('Thigh Stretch, left',20),it('Thigh Stretch, right',20),it('Hamstring Stretch, left',20),it('Hamstring Stretch, right',20),it('Chest Stretch',20)]};
export const session=(id,lv=1,short=false)=>{const s=SESS.find(x=>x.id===id)||SESS[0],[work,rest]=LV[Math.min(LV.length,Math.max(1,lv))-1];return{id:s.id,name:s.name,mode:'interval',work,rest,rounds:2,roundRest:short?rest:60,short,items:(short?s.moves.slice(0,4):s.moves).map(n=>({n})),summary:`${short?4:6} moves, 2 rounds, ${work} seconds on and ${rest} off`}};
// Whole session in minutes, with the short warm-up and cool-down
export const mins=w=>{const n=w.items.length*w.rounds,t=n*w.work+(n-w.rounds)*w.rest+(w.rounds-1)*w.roundRest+10+(w.short?60:WARMS.items.length*30+130);return Math.round(t/60)};
export const warmFor=w=>w.short?{items:[it('Standing Marches',20),it('Arm Circles',20),it('Half Squats',20)]}:WARMS;
// Work gets longer first, then the dumbbells get heavier. e: 1 easy, 2 about right, 3 tough
export function progress(h,e,max=16){const x={...h,n:(h.n||0)+1};let say='';const up=()=>{x.ok=0;x.bad=0;if(x.lv<3){x.lv++;say=`Next time: ${LV[x.lv-1][0]} seconds on, ${LV[x.lv-1][1]} off.`}else if(x.kg+2<=max){x.kg+=2;x.lv=1;say=`Next time: go up to ${x.kg}kg, with ${LV[0][0]} seconds on and off.`}else if(x.lv<4){x.lv=4;say='Next time: 45 seconds on, 15 off. That’s the top level.'}else say='You’re at the top. Slow each lift down to make it harder.'};
 if(e===1)up();else if(e===2){x.bad=0;x.ok=(x.ok||0)+1;if(x.ok>=2)up();else say='Same again next time, then it steps up.'}else if(e===3){x.ok=0;x.bad=(x.bad||0)+1;if(x.bad>=2){x.bad=0;if(x.lv>1)x.lv--;else if(x.kg>2)x.kg-=2;say='Next time is a notch easier, so you can do it well.'}else say='Tough is fine. Same again next time.'}return{h:x,say}}
// ---- The week. w weights, c challenge, r run, x rest. Keys are weekdays, Sunday is 0
export const WEEK={1:'w',3:'c',5:'w',0:'r'},TYPE={w:'Weights HIIT',c:'Challenge',r:'Run',x:'Rest'};
export const typeOf=(tp,date)=>tp[date.getDay()]||'x';
export function weekNote(tp){const hard=[1,2,3,4,5,6,0].map(d=>tp[d]==='w'||tp[d]==='c'),n=hard.filter(Boolean).length;if(n>3)return'That’s a lot of hard days. Two or three a week works best, because you get fitter while you recover.';if(hard.some((x,i)=>x&&hard[(i+1)%7]))return'Two hard days in a row. A day between them helps you recover and work harder.';if(!Object.values(tp).includes('w'))return'No weights this week. Two sessions a week is what the NHS suggests for strength.';return''}
// ---- Runs. tr: {date: {run: {min, km, e}}}
const day=k=>{const[y,m,d]=k.split('-').map(Number);return new Date(y,m-1,d)};
export const runs=tr=>Object.keys(tr||{}).filter(k=>tr[k].run?.min).sort().map(k=>({k,...tr[k].run}));
export const longest=(tr,now=new Date(),days=30)=>Math.max(0,...runs(tr).filter(r=>{const a=(now-day(r.k))/864e5;return a>=0&&a<days+1}).map(r=>r.min));
// At most 10% on the longest run of the last 30 days, an easier one after three rises, and no rise after a tough one
export function nextRun(tr,base=20,to=60,now=new Date()){const L=runs(tr).filter(r=>day(r.k)<=now),big=longest(tr,now);if(!big)return{min:Math.min(base,to),why:L.length?'You’ve had a while off, so start gently.':'Your starting point. Keep it easy enough to talk.'};
 const z=L.slice(-4),rise=z.length===4&&z[1].min>z[0].min&&z[2].min>z[1].min&&z[3].min>z[2].min;if(rise)return{min:Math.round(big*.75),easy:true,why:'An easier week, after three longer runs in a row.'};if(L.at(-1).e===3)return{min:Math.min(big,Math.max(10,L.at(-1).min)),why:'Same length again, because the last one was tough.'};
 if(big>=to)return{min:to,why:'You’re at your target. Hold it here, or raise it.'};return{min:Math.min(to,Math.max(big+1,Math.floor(big*1.1))),why:`Your longest in the last 30 days is ${big} minutes. This adds no more than ${big<10?'a minute':'10%'}.`}}
export const pace=r=>r.km?`${Math.floor(r.min/r.km)}:${String(Math.round(r.min/r.km%1*60)%60).padStart(2,'0')} a km`:'';
// ---- Target. a: {k, from, to, start, end}
export const AIMS={run:['Run without stopping','minutes',1],push:['Push ups in one go','push ups',1],kg:['Weight','kg',-1],cm:['Waist','cm',-1]};
export function aimState(a,now,at=new Date()){const s=day(a.start),e=day(a.end),T=Math.max(1,(e-s)/864e5),t=Math.min(T,Math.max(0,(at-s)/864e5)),span=a.to-a.from,line=x=>a.from+span*Math.min(1,x/T),done=span===0?1:(now-a.from)/span,want=line(t),r=v=>a.k==='kg'||a.k==='cm'?Math.round(v*10)/10:Math.round(v);
 return{p:Math.max(0,Math.min(1,done)),hit:done>=1,on:(now-want)*Math.sign(span||1)>=-Math.abs(span)*.05,next:r(line(t+7)),left:Math.max(0,Math.ceil((T-t)/7))}}
