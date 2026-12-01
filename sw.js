// Cache offline apenas dos arquivos essenciais: HTML, CSS, JS e ícones.
// Ao alterar qualquer um deles, aumente o número da versão (treino-v2, v3...).
var V = "treino-v10";
var ARQUIVOS = ["./", "index.html", "style.css", "app.js", "icon-192.png", "icon-512.png"];

self.addEventListener("install", function (e) {
  e.waitUntil(
    caches.open(V)
      .then(function (c) { return c.addAll(ARQUIVOS); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (e) {
  e.waitUntil(
    caches.keys()
      .then(function (ks) {
        return Promise.all(ks.filter(function (k) { return k !== V; })
          .map(function (k) { return caches.delete(k); }));
      })
      .then(function () { return self.clients.claim(); })
  );
});

// Cache primeiro. Nada além da lista acima é guardado em cache.
self.addEventListener("fetch", function (e) {
  var r = e.request;
  if (r.method !== "GET" || new URL(r.url).origin !== location.origin) return;
  e.respondWith(
    caches.match(r, { ignoreSearch: true }).then(function (hit) {
      return hit || (r.mode === "navigate" ? caches.match("index.html") : fetch(r));
    })
  );
});
