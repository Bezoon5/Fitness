import {S,save,replaceState,get,put,del,keys,importPack,img,clearUrls,dropUrl,iso} from './store.js';
import {I,esc,toast,dial,pt,ang} from './ui.js';
import {MOVES,LEVELS} from './moves.js';
import * as C from './coach.js';
import {cook} from './cook.js';
import {camera,canCamera} from './camera.js';
import {film,canFilm,spread} from './film.js';
import {play} from './player.js';
import * as P from './plan.js';
const VERSION='2.1.0';
const $=(q,r=document)=>r.querySelector(q),$$=(q,r=document)=>[...r.querySelectorAll(q)];
const view=$('#view'),tabs=$('#tabs'),sheets=$('#sheet-root');
let pack=null,tab='today',day=1,foodTab='plan',filter={type:'all',phase:0,kind:'all',q:''},shopFrom=null,shopLen=7,newVersion=false,peek=false;
const sync=()=>P.setPauses(S.pauses);sync();
const clamp=d=>Math.max(1,Math.min(P.DAYS,d)),today=()=>P.dayOf(S.start);
const lg=d=>S.log[d]||={m:[],w:0};const slots=()=>P.SLOTS[S.style];
const rec=id=>pack.recipes.find(r=>r.id===id);const order=()=>S.order||pack.order;
const wk=id=>pack.workouts.find(w=>w.id===id);const chOf=d=>P.challengeNo(d)?wk(order()[P.challengeNo(d)-1]):null;
const nice=(d,o={weekday:'long',day:'numeric',month:'long'})=>P.dateOf(S.start,d).toLocaleDateString('en-GB',o);
const absOf=d=>{const x=P.absFor(d,pack.abs);return x.set.choose?{...x,choose:true,set:pack.abs.find(y=>y.week===(S.abs11||10))}:x};
const mmss=s=>`${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`;
const FIXED={shake:['Meal replacement shake',I.shake],bar:['Protein bar',I.bar],skip:['Skipped',I.skip],out:['Eating out',I.out]};
const slotRow=(d,i)=>{const ty=slots()[i],id=S.plan[d]?.[i]||(ty==='shake'?'shake':null),r=id&&!FIXED[id]?rec(id):null;return{ty,id,r,title:r?r.title:FIXED[id]?.[0]||`Choose a ${ty}`,pic:r?pic(r.id,'thumb'):FIXED[id]?`<span class="thumb mark">${FIXED[id][1]}</span>`:''}};
const openSlot=(d,i)=>{const x=slotRow(d,i);x.r?recipe(x.id,{d,i}):x.id==='out'?outSheet(d,i):picker(d,i)};
// Do it straight away and offer a way back, instead of asking first
const undoable=()=>{const was=JSON.stringify(S);return()=>{replaceState(JSON.parse(was));sync();C.mix(pack,S.mine);closeAll();render(1)}};
const setSlot=(d,i,v)=>{const undo=undoable();const p=slots().map((_,j)=>S.plan[d]?.[j]||null);p[i]=v;S.plan[d]=p;if(v==='skip'&&S.log[d]?.m)S.log[d].m[i]=false;save();closeAll();render(1);toast(v==='skip'?`${nm[slots()[i]]} skipped`:v?`${FIXED[v]?.[0]||rec(v).title} added`:'Slot cleared',undo)};
const nm={snack:'Snack',meal:'Meal',shake:'Shake'};
const tick=(on,a,l)=>`<button class="tick" role="checkbox" aria-checked="${!!on}" aria-label="${esc(l)}" data-tick="${a}"><i>${I.check}</i></button>`;
const pics=r=>$$('[data-img]',r).forEach(async e=>{const u=await img(e.dataset.img);if(u)e.src=u;else e.removeAttribute('src')});
const pic=(id,c)=>rec(id)?.mine&&!rec(id).pic?c==='photo'?'':`<span class="${c||'nopic'} mark">${I.food}</span>`:`<img class="${c}" alt="" data-img="${esc(id)}:p" src="data:image/gif;base64,R0lGODlhAQABAAAAACw=">`;

const TABS=[['today','Today'],['train','Train'],['food','Food'],['shop','Shop'],['progress','Progress']];
function render(keep){
 const y=scrollY;
 if(!pack){tabs.hidden=true;return welcome()}
 tabs.hidden=false;tabs.innerHTML=TABS.map(([k,l])=>`<button data-tab="${k}" ${tab===k?'aria-current="page"':''}>${I[k]}${l}</button>`).join('');
 $$('button',tabs).forEach(b=>b.onclick=()=>{tab=b.dataset.tab;peek=false;$('#toast').classList.remove('on');render();view.focus({preventScroll:true})});
 ({today:today()>76&&!peek?vKeep:vToday,train:vTrain,food:vFood,shop:vShop,progress:vProgress})[tab]();
 if(newVersion){view.insertAdjacentHTML('afterbegin','<button class="update" id="upd"><span>A new version is ready</span><span>Update now</span></button>');$('#upd').onclick=update}
 pics(view);scrollTo(0,keep?y:0);$('#title')?._draw?.()}
const head=(t,r='')=>`<div class="top"><h1>${t}</h1><div class="right">${r}<button class="icon" id="gear" aria-label="Settings">${I.gear}</button></div></div>`;
const wireHead=()=>{$('#gear').onclick=settings};

function welcome(){
 view.innerHTML=`<div class="welcome">${dial(d=>d<31?1:0,0,'')}<h1>Redline</h1><p>76 days of food and training, from idle to redline. Everything stays on this phone and works offline.</p>
 <div class="btns"><button class="btn" id="imp">Load programme file</button></div><p class="soft small" style="margin-top:12px">Choose the file ending in .redline.json. You only do this once.</p></div>`;
 $('#imp').onclick=pickPack}
function pickFile(accept,cb,capture){const i=document.createElement('input');i.type='file';if(accept)i.accept=accept;if(capture)i.setAttribute('capture',capture);i.style.display='none';document.body.append(i);i.onchange=()=>{if(i.files[0])cb(i.files[0]);i.remove()};i.click()}
function pickPack(){pickFile('',async f=>{toast('Loading your programme…');const first=!pack;try{pack=C.mix(C.repair(await importPack(f)),S.mine);clearUrls();day=clamp(today());sheets.innerHTML='';render();toast(`${pack.recipes.length} recipes and ${pack.workouts.length} challenges loaded`);if(first)setup()}catch(e){toast(e.message)}})}

// ---------- Title screen
const streak=()=>{const u=clamp(today());let n=0;for(let d=today()<1?0:u;d>0;d--){if(score(d)>=.75)n++;else if(d!==u)break}return n};
// One set of numbers for the title screen and the shared picture
const MILE={8:'One week done',20:'A quarter of the way',31:'First stage done',38:'Halfway there',45:'Second stage done',57:'Three quarters done',59:'Into the redline',70:'Last week',76:'The last day'};
function glance(){const t=today(),d=clamp(t),mean=(x,y)=>{let n=0;for(let i=x;i<=y;i++)n+=score(i);return n/(y-x+1)};
 if(t>76){const now=new Date(),mon=new Date(now);mon.setDate(now.getDate()-(now.getDay()+6)%7);const W=Array.from({length:7},(_,i)=>{const x=new Date(mon);x.setDate(mon.getDate()+i);return S.keep[iso(x)]||{}});
  return{t,d:76,done:true,bars:KEEP.map(([k,n])=>{const c=W.filter(x=>x[k]).length;return[n,Math.min(1,c/S.goal[k]),`${c} of ${S.goal[k]}`]}),line:'76 days done. Five on, two off.'.replace('Five',['','One','Two','Three','Four','Five','Six','Seven'][S.on.length]).replace('two',['none','one','two','three','four','five','six'][7-S.on.length])}}
 const wa=Math.floor((d-1)/7)*7+1,td=t<1?0:score(d),wk=t<1?0:mean(wa,d),all=t<1?0:mean(1,d),st=streak(),left=P.pauseLeft(S.start);
 return{t,d,st,bars:[['Today',td,t<1?'0':`${P.count(S.log[d]||{m:[],w:0},d,S.water,S.plan[d]).done} of ${P.count(S.log[d]||{m:[],w:0},d,S.water,S.plan[d]).all}`],['This week',wk,pct(wk)],['So far',all,pct(all)]],
  line:t<1?`Starts ${nice(1)}, in ${1-t} day${t===0?'':'s'}`:left?`Paused. Day ${d} starts on ${nice(d)}`:MILE[t]?MILE[t]:st>1?`${st} strong days in a row`:t===1?'Day one. Off you go':`${77-d} day${d===76?'':'s'} to go`}}
function nextUp(){const t=today();if(t<1||t>76||P.pauseLeft(S.start))return'';const l=S.log[t]||{},n=new Date(),hm=n.getHours()*60+n.getMinutes(),m=x=>{const[p,q]=x.split(':');return p*60+ +q};
 const i=slots().findIndex((_,i)=>!l.m?.[i]&&S.plan[t]?.[i]!=='skip'&&m(S.times[i])>=hm-45);if(i>=0){const x=slotRow(t,i);return`Next: ${x.id?x.title:nm[x.ty].toLowerCase()} at ${S.times[i]}`}
 return P.isAbs(t)&&!l.abs?'Abs still to do today':(l.w||0)<S.water*1000?`${+(S.water-(l.w||0)/1000).toFixed(2)} litres of water to go`:'Everything done for today'}
function titleScreen(){
 if(!pack||$('#title'))return;const from=document.activeElement,el=document.createElement('div');el.id='title';el.tabIndex=-1;el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label','Redline. Your progress');
 const still=matchMedia('(prefers-reduced-motion: reduce)').matches,close=()=>{el._draw=null;el.classList.add('bye');lock();setTimeout(()=>el.remove(),still?0:220);from?.focus?.({preventScroll:true})};
 const draw=first=>{const g=glance(),paused=P.pauseLeft(S.start),A=paused?null:nextAction(),act=A&&A.k!=='done',nx=act?'':nextUp(),low=act&&A.k!=='water'&&(S.log[g.t]?.w||0)<S.water*1000,y=el.scrollTop;
  const why=S.why&&(g.t<=1||MILE[g.t]||(!paused&&C.missed(S,g.t)));
  el.classList.toggle('still',!first);
  el.innerHTML=`<div class="in"><h1>Redline</h1><div class="${first?'sweep':''}">${dial(d=>g.t<1?0:score(d),g.d,`Day ${g.d} of 76`)}</div><p class="line">${esc(g.line)}</p>${why?`<p class="why">“${esc(S.why)}”</p>`:''}
 <div class="gl">${g.bars.map(([n,v,x])=>`<div><span>${n}</span><i><b style="--w:${Math.round(Math.min(1,v)*100)}%"></b></i><strong>${x}</strong></div>`).join('')}</div>
 ${act?`<section class="tnow" aria-label="Next"><div class="row">${A.pic||''}<span class="main"><span class="s">${esc(A.when)}</span><span class="t">${esc(A.title)}</span></span></div><div class="btns"><button class="btn" id="tdo">${esc(A.go)}</button>${low?`<button class="btn alt" id="twa" aria-label="Add 250 millilitres of water. ${(S.log[g.t]?.w||0)/1000} of ${S.water} litres so far">${I.drop}+250 ml</button>`:''}</div></section>`:nx?`<p class="soft nx">${esc(nx)}</p>`:''}</div>
 <div class="foot ${act?'pair':''}"><button class="${act?'plain':'btn'}" id="tgo">${g.t<1?'Get ready':g.done?'Keep going':'Go to today'}</button><button class="plain" id="tsh">${act?'Share progress':'Share my progress'}</button></div>`;
  pics(el);el.scrollTop=y;
  $('#tgo',el).onclick=()=>{tab='today';peek=false;day=clamp(today());render();close()};$('#tsh',el).onclick=shareCard;
  if(act)$('#tdo',el).onclick=()=>{if(A.k==='water'||(A.k==='meal'&&A.done)){A.do();el.focus({preventScroll:true})}else{tab='today';peek=false;day=clamp(today());render();close();A.do()}};
  if(low)$('#twa',el).onclick=()=>{mark('w');$('#twa',el)?.focus({preventScroll:true})};
  return g};
 const g=draw(true);el._draw=()=>draw(false);document.body.append(el);document.body.style.overflow='hidden';
 // One position drives both the needle and the number, so they always agree and finish on the right day
 const big=$('.big',el),nd=$('.needle',el);if(!g.done&&!still){const UP=940,HOLD=120,DOWN=940,ease=p=>(1-Math.cos(Math.PI*p))/2;let t0;
  const at=v=>{nd.setAttribute('transform',`rotate(${((v-g.d)/75*270).toFixed(2)} 170 170)`);big.textContent=Math.round(v)};
  const f=n=>{if(!nd.isConnected)return;t0??=n;const e=n-t0;if(e>=UP+HOLD+DOWN){nd.removeAttribute('transform');big.textContent=g.d;return}
   at(e<UP?1+75*ease(e/UP):e<UP+HOLD?76:76-(76-g.d)*ease((e-UP-HOLD)/DOWN));requestAnimationFrame(f)};at(1);requestAnimationFrame(f)}
 el.focus({preventScroll:true});el._close=close}
// Fills a phone screen (9:16). Nothing private such as weight or photos goes on it.
async function shareCard(){
 const g=glance(),c=document.createElement('canvas'),x=c.getContext('2d'),W=1080,H=1920,INK='#121a21',SOFT='#4d5b66',RED='#cf1230',TEAL='#0a5f80';c.width=W;c.height=H;await Promise.all(['italic 700','700'].map(f=>document.fonts.load(f+' 90px "Instrument Sans"'))).catch(()=>{});
 const F=(s,w=700,it='')=>x.font=`${it} ${w} ${s}px "Instrument Sans", sans-serif`,say=(t,px,py,s,w,col,it,max=920)=>{do F(s,w,it);while(x.measureText(t).width>max&&(s-=2)>20);x.fillStyle=col;x.fillText(t,px,py)};
 x.fillStyle='#eceff2';x.fillRect(0,0,W,H);x.fillStyle=RED;x.fillRect(0,0,W,24);x.textAlign='center';try{x.fontStretch='extra-condensed'}catch{}say('Redline',W/2,240,150,700,INK,'italic');
 const k=3.05,ox=W/2-170*k,oy=275,X=p=>ox+p[0]*k,Y=p=>oy+p[1]*k,ln=(a,r0,r1,col,w)=>{const p=pt(r0,a),q=pt(r1,a);x.strokeStyle=col;x.lineWidth=w*k;x.beginPath();x.moveTo(X(p),Y(p));x.lineTo(X(q),Y(q));x.stroke()};
 for(let d=1;d<=76;d++){const hot=d>=59,s=g.t<1?0:score(d);ln(ang(d),124,150,hot?'#e9b3bd':'#c2cbd3',4.6);if(s>0)ln(ang(d),124,124+26*Math.min(1,s),hot?RED:TEAL,4.6)}
 x.strokeStyle=RED;x.lineWidth=3*k;x.beginPath();x.arc(ox+170*k,oy+170*k,157*k,ang(58.5),ang(76.3));x.stroke();
 for(let w=1;w<=11;w++){const p=pt(103,ang(w*7-3));say(String(w),X(p),Y(p)+5*k,44,600,SOFT)}
 if(!g.done){const a=ang(g.d);x.fillStyle=RED;x.beginPath();[pt(163,a-.013),pt(115,a-.05),pt(115,a+.05),pt(163,a+.013)].forEach((p,i)=>x[i?'lineTo':'moveTo'](X(p),Y(p)));x.fill()}
 say(String(g.d),W/2-10,oy+200*k,290,700,INK,'italic');try{x.fontStretch='normal'}catch{}say(g.done?'days finished':'day of 76',W/2,oy+226*k+8,46,500,SOFT);
 say(g.line,W/2,1250,66,700,INK);
 g.bars.forEach(([n,v,t],i)=>{const y=1375+i*96;x.textAlign='left';say(n,80,y+15,44,600,INK,'',262);x.fillStyle='#dfe5ea';x.beginPath();x.roundRect(370,y-20,450,40,20);x.fill();if(v>0){x.fillStyle=TEAL;x.beginPath();x.roundRect(370,y-20,Math.max(40,450*Math.min(1,v)),40,20);x.fill()}x.textAlign='right';say(t,1000,y+17,50,700,INK,'',165)});
 const L=Object.entries(S.log),n=f=>L.filter(f).length;x.textAlign='center';
 [[n(([d])=>score(+d)>=.75),'strong days'],[n(([,l])=>l.ch),'challenges'],[n(([,l])=>l.abs),'abs sessions']].forEach(([v,t],i)=>{const cx=80+920/6*(2*i+1);try{x.fontStretch='extra-condensed'}catch{}say(String(v),cx,1755,110,700,TEAL,'italic');try{x.fontStretch='normal'}catch{}say(t,cx,1812,38,500,SOFT,'',290)});
 await sharePng(c,`redline-day-${g.d}.png`,'Progress picture saved')}

// ---------- Today
const score=d=>P.score(S.log[d],d,S.water,S.plan[d]);
function vToday(){
 const t=today(),l=lg(day),ph=P.phaseOf(day),pl=S.plan[day]||[],ch=chOf(day),ab=P.isAbs(day)?absOf(day):null,phz=pack.phases[ph-1];
 const now=new Date(),hm=now.getHours()*60+now.getMinutes(),mins=x=>{const[a,b]=x.split(':');return a*60+ +b};
 const next=day===t?slots().findIndex((_,i)=>!l.m[i]&&pl[i]!=='skip'&&mins(S.times[i])>=hm-45):-1,A=day===t&&!P.pauseLeft(S.start)?nextAction():null,c=P.count(l,day,S.water,pl);
 const before=t<1?`Starts in ${1-t} day${t===0?'':'s'}`:t>76?'Finished':`${c.done} of ${c.all} done`;
 view.innerHTML=`<div class="top"><button class="mark-btn" id="wm0" aria-label="Show the title screen">Redline</button><div class="right"><button class="icon" id="bell" aria-label="Reminders">${I.bell}</button><button class="icon" id="gear" aria-label="Settings">${I.gear}</button></div></div>
 <div class="dayrow"><button class="gauge" id="ga" aria-label="Day ${day} of 76. See all days">${dial(score,day,'')}</button><div class="who"><h1>${day===t?'Today':nice(day,{weekday:'long'})}</h1><p class="soft">${nice(day,{day:'numeric',month:'long'})}, week ${P.weekOf(day)}</p><p><b>${before}</b></p><div class="nav"><button class="icon" id="prev" aria-label="Previous day" ${day===1?'disabled':''}>${I.back}</button><button class="icon" id="nxt" aria-label="Next day" ${day===76?'disabled':''}>${I.fwd}</button>${day!==clamp(t)?'<button class="undo" id="back">Go to today</button>':''}</div></div></div>
 ${A?`<section class="now ${A.k==='done'?'ok':''}" aria-label="Next"><div class="top"><div><span class="when">${esc(A.when)}</span><h2>${esc(A.title)}</h2></div>${A.pic||''}</div>${A.k==='done'?'':`<div class="btns"><button class="btn" id="na">${esc(A.go)}</button>${A.alt?`<button class="btn alt" id="nb" style="flex:0 0 36%">${esc(A.alt)}</button>`:''}</div>`}</section>`:''}
 ${t>=1&&day===clamp(t)?`<button class="wob" id="wob">Struggling? Get a quick win${I.fwd}</button>`:''}
 ${todayCards(t)}${nudges(t)}
 <h2>Eat</h2>${pl.some(Boolean)?'':`<div class="btns" style="margin:0 0 8px"><button class="btn alt" id="fill">Plan this week’s meals</button></div>`}
 <div>${slots().map((_,i)=>{const x=slotRow(day,i),sk=x.id==='skip';return`<div class="row ${l.m[i]||sk?'done':''} ${i===next?'due':''}"><time>${S.times[i]}</time>${x.pic}<button class="main" data-slot="${i}"><span class="t">${esc(x.title)}</span><span class="s">${i===next?`Next up, ${nm[x.ty].toLowerCase()}`:nm[x.ty]}</span></button>${sk?`<button class="undo" data-un="${i}">Undo</button>`:tick(l.m[i],'m'+i,`${nm[x.ty]} ${i+1} eaten`)}</div>`}).join('')}</div>
 <div class="hrow"><h2>Drink</h2><b>${l.w/1000} of ${S.water} litres</b></div><div class="water"><button class="round" id="wm" aria-label="Remove 250 millilitres">${I.minus}</button><div class="bar" role="progressbar" aria-label="Water" aria-valuemin="0" aria-valuemax="${S.water}" aria-valuenow="${l.w/1000}"><i style="width:${Math.min(100,l.w/S.water/10)}%"></i></div><button class="round" id="wp" aria-label="Add 250 millilitres">${I.plus}</button></div>
 <h2>Train</h2><div>
 ${ab?`<div class="row ${l.abs?'done':''}"><button class="main" data-open="abs"><span class="t">Abs workout</span><span class="s">${ab.set.items.length} exercises${ab.repeat?`, repeating week ${ab.set.week}`:ab.choose?`, week ${ab.set.week}, your pick`:''}</span></button>${tick(l.abs,'abs','Abs workout done')}</div>`:''}
 ${ch?`<div class="row ${l.ch?'done':''}"><button class="main" data-open="${ch.id}"><span class="t">${esc(ch.name)}</span><span class="s">Challenge ${P.challengeNo(day)}. ${esc(ch.summary)}${l.chT?`. Done in ${mmss(l.chT)}`:''}</span></button>${tick(l.ch,'ch','Challenge done')}</div>`:''}
 ${l.ch?`<div class="row ${l.post?'done':''}"><span class="main"><span class="t">Post-workout shake</span><span class="s">Within 30 minutes, on top of your six</span></span>${tick(l.post,'post','Post-workout shake had')}</div>`:''}
 <div class="row ${l.vit?'done':''}"><span class="main"><span class="t">Supplements</span><span class="s">Multivitamin, omega 3, B12</span></span>${tick(l.vit,'vit','Supplements taken')}</div>
 ${P.isPhoto(day)?`<div class="row"><button class="main" id="ph"><span class="t">Progress photo</span><span class="s">Today is a photo day</span></button></div>`:''}</div>
 ${tonightHtml()}${day<=t?feelHtml(l):''}
 <div style="margin-top:24px">${goRow('rl','Daily rules',['Days 1 to 30','Up to two black coffees or teas','Days 45 to 58','No caffeine at this stage'][ph-1])}</div>`;
 wireHead();$('#bell').onclick=reminders;$('#wm0').onclick=titleScreen;$('#ga').onclick=()=>{tab='progress';render()};if(A&&A.k!=='done'){$('#na').onclick=A.do;if(A.alt)$('#nb').onclick=A.also}wireExtras(l,t);
 $('#prev').onclick=()=>{day--;render(1)};$('#nxt').onclick=()=>{day++;render(1)};if($('#back'))$('#back').onclick=()=>{day=clamp(today());render()};
 if($('#fill'))$('#fill').onclick=()=>planFlow(P.weekOf(day));if($('#wob'))$('#wob').onclick=wobble;wireNudges();
 $$('[data-slot]').forEach(b=>b.onclick=()=>openSlot(day,+b.dataset.slot));$$('[data-un]').forEach(b=>b.onclick=()=>setSlot(day,+b.dataset.un,null));$('#rl').onclick=rulesSheet;
 $$('[data-tick]').forEach(b=>b.onclick=()=>{const k=b.dataset.tick;if(k[0]==='m'){l.m=slots().map((_,i)=>!!l.m[i]);l.m[+k[1]]=!l.m[+k[1]]}else l[k]=!l[k];if(k==='ch'&&!l.ch){delete l.chT;l.post=false}save();render(1)});
 const w=n=>{l.w=Math.max(0,Math.min(8000,l.w+n));save();render(1)};$('#wm').onclick=()=>w(-250);$('#wp').onclick=()=>w(250);
 $$('[data-open]').forEach(b=>b.onclick=()=>b.dataset.open==='abs'?workout(ab.set,'abs'):workout(wk(b.dataset.open),'ch'));
 if($('#ph'))$('#ph').onclick=()=>shot(day)}

// The one thing to do now, chosen by the clock
function nextAction(){
 const t=today();if(t<1||t>76)return null;const l=lg(t),pl=S.plan[t]||[],n=new Date(),hm=n.getHours()*60+n.getMinutes(),m=x=>{const[p,q]=x.split(':');return p*60+ +q},till=x=>{const g=m(x)-hm;return g<=0?'Now':g<60?`In ${g} minute${g>1?'s':''}`:`At ${x}`};
 const i=slots().findIndex((_,i)=>!l.m[i]&&pl[i]!=='skip'&&m(S.times[i])>=hm-45),ab=P.isAbs(t)&&!l.abs,ch=!l.ch&&!l.abs&&S.rem.chDays.includes(n.getDay())?chOf(t):null;
 const meal=()=>{const x=slotRow(t,i);return{k:'meal',when:till(S.times[i]),title:x.title,pic:x.pic,done:!!x.id,go:x.id?'Mark as eaten':x.title,do:()=>x.id?mark('m'+i):picker(t,i),alt:x.r?'Recipe':'',also:()=>openSlot(t,i)}};
 const work=ab?{k:'abs',when:'Ready when you are',title:'Abs workout',go:'Start abs',do:()=>start(absOf(t).set,'abs')}:ch?{k:'ch',when:`Challenge ${P.challengeNo(t)}`,title:ch.name,go:`Start ${ch.name}`,do:()=>start(ch,'ch'),alt:'See moves',also:()=>workout(ch,'ch')}:null,fed=slots().some((_,k)=>l.m[k]),late=hm>=21*60,fit=work&&fed&&!late,due=fit&&hm>=m(ab?S.rem.absTime:S.rem.chTime)-30;
 if(i>=0&&m(S.times[i])<=hm+30)return meal();if(due)return work;if(i>=0)return meal();if(fit)return work;
 const lack=S.water*1000-l.w;if(lack>0&&(!late||lack<=500))return{k:'water',when:'Last thing',title:`${+(S.water-l.w/1000).toFixed(2)} litres of water to go`,go:'Add 250 ml',do:()=>mark('w')};
 const c=P.count(l,t,S.water,pl);return c.done>=c.all?{k:'done',when:'All done',title:'That’s everything for today'}:{k:'done',when:`${c.done} of ${c.all} done`,title:'That’s it for today. Rest up'}}
function mark(k){const undo=undoable(),l=lg(today());if(k==='w')l.w+=250;else{l.m=slots().map((_,i)=>!!l.m[i]);l.m[+k[1]]=true}save();render(1);toast(k==='w'?'250 ml added':'Marked as eaten',undo)}

// ---------- Pausing, missed days, tonight, check-in
function todayCards(t){
 if(day!==clamp(t)||t<1)return'';const left=P.pauseLeft(S.start);
 if(left)return`<div class="note"><b>Your plan is paused.</b> Day ${t} starts on ${nice(t)}.<div class="btns"><button class="btn alt" id="resume">Start again today</button></div></div>`;
 const ms=S.missOk===iso(new Date())?null:C.missed(S,t),wkN=t%7===0?t/7:t%7===1&&t>1?(t-1)/7:0,rv=wkN?C.review(S,wkN):null;
 return(ms?`<div class="note"><b>Nothing ticked for ${ms.n} days.</b> It happens. Pick up where you stopped and the rest of the plan moves back, or carry on from here.<div class="btns"><button class="btn" id="pick">Pick up at day ${ms.from}</button><button class="btn line" id="carry">Stay on day ${t}</button></div></div>`:'')+(rv?.any?`<button class="setrow go" id="rv"><span><h3>Your week ${wkN} review</h3><span class="soft small">What went well, and one thing to fix</span></span>${I.fwd}</button>`:'')}
// Small prompts, two at most, each with a way to say not now
let shotDays=null;const refreshShots=async()=>{try{shotDays=(await keys('shot')).filter(k=>typeof k==='number').sort((x,y)=>x-y)}catch{shotDays=[]}};
const since=x=>{if(!x)return 1e4;const[y,m,d]=x.split('-').map(Number),n=new Date();return Math.round((new Date(n.getFullYear(),n.getMonth(),n.getDate())-new Date(y,m-1,d))/864e5)};
const planned=w=>{let n=0;for(let d=(w-1)*7+1;d<=Math.min(76,w*7);d++)if(S.plan[d]?.some(x=>x&&x!=='shake'))n++;return n};
const backupDue=()=>S.bakRem&&(Object.keys(S.log).length>0||S.past.length>0)&&since(S.bak||S.start)>=7&&since(S.bakOk)>=7;
const backupCard=()=>`<div class="note"><b>Time for a backup.</b> ${S.bak?`Your last one was ${since(S.bak)} days ago.`:'You haven’t saved one yet.'} It keeps your progress and photos safe if you lose this phone.<div class="btns"><button class="btn alt" id="bkn">Back up</button><button class="btn line" id="bkl">Not now</button></div></div>`;
function nudges(t){if(day!==clamp(t)||t>76||P.pauseLeft(S.start))return'';const N=[],w=t<1?1:P.weekOf(t),late=t>=1&&(t-1)%7>=5&&w<11?w+1:w;
 if(t>-14&&t<=4&&shotDays&&!shotDays.length)N.push(`<button class="setrow go" id="d1"><span><h3>Take your ${t<=1?'day 0':'starting'} photo</h3><span class="soft small">You can’t go back for this one later</span></span>${I.fwd}</button>`);
 if(!S.why&&!S.whyOk&&t<=10)N.push(`<button class="setrow go" id="yw"><span><h3>Write down why you’re doing this</h3><span class="soft small">Redline shows it to you when it gets hard</span></span>${I.fwd}</button>`);
 if((t>-7&&t<1||late>w)&&planned(late)<4)N.push(`<button class="setrow go" id="pwk"><span><h3>Plan week ${late}</h3><span class="soft small">Meals, shopping and cooking in one go</span></span>${I.fwd}</button>`);
 if(t>=3&&backupDue())N.push(backupCard());return N.slice(0,t<1?3:2).join('')}
function wireNudges(){const on=(id,f)=>{if($(id))$(id).onclick=f},t=today(),w=t<1?1:P.weekOf(t);on('#d1',()=>shotMenu(t<=1?0:t));on('#yw',whySheet);on('#pwk',()=>planFlow(t<1?1:w+1));on('#bkn',backupSheet);on('#bkl',()=>{S.bakOk=iso(new Date());save();render(1);toast('I’ll ask again in a week')})}
function whySheet(){const s=sheet(`<h1>Why are you doing this?</h1><p class="soft" style="margin:8px 0 0">A line or two to yourself. It appears at milestones, after missed days and when you tap Struggling.</p><textarea id="wy" rows="5" maxlength="240" aria-label="Your reason" placeholder="I want to have the energy to…">${esc(S.why)}</textarea><div class="btns"><button class="btn" id="ws">Save</button></div>${S.why?'<div class="btns"><button class="btn line" id="wx">Remove it</button></div>':S.whyOk?'':'<button class="plain" id="wn" style="margin-top:8px">Don’t ask me again</button>'}`);
 $('#ws',s).onclick=()=>{const v=$('#wy',s).value.trim();if(!v)return toast('Write something first');S.why=v;save();s._close();render(1);toast('Saved')};
 if($('#wx',s))$('#wx',s).onclick=()=>{const undo=undoable();S.why='';save();s._close();render(1);toast('Removed',undo)};if($('#wn',s))$('#wn',s).onclick=()=>{S.whyOk=true;save();s._close();render(1)}}

// ---------- When it's hard
function wobble(){const t=today(),live=t>=1&&t<=76&&!P.pauseLeft(S.start),l=live?lg(t):null,n=new Date(),late=n.getHours()>=21,d=clamp(t);let mode=null;
 const s=sheet(''),i=()=>live?slots().findIndex((_,k)=>!l.m[k]&&S.plan[t]?.[k]!=='skip'):-1;
 const five=()=>play(C.adapt(C.FIVE,S),()=>toast('Five minutes done. That counts for something'),{cool:true});
 const OPT=[['crave','I’m craving something'],['flat','I’ve got no energy'],['move','I can’t face the workout'],['slip','I’ve gone off plan']];
 const water=()=>live&&l.w<S.water*1000&&!late?`<button class="setrow go" id="zw"><span><h3>Have a glass of water</h3><span class="soft small">Adds 250 ml. ${l.w/1000} of ${S.water} litres so far</span></span>${I.plus}</button>`:'';
 const next=(h,sub)=>{const k=i();if(k<0)return'';const x=slotRow(t,k);return x.id&&x.id!=='shake'?`<div class="row">${x.pic}<button class="main" id="zn"><span class="t">${h}: ${esc(x.title)}</span><span class="s">${sub}</span></button></div>`:''};
 const ideas=()=>{const L=pack.recipes.filter(r=>r.type==='snack'&&P.usable(r,d,S,pack)&&!P.skips(r,S.skip)&&!(S.fav[r.id]<0)).sort((x,y)=>C.effort(x)-C.effort(y)).slice(0,9),k=n.getDate()%3;return`<h2>Quick snacks on the plan</h2><div>${L.filter((_,q)=>q%3===k).map(r=>`<div class="row">${pic(r.id,'thumb')}<button class="main" data-rec="${r.id}"><span class="t">${esc(r.title)}</span><span class="s">${r.ingredients.filter(x=>x.t).length} ingredients</span></button></div>`).join('')}</div>`};
 const move=(h,sub)=>`<button class="setrow go" id="z5"><span><h3>${h}</h3><span class="soft small">${sub}</span></span>${I.fwd}</button>`,rest=live?`<button class="setrow go" id="zp"><span><h3>Pause the plan</h3><span class="soft small">If you’re ill or worn out, rest. Your days will wait</span></span>${I.fwd}</button>`:'';
 const BODY={crave:()=>`<p>If you’re properly hungry, eat. That’s what your next snack is for.</p><div style="margin-top:12px">${next('Have your next one now','It doesn’t have to wait for the clock')}${water()}${move('Move for five minutes','A change of scene helps it pass')}</div>${ideas()}`,
  flat:()=>`<p>Flat days happen. Do one small thing, or rest without feeling bad about it.</p><div style="margin-top:12px">${next('Eat first','You may just need fuel')}${water()}${late?'':move('Five easy minutes','Gentle, no kit, stop when you like')}${rest}</div>`,
  move:()=>`<p>${late?'It’s late. Leave it today and go again tomorrow.':'Start with five minutes. If you still don’t fancy it after that, stop, and that’s fine.'}</p><div style="margin-top:12px">${late?'':move('Five easy minutes','Gentle, no kit, stop when you like')}${rest}</div>`,
  slip:()=>`<p>One meal, or one day, doesn’t undo the rest. Don’t skip the next meal to make up for it. Just have it as normal.</p><div style="margin-top:12px">${next('Next up','Carry on from here')}${water()}</div>`};
 const dr=()=>{$('.body',s).innerHTML=mode?`<h1>${OPT.find(o=>o[0]===mode)[1]}</h1><div style="margin-top:12px">${BODY[mode]()}</div>${S.why?`<p class="why" style="text-align:left">“${esc(S.why)}”</p>`:''}${shotDays?.length?`<button class="plain" id="zs" style="margin-top:16px">${shotDays.length>1?'See how far you’ve come':'See your first photo'}</button>`:''}<button class="plain" id="zb">Something else</button>`
   :`<h1>What’s going on?</h1><div style="margin-top:12px">${OPT.map(([k,h])=>`<button class="setrow go" data-z="${k}"><h3>${h}</h3>${I.fwd}</button>`).join('')}</div>${S.why?`<p class="why" style="text-align:left">“${esc(S.why)}”</p>`:''}<p class="soft small" style="margin-top:24px">If it’s more than a bad day, talk to someone you trust or your GP.</p>`;
  pics(s);const on=(q,f)=>{if($(q,s))$(q,s).onclick=f};$$('[data-z]',s).forEach(b=>b.onclick=()=>{mode=b.dataset.z;dr();s.scrollTop=0});$$('[data-rec]',s).forEach(b=>b.onclick=()=>recipe(b.dataset.rec));
  on('#zb',()=>{mode=null;dr()});on('#z5',five);on('#zp',pauseSheet);on('#zs',()=>shot(shotDays.at(-1)));on('#zn',()=>openSlot(t,i()));on('#zw',()=>{l.w+=250;save();render(1);dr();toast('250 ml added',()=>{lg(t).w=Math.max(0,lg(t).w-250);save();render(1);if(s.isConnected)dr()})})};dr()}

// ---------- Plan a week in one go
function planFlow(w0){const t=today(),now=t<1?1:Math.min(11,P.weekOf(t));let w=Math.max(now,w0||now),step=1,was={...S.busy},open=0;
 const s=sheet('');s.classList.add('flow');const A=()=>(w-1)*7+1,B=()=>Math.min(76,w*7),from=()=>Math.max(A(),t),dn=d=>nice(d,{weekday:'long',day:'numeric'}),L=()=>Array.from({length:B()-from()+1},(_,i)=>from()+i);
 const T=['Busy days','Your meals','Shopping','Batch cooking'];
 const body={
  1:()=>`<label class="f" style="margin-bottom:8px">Which week<select id="fw0">${Array.from({length:12-now},(_,i)=>now+i).map(x=>`<option value="${x}" ${x===w?'selected':''}>Week ${x}, from ${nice(Math.max((x-1)*7+1,t),{day:'numeric',month:'short'})}</option>`).join('')}</select></label><p class="soft">Busy days get leftovers and the quickest recipes. Eating out covers the evening meal.</p>
   ${L().map(d=>`<div class="bday"><b>${nice(d,{weekday:'short',day:'numeric'})}</b><div class="seg" role="group" aria-label="${dn(d)}">${[['','Normal'],['busy','Busy'],['out','Eating out']].map(([k,n])=>`<button data-bd="${d}:${k}" aria-pressed="${(S.busy[d]||'')===k}">${n}</button>`).join('')}</div></div>`).join('')}`,
  2:()=>`<p class="soft">Open a day to swap anything. Meals you’d already chosen are still there.</p>${L().map(d=>`<details class="pday" data-pd="${d}" ${open===d?'open':''}><summary><span>${dn(d)}${S.busy[d]?`, ${S.busy[d]==='busy'?'busy':'eating out'}`:''}<span class="soft small">${esc(slots().map((ty,i)=>ty==='meal'?slotRow(d,i).title:'').filter(Boolean).join(', '))}</span></span>${I.fwd}</summary>${slots().map((_,i)=>{const x=slotRow(d,i);return`<div class="row ${x.id==='skip'?'done':''}"><time>${S.times[i]}</time>${x.pic}<button class="main" data-pp="${d}:${i}"><span class="t">${esc(x.title)}</span><span class="s">${nm[x.ty]}. Tap to change</span></button></div>`}).join('')}</details>`).join('')}<div class="btns"><button class="btn line" id="fsh">Shuffle these meals</button></div>`,
  3:()=>{const x=shopData(from(),B()),n=x.left.length;return`<p class="soft">Tick anything you already have. ${x.home.length?`${x.home.length} thing${x.home.length>1?'s':''} you always keep in ${x.home.length>1?'are':'is'} left off.`:''}</p><div class="btns"><button class="btn alt" id="fsn" ${n?'':'disabled'}>Send ${n} item${n===1?'':'s'}</button><button class="btn line" id="fki">Always in</button></div>${x.G.map(([h,I2])=>[h,I2.filter(e=>!x.isHome(e))]).filter(g=>g[1].length).map(([h,I2])=>`<h2>${h}</h2><div>${I2.map(x.item).join('')}</div>`).join('')}`},
  4:()=>'<div id="fpr"></div>'};
 const plan=clear=>{const undo=undoable();if(clear)L().forEach(d=>{S.plan[d]=slots().map((_,i)=>{const v=S.plan[d]?.[i];return S.log[d]?.m?.[i]||v==='skip'||v==='out'||v==='bar'?v:null})});C.planWeek(S,pack,from(),B(),was);was={...S.busy};save();render(1);toast(clear?'Meals shuffled':'Week planned',undo)};
 const go=n=>{if(n===2&&step===1)plan();if(n===3){S.list.plan=true;shopFrom=from();shopLen=B()-from()+1;save()}if(n>4){s.classList.remove('flow');s._close();render(1);return toast(`Week ${w} is ready`)}step=n;dr();s.scrollTop=0;$('.bar button',s).focus({preventScroll:true})};
 const dr=()=>{const y=s.scrollTop;$('.body',s).innerHTML=`<p class="soft small" style="font-weight:600">Week ${w}, step ${step} of 4</p><h1 style="margin-bottom:8px">${T[step-1]}</h1>${body[step]()}<div class="actbar">${step>1?'<button class="btn alt" id="fb0" style="flex:0 0 34%">Back</button>':''}<button class="btn" id="fnx" style="flex:1">${step===4?'Finish':step===1?'Plan my meals':'Next'}</button></div>`;
  if(step===4)prepInto($('#fpr',s),A(),B(),true);pics(s);s.scrollTop=y;
  $('#fnx',s).onclick=()=>go(step+1);if(step>1)$('#fb0',s).onclick=()=>go(step-1);
  if(step===1){$('#fw0',s).onchange=e=>{w=+e.target.value;dr()};$$('[data-bd]',s).forEach(b=>b.onclick=()=>{const[d,k]=b.dataset.bd.split(':');if(k)S.busy[d]=k;else delete S.busy[d];save();dr()})}
  if(step===2){$$('[data-pd]',s).forEach(e=>e.ontoggle=()=>{if(e.open)open=+e.dataset.pd;else if(open===+e.dataset.pd)open=0});$$('[data-pp]',s).forEach(b=>b.onclick=()=>{const[d,i]=b.dataset.pp.split(':').map(Number);picker(d,i)});$('#fsh',s).onclick=()=>plan(true)}
  if(step===3){const x=shopData(from(),B());$$('[data-tick]',s).forEach(b=>b.onclick=()=>{x.toggle(b.dataset.tick);save();dr()});$('#fsn',s).onclick=()=>sendList(x.toSend());$('#fki',s).onclick=kitchen}};
 s._draw=dr;dr()}
function tonightHtml(){const T=C.tonight(S,pack,day);return T.length?`<h2>Tonight, for tomorrow</h2><div>${T.map(x=>`<div class="row ${S.log[day]?.pr?.[x.k]?'done':''}"><button class="main" data-rec="${x.id}"><span class="t">${esc(x.t)}</span><span class="s">${esc(x.s)}</span></button><button class="tick" role="checkbox" aria-checked="${!!S.log[day]?.pr?.[x.k]}" aria-label="${esc(x.t)}" data-pr="${esc(x.k)}"><i>${I.check}</i></button></div>`).join('')}</div>`:''}
const FEEL=[['e','Energy','Flat','Buzzing'],['s','Sleep','Poor','Great'],['m','Mood','Low','Great']];
const feelHtml=l=>{const f=l.f||{},full=f.e&&f.s&&f.m,got=FEEL.filter(([k])=>f[k]).map(([k,n])=>`${n} ${f[k]}`).join(', ');return`<details id="fd" ${feelOpen||(got&&!full)?'open':''}><summary><span>How are you doing?<span class="soft small" style="display:block;font-weight:400">${got||'Optional energy, sleep and mood check'}</span></span>${I.fwd}</summary>${FEEL.map(([k,n,lo,hi])=>`<div class="feel" role="radiogroup" aria-label="${n}"><span>${n}</span>${[1,2,3,4,5].map(v=>`<button role="radio" aria-checked="${l.f?.[k]===v}" aria-label="${v}${v===1?', '+lo:v===5?', '+hi:''}" data-feel="${k}${v}">${v}</button>`).join('')}</div>`).join('')}<p class="soft small">1 is low, 5 is high.</p></details>`};let feelOpen=false;
function wireExtras(l,t){
 if($('#fd'))$('#fd').ontoggle=e=>{feelOpen=e.target.open};
 $$('[data-feel]').forEach(b=>b.onclick=()=>{const[k,v]=b.dataset.feel;l.f||={};if(l.f[k]===+v)delete l.f[k];else l.f[k]=+v;save();render(1)});
 $$('[data-pr]').forEach(b=>b.onclick=()=>{l.pr||={};l.pr[b.dataset.pr]=!l.pr[b.dataset.pr];save();render(1)});$$('[data-rec]').forEach(b=>b.onclick=()=>recipe(b.dataset.rec));
 const on=(id,f)=>{if($(id))$(id).onclick=f};
 on('#pick',()=>{const m=C.missed(S,t);addPause(m.from,m.n);toast(`Welcome back. Today is day ${m.from}`)});on('#carry',()=>{S.missOk=iso(new Date());save();render(1)});
 on('#resume',()=>{let left=P.pauseLeft(S.start);for(const p of S.pauses.filter(p=>p.day===t).reverse()){const c=Math.min(p.n,left);p.n-=c;left-=c}S.pauses=S.pauses.filter(p=>p.n>0);sync();save();day=clamp(today());render();toast(`You’re back on day ${day}`)});
 on('#rv',()=>reviewSheet(t%7===0?t/7:(t-1)/7))}
function addPause(d,n){S.pauses.push({day:d,n});sync();save();day=clamp(today());closeAll();render()}
function pauseSheet(){const t=today();if(t<1)return toast('You haven’t started yet, so just change day 1 in Settings');if(t>76)return toast('You’ve finished the 76 days');
 const l=S.log[t],from=l&&((l.m||[]).some(Boolean)||l.w||l.abs||l.ch)?t+1:t;
 const s=sheet(`<h1>Pause the plan</h1><p class="soft" style="margin:8px 0 8px">For illness, holidays or a hectic week. Every day from day ${from} moves back, and nothing you’ve ticked changes.</p><label class="f">Days off<select id="pn">${Array.from({length:28},(_,i)=>`<option value="${i+1}" ${i===6?'selected':''}>${i+1} day${i?'s':''}</option>`).join('')}</select></label><p id="pw" style="margin-top:16px"></p><div class="btns"><button class="btn" id="pg">Pause</button></div><p class="soft small" style="margin-top:16px">You can start again early. If you’ve added reminders to your calendar, delete them and add them again so the dates match.</p>`);
 const w=()=>{const d=new Date();d.setDate(d.getDate()+(from-t)+ +$('#pn',s).value);$('#pw',s).textContent=`Day ${from} will start on ${d.toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long'})}.`};w();$('#pn',s).onchange=w;
 $('#pg',s).onclick=()=>{if(from>76)return toast('There are no days left to move');addPause(from,+$('#pn',s).value);toast('Paused')}}
const pct=x=>Math.round(x*100)+'%';
function reviewSheet(w){const r=C.review(S,w),n1=x=>x==null?'':x.toFixed(1);
 sheet(`<h1>Week ${w} review</h1><p class="soft" style="margin:8px 0 0">Days ${r.a} to ${r.b}</p><div class="stats"><div><b>${pct(r.avg)}</b><span>of the plan done</span></div><div><b>${r.ate}</b><span>of ${r.slots} meals and snacks</span></div><div><b>${r.water}</b><span>of ${r.n} days on water</span></div></div><div class="stats"><div><b>${r.abs}</b><span>of ${r.absMax} abs sessions</span></div><div><b>${r.ch}</b><span>challenge session${r.ch===1?'':'s'}</span></div><div><b>${r.vit}</b><span>days of supplements</span></div></div>
 ${r.best?`<h2>Best day</h2><p>${nice(r.best.d)}, at ${pct(r.best.s)}.</p>`:''}<h2>${r.fix?'One thing to fix':'Nothing to fix'}</h2><p>${r.fix?esc(r.fix):'You were on it all week. Do the same again.'}</p>
 ${r.f.e||r.f.s||r.f.m?`<h2>How you felt</h2><p>${[['Energy',r.f.e],['Sleep',r.f.s],['Mood',r.f.m]].filter(x=>x[1]).map(x=>`${x[0]} ${n1(x[1])}`).join(', ')} out of 5.</p>`:''}`)}
function outSheet(d,i){const p=P.phaseOf(d),s=sheet(`<h1>Eating out</h1><p class="soft" style="margin:8px 0 0">${nice(d)}, ${S.times[i]}</p><h2>What to order</h2><ul style="padding-left:20px">${['Grilled fish, chicken, turkey or tofu, about the size of your palm.','Double vegetables or a salad instead of chips. Sweet potato is fine, white potato isn’t.','Sauces and dressings on the side.',(S.plan[d]||[]).some(id=>id&&rec(id)?.bread)?'No wrap or flatbread. You already have a bread dish planned today.':'A wrap, pitta or flatbread is fine if it’s your only one today.',p===4?'Still water or caffeine-free green tea. No caffeine at this stage.':'Still water with lemon or lime.'].map(x=>`<li style="margin:8px 0">${x}</li>`).join('')}</ul><p style="margin-top:12px">Then enjoy it. One meal won’t undo a week.</p><div class="btns"><button class="btn alt" id="oc">Change this ${slots()[i]}</button></div>`);$('#oc',s).onclick=()=>picker(d,i)}
function useUpSheet(d,i){const ty=slots()[i]==='snack'?'snack':'meal',pool=pack.recipes.filter(r=>r.type===ty&&!(S.fav[r.id]<0)&&!P.skips(r,S.skip));
 const s=sheet(`<h1>What have you got?</h1><p class="soft" style="margin:8px 0 12px">Type what’s in the kitchen. Leave it blank for the ${ty}s with the shortest shopping list.</p><input type="text" id="uh" placeholder="eggs, spinach, tin of tomatoes" aria-label="Ingredients you have" autocapitalize="none"><div id="ur"></div>`);
 const dr=()=>{const L=C.useUp(pool,$('#uh',s).value).slice(0,24);$('#ur',s).innerHTML=L.length?L.map(x=>`<div class="row">${pic(x.r.id,'thumb')}<button class="main" data-u="${x.r.id}"><span class="t">${esc(x.r.title)}</span><span class="s">${x.missing.length?`Needs ${esc(x.missing.slice(0,5).join(', ').toLowerCase())}${x.missing.length>5?` and ${x.missing.length-5} more`:''}`:'You have the main ingredients'}</span></button></div>`).join('')+'<p class="soft small" style="margin-top:16px">Herbs, spices and oils aren’t counted.</p>':'<p class="soft" style="margin-top:16px">No matches. Try simpler words, like “beans” or “chicken”.</p>';pics($('#ur',s));$$('[data-u]',s).forEach(b=>b.onclick=()=>recipe(b.dataset.u,{d,i,add:true}))};dr();$('#uh',s).oninput=dr}
function prepSheet(){const w=P.weekOf(day);prepInto($('.body',sheet('')),(w-1)*7+1,Math.min(76,w*7))}
function prepInto(el,a,b,bare){const w=a-1,x=C.prep(S,pack,a,b),K=S.prep[a]||={},dn=d=>nice(d,{weekday:'long'}),on=k=>`<button class="tick" role="checkbox" aria-checked="${!!K[k]}" aria-label="Done" data-pk="${esc(k)}"><i>${I.check}</i></button>`;
 const nights=[];for(let d=Math.max(1,a-1);d<b;d++)C.tonight(S,pack,d).forEach(t=>nights.push({...t,d}));
 const dr=()=>{el.innerHTML=`${bare?'':`<h1>Prep for week ${w/7+1}</h1>`}<p class="soft" style="margin:8px 0 0">Days ${a} to ${b}</p>
 ${x.batch.length?`<h2>Cook once, eat again</h2><div>${x.batch.map(u=>`<div class="row ${K['b:'+u.r.id]?'done':''}">${pic(u.r.id,'thumb')}<button class="main" data-rec="${u.r.id}"><span class="t">${esc(u.r.title)}</span><span class="s">Makes ${u.r.n*u.batches}. Eat on ${u.days.map(dn).join(', ').replace(/, ([^,]*)$/,' and $1')}.${u.freeze?` Freeze the later portion${u.days.length>2?'s':''}.`:''}${u.spare?` ${u.spare} portion${u.spare>1?'s':''} spare.`:''}</span></button>${on('b:'+u.r.id)}</div>`).join('')}</div>`:''}
 ${x.sides.length?`<h2>Sides and sauces to make</h2><div>${x.sides.map(u=>`<div class="row ${K['s:'+u.r.id]?'done':''}">${pic(u.r.id,'thumb')}<button class="main" data-rec="${u.r.id}"><span class="t">${esc(u.r.title)}</span><span class="s">For ${esc([...u.for].join(' and '))}, from ${dn(u.day)}</span></button>${on('s:'+u.r.id)}</div>`).join('')}</div>`:''}
 ${nights.length?`<h2>The night before</h2><div>${nights.map(t=>`<div class="row"><time>${nice(t.d,{weekday:'short'})}</time><button class="main" data-rec="${t.id}"><span class="t">${esc(t.t)}</span><span class="s">${esc(t.s)}</span></button></div>`).join('')}</div>`:''}
 ${x.batch.length||x.sides.length||nights.length?'<h2>Keeping it safe</h2><ul style="padding-left:20px"><li>Cool food and get it in the fridge within one to two hours. Small, shallow tubs cool faster.</li><li style="margin-top:8px">Eat fridge leftovers within two days, or freeze them. Cooked rice only keeps for a day.</li><li style="margin-top:8px">Defrost in the fridge overnight and eat within 24 hours.</li><li style="margin-top:8px">Reheat once, until it’s steaming all the way through.</li></ul><p class="soft small" style="margin-top:12px">From Food Standards Agency advice.</p>':'<h2>Nothing to prep yet</h2><p class="soft">Plan this week’s meals first and your prep list will appear here.</p>'}`;
  pics(el);$$('[data-pk]',el).forEach(b=>b.onclick=()=>{K[b.dataset.pk]=!K[b.dataset.pk];save();dr()});$$('[data-rec]',el).forEach(b=>b.onclick=()=>recipe(b.dataset.rec))};dr()}

// ---------- After day 76: five days on, weekends off
const kd=d=>S.keep[iso(d)]||={},KEEP=[['ate','Ate well','Three meals, three snacks, mostly your recipes'],['w','Drank enough','Your usual water target'],['tr','Trained','Any workout, or a good walk']];
let keepDay=null;
function vKeep(){
 const now=new Date();now.setHours(0,0,0,0);const sel=keepDay||now,mon=new Date(sel);mon.setDate(sel.getDate()-(sel.getDay()+6)%7);const W=Array.from({length:7},(_,i)=>{const d=new Date(mon);d.setDate(mon.getDate()+i);return d}),isOn=d=>S.on.includes(d.getDay());
 const l=S.keep[iso(sel)]||{},cnt=k=>W.filter(d=>S.keep[iso(d)]?.[k]).length,full=d=>{const x=S.keep[iso(d)]||{};return KEEP.every(k=>x[k[0]])};
 const favs=pack.recipes.filter(r=>S.fav[r.id]>0&&r.type!=='side'),seed=sel.getDate()+sel.getMonth()*31,src=favs.length>=3?favs:pack.recipes.filter(r=>r.type==='meal'&&!(S.fav[r.id]<0)),ideas=[0,1,2].map(i=>src[(seed*7+i*11)%src.length]).filter((x,i,a)=>a.indexOf(x)===i);
 view.innerHTML=head('Keep going')+`<p class="soft" style="margin-top:4px">You finished the 76 days. Now it’s ${S.on.length} days on and ${7-S.on.length} off, for good.</p>
 <div class="week" style="margin-top:16px">${W.map(d=>`<button data-kd="${iso(d)}" aria-pressed="${+d===+sel}" class="${full(d)?'full':''} ${isOn(d)?'':'rest'}" ${d>now?'disabled':''}>${d.toLocaleDateString('en-GB',{weekday:'short'})}<b>${d.getDate()}</b></button>`).join('')}</div>
 ${backupDue()?backupCard():''}${isOn(sel)?`<div>${KEEP.map(([k,t,s])=>`<div class="row ${l[k]?'done':''}"><span class="main"><span class="t">${t}</span><span class="s">${s}</span></span><button class="tick" role="checkbox" aria-checked="${!!l[k]}" aria-label="${t}" data-kt="${k}"><i>${I.check}</i></button></div>`).join('')}</div>`:'<div class="note"><b>Day off.</b> Eat what you like and rest. Back on it on your next day on.</div>'}
 <div class="stats">${KEEP.map(([k,t])=>`<div><b>${cnt(k)}</b><span>of ${S.goal[k]} this week: ${t.toLowerCase()}</span></div>`).join('')}</div>
 <h2>Ideas for today</h2><div>${ideas.map(r=>`<div class="row">${pic(r.id,'thumb')}<button class="main" data-rec="${r.id}"><span class="t">${esc(r.title)}</span><span class="s">${nm[r.type]}, ${esc(r.serves.toLowerCase())}</span></button></div>`).join('')}</div>
 <div class="btns"><button class="btn" id="kt">Choose a workout</button></div><button class="wob" id="wob">Struggling? Get a quick win${I.fwd}</button><div class="btns"><button class="btn line" id="ks">Change my days on</button><button class="btn line" id="kn">Start another 76</button></div>`;
 wireHead();$$('[data-kd]').forEach(b=>b.onclick=()=>{const[y,m,d]=b.dataset.kd.split('-').map(Number);keepDay=new Date(y,m-1,d);if(+keepDay===+now)keepDay=null;render(1)});
 $$('[data-kt]').forEach(b=>b.onclick=()=>{const x=kd(sel);x[b.dataset.kt]=!x[b.dataset.kt];save();render(1)});$$('[data-rec]').forEach(b=>b.onclick=()=>recipe(b.dataset.rec));
 wireNudges();$('#wob').onclick=wobble;$('#kt').onclick=()=>{tab='train';render()};$('#ks').onclick=()=>{const s=sheet('');const dr=()=>{$('.body',s).innerHTML=`<h1>Days on</h1><p class="soft" style="margin:8px 0 16px">Five on and the weekend off is the usual pattern.</p><div class="week">${[1,2,3,4,5,6,0].map(x=>`<button style="min-height:46px" data-dn="${x}" aria-pressed="${S.on.includes(x)}">${DN[x]}</button>`).join('')}</div>`;$$('[data-dn]',s).forEach(b=>b.onclick=()=>{const x=+b.dataset.dn;if(S.on.length===1&&S.on[0]===x)return toast('Keep at least one day on');S.on=S.on.includes(x)?S.on.filter(y=>y!==x):[...S.on,x];S.goal.ate=S.goal.w=S.on.length;S.goal.tr=Math.min(S.goal.tr,S.on.length);save();dr();render(1)})};dr()};
 $('#kn').onclick=async()=>{if(!confirm('Start a new 76 days? Your last round, photos and favourites are kept, and the daily ticks start fresh.'))return;const old=S.start;for(const k of(await keys('shot')).filter(k=>typeof k==='number')){await put('shot',old+':'+k,await get('shot',k));await del('shot',k)}
  S.past.push({start:old,log:S.log});const d=new Date();d.setDate(d.getDate()+((8-d.getDay())%7));S.start=iso(d);S.log={};S.plan={};S.pauses=[];S.prep={};S.shop={};sync();save();keepDay=null;day=1;tab='today';render();setup()}}

const RULES=['Water used in shakes, and caffeinated drinks, don’t count towards your daily total.','No white potatoes, and no prepared or deli meats.','Fruit goes in recipes. It isn’t a snack on its own.','Mix shakes with water or unsweetened almond milk only.'];
const ruleList=d=>`<p>${esc(pack.phases[P.phaseOf(d)-1].note)}</p><ul style="padding-left:20px;margin-top:12px">${[...pack.rules,...RULES].map(r=>`<li style="margin:8px 0">${esc(r)}</li>`).join('')}</ul>`;
function rulesSheet(){const p=pack.phases[P.phaseOf(day)-1];sheet(`<h1>Daily rules</h1><p class="soft" style="margin:8px 0 16px">Days ${p.from} to ${p.to}</p>${ruleList(day)}`)}

// ---------- Train
function vTrain(){
 const ch=chOf(day),ab=absOf(day),n=P.challengeNo(day);
 const from=Math.max(1,(n-1)*7),done=n?Array.from({length:7},(_,i)=>S.log[from+i]).filter(l=>l?.ch).length:0;
 view.innerHTML=head('Train')+(ch?`<section class="hero"><p style="margin:0">Challenge ${n} of 11</p><h2>${esc(ch.name)}</h2><p>${esc(ch.summary)}. ${done?`Done ${done===1?'once':done===2?'twice':done+' times'} this week.`:'Not done yet this week.'}</p><button class="btn" id="st">Start ${esc(ch.name)}</button></section>`:'')+
 `<h2>Abs, week ${ab.week}</h2>${ab.choose?`<p class="soft small">Pick your favourite and do it at least three times this week, or a different one each time.</p><select id="a11" aria-label="Abs workout" style="margin:12px 0 4px">${pack.abs.filter(x=>!x.choose).map(x=>`<option value="${x.week}" ${x.week===ab.set.week?'selected':''}>Week ${x.week}</option>`).join('')}</select>`:''}${ab.repeat?`<p class="soft small">Your cards cover weeks 1 to ${pack.abs.length}, so this repeats week ${ab.set.week}.</p>`:''}
 ${C.adapt(ab.set,S).items.map(x=>exBtn(x)).join('')}<div class="btns"><button class="btn alt" id="sa">Start abs</button></div>
 <h2>All challenges</h2><div>${order().map((id,i)=>{const w=wk(id),b=best(id);return`<div class="row"><time>${i+1}</time><button class="main" data-w="${id}"><span class="t">${esc(w.name)}</span><span class="s">${esc(w.summary)}${b?`. Best ${mmss(b)}`:''}</span></button></div>`}).join('')}</div>
 <div class="btns"><button class="btn line" id="ord">Change challenge order</button></div>
 <h2>All abs workouts</h2><div class="chips" style="flex-wrap:wrap;overflow:visible">${pack.abs.filter(x=>!x.choose).map(x=>`<button data-aw="${x.week}">Week ${x.week}</button>`).join('')}</div>
 <div style="margin-top:24px">${goRow('tk','Kit, knees and swaps',[S.warm?'Warm-up on':'Warm-up off',S.rope?'battle rope':'no battle rope',S.knees?'easy on knees':'',Object.keys(S.swaps).length?`${Object.keys(S.swaps).length} exercise${Object.keys(S.swaps).length>1?'s':''} swapped`:''].filter(Boolean).join(', '))}</div>`;
 $$('[data-aw]').forEach(b=>b.onclick=()=>workout(pack.abs.find(x=>x.week===+b.dataset.aw),'abs'));$('#tk').onclick=SUB.train;if($('#a11'))$('#a11').onchange=e=>{S.abs11=+e.target.value;save();render(1)};
 wireHead();if($('#st'))$('#st').onclick=()=>start(ch,'ch');$('#sa').onclick=()=>start(ab.set,'abs');$('#ord').onclick=reorder;
 $$('[data-w]').forEach(b=>b.onclick=()=>workout(wk(b.dataset.w),'ch'));wireMoves(view)}
const timed=w=>w.mode==='reps'&&!w.id.startsWith('abs');
const runs=id=>[...S.past.flatMap(p=>Object.values(p.log)),...Object.values(S.log),...Object.values(S.keep)].filter(l=>l.chId===id&&l.chT).map(l=>l.chT);
const best=id=>{const t=timed(wk(id))?runs(id):[];return t.length?Math.min(...t):0};
const exBtn=(x,w)=>`<button class="ex" data-move="${esc(x.n)}" ${x.key?`data-key="${esc(x.key)}"`:''}><b>${esc(x.n)}${x.key?`<small>Instead of ${esc(C.famName(x.key).toLowerCase())}</small>`:''}</b><span>${esc(x.q||(w?.work?w.work+' sec':''))}</span></button>`;
const wireMoves=r=>$$('[data-move]',r).forEach(b=>b.onclick=()=>moveSheet(b.dataset.move,b.dataset.key));
function moveSheet(n,key){const s=sheet(`<h1>${esc(n)}</h1><p style="margin:16px 0 24px;font-size:var(--t4)">${esc(MOVES[n]||'No tip for this one yet.')}</p>${key?`<div class="note"><b>Your swap.</b> You do this instead of ${esc(C.famName(key).toLowerCase())}.</div>`:''}${LEVELS[n]?`<h2>Make it easier</h2><p>${esc(LEVELS[n][0])}</p><h2>Make it harder</h2><p style="margin-bottom:24px">${esc(LEVELS[n][1])}</p>`:''}
 <button class="setrow go" id="cant" style="margin-bottom:16px"><span><h3>${key?'Change this swap':'I can’t do this one'}</h3><span class="soft small">${key?'Pick something else, or go back to the original':'Swap it for something else, everywhere it appears'}</span></span>${I.fwd}</button><a class="btn alt" target="_blank" rel="noopener" href="https://www.youtube.com/results?search_query=${encodeURIComponent('how to '+n+' exercise form')}">Find a video</a>`);
 $('#cant',s).onclick=()=>swapSheet(key||C.family(n),()=>s.isConnected&&s._close())}
function swapSheet(k,after){const O=C.options(k,S),cur=S.swaps[k],nmk=C.famName(k),row=n=>`<button class="setrow go" data-to="${esc(n)}" ${cur===n?'aria-current="true"':''}><span><h3>${esc(C.famName(n))}</h3><span class="soft small">${cur===n?'Your swap now':esc(MOVES[n]||'')}</span></span>${cur===n?I.check:I.fwd}</button>`;
 const s=sheet(`<h1>Instead of ${esc(nmk.toLowerCase())}</h1><p class="soft" style="margin:8px 0 12px">This changes every workout, and the amount adjusts to suit. If something hurts, stop and get it checked.</p>${O.best.map(row).join('')}<button class="setrow go" data-to=""><span><h3>Leave it out</h3><span class="soft small">${cur===''?'What you do now':'The workout skips straight past it'}</span></span>${cur===''?I.check:I.fwd}</button>
 ${O.more.length?`<h2>More exercises</h2>${O.more.map(([t,L])=>`<details><summary><span>${t}</span>${I.fwd}</summary>${L.map(row).join('')}</details>`).join('')}`:''}${cur===undefined?'':`<div class="btns"><button class="btn line" id="orig2">Go back to ${esc(nmk.toLowerCase())}</button></div>`}`);
 const put=(v,msg)=>{const was={...S.swaps},redraw=()=>{save();render(1);sheets.lastElementChild?._draw?.()};if(v===undefined)delete S.swaps[k];else S.swaps[k]=v;s._close();after?.();redraw();toast(msg,()=>{S.swaps=was;redraw()})};
 $$('[data-to]',s).forEach(b=>b.onclick=()=>{const v=b.dataset.to;put(v,v?`${C.famName(v)} instead of ${nmk.toLowerCase()}`:`${nmk} left out`)});if($('#orig2',s))$('#orig2',s).onclick=()=>put(undefined,`Back to ${nmk.toLowerCase()}`)}
function swapList(){const s=sheet(''),all=()=>[...new Set([...pack.workouts,...pack.abs].flatMap(w=>{const a=C.adapt(w,{...S,swaps:{}});return(a.sets?a.sets.flatMap(x=>x.items):a.items).map(x=>C.family(x.n))}))].filter(k=>!(k in S.swaps)).sort((x,y)=>C.famName(x).localeCompare(C.famName(y)));
 s._draw=()=>{const K=Object.keys(S.swaps);$('.body',s).innerHTML=`<h1>Exercise swaps</h1><p class="soft" style="margin:8px 0 12px">Moves you can’t do, or don’t want to. Swaps apply to every challenge and abs workout.</p>${K.map(k=>`<button class="setrow go" data-k="${esc(k)}"><span><h3>${S.swaps[k]?esc(C.famName(S.swaps[k])):'Left out'}</h3><span class="soft small">${S.swaps[k]?'Instead of ':''}${esc(S.swaps[k]?C.famName(k).toLowerCase():C.famName(k))}</span></span>${I.fwd}</button>`).join('')}<h2>${K.length?'Swap another':'Which one can’t you do?'}</h2>${all().map(k=>`<button class="setrow go" data-k="${esc(k)}"><h3>${esc(C.famName(k))}</h3>${I.fwd}</button>`).join('')}`;$$('[data-k]',s).forEach(b=>b.onclick=()=>swapSheet(b.dataset.k))};s._draw()}
function start(w0,kind){$('#toast').classList.remove('on');const w=C.adapt(w0,S);play(w,(t,eff,cool)=>{const after=today()>76,d=clamp(today()),l=after?kd(new Date()):lg(d);if(after)l.tr=true;else l[kind]=true;if(kind==='ch'){if(t>=60)l.chT=t;l.chId=w.id}if(eff)l[kind==='ch'?'chE':'absE']=eff;save();day=d;closeAll();tab='today';render();
 if(cool)play(C.COOL,()=>toast(`${w.name} saved`),{cool:true});else toast(`${w.name} saved`)},{warm:S.warm?C.adapt(C.WARM,S):null,kind,best:kind==='ch'?best(w.id):0,timed:timed(w)})}
function workout(w0,kind){const T=kind==='ch'&&timed(w0)?runs(w0.id):[],EFF=['','easy','about right','tough'],le=[...Object.values(S.log),...Object.values(S.keep)].filter(l=>l.chId===w0.id&&l.chE).at(-1);
 const hist=T.length||le?`<p style="margin:0 0 16px">${T.length?`<b>Last time ${mmss(T.at(-1))}, best ${mmss(Math.min(...T))}.</b> `:''}${le?`You rated it ${EFF[le.chE]}.`:''}</p>`:'';
 const s=sheet('');s._draw=()=>{const w=C.adapt(w0,S),ex=x=>exBtn(x,w),L=w.sets?w.sets.flatMap(x=>x.items):w.items,y=s.scrollTop;
  $('.body',s).innerHTML=`<h1>${esc(w.name)}</h1><p class="soft" style="margin:8px 0 16px">${esc(w.how||w.summary||'')}</p>${hist}${w.sets?w.sets.map(x=>`<h2>${esc(x.name)}</h2>`+x.items.map(ex).join('')).join(''):L.map(ex).join('')}<p class="soft small" style="margin-top:12px">Can’t do one? Tap it to swap it.${L.some(x=>x.was&&!x.key)?' Some moves already match your kit and knees settings.':''}</p>${w.alt?`<div class="note"><b>If you’re injured.</b> ${esc(w.alt)}</div>`:''}<div class="btns"><button class="btn" id="go">Start ${esc(w.name)}</button></div>`;s.scrollTop=y;
  $('#go',s).onclick=()=>start(w0,kind);wireMoves(s)};s._draw()}
function reorder(){sorter('Challenge order','The cards aren’t numbered, so the order started as a guess. Move them to match your group’s order.',[...order()],id=>wk(id).name,o=>{S.order=o})}
function sorter(title,intro,o,name,put){const s=sheet(`<h1>${title}</h1><p class="soft" style="margin:8px 0">${intro}</p><div id="ol"></div>`);
 const d=()=>{$('#ol',s).innerHTML=o.map((x,i)=>`<div class="row"><time>${i+1}</time><span class="main t">${esc(name(x))}</span><button class="icon" style="transform:rotate(90deg)" data-u="${i}" aria-label="Move ${esc(name(x))} up" ${i?'':'disabled'}>${I.back}</button><button class="icon" style="transform:rotate(90deg)" data-d="${i}" aria-label="Move ${esc(name(x))} down" ${i<o.length-1?'':'disabled'}>${I.fwd}</button></div>`).join('');
  const mv=(i,j)=>{[o[i],o[j]]=[o[j],o[i]];put([...o]);save();d();render(1)};$$('[data-u]',s).forEach(b=>b.onclick=()=>mv(+b.dataset.u,b.dataset.u-1));$$('[data-d]',s).forEach(b=>b.onclick=()=>mv(+b.dataset.d,+b.dataset.d+1))};d()}

// ---------- Food
function fillWeek(clear){const undo=undoable();const w=Math.floor((day-1)/7)*7,rc=[];for(let d=Math.max(1,w-6);d<=Math.min(76,w+7);d++)rc.push(...(S.plan[d]||[]).filter(Boolean));let gap=0;
 for(let d=w+1;d<=Math.min(76,w+7);d++){if(clear&&!S.log[d]?.m?.some(Boolean))S.plan[d]=(S.plan[d]||[]).map(x=>x==='skip'?x:null);S.plan[d]=P.fillDay(d,S.plan[d],S,pack,rc);gap+=S.plan[d].filter(x=>!x).length}
 save();render(1);toast(gap?`Week planned, with ${gap} slot${gap>1?'s':''} left to choose`:clear?'Week shuffled':'Week planned',undo)}
function exampleWeek(){const undo=undoable();const w=Math.floor((day-1)/7)*7,e=pack.example[S.style];for(let k=0;k<7&&w+k<76;k++)S.plan[w+k+1]=[...e[k]];save();render(1);toast('Example week added',undo)}
function vFood(){
 view.innerHTML=head('Food')+`<div class="seg">${[['plan','Plan'],['recipes','Recipes'],['swaps','Swaps']].map(([k,l])=>`<button data-f="${k}" aria-pressed="${foodTab===k}">${l}</button>`).join('')}</div><div id="fb"></div>`;
 wireHead();$$('[data-f]').forEach(b=>b.onclick=()=>{foodTab=b.dataset.f;render()});({plan:fPlan,recipes:fRecipes,swaps:fSwaps})[foodTab]($('#fb'))}
function fPlan(el){
 const w=Math.floor((day-1)/7)*7,ds=Array.from({length:7},(_,i)=>w+1+i).filter(d=>d<=76),pl=S.plan[day]||[],any=ds.some(d=>S.plan[d]?.some(Boolean)),gaps=ds.reduce((n,d)=>n+slots().filter((t,i)=>t!=='shake'&&!S.plan[d]?.[i]).length,0),bread=pl.filter(id=>id&&rec(id)?.bread).length;
 el.innerHTML=`<div class="daynav"><button class="icon" id="pw" aria-label="Previous week" ${w?'':'disabled'}>${I.back}</button><b>Week ${w/7+1}, days ${ds[0]} to ${ds.at(-1)}</b><button class="icon" id="nw" aria-label="Next week" ${w<70?'':'disabled'}>${I.fwd}</button></div>
 <div class="week">${ds.map(d=>`<button data-d="${d}" aria-pressed="${d===day}" class="${S.plan[d]?.filter(Boolean).length===6?'full':''}" aria-label="${nice(d)}">${nice(d,{weekday:'short'})}<b>${P.dateOf(S.start,d).getDate()}</b></button>`).join('')}</div>
 <div>${slots().map((_,i)=>{const x=slotRow(day,i);return`<div class="row ${x.id==='skip'?'done':''}"><time>${S.times[i]}</time>${x.pic}<button class="main" data-slot="${i}"><span class="t">${esc(x.title)}</span><span class="s">${nm[x.ty]}${x.r?`, ${esc(x.r.serves.toLowerCase())}`:''}</span></button>${x.id?`<button class="icon" data-sw="${i}" aria-label="Change ${esc(x.title)}"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h15M15 4l4 4-4 4M20 16H5M9 12l-4 4 4 4"/></svg></button>`:''}</div>`}).join('')}</div>
 ${bread>1?'<div class="note"><b>Two bread dishes today.</b> The plan allows one wrap, pitta, flatbread or tortilla a day.</div>':''}
 <button class="setrow go" id="pf"><span><h3>Plan the week in one go</h3><span class="soft small">Busy days, meals, shopping, then cooking</span></span>${I.fwd}</button>
 ${gaps?`<div class="btns"><button class="btn" id="fw">${any?`Fill ${gaps} empty slot${gaps>1?'s':''}`:'Plan this week’s meals'}</button></div>`:''}${any?`<div class="btns"><button class="btn ${gaps?'alt':''}" id="pp">Prep this week</button></div>`:''}
 <div class="btns">${any?'<button class="btn line" id="rw">Shuffle week</button>':''}${P.phaseOf(day)===2?'<button class="btn line" id="ew">Example week</button>':''}</div>`;
 $('#pw').onclick=()=>{day=clamp(w);render(1)};$('#nw').onclick=()=>{day=clamp(w+8);render(1)};$$('.week [data-d]').forEach(b=>b.onclick=()=>{day=+b.dataset.d;render(1)});
 $('#pf').onclick=()=>planFlow(P.weekOf(day));if($('#pp'))$('#pp').onclick=prepSheet;if($('#fw'))$('#fw').onclick=()=>fillWeek();if($('#ew'))$('#ew').onclick=()=>{exampleWeek()};if($('#rw'))$('#rw').onclick=()=>{fillWeek(true)};
 $$('[data-slot]').forEach(b=>b.onclick=()=>openSlot(day,+b.dataset.slot));$$('.icon[data-sw]').forEach(b=>b.onclick=()=>picker(day,+b.dataset.sw))}
const KINDS=[['all','Everything'],['veg','No meat or fish'],['poultry','Meat'],['fish','Fish'],['fav','Favourites'],['mine','My recipes']];
const cards=(L,mark)=>L.length?`<div class="grid">${L.map(r=>`<button class="dish" data-r="${r.id}">${pic(r.id,'')}<b>${esc(r.title)}</b><span>${{meal:'Meal',snack:'Snack',side:'Side or sauce'}[r.type]}${r.serves?', '+esc(r.serves.toLowerCase()):''}${mark&&r.bread?'. Bread dish':''}${S.fav[r.id]>0?'. Favourite':S.fav[r.id]<0?'. Not planned':''}</span></button>`).join('')}</div>`:'<p class="soft" style="margin-top:20px">Nothing matches. Clear a filter or search for a single ingredient.</p>';
const match=(r,f)=>(f.type==='all'||r.type===f.type)&&(!f.phase||r.phases.includes(f.phase)||r.type==='side')&&(f.kind==='all'||(f.kind==='fav'?S.fav[r.id]>0:f.kind==='mine'?r.mine:r.kind===f.kind))&&(!f.q||(r.title+' '+r.ingredients.map(i=>i.t||'').join(' ')).toLowerCase().includes(f.q.toLowerCase().trim()));
function fRecipes(el){
 el.innerHTML=`<input type="search" id="q" placeholder="Search dishes or ingredients" aria-label="Search dishes or ingredients" value="${esc(filter.q)}">
 <div class="chips">${[['all','All'],['meal','Meals'],['snack','Snacks'],['side','Sides and sauces']].map(([k,l])=>`<button data-ty="${k}" aria-pressed="${filter.type===k}">${l}</button>`).join('')}</div>
 <div class="two"><select id="ps" aria-label="Phase"><option value="0">Any phase</option>${pack.phases.map((p,i)=>`<option value="${i+1}" ${filter.phase===i+1?'selected':''}>Days ${p.from} to ${p.to}</option>`).join('')}</select><select id="ks" aria-label="Kind">${KINDS.map(([k,l])=>`<option value="${k}" ${filter.kind===k?'selected':''}>${l}</option>`).join('')}</select></div><div class="btns"><button class="btn alt" id="nr">Add my own recipe</button></div><div id="res"></div>`;$('#nr').onclick=()=>editRecipe();
 const d=()=>{$('#res').innerHTML=cards(pack.recipes.filter(r=>match(r,filter)));pics($('#res'));$$('[data-r]').forEach(b=>b.onclick=()=>recipe(b.dataset.r))};d();
 $('#q').oninput=e=>{filter.q=e.target.value;d()};$$('[data-ty]').forEach(b=>b.onclick=()=>{filter.type=b.dataset.ty;$$('[data-ty]').forEach(x=>x.setAttribute('aria-pressed',x===b));d()});$('#ps').onchange=e=>{filter.phase=+e.target.value;d()};$('#ks').onchange=e=>{filter.kind=e.target.value;d()}}
function fSwaps(el){const late=P.phaseOf(day)===4;el.innerHTML=pack.swaps.map(s=>`<h2>${esc(s.title)}</h2><p>${esc(late&&s.late||s.items)}</p><p class="soft small" style="margin-top:8px">${esc(s.guide)}</p>`).join('')+`<h2>Daily rules</h2>${ruleList(day)}`}
function picker(d,i){
 const ty=slots()[i],f={q:'',kind:'all',stage:S.anyStage?'any':'now',type:ty==='shake'?'meal':ty},cur=S.plan[d]?.[i],bread=(S.plan[d]||[]).some((id,j)=>j!==i&&id&&rec(id)?.bread),ph=pack.phases[P.phaseOf(d)-1];
 const quick=[...(ty==='snack'?['bar']:['shake','out']),'skip'].filter(x=>x!==(cur||(ty==='shake'?'shake':'')));
 const s=sheet(`<h1>Choose a ${ty}</h1><p class="soft" style="margin:4px 0 12px">${nice(d)}, ${S.times[i]}</p>
 <div class="quick">${quick.map(x=>`<button data-qk="${x}"><span class="thumb mark">${FIXED[x][1]}</span><b>${x==='skip'?`Skip this ${ty}`:FIXED[x][0]}</b></button>`).join('')}<button id="uu"><span class="thumb mark">${I.fridge}</span><b>Use what I have</b></button></div>
 <div class="seg"><button data-st="now" aria-pressed="${f.stage==='now'}">Days ${ph.from} to ${ph.to}</button><button data-st="any" aria-pressed="${f.stage==='any'}">Every stage</button></div>
 <input type="search" id="pq" placeholder="Search dishes or ingredients" aria-label="Search dishes or ingredients">
 <div class="two" style="margin-top:12px"><select id="pt" aria-label="Meals or snacks">${[['meal','Meals'],['snack','Snacks'],['all','Meals and snacks']].map(([k,l])=>`<option value="${k}" ${k===f.type?'selected':''}>${l}</option>`).join('')}</select><select id="pk" aria-label="Kind">${KINDS.map(([k,l])=>`<option value="${k}">${l}</option>`).join('')}</select></div>
 ${bread?'<div class="note">This day already has a bread dish, and the plan allows one. Others are marked.</div>':''}<div id="pr"></div>`);
 const dr=()=>{$('#pr',s).innerHTML=cards(pack.recipes.filter(r=>r.type!=='side'&&(f.stage==='any'||P.allowed(r,d,pack))&&r.id!==cur&&(f.q||f.kind==='fav'||!(S.fav[r.id]<0))&&match(r,{phase:0,...f})),bread);pics($('#pr',s));$$('[data-r]',s).forEach(b=>b.onclick=()=>setSlot(d,i,b.dataset.r))};dr();
 $('#uu',s).onclick=()=>useUpSheet(d,i);
 $$('[data-qk]',s).forEach(b=>b.onclick=()=>setSlot(d,i,b.dataset.qk));$$('[data-st]',s).forEach(b=>b.onclick=()=>{f.stage=b.dataset.st;$$('[data-st]',s).forEach(x=>x.setAttribute('aria-pressed',x===b));dr()});
 $('#pq',s).oninput=e=>{f.q=e.target.value;dr()};$('#pt',s).onchange=e=>{f.type=e.target.value;dr()};$('#pk',s).onchange=e=>{f.kind=e.target.value;dr()}}
// ---------- Go-to meals and own recipes
const dayList=d=>d.length===7?'every day':d.length===0?'no days':[1,2,3,4,5,6,0].filter(x=>d.includes(x)).map(x=>DN[x]).join(', ');
const gotoOf=id=>Object.entries(S.goto).filter(([,g])=>g.id===id).map(([i,g])=>`${S.times[i]}, ${dayList(g.days)}`).join('; ');
// Put a go-to into days already planned, leaving anything ticked, skipped or in the past alone
function applyGoto(i){const g=S.goto[i];if(!g)return 0;let n=0;for(let d=Math.max(1,today());d<=76;d++){if(!S.plan[d]?.some(Boolean)||S.log[d]?.m?.[i]||S.plan[d][i]==='skip'||S.plan[d][i]===g.id||!g.days.includes(P.dateOf(S.start,d).getDay()))continue;S.plan[d][i]=g.id;n++}return n}
function gotoSheet(id,at){const r=rec(id),was=Object.keys(S.goto).find(i=>S.goto[i].id===id);let i=+(was??at??slots().findIndex(t=>t===r.type)),days=was!=null?[...S.goto[was].days]:[1,2,3,4,5,6,0];
 const s=sheet(''),dr=()=>{const o=S.goto[i],other=o&&o.id!==id?rec(o.id):null;$('.body',s).innerHTML=`<h1>Your go-to</h1><p class="soft" style="margin:8px 0 0">${esc(r.title)}. The planner uses this for you, and you can still swap any single day.</p>
 <label class="f">When<select id="gi">${slots().map((t,k)=>`<option value="${k}" ${k===i?'selected':''}>${S.times[k]}, ${nm[t].toLowerCase()}</option>`).join('')}</select></label><p style="font-weight:600;margin:16px 0 8px">Which days</p><div class="week">${[1,2,3,4,5,6,0].map(x=>`<button style="min-height:46px" data-gd="${x}" aria-pressed="${days.includes(x)}">${DN[x]}</button>`).join('')}</div>${other?`<div class="note">This replaces ${esc(other.title)} as your ${S.times[i]} go-to.</div>`:''}
 <div class="btns"><button class="btn" id="gs">Save go-to</button></div>${was!=null?'<div class="btns"><button class="btn line" id="gx">Stop using as a go-to</button></div>':''}`;
  $('#gi',s).onchange=e=>{i=+e.target.value;dr()};$$('[data-gd]',s).forEach(b=>b.onclick=()=>{const x=+b.dataset.gd;days=days.includes(x)?days.filter(y=>y!==x):[...days,x];dr()});
  $('#gs',s).onclick=()=>{if(!days.length)return toast('Pick at least one day');if(was!=null)delete S.goto[was];S.goto[i]={id,days};const n=applyGoto(i);save();closeAll();render(1);toast(n?`Saved, and added to ${n} planned day${n>1?'s':''}`:'Saved. The planner will use it')};
  if(was!=null)$('#gx',s).onclick=()=>{const undo=undoable();delete S.goto[was];save();closeAll();render(1);toast('No longer a go-to',undo)}};dr()}
function gotoList(){const s=sheet(`<h1>Go-to meals</h1><p class="soft" style="margin:8px 0 16px">Foods you have at the same time most days. Open any recipe to add one.</p>${Object.keys(S.goto).filter(i=>rec(S.goto[i].id)).map(i=>`<div class="row">${pic(S.goto[i].id,'thumb')}<button class="main" data-gg="${S.goto[i].id}"><span class="t">${esc(rec(S.goto[i].id).title)}</span><span class="s">${S.times[i]}, ${dayList(S.goto[i].days)}</span></button></div>`).join('')||'<p>None yet.</p>'}`);$$('[data-gg]',s).forEach(b=>b.onclick=()=>gotoSheet(b.dataset.gg))}
function editRecipe(id){const m=S.mine.find(x=>x.id===id),lines=x=>(x||[]).join('\n');let file=null;
 const s=sheet(`<h1>${m?'Edit recipe':'Add my own recipe'}</h1><label class="f">Name<input type="text" id="en" maxlength="80" value="${esc(m?.title||'')}"></label><div class="two"><label class="f">Type<select id="et"><option value="snack">Snack</option><option value="meal" ${m?.type==='meal'?'selected':''}>Meal</option></select></label><label class="f">Serves<select id="es">${[1,2,3,4,5,6].map(x=>`<option ${m?.n===x?'selected':''}>${x}</option>`).join('')}</select></label></div>
 <label class="f">Ingredients<small>One per line, with the amount first</small><textarea id="ei" rows="6" placeholder="40g of oats">${esc(lines(m?.ing))}</textarea></label><label class="f">Method<small>One step per line. Mention “the night before” and it shows up in tonight’s jobs</small><textarea id="em" rows="6">${esc(lines(m?.steps))}</textarea></label>
 <div class="btns"><button class="btn line" id="ep">${m?.pic?'Change photo':'Add a photo'}</button></div><div class="btns"><button class="btn" id="ev">Save recipe</button></div>${m?'<div class="btns"><button class="btn line" id="ex">Delete recipe</button></div>':''}`);
 $('#ep',s).onclick=()=>pickFile('image/*',async f=>{try{const u=URL.createObjectURL(f),i=new Image();i.src=u;await i.decode();const k=Math.min(1,800/Math.max(i.width,i.height)),c=document.createElement('canvas');c.width=i.width*k;c.height=i.height*k;c.getContext('2d').drawImage(i,0,0,c.width,c.height);URL.revokeObjectURL(u);file=await(await new Promise(r=>c.toBlob(r,'image/jpeg',.82))).arrayBuffer();$('#ep',s).textContent='Photo ready'}catch{toast('That photo could not be opened. Try another one.')}});
 $('#ev',s).onclick=async()=>{const sp=q=>$(q,s).value.split('\n').map(x=>x.trim()).filter(Boolean),title=$('#en',s).value.trim(),ing=sp('#ei'),steps=sp('#em');if(!title)return toast('Give it a name first');if(!ing.length)return toast('Add at least one ingredient');
  let nid=id;if(!nid){nid=C.slug(title);if(nid==='my-')nid='my-recipe';const base=nid;for(let k=2;S.mine.some(x=>x.id===nid);k++)nid=base+'-'+k}const x={id:nid,title,type:$('#et',s).value,n:+$('#es',s).value,ing,steps:steps.length?steps:['Put it together and enjoy.'],pic:!!file||!!m?.pic};
  if(file){await put('kv','pic:'+nid,file);dropUrl(nid+':p')}if(m)S.mine[S.mine.indexOf(m)]=x;else S.mine.push(x);C.mix(pack,S.mine);save();closeAll();render(1);recipe(nid);toast('Recipe saved')};
 if(m)$('#ex',s).onclick=async()=>{const undo=undoable();S.mine=S.mine.filter(x=>x!==m);for(const i in S.goto)if(S.goto[i].id===id)delete S.goto[i];for(const d in S.plan)S.plan[d]=S.plan[d].map(x=>x===id?null:x);delete S.fav[id];delete S.list.meals[id];C.mix(pack,S.mine);save();closeAll();render(1);toast('Recipe deleted',undo)}}
function recipe(id,at){const r=rec(id);if(!r)return;
 const s=sheet(`${pic(id,'photo')}<h1>${esc(r.title)}</h1><p class="soft" style="margin:8px 0 0">${esc(r.serves)}${r.bread?'. Counts as your one bread dish today':''}</p>${r.type==='side'?'':`<div class="rate"><button data-fv="1" aria-pressed="${S.fav[id]>0}">${I.heart}Favourite</button><button data-fv="-1" aria-pressed="${S.fav[id]<0}">${I.no}Never again</button></div>`}${r.type==='side'?'':`<button class="setrow go" id="gt"><span><h3>${gotoOf(id)?'Your go-to':'Make this a go-to'}</h3><span class="soft small">${gotoOf(id)||'Fills the same time for you on the days you pick'}</span></span>${I.fwd}</button>`}${r.intro?`<p style="margin-top:12px">${esc(r.intro)}</p>`:''}
 <h2>Ingredients</h2><ul class="ingr">${r.ingredients.map(x=>x.h?`<li class="h">${esc(x.h)}</li>`:`<li>${esc(x.t)}</li>`).join('')}</ul><h2>Method</h2><ol class="steps">${r.steps.map(x=>`<li>${esc(x)}</li>`).join('')}</ol>${r.tip?`<div class="note">${esc(r.tip)}</div>`:''}
 <div class="btns"><button class="btn line" id="sl1">${S.list.meals[id]?`On your shopping list (${S.list.meals[id]}). Add again`:'Add to shopping list'}</button></div>${r.mine?'<div class="btns"><button class="btn line" id="ed">Edit recipe</button></div>':'<div class="btns"><button class="btn line" id="orig">Check against the original page</button></div>'}<div id="ob"></div>${at&&!at.add?`<div class="btns"><button class="btn line" id="skp">Skip this ${slots()[at.i]}</button></div>`:''}<div class="actbar">${at?.add?`<button class="btn" id="ad">Add to ${nice(at.d,{weekday:'long'})}</button><button class="btn alt" id="ck">Cook</button>`:`<button class="btn" id="ck">Cook this</button>${at?'<button class="btn alt" id="swp">Swap</button>':''}`}</div>`);
 $('#sl1',s).onclick=e=>{const M=S.list.meals,b=e.currentTarget;M[id]=(M[id]||0)+1;save();b.textContent=`On your shopping list (${M[id]}). Add again`;toast('Ingredients added',()=>{if(--M[id]<=0)delete M[id];save();b.textContent=M[id]?`On your shopping list (${M[id]}). Add again`:'Add to shopping list';if(tab==='shop')render(1)});if(tab==='shop')render(1)};
 if($('#gt',s))$('#gt',s).onclick=()=>gotoSheet(id,at?.i);if(r.mine)$('#ed',s).onclick=()=>editRecipe(id);else $('#orig',s).onclick=async e=>{const u=await img(id+':c');e.target.parentNode.remove();$('#ob',s).innerHTML=u?`<img class="card-scan" alt="Original recipe page for ${esc(r.title)}" src="${u}">`:'<p>No original page for this one.</p>'};$('#ck',s).onclick=()=>cook(r);if(at?.add)$('#ad',s).onclick=()=>setSlot(at.d,at.i,id);
 $$('[data-fv]',s).forEach(b=>b.onclick=()=>{const v=+b.dataset.fv;if(S.fav[id]===v)delete S.fav[id];else S.fav[id]=v;save();$$('[data-fv]',s).forEach(x=>x.setAttribute('aria-pressed',S.fav[id]===+x.dataset.fv));toast(S.fav[id]>0?'You’ll see this more often':S.fav[id]<0?'The planner won’t pick this again':'Rating removed');render(1)});
 if(at&&!at.add){$('#swp',s).onclick=()=>picker(at.d,at.i);$('#skp',s).onclick=()=>setSlot(at.d,at.i,'skip')}}

// ---------- Shop
let gotOpen=false;
const times=n=>n===1?'once':n===2?'twice':n+' times';
// One view of the list, shared by the Shop tab and the week planner
let homeOpen=false;
function shopData(a,b){const X=S.list,ord=S.aisles||[],at=t=>t==='Sides to make'?99:ord.includes(t)?ord.indexOf(t):50,G=P.shopping(a,b,S,pack,X).sort((p,q)=>at(p[0])-at(q[0])),all=G.flatMap(g=>g[1]),key=X.plan?a+'-'+b:'picked',got=S.shop[key]||={};
 // A tick remembers the amount, so adding another meal brings the item back if you now need more
 const has=e=>got[e.k]===true||got[e.k]===(e.qty||'-'),isHome=e=>!!S.have[e.k]&&!S.low[e.k]&&!has(e)&&!e.for.has('Added by you'),home=all.filter(isHome),left=all.filter(e=>!has(e)&&!isHome(e));
 const item=e=>`<button class="item ${has(e)?'got':''}" role="checkbox" aria-checked="${has(e)}" data-tick="${esc(e.k)}"><span class="main"><span class="t">${esc(e.t)}${e.qty?`, <span style="display:inline;font-weight:400">${esc(e.qty)}</span>`:''}</span><span class="s">${esc(e.for.size>2?`${e.for.size} dishes`:[...e.for].join(', '))}</span></span><span class="tick" aria-checked="${has(e)}"><i>${I.check}</i></span></button>`;
 // Undo swaps the whole state, so look the ticks up again when one changes
 const toggle=k=>{const e=all.find(y=>y.k===k),g=S.shop[key]||={};if(has(e))delete g[k];else{g[k]=e.qty||'-';delete S.low[k]}};
 return{G,all,got,has,item,home,isHome,left,toggle,toSend:()=>G.map(([t,L])=>[t,L.filter(e=>!has(e)&&!isHome(e))]).filter(x=>x[1].length)}}
function kitchen(){let q='';const G=P.shopping(1,0,S,pack,{plan:false,meals:Object.fromEntries(pack.recipes.map(r=>[r.id,1])),items:[]}).map(([t,L])=>[t,L.filter(e=>!e.raw)]).filter(([t,L])=>L.length&&t!=='Sides to make'&&t!=='Everything else'),H='Herbs, spices and oils';G.sort((x,y)=>(y[0]===H)-(x[0]===H));const open=new Set([H]);
 const s=sheet(`<h1>Always in my kitchen</h1><p class="soft" style="margin:8px 0 12px">These stay off your shopping lists. When one runs low, tap it in Shop to add it back.</p><input type="search" id="kq" placeholder="Search ingredients" aria-label="Search ingredients"><div class="btns"><button class="btn alt" id="kall">Add all herbs, spices and oils</button></div><div id="kl"></div>`);
 const row=e=>`<div class="setrow"><span>${esc(e.t)}</span><button class="sw" role="switch" aria-checked="${!!S.have[e.k]}" aria-label="${esc(e.t)}" data-hv="${esc(e.k)}"></button></div>`;
 const dr=()=>{const f=q.toLowerCase().trim();$('#kl',s).innerHTML=f?(G.flatMap(g=>g[1]).filter(e=>e.k.includes(f)).map(row).join('')||'<p class="soft" style="margin-top:16px">Nothing matches.</p>'):G.map(([t,L])=>`<details data-kg="${esc(t)}" ${open.has(t)?'open':''}><summary><span>${t}<span class="soft small">${L.filter(e=>S.have[e.k]).length} of ${L.length}</span></span>${I.fwd}</summary>${L.map(row).join('')}</details>`).join('');
  $$('[data-kg]',s).forEach(e=>e.ontoggle=()=>e.open?open.add(e.dataset.kg):open.delete(e.dataset.kg));$$('[data-hv]',s).forEach(b=>b.onclick=()=>{const k=b.dataset.hv;if(S.have[k])delete S.have[k];else S.have[k]=1;delete S.low[k];save();const y=s.scrollTop;dr();s.scrollTop=y;$(`[data-hv="${CSS.escape(k)}"]`,s)?.focus({preventScroll:true})})};dr();
 $('#kq',s).oninput=e=>{q=e.target.value;dr()};$('#kall',s).onclick=()=>{const add=G.find(g=>g[0]===H)[1].filter(e=>!S.have[e.k]);add.forEach(e=>S.have[e.k]=1);save();dr();toast(add.length?`${add.length} added`:'They’re all on already',add.length?()=>{add.forEach(e=>delete S.have[e.k]);save();if(s.isConnected)dr();if(tab==='shop')render(1)}:null)};
 const shut=s._close;s._close=()=>{shut();if(tab==='shop')render(1)};$('.bar button',s).onclick=s._close}
function aisles(){const all=[...P.AISLE_ORDER,'Everything else'];sorter('Shop order','Put these in the order you walk round your supermarket.',[...(S.aisles||all)],x=>x,o=>{S.aisles=o})}
function vShop(){
 const a=shopFrom??day,b=Math.min(76,a+shopLen-1),X=S.list,{G,all,got,has,item,home,isHome,left,toggle,toSend}=shopData(a,b),n=all.length-home.length,planned=Array.from({length:b-a+1},(_,i)=>a+i).filter(d=>S.plan[d]?.some(Boolean)).length;
 const M=Object.entries(X.meals).filter(([id])=>rec(id)),sd=o=>P.dateOf(S.start,o).toLocaleDateString('en-GB',{day:'numeric',month:'short'});
 view.innerHTML=head('Shop')+`<div class="setrow"><span><h3>My planned meals</h3><span class="soft small">${X.plan?`${sd(a)} to ${sd(b)}, ${planned} day${planned===1?'':'s'} planned`:'Not in this list'}</span></span>${sw('lp',X.plan,'Include my planned meals')}</div>
 ${X.plan?`<div class="two" style="margin-top:12px"><label class="f" style="margin:0">From<input type="date" id="sf" value="${iso(P.dateOf(S.start,a))}" min="${S.start}" max="${iso(P.dateOf(S.start,76))}"></label><label class="f" style="margin:0">For<select id="sl">${[...new Set([1,2,3,4,5,7,14,shopLen])].sort((p,q)=>p-q).map(x=>`<option value="${x}" ${x===shopLen?'selected':''}>${x} day${x>1?'s':''}</option>`).join('')}</select></label></div>`:''}
 ${M.length?`<h2>Meals you’ve picked</h2><div>${M.map(([id,c])=>`<div class="row">${pic(id,'thumb')}<button class="main" data-rec="${id}"><span class="t">${esc(rec(id).title)}</span><span class="s">Make it ${times(c)}, serves ${rec(id).n*c}</span></button><button class="round" data-lm="${id}" aria-label="${c===1?'Remove':'One fewer'} ${esc(rec(id).title)}">${c===1?I.x:I.minus}</button><button class="round" data-lp="${id}" aria-label="One more ${esc(rec(id).title)}">${I.plus}</button></div>`).join('')}</div>`:''}
 <div class="btns" style="margin-top:16px"><button class="btn alt" id="am">Add meals</button><button class="btn" id="sh" ${left.length?'':'disabled'}>Send list</button></div>
 <form id="af" class="addf"><input type="text" id="ai" placeholder="Add an item, like 2 lemons" aria-label="Add an item" enterkeyhint="done" autocomplete="off"><button class="btn alt" aria-label="Add item">${I.plus}</button></form>
 ${all.length?`<p style="margin-top:16px"><b>${left.length?`${left.length} of ${n} left to get`:'Everything ticked off'}</b></p>${G.map(([t,L])=>[t,L.filter(e=>!has(e)&&!isHome(e))]).filter(x=>x[1].length).map(([t,L])=>`<h2>${t}</h2><div>${L.map(item).join('')}</div>`).join('')}${left.length<n?`<details ${gotOpen?'open':''} id="gd"><summary>In the basket, ${n-left.length}${I.fwd}</summary>${all.filter(has).map(item).join('')}</details>`:''}
 ${home.length?`<details ${homeOpen?'open':''} id="hd"><summary>Already in your kitchen, ${home.length}${I.fwd}</summary><p class="soft small">Running low? Tap it to put it back on this list.</p>${home.map(e=>`<button class="item" data-low="${esc(e.k)}"><span class="main"><span class="t">${esc(e.t)}</span><span class="s">${esc(e.qty||'')}</span></span><span class="round">${I.plus}</span></button>`).join('')}</details>`:''}
 <div style="margin-top:12px">${goRow('ki','Always in my kitchen',Object.keys(S.have).length?`${Object.keys(S.have).length} thing${Object.keys(S.have).length>1?'s':''} kept off your lists`:'Keep oils, spices and staples off your lists')}${goRow('ao','Shop order','Match the aisles in your supermarket')}</div>
 <p class="soft small" style="margin-top:16px">Repeated ingredients are added together and rounded up to whole ones, so check your cupboards first. A palm means a palm-sized portion.</p><div class="btns"><button class="btn line" id="ut">Untick all</button>${M.length||X.items.length?'<button class="btn line" id="cl">Clear my extras</button>':''}</div>`:`<h2>Nothing to buy yet</h2><p class="soft">Pick some meals, or plan your week and the list builds itself.</p>`}`;
 wireHead();const redo=(msg,f)=>{const undo=undoable();f();save();render(1);toast(msg,undo)};
 $('[data-sw=lp]').onclick=()=>{X.plan=!X.plan;save();render(1)};
 if(X.plan){$('#sf').onchange=e=>{if(!e.target.value)return;const[y,m,d]=e.target.value.split('-').map(Number);shopFrom=clamp(P.dayOf(S.start,new Date(y,m-1,d)));render()};$('#sl').onchange=e=>{shopLen=+e.target.value;render()}}
 $('#am').onclick=addMeals;$('#sh').onclick=()=>sendList(toSend());
 $('#af').onsubmit=e=>{e.preventDefault();const v=$('#ai').value.trim();if(!v)return;redo(`${v} added`,()=>X.items.push(v))};
 $$('[data-rec]').forEach(x=>x.onclick=()=>recipe(x.dataset.rec));$$('[data-lp]').forEach(x=>x.onclick=()=>{X.meals[x.dataset.lp]++;save();render(1)});
 $$('[data-lm]').forEach(x=>x.onclick=()=>{const id=x.dataset.lm;if(X.meals[id]>1){X.meals[id]--;save();render(1)}else redo(`${rec(id).title} removed`,()=>{delete X.meals[id]})});
 if($('#gd'))$('#gd').ontoggle=e=>{gotOpen=e.target.open};if($('#hd'))$('#hd').ontoggle=e=>{homeOpen=e.target.open};if($('#ki')){$('#ki').onclick=kitchen;$('#ao').onclick=aisles}
 $$('[data-low]').forEach(x=>x.onclick=()=>redo('Back on the list',()=>{S.low[x.dataset.low]=true}));
 $$('[data-tick]').forEach(x=>x.onclick=()=>{const e=all.find(y=>y.k===x.dataset.tick),on=has(e);redo(on?'Back on the list':'In the basket',()=>toggle(e.k))});
 if($('#ut'))$('#ut').onclick=()=>redo('Everything unticked',()=>{for(const k in got)delete got[k]});
 if($('#cl'))$('#cl').onclick=()=>redo('Your picked meals and items are cleared',()=>{X.meals={};X.items=[]})}
function addMeals(){const X=S.list,f={type:'all',phase:0,kind:'all',q:''};
 const s=sheet(`<h1>Add meals to your list</h1><p class="soft" style="margin:4px 0 12px">Tap + and all the ingredients go on. Anything repeated is added together.</p><input type="search" id="lq" placeholder="Search dishes or ingredients" aria-label="Search dishes or ingredients"><div class="two" style="margin-top:12px"><select id="lt" aria-label="Meals or snacks">${[['all','Meals and snacks'],['meal','Meals'],['snack','Snacks'],['side','Sides and sauces']].map(([k,l])=>`<option value="${k}">${l}</option>`).join('')}</select><select id="lk" aria-label="Kind">${KINDS.map(([k,l])=>`<option value="${k}">${l}</option>`).join('')}</select></div><div id="lr" style="margin-top:8px"></div><div class="actbar"><button class="btn" id="ld"></button></div>`);
 const row=r=>{const c=X.meals[r.id]||0;return`<div class="row" data-row="${r.id}">${pic(r.id,'thumb')}<button class="main" data-o="${r.id}"><span class="t">${esc(r.title)}</span><span class="s">${c?`On your list, serves ${r.n*c}`:esc(r.serves||'Side or sauce')}</span></button>${c?`<button class="round" data-m="${r.id}" aria-label="One fewer ${esc(r.title)}">${I.minus}</button><b style="min-width:12px;text-align:center">${c}</b>`:''}<button class="round ${c?'on':''}" data-p="${r.id}" aria-label="Add ${esc(r.title)}">${I.plus}</button></div>`};
 const bar=()=>{const c=Object.keys(X.meals).length;$('#ld',s).textContent=c?`Done, ${c} meal${c>1?'s':''} picked`:'Done'};
 const wire=el=>{$$('[data-o]',el).forEach(b=>b.onclick=()=>recipe(b.dataset.o));const ch=(id,n)=>{X.meals[id]=(X.meals[id]||0)+n;if(X.meals[id]<=0)delete X.meals[id];save();const o=$(`[data-row="${id}"]`,s),t=document.createElement('div');t.innerHTML=row(rec(id));const nw=t.firstChild;o.replaceWith(nw);pics(nw);wire(nw);bar();$(`[data-p]`,nw).focus({preventScroll:true})};$$('[data-p]',el).forEach(b=>b.onclick=()=>ch(b.dataset.p,1));$$('[data-m]',el).forEach(b=>b.onclick=()=>ch(b.dataset.m,-1))};
 const dr=()=>{const L=pack.recipes.filter(r=>(f.type!=='all'||r.type!=='side'||f.q)&&match(r,f));$('#lr',s).innerHTML=L.map(row).join('')||'<p class="soft" style="margin-top:16px">Nothing matches. Try a single ingredient.</p>';pics($('#lr',s));wire($('#lr',s))};dr();bar();s._draw=()=>{dr();bar()};
 $('#lq',s).oninput=e=>{f.q=e.target.value;dr()};$('#lt',s).onchange=e=>{f.type=e.target.value;dr()};$('#lk',s).onchange=e=>{f.kind=e.target.value;dr()};const shut=s._close;$('#ld',s).onclick=()=>{shut();render(1)};$('.bar button',s).onclick=()=>{shut();render(1)}}
function sendList(G){const n=G.reduce((x,g)=>x+g[1].length,0),opt=(id,ic,t,d)=>`<button class="setrow go" id="${id}"><span style="display:flex;align-items:center;gap:16px"><span class="thumb mark">${ic}</span><span><h3>${t}</h3><span class="soft small">${d}</span></span></span>${I.fwd}</button>`;
 const s=sheet(`<h1>Send your list</h1><p class="soft" style="margin:4px 0 12px">${n} item${n>1?'s':''}, without anything you’ve ticked off.</p>${opt('xw',I.chat,'WhatsApp','Opens a message with the list ready to send')}${opt('xs',I.share,'Notes and other apps','Notes, Reminders, Messages, email and more')}${opt('xp',I.pic,'Picture','Save it to Photos or send it to anyone')}${opt('xc',I.copy,'Copy','Paste it wherever you like')}`);
 $('#xw',s).onclick=()=>{const w=document.createElement('a');w.href='https://wa.me/?text='+encodeURIComponent(P.listText(G,true));w.target='_blank';w.rel='noopener';w.click()};
 $('#xs',s).onclick=()=>shareText(P.listText(G));$('#xp',s).onclick=()=>listPicture(G);
 $('#xc',s).onclick=async()=>{try{await navigator.clipboard.writeText(P.listText(G));toast('List copied')}catch{toast('Copying is blocked here. Use Notes and other apps instead')}}}
async function sharePng(c,name,done){const b=await new Promise(r=>c.toBlob(r,'image/png')),f=new File([b],name,{type:'image/png'});
 try{if(navigator.canShare?.({files:[f]}))return await navigator.share({files:[f]})}catch(e){if(e.name==='AbortError')return}
 const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=f.name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),6e4);toast(done)}
async function listPicture(G){
 await Promise.all(['700 34px','400 34px','italic 700 72px'].map(f=>document.fonts.load(f+' "Instrument Sans"'))).catch(()=>{});
 const c=document.createElement('canvas'),x=c.getContext('2d'),W=1080,pad=56,F=(z,w=400,i='')=>x.font=`${i} ${w} ${z}px "Instrument Sans", sans-serif`,n=G.reduce((k,g)=>k+g[1].length,0),cols=n>16?2:1,gap=48,cw=(W-pad*2-gap*(cols-1))/cols;
 // Lay out first: headings never sit alone at the foot of a column
 const wrap=(t,w)=>{const o=[''];for(const k of t.split(' ')){const y=o.at(-1)?o.at(-1)+' '+k:k;if(x.measureText(y).width>w&&o.at(-1))o.push(k);else o[o.length-1]=y}return o};
 const B=[];for(const[t,L]of G)L.forEach((e,i)=>{F(30,400);const ls=wrap(e.t+(e.qty?', '+e.qty:''),cw-52);B.push({head:i?null:t,of:t,ls,h:(i?0:76)+ls.length*38+16})});
 const total=B.reduce((k,z)=>k+z.h,0);let H=0;const col=[[]];let y=0;for(const z of B){if(col.length<cols&&y+z.h/2>total/cols){col.push([]);y=0;if(!z.head){z.head=z.of;z.h+=76}}col.at(-1).push({...z,y});y+=z.h;H=Math.max(H,y)}
 c.width=W;c.height=Math.ceil(200+H+pad);x.fillStyle='#ffffff';x.fillRect(0,0,W,c.height);x.fillStyle='#cf1230';x.fillRect(0,0,W,12);x.fillStyle='#121a21';F(72,700,'italic');x.fillText('Shopping list',pad,118);F(30);x.fillStyle='#4d5b66';x.textAlign='right';x.fillText(`${n} item${n>1?'s':''}`,W-pad,114);x.textAlign='left';
 col.forEach((C,k)=>{const X=pad+k*(cw+gap);C.forEach(z=>{let Y=176+z.y;if(z.head){F(34,700);x.fillStyle='#0a5f80';x.fillText(z.head,X,Y+48);Y+=76}x.strokeStyle='#74838f';x.lineWidth=3;x.beginPath();x.roundRect(X+2,Y+4,28,28,7);x.stroke();F(30);x.fillStyle='#121a21';z.ls.forEach((l,q)=>x.fillText(l,X+48,Y+28+q*38))})});
 await sharePng(c,'shopping-list.png','Picture saved')}
async function shareText(t){try{if(navigator.share)return await navigator.share({text:t})}catch(e){if(e.name==='AbortError')return}try{await navigator.clipboard.writeText(t);toast('List copied')}catch{toast('Could not share the list from this browser')}}

// ---------- Progress
function trendHtml(){const D=Object.keys(S.log).map(Number).sort((a,b)=>a-b),R=FEEL.map(([k,n])=>{const p=D.filter(d=>S.log[d].f?.[k]).map(d=>[d,S.log[d].f[k]]);if(p.length<2)return'';const a=p[0][0],z=p.at(-1)[0],x=d=>4+(d-a)/(z-a)*192,y=v=>38-(v-1)*8.5,av=q=>q.reduce((s,i)=>s+i[1],0)/q.length,h=Math.ceil(p.length/2),one=av(p.slice(0,h)),two=av(p.slice(-h)),df=two-one;
  return`<div class="trend"><span><b>${n}</b><span class="soft small">${Math.abs(df)<.25?'Steady':df>0?'Going up':'Going down'}, ${two.toFixed(1)} lately</span></span><svg viewBox="0 0 200 42" role="img" aria-label="${n} from day ${a} to day ${z}"><polyline points="${p.map(([d,v])=>x(d).toFixed(1)+','+y(v)).join(' ')}"/><circle cx="${x(z)}" cy="${y(p.at(-1)[1])}" r="3.5"/></svg></div>`}).join('');return R?`<h2>How you’ve felt</h2>${R}`:''}
async function vProgress(){
 const t=today(),upto=Math.max(0,Math.min(76,t)),L=Object.entries(S.log),abs=L.filter(([,l])=>l.abs).length,ch=L.filter(([,l])=>l.ch).length,ate=L.reduce((n,[,l])=>n+(l.m||[]).filter(Boolean).length,0);
 const st=streak();
 const b=S.body,pd=[0,...Array.from({length:76},(_,i)=>i+1).filter(P.isPhoto)];
 view.innerHTML=head('Progress')+dial(score,clamp(t),`${L.filter(([d])=>score(d)>=.75).length} strong days so far`)+
 `<div class="stats"><div><b>${st}</b><span>days in a row at 75% or more</span></div><div><b>${ch}</b><span>challenges finished</span></div><div><b>${abs}</b><span>abs sessions done</span></div></div><p class="soft" style="margin-top:16px">${ate} meals and snacks on plan.</p><div class="btns"><button class="btn alt" id="shr">Share my progress</button></div>
 ${trendHtml()}<h2>Weekly reviews</h2>${Array.from({length:11},(_,i)=>C.review(S,i+1)).filter(r=>r.any).map(r=>`<button class="setrow go" data-rw="${r.w}"><span><h3>Week ${r.w}</h3><span class="soft small">${pct(r.avg)} of the plan</span></span>${I.fwd}</button>`).join('')||'<p class="soft">Your first one appears once you’ve ticked something.</p>'}
 <h2 id="shots">Photos</h2><p class="soft small">Day 0 is your starting point. Then once a week, plus the last day. They stay on this phone.</p>${t>=1||!shotDays?.includes(0)?`<div class="btns" style="margin-bottom:16px"><button class="btn alt" id="tn">${I.cam.replace('class="i"','class="i" style="width:22px;height:22px"')}${t>=1?'Take today’s photo':'Take your day 0 photo'}</button></div>`:''}<div class="shots">${pd.map(d=>`<button data-shot="${d}" aria-label="Photo for day ${d}">Day ${d}</button>`).join('')}</div>${shotDays?.length>1?`<div class="btns"><button class="btn alt" id="fm">${I.film.replace('class="i"','class="i" style="width:22px;height:22px"')}Make my film</button></div>`:''}
 <h2>Measurements</h2><p class="soft small">Optional. Leave either one blank.</p><div class="two" style="margin-top:12px"><input type="number" inputmode="decimal" step="0.1" min="0" id="kg" placeholder="Weight, kg" aria-label="Weight in kilograms"><input type="number" inputmode="decimal" step="0.1" min="0" id="cm" placeholder="Waist, cm" aria-label="Waist in centimetres"></div><div class="btns"><button class="btn alt" id="ab">Add measurement</button></div>
 <div>${[...b].reverse().map((x,i)=>`<div class="row"><span class="main"><span class="t">${[x.kg&&x.kg+' kg',x.cm&&x.cm+' cm waist'].filter(Boolean).join(', ')}</span><span class="s">${new Date(x.at).toLocaleDateString('en-GB',{day:'numeric',month:'long'})}</span></span><button class="icon" data-db="${b.length-1-i}" aria-label="Delete measurement">${I.x}</button></div>`).join('')}</div>`;
 wireHead();$$('.dial [data-day]').forEach(p=>p.onclick=()=>{day=+p.dataset.day;tab='today';peek=true;render()});$('#shr').onclick=shareCard;$$('[data-rw]').forEach(b=>b.onclick=()=>reviewSheet(+b.dataset.rw));
 $('#ab').onclick=()=>{const kg=+$('#kg').value,cm=+$('#cm').value;if(!kg&&!cm)return toast('Enter a weight or a waist measurement first');b.push({at:Date.now(),kg:kg||null,cm:cm||null});save();render(1)};
 $$('[data-db]').forEach(x=>x.onclick=()=>{const undo=undoable();b.splice(+x.dataset.db,1);save();render(1);toast('Measurement deleted',undo)});
 $$('[data-shot]').forEach(x=>x.onclick=()=>shot(+x.dataset.shot));
 if($('#fm'))$('#fm').onclick=filmSheet;if($('#tn'))$('#tn').onclick=()=>addShot(t<1?0:Math.min(76,t));const have=await keys('shot');
 for(const d of have.filter(k=>typeof k==='number'&&!pd.includes(k)).sort((x,y)=>x-y)){const g=$('.shots');if(!g||$(`[data-shot="${d}"]`))continue;const x=document.createElement('button');x.dataset.shot=d;x.setAttribute('aria-label',`Photo for day ${d}`);x.onclick=()=>shot(d);const nx=$$('[data-shot]',g).find(y=>+y.dataset.shot>d);nx?nx.before(x):g.append(x)}
 for(const d of have){const e=$(`[data-shot="${d}"]`),bf=await get('shot',d);if(e&&bf)e.innerHTML=`<img alt="" src="${URL.createObjectURL(new Blob([bf],{type:'image/jpeg'}))}"><span>Day ${d}</span>`}}
const jpg=x=>URL.createObjectURL(new Blob([x],{type:'image/jpeg'}));
async function addShot(d,fromLibrary){
 const store=async buf=>{const old=await get('shot',d);await put('shot',d,buf);await refreshShots();closeAll();render(1);toast(`Day ${d} photo saved`,async()=>{old?await put('shot',d,old):await del('shot',d);await refreshShots();render(1)})};
 const pick=cap=>pickFile('image/*',async f=>{try{const u=URL.createObjectURL(f),i=new Image();i.src=u;await i.decode();const k=Math.min(1,1400/Math.max(i.width,i.height)),c=document.createElement('canvas');c.width=i.width*k;c.height=i.height*k;c.getContext('2d').drawImage(i,0,0,c.width,c.height);URL.revokeObjectURL(u);
  await store(await(await new Promise(r=>c.toBlob(r,'image/jpeg',.85))).arrayBuffer())}catch{toast('That photo could not be opened. Try another one.')}},cap);
 if(fromLibrary)return pick();if(!canCamera())return pick('user');
 const ks=(await keys('shot')).filter(k=>typeof k==='number'&&k!==d).sort((x,y)=>x-y),near=ks.filter(k=>k<d).at(-1)??ks[0],g=near==null?null:jpg(await get('shot',near));
 try{const buf=await camera(`Day ${d}`,g);if(buf)await store(buf)}catch(e){
  const s=sheet(`<h1>The camera didn’t open</h1><p style="margin-top:12px">${e?.name==='NotAllowedError'?'Redline needs permission to use the camera. On iPhone, look in Settings, Apps, Safari, Camera, and choose Ask or Allow.':'Another app may be using it.'}</p><div class="btns"><button class="btn" id="pc">Use the phone’s camera instead</button></div>`);$('#pc',s).onclick=()=>pick('user')}
 finally{if(g)URL.revokeObjectURL(g)}}
function shotMenu(d){const s=sheet(`<h1>Day ${d} photo</h1><div style="margin-top:12px">${[['tp',I.cam,'Take a photo','With a self-timer, and your last photo to line up with'],['tl',I.pic,'Choose from my photos','One you’ve already taken']].map(([id,ic,t,x])=>`<button class="setrow go" id="${id}"><span style="display:flex;align-items:center;gap:16px"><span class="thumb mark">${ic}</span><span><h3>${t}</h3><span class="soft small">${x}</span></span></span>${I.fwd}</button>`).join('')}</div><p class="soft small" style="margin-top:16px">Photos stay in Redline on this phone. They aren’t uploaded or added to your camera roll.</p>`);
 $('#tp',s).onclick=()=>addShot(d);$('#tl',s).onclick=()=>addShot(d,true)}
async function shot(d){
 const b=await get('shot',d);if(!b)return shotMenu(d);
 const first=(await keys('shot')).filter(k=>typeof k==='number').sort((a,b)=>a-b)[0],fb=first<d?await get('shot',first):null,u=x=>URL.createObjectURL(new Blob([x],{type:'image/jpeg'}));
 const s=sheet(`<h1>${fb?`Day ${first} to day ${d}`:`Day ${d}`}</h1>${fb?`<div class="cmp" style="--x:50%"><img alt="Day ${d}" src="${u(b)}"><img alt="Day ${first}" src="${u(fb)}"><input type="range" min="0" max="100" value="50" aria-label="Slide between day ${first} and day ${d}"></div><p class="soft small" style="margin-top:8px">Drag across the photo. Day ${first} is on the left. Same spot, light and pose each week makes this work best.</p>`:`<img class="card-scan" alt="Day ${d}" src="${u(b)}">`}<div class="btns"><button class="btn alt" id="rp">Replace photo</button><button class="btn line" id="dl">Delete photo</button></div>`);
 const rg=$('.cmp input',s);if(rg)rg.oninput=()=>rg.parentNode.style.setProperty('--x',rg.value+'%');
 $('#rp',s).onclick=()=>shotMenu(d);$('#dl',s).onclick=async()=>{await del('shot',d);await refreshShots();closeAll();render(1);toast(`Day ${d} photo deleted`,async()=>{await put('shot',d,b);await refreshShots();render(1)})}}

async function filmSheet(){const ds=spread(shotDays);if(!canFilm())return toast('This phone’s browser can’t make videos. Try updating iOS');
 const sig={off:false},s=sheet(`<h1>Your film</h1><p class="soft" id="fs" role="status" style="margin:8px 0 0">Making it now. Keep Redline open for about 20 seconds.</p><div class="filmbar" role="progressbar" aria-label="Making your film" aria-valuemin="0" aria-valuemax="100"><i></i></div><div class="film"><canvas></canvas></div><div class="btns" id="fa"></div><p class="soft small" style="margin-top:12px">Made on this phone from ${ds.length} photos. Nothing is uploaded.</p>`);
 let url;const shut=s._close;s._close=()=>{sig.off=sig.off||'closed';if(url)URL.revokeObjectURL(url);shut()};$('.bar button',s).onclick=s._close;
 const fail=m=>{if(!s.isConnected)return;$('#fs',s).textContent=m;$('.filmbar',s).hidden=true;$('.film',s).hidden=true;$('#fa',s).innerHTML='<button class="btn" id="fr">Try again</button>';$('#fr',s).onclick=()=>{s._close();filmSheet()}};
 try{const ph=[];for(const d of ds)ph.push({d,buf:await get('shot',d)});const b=await film($('canvas',s),ph,p=>{$('.filmbar i',s).style.width=p*100+'%';$('.filmbar',s).setAttribute('aria-valuenow',Math.round(p*100))},sig);
  if(!b){if(sig.off==='hidden')fail('It stopped because Redline went into the background.');return}if(!b.size)throw 0;
  url=URL.createObjectURL(b);const name=`redline-film.${/mp4/.test(b.type)?'mp4':'webm'}`;$('#fs',s).textContent='Ready. Save it to Photos or send it to someone.';$('.filmbar',s).hidden=true;$('.film',s).innerHTML=`<video controls playsinline muted loop autoplay src="${url}"></video>`;
  $('#fa',s).innerHTML='<button class="btn" id="fsv">Share or save</button>';$('#fsv',s).onclick=()=>sendFile(name,b,b.type)}catch{fail('That didn’t work. Check there’s free space on your phone, then try again.')}}

// ---------- Reminders
const DN=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const sw=(k,on,l)=>`<button class="sw" role="switch" aria-checked="${!!on}" aria-label="${esc(l)}" data-sw="${k}"></button>`;
const hungry=()=>{const m=x=>{const[p,q]=x.split(':');return p*60+ +q},ok=t=>S.times.some(x=>m(t)-m(x)>=30&&m(t)-m(x)<=180);return(S.rem.abs&&!ok(S.rem.absTime))||(S.rem.ch&&!ok(S.rem.chTime))};
function reminders(){
 const R=S.rem,s=sheet('');const d=()=>{$('.body',s).innerHTML=`<h1>Reminders</h1><p class="soft" style="margin:8px 0 16px">Your phone’s calendar does the alerting, so reminders arrive even when Redline is closed.</p>
 <div class="setrow"><span><h3>Abs workouts</h3><span class="soft small">Every other day</span></span><input type="time" id="at" value="${R.absTime}" aria-label="Abs time">${sw('abs',R.abs,'Abs reminders')}</div>
 <div class="setrow"><span><h3>Challenges</h3><span class="soft small">Names the week’s challenge</span></span><input type="time" id="ct" value="${R.chTime}" aria-label="Challenge time">${sw('ch',R.ch,'Challenge reminders')}</div>
 ${R.ch?`<div class="week" role="group" aria-label="Challenge days">${[1,2,3,4,5,6,0].map(x=>`<button style="min-height:46px" data-dn="${x}" aria-pressed="${R.chDays.includes(x)}">${DN[x]}</button>`).join('')}</div>`:''}
 ${hungry()?'<div class="note"><b>Eat first.</b> The plan says to have something 30 to 60 minutes before training, and one of these times isn’t. Check it against your meal times.</div>':''}
 <div class="setrow"><span><h3>Meals and snacks</h3><span class="soft small">Six a day, at your meal times</span></span>${sw('meals',R.meals,'Meal reminders')}</div>
 <div class="setrow"><span><h3>Water</h3><span class="soft small">Four nudges a day</span></span>${sw('water',R.water,'Water reminders')}</div>
 <div class="setrow"><span><h3>Supplements</h3><span class="soft small">With your first meal</span></span>${sw('vit',R.vit,'Supplement reminders')}</div>
 <div class="setrow"><span><h3>Progress photos</h3><span class="soft small">Once a week, 07:15</span></span>${sw('photo',R.photo,'Photo reminders')}</div>
 <div class="btns"><button class="btn" id="cal">Add to my calendar</button></div>
 <h2>Adding them on iPhone</h2><ol class="steps" style="margin-top:12px"><li>Tap Add to my calendar, then Save to Files.</li><li>Open the saved file in the Files app and tap Add All.</li><li>Choose New Calendar and call it Redline. If your times change, delete that calendar and add them again.</li></ol>
 ${'Notification'in window?`<div class="setrow"><span><h3>Alerts while Redline is open</h3><span class="soft small">Useful with the phone propped up in the kitchen</span></span>${sw('_open',S.alerts,'Alerts while open')}</div>`:''}`;
 $$('[data-sw]',s).forEach(b=>b.onclick=async()=>{const k=b.dataset.sw;if(k==='_open'){if(!S.alerts&&await Notification.requestPermission()!=='granted')return toast('Notifications are blocked. Allow them in your phone’s settings.');S.alerts=!S.alerts}else R[k]=!R[k];save();d()});
 $('#at',s).onchange=e=>{if(e.target.value){R.absTime=e.target.value;save();d()}};$('#ct',s).onchange=e=>{if(e.target.value){R.chTime=e.target.value;save();d()}};
 $$('[data-dn]',s).forEach(b=>b.onclick=()=>{const x=+b.dataset.dn;R.chDays=R.chDays.includes(x)?R.chDays.filter(y=>y!==x):[...R.chDays,x];save();d()});
 $('#cal',s).onclick=async()=>{const t=P.ics(S,pack,clamp(today()));if(!P.alarmCount(t))return toast('Turn on at least one reminder first');await sendFile('redline-reminders.ics',t,'text/calendar')}};d()}
// True once it has been shared or saved, false if the person backed out
async function sendFile(name,data,type){const f=new File([data],name,{type});try{if(navigator.canShare?.({files:[f]})){await navigator.share({files:[f]});return true}}catch(e){if(e.name==='AbortError')return false}
 const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),6e4);toast(`${name} saved`);return true}

// ---------- Backups, with photos
const b64=buf=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result.slice(r.result.indexOf(',')+1));r.onerror=()=>no(r.error);r.readAsDataURL(new Blob([buf]))});
const unb64=t=>{const s=atob(t),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u.buffer};
// Built before the button is pressed, because phones only allow sharing straight after a tap
async function makeBackup(){const list=async(st,ks)=>{const P2=[];for(const k of ks){const b=await get(st,k);if(b)P2.push((P2.length?',':'')+`[${JSON.stringify(k)},"`,await b64(b),'"]')}return P2};
 const sk=await keys('shot'),pk=(await keys('kv')).filter(k=>String(k).startsWith('pic:'));
 const blob=new Blob(['{"format":"redline-backup","v":2,"saved":',JSON.stringify(iso(new Date())),',"state":',JSON.stringify(S),',"shots":[',...await list('shot',sk),'],"pics":[',...await list('kv',pk),']}'],{type:'application/json'});return{blob,n:sk.length}}
async function backupSheet(){const s=sheet(`<h1>Save a backup</h1><p class="soft" id="bi" role="status" style="margin:8px 0 0">Gathering everything…</p><div class="btns"><button class="btn" id="bs" disabled>Save backup</button></div><p class="soft small" style="margin-top:16px">Choose Save to Files, then iCloud Drive, so it survives if this phone doesn’t. The file holds your photos and measurements, so only keep it somewhere private.</p>`);
 try{const{blob,n}=await makeBackup();if(!s.isConnected)return;$('#bi',s).textContent=`Your plan, ticks, recipes, measurements and ${n?`${n} photo${n>1?'s':''}`:'settings'}. ${blob.size>1e5?(blob.size/1e6).toFixed(1)+' MB':Math.ceil(blob.size/1000)+' KB'}.`;const b=$('#bs',s);b.disabled=false;
  b.onclick=async()=>{if(!await sendFile(`redline-backup-${iso(new Date())}.json`,blob,'application/json'))return;S.bak=iso(new Date());save();s._close();render(1);toast('Backup saved')}}catch{$('#bi',s).textContent='The backup couldn’t be made. Close Redline, open it again and retry.'}}
async function restoreFile(f){let x,shots,pc;try{x=JSON.parse(await f.text());if(x.format!=='redline-backup'||!x.state?.start)throw 0;shots=(x.shots||[]).map(([k,b])=>[k,unb64(b)]);pc=(x.pics||[]).map(([k,b])=>[k,unb64(b)])}catch{return toast('That is not a Redline backup file')}
 if(!confirm(`Replace everything in the app with this backup${x.saved?` from ${new Date(x.saved+'T12:00').toLocaleDateString('en-GB',{day:'numeric',month:'long'})}`:''}?${shots.length?` It has ${shots.length} photo${shots.length>1?'s':''}. Photos you have for other days stay.`:x.v===2?'':' It has no photos in it, so yours stay as they are.'}`))return;
 try{for(const[k,b]of shots)await put('shot',k,b);for(const[k,b]of pc)await put('kv',k,b)}catch{return toast('There isn’t enough free space for the photos. Nothing else was changed')}
 replaceState(x.state);sync();C.mix(pack,S.mine);clearUrls();await refreshShots();day=clamp(today());closeAll();render();toast('Backup restored')}
const fired=new Set();setInterval(async()=>{if(!S.alerts||!pack||!('Notification'in window)||Notification.permission!=='granted')return;const n=new Date(),d=today();if(d<1||d>76)return;const hm=`${String(n.getHours()).padStart(2,'0')}:${String(n.getMinutes()).padStart(2,'0')}`,R=S.rem,o=[];
 if(R.meals){const i=S.times.indexOf(hm);if(i>=0&&S.plan[d]?.[i]!=='skip'&&!P.pauseLeft(S.start)){const r=rec(S.plan[d]?.[i]);o.push(r?r.title:`${nm[slots()[i]]} time`)}}if(R.abs&&hm===R.absTime&&P.isAbs(d))o.push('Abs workout');if(R.ch&&hm===R.chTime&&R.chDays.includes(n.getDay())&&chOf(d))o.push(`Challenge: ${chOf(d).name}`);
 for(const t of o){const k=d+hm+t;if(fired.has(k))continue;fired.add(k);const g=await navigator.serviceWorker?.getRegistration();g?g.showNotification('Redline',{body:t,icon:'icons/icon-192.png'}):toast(t)}},15000);

// ---------- Settings
function setup(){settings(true)}
const goRow=(id,t,sub)=>`<button class="setrow go" id="${id}"><span><h3>${t}</h3><span class="soft small">${esc(sub)}</span></span>${I.fwd}</button>`;
const swRow=(k,t,sub)=>`<div class="setrow"><span><h3>${t}</h3><span class="soft small">${sub}</span></span>${sw(k,S[k],t)}</div>`;
// Form pieces shared by first-time setup and the submenus
const SET={
 start:()=>`<label class="f">Day 1<small>Mondays line up with the Friday photo days</small><input type="date" id="sd" value="${S.start}"></label>
 <label class="f">Eating style<select id="sy"><option value="full">3 meals and 3 snacks</option><option value="shake" ${S.style==='shake'?'selected':''}>2 shakes, 2 meals and 2 snacks</option></select></label>
 <label class="f">Daily water<small>The plan suggests 3 litres for women and 4 for men</small><select id="wa">${[2,2.5,3,3.5,4].map(x=>`<option value="${x}" ${S.water===x?'selected':''}>${x} litres</option>`).join('')}</select></label>`,
 planning:()=>`<label class="f">Protein bars<small>How many snacks a week the planner can fill with a bar. You can always add one yourself</small><select id="br">${[0,1,2,3,4,5,6,7].map(x=>`<option value="${x}" ${S.bars===x?'selected':''}>${x||'None'}${x?' a week':''}</option>`).join('')}</select></label>
 <label class="f">Leave out these ingredients<small>Separate with commas. Meal planning skips recipes that mention them, but always check labels for allergies</small><input type="text" id="sk" value="${esc(S.skip)}" placeholder="mushroom, prawn"></label>`,
 times:()=>{const m=x=>{const[p,q]=x.split(':');return p*60+ +q},bad=S.times.slice(1).some((t,i)=>{const g=m(t)-m(S.times[i]);return g<120||g>240});return slots().map((t,i)=>`<div class="setrow"><span>${nm[t]}</span><input type="time" data-tm="${i}" value="${S.times[i]}" aria-label="${nm[t]} ${i+1} time"></div>`).join('')+(bad?'<div class="note">The plan asks for 2 to 4 hours between each one. At least one gap is outside that.</div>':'')}};
function wireSet(s,again){const on=(q,ev,f)=>{const e=$(q,s);if(e)e[ev]=f};
 on('#sd','onchange',e=>{if(!e.target.value)return;S.start=e.target.value;save();day=clamp(today());render()});
 on('#sy','onchange',e=>{S.style=e.target.value;for(const k in S.plan)S.plan[k]=P.SLOTS[S.style].map((t,i)=>S.plan[k][i]==='skip'?'skip':t==='shake'?'shake':S.plan[k][i]==='bar'&&t==='snack'?'bar':S.plan[k][i]&&S.plan[k][i]!=='shake'&&rec(S.plan[k][i])?.type===t?S.plan[k][i]:null);save();again();render()});
 on('#wa','onchange',e=>{S.water=+e.target.value;save();render(1)});on('#br','onchange',e=>{S.bars=+e.target.value;save()});on('#sk','onchange',e=>{S.skip=e.target.value;save()});
 $$('[data-tm]',s).forEach(x=>x.onchange=()=>{if(x.value){S.times[+x.dataset.tm]=x.value;save();again();render(1)}});
 $$('.sw[data-sw]',s).forEach(b=>b.onclick=()=>{const k=b.dataset.sw;S[k]=!S[k];save();again();render(1)})}
// A submenu: redraws itself after a change, and again when a page opened from it closes
function submenu(title,html,links={}){const s=sheet(''),d=()=>{const y=s.scrollTop;$('.body',s).innerHTML=`<h1>${title}</h1>${html()}`;s.scrollTop=y;wireSet(s,d);for(const id in links)if($('#'+id,s))$('#'+id,s).onclick=links[id]};s._draw=d;d();return s}
const SUB={
 plan:()=>submenu('Your plan',()=>SET.start()+`<div style="margin-top:16px">${goRow('wr','Why I’m doing this',S.why||'Not written yet')}${goRow('ps','Pause the plan','For illness, holidays or a hectic week')}</div>`,{wr:whySheet,ps:pauseSheet}),
 food:()=>submenu('Food',()=>`<div style="margin-top:12px">${goRow('mt','Meal times',S.times.join(', '))}${goRow('gl','Go-to meals',Object.values(S.goto).map(g=>rec(g.id)?.title).filter(Boolean).join(', ')||'None yet')}${swRow('anyStage','Plan from every stage','Off keeps planning to each phase’s recipes')}</div>${SET.planning()}`,{mt:()=>submenu('Meal times',()=>`<div style="margin-top:12px">${SET.times()}</div>`),gl:gotoList}),
 train:()=>submenu('Training',()=>`<div style="margin-top:12px">${swRow('warm','Warm up first','Four minutes, plus an optional cool-down')}${swRow('rope','I have a battle rope','Off swaps in moves you can do without one')}${swRow('knees','Go easy on my knees','Swaps jumps, deep squats and running for gentler moves')}${goRow('xs2','Exercise swaps',Object.keys(S.swaps).length?Object.keys(S.swaps).map(k=>S.swaps[k]?`${C.famName(S.swaps[k])} for ${C.famName(k).toLowerCase()}`:`no ${C.famName(k).toLowerCase()}`).join(', '):'For moves you can’t do, like burpees')}${goRow('co','Challenge order','Match the order your group used')}</div>`,{co:reorder,xs2:swapList}),
 data:()=>submenu('Your data',()=>`<p class="soft" style="margin:8px 0 12px">Everything is stored on this phone. Deleting the app deletes it, so save a backup now and then.</p>${goRow('bk','Save a backup',S.bak?`Includes photos. Last saved ${since(S.bak)?`${since(S.bak)} day${since(S.bak)>1?'s':''} ago`:'today'}`:'Everything, including your photos')}${goRow('rs','Restore a backup','Replaces what’s in the app now')}${goRow('np','Load a programme file','For new recipes or workouts. Your ticks stay')}${swRow('bakRem','Remind me to back up','Once a week, on the Today screen')}`,{np:pickPack,
  bk:backupSheet,rs:()=>pickFile('',restoreFile)})};
function settings(first){
 if(first===true){const s=sheet(''),d=()=>{const y=s.scrollTop;$('.body',s).innerHTML=`<h1>Set your start</h1>${SET.start()}<label class="f">Why are you doing this?<small>Optional. Redline shows it back to you when it gets hard</small><textarea id="swy" rows="3" maxlength="240" style="font-weight:400">${esc(S.why)}</textarea></label>${SET.planning()}<h2>Meal times</h2>${SET.times()}<div class="btns"><button class="btn" id="ok">Start with these</button></div>`;s.scrollTop=y;wireSet(s,d);$('#swy',s).oninput=e=>{S.why=e.target.value.trim();save()};$('#ok',s).onclick=()=>{closeAll();render()}};return d()}
 const rem=()=>[['abs','abs'],['ch','challenges'],['meals','meals'],['water','water'],['vit','supplements'],['photo','photos']].filter(x=>S.rem[x[0]]).map(x=>x[1]).join(', '),cap=x=>x&&x[0].toUpperCase()+x.slice(1);
 const s=submenu('Settings',()=>`<section class="appbox"><img src="icons/icon-192.png" alt="" width="56" height="56"><span><h3>Redline ${VERSION}</h3><span class="soft small" id="us" role="status">${newVersion?'A new version is ready':'Check whether there’s a newer version'}</span></span></section><div class="btns" style="margin:12px 0 16px"><button class="btn ${newVersion?'':'alt'}" id="cu">${newVersion?'Update now':'Check for updates'}</button></div>
 ${goRow('m1','Your plan',`Day 1 is ${nice(1,{day:'numeric',month:'long'})}, ${S.water} litres of water a day`)}${goRow('m2','Food',[S.style==='shake'?'2 shakes, 2 meals, 2 snacks':'3 meals, 3 snacks',S.bars?`${S.bars} protein bar${S.bars>1?'s':''} a week`:'',S.skip.trim()?`no ${S.skip.trim()}`:''].filter(Boolean).join(', '))}${goRow('m3','Training',cap([S.warm?'warm-up on':'warm-up off',S.rope?'':'no battle rope',S.knees?'easy on knees':''].filter(Boolean).join(', ')))}${goRow('m4','Reminders',cap(rem())||'None chosen')}${goRow('m5','Daily rules','What the plan asks for each day')}${goRow('m6','Your data','Backups and programme files')}${swRow('title','Title screen','Shows your progress when you open the app')}`,
 {m1:SUB.plan,m2:SUB.food,m3:SUB.train,m4:reminders,m5:rulesSheet,m6:SUB.data,cu:async e=>{const b=e.currentTarget,u=$('#us',s);if(newVersion)return update();b.disabled=true;b.textContent='Checking…';
  try{const v=await latest();if(v!==VERSION){newVersion=true;u.textContent=`Version ${v} is ready`;b.textContent='Update now';b.classList.remove('alt');render(1)}else{u.textContent='You have the latest version';b.textContent='Check for updates'}}
  catch{u.textContent='Couldn’t check. You need to be online';b.textContent='Try again'}b.disabled=false}})}

// ---------- Sheets
const lock=()=>document.body.style.overflow=sheets.children.length?'hidden':'';
function sheet(html){const el=document.createElement('div'),from=document.activeElement;el.className='sheet';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.innerHTML=`<div class="in"><div class="bar"><button class="icon" aria-label="Close">${I.back}</button></div><div class="body">${html}</div></div>`;
 el._close=()=>{const under=el.previousElementSibling;el.remove();under?._draw?.();lock();(from?.isConnected?from:under&&$('.bar button',under))?.focus?.({preventScroll:true})};$('.bar button',el).onclick=el._close;sheets.append(el);lock();pics(el);$('.bar button',el).focus({preventScroll:true});return el}
// While you're planning a week, "close" goes back to the planner rather than all the way out
const closeAll=()=>{const f=$('.flow',sheets);if(!f){sheets.innerHTML='';return lock()}while(sheets.lastElementChild!==f)sheets.lastElementChild.remove();f._draw();lock()};
addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#player-root').children.length)($('#title')||sheets.lastElementChild)?._close()});

// ---------- Start and updates
const wait=ms=>new Promise(r=>setTimeout(r,ms));
// Wait for the new version to finish downloading before reloading, so an update never half-applies.
async function update(){toast('Updating…');try{const r=await navigator.serviceWorker?.getRegistration();if(r){await r.update();const w=r.installing||r.waiting;
 if(w&&w.state!=='activated')await Promise.race([new Promise(ok=>w.addEventListener('statechange',()=>w.state==='activated'&&ok())),wait(20000)])}}catch{return toast('The update could not download. Check your connection and try again')}location.reload()}
async function latest(){const r=await fetch('version.json?'+Date.now(),{cache:'no-store'});if(!r.ok)throw 0;return(await r.json()).version}
async function check(){try{if(await latest()!==VERSION&&!newVersion){newVersion=true;if(pack&&!sheets.children.length&&!$('#player-root').children.length)render(1)}}catch{}}
let last=iso(new Date());document.addEventListener('visibilitychange',()=>{if(document.visibilityState!=='visible')return;check();const n=iso(new Date());if(n!==last){last=n;day=clamp(today());if(pack&&!sheets.children.length&&!$('#player-root').children.length){$('#title')?.remove();lock();render();if(S.title)titleScreen()}}});
(async()=>{try{pack=await get('kv','pack');if(pack){C.mix(C.repair(pack),S.mine);if(!S.gotoSet){S.gotoSet=true;applyGoto(0);save()}}}catch{toast('This browser is blocking storage, so Redline cannot save anything.')}await refreshShots();day=clamp(today());render();if(S.title)titleScreen();check();if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{})})();
