import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const root = process.cwd();
const data = JSON.parse(readFileSync(resolve(root, "src/data/villas.json"), "utf8"));
const defaults = JSON.parse(readFileSync(resolve(root, "src/data/site-defaults.json"), "utf8"));
const base = (defaults?.settings?.baseUrl || "https://vilajour.ir").replace(/\/+$/, "");
const today = new Date().toISOString().slice(0, 10);

const esc = (s) =>
  String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const cityCounts = new Map();
for (const v of data.villas) {
  if ((v.status ?? "active") !== "active") continue;
  cityCounts.set(v.city, (cityCounts.get(v.city) ?? 0) + 1);
}

const entries = [];
const add = (path, changefreq = "monthly", priority = "0.5") =>
  entries.push({ loc: `${base}${path}`, changefreq, priority });

add("/", "daily", "1.0");
add("/search", "daily", "0.9");
for (const [city, count] of cityCounts) {
  add(`/search?city=${encodeURIComponent(city)}`, "weekly", count > 1 ? "0.8" : "0.7");
}
for (const villa of data.villas) {
  if ((villa.status ?? "active") !== "active") continue;
  add(`/villa/${villa.id}`, "weekly", "0.8");
}
// «نظرات من» صفحهٔ خصوصی و noindex است و نباید در سایت‌مپ بیاید.
for (const path of ["/host", "/app", "/about", "/faq", "/guide", "/guarantee", "/rules", "/privacy", "/magazine", "/support"]) {
  add(path, "monthly", path === "/host" ? "0.7" : "0.4");
}
for (const slug of ["kerman-paeiz", "shomal-memari", "kolbe-jangali"]) {
  add(`/magazine/${slug}`, "monthly", "0.5");
}

const xml =
  `<?xml version="1.0" encoding="UTF-8"?>\n` +
  `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
  entries
    .map(
      (e) =>
        `  <url>\n    <loc>${esc(e.loc)}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>${e.changefreq}</changefreq>\n    <priority>${e.priority}</priority>\n  </url>`,
    )
    .join("\n") +
  `\n</urlset>\n`;

writeFileSync(resolve(root, "public/sitemap.xml"), xml);
console.log("sitemap generated:", entries.length, "urls");
