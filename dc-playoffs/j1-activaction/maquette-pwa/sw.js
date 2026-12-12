// Service worker minimal : met la page en cache pour qu'elle s'ouvre même hors connexion.
const CACHE = "activaction-v3";
const FICHIERS = ["./", "./index.html", "./ateliers.html", "./co-explo.html", "./prescripteurs.html", "./inscription.html", "./style.css", "./app.js", "./manifest.json", "./icons/icon-192.png", "./icons/icon-512.png"];
self.addEventListener("install", (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FICHIERS))));
self.addEventListener("fetch", (e) => e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request))));
