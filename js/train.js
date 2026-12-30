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
const kmOf=(r,p)=>r.km||r.min/p;
// Runs come round in fours: easy, goal pace, long, light. Every other light one is a 5km test.
// o: {t10, goal, max, recent: {km, on}}. No run goes more than 10% past your longest in the last 30 days.
export function nextRun(tr,o,now=new Date()){const P=paces(o.t10,o.goal),mid=(P.easy[0]+P.easy[1])/2,L=runs(tr).filter(r=>day(r.k)<=now&&!r.sp),in30=k=>{const a=(now-day(k))/864e5;return a>=0&&a<31},big=Math.max(0,...L.filter(r=>in30(r.k)).map(r=>kmOf(r,mid)),in30(o.recent?.on||'2000-01-01')?o.recent.km:0),half=x=>Math.floor(x*2+.001)/2,cap=big?Math.max(big+.5,big*1.1):4,n=L.length,c=n%4,last=L.at(-1),E=`${say(P.easy[0])} to ${say(P.easy[1])} a km`;
 const mk=(kind,name,want,why,parts)=>{const km=Math.max(2,half(Math.min(want,cap,o.max)));const Q=parts(km);return{kind,name,km,why,parts:Q,min:Math.round(Q.reduce((s,x)=>s+x.km*x.p,0)),limited:km<Math.min(want,o.max)}},easy=km=>[{km,p:mid,t:'Easy',s:E}];
 if(!big)return mk('easy','Easy run',4,'You’ve had a month off, so start short.',easy);
 if(last?.e===3)return mk('easy','Easy run',Math.max(4,Math.min(kmOf(last,mid)*.8,o.max)),'Shorter this time, because the last one was tough.',easy);
 if(c===1){const g=Math.min(7,3+Math.floor(n/4));return mk('goal','Goal pace run',g+3,'Teaches your legs the speed you’re aiming for.',km=>{const G=Math.max(2,km-3);return[{km:Math.min(2,km-G),p:mid,t:'Easy',s:E},{km:G,p:P.goal,t:'Goal pace',s:`${say(P.goal)} a km`},{km:Math.max(0,km-G-2),p:mid,t:'Easy',s:E}].filter(x=>x.km>0)})}
 if(c===2)return mk('long','Long run',o.max,'Builds your staying power. Slow is the point.',easy);
 if(c===3)return n%8===7&&cap>=5&&o.max>=5?mk('test','5km test',5,'Run it as fast as you can hold. Redline updates your 10km estimate from it.',km=>[{km,p:P.five,t:'Fast but even',s:`about ${say(P.five)} a km`}]):mk('light','Light run',5,'A lighter week, so your legs catch up.',easy);
 return mk('easy','Easy run',Math.max(5,o.max-2),'Most of your running should feel like this.',easy)}
// Twenty minutes of one-minute bursts
export const speed=()=>({id:'speed',name:'Speed run',mode:'interval',items:[{n:'Jog',q:'',secs:240},...Array.from({length:6},()=>[{n:'Run fast',q:'',secs:60},{n:'Jog',q:'',secs:60}]).flat(),{n:'Jog',q:'',secs:240}]});
export const pace=r=>r.km?`${Math.floor(r.min/r.km)}:${String(Math.round(r.min/r.km%1*60)%60).padStart(2,'0')} a km`:'';
// ---- Target. a: {k, from, to, start, end}
export const AIMS={k10:['10km time','minutes',-1],run:['Run without stopping','minutes',1],push:['Push ups in one go','push ups',1],kg:['Weight','kg',-1],cm:['Waist','cm',-1]};
export function aimState(a,now,at=new Date()){const s=day(a.start),e=day(a.end),T=Math.max(1,(e-s)/864e5),t=Math.min(T,Math.max(0,(at-s)/864e5)),span=a.to-a.from,line=x=>a.from+span*Math.min(1,x/T),done=span===0?1:(now-a.from)/span,want=line(t),r=v=>a.k==='kg'||a.k==='cm'||a.k==='k10'?Math.round(v*10)/10:Math.round(v);
 return{p:Math.max(0,Math.min(1,done)),hit:done>=1,on:(now-want)*Math.sign(span||1)>=-Math.abs(span)*.05,next:r(line(t+7)),left:Math.max(0,Math.ceil((T-t)/7))}}
