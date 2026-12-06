/* Kundalee Next v1.7 — Offline-First Cache-First Service Worker (GitHub Pages & Subpath Safe) */
const CACHE_NAME = 'kundalee-next-v1.7';

const APP_SHELL_URLS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icon-192.svg',
  './icon-512.svg',
  './icon-maskable.svg',
  './pwa-192x192.png',
  './pwa-512x512.png',
  './apple-touch-icon.png',
];

/**
 * Parse Vite-built index.html on install and eagerly precache all referenced
 * assets/*.js, assets/*.css (including the bundled offline city database) and
 * modulepreload chunks so Airplane Mode works immediately after first load.
 */
async function precacheAppShellAndAssets(cache) {
  await Promise.allSettled(
    APP_SHELL_URLS.map((url) =>
      cache.add(url).catch(() => {
        // Ignore individual optional icon fetch failures during install
      })
    )
  );

  try {
    const htmlRes = await fetch('./index.html', { cache: 'no-cache' });
    if (htmlRes && htmlRes.ok) {
      const htmlClone = htmlRes.clone();
      await cache.put('./index.html', htmlClone);
      await cache.put('./', htmlRes.clone());

      const htmlText = await htmlRes.text();
      const assetUrls = new Set();
      const attrRegex =
        /(?:src|href)=["']((?:\.?\/|[^"']*\/)?assets\/[^"']+)["']/gi;
      let match = attrRegex.exec(htmlText);
      while (match !== null) {
        try {
          assetUrls.add(new URL(match[1], self.registration.scope).href);
        } catch {
          assetUrls.add(match[1]);
        }
        match = attrRegex.exec(htmlText);
      }

      if (assetUrls.size > 0) {
        await Promise.allSettled(
          Array.from(assetUrls).map((assetUrl) =>
            cache.add(assetUrl).catch(() => {
              // Ignore individual fetch errors during install
            })
          )
        );
      }
    }
  } catch {
    // Offline install fallback: rely on whatever was cached above
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => precacheAppShellAndAssets(cache))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

function isNavigationOrHtml(request, pathname) {
  return (
    request.mode === 'navigate' ||
    pathname.endsWith('/') ||
    pathname.endsWith('/index.html') ||
    pathname.endsWith('.html')
  );
}

function isCacheableResponse(response) {
  return (
    response &&
    response.ok &&
    (response.type === 'basic' || response.type === 'cors')
  );
}

/**
 * Cache-First, Network-Fallback with silent background refresh when online.
 * Guarantees instant zero-network execution in Airplane Mode on Windows & Android.
 */
self.addEventListener('fetch', (event) => {
  const { request } = event;

  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;

  // Cache-first for optional Google Fonts if present
  if (
    url.origin === 'https://fonts.googleapis.com' ||
    url.origin === 'https://fonts.gstatic.com'
  ) {
    event.respondWith(
      caches.open(CACHE_NAME).then((cache) =>
        cache.match(request).then((cached) => {
          const networkFetch = fetch(request)
            .then((networkRes) => {
              if (networkRes && (networkRes.ok || networkRes.type === 'opaque')) {
                cache.put(request, networkRes.clone());
              }
              return networkRes;
            })
            .catch(() => cached);

          if (cached) {
            event.waitUntil(networkFetch);
            return cached;
          }
          return networkFetch;
        })
      )
    );
    return;
  }

  // Only handle same-origin requests beyond font CDNs
  if (url.origin !== self.location.origin) return;

  // Skip Vite dev-only HMR/internal endpoints
  if (
    url.pathname.startsWith('/@vite') ||
    url.pathname.startsWith('/@react-refresh') ||
    url.pathname.startsWith('/__vite')
  ) {
    return;
  }

  // 1. Navigation & HTML Shell: Cache-First with Network-Fallback & background refresh
  if (isNavigationOrHtml(request, url.pathname)) {
    event.respondWith(
      caches.open(CACHE_NAME).then((cache) =>
        cache
          .match(request)
          .then((matched) => matched || cache.match('./index.html'))
          .then((matched) => matched || cache.match('./'))
          .then((cachedResponse) => {
            const networkFetch = fetch(request)
              .then((networkResponse) => {
                if (isCacheableResponse(networkResponse)) {
                  cache.put(request, networkResponse.clone());
                  cache.put('./index.html', networkResponse.clone());
                }
                return networkResponse;
              })
              .catch(() => cachedResponse);

            if (cachedResponse) {
              event.waitUntil(networkFetch);
              return cachedResponse;
            }
            return networkFetch;
          })
      )
    );
    return;
  }

  // 2. All Same-Origin App Assets (JS/CSS bundles, offline city DB, manifest, icons):
  //    Strict Cache-First, Network-Fallback
  event.respondWith(
    caches.open(CACHE_NAME).then((cache) =>
      cache.match(request).then((cachedResponse) => {
        const networkFetch = fetch(request)
          .then((networkResponse) => {
            if (isCacheableResponse(networkResponse)) {
              cache.put(request, networkResponse.clone());
            }
            return networkResponse;
          })
          .catch(() => cachedResponse);

        if (cachedResponse) {
          event.waitUntil(networkFetch);
          return cachedResponse;
        }
        return networkFetch;
      })
    )
  );
});
