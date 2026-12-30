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
const active=l=>!!l&&((l.m||[]).some(Boolean)||l.w>0||l.abs||l.ch||l.vit);
export function missed(S,t){let n=0;for(let d=Math.min(t,P.DAYS+1)-1;d>0&&!active(S.log[d]);d--)n++;return n>=2&&t<=P.DAYS?{n,from:t-n}:null}
export function review(S,w){
 const a=(w-1)*7+1,b=Math.min(P.DAYS,w*7),D=[];for(let d=a;d<=b;d++)D.push(d);
 let slots=0,ate=0,water=0,vit=0,abs=0,absMax=0,ch=0,best=null,scores=[];const f={e:[],s:[],m:[]};
 D.forEach(d=>{const l=S.log[d]||{},p=S.plan[d]||[];for(let i=0;i<6;i++)if(p[i]!=='skip'){slots++;if(l.m?.[i])ate++}
  if((l.w||0)>=S.water*1000)water++;if(l.vit)vit++;if(P.isAbs(d)){absMax++;if(l.abs)abs++}if(l.ch)ch++;for(const k in f)if(l.f?.[k])f[k].push(l.f[k]);
  const s=P.score(S.log[d],d,S.water,p);scores.push(s);if(s>0&&(!best||s>best.s))best={d,s}});
 const n=D.length,avg=x=>x.length?x.reduce((p,q)=>p+q,0)/x.length:null;
 const areas=[['meals',slots?ate/slots:1,`Food: you ticked ${ate} of ${slots}. Plan the week and shop for it before Monday.`],['water',water/n,`Water: you hit your target on ${water} of ${n} days. Have half a litre before each meal.`],['abs',absMax?abs/absMax:1,`Abs: you did ${abs} of ${absMax}. Set a morning reminder, it’s only about 10 minutes.`],['challenge',Math.min(1,ch/2),`Challenge: ${ch?`done ${ch===1?'once':ch+' times'}`:'not done'}. Pick two days now and add them to your calendar.`],['vit',vit/n,`Supplements: taken on ${vit} of ${n} days. Keep them next to your breakfast.`]];
 const worst=[...areas].sort((x,y)=>x[1]-y[1])[0];
 return{w,a,b,slots,ate,water,vit,abs,absMax,ch,n,best,avg:avg(scores)||0,f:{e:avg(f.e),s:avg(f.s),m:avg(f.m)},any:D.some(d=>active(S.log[d])),fix:worst[1]<.85?worst[2]:null}}

// ---- Exercise swaps
const NOROPE={'Battle Rope Whips':'Fast Punches','Battle Rope Uppercuts':'Shadow Uppercuts','Battle Rope Slams':'Overhead Slams','Battle Rope Squats':'Bodyweight Squats','Battle Rope Russian Twists':'Russian Twists','Battle Rope High Knees':'High Knees','Deep Squat Rope Slams':'Squat and Slam','Motorcycle Whips':'Fast Arm Circles','Rainbow Slams':'Side to Side Slams','Double Whips':'Straight Arm Pulses','Snake Whips':'Low Arm Sweeps'};
const KNEES={'Burpees':'Step-Back Burpees','Jump Squats':'Half Squats','High Knees':'Standing Marches','Battle Rope High Knees':'Battle Rope Marches','Jumping Jacks':'Step Jacks','Side to Side Jumps':'Side Steps','Squat Kicks':'Half Squats','Fast Feet':'Standing Marches','Deep Squat Rope Slams':'Battle Rope Slams','Squat and Slam':'Overhead Slams','Sumo Squats':'Glute Bridges','Prisoner Squats':'Half Squats','Bodyweight Squats':'Half Squats','Battle Rope Squats':'Battle Rope Slams','Squat Uppercuts':'Shadow Uppercuts','Side to Side Squats':'Side Steps','Run fast':'Cycle hard','Jog':'Cycle easy','Run':'Cycle','Run away from home':'Cycle away from home','Run back home':'Cycle back home'};
const KM={'½ kilometre':'1½ kilometres','1 kilometre':'3 kilometres','3 kilometres':'9 kilometres'};
export function adapt(w,S){
 const one=x=>{let n=x.n,q=x.q;if(S.knees&&KNEES[n]&&(S.rope||!NOROPE[n])){if(/^Run/.test(n)&&KM[q])q=KM[q];n=KNEES[n]}if(!S.rope&&NOROPE[n]){n=NOROPE[n];if(S.knees&&KNEES[n])n=KNEES[n]}return n===x.n?x:{...x,n,q,was:x.n}};
 return{...w,...(w.items&&{items:w.items.map(one)}),...(w.sets&&{sets:w.sets.map(s=>({...s,items:s.items.map(one)}))})}}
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
