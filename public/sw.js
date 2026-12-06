const CACHE = "vilajour-v9";
// hero.jpg عمداً در کش نیست؛ تصویر سنگین است و نصب سرویس‌ورکر را کند می‌کرد.
// index.html هم عمداً پیش‌کش نمی‌شود تا آپدیت جدید قفل نشود.
const SHELL = ["/manifest.webmanifest", "/icon.svg", "/offline.html"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(SHELL))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("message", (event) => {
  if (event.data === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return;

  const url = new URL(request.url);
  // دادهٔ پنل مدیریت هرگز از کش سرو نمی‌شود تا ویرایش‌ها فوراً دیده شوند
  if (url.pathname.startsWith("/api/")) return;

  // پاسخ‌های خطا (۴۰۴/۵۰۳ و ...) کش نمی‌شوند تا بعداً صفحهٔ اشتباه گیر نکند
  const store = (response) => {
    if (response.ok) {
      const copy = response.clone();
      caches.open(CACHE).then((cache) => cache.put(request, copy));
    }
    return response;
  };

  if (request.mode === "navigate") {
    // شبکه اول و با دور زدن کش HTTP؛ نتیجه: بعد از هر آپدیت، index.html تازه
    // بارگذاری می‌شود و تب/بخش‌های جدید (مثل «آیکون») بلافاصله ظاهر می‌شوند.
    event.respondWith(
      fetch(request, { cache: "no-store" })
        .then(store)
        .catch(() =>
          caches
            .match(request)
            .then((hit) => hit || caches.match("/offline.html"))
            .then((hit) => hit || Response.error()),
        ),
    );
    return;
  }

  // فایل‌های هش‌دار Vite تغییرناپذیرند؛ بقیه هم در پس‌زمینه تازه می‌شوند.
  event.respondWith(
    caches.match(request).then((hit) => {
      const network = fetch(request)
        .then(store)
        .catch(() => hit);
      return hit || network;
    }),
  );
});
