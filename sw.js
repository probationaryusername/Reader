const V='reader-v4';
const FILES=['./','index.html','pdf.min.js','lig.js','pdf.worker.min.js','manifest.json','icon-180.png','icon-512.png'];
const OCR=['ocr.min.js','ocr-worker.min.js','tesseract-core-simd-lstm.wasm.js','tesseract-core-lstm.wasm.js','eng.traineddata.gz'];
const BIG=OCR.concat(['pdf.min.js','pdf.worker.min.js']);
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(async c=>{await c.addAll(FILES);await Promise.allSettled(OCR.map(u=>c.add(u)))}).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  const u=new URL(e.request.url);
  const isPage=e.request.mode==='navigate'||u.pathname.endsWith('/index.html')||u.pathname.endsWith('/');
  if(isPage){
    // The page always tries the internet first, so a new version shows up the moment you open the app. Offline, it uses the saved copy.
    const net=Promise.race([fetch(e.request.mode==='navigate'?'index.html':e.request,{cache:'no-store'}),new Promise((_,rej)=>setTimeout(rej,4000))]);
    e.respondWith(net.then(r=>{if(r&&r.ok){const c=r.clone();caches.open(V).then(ch=>ch.put('index.html',c))}return r}).catch(()=>caches.match('index.html')));
    return;
  }
  e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(hit=>{
    if(hit&&BIG.some(f=>u.pathname.endsWith('/'+f)))return hit;
    const net=fetch(e.request).then(r=>{if(r&&r.ok){const c=r.clone();caches.open(V).then(ch=>ch.put(e.request,c))}return r}).catch(()=>hit);
    return hit||net;
  }));
});
