// Weights HIIT, runs, the training week and targets. No DOM, so testable in Node.
const it=(n,secs)=>({n,q:'',secs});
// Every session is six moves. The short one uses the first four, so those cover legs, push, pull and heart rate
export const SESS=[
 {id:'hi-press',name:'Press Power',moves:['Goblet Squats','Dumbbell Bench Press','Bent-Over Rows','Dumbbell Swings','Shoulder Press','Mountain Climbers']},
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
export const WEEK={2:'g',4:'w',6:'w',0:'r'},OLDWEEK={1:'w',3:'c',5:'w',0:'r'},TYPE={w:'Weights HIIT',c:'Challenge',r:'Run',s:'Speed run',g:'Sport',x:'Rest'};
export const typeOf=(tp,date)=>tp[date.getDay()]||'x';
// name: calories a minute for each kg, from standard activity tables
export const SPORTS={'Football':7,'Five-a-side':8,'Tennis':7.3,'Badminton':5.5,'Basketball':6.5,'Swimming':6,'Cycling':7,'Golf':4.8,'Rugby':8.3,'Cricket':4.8,'Squash':7.3,'Boxing':7.8,'Yoga':2.5,'Walking':3.8,'Hiking':6};
export const burn=(n,min,kg)=>Math.round((SPORTS[n]||5)*kg*min/60/10)*10;
// Minutes for an everyday walk, at about 4.8km an hour
export const walkMins=km=>Math.round(km*12.5);
export function weekNote(tp,sport='Football'){const gh=(SPORTS[sport]||5)>=5.5;const hard=[1,2,3,4,5,6,0].map(d=>tp[d]==='w'||tp[d]==='c'||tp[d]==='s'||tp[d]==='g'&&gh),n=hard.filter(Boolean).length;if(n>3)return'That’s a lot of hard days. Two or three a week works best, because you get fitter while you recover.';if(hard.some((x,i)=>x&&hard[(i+1)%7]))return'Two hard days in a row. A day between them helps you recover and work harder.';if(!Object.values(tp).includes('w'))return'No weights this week. The NHS suggests strength work twice a week.';return''}
// ---- Runs. tr: {date: {run: {min, km, e}}}
const day=k=>{const[y,m,d]=k.split('-').map(Number);return new Date(y,m-1,d)};
export const runs=tr=>Object.keys(tr||{}).filter(k=>tr[k].run?.min).sort().map(k=>({k,...tr[k].run}));
export const longest=(tr,now=new Date(),days=30)=>Math.max(0,...runs(tr).filter(r=>{const a=(now-day(r.k))/864e5;return a>=0&&a<days+1}).map(r=>r.min));
// Paces, in minutes a km, worked out from a 10km time
export const at=(t10,km)=>t10*Math.pow(km/10,1.06);// the usual race-time formula
export const paces=(t10,goal)=>{const r=t10/10;return{easy:[r+.9,r+1.5],race:r,goal:goal/10,five:at(t10,5)/5,fast:at(t10,5)/5-.2}};
export const say=p=>{const s=Math.round(p*60);return`${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`};
export const est10=r=>r.km>=4.8&&r.min?r.min*Math.pow(10/r.km,1.06):0;
// ---- Eight weeks to a faster 5km: one fast run and one easy run a week.
// p: {start: a Monday, f: fast day, e: easy day, base: tested 5km, to: goal, own: goal typed by hand, end: last test}
// f: [repeats, seconds fast, seconds jogging, minutes a km added to goal pace]. e: easy km. st: km of it a bit quicker, at the end
export const K5=[{t:'Find your starting point',f:0,e:6},{t:'Short and quick',f:[6,120,90,-.15],e:7},{t:'Stretch it out',f:[5,180,120,0],e:8,st:2},{t:'Lighter week',f:[8,60,60,-.15],e:6},{t:'Hold the pace',f:[4,240,120,0],e:8},{t:'The big week',f:[5,240,120,0],e:8,st:3},{t:'Long and strong',f:[3,360,180,.07],e:6},{t:'Test week',f:[5,60,90,0],e:0}];
export const k5Week=(p,date)=>p?Math.floor(Math.round((new Date(date.getFullYear(),date.getMonth(),date.getDate())-day(p.start))/864e5)/7)+1:0;
const live=k=>k>=1&&k<=8,ix=d=>(d+6)%7;
// Studies of recreational runners tend to find 2 to 3% in this sort of time
export const k5Goal=b=>Math.round(b*.97*12)/12;
// What a date asks for, with the 5km plan laid over the usual week. Two easy days before the last test
export function typeAt(S,date){const b=typeOf(S.tp,date),p=S.k5,k=k5Week(p,date),w=date.getDay();if(!live(k))return b;if(w===p.f||w===p.e)return'r';if(b==='r'||b==='s')return'x';const g=ix(p.e)-ix(w);return k===8&&(b==='w'||b==='c')&&g>0&&g<=2?'x':b}
export const k5Tp=(tp,p)=>{const o={};for(const d in tp)if(tp[d]!=='r'&&tp[d]!=='s')o[d]=tp[d];o[p.f]='s';o[p.e]='r';return o};
const mn=s=>s===60?'1 minute':s%60?`${s} seconds`:`${s/60} minutes`;
// o: {t10, tr, recent, tough}. tough: the last fast run was hard, so do one repeat fewer
export function k5Run(p,k,fast,o,now=new Date()){const P=paces(o.t10,o.t10),mid=(P.easy[0]+P.easy[1])/2,E=`${say(P.easy[0])} to ${say(P.easy[1])} a km`,W=K5[k-1],b=p.base||at(o.t10,5),to=p.to||k5Goal(b),x=fast?W.f:W.e;
 if(!x){const q=(k===8?to:b)/5;return{kind:'test',wk:k,name:'5km test',km:5,why:k===8?'This is what you’ve been training for.':'Sets every pace in the plan, so give it a proper go.',parts:[{km:5,p:q,t:'Fast but even',s:`about ${say(q)} a km`}],min:Math.round(q*5)}}
 if(fast){const n=Math.max(3,x[0]-(o.tough?1:0)),pc=to/5+x[3],T0=600+300+n*x[1]+(n-1)*x[2];return{kind:'fast',wk:k,reps:n,on:x[1],off:x[2],pace:pc,tough:!!o.tough&&n<x[0],name:`${n} × ${mn(x[1])} fast`,min:Math.round(T0/60),km:Math.round((900/60/mid+n*x[1]/60/pc+(n-1)*x[2]/60/(mid+1))*2)/2,why:k===8?'Short and sharp, to wake your legs up for the test.':x[1]<=120?'Quick legs without wearing you out.':x[1]>=360?'Long efforts, so 5km pace starts to feel normal.':'Time at your goal pace is what makes it stick.',say:`About ${say(pc)} a km, jogging ${mn(x[2])} in between.`,parts:[]}}
 const cap=runCap(o.tr,o.recent,mid,now),km=Math.max(3,Math.floor(Math.min(x,cap)*2+.001)/2),st=W.st&&km>=W.st+3?W.st:0,sp=b/5+.3;
 return{kind:'easy',wk:k,name:st?'Easy run, strong finish':'Easy run',km,limited:km<x,why:st?'Mostly easy, then finish a bit quicker, but not flat out.':'Slow enough to chat. This is what lets you go fast on the fast day.',parts:[{km:km-st,p:mid,t:'Easy',s:E},...(st?[{km:st,p:sp,t:'Steady',s:`about ${say(sp)} a km`}]:[])],min:Math.round((km-st)*mid+st*sp)}}
export const k5Session=r=>({id:'k5',name:r.name,mode:'interval',items:[{n:'Jog',q:'',secs:600},...Array.from({length:r.reps},(_,i)=>[{n:'Run fast',q:`${i+1} of ${r.reps}, about ${say(r.pace)} a km`,secs:r.on},...(i<r.reps-1?[{n:'Jog',q:'',secs:r.off}]:[])]).flat(),{n:'Jog',q:'',secs:300}]});
// No further than 10% past your longest in the last 30 days
export function runCap(tr,recent,mid,now){const in30=k=>{const a=(now-day(k))/864e5;return a>=0&&a<31},big=Math.max(0,...runs(tr).filter(r=>!r.sp&&day(r.k)<=now&&in30(r.k)).map(r=>kmOf(r,mid)),recent&&in30(recent.on)?recent.km:0);return big?Math.max(big+.5,big*1.1):4}
const kmOf=(r,p)=>r.km||r.min/p;
// Runs come round in fours: easy, goal pace, long, light. Every other light one is a 5km test.
// o: {t10, goal, max, recent: {km, on}}. No run goes more than 10% past your longest in the last 30 days.
export function nextRun(tr,o,now=new Date()){const P=paces(o.t10,o.goal),mid=(P.easy[0]+P.easy[1])/2,L=runs(tr).filter(r=>day(r.k)<=now&&!r.sp),in30=k=>{const a=(now-day(k))/864e5;return a>=0&&a<31},big=Math.max(0,...L.filter(r=>in30(r.k)).map(r=>kmOf(r,mid)),in30(o.recent?.on||'2000-01-01')?o.recent.km:0),half=x=>Math.floor(x*2+.001)/2,cap=big?Math.max(big+.5,big*1.1):4,n=L.length,c=n%4,last=L.at(-1),E=`${say(P.easy[0])} to ${say(P.easy[1])} a km`;
 const mk=(kind,name,want,why,parts)=>{const km=Math.max(2,half(Math.min(want,cap,o.max)));const Q=parts(km);return{kind,name,km,why,parts:Q,min:Math.round(Q.reduce((s,x)=>s+x.km*x.p,0)),limited:km<Math.min(want,o.max)}},easy=km=>[{km,p:mid,t:'Easy',s:E}];
 if(!big)return mk('easy','Easy run',4,'You’ve had a month off, so start short.',easy);
 if(last?.e===3)return mk('easy','Easy run',Math.max(4,Math.min(kmOf(last,mid)*.8,o.max)),'Shorter this time, because the last one was tough.',easy);
 if(c===1){const g=Math.min(7,3+Math.floor(n/4));return mk('goal','Goal pace run',g+3,'Teaches your legs the speed you’re aiming for.',km=>{const G=Math.max(2,km-3);return[{km:Math.min(2,km-G),p:mid,t:'Easy',s:E},{km:G,p:P.goal,t:'Goal pace',s:`${say(P.goal)} a km`},{km:Math.max(0,km-G-2),p:mid,t:'Easy',s:E}].filter(x=>x.km>0)})}
 if(c===2)return mk('long','Long run',o.max,'Builds your staying power. Slow is the point.',easy);
 if(c===3)return n%8===7&&cap>=5&&o.max>=5?mk('test','5km test',5,'Run it as fast as you can hold. The app updates your 10km estimate from it.',km=>[{km,p:P.five,t:'Fast but even',s:`about ${say(P.five)} a km`}]):mk('light','Light run',5,'A lighter week, so your legs catch up.',easy);
 return mk('easy','Easy run',Math.max(5,o.max-2),'Most of your running should feel like this.',easy)}
// Twenty minutes of one-minute bursts
export const speed=()=>({id:'speed',name:'Speed run',mode:'interval',items:[{n:'Jog',q:'',secs:240},...Array.from({length:6},()=>[{n:'Run fast',q:'',secs:60},{n:'Jog',q:'',secs:60}]).flat(),{n:'Jog',q:'',secs:240}]});
export const pace=r=>r.km?`${say(r.min/r.km)} a km`:'';
// ---- Target. a: {k, from, to, start, end}
export const AIMS={k10:['10km time','minutes',-1],run:['Run without stopping','minutes',1],push:['Push ups in one go','push ups',1],kg:['Weight','kg',-1],cm:['Waist','cm',-1]};
export function aimState(a,now,at=new Date()){const s=day(a.start),e=day(a.end),T=Math.max(1,(e-s)/864e5),t=Math.min(T,Math.max(0,(at-s)/864e5)),span=a.to-a.from,line=x=>a.from+span*Math.min(1,x/T),done=span===0?1:(now-a.from)/span,want=line(t),r=v=>a.k==='kg'||a.k==='cm'||a.k==='k10'?Math.round(v*10)/10:Math.round(v);
 return{p:Math.max(0,Math.min(1,done)),hit:done>=1,on:(now-want)*Math.sign(span||1)>=-Math.abs(span)*.05,next:r(line(t+7)),left:Math.max(0,Math.ceil((T-t)/7))}}
