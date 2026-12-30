// Pure helpers for prep, leftovers, reviews, exercise swaps and cooking timers. No DOM, so testable in Node.
import * as P from './plan.js';
// Four recipes in the first programme file had neighbouring ingredients run together. Split them on load.
const RUN=new Set(['salmon-and-goji-berry-curry','curried-cottage-pie','classic-burger','tom-yum-fragrant-chicken-soup']);
export function repair(pack){
 pack.recipes.forEach(r=>{if(RUN.has(r.id))r.ingredients=r.ingredients.flatMap(i=>i.t?i.t.split(/(?<!\b(?:of|or)) (?=(?:\d+(?:g|ml)?|[½¼¾]|Juice|juice|Wedge|freshly ground)\b|[½¼¾])/).map(t=>({t:t[0].toUpperCase()+t.slice(1)})):[i]);
  r.ingredients.forEach(i=>{if(i.t)i.t=i.t.replace('into into','into')})});return pack}

// ---- Prep
const AHEAD=/the night before|overnight|at least 3 hours|at least an hour|at least 2 hours/i,NOTAHEAD=new Set(['quinola','garlic-and-chilli-king-prawn-singuine']);
export const ahead=r=>NOTAHEAD.has(r.id)?null:[...r.steps,r.tip].find(x=>x&&AHEAD.test(x))||null;
const RAW=/chicken breast|turkey|ostrich|rabbit|salmon fillets|tuna steak|sea bass|sea bream|monkfish|sardines|mackerel|trout|swordfish|cod or|king prawns|crab|mussels|squid|seafood/i;
export const defrost=r=>[...new Set(r.ingredients.map(i=>i.t&&P.product(i.t)).filter(p=>p&&RAW.test(p[1])&&!/smoked|vegan/i.test(p[1])).map(p=>p[1]))];
const recs=(S,pack,d)=>(S.plan[d]||[]).map(id=>pack.recipes.find(r=>r.id===id)).filter(Boolean);
export function tonight(S,pack,d){ // what to do on day d for day d+1
 if(d>=P.DAYS)return[];const now=new Set(recs(S,pack,d).filter(r=>r.n>1).map(r=>r.id)),out=[];
 recs(S,pack,d+1).forEach(r=>{if(now.has(r.id))return;const f=defrost(r);if(f.length)out.push({k:'f:'+r.id,t:`If it’s frozen, move the ${f.join(' and ').toLowerCase()} to the fridge`,s:r.title,id:r.id});const a=ahead(r);if(a)out.push({k:'a:'+r.id,t:`Get ahead on ${r.title}`,s:a,id:r.id})});return out}
export function prep(S,pack,from,to){
 const use=new Map(),sides=new Map();
 for(let d=from;d<=to;d++)recs(S,pack,d).forEach(r=>{const u=use.get(r.id)||{r,days:[]};u.days.push(d);use.set(r.id,u)});
 const batch=[...use.values()].filter(u=>u.r.n>1).map(u=>{const b=Math.ceil(u.days.length/u.r.n);return{...u,batches:b,spare:b*u.r.n-u.days.length,freeze:u.days.length>1&&u.days.at(-1)-u.days[0]>2}}).sort((a,b)=>a.days[0]-b.days[0]);
 use.forEach(({r,days})=>r.ingredients.forEach(i=>{if(!i.t||!/see (accompaniments|page)|^a small handful of coleslaw/i.test(i.t))return;const t=i.t.toLowerCase().replace('tzatsiki','tzatziki'),x=pack.recipes.find(y=>y.type==='side'&&t.includes(y.title.toLowerCase().replace(/[‘’]/g,'').split(' ').at(-1)));if(x){const e=sides.get(x.id)||{r:x,for:new Set(),day:days[0]};e.for.add(r.title);e.day=Math.min(e.day,days[0]);sides.set(x.id,e)}}));
 return{batch,sides:[...sides.values()].sort((a,b)=>a.day-b.day)}}

// ---- Nothing in: rank by what you already have, or by how little there is to buy
const HERBS='Herbs, spices and oils';
export const needs=r=>[...new Set(r.ingredients.map(i=>i.t&&P.product(i.t)).filter(p=>p&&p[0]!==HERBS).map(p=>p[1]))];
export function useUp(list,text){
 const have=text.toLowerCase().split(/,|\n/).map(s=>s.trim().replace(/ies$/,'y').replace(/(?<=o)es$|(?<!s)s$/,'')).filter(s=>s.length>2);
 return list.map(r=>{const n=needs(r),h=n.filter(x=>have.some(w=>x.toLowerCase().includes(w)));return{r,have:h,missing:n.filter(x=>!h.includes(x))}})
  .filter(x=>!have.length||x.have.length).sort((a,b)=>b.have.length-a.have.length||a.missing.length-b.missing.length||a.r.title.localeCompare(b.r.title))}

// ---- Cooking timers: every duration mentioned in a step
export function timers(step){
 const out=[],re=/(\d+)(?:\s*(?:-|to|or)\s*(\d+))?[\s-]*(hours?|minutes?|mins?|seconds?)\b/gi;let m;
 while(m=re.exec(step)){const u=/^h/i.test(m[3])?3600:/^m/i.test(m[3])?60:1,lo=+m[1]*u;if(lo<15||lo>4*3600)continue;const w=u===3600?'hour':u===60?'min':'sec';
  const l=`${m[1]}${m[2]?' to '+m[2]:''} ${w}${w==='hour'&&+(m[2]||m[1])>1?'s':''}`;if(!out.some(x=>x.label===l))out.push({secs:lo,max:m[2]?+m[2]*u:0,label:l})}
 return out}

// ---- Missed days and weekly review
const active=l=>!!l&&((l.m||[]).some(Boolean)||l.w>0||l.abs||l.ch||l.hi||l.run||l.sport||l.vit);
export function missed(S,t){let n=0;for(let d=Math.min(t,P.DAYS+1)-1;d>0&&!active(S.log[d]);d--)n++;return n>=2&&t<=P.DAYS?{n,from:t-n}:null}
export function review(S,w){
 const a=(w-1)*7+1,b=Math.min(P.DAYS,w*7),D=[];for(let d=a;d<=b;d++)D.push(d);
 let slots=0,ate=0,water=0,vit=0,abs=0,absMax=0,ch=0,best=null,scores=[];const f={e:[],s:[],m:[]};
 D.forEach(d=>{const l=S.log[d]||{},p=S.plan[d]||[];for(let i=0;i<6;i++)if(p[i]!=='skip'){slots++;if(l.m?.[i])ate++}
  if((l.w||0)>=S.water*1000)water++;if(l.vit)vit++;if(P.isAbs(d)){absMax++;if(l.abs)abs++}if(l.ch||l.hi||l.run||l.sport)ch++;for(const k in f)if(l.f?.[k])f[k].push(l.f[k]);
  const s=P.score(S.log[d],d,S.water,p);scores.push(s);if(s>0&&(!best||s>best.s))best={d,s}});
 const n=D.length,avg=x=>x.length?x.reduce((p,q)=>p+q,0)/x.length:null;
 const areas=[['meals',slots?ate/slots:1,`Food: you ticked ${ate} of ${slots}. Plan the week and shop for it before Monday.`],['water',water/n,`Water: you hit your target on ${water} of ${n} days. Have half a litre before each meal.`],['abs',absMax?abs/absMax:1,`Abs: you did ${abs} of ${absMax}. Set a morning reminder, it’s only about 10 minutes.`],['challenge',Math.min(1,ch/3),`Training: ${ch?`done ${ch===1?'once':ch+' times'}`:'not done'}. Aim for three sessions, and put them in your calendar now.`],['vit',vit/n,`Supplements: taken on ${vit} of ${n} days. Keep them next to your breakfast.`]];
 const worst=[...areas].sort((x,y)=>x[1]-y[1])[0];
 return{w,a,b,slots,ate,water,vit,abs,absMax,ch,n,best,avg:avg(scores)||0,f:{e:avg(f.e),s:avg(f.s),m:avg(f.m)},any:D.some(d=>active(S.log[d])),fix:worst[1]<.85?worst[2]:null}}

// ---- Exercise swaps
const NOROPE={'Battle Rope Whips':'Fast Punches','Battle Rope Uppercuts':'Shadow Uppercuts','Battle Rope Slams':'Overhead Slams','Battle Rope Squats':'Bodyweight Squats','Battle Rope Russian Twists':'Russian Twists','Battle Rope High Knees':'High Knees','Deep Squat Rope Slams':'Squat and Slam','Motorcycle Whips':'Fast Arm Circles','Rainbow Slams':'Side to Side Slams','Double Whips':'Straight Arm Pulses','Snake Whips':'Low Arm Sweeps'};
const KNEES={'Burpees':'Step-Back Burpees','Jump Squats':'Half Squats','Goblet Squats':'Glute Bridges','Thrusters':'Push Press','Reverse Lunges':'Romanian Deadlifts','Step-Ups':'Glute Bridges','High Knees':'Standing Marches','Battle Rope High Knees':'Battle Rope Marches','Jumping Jacks':'Step Jacks','Side to Side Jumps':'Side Steps','Squat Kicks':'Half Squats','Fast Feet':'Standing Marches','Deep Squat Rope Slams':'Battle Rope Slams','Squat and Slam':'Overhead Slams','Sumo Squats':'Glute Bridges','Prisoner Squats':'Half Squats','Bodyweight Squats':'Half Squats','Battle Rope Squats':'Battle Rope Slams','Squat Uppercuts':'Shadow Uppercuts','Side to Side Squats':'Side Steps','Run fast':'Cycle hard','Jog':'Cycle easy','Run':'Cycle','Run away from home':'Cycle away from home','Run back home':'Cycle back home'};
// Without dumbbells, or without a bench
const NODB={'Goblet Squats':'Bodyweight Squats','Dumbbell Bench Press':'Push Ups','Dumbbell Floor Press':'Push Ups','Bent-Over Rows':'Superman','Dumbbell Swings':'Squat Kicks','Shoulder Press':'Shadow Uppercuts','Push Press':'Squat Uppercuts','Romanian Deadlifts':'Glute Bridges','One-Arm Rows, left':'Superman','One-Arm Rows, right':'Plank Shoulder Taps','Thrusters':'Squat Uppercuts','Renegade Rows':'Plank Shoulder Taps','Dumbbell High Pulls':'Jumping Jacks','Hammer Curls':'Inch Worms','Tricep Extensions':'Push Ups'},NOBENCH={'Dumbbell Bench Press':'Dumbbell Floor Press','Bench Dips':'Tricep Extensions','Step-Ups':'Reverse Lunges'};
const KM={'½ kilometre':'1½ kilometres','1 kilometre':'3 kilometres','3 kilometres':'9 kilometres'};
// ---- Your own swaps. S.swaps: {move: another move, or '' to leave it out}
const RUNS=['Run','Run away from home','Run back home','Run fast','Jog'],WALK={'Run fast':'Brisk Walk','Jog':'Easy Walk'};
// Moves that come in versions are swapped together
export const family=n=>RUNS.includes(n)?'Run':/^Cycle/.test(n)?'Cycle':/^Side Plank/.test(n)?'Side Plank':/^One-Arm Rows/.test(n)?'One-Arm Rows':n;
export const famName=k=>({Run:'Running',Cycle:'Cycling'}[k]||k);
export const GROUPS=[
 ['Dumbbells',['Goblet Squats','Dumbbell Bench Press','Dumbbell Floor Press','Bent-Over Rows','Shoulder Press','Push Press','Romanian Deadlifts','Dumbbell Swings','Thrusters','Renegade Rows','Reverse Lunges','Dumbbell High Pulls','Step-Ups','Hammer Curls','Tricep Extensions','Bench Dips']],
 ['Whole body',['Burpees','Step-Back Burpees','Inch Worms','Mountain Climbers','Jumping Jacks','Step Jacks','High Knees','Standing Marches','Fast Feet','Quick Feet','Side to Side Jumps','Side Steps','Squat Kicks','Squat Uppercuts']],
 ['Legs',['Bodyweight Squats','Half Squats','Sumo Squats','Prisoner Squats','Jump Squats','Side to Side Squats','Glute Bridges']],
 ['Arms and chest',['Push Ups','Plank Shoulder Taps','Shadow Uppercuts','Fast Punches','Fast Arm Circles','Straight Arm Pulses','Low Arm Sweeps','Overhead Slams','Side to Side Slams','Squat and Slam']],
 ['Core',['Plank','Superman','Basic Crunches','Reverse Crunches','Overhead Crunches','Bicycle Crunches','Russian Twists','Heel Taps','Leg Raises','Leg Sliders','Scissors','Criss Crosses','Flutter Kicks','Plank Knee to Elbow','Standing Knee to Elbow']],
 ['Battle rope',['Battle Rope Whips','Battle Rope Uppercuts','Battle Rope Slams','Battle Rope Marches','Battle Rope Russian Twists','Motorcycle Whips','Rainbow Slams','Double Whips','Snake Whips','Deep Squat Rope Slams','Battle Rope Squats','Battle Rope High Knees']]];
const FIRST={'Goblet Squats':['Half Squats','Glute Bridges','Romanian Deadlifts','Bodyweight Squats'],'Dumbbell Bench Press':['Push Ups','Dumbbell Floor Press','Shoulder Press'],'Bent-Over Rows':['Renegade Rows','Dumbbell High Pulls','Superman'],'One-Arm Rows':['Bent-Over Rows','Renegade Rows','Superman'],'Dumbbell Swings':['Romanian Deadlifts','Glute Bridges','Squat Kicks'],'Thrusters':['Push Press','Goblet Squats','Squat Uppercuts'],'Renegade Rows':['Bent-Over Rows','Plank Shoulder Taps','Plank'],'Reverse Lunges':['Step-Ups','Goblet Squats','Glute Bridges'],'Step-Ups':['Reverse Lunges','Goblet Squats','Glute Bridges'],'Bench Dips':['Tricep Extensions','Push Ups'],'Shoulder Press':['Push Press','Shadow Uppercuts','Push Ups'],'Burpees':['Push Ups','Step-Back Burpees','Inch Worms','Mountain Climbers','Squat Kicks'],'Step-Back Burpees':['Push Ups','Inch Worms','Standing Marches','Half Squats'],'Push Ups':['Plank Shoulder Taps','Plank','Shadow Uppercuts','Inch Worms'],'Mountain Climbers':['Standing Knee to Elbow','Plank','Standing Marches','Plank Shoulder Taps'],'Inch Worms':['Push Ups','Plank Shoulder Taps','Half Squats'],'Jump Squats':['Bodyweight Squats','Half Squats','Glute Bridges'],'Jumping Jacks':['Step Jacks','Side Steps','Standing Marches'],'High Knees':['Standing Marches','Fast Feet','Step Jacks'],'Plank':['Basic Crunches','Superman','Heel Taps'],'Side Plank':['Russian Twists','Heel Taps','Plank'],'Superman':['Glute Bridges','Plank'],'Leg Raises':['Leg Sliders','Heel Taps','Reverse Crunches'],
 'Run':['Cycle','Brisk Walk','Standing Marches'],'Cycle':['Brisk Walk','Standing Marches']};
const fits=(n,S)=>!(S.kit?.db===0&&NODB[n])&&!(S.kit?.bench===false&&NOBENCH[n]);
// What to offer: best matches first, then the rest of the list in groups. Never something already swapped out, or a rope you don't have.
export function options(key,S){const ok=n=>n!==key&&!barred(n,S)&&fits(n,S)&&!(n in(S.swaps||{}))&&(S.rope||!NOROPE[n]&&n!=='Battle Rope Marches');if(key==='Run'||key==='Cycle')return{best:FIRST[key].filter(ok),more:[]};
 const g=GROUPS.find(x=>x[1].includes(key)),best=(FIRST[key]||NOROPE[key]&&[NOROPE[key],...g[1].filter(n=>n!==key).slice(0,3),'Fast Punches','Standing Marches'].filter((n,i,a)=>a.indexOf(n)===i)||g?.[1].filter(n=>n!==key).slice(0,5)||['Standing Marches','Half Squats','Plank']).filter(ok);return{best,more:GROUPS.map(([t,L])=>[t,L.filter(n=>ok(n)&&!best.includes(n))]).filter(x=>x[1].length)}}
// ---- Kinds of movement you'd rather avoid, or want more of. S.like: {type: -1 avoid, 1 more}
// alt: what to do instead, best first. nat: the closest match for one move.
export const KIND={
 squat:['Squats','Every squat, with or without weights',['Goblet Squats','Thrusters','Bodyweight Squats','Half Squats','Sumo Squats','Prisoner Squats','Jump Squats','Side to Side Squats','Squat Kicks','Squat Uppercuts','Squat and Slam','Battle Rope Squats','Deep Squat Rope Slams'],['Romanian Deadlifts','Glute Bridges','Step-Ups','Dumbbell Swings','Standing Marches'],{'Thrusters':'Push Press','Squat Uppercuts':'Shadow Uppercuts','Squat Kicks':'Standing Knee to Elbow','Squat and Slam':'Overhead Slams','Battle Rope Squats':'Battle Rope Slams','Deep Squat Rope Slams':'Battle Rope Slams','Jump Squats':'Step Jacks','Side to Side Squats':'Side Steps','Sumo Squats':'Glute Bridges','Prisoner Squats':'Glute Bridges','Bodyweight Squats':'Glute Bridges','Half Squats':'Leg Swings'}],
 lunge:['Lunges and step-ups','One leg at a time',['Reverse Lunges','Step-Ups'],['Romanian Deadlifts','Glute Bridges','Dumbbell Swings','Goblet Squats']],
 jump:['Jumping','Anything where both feet leave the floor',['Burpees','Jump Squats','Jumping Jacks','High Knees','Battle Rope High Knees','Fast Feet','Quick Feet','Side to Side Jumps','Easy Jog on the Spot'],['Step Jacks','Side Steps','Standing Marches','Fast Punches'],{'Burpees':'Step-Back Burpees','Jumping Jacks':'Step Jacks','High Knees':'Standing Marches','Battle Rope High Knees':'Battle Rope Marches','Side to Side Jumps':'Side Steps','Fast Feet':'Standing Marches','Quick Feet':'Standing Marches','Easy Jog on the Spot':'Standing Marches'}],
 burpee:['Burpees','Both kinds',['Burpees','Step-Back Burpees'],['Push Ups','Mountain Climbers','Inch Worms','Step Jacks']],
 push:['Push ups and chest presses','Pushing with your chest and arms',['Push Ups','Dumbbell Bench Press','Dumbbell Floor Press','Bench Dips'],['Shoulder Press','Tricep Extensions','Fast Punches','Shadow Uppercuts']],
 over:['Overhead lifts','Weights or arms above your head',['Shoulder Press','Push Press','Thrusters','Tricep Extensions','Overhead Slams','Side to Side Slams'],['Dumbbell Bench Press','Hammer Curls','Push Ups','Fast Punches'],{'Thrusters':'Goblet Squats','Tricep Extensions':'Bench Dips','Overhead Slams':'Fast Punches','Side to Side Slams':'Low Arm Sweeps'}],
 hinge:['Deadlifts and swings','Bending at the hips with a flat back',['Romanian Deadlifts','Dumbbell Swings','Bent-Over Rows','Dumbbell High Pulls'],['Glute Bridges','Reverse Lunges','Hammer Curls','Superman'],{'Bent-Over Rows':'Hammer Curls'}],
 plank:['Planks','Holding yourself up on hands or elbows',['Plank','Side Plank, left','Side Plank, right','Plank Shoulder Taps','Plank Knee to Elbow','Mountain Climbers','Renegade Rows','Inch Worms'],['Standing Knee to Elbow','Heel Taps','Superman','Standing Marches'],{'Renegade Rows':'Bent-Over Rows','Mountain Climbers':'Standing Knee to Elbow'}],
 crunch:['Crunches and leg raises','Core work lying on your back',['Basic Crunches','Reverse Crunches','Overhead Crunches','Bicycle Crunches','Russian Twists','Heel Taps','Leg Raises','Leg Sliders','Scissors','Criss Crosses','Flutter Kicks'],['Plank','Standing Knee to Elbow','Superman','Glute Bridges']],
 punch:['Punches','Boxing-style moves',['Fast Punches','Shadow Uppercuts'],['Fast Arm Circles','Step Jacks','Standing Marches']],
 rope:['Battle rope','Every rope move',['Battle Rope Whips','Battle Rope Uppercuts','Battle Rope Slams','Battle Rope Marches','Battle Rope Russian Twists','Battle Rope High Knees','Battle Rope Squats','Deep Squat Rope Slams','Motorcycle Whips','Rainbow Slams','Double Whips','Snake Whips'],['Fast Punches','Overhead Slams','Straight Arm Pulses','Low Arm Sweeps','Step Jacks']]};
export const kindsOf=n=>Object.keys(KIND).filter(k=>KIND[k][2].includes(n));
const LAST=['Standing Marches','Glute Bridges','Fast Punches','Plank','Superman','Step Jacks','Hammer Curls','Fast Arm Circles','Heel Taps','Side Steps','Leg Swings'],HEAVY=/^(Dumbbell|Goblet|Thrusters|Bent-Over|One-Arm|Shoulder Press|Push Press|Romanian|Renegade|Hammer|Tricep|Step-Ups|Reverse Lunges|Bench)/;
const barred=(n,S)=>kindsOf(n).some(k=>S.like?.[k]===-1);
// Weights only stand in inside a weights session. taken: moves already in this workout, so one doesn't turn up twice
function standIn(n,S,taken,weights){const ks=kindsOf(n).filter(k=>S.like[k]===-1),nat=ks.map(k=>KIND[k][4]?.[n]).filter(Boolean),alt=ks.flatMap(k=>KIND[k][3]),fine=m=>m!==n&&!barred(m,S)&&fits(m,S)&&(weights||!HEAVY.test(m))&&(S.rope||!NOROPE[m]&&m!=='Battle Rope Marches')&&!(S.knees&&KNEES[m])&&!(m in(S.swaps||{}));
 const L=[...nat,...alt,...LAST].filter((m,i,a)=>a.indexOf(m)===i&&fine(m)),liked=m=>kindsOf(m).some(k=>S.like[k]===1);return L.find(m=>!taken.has(m)&&(nat.includes(m)||alt.includes(m))&&liked(m))||L.find(m=>!taken.has(m))||L[0]||null}
const HOLD=/^(Plank|Side Plank.*)$/,QUICK=/^(Battle Rope (Whips|Uppercuts|Slams|Marches|High Knees)|Motorcycle Whips|Rainbow Slams|Double Whips|Snake Whips|Fast .*|Quick Feet|Shadow Uppercuts|Straight Arm Pulses|Low Arm Sweeps|Overhead Slams|Side to Side Slams|High Knees|Standing Marches|Jumping Jacks|Step Jacks|Side Steps|Side to Side Jumps)$/;
const KMS={'½ kilometre':.5,'1 kilometre':1,'3 kilometres':3};
// Keep the effort sensible: 100 rope whips is not 100 push ups, and a plank is held rather than counted
export function dose(from,to,q){if(!q)return q;
 if(HOLD.test(to)){if(HOLD.test(from)||/second/.test(q))return q;if(/failure/i.test(q))return'As long as you can hold';const s=/^(\d+) sets/.exec(q);return s?`${s[1]} holds of 30 seconds`:'30 seconds'}
 if(/hold/i.test(q))return'As many as you can';
 return q.replace(/(\d+) reps/,(_,n)=>{n=+n;if(QUICK.test(from)&&!QUICK.test(to))n=Math.max(5,Math.round(n/4/5)*5);else if(!QUICK.test(from)&&QUICK.test(to))n=Math.max(20,n*3);return`${QUICK.test(to)?n:Math.min(n,20)} reps`})}
export function adapt(w,S){const sw=S.swaps||{},avoid=Object.values(S.like||{}).includes(-1),weights=/^hi-/.test(w.id||''),taken=new Set((w.sets?w.sets.flatMap(s=>s.items):w.items||[]).map(x=>x.n)),was=new Map();
 const kit=x=>{let n=x.n,q=x.q;if(S.kit?.bench===false&&NOBENCH[n])n=NOBENCH[n];if(S.kit?.db===0&&NODB[n])n=NODB[n];if(S.knees&&KNEES[n]&&(S.rope||!NOROPE[n])){if(/^Run/.test(n)&&KM[q])q=KM[q];n=KNEES[n]}if(!S.rope&&NOROPE[n]){n=NOROPE[n];if(S.knees&&KNEES[n])n=KNEES[n]}return n===x.n?x:{...x,n,q,was:x.n}};
 const one=x=>{const y=kit(x),k=[x.n,y.n].map(family).find(f=>f in sw);
  if(k===undefined||sw[k]===k){if(!avoid||k!==undefined||!barred(y.n,S))return y;if(!was.has(y.n)){const m=standIn(y.n,S,taken,weights);was.set(y.n,m);if(m)taken.add(m)}const m=was.get(y.n);return m?{...x,n:m,was:y.n,kind:kindsOf(y.n).find(q=>S.like[q]===-1),q:dose(y.n,m,x.q)}:null}
  let t=sw[k];const seen=new Set([k]);while(t&&t in sw&&!seen.has(t)){seen.add(t);t=sw[t]}if(!t)return null;if(!S.rope&&NOROPE[t])t=NOROPE[t];
  const out={...x,n:t,was:x.n,key:k};
  if(RUNS.includes(x.n)){if(t==='Cycle')return{...out,n:KNEES[x.n],q:KM[x.q]||x.q};if(t==='Brisk Walk')return{...out,n:WALK[x.n]||t};const km=KMS[x.q];return km?{...out,q:`${km*6} minutes`,secs:km*360}:out}
  return{...out,q:dose(x.n,t,x.q)}};
 const list=L=>{if(!L.length)return L;const o=L.map(one).filter(Boolean);return o.length?o:[{...L[0],n:'Standing Marches',q:dose(L[0].n,'Standing Marches',L[0].q),was:L[0].n,key:family(L[0].n)}]};
 // Favourites take the last two places in a full weights session
 const fav=L=>{const like=Object.keys(S.like||{}).filter(k=>S.like[k]===1);if(!weights||!like.length||L.length<6)return L;const have=new Set(L.map(x=>x.n)),P=like.flatMap(k=>KIND[k][2]).filter((m,i,a)=>a.indexOf(m)===i&&!barred(m,S)&&fits(m,S)&&(S.rope||!NOROPE[m]&&m!=='Battle Rope Marches')&&!(S.knees&&KNEES[m])&&!(m in sw)&&!have.has(m)).sort((a,b)=>HEAVY.test(b)-HEAVY.test(a));let z=(w.id.length*7)%Math.max(1,P.length);return L.map((x,i)=>{if(i<4||x.key||!P.length||kindsOf(x.n).some(k=>S.like[k]===1))return x;const m=P.splice(z%P.length,1)[0];return{...x,n:m,was:undefined,kind:undefined,fav:true}})};
 return{...w,...(w.items&&{items:fav(list(w.items))}),...(w.sets&&{sets:w.sets.map(s=>({...s,items:list(s.items)}))})}}
const it=(n,secs)=>({n,q:'',secs});
export const WARM={items:[it('Standing Marches',30),it('Arm Circles',30),it('Hip Circles',30),it('Leg Swings',30),it('Half Squats',30),it('Torso Turns',30),it('Step Jacks',30),it('Easy Jog on the Spot',30)]};
export const COOL={name:'Cool-down',mode:'interval',items:[it('Slow Walk on the Spot',60),it('Thigh Stretch, left',30),it('Thigh Stretch, right',30),it('Hamstring Stretch, left',30),it('Hamstring Stretch, right',30),it('Calf Stretch, left',30),it('Calf Stretch, right',30),it('Chest Stretch',30),it('Child’s Pose',45)]};

// Five easy minutes for a flat day. Doesn't count as a session.
export const FIVE={name:'Five easy minutes',mode:'interval',items:[it('Standing Marches',40),it('Arm Circles',30),it('Step Jacks',40),it('Half Squats',30),it('Shadow Uppercuts',40),it('Standing Marches',40),it('Torso Turns',30),it('Side Steps',50)]};

// ---- Planning around busy days
// Rough effort: things to get out, steps to follow, and any time the steps mention
export const effort=r=>r.ingredients.filter(i=>i.t).length*1.5+r.steps.length*2+r.steps.flatMap(timers).reduce((n,t)=>n+t.secs/60,0)+(ahead(r)?30:0);
// modes: {day: 'busy' | 'out'}. was: the modes last time, so only days that changed are touched. Never touches ticked, skipped or past slots.
export function planWeek(S,pack,a,b,was={},rnd=Math.random){
 const slots=P.SLOTS[S.style],M=slots.map((t,i)=>t==='meal'?i:-1).filter(i=>i>=0),ev=M.at(-1),by=id=>pack.recipes.find(r=>r.id===id),rc=[];
 for(let d=Math.max(1,a-7);d<=b;d++)rc.push(...(S.plan[d]||[]).filter(Boolean));
 for(let d=a;d<=b;d++){const p=slots.map((_,i)=>S.plan[d]?.[i]||null),l=S.log[d]?.m||[],mode=S.busy[d],ch=mode!==was[d],wd=P.dateOf(S.start,d).getDay(),free=i=>!l[i]&&p[i]!=='skip',own=i=>S.goto?.[i]?.days.includes(wd);
  if(ch){if(was[d]==='out'&&p[ev]==='out'&&free(ev))p[ev]=null;if(mode==='out'&&free(ev))p[ev]='out';if(mode==='busy')M.forEach(i=>{if(free(i)&&!own(i))p[i]=null})}
  if(mode==='busy'){const prev=by(S.plan[d-1]?.[ev]),left=prev&&prev.n>1&&P.usable(prev,d,S,pack);
   [...M].reverse().forEach(i=>{if(p[i]||own(i)||(i===M[0]&&left))return;const bread=p.some(id=>by(id)?.bread);
    const c=pack.recipes.filter(r=>r.type==='meal'&&P.usable(r,d,S,pack)&&!P.skips(r,S.skip)&&!(S.fav?.[r.id]<0)&&!p.includes(r.id)&&!(bread&&r.bread)).sort((x,y)=>rc.filter(q=>q===x.id).length-rc.filter(q=>q===y.id).length||effort(x)-effort(y)).slice(0,8);
    if(c.length){p[i]=c[Math.floor(rnd()*c.length)].id;rc.push(p[i])}})}
  S.plan[d]=P.fillDay(d,p,S,pack,rc,rnd)}}

// ---- Your own recipes
const FISH=/salmon|tuna|cod\b|prawn|fish|haddock|mackerel|sardine|sea bass|trout|crab|mussel/i,MEAT=/chicken|turkey|beef|pork|lamb|\bham\b|bacon|steak|mince|sausage|ostrich/i,BREAD=/\bwrap|tortilla|pitta|flatbread/i;
export const slug=t=>'my-'+t.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
export const own=m=>{const t=m.title+' '+m.ing.join(' ');return{id:m.id,title:m.title,type:m.type,phases:[1,2,3,4],serves:'Serves '+m.n,n:m.n,ingredients:m.ing.map(t=>({t})),steps:m.steps,tip:'',kind:FISH.test(t)?'fish':MEAT.test(t.replace(/(vegan|quorn|plant-based) \w+/gi,''))?'poultry':'veg',bread:BREAD.test(t),mine:true,pic:!!m.pic}};
export const mix=(pack,mine)=>{pack.recipes=[...pack.recipes.filter(r=>!r.mine),...mine.map(own)].sort((a,b)=>a.title.localeCompare(b.title));return pack};
