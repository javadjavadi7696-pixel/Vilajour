import { execFileSync } from "node:child_process";
import { readdirSync } from "node:fs";

// بررسی نحوی همهٔ فایل‌های PHP بک‌اند پیش از انتشار.
const php = process.env.PHP_BIN || "php";
const files = readdirSync("public/api")
  .filter((name) => name.endsWith(".php"))
  .map((name) => `public/api/${name}`);

for (const file of files) {
  execFileSync(php, ["-l", file], { stdio: "inherit" });
}
console.log(`php -l: ${files.length} files OK`);
