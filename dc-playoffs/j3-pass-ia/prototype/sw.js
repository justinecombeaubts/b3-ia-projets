/* PASS-IA · service worker : l'application fonctionne hors ligne (le CV n'est jamais mis en cache, il ne quitte pas la page). */
const CACHE = "passia-v4-10";
const FICHIERS = ["./", "accessibilite.html","app.js","cgu.html","commun.js","confidentialite.html","config.js","donnees.js","entreprise.html","entreprise.js","exemples.js","fonts/atkinson-hyperlegible-next-latin-wght-normal.woff2","fonts/bricolage-grotesque-latin-wght-normal.woff2","ia.html","icones.js","img/icone-192.png","img/icone-512.png","img/icone-pass-ia.svg","img/logo-pass-ia-sur-rouge.svg","img/logo-pass-ia.svg","index.html","manifest.json","mentions-legales.html","moteur.js","referentiel.js","style.css","vendor/pdf.min.js","vendor/pdf.worker.min.js"];
self.addEventListener("install", e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FICHIERS)).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request)));
});
