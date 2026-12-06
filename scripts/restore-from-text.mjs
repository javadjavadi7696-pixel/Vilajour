#!/usr/bin/env node
/**
 * بازگردانی پروژه از بستهٔ متنی ساخته‌شده با scripts/build-text-bundle.mjs
 * استفاده: node restore-from-text.mjs <bundle.txt> [پوشهٔ خروجی]
 */
import fs from "node:fs";
import path from "node:path";

const [, , input = "vilajour-complete.txt", outDir = "restored"] = process.argv;
const raw = fs.readFileSync(input, "utf8");

const HEAD = /^<<<VJ-(FILE|B64):(.+?):(\d+)(?::([^>]+))?>>>\n/;
let i = 0;
let textCount = 0;
let binCount = 0;

while (i < raw.length) {
  const nl = raw.indexOf("\n", i);
  if (nl === -1) break;
  const line = raw.slice(i, nl + 1);
  const m = HEAD.exec(line);
  if (!m) { i = nl + 1; continue; }
  const [, kind, file, lenRaw] = m;
  const start = i + line.length;
  const len = Number(lenRaw);
  const payload = raw.slice(start, start + len);
  const target = path.join(outDir, file);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  if (kind === "B64") {
    fs.writeFileSync(target, Buffer.from(payload, "base64"));
    binCount++;
  } else {
    fs.writeFileSync(target, payload, "utf8");
    textCount++;
  }
  i = start + len + "<<<VJ-END>>>\n".length;
}

console.log(`restored ${textCount} text files and ${binCount} binary files into ${outDir}`);
