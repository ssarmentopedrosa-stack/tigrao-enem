/* Service worker do Tigrão ENEM (gerado no build). Sem rastreamento: só guarda os arquivos do app para uso offline. */
const CACHE = "tigrao-__VERSAO__";
const ARQUIVOS = __ARQUIVOS__;
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ARQUIVOS)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith("tigrao-") && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const r = e.request;
  if (r.method !== "GET" || new URL(r.url).origin !== self.location.origin) return;
  if (r.mode === "navigate") {
    // rede primeiro (pega versão nova), cache se offline
    e.respondWith(fetch(r).then((res) => { const c = res.clone(); caches.open(CACHE).then((k) => k.put("./", c)); return res; }).catch(() => caches.match("./", { ignoreSearch: true })));
    return;
  }
  if (r.headers.has("range")) return; // vídeos: deixa o navegador cuidar
  e.respondWith(caches.match(r).then((hit) => hit || fetch(r).then((res) => {
    if (res.ok && res.type === "basic") { const c = res.clone(); caches.open(CACHE).then((k) => k.put(r, c)); }
    return res;
  })));
});
