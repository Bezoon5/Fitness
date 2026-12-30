// node tools/test.mjs path/to/programme.redline.json
import fs from 'fs';import assert from 'assert';import * as P from '../js/plan.js';import {build} from '../js/player.js';import {MOVES,LEVELS} from '../js/moves.js';import * as C from '../js/coach.js';
const pack=C.repair(JSON.parse(fs.readFileSync(process.argv[2])));const by=Object.fromEntries(pack.recipes.map(r=>[r.id,r]));
assert.equal(P.dayOf('2027-01-04',new Date(2027,0,4,23)),1);assert.equal(P.dayOf('2027-01-04',new Date(2027,2,29)),85);assert.equal(P.dayOf('2027-03-22',new Date(2027,3,4)),14);
assert.deepEqual([1,6,7,13,14,55,69,70,75].map(P.challengeNo),[1,1,2,2,3,8,10,11,11]);assert.equal(P.challengeNo(76),0);
assert.deepEqual(Array.from({length:76},(_,i)=>i+1).filter(P.isPhoto),[5,12,19,26,33,40,47,54,61,68,76]);
assert.ok(P.isAbs(2)&&!P.isAbs(1)&&P.isAbs(74)&&!P.isAbs(76));
for(const w of [...Object.values(pack.example)].flat(2))assert.ok(w==='shake'||by[w],w);
for(const style of['full','shake'])for(let run=0;run<30;run++){const S={style,skip:'mushroom, prawn',plan:{},start:'2027-01-04'};
 for(let w=0;w<76;w+=7){const rc=[];for(let d=Math.max(1,w-6);d<=w;d++)rc.push(...S.plan[d]);for(let d=w+1;d<=Math.min(76,w+7);d++)S.plan[d]=P.fillDay(d,null,S,pack,rc)}
 for(let d=1;d<=76;d++){const p=S.plan[d];assert.equal(p.length,6);p.forEach((id,i)=>{assert.ok(id,`gap ${d} ${i}`);if(id==='shake')return assert.equal(P.SLOTS[style][i],'shake');const r=by[id];assert.equal(r.type,P.SLOTS[style][i]);assert.ok(P.allowed(r,d,pack));assert.ok(!P.skips(r,S.skip))});
  const real=p.filter(x=>x!=='shake');assert.ok(real.filter(x=>by[x].bread).length<=1);assert.equal(new Set(real).size,real.length)}
 if(!run)console.log(style,'week shop lines',P.shopping(1,7,S,pack).map(([a,l])=>a+': '+l.length).join(', '))}
{const S={style:'full',skip:'',bars:2,anyStage:true,plan:{3:[null,null,'skip',null,null,'skip']},start:'2027-01-04'};for(let d=1;d<=7;d++)S.plan[d]=P.fillDay(d,S.plan[d],S,pack,[]);
 assert.equal(S.plan[3][2],'skip');assert.equal(S.plan[3][5],'skip');assert.equal(Object.values(S.plan).flat().filter(x=>x==='bar').length,2);
 assert.ok(P.shopping(1,7,S,pack).flatMap(x=>x[1]).some(e=>e.t==='Protein bars'&&e.qty==='2'));
 let other=0;for(let n=0;n<50;n++)other+=P.fillDay(65,null,S,pack,[]).filter(x=>x!=='bar'&&!P.allowed(by[x],65,pack)).length;assert.ok(other>0);
 assert.equal(P.score({m:[1,1,0,1,1,0],w:4000,vit:true,abs:true},3,4,S.plan[3]),1)}
for(const w of[...pack.workouts,...pack.abs]){const s=build(w),names=(w.sets?w.sets.flatMap(x=>x.items):w.items).map(x=>x.n);console.log(w.name,s.filter(x=>!x.rest).length,'steps',s.reduce((n,x)=>n+x.secs,0),'timed secs');names.forEach(n=>{if(!/^(Run|Jog)/.test(n))assert.ok(MOVES[n],n)})}
// repaired ingredients, abs weeks, swaps, timers
assert.equal(by['salmon-and-goji-berry-curry'].ingredients.length,17);console.log(by['salmon-and-goji-berry-curry'].ingredients.map(i=>i.t).join(' | '));for(const id of['curried-cottage-pie','classic-burger','tom-yum-fragrant-chicken-soup'])console.log(by[id].ingredients.map(i=>i.t||'#'+i.h).join(' | '));
assert.equal(pack.abs.length,11);assert.equal(P.absFor(70,pack.abs).set.week,10);assert.ok(P.absFor(72,pack.abs).set.choose);
for(const rope of[true,false])for(const knees of[true,false])for(const w of[...pack.workouts,...pack.abs]){const a=C.adapt(w,{rope,knees});for(const x of a.sets?a.sets.flatMap(s=>s.items):a.items){assert.ok(MOVES[x.n],x.n);if(!rope)assert.ok(!/Rope|Whips|Slams$/.test(x.n)||['Overhead Slams','Side to Side Slams'].includes(x.n),x.n);if(knees)assert.ok(!/^(Burpees|Jump|High Knees|Run|Jog)/.test(x.n),x.n)}}
for(const x of[...C.WARM.items,...C.COOL.items])assert.ok(MOVES[x.n],x.n);for(const k in LEVELS)assert.ok(MOVES[k],k);
assert.deepEqual(C.timers('Bake for 15-20 minutes, then rest for 5 minutes at 180°C').map(x=>[x.label,x.secs]),[['15 to 20 min',900],['5 min',300]]);
// your own exercise swaps
{const all=w=>w.sets?w.sets.flatMap(s=>s.items):w.items,W=[...pack.workouts,...pack.abs],keys=[...new Set(W.flatMap(all).map(x=>C.family(x.n)))];
 for(const rope of[true,false])for(const knees of[true,false])for(const k of keys){const o=C.options(k,{rope,swaps:{}});assert.ok(o.best.length,k);for(const to of[...o.best,...o.more.flatMap(x=>x[1]),'']){const S={rope,knees,swaps:{[k]:to}};
  for(const w of W){const a=C.adapt(w,S),L=all(a);if(!all(w).length)continue;assert.ok(L.length);for(const x of L){assert.ok(MOVES[x.n],x.n);assert.ok(!/undefined|NaN/.test(x.q||''),x.q);if(x.key)assert.equal(x.key,k);if(!x.key&&x.n!==to)assert.notEqual(C.family(x.was||x.n),k)}assert.ok(build(a).length)}}}
 const S={rope:true,knees:true,swaps:{Burpees:'Push Ups'}};assert.ok(W.flatMap(w=>all(C.adapt(w,S))).every(x=>!/Burpees/.test(x.n)));
 S.swaps={Burpees:'Push Ups','Push Ups':'Plank'};const L=W.flatMap(w=>all(C.adapt(w,S)));assert.ok(L.every(x=>!/Burpees|Push Ups/.test(x.n)));
 assert.equal(C.dose('Battle Rope Whips','Push Ups','100 reps'),'20 reps');assert.equal(C.dose('Burpees','Push Ups','5 reps'),'5 reps');assert.equal(C.dose('Burpees','Plank','10 reps'),'30 seconds');assert.equal(C.dose('Plank','Superman','As long as you can hold'),'As many as you can');assert.equal(C.dose('Leg Raises','Plank','2 sets of 10 reps'),'2 holds of 30 seconds');
 console.log('swap amounts',[...new Set(W.flatMap(w=>all(C.adapt(w,{rope:true,swaps:{Run:'Standing Marches'}}))).filter(x=>x.key).map(x=>x.n+' '+x.q))].join(', '))}
// calories
{const K=await import('../js/kcal.js'),v=ty=>pack.recipes.filter(r=>r.type===ty).map(K.perServing),av=a=>a.reduce((x,y)=>x+y,0)/a.length;for(const x of[...v('meal'),...v('snack')])assert.ok(x>=90&&x<=850,x);console.log('calories: meal',av(v('meal')).toFixed(),'snack',av(v('snack')).toFixed());
 assert.equal(Math.round(K.line('4 egg whites')),68);assert.ok(K.line('250g quinoa cooked (from a sachet)')<330);assert.equal(K.line('200ml of water'),0);
 const me={cm:175,age:40,sex:'m',act:'mid',on:new Date().toISOString().slice(0,10)};assert.equal(Math.round(K.resting(me,80)),1699);const g=K.guide(me,80);assert.equal(g.target,g.need-600);assert.equal(K.guide(me,58).target,K.guide(me,58).need);assert.ok(K.guide({...me,act:'low'},62).target>=1500);assert.equal(K.guide(me,null),null);
 const e=(x,lo,hi)=>{const r=K.estimate(x);assert.ok(r.k>=lo&&r.k<=hi&&!r.miss.length,x+' '+JSON.stringify(r))};e('2 eggs on toast with butter',350,460);e('tea',14,18);e('coffee with milk',14,18);e('tea with 2 sugars',40,55);e('chicken curry with rice',600,760);e('ham and cheese sandwich',350,480);e('half a pizza',550,750);e('10 grapes',30,40);e('small banana, green apple',170,200);e('fish and chips',800,1050);e('200g chicken breast',250,330);e('pint of lager',200,260);e('bottle of budweiser',114,120);e('can of guinness',150,158);e('guinness 0.0',72,78);e('2 cans of guinness',300,316);e('glass of red wine',140,165);e('glass of prosecco',85,95);assert.equal(new Set(K.DRINKS.map(d=>d[0])).size,K.DRINKS.length);assert.equal(K.drinks({bud:2,guin0:1}).k,309);assert.equal(+K.drinks({bud:2,guin0:1}).u.toFixed(1),2.8);e('diet coke',0,2);assert.deepEqual(K.estimate('dragon stew').miss,['dragon stew']);assert.equal(K.brew(),16);assert.equal(K.brew({milk:0,sugar:0}),2);
 assert.equal(K.guide(me,80,[4000,4000]).need,g.need);assert.ok(K.guide(me,80,[4000,4000,4000]).need<3400);assert.equal(K.wholeDay({k:2400,t:1200},1800),2700);
 const D=864e5,n=Date.now();assert.equal(K.weight([{at:n-60*D,kg:99},{at:n-3*D,kg:82},{at:n-D,kg:80}],n),81);assert.equal(K.weight([{at:n-60*D,kg:99}],n),99);
 const L=[{text:'19:05',x0:120,y0:35,x1:250,y1:73},{text:'Steps',x0:731,y0:513,x1:831,y1:548},{text:'8,123',x0:731,y0:566,x1:908,y1:622},{text:'Cal burned',x0:182,y0:1269,x1:379,y1:1297},{text:'® 2,345',x0:89,y0:1322,x1:351,y1:1378}];assert.deepEqual(K.readLines(L,2532),{s:8123,k:2345,t:1145});assert.deepEqual(K.readLines([],2532),{s:null,k:null,t:null})}
// food labels: words with positions, as the reader returns them
{const K=await import('../js/kcal.js'),L=(rows,xs=[100,500,700])=>rows.flatMap((r,i)=>r.flatMap((c,j)=>c?[{text:c,x0:xs[j],x1:xs[j]+c.length*12,y0:i*40,y1:i*40+24}]:[]));
 let r=K.readLabel(L([['Typical','100g','(40g)'],['Energy','1604kJ/379kcal','642kJ/152kcal'],['Fat','2.69','1.0g'],['saturates','0.59','0.2g'],['Carbohydrate','75g','30g'],['sugars','179','6.8g'],['Protein','10g','4.0g']]));assert.deepEqual([r.per100.kcal,r.per100.fat,r.per100.carb,r.per100.pro,r.serv,r.adds],[379,2.6,75,10,40,true]);
 r=K.readLabel(L([['Values','(200g)','100g'],['Energy','268kcal','134kcal'],['Fat','8.2g',''],['Carbohydrate','28.4g',''],['Protein','18.2g','9.1g']]));assert.deepEqual([r.per100.kcal,r.per100.fat,r.per100.carb,r.per100.pro],[134,4.1,14.2,9.1]);
 r=K.readLabel(L([['Size','(55g)'],['Calories','230'],['Fat','8g'],['Carbohydrate','37g'],['Protein','3g']]));assert.deepEqual([r.per100,r.perServ.kcal,r.perServ.carb,r.serv],[null,230,37,55]);
 r=K.readLabel(L([['per','100g'],['Energy','534kcal'],['Fat','3059'],['Protein','7.3g']]));assert.equal(r.per100.fat,undefined);assert.equal(K.readLabel([]).found,0);
 const y=pack.recipes.filter(q=>q.ingredients.some(i=>i.t&&P.dairyYog(i.t)));K.setLite(false);const f=y.map(K.perServing);K.setLite(true);const g=y.map(K.perServing);K.setLite(false);assert.ok(y.length>40&&g.every((v,i)=>v<=f[i])&&g.some((v,i)=>v<f[i]));console.log('yogurt recipes',y.length,'average saving',(f.reduce((n,v,i)=>n+v-g[i],0)/y.length).toFixed(),'most',Math.max(...f.map((v,i)=>v-g[i])));
 assert.equal(P.yogText('3 tablespoons of full fat Greek yogurt OR Greek-style soya-based vegan yogurt',true),'3 tablespoons of fat-free Greek style yogurt OR Greek-style soya-based vegan yogurt');assert.ok(!P.dairyYog('2 tablespoons of Greek-style soya-based vegan yogurt OR'));
 const S={plan:{},lite:true},q=P.shopping(1,1,S,pack,{plan:false,meals:{[y[0].id]:1},items:[]}).flatMap(x=>x[1]);assert.ok(q.some(e=>e.t==='Fat-free Greek style yogurt'))}
// go-to meals and own recipes
{const pk=C.mix({...pack,recipes:[...pack.recipes]},[{id:'my-oats',title:'Oats',type:'snack',n:1,ing:['40g of oats','1 scoop of vanilla protein powder'],steps:['Make this the night before.']}]);const S={style:'full',skip:'',water:4,start:'2027-01-04',log:{},fav:{},plan:{3:['thai-fruit-skewers',null,null,null,null,null]},goto:{0:{id:'my-oats',days:[1,2,3,4,5,6]}}};
 for(let d=1;d<=7;d++)S.plan[d]=P.fillDay(d,S.plan[d],S,pk,[]);assert.deepEqual([1,2,3,4,5,6,7].map(d=>S.plan[d][0]==='my-oats'),[true,true,false,true,true,true,false]);
 assert.ok(P.shopping(1,7,S,pk).flatMap(x=>x[1]).find(e=>e.t==='Protein powder'));assert.ok(C.tonight(S,pk,3).some(x=>x.id==='my-oats'));S.style='shake';S.plan={};S.plan[1]=P.fillDay(1,null,S,pk,[]);assert.equal(S.plan[1][0],'my-oats');assert.equal(S.plan[1][3],'shake')}
// shopping: picked meals, merging, your own items, exports
{const S={plan:{1:[null,null,'chicken-katsu',null,null,null]}},q=(l,n)=>P.shopping(1,1,S,pack,l).flatMap(g=>g[1]).find(e=>e.t===n)?.qty,L=(m,i=[],p=false)=>({plan:p,meals:m,items:i});
 assert.equal(q(L({'chicken-katsu':1}),'Red onions'),'1');assert.equal(q(L({'chicken-katsu':1},['2 red onions'],true),'Red onions'),'3');assert.equal(q(L({}),'Red onions'),undefined);
 assert.equal(q(L({},['2 lemons','Zest and juice of 1 lemon']),'Lemons'),'3');assert.equal(q(L({},['3 teaspoons of cumin','2 tablespoons of ground cumin']),'Ground cumin'),'3 tbsp');assert.equal(q(L({},['½ a red onion','½ a red onion','½ red onion']),'Red onions'),'2');assert.equal(q(L({},['1 tin of chopped tomatoes','200g of chopped tomatoes']),'Chopped tomatoes, tinned'),'2 tins');
 assert.equal(P.shopping(1,1,S,pack,L({},['kitchen roll','Kitchen roll'])).flatMap(g=>g[1]).length,1);
 const all=P.shopping(1,1,S,pack,L(Object.fromEntries(pack.recipes.map(r=>[r.id,1])))).flatMap(g=>g[1]);assert.equal(new Set(all.map(e=>e.k)).size,all.length);console.log('every recipe at once:',all.length,'lines;',all.filter(e=>(e.qty.match(/\+/g)||[]).length>1).map(e=>e.t+': '+e.qty).join(' | '));
 const tx=P.listText(P.shopping(1,1,S,pack,L({'chicken-katsu':1})),true);assert.ok(tx.startsWith('*Shopping list*\n\n*Fruit and veg*\n- '))}
// planning around busy days
{for(let run=0;run<30;run++){const S={style:'full',skip:'',water:4,start:'2027-01-04',log:{2:{m:[0,0,1,0,0,0]}},fav:{},plan:{2:[null,null,'chicken-katsu',null,null,'skip'],3:[null,null,null,null,'thai-sea-bass',null]},goto:{},busy:{2:'busy',3:'out',4:'busy'}};
 C.planWeek(S,pack,1,7,{});assert.equal(S.plan[2][2],'chicken-katsu');assert.equal(S.plan[2][5],'skip');assert.equal(S.plan[3][4],'out');for(let d=1;d<=7;d++){assert.equal(S.plan[d].length,6);assert.ok(S.plan[d].every(Boolean),'day '+d)}
 const M=pack.recipes.filter(r=>r.type==='meal'&&P.allowed(r,4,pack)).map(C.effort).sort((a,b)=>a-b),mid=M[M.length>>1];for(const i of[3,4])assert.ok(C.effort(by[S.plan[4][i]])<=mid,S.plan[4][i]);
 for(const d of[1,2,4,5,6,7])assert.ok(S.plan[d].filter(id=>by[id]?.bread).length<=1);
 const keep=JSON.stringify(S.plan);C.planWeek(S,pack,1,7,{...S.busy});assert.equal(JSON.stringify(S.plan),keep);S.busy={2:'busy',4:'busy'};C.planWeek(S,pack,1,7,{2:'busy',3:'out',4:'busy'});assert.ok(S.plan[3][4]&&S.plan[3][4]!=='out')}
 for(const x of C.FIVE.items)assert.ok(MOVES[x.n],x.n);assert.equal(C.FIVE.items.reduce((n,x)=>n+x.secs,0),300)}
{const{spread,timeline}=await import('../js/film.js').catch(()=>({}));if(spread){const D=Array.from({length:76},(_,i)=>i+1),s=spread(D);assert.equal(s.length,24);assert.equal(s[0],1);assert.equal(s.at(-1),76);assert.equal(new Set(s).size,24);assert.deepEqual(spread([5,12]),[5,12]);assert.ok(timeline(24).total<22);console.log('film',timeline(2).total.toFixed(1),'to',timeline(24).total.toFixed(1),'seconds')}else assert.fail('film.js')}
// pauses: dates move, days map back, calendar splits
P.setPauses([{day:10,n:3}]);const st='2027-01-04';assert.equal(+P.dateOf(st,9),+new Date(2027,0,12));assert.equal(+P.dateOf(st,10),+new Date(2027,0,16));
for(let d=1;d<=76;d++)assert.equal(P.dayOf(st,P.dateOf(st,d)),d);assert.equal(P.dayOf(st,new Date(2027,0,13)),10);assert.equal(P.pauseLeft(st,new Date(2027,0,13)),3);assert.equal(P.pauseLeft(st,new Date(2027,0,15)),1);assert.equal(P.pauseLeft(st,new Date(2027,0,16)),0);
{const S={style:'full',times:['07:30','10:00','12:30','15:30','18:30','21:00'],water:4,start:st,rem:{abs:true,absTime:'07:00'}};const t=P.ics(S,pack);assert.equal(P.alarmCount(t),2);assert.ok(t.includes('COUNT=4')&&t.includes('DTSTART:20270116T070000')&&t.includes('COUNT=33'))}
P.setPauses([]);
{const S={log:{1:{m:[1]},2:{w:500}},plan:{},water:4};assert.deepEqual(C.missed(S,6),{n:3,from:3});assert.equal(C.missed(S,4),null);P.setPauses([{day:3,n:3}]);assert.equal(P.dayOf(st,new Date(2027,0,9)),3);P.setPauses([])}
{const S={style:'full',skip:'',plan:{},water:4,log:{},fav:{'thai-sea-bass':-1}};for(let d=1;d<=76;d++)S.plan[d]=P.fillDay(d,null,S,pack,[]);assert.ok(!Object.values(S.plan).flat().includes('thai-sea-bass'));
 let nights=0;for(let d=1;d<76;d++)nights+=C.tonight(S,pack,d).length;const x=C.prep(S,pack,1,7);console.log('prep',x.batch.length,'batch',x.sides.length,'sides',nights,'evening jobs');assert.ok(x.batch.every(u=>u.spare>=0));
 assert.equal(C.useUp(pack.recipes,'salmon, pak choi')[0].r.id,'salmon-and-pak-choi-with-ginger-and-garlic');
 for(let d=1;d<=7;d++)S.log[d]={m:[1,1,1,1,1,1],w:4000,vit:true,abs:true,ch:true};assert.equal(C.review(S,1).avg,1);assert.equal(C.review(S,1).fix,null);S.log[3].w=0;S.log[4].w=0;S.log[5].w=0;assert.ok(/Water/.test(C.review(S,1).fix))}
const S={style:'full',times:['07:30','10:00','12:30','15:30','18:30','21:00'],water:4,start:'2027-01-04',rem:{meals:true,abs:true,absTime:'07:00',ch:true,chTime:'17:30',chDays:[1,3,5,0],water:true,photo:true,vit:true}};
const t=P.ics(S,pack);fs.writeFileSync('/tmp/t.ics',t);assert.ok(/DTSTART:20270105T070000/.test(t)&&/COUNT=37/.test(t));console.log('calendar events',P.alarmCount(t),'\nAll passed');
