import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// The production app is self-contained and works offline after its first visit.
// Cache only the app's own files; imported photos and external URLs stay private.
function offlineApp() {
  return {
    name: 'pixel-offline',
    generateBundle(_: unknown, bundle: Record<string, { fileName: string }>) {
      const files = [...new Set(['index.html', 'sample.jpg', 'icon.svg', 'icon-192.png', 'icon-512.png',
        'apple-touch-icon.png', 'manifest.webmanifest', 'fonts/dm-sans-latin.woff2',
        'fonts/manrope-latin.woff2', ...Object.keys(bundle)])]
      const version = Object.keys(bundle).sort().join('|')
      let hash = 0
      for (let i = 0; i < version.length; i++) hash = ((hash << 5) - hash + version.charCodeAt(i)) | 0
      const source = `
const CACHE_PREFIX = 'obrien-pixel-v1-';
const CACHE = CACHE_PREFIX + '${Math.abs(hash).toString(36)}';
const ASSET_BASE = new URL('./', self.location.href);
const APP_URL = new URL(ASSET_BASE);
APP_URL.pathname = APP_URL.pathname.replace(/\\/$/, '') || '/';
const FILES = ${JSON.stringify(files)};
self.addEventListener('install', event => {
  // Cloudflare serves /pixel without a trailing slash. Cache the canonical
  // document directly, avoiding redirected HTML responses during offline use.
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(FILES.map(path => path === 'index.html' ? APP_URL.href : new URL(path, ASSET_BASE).href))));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith(CACHE_PREFIX) && key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin || (url.pathname !== APP_URL.pathname && !url.pathname.startsWith(ASSET_BASE.pathname))) return;
  if (event.request.mode === 'navigate') {
    event.respondWith(fetch(event.request).catch(() => caches.open(CACHE).then(cache => cache.match(APP_URL.href, {ignoreVary: true}))));
  } else {
    // Static files are identical across Origin request headers. Some static
    // hosts add Vary: Origin, which would otherwise break cached ES modules.
    event.respondWith(caches.match(event.request, {ignoreVary: true}).then(cached => cached || fetch(event.request)));
  }
});
`
      return { source, fileName: 'sw.js' }
    },
  }
}

const offline = offlineApp()

export default defineConfig({
  base: '/pixel/',
  plugins: [react(), {
    name: offline.name,
    generateBundle(options, bundle) {
      const worker = offline.generateBundle(options, bundle)
      this.emitFile({ type: 'asset', ...worker })
    },
  }],
  worker: { format: 'es' },
  server: { port: 5173, strictPort: true },
  build: { target: 'es2022', outDir: '../../public/pixel', emptyOutDir: true },
})
