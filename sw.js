// الشبكة أولاً؛ الصفحة المحفوظة عند انقطاع الإنترنت. لا يمسّ طلبات Supabase.
const C='shamel-pwa-v20-activation';
self.addEventListener('install',e=>{self.skipWaiting()});
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys()){if(k.startsWith('shamel-pwa-')&&k!==C)await caches.delete(k)}await self.clients.claim()})()));
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin||r.headers.has('Authorization'))return;
 e.respondWith(fetch(r,{cache:'no-store'}).then(res=>{if(res.ok){const cp=res.clone();caches.open(C).then(c=>c.put(r,cp))}return res}).catch(()=>caches.open(C).then(c=>c.match(r)).then(hit=>hit||new Response('Offline',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}}))))});
