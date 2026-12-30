// Reads a tracker screenshot on the phone. The reader (about 7 MB) downloads the first time it's used, then works offline.
import {readLines} from './kcal.js';
let wk;
const worker=()=>wk||=(async()=>{const m=await import('../ocr/tesseract.esm.min.js'),T=m.default||m,at=p=>new URL('../ocr/'+p,import.meta.url).href;
 const w=await T.createWorker('eng',1,{workerPath:at('worker.min.js'),corePath:at('tesseract-core-simd-lstm.wasm.js'),langPath:at('').replace(/\/$/,''),gzip:true,workerBlobURL:false});await w.setParameters({tessedit_pageseg_mode:'11'});return w})().catch(e=>{wk=null;throw e});
export async function readShot(file){const u=URL.createObjectURL(file),i=new Image();i.src=u;try{await i.decode()}finally{URL.revokeObjectURL(u)}
 const k=Math.min(2,1170/i.width),c=document.createElement('canvas');c.width=Math.round(i.width*k);c.height=Math.round(i.height*k);const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(i,0,0,c.width,c.height);
 // Black on white reads best, so turn dark screens inside out
 const d=x.getImageData(0,0,c.width,c.height),p=d.data;let s=0;for(let j=0;j<p.length;j+=4){const g=p[j]*.3+p[j+1]*.59+p[j+2]*.11;p[j]=g;s+=g}const dark=s/(p.length/4)<128;for(let j=0;j<p.length;j+=4){const g=dark?255-p[j]:p[j];p[j]=p[j+1]=p[j+2]=g}x.putImageData(d,0,0);
 const r=await(await worker()).recognize(c,{},{blocks:true}),L=[];for(const b of r.data.blocks||[])for(const q of b.paragraphs)for(const l of q.lines)L.push({text:l.text,...l.bbox});return readLines(L,c.height)}
