/*
 * Service worker mínimo de ROSITO-IA.
 * Existe solo para que la app sea instalable. A propósito NO cachea nada:
 * ni datos, ni páginas autenticadas, ni respuestas de la API. Todo va a la red.
 */
self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      // Limpia cualquier caché que hubiera dejado una versión anterior.
      const keys = await caches.keys();
      await Promise.all(keys.map((k) => caches.delete(k)));
      await self.clients.claim();
    })(),
  );
});

// Sin respondWith: el navegador resuelve cada petición directo contra la red.
self.addEventListener("fetch", () => {});
