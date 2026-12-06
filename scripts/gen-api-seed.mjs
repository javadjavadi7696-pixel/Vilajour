import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const root = process.cwd();
const villas = JSON.parse(readFileSync(resolve(root, "src/data/villas.json"), "utf8"));
const defaults = JSON.parse(readFileSync(resolve(root, "src/data/site-defaults.json"), "utf8"));

const seed = {
  ...villas,
  texts: defaults.texts,
  settings: defaults.settings,
  updatedAt: new Date().toISOString(),
};

const dir = resolve(root, "public/api/data");
mkdirSync(dir, { recursive: true });
writeFileSync(resolve(dir, "seed.json"), JSON.stringify(seed, null, 2));
console.log("api seed generated:", villas.villas.length, "villas");
