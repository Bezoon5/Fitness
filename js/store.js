// Storage keeps the app's first name, Redline. Changing it would lose everyone's data
const KEY='redline';
export const TIMES=['07:30','10:00','12:30','15:30','18:30','21:00'];
const nextMonday=()=>{const d=new Date();d.setDate(d.getDate()+((8-d.getDay())%7));return iso(d)};
export const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
// A starter recipe of the user's own, theirs to edit or delete
const OATS={id:'my-protein-overnight-oats',title:'Protein Overnight Oats',type:'snack',n:1,ing:['40g of oats','1 scoop of vanilla protein powder','1 tablespoon of chia seeds','200ml of unsweetened almond milk','Handful of mixed berries'],steps:['Make this the night before. Stir the oats, protein powder and chia seeds together in a jar.','Pour in the almond milk, mix well so there are no lumps, then leave it in the fridge overnight.','In the morning, stir again, loosen with a splash of milk if it’s thick, and top with the berries.']};
const fresh=()=>({v:1,start:nextMonday(),water:4,style:'full',times:[...TIMES],skip:'',anyStage:false,bars:0,fav:{},pauses:[],prep:{},rope:true,knees:false,warm:true,title:true,list:{plan:true,meals:{},items:[]},swaps:{},cals:false,calNo:false,me:null,cal:{},kc:{},brew:{milk:30,sugar:0},foods:[],lite:false,tr:{},tp:null,kit:{db:2,max:16,bench:true},hi:{kg:6,lv:1,n:0,ok:0,bad:0},t10:62,runMax:10,recent:null,like:{},sport:{n:'Football',min:40,t:'18:00'},spOn:false,k5:null,walk:{on:true,n:'School run',km:2,days:[1,2,3,4,5]},onRun:0,aim:null,push:[],have:{},low:{},aisles:null,busy:{},why:'',bak:'',bakOk:'',bakRem:true,goto:{0:{id:OATS.id,days:[1,2,3,4,5,6]}},mine:[{...OATS}],keep:{},goal:{ate:5,w:5,tr:3},on:[1,2,3,4,5],past:[],log:{},plan:{},order:null,shop:{},body:[],
 rem:{meals:false,abs:true,absTime:'08:15',ch:true,chTime:'17:30',chDays:[1,3,5,0],water:false,photo:true,vit:false},alerts:false});
export let S=fresh();
try{const x=JSON.parse(localStorage.getItem(KEY));if(x&&x.v){const f=fresh();S={...f,...x,rem:{...f.rem,...x.rem}}}}catch{}
let warned=false;
export function save(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){if(!warned){warned=true;alert('Your phone is out of storage for this app, so changes may not be saved.')}}}
export function replaceState(x){const f=fresh();S={...f,...x,rem:{...f.rem,...(x.rem||{})}};save()}
// IndexedDB: the programme file, its pictures, and progress photos
let dbp;
const db=()=>dbp||=new Promise((ok,no)=>{const r=indexedDB.open('redline',1);
 r.onupgradeneeded=()=>{r.result.createObjectStore('kv');r.result.createObjectStore('img');r.result.createObjectStore('shot')};
 r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const tx=async(st,mode,fn)=>{const d=await db();return new Promise((ok,no)=>{const t=d.transaction(st,mode),q=fn(t.objectStore(st));t.oncomplete=()=>ok(q?.result);t.onerror=t.onabort=()=>no(t.error)})};
export const get=(st,k)=>tx(st,'readonly',o=>o.get(k));
export const put=(st,k,v)=>tx(st,'readwrite',o=>o.put(v,k));
export const del=(st,k)=>tx(st,'readwrite',o=>o.delete(k));
export const keys=st=>tx(st,'readonly',o=>o.getAllKeys());
export async function importPack(file){
 let p;try{p=JSON.parse(await file.text())}catch{throw new Error('That file could not be read. Choose the file ending in .redline.json.')}
 if(p.format!=='redline-pack')throw new Error('That is not a programme file for this app. Choose the file ending in .redline.json.');
 const imgs=Object.entries(p.images||{});delete p.images;
 const d=await db();
 await new Promise((ok,no)=>{const t=d.transaction(['img','kv'],'readwrite'),o=t.objectStore('img');o.clear();
  for(const[k,b]of imgs){const s=atob(b),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);o.put(u.buffer,k)}
  t.objectStore('kv').put(p,'pack');t.oncomplete=ok;t.onerror=t.onabort=()=>no(new Error('Your phone does not have enough free space for the programme file.'))});
 navigator.storage?.persist?.();return p}
const urls=new Map();
export async function img(k){if(urls.has(k))return urls.get(k);const b=k.startsWith('my-')?await get('kv','pic:'+k.slice(0,-2)):await get('img',k);if(!b)return null;const u=URL.createObjectURL(new Blob([b],{type:'image/webp'}));urls.set(k,u);return u}
export const dropUrl=k=>urls.delete(k);
export const clearUrls=()=>{urls.forEach(u=>URL.revokeObjectURL(u));urls.clear()};
