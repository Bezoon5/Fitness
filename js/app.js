import {S,save,replaceState,get,put,del,keys,importPack,img,clearUrls,iso} from './store.js';
import {I,esc,toast,dial} from './ui.js';
import {MOVES} from './moves.js';
import {play} from './player.js';
import * as P from './plan.js';
const VERSION='1.2.0';
const $=(q,r=document)=>r.querySelector(q),$$=(q,r=document)=>[...r.querySelectorAll(q)];
const view=$('#view'),tabs=$('#tabs'),sheets=$('#sheet-root');
let pack=null,tab='today',day=1,foodTab='plan',filter={type:'all',phase:0,kind:'all',q:''},shopFrom=null,shopLen=7,newVersion=false;
const clamp=d=>Math.max(1,Math.min(P.DAYS,d)),today=()=>P.dayOf(S.start);
const lg=d=>S.log[d]||={m:[],w:0};const slots=()=>P.SLOTS[S.style];
const rec=id=>pack.recipes.find(r=>r.id===id);const order=()=>S.order||pack.order;
const wk=id=>pack.workouts.find(w=>w.id===id);const chOf=d=>P.challengeNo(d)?wk(order()[P.challengeNo(d)-1]):null;
const nice=(d,o={weekday:'long',day:'numeric',month:'long'})=>P.dateOf(S.start,d).toLocaleDateString('en-GB',o);
const mmss=s=>`${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`;
const FIXED={shake:['Meal replacement shake',I.shake],bar:['Protein bar',I.bar],skip:['Skipped',I.skip]};
const slotRow=(d,i)=>{const ty=slots()[i],id=S.plan[d]?.[i]||(ty==='shake'?'shake':null),r=id&&!FIXED[id]?rec(id):null;return{ty,id,r,title:r?r.title:FIXED[id]?.[0]||`Choose a ${ty}`,pic:r?pic(r.id,'thumb'):FIXED[id]?`<span class="thumb mark">${FIXED[id][1]}</span>`:''}};
const openSlot=(d,i)=>{const x=slotRow(d,i);x.r?recipe(x.id,{d,i}):picker(d,i)};
const setSlot=(d,i,v)=>{const p=slots().map((_,j)=>S.plan[d]?.[j]||null);p[i]=v;S.plan[d]=p;if(v==='skip'&&S.log[d]?.m)S.log[d].m[i]=false;save();closeAll();render(1);toast(v==='skip'?`${nm[slots()[i]]} skipped`:v?`${FIXED[v]?.[0]||rec(v).title} added`:'Slot cleared')};
const nm={snack:'Snack',meal:'Meal',shake:'Shake'};
const tick=(on,a,l)=>`<button class="tick" role="checkbox" aria-checked="${!!on}" aria-label="${esc(l)}" data-tick="${a}"><i>${I.check}</i></button>`;
const pics=r=>$$('[data-img]',r).forEach(async e=>{const u=await img(e.dataset.img);if(u)e.src=u;else e.removeAttribute('src')});
const pic=(id,c)=>`<img class="${c}" alt="" data-img="${esc(id)}:p" src="data:image/gif;base64,R0lGODlhAQABAAAAACw=">`;

const TABS=[['today','Today'],['train','Train'],['food','Food'],['shop','Shop'],['progress','Progress']];
function render(keep){
 const y=scrollY;
 if(!pack){tabs.hidden=true;return welcome()}
 tabs.hidden=false;tabs.innerHTML=TABS.map(([k,l])=>`<button data-tab="${k}" ${tab===k?'aria-current="page"':''}>${I[k]}${l}</button>`).join('');
 $$('button',tabs).forEach(b=>b.onclick=()=>{tab=b.dataset.tab;render();view.focus({preventScroll:true})});
 ({today:vToday,train:vTrain,food:vFood,shop:vShop,progress:vProgress})[tab]();
 if(newVersion){view.insertAdjacentHTML('afterbegin','<button class="update" id="upd"><span>A new version is ready</span><span>Update now</span></button>');$('#upd').onclick=update}
 pics(view);scrollTo(0,keep?y:0)}
const head=(t,r='')=>`<div class="top"><h1>${t}</h1><div class="right">${r}<button class="icon" id="gear" aria-label="Settings">${I.gear}</button></div></div>`;
const wireHead=()=>{$('#gear').onclick=settings};

function welcome(){
 view.innerHTML=`<div class="welcome">${dial(d=>d<31?1:0,0,'')}<h1>Redline</h1><p>76 days of food and training, from idle to redline. Everything stays on this phone and works offline.</p>
 <div class="btns"><button class="btn" id="imp">Load programme file</button></div><p class="soft small" style="margin-top:12px">Choose the file ending in .redline.json. You only do this once.</p></div>`;
 $('#imp').onclick=pickPack}
function pickFile(accept,cb){const i=document.createElement('input');i.type='file';if(accept)i.accept=accept;i.style.display='none';document.body.append(i);i.onchange=()=>{if(i.files[0])cb(i.files[0]);i.remove()};i.click()}
function pickPack(){pickFile('',async f=>{toast('Loading your programme…');const first=!pack;try{pack=await importPack(f);clearUrls();day=clamp(today());sheets.innerHTML='';render();toast(`${pack.recipes.length} recipes and ${pack.workouts.length} challenges loaded`);if(first)setup()}catch(e){toast(e.message)}})}

// ---------- Today
const score=d=>P.score(S.log[d],d,S.water,S.plan[d]);
function vToday(){
 const t=today(),l=lg(day),ph=P.phaseOf(day),pl=S.plan[day]||[],ch=chOf(day),ab=P.isAbs(day)?P.absFor(day,pack.abs):null,phz=pack.phases[ph-1];
 const now=new Date(),hm=now.getHours()*60+now.getMinutes(),mins=x=>{const[a,b]=x.split(':');return a*60+ +b};
 const next=day===t?slots().findIndex((_,i)=>!l.m[i]&&pl[i]!=='skip'&&mins(S.times[i])>=hm-45):-1;
 const before=t<1?`<p class="soft">Starts ${nice(1)}, in ${1-t} day${t===0?'':'s'}</p>`:t>76?'<p class="soft">All 76 days are behind you</p>':'';
 view.innerHTML=`<div class="top"><b style="font-size:19px;font-stretch:80%">Redline</b><div class="right"><button class="icon" id="bell" aria-label="Reminders">${I.bell}</button><button class="icon" id="gear" aria-label="Settings">${I.gear}</button></div></div>
 ${dial(score,day,`Day ${day} of 76. Each tick is a day, and the numbers mark weeks.`)}
 <div class="daynav"><button class="icon" id="prev" aria-label="Previous day" ${day===1?'disabled':''}>${I.back}</button><div class="dayhead"><h1>${nice(day)}</h1>${before||`<p class="soft">${day===t?'Today, ':''}week ${P.weekOf(day)} of 11</p>`}</div><button class="icon" id="nxt" aria-label="Next day" ${day===76?'disabled':''}>${I.fwd}</button></div>
 ${day!==clamp(t)?'<div class="btns"><button class="btn alt" id="back">Back to today</button></div>':''}
 <h2>Eat</h2>${pl.some(Boolean)?'':`<div class="btns" style="margin:0 0 6px"><button class="btn" id="fill">Plan this week’s meals</button></div>`}
 <div>${slots().map((_,i)=>{const x=slotRow(day,i),sk=x.id==='skip';return`<div class="row ${l.m[i]||sk?'done':''} ${i===next?'due':''}"><time>${S.times[i]}</time>${x.pic}<button class="main" data-slot="${i}"><span class="t">${esc(x.title)}</span><span class="s">${i===next?`Next up, ${nm[x.ty].toLowerCase()}`:nm[x.ty]}</span></button>${sk?`<button class="undo" data-un="${i}">Undo</button>`:tick(l.m[i],'m'+i,`${nm[x.ty]} ${i+1} eaten`)}</div>`}).join('')}</div>
 <div class="hrow"><h2>Drink</h2><b>${l.w/1000} of ${S.water} litres</b></div><div class="water"><button class="round" id="wm" aria-label="Remove 250 millilitres">${I.minus}</button><div class="bar" role="progressbar" aria-label="Water" aria-valuemin="0" aria-valuemax="${S.water}" aria-valuenow="${l.w/1000}"><i style="width:${Math.min(100,l.w/S.water/10)}%"></i></div><button class="round" id="wp" aria-label="Add 250 millilitres">${I.plus}</button></div>
 <h2>Train</h2><div>
 ${ab?`<div class="row ${l.abs?'done':''}"><button class="main" data-open="abs"><span class="t">Abs workout</span><span class="s">${ab.set.items.length} exercises${ab.repeat?`, repeating week ${ab.set.week}`:''}</span></button>${tick(l.abs,'abs','Abs workout done')}</div>`:''}
 ${ch?`<div class="row ${l.ch?'done':''}"><button class="main" data-open="${ch.id}"><span class="t">${esc(ch.name)}</span><span class="s">Challenge ${P.challengeNo(day)}. ${esc(ch.summary)}${l.chT?`. Done in ${mmss(l.chT)}`:''}</span></button>${tick(l.ch,'ch','Challenge done')}</div>`:''}
 ${l.ch?`<div class="row ${l.post?'done':''}"><span class="main"><span class="t">Post-workout shake</span><span class="s">Within 30 minutes, on top of your six</span></span>${tick(l.post,'post','Post-workout shake had')}</div>`:''}
 <div class="row ${l.vit?'done':''}"><span class="main"><span class="t">Supplements</span><span class="s">Multivitamin, omega 3, B12</span></span>${tick(l.vit,'vit','Supplements taken')}</div>
 ${P.isPhoto(day)?`<div class="row"><button class="main" id="ph"><span class="t">Progress photo</span><span class="s">Today is a photo day</span></button></div>`:''}</div>
 <div class="note"><b>Days ${phz.from} to ${phz.to}.</b> ${esc(phz.note)}</div><div class="btns"><button class="btn line" id="rl">See the daily rules</button></div>`;
 wireHead();$('#bell').onclick=reminders;
 $('#prev').onclick=()=>{day--;render(1)};$('#nxt').onclick=()=>{day++;render(1)};if($('#back'))$('#back').onclick=()=>{day=clamp(today());render()};
 if($('#fill'))$('#fill').onclick=()=>fillWeek();
 $$('.dial [data-day]').forEach(p=>p.onclick=()=>{day=+p.dataset.day;render(1)});
 $$('[data-slot]').forEach(b=>b.onclick=()=>openSlot(day,+b.dataset.slot));$$('[data-un]').forEach(b=>b.onclick=()=>setSlot(day,+b.dataset.un,null));$('#rl').onclick=rulesSheet;
 $$('[data-tick]').forEach(b=>b.onclick=()=>{const k=b.dataset.tick;if(k[0]==='m'){l.m=slots().map((_,i)=>!!l.m[i]);l.m[+k[1]]=!l.m[+k[1]]}else l[k]=!l[k];if(k==='ch'&&!l.ch){delete l.chT;l.post=false}save();render(1)});
 const w=n=>{l.w=Math.max(0,Math.min(8000,l.w+n));save();render(1)};$('#wm').onclick=()=>w(-250);$('#wp').onclick=()=>w(250);
 $$('[data-open]').forEach(b=>b.onclick=()=>b.dataset.open==='abs'?workout(ab.set,'abs'):workout(wk(b.dataset.open),'ch'));
 if($('#ph'))$('#ph').onclick=()=>{tab='progress';render();$('#shots').scrollIntoView()}}

const RULES=['Water used in shakes, and caffeinated drinks, don’t count towards your daily total.','No white potatoes, and no prepared or deli meats.','Fruit goes in recipes. It isn’t a snack on its own.','Mix shakes with water or unsweetened almond milk only.'];
const ruleList=d=>`<p>${esc(pack.phases[P.phaseOf(d)-1].note)}</p><ul style="padding-left:20px;margin-top:10px">${[...pack.rules,...RULES].map(r=>`<li style="margin:9px 0">${esc(r)}</li>`).join('')}</ul>`;
function rulesSheet(){const p=pack.phases[P.phaseOf(day)-1];sheet(`<h1>Daily rules</h1><p class="soft" style="margin:6px 0 14px">Days ${p.from} to ${p.to}</p>${ruleList(day)}`)}

// ---------- Train
function vTrain(){
 const ch=chOf(day),ab=P.absFor(day,pack.abs),n=P.challengeNo(day);
 const from=Math.max(1,(n-1)*7),done=n?Array.from({length:7},(_,i)=>S.log[from+i]).filter(l=>l?.ch).length:0;
 view.innerHTML=head('Train')+(ch?`<section class="hero"><p style="margin:0">Challenge ${n} of 11</p><h2>${esc(ch.name)}</h2><p>${esc(ch.summary)}. ${done?`Done ${done===1?'once':done+' times'} this week.`:'Not done yet this week.'}</p><button class="btn" id="st">Start ${esc(ch.name)}</button></section>`:'')+
 `<h2>Abs, week ${ab.week}</h2>${ab.repeat?`<p class="soft small">Your cards cover weeks 1 to ${pack.abs.length}, so this repeats week ${ab.set.week}.</p>`:''}
 ${ab.set.items.map(x=>`<button class="ex" data-move="${esc(x.n)}"><b>${esc(x.n)}</b><span>${esc(x.q)}</span></button>`).join('')}<div class="btns"><button class="btn alt" id="sa">Start abs</button></div>
 <h2>All challenges</h2><div>${order().map((id,i)=>{const w=wk(id),b=best(id);return`<div class="row"><time>${i+1}</time><button class="main" data-w="${id}"><span class="t">${esc(w.name)}</span><span class="s">${esc(w.summary)}${b?`. Best ${mmss(b)}`:''}</span></button></div>`}).join('')}</div>
 <div class="btns"><button class="btn line" id="ord">Change challenge order</button></div>`;
 wireHead();if($('#st'))$('#st').onclick=()=>start(ch,'ch');$('#sa').onclick=()=>start(ab.set,'abs');$('#ord').onclick=reorder;
 $$('[data-w]').forEach(b=>b.onclick=()=>workout(wk(b.dataset.w),'ch'));wireMoves(view)}
const best=id=>{const t=Object.values(S.log).filter(l=>l.chId===id&&l.chT).map(l=>l.chT);return t.length?Math.min(...t):0};
const wireMoves=r=>$$('[data-move]',r).forEach(b=>b.onclick=()=>sheet(`<h1>${esc(b.dataset.move)}</h1><p style="margin:14px 0 22px;font-size:19px">${esc(MOVES[b.dataset.move]||'No tip for this one yet.')}</p><a class="btn alt" target="_blank" rel="noopener" href="https://www.youtube.com/results?search_query=${encodeURIComponent('how to '+b.dataset.move+' exercise form')}">Find a video</a>`));
function start(w,kind){play(w,t=>{const d=clamp(today()),l=lg(d);l[kind]=true;if(kind==='ch'){if(t)l.chT=t;l.chId=w.id}save();day=d;sheets.innerHTML='';lock();tab='today';render();toast(`${w.name} saved`)})}
function workout(w,kind){
 const items=w.sets?w.sets.map(s=>`<h2>${esc(s.name)}</h2>`+s.items.map(ex).join('')).join(''):w.items.map(ex).join('');function ex(x){return`<button class="ex" data-move="${esc(x.n)}"><b>${esc(x.n)}</b><span>${esc(x.q||(w.work?w.work+' sec':''))}</span></button>`}
 const s=sheet(`<h1>${esc(w.name)}</h1><p class="soft" style="margin:8px 0 14px">${esc(w.how||w.summary||'')}</p>${items}${w.alt?`<div class="note"><b>If you’re injured.</b> ${esc(w.alt)}</div>`:''}<div class="btns"><button class="btn" id="go">Start ${esc(w.name)}</button></div>`);
 $('#go',s).onclick=()=>start(w,kind);wireMoves(s)}
function reorder(){const o=[...order()],s=sheet('<h1>Challenge order</h1><p class="soft" style="margin:8px 0">The cards aren’t numbered, so the order started as a guess. Move them to match your group’s order.</p><div id="ol"></div>');
 const d=()=>{$('#ol',s).innerHTML=o.map((id,i)=>`<div class="row"><time>${i+1}</time><span class="main t">${esc(wk(id).name)}</span><button class="icon" style="transform:rotate(90deg)" data-u="${i}" aria-label="Move ${esc(wk(id).name)} up" ${i?'':'disabled'}>${I.back}</button><button class="icon" style="transform:rotate(90deg)" data-d="${i}" aria-label="Move ${esc(wk(id).name)} down" ${i<o.length-1?'':'disabled'}>${I.fwd}</button></div>`).join('');
  const mv=(i,j)=>{[o[i],o[j]]=[o[j],o[i]];S.order=[...o];save();d();render(1)};$$('[data-u]',s).forEach(b=>b.onclick=()=>mv(+b.dataset.u,b.dataset.u-1));$$('[data-d]',s).forEach(b=>b.onclick=()=>mv(+b.dataset.d,+b.dataset.d+1))};d()}

// ---------- Food
function fillWeek(clear){const w=Math.floor((day-1)/7)*7,rc=[];for(let d=Math.max(1,w-6);d<=Math.min(76,w+7);d++)rc.push(...(S.plan[d]||[]).filter(Boolean));let gap=0;
 for(let d=w+1;d<=Math.min(76,w+7);d++){if(clear&&!S.log[d]?.m?.some(Boolean))S.plan[d]=(S.plan[d]||[]).map(x=>x==='skip'?x:null);S.plan[d]=P.fillDay(d,S.plan[d],S,pack,rc);gap+=S.plan[d].filter(x=>!x).length}
 save();render(1);toast(gap?`Week planned, with ${gap} slot${gap>1?'s':''} left to choose`:'Week planned. Tap any meal to swap it')}
function exampleWeek(){const w=Math.floor((day-1)/7)*7,e=pack.example[S.style];for(let k=0;k<7&&w+k<76;k++)S.plan[w+k+1]=[...e[k]];save();render(1);toast('Example week added')}
function vFood(){
 view.innerHTML=head('Food')+`<div class="seg">${[['plan','Plan'],['recipes','Recipes'],['swaps','Swaps']].map(([k,l])=>`<button data-f="${k}" aria-pressed="${foodTab===k}">${l}</button>`).join('')}</div><div id="fb"></div>`;
 wireHead();$$('[data-f]').forEach(b=>b.onclick=()=>{foodTab=b.dataset.f;render()});({plan:fPlan,recipes:fRecipes,swaps:fSwaps})[foodTab]($('#fb'))}
function fPlan(el){
 const w=Math.floor((day-1)/7)*7,ds=Array.from({length:7},(_,i)=>w+1+i).filter(d=>d<=76),pl=S.plan[day]||[],any=ds.some(d=>S.plan[d]?.some(Boolean)),bread=pl.filter(id=>id&&rec(id)?.bread).length;
 el.innerHTML=`<div class="daynav"><button class="icon" id="pw" aria-label="Previous week" ${w?'':'disabled'}>${I.back}</button><b>Week ${w/7+1}, days ${ds[0]} to ${ds.at(-1)}</b><button class="icon" id="nw" aria-label="Next week" ${w<70?'':'disabled'}>${I.fwd}</button></div>
 <div class="week">${ds.map(d=>`<button data-d="${d}" aria-pressed="${d===day}" class="${S.plan[d]?.filter(Boolean).length===6?'full':''}" aria-label="${nice(d)}">${nice(d,{weekday:'short'})}<b>${P.dateOf(S.start,d).getDate()}</b></button>`).join('')}</div>
 <div>${slots().map((_,i)=>{const x=slotRow(day,i);return`<div class="row ${x.id==='skip'?'done':''}"><time>${S.times[i]}</time>${x.pic}<button class="main" data-slot="${i}"><span class="t">${esc(x.title)}</span><span class="s">${nm[x.ty]}${x.r?`, ${esc(x.r.serves.toLowerCase())}`:''}</span></button>${x.id?`<button class="icon" data-sw="${i}" aria-label="Change ${esc(x.title)}"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h15M15 4l4 4-4 4M20 16H5M9 12l-4 4 4 4"/></svg></button>`:''}</div>`}).join('')}</div>
 ${bread>1?'<div class="note"><b>Two bread dishes today.</b> The plan allows one wrap, pitta, flatbread or tortilla a day.</div>':''}
 <div class="btns"><button class="btn" id="fw">${any?'Fill empty slots this week':'Plan this week’s meals'}</button></div>
 <div class="btns">${P.phaseOf(day)===2?'<button class="btn line" id="ew">Use the example week</button>':''}${any?'<button class="btn line" id="rw">Shuffle the week</button>':''}</div>
 <label class="setrow" style="margin-top:14px"><span><h3>Plan from every stage</h3><span class="soft small">Off keeps planning to this phase’s recipes</span></span>${sw('any',S.anyStage,'Plan from every stage')}</label><p class="soft small" style="margin-top:14px">Planning keeps to one bread dish a day and turns an evening meal that serves two into the next day’s lunch. Skipped slots stay skipped.${P.phaseOf(day)===4&&!S.anyStage?' You had no meal recipes for days 59 to 72, so meals come from days 45 to 58, minus ingredients missing from the final swap list.':''}</p>`;
 $('[data-sw=any]').onclick=e=>{e.preventDefault();S.anyStage=!S.anyStage;save();render(1)};
 $('#pw').onclick=()=>{day=clamp(w);render(1)};$('#nw').onclick=()=>{day=clamp(w+8);render(1)};$$('.week [data-d]').forEach(b=>b.onclick=()=>{day=+b.dataset.d;render(1)});
 $('#fw').onclick=()=>fillWeek();if($('#ew'))$('#ew').onclick=()=>{if(!any||confirm('Replace this week’s meals with the example week?'))exampleWeek()};if($('#rw'))$('#rw').onclick=()=>{if(confirm('Replace this week’s planned meals? Days you’ve started ticking stay as they are.'))fillWeek(true)};
 $$('[data-slot]').forEach(b=>b.onclick=()=>openSlot(day,+b.dataset.slot));$$('.icon[data-sw]').forEach(b=>b.onclick=()=>picker(day,+b.dataset.sw))}
const KINDS=[['all','Everything'],['veg','No meat or fish'],['poultry','Meat'],['fish','Fish']];
const cards=(L,mark)=>L.length?`<div class="grid">${L.map(r=>`<button class="dish" data-r="${r.id}">${pic(r.id,'')}<b>${esc(r.title)}</b><span>${{meal:'Meal',snack:'Snack',side:'Side or sauce'}[r.type]}${r.serves?', '+esc(r.serves.toLowerCase()):''}${mark&&r.bread?'. Bread dish':''}</span></button>`).join('')}</div>`:'<p class="soft" style="margin-top:20px">Nothing matches. Clear a filter or search for a single ingredient.</p>';
const match=(r,f)=>(f.type==='all'||r.type===f.type)&&(!f.phase||r.phases.includes(f.phase)||r.type==='side')&&(f.kind==='all'||r.kind===f.kind)&&(!f.q||(r.title+' '+r.ingredients.map(i=>i.t||'').join(' ')).toLowerCase().includes(f.q.toLowerCase().trim()));
function fRecipes(el){
 el.innerHTML=`<input type="search" id="q" placeholder="Search dishes or ingredients" aria-label="Search dishes or ingredients" value="${esc(filter.q)}">
 <div class="chips">${[['all','All'],['meal','Meals'],['snack','Snacks'],['side','Sides and sauces']].map(([k,l])=>`<button data-ty="${k}" aria-pressed="${filter.type===k}">${l}</button>`).join('')}</div>
 <div class="two"><select id="ps" aria-label="Phase"><option value="0">Any phase</option>${pack.phases.map((p,i)=>`<option value="${i+1}" ${filter.phase===i+1?'selected':''}>Days ${p.from} to ${p.to}</option>`).join('')}</select><select id="ks" aria-label="Kind">${KINDS.map(([k,l])=>`<option value="${k}" ${filter.kind===k?'selected':''}>${l}</option>`).join('')}</select></div><div id="res"></div>`;
 const d=()=>{$('#res').innerHTML=cards(pack.recipes.filter(r=>match(r,filter)));pics($('#res'));$$('[data-r]').forEach(b=>b.onclick=()=>recipe(b.dataset.r))};d();
 $('#q').oninput=e=>{filter.q=e.target.value;d()};$$('[data-ty]').forEach(b=>b.onclick=()=>{filter.type=b.dataset.ty;$$('[data-ty]').forEach(x=>x.setAttribute('aria-pressed',x===b));d()});$('#ps').onchange=e=>{filter.phase=+e.target.value;d()};$('#ks').onchange=e=>{filter.kind=e.target.value;d()}}
function fSwaps(el){const late=P.phaseOf(day)===4;el.innerHTML=pack.swaps.map(s=>`<h2>${esc(s.title)}</h2><p>${esc(late&&s.late||s.items)}</p><p class="soft small" style="margin-top:6px">${esc(s.guide)}</p>`).join('')+`<h2>Daily rules</h2>${ruleList(day)}`}
function picker(d,i){
 const ty=slots()[i],f={q:'',kind:'all',stage:S.anyStage?'any':'now',type:ty==='shake'?'meal':ty},cur=S.plan[d]?.[i],bread=(S.plan[d]||[]).some((id,j)=>j!==i&&id&&rec(id)?.bread),ph=pack.phases[P.phaseOf(d)-1];
 const quick=[...(ty==='snack'?['bar']:['shake']),'skip'].filter(x=>x!==(cur||(ty==='shake'?'shake':'')));
 const s=sheet(`<h1>Choose a ${ty}</h1><p class="soft" style="margin:4px 0 12px">${nice(d)}, ${S.times[i]}</p>
 <div class="quick">${quick.map(x=>`<button data-qk="${x}"><span class="thumb mark">${FIXED[x][1]}</span><b>${x==='skip'?`Skip this ${ty}`:FIXED[x][0]}</b></button>`).join('')}</div>
 <div class="seg"><button data-st="now" aria-pressed="${f.stage==='now'}">Days ${ph.from} to ${ph.to}</button><button data-st="any" aria-pressed="${f.stage==='any'}">Every stage</button></div>
 <input type="search" id="pq" placeholder="Search dishes or ingredients" aria-label="Search dishes or ingredients">
 <div class="two" style="margin-top:10px"><select id="pt" aria-label="Meals or snacks">${[['meal','Meals'],['snack','Snacks'],['all','Meals and snacks']].map(([k,l])=>`<option value="${k}" ${k===f.type?'selected':''}>${l}</option>`).join('')}</select><select id="pk" aria-label="Kind">${KINDS.map(([k,l])=>`<option value="${k}">${l}</option>`).join('')}</select></div>
 ${bread?'<div class="note">This day already has a bread dish, and the plan allows one. Others are marked.</div>':''}<div id="pr"></div>`);
 const dr=()=>{$('#pr',s).innerHTML=cards(pack.recipes.filter(r=>r.type!=='side'&&(f.stage==='any'||P.allowed(r,d,pack))&&r.id!==cur&&match(r,{phase:0,...f})),bread);pics($('#pr',s));$$('[data-r]',s).forEach(b=>b.onclick=()=>setSlot(d,i,b.dataset.r))};dr();
 $$('[data-qk]',s).forEach(b=>b.onclick=()=>setSlot(d,i,b.dataset.qk));$$('[data-st]',s).forEach(b=>b.onclick=()=>{f.stage=b.dataset.st;$$('[data-st]',s).forEach(x=>x.setAttribute('aria-pressed',x===b));dr()});
 $('#pq',s).oninput=e=>{f.q=e.target.value;dr()};$('#pt',s).onchange=e=>{f.type=e.target.value;dr()};$('#pk',s).onchange=e=>{f.kind=e.target.value;dr()}}
function recipe(id,at){const r=rec(id);if(!r)return;
 const s=sheet(`${pic(id,'photo')}<h1>${esc(r.title)}</h1><p class="soft" style="margin:6px 0 0">${esc(r.serves)}${r.bread?'. Counts as your one bread dish today':''}</p>${r.intro?`<p style="margin-top:12px">${esc(r.intro)}</p>`:''}
 <h2>Ingredients</h2><ul class="ingr">${r.ingredients.map(x=>x.h?`<li class="h">${esc(x.h)}</li>`:`<li>${esc(x.t)}</li>`).join('')}</ul><h2>Method</h2><ol class="steps">${r.steps.map(x=>`<li>${esc(x)}</li>`).join('')}</ol>${r.tip?`<div class="note">${esc(r.tip)}</div>`:''}
 <div class="btns"><button class="btn line" id="orig">Check against the original page</button></div><div id="ob"></div>${at?'<div class="btns"><button class="btn alt" id="swp">Swap</button><button class="btn line" id="skp">Skip this ${slots()[at.i]}</button></div>':''}`);
 $('#orig',s).onclick=async e=>{const u=await img(id+':c');e.target.parentNode.remove();$('#ob',s).innerHTML=u?`<img class="card-scan" alt="Original recipe page for ${esc(r.title)}" src="${u}">`:'<p>No original page for this one.</p>'};if(at){$('#swp',s).onclick=()=>picker(at.d,at.i);$('#skp',s).onclick=()=>setSlot(at.d,at.i,'skip')}}

// ---------- Shop
function vShop(){
 const a=shopFrom??day,b=Math.min(76,a+shopLen-1),G=P.shopping(a,b,S,pack),n=G.reduce((x,g)=>x+g[1].length,0),got=S.shop[a+'-'+b]||={},planned=Array.from({length:b-a+1},(_,i)=>a+i).filter(d=>S.plan[d]?.some(Boolean)).length;
 const left=n-G.flatMap(g=>g[1]).filter(e=>got[e.k]).length;
 view.innerHTML=head('Shop')+`<div class="two" style="margin-top:12px"><label class="f" style="margin:0">From<input type="date" id="sf" value="${iso(P.dateOf(S.start,a))}" min="${S.start}" max="${iso(P.dateOf(S.start,76))}"></label><label class="f" style="margin:0">For<select id="sl">${[1,2,3,4,5,7,14].map(x=>`<option value="${x}" ${x===shopLen?'selected':''}>${x} day${x>1?'s':''}</option>`).join('')}</select></label></div>
 ${n?`<p style="margin-top:16px"><b>${left?`${left} of ${n} left to get`:'Everything ticked off'}</b> <span class="soft">for ${planned} planned day${planned>1?'s':''}</span></p>${G.map(([t,L])=>`<h2>${t}</h2><div>${L.map(e=>`<div class="row ${got[e.k]?'got':''}"><span class="main"><span class="t">${esc(e.t)}${e.qty?`, <span style="display:inline;font-weight:400">${esc(e.qty)}</span>`:""}</span><span class="s">${esc(e.for.size>3?`For ${e.for.size} dishes`:[...e.for].join("; "))}</span></span>${tick(got[e.k],esc(e.k),`Got ${e.t}`)}</div>`).join('')}</div>`).join('')}
 <p class="soft small" style="margin-top:16px">Amounts are added up from the recipes and rounded, so treat them as a guide. A palm means a palm-sized portion.</p><div class="btns"><button class="btn" id="sh">Send list</button><button class="btn line" id="ut">Untick all</button></div>`:`<div style="margin-top:44px"><h2>Nothing to buy yet</h2><p class="soft">Your list builds itself from the meals you plan for these days.</p><div class="btns"><button class="btn" id="gp">Plan meals</button></div></div>`}`;
 wireHead();$('#sf').onchange=e=>{if(!e.target.value)return;const[y,m,d]=e.target.value.split('-').map(Number);shopFrom=clamp(P.dayOf(S.start,new Date(y,m-1,d)));render()};$('#sl').onchange=e=>{shopLen=+e.target.value;render()};
 if($('#gp'))$('#gp').onclick=()=>{day=a;tab='food';foodTab='plan';render()};
 $$('[data-tick]').forEach(x=>x.onclick=()=>{got[x.dataset.tick]=!got[x.dataset.tick];save();render(1)});
 if($('#ut'))$('#ut').onclick=()=>{S.shop[a+'-'+b]={};save();render()};
 if($('#sh'))$('#sh').onclick=()=>shareText(G.map(([t,L])=>{const o=L.filter(e=>!got[e.k]);return o.length?t+'\n'+o.map(e=>'- '+e.t+(e.qty?', '+e.qty:'')).join('\n'):''}).filter(Boolean).join('\n\n'))}
async function shareText(t){try{if(navigator.share)return await navigator.share({text:t})}catch(e){if(e.name==='AbortError')return}try{await navigator.clipboard.writeText(t);toast('List copied')}catch{toast('Could not share the list from this browser')}}

// ---------- Progress
async function vProgress(){
 const t=today(),upto=Math.max(0,Math.min(76,t)),L=Object.entries(S.log),abs=L.filter(([,l])=>l.abs).length,ch=L.filter(([,l])=>l.ch).length,ate=L.reduce((n,[,l])=>n+(l.m||[]).filter(Boolean).length,0);
 let st=0;for(let d=upto;d>0;d--){if(score(d)>=.75)st++;else if(d!==upto)break}
 const b=S.body,pd=Array.from({length:76},(_,i)=>i+1).filter(P.isPhoto);
 view.innerHTML=head('Progress')+dial(score,clamp(t),`${L.filter(([d])=>score(d)>=.75).length} strong days so far`)+
 `<div class="stats"><div><b>${st}</b><span>days in a row at 75% or more</span></div><div><b>${ch}</b><span>challenges finished</span></div><div><b>${abs}</b><span>abs sessions done</span></div></div><p class="soft" style="margin-top:14px">${ate} meals and snacks on plan.</p>
 <h2 id="shots">Photos</h2><p class="soft small">Fridays, plus the last day. They stay on this phone.</p><div class="shots">${pd.map(d=>`<button data-shot="${d}" aria-label="Photo for day ${d}">Day ${d}</button>`).join('')}</div>
 <h2>Measurements</h2><p class="soft small">Optional. Leave either one blank.</p><div class="two" style="margin-top:10px"><input type="number" inputmode="decimal" step="0.1" min="0" id="kg" placeholder="Weight, kg" aria-label="Weight in kilograms"><input type="number" inputmode="decimal" step="0.1" min="0" id="cm" placeholder="Waist, cm" aria-label="Waist in centimetres"></div><div class="btns"><button class="btn alt" id="ab">Add measurement</button></div>
 <div>${[...b].reverse().map((x,i)=>`<div class="row"><span class="main"><span class="t">${[x.kg&&x.kg+' kg',x.cm&&x.cm+' cm waist'].filter(Boolean).join(', ')}</span><span class="s">${new Date(x.at).toLocaleDateString('en-GB',{day:'numeric',month:'long'})}</span></span><button class="icon" data-db="${b.length-1-i}" aria-label="Delete measurement">${I.x}</button></div>`).join('')}</div>`;
 wireHead();$$('.dial [data-day]').forEach(p=>p.onclick=()=>{day=+p.dataset.day;tab='today';render()});
 $('#ab').onclick=()=>{const kg=+$('#kg').value,cm=+$('#cm').value;if(!kg&&!cm)return toast('Enter a weight or a waist measurement first');b.push({at:Date.now(),kg:kg||null,cm:cm||null});save();render(1)};
 $$('[data-db]').forEach(x=>x.onclick=()=>{b.splice(+x.dataset.db,1);save();render(1)});
 $$('[data-shot]').forEach(x=>x.onclick=()=>shot(+x.dataset.shot));
 const have=await keys('shot');for(const d of have){const e=$(`[data-shot="${d}"]`),bf=await get('shot',d);if(e&&bf)e.innerHTML=`<img alt="" src="${URL.createObjectURL(new Blob([bf],{type:'image/jpeg'}))}"><span>Day ${d}</span>`}}
async function shot(d){
 const add=()=>pickFile('image/*',async f=>{try{const u=URL.createObjectURL(f),i=new Image();i.src=u;await i.decode();const k=Math.min(1,1400/Math.max(i.width,i.height)),c=document.createElement('canvas');c.width=i.width*k;c.height=i.height*k;c.getContext('2d').drawImage(i,0,0,c.width,c.height);URL.revokeObjectURL(u);
  const b=await new Promise(r=>c.toBlob(r,'image/jpeg',.85));await put('shot',d,await b.arrayBuffer());closeAll();render(1);toast(`Day ${d} photo saved`)}catch{toast('That photo could not be opened. Try another one.')}});
 const b=await get('shot',d);if(!b)return add();
 const first=(await keys('shot')).sort((a,b)=>a-b)[0],fb=first<d?await get('shot',first):null,u=x=>URL.createObjectURL(new Blob([x],{type:'image/jpeg'}));
 const s=sheet(`<h1>Day ${d}</h1><div class="${fb?'two':''}" style="margin:14px 0">${fb?`<figure><img class="card-scan" alt="Day ${first}" src="${u(fb)}"><figcaption>Day ${first}</figcaption></figure>`:''}<figure><img class="card-scan" alt="Day ${d}" src="${u(b)}"><figcaption>Day ${d}</figcaption></figure></div><div class="btns"><button class="btn alt" id="rp">Replace photo</button><button class="btn line" id="dl">Delete photo</button></div>`);
 $('#rp',s).onclick=add;$('#dl',s).onclick=async()=>{if(confirm(`Delete the day ${d} photo?`)){await del('shot',d);closeAll();render(1)}}}

// ---------- Reminders
const DN=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const sw=(k,on,l)=>`<button class="sw" role="switch" aria-checked="${!!on}" aria-label="${esc(l)}" data-sw="${k}"></button>`;
function reminders(){
 const R=S.rem,s=sheet('');const d=()=>{$('.body',s).innerHTML=`<h1>Reminders</h1><p class="soft" style="margin:8px 0 14px">Your phone’s calendar does the alerting, so reminders arrive even when Redline is closed.</p>
 <div class="setrow"><span><h3>Abs workouts</h3><span class="soft small">Every other day</span></span><input type="time" id="at" value="${R.absTime}" aria-label="Abs time">${sw('abs',R.abs,'Abs reminders')}</div>
 <div class="setrow"><span><h3>Challenges</h3><span class="soft small">Names the week’s challenge</span></span><input type="time" id="ct" value="${R.chTime}" aria-label="Challenge time">${sw('ch',R.ch,'Challenge reminders')}</div>
 ${R.ch?`<div class="week" role="group" aria-label="Challenge days">${[1,2,3,4,5,6,0].map(x=>`<button style="min-height:46px" data-dn="${x}" aria-pressed="${R.chDays.includes(x)}">${DN[x]}</button>`).join('')}</div>`:''}
 <div class="setrow"><span><h3>Meals and snacks</h3><span class="soft small">Six a day, at your meal times</span></span>${sw('meals',R.meals,'Meal reminders')}</div>
 <div class="setrow"><span><h3>Water</h3><span class="soft small">Four nudges a day</span></span>${sw('water',R.water,'Water reminders')}</div>
 <div class="setrow"><span><h3>Supplements</h3><span class="soft small">With your first meal</span></span>${sw('vit',R.vit,'Supplement reminders')}</div>
 <div class="setrow"><span><h3>Progress photos</h3><span class="soft small">Fridays, 07:15</span></span>${sw('photo',R.photo,'Photo reminders')}</div>
 <div class="btns"><button class="btn" id="cal">Add to my calendar</button></div>
 <h2>Adding them on iPhone</h2><ol class="steps" style="margin-top:12px"><li>Tap Add to my calendar, then Save to Files.</li><li>Open the saved file in the Files app and tap Add All.</li><li>Choose New Calendar and call it Redline. If your times change, delete that calendar and add them again.</li></ol>
 ${'Notification'in window?`<div class="setrow"><span><h3>Alerts while Redline is open</h3><span class="soft small">Useful with the phone propped up in the kitchen</span></span>${sw('_open',S.alerts,'Alerts while open')}</div>`:''}`;
 $$('[data-sw]',s).forEach(b=>b.onclick=async()=>{const k=b.dataset.sw;if(k==='_open'){if(!S.alerts&&await Notification.requestPermission()!=='granted')return toast('Notifications are blocked. Allow them in your phone’s settings.');S.alerts=!S.alerts}else R[k]=!R[k];save();d()});
 $('#at',s).onchange=e=>{if(e.target.value){R.absTime=e.target.value;save()}};$('#ct',s).onchange=e=>{if(e.target.value){R.chTime=e.target.value;save()}};
 $$('[data-dn]',s).forEach(b=>b.onclick=()=>{const x=+b.dataset.dn;R.chDays=R.chDays.includes(x)?R.chDays.filter(y=>y!==x):[...R.chDays,x];save();d()});
 $('#cal',s).onclick=async()=>{const t=P.ics(S,pack,clamp(today()));if(!P.alarmCount(t))return toast('Turn on at least one reminder first');await sendFile('redline-reminders.ics',t,'text/calendar')}};d()}
async function sendFile(name,text,type){const f=new File([text],name,{type});try{if(navigator.canShare?.({files:[f]}))return await navigator.share({files:[f]})}catch(e){if(e.name==='AbortError')return}
 const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),6e4);toast(`${name} saved`)}
const fired=new Set();setInterval(async()=>{if(!S.alerts||!pack||!('Notification'in window)||Notification.permission!=='granted')return;const n=new Date(),d=today();if(d<1||d>76)return;const hm=`${String(n.getHours()).padStart(2,'0')}:${String(n.getMinutes()).padStart(2,'0')}`,R=S.rem,o=[];
 if(R.meals){const i=S.times.indexOf(hm);if(i>=0&&S.plan[d]?.[i]!=='skip'){const r=rec(S.plan[d]?.[i]);o.push(r?r.title:`${nm[slots()[i]]} time`)}}if(R.abs&&hm===R.absTime&&P.isAbs(d))o.push('Abs workout');if(R.ch&&hm===R.chTime&&R.chDays.includes(n.getDay())&&chOf(d))o.push(`Challenge: ${chOf(d).name}`);
 for(const t of o){const k=d+hm+t;if(fired.has(k))continue;fired.add(k);const g=await navigator.serviceWorker?.getRegistration();g?g.showNotification('Redline',{body:t,icon:'icons/icon-192.png'}):toast(t)}},15000);

// ---------- Settings
function setup(){settings(true)}
function settings(first){first=first===true;
 const s=sheet(''),m=x=>{const[p,q]=x.split(':');return p*60+ +q},go=(id,t,sub)=>`<button class="setrow go" id="${id}"><span><h3>${t}</h3><span class="soft small">${sub}</span></span>${I.fwd}</button>`;
 const start=()=>`<label class="f">Day 1<small>Mondays line up with the Friday photo days</small><input type="date" id="sd" value="${S.start}"></label>
 <label class="f">Eating style<select id="sy"><option value="full">3 meals and 3 snacks</option><option value="shake" ${S.style==='shake'?'selected':''}>2 shakes, 2 meals and 2 snacks</option></select></label>
 <label class="f">Daily water<small>The plan suggests 3 litres for women and 4 for men</small><select id="wa">${[2,2.5,3,3.5,4].map(x=>`<option value="${x}" ${S.water===x?'selected':''}>${x} litres</option>`).join('')}</select></label>`;
 const planning=()=>`<label class="f">Protein bars<small>How many snacks a week the planner can fill with a bar. You can always add one yourself</small><select id="br">${[0,1,2,3,4,5,6,7].map(x=>`<option value="${x}" ${S.bars===x?'selected':''}>${x||'None'}${x?' a week':''}</option>`).join('')}</select></label>
 <label class="f">Leave out these ingredients<small>Separate with commas. Meal planning skips recipes that mention them, but always check labels for allergies</small><input type="text" id="sk" value="${esc(S.skip)}" placeholder="mushroom, prawn"></label>`;
 const times=()=>{const bad=S.times.slice(1).some((t,i)=>{const g=m(t)-m(S.times[i]);return g<120||g>240});return slots().map((t,i)=>`<div class="setrow"><span>${nm[t]}</span><input type="time" data-tm="${i}" value="${S.times[i]}" aria-label="${nm[t]} ${i+1} time"></div>`).join('')+(bad?'<div class="note">The plan asks for 2 to 4 hours between each one. At least one gap is outside that.</div>':'')};
 const d=()=>{const y=s.scrollTop;$('.body',s).innerHTML=first?`<h1>Set your start</h1>${start()}${planning()}<h2>Meal times</h2>${times()}<div class="btns"><button class="btn" id="ok">Start with these</button></div>`:
 `<h1>Settings</h1><section class="appbox"><img src="icons/icon-192.png" alt="" width="56" height="56"><span><h3>Redline ${VERSION}</h3><span class="soft small" id="us" role="status">${newVersion?'A new version is ready':'Check whether there’s a newer version'}</span></span></section><div class="btns" style="margin-top:10px"><button class="btn ${newVersion?'':'alt'}" id="cu">${newVersion?'Update now':'Check for updates'}</button></div>
 <h2>Your plan</h2>${start()}<h2>Meal planning</h2><div class="setrow"><span><h3>Plan from every stage</h3><span class="soft small">Off keeps planning to each phase’s recipes</span></span>${sw('any2',S.anyStage,'Plan from every stage')}</div>${planning()}
 <h2>Meal times</h2>${times()}
 <h2>Reminders and training</h2>${go('rm','Reminders','Alerts for workouts, meals, water and photos')}${go('co','Challenge order','Match the order your group used')}${go('dr','Daily rules','What the plan asks for each day')}
 <h2>Your data</h2>${go('bk','Save a backup','Your plan, ticks and measurements, not photos')}${go('rs','Restore a backup','Replaces what’s in the app now')}${go('np','Load a programme file','For new recipes or workouts. Your ticks stay')}
 <p class="soft small" style="margin-top:14px">Everything is stored on this phone. Deleting the app deletes it, so save a backup now and then.</p>`;
 s.scrollTop=y;
 $('#sd',s).onchange=e=>{if(!e.target.value)return;S.start=e.target.value;save();day=clamp(today());render()};
 $('#sy',s).onchange=e=>{S.style=e.target.value;for(const k in S.plan)S.plan[k]=P.SLOTS[S.style].map((t,i)=>S.plan[k][i]==='skip'?'skip':t==='shake'?'shake':S.plan[k][i]==='bar'&&t==='snack'?'bar':S.plan[k][i]&&S.plan[k][i]!=='shake'&&rec(S.plan[k][i])?.type===t?S.plan[k][i]:null);save();d();render()};
 $('#wa',s).onchange=e=>{S.water=+e.target.value;save();render(1)};$('#br',s).onchange=e=>{S.bars=+e.target.value;save()};$('#sk',s).onchange=e=>{S.skip=e.target.value;save()};
 $$('[data-tm]',s).forEach(x=>x.onchange=()=>{if(x.value){S.times[+x.dataset.tm]=x.value;save();d();render(1)}});
 if(first){$('#ok',s).onclick=()=>{closeAll();render()};return}
 $('#cu',s).onclick=async e=>{const b=e.currentTarget,u=$('#us',s);if(newVersion)return update();b.disabled=true;b.textContent='Checking…';
  try{const v=await latest();if(v!==VERSION){newVersion=true;u.textContent=`Version ${v} is ready`;b.textContent='Update now';b.classList.remove('alt');render(1)}else{u.textContent='You have the latest version';b.textContent='Check for updates'}}
  catch{u.textContent='Couldn’t check. You need to be online';b.textContent='Try again'}b.disabled=false};
 $('[data-sw=any2]',s).onclick=()=>{S.anyStage=!S.anyStage;save();d();render(1)};
 $('#rm',s).onclick=reminders;$('#co',s).onclick=reorder;$('#dr',s).onclick=rulesSheet;$('#np',s).onclick=pickPack;$('#bk',s).onclick=()=>sendFile(`redline-backup-${iso(new Date())}.json`,JSON.stringify({format:'redline-backup',state:S}),'application/json');
 $('#rs',s).onclick=()=>pickFile('',async f=>{try{const x=JSON.parse(await f.text());if(x.format!=='redline-backup'||!x.state?.start)throw 0;if(!confirm('Replace everything in the app with this backup?'))return;replaceState(x.state);day=clamp(today());closeAll();render();toast('Backup restored')}catch{toast('That is not a Redline backup file')}})};d()}

// ---------- Sheets
const lock=()=>document.body.style.overflow=sheets.children.length?'hidden':'';
function sheet(html){const el=document.createElement('div'),from=document.activeElement;el.className='sheet';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.innerHTML=`<div class="in"><div class="bar"><button class="icon" aria-label="Close">${I.back}</button></div><div class="body">${html}</div></div>`;
 el._close=()=>{el.remove();lock();from?.focus?.({preventScroll:true})};$('.bar button',el).onclick=el._close;sheets.append(el);lock();pics(el);$('.bar button',el).focus({preventScroll:true});return el}
const closeAll=()=>{sheets.innerHTML='';lock()};
addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#player-root').children.length)sheets.lastElementChild?._close()});

// ---------- Start and updates
const wait=ms=>new Promise(r=>setTimeout(r,ms));
// Wait for the new version to finish downloading before reloading, so an update never half-applies.
async function update(){toast('Updating…');try{const r=await navigator.serviceWorker?.getRegistration();if(r){await r.update();const w=r.installing||r.waiting;
 if(w&&w.state!=='activated')await Promise.race([new Promise(ok=>w.addEventListener('statechange',()=>w.state==='activated'&&ok())),wait(20000)])}}catch{return toast('The update could not download. Check your connection and try again')}location.reload()}
async function latest(){const r=await fetch('version.json?'+Date.now(),{cache:'no-store'});if(!r.ok)throw 0;return(await r.json()).version}
async function check(){try{if(await latest()!==VERSION&&!newVersion){newVersion=true;if(pack&&!sheets.children.length&&!$('#player-root').children.length)render(1)}}catch{}}
let last=iso(new Date());document.addEventListener('visibilitychange',()=>{if(document.visibilityState!=='visible')return;check();const n=iso(new Date());if(n!==last){last=n;day=clamp(today());if(pack&&!sheets.children.length&&!$('#player-root').children.length)render()}});
(async()=>{try{pack=await get('kv','pack')}catch{toast('This browser is blocking storage, so Redline cannot save anything.')}day=clamp(today());render();check();if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{})})();
