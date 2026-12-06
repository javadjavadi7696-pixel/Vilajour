import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";
import os from "node:os";
import { fileURLToPath } from "node:url";

/**
 * ساخت نسخه‌های WebP/AVIF تصاویر ثابت با GD PHP.
 * اگر PHP روی ماشین بیلد نباشد، فقط هشدار می‌دهد؛ سایت با JPG کار می‌کند.
 */
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const candidates = [
  process.env.PHP_BIN,
  path.join(os.homedir(), "phpbin", "php"),
  "php",
  "php8.3",
  "php8.2",
  "php8.1",
].filter(Boolean);

const php = candidates.find((bin) => {
  try {
    if (bin.includes(path.sep) && !existsSync(bin)) return false;
    const check = spawnSync(bin, ["-r", "echo PHP_VERSION;"], { encoding: "utf8", timeout: 10000 });
    return check.status === 0 && Boolean(check.stdout?.trim());
  } catch {
    return false;
  }
});

if (!php) {
  console.warn("[images] PHP پیدا نشد؛ WebP/AVIF ساخته نشد و JPG اصلی استفاده می‌شود.");
  process.exit(0);
}

const result = spawnSync(php, [path.join(root, "scripts", "gen-images.php"), root], {
  stdio: "inherit",
  timeout: 180000,
});
if (result.status !== 0) {
  console.warn("[images] ساخت نسخه‌های تصویر ناموفق بود؛ بیلد ادامه می‌دهد.");
}
