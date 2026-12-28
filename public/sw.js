// Keeps the whole app available offline. Sam's entries never pass through here.
const CACHE = `sam-${new URL(self.location.href).searchParams.get("v")}`;
const PAGES = ["/", "/fitness", "/nutrition", "/savings", "/journal", "/achievements", "/settings"];
const EXTRAS = ["/light.webp", "/manifest.webmanifest", "/icons/icon-192.png"];

const assetsIn = (text) => [...new Set(text.match(/\/_next\/static\/[^"'\\)\s?]+\.(?:js|css|woff2)/g) ?? [])];

async function precache() {
  const cache = await caches.open(CACHE);
  const assets = new Set(EXTRAS);
  await Promise.all(
    PAGES.map(async (page) => {
      const response = await fetch(page, { cache: "reload" });
      if (!response.ok) throw new Error(page);
      await cache.put(page, response.clone());
      assetsIn(await response.text()).forEach((a) => assets.add(a));
    }),
  );
  await Promise.all(
    [...assets].map(async (asset) => {
      const response = await fetch(asset);
      if (!response.ok) return;
      await cache.put(asset, response.clone());
      if (!asset.endsWith(".css")) return;
      // Font files are addressed relative to the stylesheet.
      const css = await response.text();
      const fonts = [...css.matchAll(/url\(["']?([^"')]+\.woff2)/g)].map((m) => new URL(m[1], response.url).href);
      await Promise.all(fonts.map((font) => cache.add(font).catch(() => {})));
    }),
  );
}

self.addEventListener("install", (event) => event.waitUntil(precache()));

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("sam-") && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(async () => {
        const cache = await caches.open(CACHE);
        return (await cache.match(url.pathname)) ?? (await cache.match("/")) ?? Response.error();
      }),
    );
    return;
  }

  if (url.pathname.startsWith("/_next/static/") || EXTRAS.includes(url.pathname)) {
    event.respondWith(
      caches.open(CACHE).then(async (cache) => {
        const hit = await cache.match(request, { ignoreSearch: true });
        if (hit) return hit;
        const response = await fetch(request);
        if (response.ok) cache.put(request, response.clone());
        return response;
      }),
    );
  }
});
