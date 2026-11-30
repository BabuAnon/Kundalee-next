/* Kundalee Next v0.7b — Production Offline-First Service Worker (GitHub Pages & Subpath Safe) */
const CACHE_NAME = 'kundalee-next-v0.7b-pages';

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
 * Parse Vite-built index.html on install and eagerly cache all referenced assets/*.js & assets/*.css
 * so Airplane Mode works immediately after the very first visit (root or GitHub Pages subpath).
 */
async function precacheAppShellAndAssets(cache) {
  await Promise.allSettled(
    APP_SHELL_URLS.map((url) =>
      cache.add(url).catch(() => {
        // Skip any unavailable optional asset without aborting precache
      })
    )
  );

  try {
    const htmlRes = await fetch('./index.html', { cache: 'no-cache' });
    if (htmlRes && htmlRes.ok) {
      const htmlClone = htmlRes.clone();
      await cache.put('./index.html', htmlClone);
      const htmlText = await htmlRes.text();
      const assetUrls = new Set();
      const attrRegex = /(?:src|href)=["']((?:\.?\/|[^"']*\/)?assets\/[^"']+)["']/gi;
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

function isStaticOrHashedAsset(pathname) {
  return (
    pathname.includes('/assets/') ||
    pathname.endsWith('/manifest.webmanifest') ||
    pathname.endsWith('/manifest.json') ||
    /\.(?:js|mjs|css|woff2?|ttf|otf|eot|svg|png|ico|webp)$/i.test(pathname)
  );
}

function isCacheableResponse(response) {
  return (
    response &&
    response.ok &&
    (response.type === 'basic' || response.type === 'cors')
  );
}

self.addEventListener('fetch', (event) => {
  const { request } = event;

  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;

  // Cache Google Fonts stylesheets & font files if referenced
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

  // 1. Navigation & HTML: Network-First with Cache-Fallback
  if (isNavigationOrHtml(request, url.pathname)) {
    event.respondWith(
      fetch(request)
        .then((networkResponse) => {
          if (isCacheableResponse(networkResponse)) {
            const cloneForReq = networkResponse.clone();
            const cloneForIndex = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(request, cloneForReq);
              cache.put('./index.html', cloneForIndex);
            });
          }
          return networkResponse;
        })
        .catch(() =>
          caches
            .open(CACHE_NAME)
            .then((cache) =>
              cache
                .match(request)
                .then((matched) => matched || cache.match('./index.html'))
                .then((matched) => matched || cache.match('./'))
            )
        )
    );
    return;
  }

  // 2. Vite hashed production /assets/*, fonts, icons & manifest:
  //    Cache-First with background update (stale-while-revalidate)
  if (isStaticOrHashedAsset(url.pathname)) {
    event.respondWith(
      caches.open(CACHE_NAME).then((cache) =>
        cache.match(request).then((cachedResponse) => {
          const networkUpdate = fetch(request)
            .then((networkResponse) => {
              if (isCacheableResponse(networkResponse)) {
                cache.put(request, networkResponse.clone());
              }
              return networkResponse;
            })
            .catch(() => cachedResponse);

          if (cachedResponse) {
            event.waitUntil(networkUpdate);
            return cachedResponse;
          }
          return networkUpdate;
        })
      )
    );
    return;
  }

  // 3. All other same-origin GET requests: Network-First with Cache-Fallback
  event.respondWith(
    fetch(request)
      .then((networkResponse) => {
        if (isCacheableResponse(networkResponse)) {
          const clone = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
        }
        return networkResponse;
      })
      .catch(() => caches.match(request))
  );
});
