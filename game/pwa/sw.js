'use strict';
// Installability only. All requests use the normal browser network path.
// No CacheStorage, no persistent credentials, no decrypted content.
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('fetch',()=>{});
