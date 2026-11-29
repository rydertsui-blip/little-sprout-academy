const CACHE_NAME = "little-sprout-family-build";
const CORE = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./assets/images/seedling.png",
  "./assets/images/star.png",
  "./assets/images/moon.png",
  "./assets/images/flower.png",
  "./assets/images/books.png",
  "./assets/images/compass.png",
  "./assets/images/bird.png",
  "./assets/images/abc.png",
  "./assets/images/sparkles.png",
  "./assets/images/apple.png",
  "./assets/images/bear.png",
  "./assets/images/cat.png",
  "./assets/images/dog.png",
  "./assets/images/fish.png",
  "./assets/images/water.png",
  "./assets/images/rain.png",
  "./assets/images/mountain.png",
  "./assets/images/house.png",
  "./assets/images/pencil.png",
  "./assets/images/rabbit.png",
  "./assets/images/sun.png",
  "./assets/images/tree.png",
  "./assets/images/trophy.png",
  "./assets/images/music.png",
  "./assets/images/speech.png",
  "./assets/images/favicon-64.png",
  "./assets/images/app-icon-192.png",
  "./assets/images/app-icon-512.png",
  "./assets/images/apple-touch-icon.png"
];

async function cacheWithRetry(cache, path, retries = 2) {
  let lastError;
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      await cache.add(path);
      return;
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError;
}

async function cacheBatch(cache, paths, concurrency = 8) {
  const queue = Array.from(new Set(paths));
  const workers = Array.from({ length: Math.min(concurrency, queue.length) }, async () => {
    while (queue.length > 0) {
      const next = queue.shift();
      if (next) await cacheWithRetry(cache, next);
    }
  });
  await Promise.all(workers);
}

// 图片、伙伴、汉字演示等大体量素材放到后台预热（App 启动后发消息触发），
// 避免首次安装就串行下载 8MB 多导致 Service Worker 几十秒才接管页面。
async function warmMediaAssets() {
  const cache = await caches.open(CACHE_NAME);
  const manifestResponse = await fetch("./precache-manifest.json", { cache: "reload" });
  if (!manifestResponse.ok) throw new Error(`precache manifest failed: ${manifestResponse.status}`);
  const manifest = await manifestResponse.json();
  const assetPaths = ["images", "companions", "hanzi"]
    .flatMap((key) => Array.isArray(manifest[key]) ? manifest[key] : [])
    .filter((path) => typeof path === "string" && path.startsWith("./"));
  if (assetPaths.length === 0) return;
  const missing = [];
  for (const path of assetPaths) {
    if (!(await cache.match(path))) missing.push(path);
  }
  await cacheBatch(cache, missing);
}

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "CACHE_MEDIA") {
    event.waitUntil(warmMediaAssets().catch(() => undefined));
  }
});

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cacheBatch(cache, CORE);
    const indexResponse = await fetch("./index.html", { cache: "reload" });
    if (!indexResponse.ok) throw new Error(`index precache failed: ${indexResponse.status}`);
    const indexCopy = indexResponse.clone();
    const indexHtml = await indexResponse.text();
    await cache.put("./index.html", indexCopy);
    const linkedAssets = Array.from(indexHtml.matchAll(/(?:src|href)="([^"]+)"/g))
      .map((match) => match[1])
      .filter((path) => path.includes("assets/"));
    await cacheBatch(cache, linkedAssets);
    const cssAssets = linkedAssets.filter((path) => path.endsWith(".css"));
    const fontUrls = [];
    for (const cssPath of cssAssets) {
      const response = await fetch(cssPath, { cache: "reload" });
      if (!response.ok) throw new Error(`css precache failed: ${response.status}`);
      const cssText = await response.text();
      for (const match of cssText.matchAll(/url\(([^)]+)\)/g)) {
        const raw = match[1].replace(/^['"]|['"]$/g, "");
        if (!raw.startsWith("data:")) {
          fontUrls.push(new URL(raw, new URL(cssPath, self.location.href)).href);
        }
      }
    }
    await cacheBatch(cache, fontUrls);
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)))).then(() => self.clients.claim()));
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  if (event.request.mode === "navigate") {
    event.respondWith((async () => {
      try {
        const response = await fetch(event.request);
        if (response.ok) {
          const copy = response.clone();
          const cache = await caches.open(CACHE_NAME);
          await cache.put("./index.html", copy);
        }
        return response;
      } catch {
        return (await caches.match("./index.html")) ?? Response.error();
      }
    })());
    return;
  }
  event.respondWith((async () => {
    // 音频播放器会发 Range 请求：命中已有完整缓存就整段返回，离线也能听；
    // 只有完整的 200 响应才写缓存——206 分段响应写进 Cache 会直接抛错，
    // 以前正是它把整段音频响应吞成网络错误（MEDIA_ERR_SRC_NOT_SUPPORTED）。
    const cached = await caches.match(event.request);
    if (cached) return cached;
    try {
      const response = await fetch(event.request);
      const sameOrigin = new URL(event.request.url).origin === location.origin;
      if (sameOrigin && response.status === 200 && response.type !== "opaque") {
        const copy = response.clone();
        const cache = await caches.open(CACHE_NAME);
        try {
          await cache.put(event.request, copy);
        } catch {
          // 缓存写失败不该影响这次播放
        }
      }
      return response;
    } catch {
      return Response.error();
    }
  })());
});
