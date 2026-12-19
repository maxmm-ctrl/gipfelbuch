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
    const log = { at: new Date().toISOString(), type: e.request.headers.get("content-type") || "", fields: {}, files: [] };
    try {
      const cache = await caches.open(SHARE_CACHE);
      const put = (blob, name, type) => cache.put(`shared/${Date.now()}-${n++}`, new Response(blob, { headers: { "content-type": type || "application/octet-stream", "x-name": encodeURIComponent(name || "track") } }));
      const form = await e.request.formData();
      for (const [k, v] of form.entries()) {
        if (typeof v === "string") { log.fields[k] = v.slice(0, 2000); if (/<gpx[\s>]/i.test(v)) await put(new Blob([v], { type: "application/gpx+xml" }), "geteilt.gpx", "application/gpx+xml"); continue; }
        log.files.push({ field: k, name: v.name || "", type: v.type || "", size: v.size || 0 });
        await put(v, v.name, v.type);
      }
      await cache.put("log/last", new Response(JSON.stringify(log), { headers: { "content-type": "application/json" } }));
    } catch (err) { log.error = String(err && err.message || err); }
    return Response.redirect(new URL(`./?shared=${n}`, self.registration.scope).href, 303);
  })());
});
