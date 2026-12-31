// Pure programme logic: no DOM, so it can be tested in Node.
import {typeAt} from './train.js';
export const DAYS=76;
export const SLOTS={full:['snack','snack','meal','meal','meal','snack'],shake:['shake','snack','meal','shake','meal','snack']};
// Pauses push every later day back: {day: first day affected, n: days off}
let PA=[];export const setPauses=l=>{PA=[...(l||[])].sort((a,b)=>a.day-b.day)};
export const dateOf=(start,d)=>{const[y,m,k]=start.split('-').map(Number);return new Date(y,m-1,k+d-1+PA.reduce((n,p)=>n+(p.day<=d?p.n:0),0))};
const where=(start,now)=>{const[y,m,k]=start.split('-').map(Number);let d=Math.round((new Date(now.getFullYear(),now.getMonth(),now.getDate())-new Date(y,m-1,k))/864e5)+1;
 for(const p of PA){if(d<p.day)break;if(d<p.day+p.n)return{d:p.day,left:p.day+p.n-d};d-=p.n}return{d,left:0}};
export const dayOf=(start,now=new Date())=>where(start,now).d;
export const pauseLeft=(start,now=new Date())=>where(start,now).left;
export const weekOf=d=>Math.ceil(d/7);
export const isAbs=d=>d%2===0&&d<=74;
export const challengeNo=d=>d>75?0:Math.min(11,Math.floor(d/7)+1);
export const isPhoto=d=>d===76||(d%7===5&&d<75);
export const phaseOf=d=>d<=30?1:d<=44?2:d<=58?3:4;
export const absFor=(d,sets)=>{const w=Math.min(11,weekOf(d));return{week:w,set:sets[(w-1)%sets.length],repeat:w>sets.length}};
export function allowed(r,d,pack){
 const p=phaseOf(d);
 if(r.type==='side')return false;
 if(p===2)return r.phases.some(x=>x===1||x===2);
 if(p===4&&r.type==='meal')return r.phases.includes(4)||(r.phases.includes(3)&&!r.not4);
 return r.phases.includes(p)}
export const usable=(r,d,S,pack)=>r.type!=='side'&&(S.anyStage||allowed(r,d,pack));
export const skips=(r,skip)=>{const w=(skip||'').toLowerCase().split(',').map(s=>s.trim()).filter(Boolean);if(!w.length)return false;
 const t=(r.title+' '+r.ingredients.map(i=>i.t||'').join(' ')).toLowerCase();return w.some(x=>t.includes(x))};
// The last meal of one day becomes the first meal of the next when the recipe serves two or more.
export function fillDay(d,cur,S,pack,recent,rnd=Math.random){
 const slots=SLOTS[S.style],out=slots.map((t,i)=>cur?.[i]||null),by=id=>pack.recipes.find(r=>r.id===id);
 if(S.goto){const wd=dateOf(S.start,d).getDay();slots.forEach((t,i)=>{const g=S.goto?.[i];if(!out[i]&&g&&g.days.includes(wd)&&by(g.id)){out[i]=g.id;recent.push(g.id)}})}
 const M=slots.map((t,i)=>t==='meal'?i:-1).filter(i=>i>=0),prev=by(S.plan[d-1]?.[M.at(-1)]);
 if(!out[M[0]]&&prev&&prev.n>1&&usable(prev,d,S,pack)&&!skips(prev,S.skip)&&!(S.fav?.[prev.id]<0)&&!out.includes(prev.id)&&!(prev.bread&&out.some(id=>id&&by(id)?.bread))&&S.plan[d-1][M[0]]!==prev.id){out[M[0]]=prev.id;recent.push(prev.id)}
 slots.forEach((t,i)=>{
  if(out[i])return;if(t==='shake'){out[i]='shake';return}
  if(t==='snack'&&i===1&&S.bars&&!out.includes('bar')){const w=Math.floor((d-1)/7)*7,end=Math.min(DAYS,w+7);let n=0;for(let x=w+1;x<=end;x++)if(x!==d)n+=(S.plan[x]||[]).filter(y=>y==='bar').length;
   if(n<S.bars&&rnd()<(S.bars-n)/(end-d+1)){out[i]='bar';return}}
  const bread=out.some(id=>id&&by(id)?.bread);
  let c=pack.recipes.filter(r=>r.type===t&&usable(r,d,S,pack)&&!skips(r,S.skip)&&!(S.fav?.[r.id]<0)&&!out.includes(r.id)&&!(bread&&r.bread));
  const least=Math.min(...c.map(r=>recent.filter(x=>x===r.id).length));
  c=c.filter(r=>recent.filter(x=>x===r.id).length===least);
  const fv=c.filter(r=>S.fav?.[r.id]>0);c=[...c,...fv,...fv,...fv];
  if(c.length){out[i]=c[Math.floor(rnd()*c.length)].id;recent.push(out[i])}});
 return out}
// Shopping: match each recipe line to a product, then add up amounts by unit.
const V='Fruit and veg',M='Meat, fish and tofu',D='Dairy, eggs and milk',G='Tins, grains and dried',N='Nuts, seeds and sweet things',H='Herbs, spices and oils';
export const AISLE_ORDER=[V,M,D,G,N,H];
const PRODUCTS=[
 [H,'Garlic and ginger paste',/garlic and ginger paste/],[G,'Peanut or nut butter',/(peanut|nut|almond) butter/],[N,'Protein powder',/protein powder/],
 [D,'Greek yogurt (or soya)',/yog(h)?urt|alpro/],[D,'Coconut milk',/coconut milk/],[D,'Almond milk, unsweetened',/almond milk/],[D,'Soya or pea milk, unsweetened',/(soya|pea) ?(milk|\/)|milk/],[D,'Cottage cheese',/cottage cheese/],[D,'Feta or other cheese',/feta|cheese/],[D,'Eggs',/\beggs?\b/],
 [H,'Extra virgin olive oil',/olive oil/],[H,'Coconut oil',/coconut oil/],[H,'Sesame oil',/sesame oil/],[H,'Other oil',/\boil\b/],
 [G,'Tomato purée',/tomato pur[ée]e/],[G,'Chopped tomatoes, tinned',/(tin|can|400g|200g|800g).*tomato|chopped tomatoes|passata/],[V,'Cherry tomatoes',/cherry tomato/],[H,'Sun-dried tomatoes',/sun.?dried/],[V,'Tomatoes',/tomato(es)?\b(?! ketchup| salsa)/],
 [V,'Sweetcorn',/sweetcorn/],[V,'Baby corn',/baby corn/],[V,'Sweet potatoes',/sweet potato/],[V,'Butternut squash',/butternut/],
 [G,'Butterbeans, tinned',/butter ?beans?/],[G,'Kidney beans, tinned',/kidney/],[G,'Black beans, tinned',/black beans?/],[G,'Cannellini beans, tinned',/cannell?ini/],[G,'Mixed beans, tinned',/mixed beans|beans or|5 bean|five bean/],[G,'Chickpeas, tinned',/chick ?peas?/],[G,'Lentils',/lentil/],
 [V,'Green beans',/green beans/],[V,'Bean sprouts',/bean ?sprouts/],[V,'Edamame beans',/edamame/],
 [M,'Vegan chicken',/vegan (quorn )?[‘']?chicken|vegan quorn/],[M,'Quorn',/quorn/],[M,'Tofu, silken',/silken|soft tofu/],[M,'Tofu, firm',/tofu/],[M,'Tempeh',/tempeh/],[M,'Seitan',/seitan/],[M,'Turkey mince',/turkey mince/],[M,'Turkey breast',/turkey/],[M,'Ostrich steak',/ostrich/],
 [M,'Tinned tuna in spring water',/tinned tuna|tuna in/],[M,'Tuna steak',/tuna/],[M,'Smoked salmon',/smoked salmon/],[M,'Salmon fillets',/salmon/],[M,'Sea bass fillets',/sea bass/],[M,'Sea bream fillets',/sea bream/],[M,'Monkfish',/monkfish/],[M,'Sardines',/sardine/],[M,'Mackerel',/mackerel/],[M,'Trout fillets',/trout/],[M,'Swordfish',/swordfish/],[M,'Cod or other white fish',/\bcod\b|white fish/],[M,'King prawns',/prawn/],[M,'Crab meat',/crab/],[M,'Mussels',/mussel/],[M,'Squid',/squid|calamari/],
 [H,'Stock',/stock/],[M,'Chicken breast',/chicken/],
 [H,'Smoked paprika',/smoked paprika/],[H,'Paprika',/paprika/],[H,'Cayenne pepper',/cayenne/],[H,'White pepper',/white pepper/],[H,'Black pepper',/black pepper|^pepper to/],[H,'Chilli flakes',/chilli flakes/],[H,'Chilli powder',/chilli powder/],
 [V,'Chillies',/chill?i(es)?\b/],[V,'Red peppers',/red pepper/],[V,'Green peppers',/green pepper/],[V,'Yellow peppers',/yellow pepper/],[V,'Mixed peppers',/pepper/],
 [H,'Cumin seeds',/cumin seed/],[H,'Ground cumin',/cumin/],[H,'Coriander seeds',/coriander seed/],[H,'Ground coriander',/ground coriander|coriander powder/],[V,'Fresh coriander',/coriander/],[H,'Turmeric',/turmeric/],[H,'Garam masala',/garam/],[H,'Curry powder',/curry powder/],[H,'Tandoori or tikka spice',/tandoori|tikka/],[H,'Ras el hanout',/ras.el.hanout/],[H,'Chinese five spice',/five.spice|5.spice/],[H,'Jerk or Cajun spice',/cajun|jerk/],[H,'Fennel seeds',/fennel seed/],[H,'Mustard seeds',/mustard seed/],[H,'Mustard',/mustard/],[H,'Cinnamon',/cinnamon/],[H,'Nutmeg',/nutmeg/],[H,'Allspice',/all ?spice/],[H,'Cardamom',/cardamo[mn]/],[H,'Ground ginger',/ground ginger/],[H,'Star anise',/star anise/],[H,'Sumac',/sumac/],[H,'Bay leaves',/bay lea/],[H,'Lime leaves',/lime lea|kaffir/],[H,'Dried mixed herbs',/mixed herbs|italian herbs/],[H,'Dried oregano',/dried oregano/],[H,'Dried thyme',/dried thyme/],[H,'Garlic powder',/garlic powder|garlic granules/],[H,'Onion powder',/onion powder/],[H,'Cloves, whole or ground',/ground cloves|^\d* ?cloves$/],[H,'Soy sauce or tamari',/soy sauce|tamari/],[H,'Fish sauce',/fish sauce/],[H,'Vinegar',/vinegar/],[H,'Vanilla pods or essence',/vanilla/],[H,'Tamarind paste',/tamarind/],[H,'Harissa',/harissa/],[H,'Wasabi',/wasabi/],[H,'Capers',/caper/],[H,'Olives',/\bolives?\b/],[H,'Tahini',/tahini/],
 [V,'Garlic',/garlic/],[V,'Fresh ginger',/ginger/],[V,'Lemongrass',/lemon ?grass/],[V,'Spring onions',/spring onion/],[V,'Shallots',/shallot/],[V,'Red onions',/red onion/],[V,'White onions',/onion/],
 [V,'Lemons',/lemon/],[V,'Limes',/lime/],[V,'Oranges',/orange/],[V,'Avocados',/avocado/],[V,'Fresh basil',/basil/],[V,'Fresh parsley',/parsley/],[V,'Fresh mint',/mint/],[V,'Fresh dill',/dill/],[V,'Chives',/chive/],[V,'Fresh rosemary',/rosemary/],[V,'Fresh thyme',/thyme/],[V,'Fresh oregano',/oregano/],
 [V,'Courgettes',/courgette/],[V,'Aubergines',/aubergine/],[V,'Cucumber',/cucumber/],[V,'Celery',/celery/],[V,'Celeriac',/celeriac/],[V,'Carrots',/carrot/],[V,'Parsnips',/parsnip/],[V,'Swede',/swede/],[V,'Beetroot',/beetroot/],[V,'Fennel',/fennel/],[V,'Asparagus',/asparagus/],[V,'Broccoli',/broccoli/],[V,'Cauliflower',/cauliflower/],[V,'Kale',/kale/],[V,'Spinach',/spinach/],[V,'Rocket',/rocket/],[V,'Watercress',/watercress/],[V,'Lettuce and salad leaves',/lettuce|salad|leaves/],[V,'Red cabbage',/red cabbage/],[V,'Cabbage',/cabbage/],[V,'Pak choi',/(pak|bok) choi/],[V,'Mushrooms',/mushroom|portobello/],[V,'Mangetout or sugar snaps',/mangetout|mange tout|sugar ?snap/],[V,'Leeks',/leek/],[V,'Radishes',/radish/],
 [V,'Peas',/\bpeas\b/],[N,'Freeze-dried or dried fruit',/dried|raisin|goji|sultana|\bdates?\b/],[V,'Mixed berries',/berries of|mixed berr/],[V,'Strawberries',/strawberr/],[V,'Raspberries',/raspberr/],[V,'Blueberries',/blueberr/],[V,'Blackberries',/blackberr/],[V,'Cherries',/cherr/],[V,'Bananas',/banana/],[V,'Mangoes',/mango/],[V,'Pineapple',/pineapple/],[V,'Papaya',/papaya/],[V,'Pomegranate',/pomegranate/],[V,'Watermelon',/watermelon/],[V,'Melon',/melon/],[V,'Kiwi',/kiwi/],[V,'Passion fruit',/passion/],[V,'Peaches',/peach/],[V,'Nectarines',/nectarine/],[V,'Apples',/apple/],[V,'Pears',/pears?\b/],[V,'Figs',/figs?\b/],
 [V,'Mixed vegetables',/mixed vegetables/],[M,'Plant-based mince',/plant-based mince/],[V,'Broad beans, frozen',/broad beans/],[M,'Mixed seafood',/seafood/],[N,'Pine nuts',/pine nuts/],[V,'Garden cress',/cress/],[G,'Barley flakes',/barley/],[G,'Buckwheat',/buckwheat/],
 [G,'Quinoa',/quinoa/],[G,'Bulgur wheat',/bulgur/],[G,'Oats',/oats/],[G,'Rice cakes',/rice cake/],[G,'Rice noodles',/noodle/],[G,'Ryvita',/ryvita/],[G,'Rye bread',/rye/],[G,'Wholemeal wraps',/wrap|tortilla/],[G,'Wholemeal pittas',/pitta/],[G,'Wholemeal flatbreads',/flatbread/],[G,'Couscous',/cous/],[G,'Nori sheets',/nori/],[G,'Flour',/flour/],[G,'Baking powder',/baking/],[G,'Coffee',/coffee/],
 [N,'Chia seeds',/chia/],[N,'Sesame seeds',/sesame/],[N,'Flaxseed',/flax|linseed/],[N,'Mixed seeds',/seeds/],[N,'Flaked almonds',/flaked almond/],[N,'Almonds',/almond/],[N,'Hazelnuts',/hazelnut/],[N,'Walnuts',/walnut/],[N,'Pecans',/pecan/],[N,'Cashews',/cashew/],[N,'Pistachios',/pistachio/],[N,'Peanuts',/peanut/],[N,'Desiccated coconut',/coconut/],[N,'Raw cacao',/cacao|cocoa/],[N,'Honey',/honey/]];
export const product=t=>{const s=t.toLowerCase();return PRODUCTS.find(p=>p[2].test(s.replace(/\(.*?\)/g,' ')))||PRODUCTS.find(p=>p[2].test(s))};
// Lines that mean dairy Greek yogurt, and how they read with the fat-free kind
export const dairyYog=t=>/(full.?fat )?greek yog(h)?urt/i.test(t)&&!/vegan plain/i.test(t)&&!/^[^a-z]*(tablespoons?|teaspoons?|g)? ?(of )?greek-style soya/i.test(t);
export const yogText=(t,on)=>on&&dairyYog(t)?t.replace(/(full.?fat )?greek yog(h)?urt/i,'fat-free Greek style yogurt'):t;
const NUM={'½':.5,'¼':.25,'¾':.75,half:.5,a:1,an:1,one:1,two:2};
export function amount(t){
 const s=t.toLowerCase().replace(/^(zest and juice|juice and zest|juice|zest|squeeze|tiny squeeze|generous squeeze|seeds)( of)? /,'').replace(/^(large|small|big|generous|heaped|level|flat|good|fresh|combined|some) /,'');
 const m=/^(\d+)?\s*(½|¼|¾)?(?:\s*(?:-|to|or)\s*(\d+))?\s*(g|ml)?\b/.exec(s);let n=0,u='';
 if(m[1]||m[2]){n=(+m[3]||+m[1]||0)+(NUM[m[2]]||0);u=m[4]||''}else{const w=/^(half|an?|one|two)\b/.exec(s);n=w?NUM[w[1]]:/^(palm|handful|tin|teaspoon|tablespoon|bunch|clove)/.test(s)?1:0}
 if(!u){const r=s.slice(0,48),k=/tablespoon|teaspoon|handful|palm|cloves?\b(?=.*garlic)|garlic clove|\btin\b|\bcan\b|bunch|pinch|sprig|splash|wedge|\bcup\b|serving|scoop|stalk|stick|slices?\b|sprinkl|squeeze/.exec(r);
  if(k)u=k[0].replace('garlic clove','clove').replace('cloves','clove').replace('can','tin').replace('slices','slice');if(/pinch|sprinkl|splash|squeeze|sprig|wedge/.test(u)){n=0;u=''}}
 return n?{n,u}:null}
const UN={tablespoon:'tbsp',teaspoon:'tsp'},frac=n=>{const w=Math.floor(n+.001),f=n-w;const q=f<.13?'':f<.38?'¼':f<.63?'½':f<.88?'¾':'';return(f>=.88?w+1:w||(q?'':0))+q};
export const say=(n,u)=>u==='g'||u==='ml'?`${Math.round(n)}${u}`:u==='serving'||u==='scoop'||!u?frac(n)+(u?' '+u+(n>1?'s':''):''):`${frac(n)} ${UN[u]||(u==='bunch'&&n>1?'bunches':u==='palm'?(n>1?'palms':'palm'):u+(n>1?'s':''))}`;
// Bring amounts of one product into as few units as possible
export function combine(sum,name){const s={...sum},mv=(a,b,k)=>{if(s[a]){s[b]=(s[b]||0)+s[a]*k;delete s[a]}};
 if(/tinned/.test(name)&&!/tuna/i.test(name)){mv('g','tin',1/400);mv('','tin',1)}
 if(s.teaspoon&&(s.tablespoon||s.teaspoon>=3)){mv('teaspoon','tablespoon',1/3)}
 if(name==='Garlic')mv('','clove',1);
 if(/^(Quorn|Tofu|Tempeh|Seitan|Turkey|Chicken|Ostrich|Vegan chicken|Plant-based|Salmon|Sea b|Monkfish|Tuna steak|Tinned tuna|Cod)/.test(name))mv('','palm',1);
 const big=Object.keys(s).some(u=>!['slice','stalk','stick','teaspoon','tablespoon'].includes(u));if(big&&/^(?!.*(milk|oil|yogurt|cheese|pur|seeds|oats|flour|quinoa)).*$/i.test(name))for(const u of['slice','stalk','stick','teaspoon','tablespoon'])delete s[u];
 // Shops sell whole lemons and whole tins, so round up once everything is added together
 for(const u of['','tin','bunch','clove','stalk','stick'])if(s[u])s[u]=Math.ceil(s[u]-.01);
 return s}
const NOBUY=/^(ice|(1 |small )?handful of ice.*|water|(good )?splash of water.*|(\d+ml|2 tablespoons) (of )?(cold |hot |boiling )?water|boil(ed|ing) water.*|spice mix)$/i;
// list: {plan: use planned days, meals: {recipe id: times to make}, items: [your own lines]}
export function shopping(from,to,S,pack,list={plan:true,meals:{},items:[]}){
 const m=new Map(),use=new Map(),make=new Map();
 if(list.plan)for(let d=from;d<=to;d++)(S.plan[d]||[]).forEach(id=>use.set(id,(use.get(id)||0)+1));
 use.forEach((c,id)=>{const r=pack.recipes.find(x=>x.id===id);if(r)make.set(r,Math.ceil(c/r.n))});
 Object.entries(list.meals).forEach(([id,n])=>{const r=pack.recipes.find(x=>x.id===id);if(r&&n>0)make.set(r,(make.get(r)||0)+n)});
 const add=(t,who,times)=>{if(!t||NOBUY.test(t))return;
  const side=/see (accompaniments|page)|^a small handful of coleslaw/i.test(t)?pack.recipes.find(x=>x.type==='side'&&t.toLowerCase().replace('tzatsiki','tzatziki').includes(x.title.toLowerCase().replace(/[‘’]/g,'').split(' ').at(-1))):null;
  const p=side?['Sides to make',side.title]:product(t)||['Everything else',t[0].toUpperCase()+t.slice(1)],k=p[1].toLowerCase(),e=m.get(k)||{k,t:p[1],aisle:p[0],sum:{},for:new Set(),raw:!side&&!product(t),some:false};
  const a=side||e.raw?null:amount(t);if(a)e.sum[a.u]=(e.sum[a.u]||0)+a.n*times;else e.some=true;e.for.add(who+(times>1?` (make ${times} times)`:''));m.set(k,e)};
 make.forEach((n,r)=>r.ingredients.forEach(i=>add(i.t,r.title,n)));list.items.forEach(t=>add(t,'Added by you',1));
 if(use.get('bar'))m.set('protein bars',{k:'protein bars',t:'Protein bars',aisle:N,sum:{'':use.get('bar')},for:new Set(['Snacks'])});
 if(S.lite){const y=m.get('greek yogurt (or soya)');if(y)y.t='Fat-free Greek style yogurt'}
 m.forEach(e=>{const L=Object.entries(combine(e.sum,e.t)).filter(([,n])=>n>0).map(([u,n])=>say(n,u));e.qty=L.length?L.join(' + '):e.aisle==='Sides to make'||e.raw||e.for.has('Added by you')&&e.for.size===1?'':'a little'});
 return[...AISLE_ORDER,'Everything else','Sides to make'].map(a=>[a,[...m.values()].filter(e=>e.aisle===a).sort((x,y)=>x.t.localeCompare(y.t))]).filter(x=>x[1].length)}
// Text for other apps. WhatsApp shows *words* in bold.
export const listText=(G,wa)=>['Shopping list',...G.map(([t,L])=>[wa?`*${t}*`:t,...L.map(e=>'- '+e.t+(e.qty?', '+e.qty:''))].join('\n'))].map((x,i)=>i||!wa?x:`*${x}*`).join('\n\n');
// A skipped slot leaves the day's total, so it neither helps nor hurts.
// Planned rest days don't count against you
let restDay=null;export const setRest=f=>{restDay=f};
export function count(l,d,water,plan=[]){const tr=l?.abs||l?.ch||l?.hi||l?.run||l?.sport,off=!tr&&restDay?.(d)?1:0;const sk=i=>plan?.[i]==='skip',m=(l?.m||[]).filter((x,i)=>x&&!sk(i)).length;return{done:m+((l?.w||0)>=water*1000?1:0)+(l?.vit?1:0)+(tr?1:0),all:9-off-[0,1,2,3,4,5].filter(sk).length}}
export function score(l,d,water,plan=[]){if(!l)return 0;const c=count(l,d,water,plan);return c.done/c.all}
// Calendar file with alarms, in the phone's own local time
const p2=n=>String(n).padStart(2,'0');
export function ics(S,pack,from=1){
 const L=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//FitLife Crisis//EN','CALSCALE:GREGORIAN','X-WR-CALNAME:FitLife Crisis'],R=S.rem;
 const stamp=new Date().toISOString().replace(/[-:]|\.\d+/g,'');
 const at=(d,t)=>{const x=dateOf(S.start,d);return`${x.getFullYear()}${p2(x.getMonth()+1)}${p2(x.getDate())}T${t.replace(':','')}00`};
 const ev=(id,d,t,title,mins=15,rule)=>{L.push('BEGIN:VEVENT',`UID:${id}-${S.start}@redline`,`DTSTAMP:${stamp}`,`DTSTART:${at(d,t)}`,`DURATION:PT${mins}M`);if(rule)L.push(`RRULE:${rule}`);
  L.push(`SUMMARY:${title.replace(/([,;\\])/g,'\\$1')}`,'TRANSP:TRANSPARENT','BEGIN:VALARM','ACTION:DISPLAY',`DESCRIPTION:${title.replace(/([,;\\])/g,'\\$1')}`,'TRIGGER:PT0M','END:VALARM','END:VEVENT')};
 const sl=SLOTS[S.style],nm={snack:'Snack',meal:'Meal',shake:'Shake'},cuts=[from,...PA.map(x=>x.day).filter(x=>x>from&&x<=DAYS),DAYS+1].filter((x,i,a)=>a.indexOf(x)===i);
 cuts.slice(0,-1).forEach((a,k)=>{const n=cuts[k+1]-a,z=k?'-'+k:'',daily=`FREQ=DAILY;COUNT=${n}`;
  if(R.meals)sl.forEach((t,i)=>ev('meal'+i+z,a,S.times[i],`${nm[t]} time (${i+1} of 6)`,15,daily));
  if(R.vit)ev('vit'+z,a,S.times[0],'Take your supplements',5,daily);
  if(R.water)['11:00','14:00','17:00','20:00'].forEach((t,i)=>ev('water'+i+z,a,t,`Water: aim for ${+(S.water*[.3,.55,.8,1][i]).toFixed(1)} litres by now`,5,daily));
  if(R.abs){const s=a%2?a+1:a,c=Math.floor((Math.min(74,a+n-1)-s)/2)+1;if(c>0)ev('abs'+z,s,R.absTime,'Abs workout',15,`FREQ=DAILY;INTERVAL=2;COUNT=${c}`)}});
 for(let d=from;d<=DAYS;d++){const dt=dateOf(S.start,d);
  const ty=S.tp?typeAt(S,dt):'';if(R.ch&&R.chDays.includes(dt.getDay())&&challengeNo(d)&&(!S.tp||ty==='c'||S.tp[dt.getDay()]!=='c')){const w=pack.workouts.find(x=>x.id===(S.order||pack.order)[challengeNo(d)-1]);ev('ch'+d,d,R.chTime,`Challenge ${challengeNo(d)}: ${w.name}`,30)}
  if(R.ch&&ty==='w')ev('hi'+d,d,R.chTime,'Weights HIIT, 20 minutes',20);if(R.ch&&ty==='g')ev('spo'+d,d,S.sport?.t||'18:00',S.sport?.n||'Sport',S.sport?.min||40);if(R.ch&&ty==='s')ev('spd'+d,d,R.chTime,'Speed run, 20 minutes',20);if(R.ch&&ty==='r')ev('run'+d,d,R.chTime,'Run',60);
  if(R.photo&&isPhoto(d))ev('photo'+d,d,'07:15','Progress photo day',5)}
 L.push('END:VCALENDAR');return L.join('\r\n')+'\r\n'}
export const alarmCount=t=>(t.match(/BEGIN:VEVENT/g)||[]).length;
