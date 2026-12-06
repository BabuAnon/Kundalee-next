import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Capture early beforeinstallprompt before React mounts so Install App button never misses it
declare global {
  interface Window {
    __kundaleeDeferredInstallPrompt?: Event | null;
  }
}

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  window.__kundaleeDeferredInstallPrompt = e;
});

createRoot(document.getElementById('root')!).render(<App />);

// Register Cache-First Service Worker for 100% Offline-First PWA execution (GitHub Pages subpath safe)
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('./sw.js', { scope: './' })
      .then((registration) => {
        if (registration.active || navigator.serviceWorker.controller) {
          window.dispatchEvent(new CustomEvent('kundalee-sw-ready'));
        }
        registration.addEventListener('updatefound', () => {
          const installing = registration.installing;
          if (!installing) return;
          installing.addEventListener('statechange', () => {
            if (installing.state === 'activated') {
              window.dispatchEvent(new CustomEvent('kundalee-sw-ready'));
            }
          });
        });
      })
      .catch(() => {
        // Service worker registration unavailable in restricted contexts
      });
  });
}
