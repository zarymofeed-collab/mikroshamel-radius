'use strict';
// Never reuse stale authenticated shells or mix distinct releases.
self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('shamel-pwa-'))await caches.delete(k);await self.clients.claim()})()));
// No fetch handler: the browser loads the current release from the network.
