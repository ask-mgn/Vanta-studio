 VANTA Studio — Service Worker (GitHub Pages Safe · Scope-Isolated) 
const CACHE_NAME = vanta-studio-v2;

const PRECACHE_URLS = [
  .,
  .index.html,
  .vanta-logo.png,
];

function isCacheable(response) {
  return Boolean(response && response.status !== 206 && response.ok);
}

function isInScope(urlString) {
  try {
    const scope = self.registration.scope;
    return urlString.startsWith(scope);
  } catch {
    return false;
  }
}

self.addEventListener(install, (event) = {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) = {
      await Promise.allSettled(
        PRECACHE_URLS.map(async (url) = {
          const response = await fetch(url, { cache no-cache });
          if (isCacheable(response)) {
            await cache.put(url, response);
          }
        })
      );
    }).then(() = self.skipWaiting())
  );
});

self.addEventListener(activate, (event) = {
  event.waitUntil(
    caches.keys().then((keys) =
      Promise.all(
        keys
          .filter((key) = key.startsWith(vanta-) && key !== CACHE_NAME)
          .map((key) = caches.delete(key))
      )
    ).then(() = self.clients.claim())
  );
});

self.addEventListener(fetch, (event) = {
  const { request } = event;
  if (request.method !== GET) return;

  let url;
  try {
    url = new URL(request.url);
  } catch {
    return;
  }

  if (url.protocol !== http && url.protocol !== https) return;

   Не вмешиваемся в запросы соседних проектов на том же домене (GitHub Pages) и сторонние APICDN
  if (url.origin !== self.location.origin  !isInScope(request.url)) return;

   Сам sw.js всегда идёт напрямую в сеть
  if (url.pathname.endsWith(sw.js)) return;

   Network First свежая версия при наличии сети, мгновенный фолбэк в кэш оффлайн
  event.respondWith(
    fetch(request)
      .then((response) = {
        if (isCacheable(response)) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) = {
            cache.put(request, copy).catch(() = {});
          });
        }
        return response;
      })
      .catch(async () = {
        const cache = await caches.open(CACHE_NAME);
        const cached = await cache.match(request);
        if (cached) return cached;
        if (request.mode === navigate) {
          return (await cache.match(.index.html))  (await cache.match(.))  Response.error();
        }
        return Response.error();
      })
  );
});