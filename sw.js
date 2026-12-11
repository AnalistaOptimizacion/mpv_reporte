// Guarda la mini app en el celular para que abra sin internet.
// Al publicar una versión nueva, sube el número de VERSION para que los celulares la actualicen.
const VERSION = "mpv-mini-v4";
const ARCHIVOS = ["./", "./index.html", "./config.js", "./manifest.webmanifest",
                  "./icono-192.png", "./icono-512.png", "./icono-apple.png"];
// Dibujos del formato de medidas (carpeta medidas/). Si alguno falta, la app igual se instala.
const DIBUJOS = ["cabina", "plano_cop_numerado", "cop_empotrar", "cop_piso", "posterior", "frontal"]
  .map((n) => `./medidas/${n}.png`);

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSION).then(async (c) => {
    await c.addAll(ARCHIVOS);
    await Promise.allSettled(DIBUJOS.map((d) => c.add(d)));
  }).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys()
    .then((claves) => Promise.all(claves.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Solo los archivos de la app (mismo sitio). Las llamadas a Supabase nunca se guardan.
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== self.location.origin) return;
  e.respondWith(
    caches.open(VERSION).then(async (cache) => {
      const guardado = await cache.match(e.request, { ignoreSearch: true });
      const red = fetch(e.request).then((resp) => {
        if (resp && resp.ok) cache.put(e.request, resp.clone());
        return resp;
      }).catch(() => guardado);
      return guardado || red;          // abre al instante con lo guardado y se actualiza por detrás
    })
  );
});
