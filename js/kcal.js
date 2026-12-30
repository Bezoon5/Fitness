// Calories: estimates for recipes, a fruit list, and a daily guide. No DOM, so testable in Node.
import * as P from './plan.js';
// product: [calories per 100g, grams each, grams a handful, grams a drained tin]
const T={'Almond milk, unsweetened':[14],'Almonds':[600,1.2,30],'Apples':[52,170],'Asparagus':[24,16,80],'Aubergines':[22,250],'Avocados':[165,140],'Baby corn':[26,9,60],'Bananas':[89,110,80],'Barley flakes':[350],'Bean sprouts':[30,0,60],'Beetroot':[43,80],'Black beans, tinned':[110,0,0,235],'Blackberries':[43,5,60],'Blueberries':[57,1.4,60],'Broad beans, frozen':[80],'Broccoli':[34,0,70],'Buckwheat':[343],'Bulgur wheat':[345],'Butterbeans, tinned':[100,235,0,235],'Butternut squash':[40,600],'Cabbage':[27,0,60],'Cannellini beans, tinned':[100,0,0,235],'Carrots':[38,70,60],'Cashews':[575,1.5,30],'Cauliflower':[30,500],'Celeriac':[30,450],'Celery':[14],'Cherries':[63,8,80],'Cherry tomatoes':[20,12],'Chia seeds':[486],'Chicken breast':[110,130],'Chickpeas, tinned':[125,240,0,240],'Chopped tomatoes, tinned':[22,400,0,400],'Coconut milk':[70],'Coconut oil':[880],'Cod or other white fish':[80,130],'Cottage cheese':[85],'Courgettes':[18,200,60],'Crab meat':[90,100],'Cucumber':[14,350,50],'Desiccated coconut':[630],'Edamame beans':[130,0,60],'Eggs':[140,50],'Extra virgin olive oil':[884],'Sesame oil':[884],'Other oil':[884],'Fennel':[25,230],'Flaked almonds':[610],'Flaxseed':[520],'Flour':[340],'Freeze-dried or dried fruit':[320,8,20],'Greek yogurt (or soya)':[75],'Green beans':[27,6,70],'Red peppers':[27,150,60],'Green peppers':[20,150],'Yellow peppers':[27,150],'Mixed peppers':[26,150,60],'Hazelnuts':[630,1.2,30],'Honey':[305],'Kale':[33,0,40],'Kidney beans, tinned':[105,0,0,235],'King prawns':[70,100],'Leeks':[25,0,60],'Lentils':[330,0,0,235],'Lettuce and salad leaves':[16,15,30],'Mackerel':[230,120],'Mangetout or sugar snaps':[34,0,60],'Mangoes':[60,220,80],'Melon':[34,0,80],'Mixed beans, tinned':[105,235,0,235],'Mixed berries':[45,0,60],'Mixed seafood':[75,0,100],'Mixed seeds':[580],'Mixed vegetables':[40,0,80],'Monkfish':[75,130],'Mushrooms':[15,18,60],'Mussels':[75,120],'Nectarines':[44,140],'Oats':[370],'Olives':[140,4],'Oranges':[47,131],'Ostrich steak':[115,130],'Papaya':[43,300],'Parsnips':[66,0,70],'Peaches':[39,150],'Peanut or nut butter':[610],'Peanuts':[590,1],'Pears':[57,178],'Peas':[70,0,70],'Pecans':[690,1.6],'Pine nuts':[690],'Pineapple':[50,0,80],'Pistachios':[570,.7],'Plant-based mince':[170,100],'Pomegranate':[75],'Protein powder':[390,30],'Quinoa':[360,0,40],'Quorn':[100,110],'Radishes':[14,8],'Raspberries':[52,2,60],'Raw cacao':[350],'Red cabbage':[29,0,60],'Red onions':[38,120,50],'White onions':[38,130,50],'Rice cakes':[380,8],'Rocket':[25,0,20],'Ryvita':[350,10],'Salmon fillets':[200,130],'Sardines':[165,100],'Sea bass fillets':[125,110],'Sea bream fillets':[125,110],'Seitan':[140,100],'Sesame seeds':[590],'Shallots':[50,25],'Smoked salmon':[180,25],'Soya or pea milk, unsweetened':[33],'Spinach':[22,0,30],'Spring onions':[28,12],'Strawberries':[32,12,80],'Swede':[36,0,70],'Sweet potatoes':[86,200,90],'Sweetcorn':[86,100,60],'Swordfish':[140,130],'Tempeh':[190,100],'Tinned tuna in spring water':[110,100],'Tofu, firm':[130,120],'Tofu, silken':[60,120],'Tomato purée':[82],'Tomatoes':[18,110],'Trout fillets':[140,120],'Tuna steak':[130,130],'Turkey breast':[108,130],'Turkey mince':[130,120],'Vegan chicken':[110,100],'Walnuts':[670,4,30],'Watermelon':[30,200],'Wholemeal flatbreads':[270,65],'Wholemeal pittas':[250,60],'Wholemeal wraps':[290,60]};
// Grams to assume when a recipe gives no amount
const SOME={'Almond milk, unsweetened':150,'Lentils':60,'Celeriac':0,'Olives':20,'Mixed seeds':10,'Walnuts':15,'Lettuce and salad leaves':40,'Greek yogurt (or soya)':30,'Freeze-dried or dried fruit':5,'Wholemeal wraps':60,'Wholemeal flatbreads':65,'Beetroot':80,'Butternut squash':150,'Watermelon':200,'Nectarines':140,'Peaches':150,'Red onions':50,'Rocket':20,'Soya or pea milk, unsweetened':50,'Red peppers':60,'Courgettes':100,'Cucumber':60,'Sweetcorn':50};
const SIDE=30;
// Grams for one ingredient line
function grams(t,n,row,a){if(!a)return SOME[n]||0;const u=a.u,k=a.n,oil=/oil/.test(n);let g;
 if(u==='g'||u==='ml')g=k;
 else if(u==='teaspoon')g=k*(oil?4.5:n==='Honey'?7:/coconut$|almonds|cacao|Mixed seeds|Chia|Sesame|Flax/.test(n)?4:5);
 else if(u==='tablespoon')g=k*(oil?13.5:/Oats|Desic|Barley|cacao|Flaked|dried/.test(n)?8:/seeds|Chia|Flax/.test(n)?11:/yogurt|cheese/.test(n)?25:15);
 else if(u==='palm')g=k*(row[1]||110);else if(u==='handful')g=k*(row[2]||50);else if(u==='tin')g=k*(row[3]||240);else if(u==='serving'||u==='scoop')g=k*30;else if(u==='slice')g=k*20;
 else if(u==='cup')g=k*(n==='Oats'?90:n==='Mushrooms'?70:100);else if(/stalk|stick/.test(u))g=k*40;else if(u==='bunch')g=k*30;
 else g=n==='Mussels'?k*7:n==='Sardines'?k*50:n==='Cucumber'&&/ribbon/i.test(t)?Math.min(80,Math.max(40,k*8)):k*(row[1]||0);
 // Cooked grains and tinned lentils carry about a third of the energy of dry
 const cooked=/cooked/i.test(t),dry=/(\d+)g (?:of )?dry/i.exec(t);
 if(n==='Quinoa'||n==='Bulgur wheat'){if(dry&&cooked)g=+dry[1];else if(cooked)g*=.35}
 if(n==='Lentils'&&(u==='tin'||/cooked|tin/i.test(t)))g*=.33;return g}
export function line(t){if(/^(boil\w*|cold|hot|\d+ml( of)?|splash of|\d+ tablespoons of) ?(hot |cold |boiling )?water/i.test(t))return 0;const w=/^(\d+) egg whites/i.exec(t);if(w)return 17*w[1];
 const p=P.product(t);if(!p)return/accompaniments|see page|coleslaw/i.test(t)?SIDE:0;const row=T[p[1]];return row?grams(t,p[1],row,P.amount(t))*row[0]/100*(/optional/i.test(t)?.5:1):0}
const memo=new WeakMap();
// Calories in one serving, to the nearest 5
export function perServing(r){if(memo.has(r))return memo.get(r);const v=Math.round(r.ingredients.reduce((s,i)=>s+(i.t?line(i.t):0),0)/(r.n||1)/5)*5;memo.set(r,v);return v}
export const FIXED={shake:200,bar:200,out:600,skip:0},USUAL={meal:360,snack:265,shake:200};
// name, calories per 100g, [[size, grams]]. Weights are the part you eat. USDA FoodData Central.
export const FRUIT=[['Green apple',58,[['Small',144],['Medium',167],['Large',206]]],['Red apple',57,[['Small',157],['Medium',172],['Large',200]]],['Banana',89,[['Small',101],['Medium',118],['Large',136]]],['Grapes',69,[['80g, about 16',80],['Small handful',49]]],['Mixed red berries',42,[['80g',80]]],['Strawberries',32,[['80g, about 7',80]]],['Raspberries',52,[['80g',80]]],['Blueberries',57,[['80g, about 60',80]]],['Blackberries',43,[['80g',80]]],['Cherries',63,[['10 cherries',82]]],['Orange',47,[['Small',96],['Medium',131],['Large',184]]],['Clementine',47,[['One',74]]],['Pear',57,[['Small',148],['Medium',178],['Large',230]]],['Peach',39,[['Small',130],['Medium',150],['Large',175]]],['Nectarine',44,[['Small',129],['Medium',142],['Large',156]]],['Plum',46,[['One',66]]],['Kiwi',61,[['One',69]]],['Mango',60,[['80g',80],['Half',168]]],['Pineapple',50,[['Slice',84]]],['Cantaloupe melon',34,[['80g',80]]],['Avocado',167,[['Half',68],['Whole',136]]]];

// ---- Your daily guide
// Average the weigh-ins from the last two weeks, because weight moves about day to day
export function weight(body,now=Date.now()){const W=(body||[]).filter(x=>x.kg),R=W.filter(x=>now-x.at<14*864e5).slice(-7),L=R.length?R:W.slice(-1);return L.length?L.reduce((s,x)=>s+x.kg,0)/L.length:null}
export const ageNow=(me,now=new Date())=>me.age+Math.max(0,Math.floor((now-new Date(me.on+'T12:00'))/(365.25*864e5)));
// Mifflin-St Jeor: calories used at complete rest
export const resting=(me,kg)=>10*kg+6.25*me.cm-5*ageNow(me)+(me.sex==='f'?-161:5);
export const ACT={low:1.4,mid:1.55,high:1.7};
// A screenshot taken before midnight misses the rest of the day, so add resting calories for it
export const wholeDay=(f,rest)=>Math.round(f.k+(rest||0)*Math.max(0,1440-(f.t??1440))/1440);
// fits: recent whole-day tracker totals. They only count for half, because wrist trackers can be a long way out.
export function guide(me,kg,fits=[]){if(!me?.cm||!me.age||!kg)return null;const rest=resting(me,kg),sum=rest*(ACT[me.act]||ACT.mid),F=fits.slice(-7),fit=F.length>=3?F.reduce((a,b)=>a+b,0)/F.length:null,need=fit?(sum+fit)/2:sum,bmi=kg/(me.cm/100)**2,floor=me.sex==='f'?1400:1500,r=x=>Math.round(x/50)*50;
 return{rest:Math.round(rest),need:r(need),target:r(bmi<20?need:Math.max(floor,need-600)),lean:bmi<20,fit:fit&&Math.round(fit),n:F.length}}

// ---- Reading a tracker screenshot. L: [{text, x0, y0, x1, y1}], H: picture height
export function readLines(L,H){const num=t=>{const m=t.match(/\d[\d,. ]*\d|\d/g);return m?+m.at(-1).replace(/[^\d]/g,''):null};
 const under=re=>{for(const h of L.filter(l=>re.test(l.text))){const c=L.filter(l=>l!==h&&l.y0>=h.y1-4&&l.y0-h.y1<H*.03&&l.x0<h.x1&&l.x1>h.x0&&num(l.text)!=null).sort((a,b)=>a.y0-b.y0)[0];if(c)return num(c.text)}return null};
 const s=under(/\bsteps?\b/i),k=under(/cal(orie)?s?\b.*burn|calories|energy|\bcals?\b/i);let t=null;for(const l of L){if(l.y0>H*.05)continue;const m=/\b([01]?\d|2[0-3])[:.]([0-5]\d)\b/.exec(l.text);if(m){t=+m[1]*60+ +m[2];break}}
 return{s:s!=null&&s<100000?s:null,k:k!=null&&k>=300&&k<9000?k:null,t}}
