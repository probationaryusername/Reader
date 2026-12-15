const V='reader-v5',OV='reader-override';
const FILES=['./','index.html','pdf.min.js','lig.js','pdf.worker.min.js','manifest.json','icon-180.png','icon-512.png'];
const OCR=['ocr.min.js','ocr-worker.min.js','tesseract-core-simd-lstm.wasm.js','tesseract-core-lstm.wasm.js','eng.traineddata.gz'];
const BIG=OCR.concat(['pdf.min.js','pdf.worker.min.js']);
const HTML={'content-type':'text/html;charset=utf-8'};
const ver=t=>(t.match(/const VERSION='([^']+)'/)||[,''])[1];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(async c=>{await c.addAll(FILES);await Promise.allSettled(OCR.map(u=>c.add(u)))}).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V&&x!==OV).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
// The page: newest of (the version on the internet, a version you loaded from a file). Offline it uses what is saved.
async function page(req){
  const ovc=await caches.open(OV),ov=await ovc.match('page');
  let nt=null;
  try{
    const r=await Promise.race([fetch(req.mode==='navigate'?'index.html':req,{cache:'no-store'}),new Promise((_,rej)=>setTimeout(rej,4000))]);
    if(r&&r.ok)nt=await r.text();
  }catch(e){}
  const ot=ov?await ov.text():null;
  if(nt!==null){
    if(ot!==null&&ver(ot)>ver(nt))return new Response(ot,{headers:HTML});
    if(ot!==null)await ovc.delete('page');
    caches.open(V).then(c=>c.put('index.html',new Response(nt,{headers:HTML})));
    return new Response(nt,{headers:HTML});
  }
  if(ot!==null)return new Response(ot,{headers:HTML});
  const c=await caches.match('index.html');
  return c||new Response('Offline',{status:503});
}
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  const u=new URL(e.request.url);
  const isPage=e.request.mode==='navigate'||u.pathname.endsWith('/index.html')||u.pathname.endsWith('/');
  if(isPage){e.respondWith(page(e.request));return}
  e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(hit=>{
    if(hit&&BIG.some(f=>u.pathname.endsWith('/'+f)))return hit;
    const net=fetch(e.request).then(r=>{if(r&&r.ok){const c=r.clone();caches.open(V).then(ch=>ch.put(e.request,c))}return r}).catch(()=>hit);
    return hit||net;
  }));
});
