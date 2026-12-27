// Run by .github/workflows/pages.yml on the existing main branch.
import { readFileSync, existsSync, readdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
const text = (name) => readFileSync(name, "utf8");
const check = (name) =>
  assert(existsSync(name), `Missing public asset: ${name}`);
const config = text("config.js");
const publicSeed = JSON.parse(
  text("scripts/seed.js")
    .replace(/^[^=]+=/, "")
    .trim()
    .replace(/;$/, ""),
);
assert(
  publicSeed.every((x) => x.visibility !== "draft" && x.type !== "capsule"),
  "Private record in static seed",
);
assert.equal(new Set(publicSeed.map((x) => x.id)).size, publicSeed.length);
for (const file of [
  "config.js",
  "service-worker.js",
  ...readdirSync("scripts")
    .filter((f) => f.endsWith(".js"))
    .map((f) => "scripts/" + f),
])
  execFileSync(process.execPath, ["--check", file]);
for (const ref of text("index.html").matchAll(
  /(?:href|src)="((?!https?:|#|data:)[^"]+)"/g,
))
  check(ref[1]);
for (const icon of JSON.parse(text("manifest.json")).icons) check(icon.src);
for (const file of readdirSync("styles").filter((n) => n.endsWith(".css")))
  for (const m of text("styles/" + file).matchAll(
    /url\(\s*['"]?(\.\.\/assets\/[^'"\s)]+)/g,
  ))
    check("styles/" + m[1]);
for (const x of publicSeed) {
  if (x.type === "music" && config.includes("BUNDLED_AUDIO = false")) continue;
  for (const key of ["src", "thumb", "large"]) if (x[key]) check(x[key]);
  if (x.art) check("assets/art/" + x.art + ".webp");
}
for (const ref of text("service-worker.js").matchAll(
  /['"]\.\/(assets\/[^'"]+)['"]/g,
))
  check(ref[1]);
console.log(
  "Fulgor Pages verified: JS, manifest, " +
    publicSeed.length +
    " public records, covers, photos and audio",
);
