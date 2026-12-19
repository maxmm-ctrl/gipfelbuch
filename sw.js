// Gipfelbuch service worker: only receives files shared from other apps (Android "Teilen" → Gipfelbuch).
// No offline caching: every other request goes straight to the network as before.
const SHARE_CACHE = "gb-share";
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "POST" || !url.pathname.endsWith("/share-target")) return;
  e.respondWith((async () => {
    let n = 0;
    try {
      const form = await e.request.formData();
      const cache = await caches.open(SHARE_CACHE);
      for (const f of form.getAll("gpx")) {
        if (!f || typeof f === "string") continue;
        await cache.put(`shared/${Date.now()}-${n++}`, new Response(f, { headers: { "content-type": f.type || "application/octet-stream", "x-name": encodeURIComponent(f.name || "track.gpx") } }));
      }
    } catch (err) { /* nothing usable was shared */ }
    return Response.redirect(`./?shared=${n}`, 303);
  })());
});
