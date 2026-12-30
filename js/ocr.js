// Reads a tracker screenshot on the phone. The reader (about 7 MB) downloads the first time it's used, then works offline.
import {readLines,readLabel} from './kcal.js';
let wk;
const worker=()=>wk||=(async()=>{const m=await import('../ocr/tesseract.esm.min.js'),T=m.default||m,at=p=>new URL('../ocr/'+p,import.meta.url).href;
 const w=await T.createWorker('eng',1,{workerPath:at('worker.min.js'),corePath:at('tesseract-core-simd-lstm.wasm.js'),langPath:at('').replace(/\/$/,''),gzip:true,workerBlobURL:false});return w})().catch(e=>{wk=null;throw e});
export async function readShot(file){const u=URL.createObjectURL(file),i=new Image();i.src=u;try{await i.decode()}finally{URL.revokeObjectURL(u)}
 const k=Math.min(2,1170/i.width),c=document.createElement('canvas');c.width=Math.round(i.width*k);c.height=Math.round(i.height*k);const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(i,0,0,c.width,c.height);
 // Black on white reads best, so turn dark screens inside out
 const d=x.getImageData(0,0,c.width,c.height),p=d.data;let s=0;for(let j=0;j<p.length;j+=4){const g=p[j]*.3+p[j+1]*.59+p[j+2]*.11;p[j]=g;s+=g}const dark=s/(p.length/4)<128;for(let j=0;j<p.length;j+=4){const g=dark?255-p[j]:p[j];p[j]=p[j+1]=p[j+2]=g}x.putImageData(d,0,0);
 const w=await worker();await w.setParameters({tessedit_pageseg_mode:'11'});const r=await w.recognize(c,{},{blocks:true}),L=[];for(const b of r.data.blocks||[])for(const q of b.paragraphs)for(const l of q.lines)L.push({text:l.text,...l.bbox});return readLines(L,c.height)}

// A photo of a nutrition table: even out the light, turn dark labels inside out, then keep the best of a few readings
export async function readFood(file){const u=URL.createObjectURL(file),i=new Image();i.src=u;try{await i.decode()}finally{URL.revokeObjectURL(u)}
 const w=await worker(),shot=(W,mode)=>{const k=W/Math.max(i.width,i.height*.75),c=document.createElement('canvas');c.width=Math.round(i.width*k);c.height=Math.round(i.height*k);const x=c.getContext('2d',{willReadFrequently:true});x.imageSmoothingQuality='high';x.drawImage(i,0,0,c.width,c.height);const d=x.getImageData(0,0,c.width,c.height),p=d.data,n=c.width*c.height,g=new Float32Array(n);for(let j=0;j<n;j++)g[j]=p[j*4]*.3+p[j*4+1]*.59+p[j*4+2]*.11;
  // Average brightness around each point, from a running total
  const Wd=c.width,Hd=c.height,S=new Float64Array((Wd+1)*(Hd+1));for(let y=0;y<Hd;y++){let r=0;for(let q=0;q<Wd;q++){r+=g[y*Wd+q];S[(y+1)*(Wd+1)+q+1]=S[y*(Wd+1)+q+1]+r}}
  const R=Math.round(Wd/22);let all=0;for(let j=0;j<n;j+=7)all+=g[j];const inv=mode==='inv'?all/(n/7)>=110:all/(n/7)<95;
  for(let y=0;y<Hd;y++)for(let q=0;q<Wd;q++){const a=Math.max(0,q-R),b=Math.min(Wd,q+R),t=Math.max(0,y-R),e=Math.min(Hd,y+R),m=(S[e*(Wd+1)+b]-S[t*(Wd+1)+b]-S[e*(Wd+1)+a]+S[t*(Wd+1)+a])/((b-a)*(e-t));let v=g[y*Wd+q]-m;if(inv)v=-v;v=mode==='soft'?Math.max(0,Math.min(255,190+v*2)):Math.max(0,Math.min(255,235+v*3.2));const z=(y*Wd+q)*4;p[z]=p[z+1]=p[z+2]=v}x.putImageData(d,0,0);return c};
 const read=async(W,mode,psm)=>{await w.setParameters({tessedit_pageseg_mode:psm});const r=await w.recognize(shot(W,mode),{},{blocks:true}),Q=[];for(const b of r.data.blocks||[])for(const q of b.paragraphs)for(const l of q.lines)for(const t of l.words)if(t.confidence>25)Q.push({text:t.text,...t.bbox});const x=readLabel(Q);x.words=Q;x.score=x.found+(x.adds?2:x.adds===false?-1:0)+(x.per100&&x.perServ?.4:0)+(x.per100?.mended||x.perServ?.mended?-.5:0);return x};
 let best=null;for(const a of[[1500,'hard','6'],[1500,'soft','11'],[2000,'hard','4'],[1500,'inv','6']]){const r=await read(...a);if(!best||r.score>best.score)best=r;if(best.score>=5.5)break}return best}
