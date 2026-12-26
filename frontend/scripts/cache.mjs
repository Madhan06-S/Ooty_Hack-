import {writeFile,readdir} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';

// Cache public, versioned resources only. Uploaded files and API responses
// never enter Cache Storage. Navigation uses live HTML when available.
const files = (await readdir('dist',{recursive:true,withFileTypes:true}))
  .filter(f=>f.isFile()&&f.name!=='sw.js')
  .map(f=>(f.parentPath??f.path).slice(4)+'/'+f.name);
await writeFile('dist/sw.js',`
const name='canopy-public-${randomUUID()}';
const paths=${JSON.stringify(files)};
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(name);
  await cache.addAll(paths.map(path=>new Request(path,{cache:'reload'})));
  await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for(const key of await caches.keys()){
    if(key.startsWith('canopy-public-')&&key!==name)await caches.delete(key);
  }
  await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
  const url=new URL(event.request.url);
  if(event.request.method!=='GET'||url.origin!==self.location.origin)return;
  const key=['/','/app','/app/'].includes(url.pathname)?'/index.html':url.pathname;
  if(!paths.includes(key))return;
  event.respondWith((async()=>{
    const cache=await caches.open(name);
    if(!key.startsWith('/assets/')){
      try{
        const response=await fetch(event.request);
        if(response.ok)return response;
      }catch{}
    }
    return (await cache.match(key))||fetch(event.request);
  })());
});
`);
