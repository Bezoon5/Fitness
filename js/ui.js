const s=p=>`<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
export const I={
 today:s('<circle cx="12" cy="12" r="9.5"/><circle cx="12" cy="12" r="5.6"/><circle cx="12" cy="12" r="1.6"/>'),
 train:s('<path d="M3 9.5v5M6.5 6.5v11M17.5 6.5v11M21 9.5v5M6.5 12h11"/>'),
 food:s('<path d="M3 11h18a9 9 0 0 1-18 0zM8 7.5c0-2 2-2 2-4M13 7.5c0-2 2-2 2-4"/>'),
 shop:s('<path d="M3.5 9h17l-1.7 10.5H5.2zM8 9l3-5.5M16 9l-3-5.5"/>'),
 progress:s('<path d="M3 20h18M4 15.5l5-5 4 3.5L20.5 6"/>'),
 x:s('<path d="M5 5l14 14M19 5L5 19"/>'),back:s('<path d="M15 4l-8 8 8 8"/>'),fwd:s('<path d="M9 4l8 8-8 8"/>'),
 check:s('<path d="M5 12.5l4.5 4.5L19 7"/>'),gear:s('<path d="M4 7h9M18.5 7H20M4 17h1.5M11 17h9"/><circle cx="15.7" cy="7" r="2.6"/><circle cx="8.3" cy="17" r="2.6"/>'),
 bell:s('<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15zM10 21h4"/>'),
 out:s('<path d="M7 3v7.5M4.5 3v4a2.5 2.5 0 0 0 5 0V3M7 10.5V21M17 21v-7M17 14c-2 0-3-2-3-5.500S15.500 3 17 3z"/>'),fridge:s('<rect x="6" y="2.500" width="12" height="19" rx="2.500"/><path d="M6 10h12M9 6v1.500M9 13v3"/>'),heart:s('<path d="M12 20S3.500 15 3.500 9A4.500 4.500 0 0 1 12 7a4.500 4.500 0 0 1 8.500 2C20.500 15 12 20 12 20z"/>'),no:s('<path d="M7 13V4.500h9.500l2.500 7V13h-6l1 5.500L12.500 20 8 13zM4 4.500V13"/>'),
 shake:s('<path d="M7 8h10l-1.2 12.5H8.2zM6 8l1-3.5h10L18 8M13 4.5L14.5 1.5"/>'),bar:s('<rect x="2.5" y="8" width="19" height="8" rx="2"/><path d="M7 8v8M17 8v8"/>'),skip:s('<circle cx="12" cy="12" r="8.5"/><path d="M6 18L18 6"/>'),
 chat:s('<path d="M4 20l1.3-4A8.500 8.500 0 1 1 8.300 19z"/><path d="M8.500 11h7M8.500 14h4.500"/>'),share:s('<path d="M12 15V3.500M7.500 7.500L12 3l4.500 4.500M5 12v8h14v-8"/>'),copy:s('<rect x="8" y="8" width="12" height="12.500" rx="2.500"/><path d="M16 4.500H6.500A2.500 2.500 0 0 0 4 7v9.500"/>'),pic:s('<rect x="3.500" y="4.500" width="17" height="15" rx="2.500"/><circle cx="9" cy="10" r="1.600"/><path d="M4 17l5-4 3.500 2.500L16 12l4.500 4.500"/>'),
 flip:s('<path d="M4 11a8 8 0 0 1 14-4.500L20 8.500M20 4v4.500h-4.500M20 13a8 8 0 0 1-14 4.500L4 15.500M4 20v-4.500h4.500"/>'),cam:s('<path d="M4 8h3.500L9 5.500h6L16.500 8H20v11.500H4z"/><circle cx="12" cy="13.500" r="3.500"/>'),
 ball:s('<circle cx="12" cy="12" r="9"/><path d="M12 8l3.800 2.800-1.400 4.500H9.600L8.200 10.800zM12 8V3.200M15.800 10.800l4.600-1.500M14.400 15.300l2.800 3.900M9.600 15.300l-2.800 3.900M8.200 10.800L3.600 9.300"/>'),run:s('<circle cx="14.500" cy="4.500" r="1.800"/><path d="M6 11l4-3 4 1.500 2 3.500h3.500M12 9.500L10 14l4 2.500V21M9.500 15.500L8 18H4.500"/>'),film:s('<rect x="3" y="6" width="12.500" height="12" rx="2.500"/><path d="M15.500 11l5.500-3v8l-5.500-3z"/>'),cal:s('<rect x="4" y="5.500" width="16" height="15" rx="2.500"/><path d="M4 10h16M8.500 3v4M15.500 3v4M8.500 15l2.500 2.500 4.500-4.500"/>'),drop:s('<path d="M12 3.500c3.500 4 6 7 6 10.500a6 6 0 0 1-12 0c0-3.500 2.500-6.500 6-10.500z"/>'),
 minus:s('<path d="M5 12h14"/>'),plus:s('<path d="M12 5v14M5 12h14"/>'),
 vol:s('<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM15.5 9a4.5 4.5 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/>'),mute:s('<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM16 9.5l5 5M21 9.5l-5 5"/>')};
export const esc=t=>String(t??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let tt;export const toast=(m,undo)=>{const t=document.getElementById('toast');t.textContent=m;if(undo){const b=document.createElement('button');b.textContent='Undo';b.onclick=()=>{t.classList.remove('on');undo()};t.append(b)}t.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('on'),undo?6000:2600)};
// Rev counter: 76 ticks over 270 degrees, one a day. The last food phase is the red zone. The day sits in a race number roundel.
export const pt=(r,a)=>[(170+r*Math.cos(a)).toFixed(1),(170+r*Math.sin(a)).toFixed(1)];
export const ang=d=>Math.PI*(.75+1.5*(d-1)/75);
const ln=(c,a,r0,r1,x='')=>{const[p,q]=pt(r0,a),[u,v]=pt(r1,a);return`<line class="${c}" x1="${p}" y1="${q}" x2="${u}" y2="${v}"${x}/>`};
export function dial(done,today,label){
 let o='<circle class="rnd" cx="170" cy="170" r="90"/>';for(let d=1;d<=76;d++){const a=ang(d),h=d>=59?' hot':'',f=Math.min(1,done(d));
  o+=ln('k'+h,a,124,150);if(f>0)o+=ln('f'+h,a,124,124+26*f)}
 const[e0,e1]=pt(157,ang(58.5)),[e2,e3]=pt(157,ang(76.3));o+=`<path class="edge" d="M${e0} ${e1}A157 157 0 0 1 ${e2} ${e3}"/>`;
 for(let w=1;w<=11;w++){const[x,y]=pt(103,ang(w*7-3));o+=`<text x="${x}" y="${+y+5}">${w}</text>`}
 if(today>=1&&today<=76){const a=ang(today),[x,y]=pt(163,a-.013),[x2,y2]=pt(163,a+.013),[l,m]=pt(115,a-.05),[p,q]=pt(115,a+.05);o+=`<path class="needle" d="M${x} ${y}L${l} ${m}L${p} ${q}L${x2} ${y2}Z"/><text class="big" x="166" y="200">${today}</text><text class="of" x="170" y="226">day of 76</text>`}
 for(let d=1;d<=76;d++)o+=ln('hit',ang(d),112,160,` data-day="${d}"`);
 return`<svg class="dial" viewBox="0 0 340 300" role="img" aria-label="${esc(label)}">${o}</svg>`}
