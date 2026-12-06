#!/usr/bin/env node
/**
 * ساخت «سورس کامل» به صورت یک فایل متنی.
 * کدها عیناً (با طول مشخص) و تصاویر/فونت‌ها به base64 درج می‌شوند.
 * همراه بسته، اسکریپت بازگردانی هم داخلش قرار می‌گیرد.
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const OUT = process.argv[2] || "artifacts/vilajour-complete.txt";
const SKIP_DIRS = new Set(["node_modules", ".git", "dist", "artifacts", ".tmp", ".logs", "previews"]);
const SKIP_PATHS = [/^public\/seo\//, /\.zip$/i, /^vilajour-.*\.zip$/i];
const TEXT_EXT = new Set([
  ".ts", ".tsx", ".js", ".mjs", ".php", ".css", ".html", ".json", ".md", ".txt",
  ".webmanifest", ".xml", ".svg", ".ini", ".htaccess", ".map",
]);
const MIME = {
  ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp",
  ".avif": "image/avif", ".gif": "image/gif", ".ico": "image/x-icon",
  ".woff2": "font/woff2", ".woff": "font/woff", ".ttf": "font/ttf",
};

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const abs = path.join(dir, entry.name);
    const rel = path.relative(ROOT, abs).split(path.sep).join("/");
    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name) || SKIP_PATHS.some((r) => r.test(rel + "/"))) continue;
      walk(abs, out);
    } else if (!SKIP_PATHS.some((r) => r.test(rel))) {
      out.push(rel);
    }
  }
  return out;
}

const files = walk(ROOT).sort();
const textFiles = files.filter((f) => TEXT_EXT.has(path.extname(f).toLowerCase()) || path.basename(f).startsWith(".htaccess"));
const binFiles = files.filter((f) => !textFiles.includes(f));

const header = `# ویلاجور — سورس کامل به صورت متن
#
# همهٔ فایل‌های پروژه: کدها عیناً و تصاویر/فونت‌ها به base64.
# بازگردانی (Node.js 18+):
#   node restore-from-text.mjs vilajour-complete.txt ./vilajour-restored
# اسکریپت بازگردانی در انتهای همین فایل به صورت متن آمده است.
#
# خروجی بیلد و پوشه‌های موقت داخل بسته نیستند: dist, node_modules, previews, public/seo, *.zip
# تعداد فایل: ${files.length} (${textFiles.length} متنی + ${binFiles.length} باینری)
# تاریخ ساخت: ${new Date().toISOString()}
`;

const chunks = [];
for (const file of textFiles) {
  const content = fs.readFileSync(path.join(ROOT, file), "utf8");
  chunks.push({ name: file, piece: `\n<<<VJ-FILE:${file}:${content.length}>>>\n${content}<<<VJ-END>>>\n` });
}
for (const file of binFiles) {
  const ext = path.extname(file).toLowerCase();
  const b64 = fs.readFileSync(path.join(ROOT, file)).toString("base64");
  chunks.push({ name: file, piece: `\n<<<VJ-B64:${file}:${b64.length}:${MIME[ext] || "application/octet-stream"}>>>\n${b64}<<<VJ-END>>>\n` });
}
const restore = fs.readFileSync(path.join(ROOT, "scripts/restore-from-text.mjs"), "utf8");
chunks.push({ name: "restore-from-text.mjs", piece: `\n<<<VJ-FILE:restore-from-text.mjs:${restore.length}>>>\n${restore}<<<VJ-END>>>\n` });

// --split=<MB> : تقسیم به بخش‌های هم‌اندازه (برای سقف حجم آپلود)
const splitArg = process.argv.find((a) => a.startsWith("--split="));
const maxBytes = splitArg ? Number(splitArg.split("=")[1]) * 1048576 : 0;

fs.mkdirSync(path.dirname(OUT), { recursive: true });
if (!maxBytes) {
  const bundle = header + chunks.map((c) => c.piece).join("");
  fs.writeFileSync(OUT, bundle);
  console.log(`wrote ${OUT}: ${(Buffer.byteLength(bundle) / 1048576).toFixed(2)} MB, ${files.length} files (${textFiles.length} text, ${binFiles.length} binary)`);
} else {
  const parts = [];
  let current = header;
  for (const { name, piece } of chunks) {
    if (Buffer.byteLength(current) + Buffer.byteLength(piece) > maxBytes && current !== header) {
      parts.push(current);
      current = `# ویلاجور — سورس کامل (ادامهٔ بخش ${parts.length + 1})\n# این بخش را بعد از بخش قبلی بچسبانید و از بخش ۱ بازگردانی کنید.\n`;
    }
    if (Buffer.byteLength(piece) > maxBytes) {
      throw new Error(`فایل ${name} به‌تنهایی بزرگ‌تر از سقف بخش است.`);
    }
    current += piece;
  }
  parts.push(current);
  const base = OUT.replace(/\.txt$/, "");
  parts.forEach((p, i) => {
    const name = `${base}-${i + 1}.txt`;
    fs.writeFileSync(name, p);
    console.log(`wrote ${name}: ${(Buffer.byteLength(p) / 1048576).toFixed(2)} MB`);
  });
  console.log(`split into ${parts.length} parts, ${files.length} files total`);
}
