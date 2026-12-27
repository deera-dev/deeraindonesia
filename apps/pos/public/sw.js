const SHELL_CACHE = "deera-pos-shell-v1";
const SHELL_URL = "/";
const NETWORK_TIMEOUT_MS = 4000;
const ASSET_RE = /\/assets\/[^"'()\s]+/g;
const CHUNK_RE = /["'`]\.\/([\w.-]+\.(?:js|css))["'`]/g;
const STRUK_FILES = ["/logo.png", "/logo-deera.png", "/qr-katalog.svg"];

function assetUrls(text, fromAsset = false) {
  const urls = text.match(ASSET_RE) ?? [];
  if (fromAsset) for (const m of text.matchAll(CHUNK_RE)) urls.push(`/assets/${m[1]}`);
  return [...new Set(urls)];
}

function isHtml(res) {
  return (res.headers.get("content-type") ?? "").includes("text/html");
}

async function refreshShell() {
  const res = await fetch(SHELL_URL, { cache: "no-store" });
  if (!res.ok || !isHtml(res)) return;
  const cache = await caches.open(SHELL_CACHE);
  const queue = assetUrls(await res.clone().text());
  const wanted = new Set(queue);
  while (queue.length) {
    const url = queue.shift();
    let asset = await cache.match(url);
    if (!asset) {
      const fetched = await fetch(url);
      if (!fetched.ok || isHtml(fetched)) continue;
      await cache.put(url, fetched.clone());
      asset = fetched;
    }
    if (!/\.(js|css)$/.test(url)) continue;
    for (const inner of assetUrls(await asset.text(), true)) {
      if (wanted.has(inner)) continue;
      wanted.add(inner);
      queue.push(inner);
    }
  }
  for (const url of STRUK_FILES) {
    const fetched = await fetch(url).catch(() => null);
    if (fetched?.ok && !isHtml(fetched)) await cache.put(url, fetched);
  }
  await cache.put(SHELL_URL, res);
  for (const req of await cache.keys()) {
    const path = new URL(req.url).pathname;
    if (path.startsWith("/assets/") && !wanted.has(path)) await cache.delete(req);
  }
}

function withTimeout(promise, ms) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("timeout")), ms);
    promise.then(
      (v) => { clearTimeout(timer); resolve(v); },
      (e) => { clearTimeout(timer); reject(e); },
    );
  });
}

async function handleNavigation(event) {
  const network = fetch(event.request);
  try {
    const res = await withTimeout(network, NETWORK_TIMEOUT_MS);
    if (res.ok) event.waitUntil(refreshShell().catch(() => {}));
    return res;
  } catch {
    const cached = await caches.match(SHELL_URL);
    return cached ?? network;
  }
}

async function handleAsset(request) {
  const cached = await caches.match(request);
  if (cached) return cached;
  const res = await fetch(request);
  if (res.ok && !isHtml(res)) {
    const cache = await caches.open(SHELL_CACHE);
    await cache.put(request, res.clone());
  }
  return res;
}

self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(refreshShell().catch(() => {}));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("deera-pos-") && k !== SHELL_CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (request.mode === "navigate") {
    event.respondWith(handleNavigation(event));
    return;
  }
  if (url.pathname.startsWith("/assets/") || STRUK_FILES.includes(url.pathname)) event.respondWith(handleAsset(request));
});

self.addEventListener("push", (event) => {
  let data = {};
  try { data = event.data?.json() ?? {}; } catch { }

  const title = data.title ?? "Deera POS";
  const options = {
    body: data.body ?? "",
    icon: data.icon ?? "/android-chrome-512x512.png",
    badge: "/favicon-32x32.png",
    tag: data.tag ?? `deera-${Date.now()}`,
    renotify: true,
    data: { url: "/" },
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((clientList) => {
        for (const client of clientList) {
          if (client.url.startsWith(self.location.origin) && "focus" in client) {
            return client.focus();
          }
        }
        if (self.clients.openWindow) return self.clients.openWindow("/");
      }),
  );
});
