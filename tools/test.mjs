// node tools/test.mjs path/to/programme.redline.json
import fs from 'fs';import assert from 'assert';import * as P from '../js/plan.js';import {build} from '../js/player.js';import {MOVES} from '../js/moves.js';
const pack=JSON.parse(fs.readFileSync(process.argv[2]));const by=Object.fromEntries(pack.recipes.map(r=>[r.id,r]));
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
const S={style:'full',times:['07:30','10:00','12:30','15:30','18:30','21:00'],water:4,start:'2027-01-04',rem:{meals:true,abs:true,absTime:'07:00',ch:true,chTime:'17:30',chDays:[1,3,5,0],water:true,photo:true,vit:true}};
const t=P.ics(S,pack);fs.writeFileSync('/tmp/t.ics',t);assert.ok(/DTSTART:20270105T070000/.test(t)&&/COUNT=37/.test(t));console.log('calendar events',P.alarmCount(t),'\nAll passed');
