/* 矿脉离线缓存：第一次下载过的运行时与游戏包，之后直接从缓存开 */
var CACHE = 'minevein-v4';
var SCOPE = '/mine-vein/';

self.addEventListener('install', function () { self.skipWaiting(); });

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (lstKeys) {
    return Promise.all(lstKeys.map(function (k) {
      return (k !== CACHE && k.indexOf('minevein-') === 0) ? caches.delete(k) : null;
    }));
  }).then(function () { return self.clients.claim(); }));
});

function isRuntime(sPath) {
  return sPath.indexOf(SCOPE + 'cdn/') === 0;
}

function cachePut(oRequest, oResp) {
  if (!oResp || !oResp.ok) { return; }
  var oCopy = oResp.clone();
  caches.open(CACHE).then(function (oCache) { oCache.put(oRequest, oCopy); });
}

self.addEventListener('fetch', function (e) {
  var u;
  try { u = new URL(e.request.url); } catch (err) { return; }
  if (u.origin !== self.location.origin || e.request.method !== 'GET') { return; }
  if (u.pathname.indexOf(SCOPE) !== 0 || u.pathname.endsWith('/sw.js')) { return; }
  if (isRuntime(u.pathname)) {
    e.respondWith(caches.match(e.request).then(function (oHit) {
      return oHit || fetch(e.request).then(function (oResp) {
        cachePut(e.request, oResp);
        return oResp;
      });
    }));
    return;
  }
  e.respondWith(fetch(e.request).then(function (oResp) {
    cachePut(e.request, oResp);
    return oResp;
  }).catch(function () {
    return caches.match(e.request);
  }));
});
