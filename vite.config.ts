import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * Zero-dependency build-time Offline PWA Service Worker generator.
 * Emits `dist/sw.js` containing the exact hashed asset URLs produced by Vite so the
 * entire app (600 vocab, 22 grammar lessons, 220 exercises, offline drills, PDF+MP3 answer sheet)
 * launches reliably even in airplane mode / no signal on mobile & desktop!
 */
function toeicOfflinePwaPlugin(): Plugin {
  return {
    name: 'toeic-offline-pwa',
    apply: 'build',
    closeBundle() {
      const distDir = path.resolve(process.cwd(), 'dist');
      if (!fs.existsSync(distDir)) return;

      const assetsDir = path.join(distDir, 'assets');
      const assetFiles = fs.existsSync(assetsDir)
        ? fs
            .readdirSync(assetsDir)
            .filter((f) => /\.(js|css|svg|png|woff2?)$/i.test(f))
            .map((f) => `/assets/${f}`)
        : [];

      const precacheUrls = Array.from(
        new Set([
          '/',
          '/index.html',
          '/manifest.webmanifest',
          '/icon.svg',
          '/apple-touch-icon.png',
          '/icon-512.png',
          ...assetFiles,
        ])
      );
      const cacheName = `toeic-800-offline-v${Date.now()}`;

      const swCode = `// Auto-generated Offline PWA Service Worker (${cacheName})
const CACHE_NAME = ${JSON.stringify(cacheName)};
const PRECACHE_URLS = ${JSON.stringify(precacheUrls, null, 2)};

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS))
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
            .filter((k) => k.startsWith('toeic-800-offline-') && k !== CACHE_NAME)
            .map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Never cache cross-origin API calls (Gemini, Supabase, r.jina.ai)
  if (url.origin !== self.location.origin) return;

  // Navigation requests: Network-first with guaranteed Offline index.html fallback
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put('/index.html', copy));
          return res;
        })
        .catch(() => caches.match('/index.html'))
    );
    return;
  }

  // Static same-origin assets: Cache-first, falling back to network and populating cache
  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((res) => {
        if (res && res.status === 200 && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
        }
        return res;
      });
    })
  );
});
`;

      fs.writeFileSync(path.join(distDir, 'sw.js'), swCode, 'utf8');
    },
  };
}

export default defineConfig({
  plugins: [react(), toeicOfflinePwaPlugin()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (id.includes('recharts') || id.includes('d3-')) return 'recharts-vendor';
            if (id.includes('pdf-lib')) return 'pdf-vendor';
            if (id.includes('@google/genai')) return 'genai-vendor';
            if (id.includes('react-markdown') || id.includes('remark') || id.includes('unified') || id.includes('mdast') || id.includes('micromark')) {
              return 'markdown-vendor';
            }
            if (id.includes('lucide-react')) return 'icons-vendor';
            if (id.includes('react-dom') || id.includes('react')) return 'react-vendor';
          }
          if (id.includes('/src/data/vocab/') || id.includes('\\src\\data\\vocab\\')) {
            return 'vocab-data';
          }
          if (id.includes('/src/data/grammar/') || id.includes('\\src\\data\\grammar\\')) {
            return 'grammar-data';
          }
          if (
            id.includes('/src/data/offlineMockData') ||
            id.includes('\\src\\data\\offlineMockData') ||
            id.includes('/src/data/offlinePart7Mastery') ||
            id.includes('\\src\\data\\offlinePart7Mastery') ||
            id.includes('/src/data/listeningMastery') ||
            id.includes('\\src\\data\\listeningMastery') ||
            id.includes('/src/data/examPlaybook') ||
            id.includes('\\src\\data\\examPlaybook')
          ) {
            return 'offline-exams-data';
          }
        },
      },
    },
  },
});
