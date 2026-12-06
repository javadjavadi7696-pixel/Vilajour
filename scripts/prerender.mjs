import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const root = process.cwd();
const dist = resolve(root, "dist");
const template = readFileSync(resolve(dist, "index.html"), "utf8");
const data = JSON.parse(readFileSync(resolve(root, "src/data/villas.json"), "utf8"));
const defaults = JSON.parse(readFileSync(resolve(root, "src/data/site-defaults.json"), "utf8"));
const SITE = (defaults?.settings?.baseUrl || "https://vilajour.ir").replace(/\/+$/, "");
const DEFAULT_IMAGE = "/img/hero.jpg";

const fa = (n) => Number(n).toLocaleString("fa-IR");
const abs = (src) => (src.startsWith("http") ? src : `${SITE}${src}`);
const esc = (s) =>
  String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
const json = (obj) => JSON.stringify(obj).replace(/</g, "\\u003c");
const pricePerNight = (v) =>
  v.discount ? Math.round((v.price * (100 - v.discount)) / 100 / 1000) * 1000 : v.price;

const amenityLabel = (key) => data.amenities?.[key]?.label ?? key;
const shellStyles = readFileSync(resolve(root, "public/api/villa.css"), "utf8");



function villaHtml(villa) {
  const url = `${SITE}/villa/${villa.id}`;
  const perNight = pricePerNight(villa);
  const images = villa.images.length ? villa.images : [DEFAULT_IMAGE];
  const specs = [
    villa.bedrooms > 0 ? `${fa(villa.bedrooms)} اتاق خواب` : "استودیو",
    `${fa(villa.size)} متر مربع`,
    `${fa(villa.beds)} تخت`,
    `ظرفیت ${fa(villa.capacity)} مسافر`,
    `${fa(villa.baths)} سرویس`,
    villa.instantBooking ? "رزرو فوری" : "تأیید میزبان",
  ];
  const amenities = villa.amenities.map((a) => `<li>${esc(amenityLabel(a))}</li>`).join("");
  const rules = villa.rules.map((r) => `<li>${esc(r)}</li>`).join("");
  const thumbs = images.slice(0, 3).map((src) => `<img src="${esc(src)}" alt="${esc(villa.name)}" loading="lazy" />`).join("");

  return `<div class="seo-wrap" dir="rtl">
  <header class="seo-top">
    <a class="seo-brand" href="/">ویلا<span>جور</span></a>
    <a href="/search">همه اقامتگاه‌ها</a>
  </header>
  <nav class="seo-crumb" aria-label="مسیر صفحه">
    <a href="/">صفحه اصلی</a> ›
    <a href="/search?city=${encodeURIComponent(villa.city)}">اجاره ویلا ${esc(villa.city)}</a> ›
    <span>${esc(villa.name)}</span>
  </nav>
  <h1 class="seo-h1">${esc(villa.name)}</h1>
  <p class="seo-meta">${villa.area ? `${esc(villa.area)}، ` : ""}${esc(villa.city)} · ${esc(villa.province)} · ${esc(villa.type)}</p>
  <div class="seo-gallery">
    <img class="seo-main" src="${esc(images[0])}" alt="${esc(villa.name)}" />
    <div class="seo-side">${thumbs}</div>
  </div>
  <div class="seo-grid">
    <main>
      <section class="seo-card">
        <h2>مشخصات اقامتگاه</h2>
        <ul class="seo-specs">${specs.map((s) => `<li>${s}</li>`).join("")}</ul>
      </section>
      <section class="seo-card">
        <h2>درباره اقامتگاه</h2>
        <p>${esc(villa.description)}</p>
      </section>
      <section class="seo-card">
        <h2>امکانات</h2>
        <ul class="seo-amenities">${amenities}</ul>
      </section>
      <section class="seo-card">
        <h2>مقررات اقامتگاه</h2>
        <ul class="seo-rules">${rules}</ul>
      </section>
      <section class="seo-card">
        <h2>میزبان</h2>
        <div class="seo-host">
          <span class="seo-avatar" style="background:${esc(villa.host.color)}">${esc(villa.host.name.charAt(0))}</span>
          <div>
            <strong>${esc(villa.host.name)}</strong>
            <div class="seo-note">میزبان از ${esc(villa.host.since)} · پاسخ‌گویی به ${fa(villa.host.response)}٪ پیام‌ها</div>
          </div>
        </div>
      </section>
    </main>
    <aside class="seo-card">
      <div>
        ${villa.discount ? `<span class="seo-old">${fa(villa.price)} تومان</span>` : ""}
        <div class="seo-price">${fa(perNight)} تومان <small style="font-size:13px;color:#666;font-weight:400">/ شب</small></div>
      </div>
      <p class="seo-note">ظرفیت ${fa(villa.capacity)} نفر · حداقل اقامت ${villa.instantBooking ? "۱" : "۲"} شب</p>
      <a class="seo-btn" href="/villa/${esc(villa.id)}">مشاهده و رزرو در ویلاجور</a>
      <p class="seo-note">قیمت شفاف · پشتیبانی هر روز · ضمانت تحویل</p>
    </aside>
  </div>
</div>`;
}

function buildHead(villa) {
  const url = `${SITE}/villa/${villa.id}`;
  const title = `${villa.name} | اجاره ${villa.type} در ${villa.city} - ویلاجور`;
  const description = `${villa.description.slice(0, 150)}… ظرفیت ${villa.capacity} نفر، ${villa.bedrooms} اتاق خواب. رزرو آنلاین در ویلاجور.`;
  const image = abs(villa.images[0] ?? DEFAULT_IMAGE);

  const lodging = {
    "@context": "https://schema.org",
    "@type": "LodgingBusiness",
    name: villa.name,
    description: villa.description,
    url,
    image: villa.images.map(abs),
    priceRange: `${villa.price.toLocaleString("en-US")} IRR / شب`,
    address: {
      "@type": "PostalAddress",
      addressLocality: villa.city,
      addressRegion: villa.province,
      addressCountry: "IR",
    },
    geo: {
      "@type": "GeoCoordinates",
      latitude: villa.geo?.lat ?? 32.3806,
      longitude: villa.geo?.lng ?? 48.4058,
    },
    amenityFeature: villa.amenities.map((a) => ({
      "@type": "LocationFeatureSpecification",
      name: amenityLabel(a),
      value: true,
    })),
    numberOfRooms: villa.bedrooms,
    occupancy: { "@type": "QuantitativeValue", maxValue: villa.capacity },
  };

  const breadcrumb = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "صفحه اصلی", item: `${SITE}/` },
      {
        "@type": "ListItem",
        position: 2,
        name: `اجاره ویلا در ${villa.city}`,
        item: `${SITE}/search?city=${encodeURIComponent(villa.city)}`,
      },
      { "@type": "ListItem", position: 3, name: villa.name, item: url },
    ],
  };

  return `    <title>${esc(title)}</title>
    <meta data-rh="true" name="description" content="${esc(description)}" />
    <link data-rh="true" rel="canonical" href="${esc(url)}" />
    <meta data-rh="true" property="og:site_name" content="ویلاجور" />
    <meta data-rh="true" property="og:locale" content="fa_IR" />
    <meta data-rh="true" property="og:type" content="article" />
    <meta data-rh="true" property="og:title" content="${esc(title)}" />
    <meta data-rh="true" property="og:description" content="${esc(description)}" />
    <meta data-rh="true" property="og:url" content="${esc(url)}" />
    <meta data-rh="true" property="og:image" content="${esc(image)}" />
    <meta data-rh="true" name="twitter:card" content="summary_large_image" />
    <meta data-rh="true" name="twitter:title" content="${esc(title)}" />
    <meta data-rh="true" name="twitter:description" content="${esc(description)}" />
    <meta data-rh="true" name="twitter:image" content="${esc(image)}" />
    <script data-rh="true" type="application/ld+json">${json(lodging)}</script>
    <script data-rh="true" type="application/ld+json">${json(breadcrumb)}</script>
`;
}

function render(villa) {
  let html = template
    .replace(/<title>[\s\S]*?<\/title>/, "")
    .replace(/<meta\b[^>]*name="description"[^>]*>/gi, "")
    .replace(/<\/head>/, `${buildHead(villa)}\n  </head>`)
    .replace(/<div id="root"><\/div>/, `<div id="root">${villaHtml(villa)}</div>`);

  html = html.replace(
    /(<meta name="theme-color"[^>]*>)/,
    `$1\n    <style>${shellStyles}</style>`,
  );
  return html;
}

mkdirSync(resolve(dist, "seo"), { recursive: true });
const activeVillas = data.villas.filter((v) => (v.status ?? "active") === "active");
for (const villa of activeVillas) {
  writeFileSync(resolve(dist, `seo/villa-${villa.id}.html`), render(villa));
}
console.log("prerendered", activeVillas.length, "villa pages -> dist/seo/");
