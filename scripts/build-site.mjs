import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const readJSON = (file) => JSON.parse(readFileSync(join(root, file), "utf8"));
const config = readJSON("portfolio.config.json");
const snapshot = readJSON("github-snapshot.json");
const content = readJSON("site/content.json");
const themes = readJSON("themes.json").themes;
const wall = readJSON("wall.json");

assert.equal(snapshot.account, config.identity.github);
assert.equal(content.owner, config.identity.github);
assert.equal(content.projects.length, config.projects.length);
for (const key of ["achievements", "certifications", "skills"]) {
  assert.deepEqual(content[key] ?? [], (config[key] ?? []).filter((item) => !item.review), `Refresh ${key} with node scripts/build-data.mjs`);
}
assert.ok(themes.length > 0);
assert.deepEqual(themes.map((theme) => theme.name), content.palettes.map((theme) => theme.name));
assert.deepEqual(themes.map((theme) => theme.slug), wall.themes.map((theme) => theme.name));
assert.ok(wall.files.length > 0);
assert.ok(existsSync(join(root, "site/assets/boot-animation.mp4")), "Missing boot video");
for (const image of ["rahil.webp", "hoodie.webp", "portfolio-preview.jpg"]) {
  assert.ok(existsSync(join(root, "site/assets", image)), `Missing portfolio image: ${image}`);
}
for (const theme of themes) assert.ok(existsSync(join(root, "site", theme.image)), `Missing theme image: ${theme.slug}`);
for (const project of content.projects) {
  for (const shot of project.images) assert.ok(existsSync(join(root, "site", shot.file)), `Missing project image: ${shot.file}`);
}

for (const file of ["glimpse.js", "intros/shared/common.js", ...readdirSync(join(root, "site")).filter((file) => file.endsWith(".js")).map((file) => `site/${file}`)]) {
  execFileSync(process.execPath, ["--check", join(root, file)], { stdio: "inherit" });
}

const target = join(root, "dist");
rmSync(target, { recursive: true, force: true });
mkdirSync(target);
for (const name of ["LICENSE", "index.html", "code-wall.html", "favicon.svg", "glimpse.css", "glimpse.js", "github-snapshot.json", "themes.json", "wall.json", "wall.txt", "assets", "intros", "site"]) {
  cpSync(join(root, name), join(target, name), { recursive: true });
}

// Version dependencies first so their hashes reach the entry points.
function versionAsset(file, asset) {
  const path = join(target, file);
  const source = readFileSync(path, "utf8");
  const ref = `"${asset}"`;
  assert.ok(source.includes(ref), `Missing ${asset} in ${file}`);
  const bytes = readFileSync(join(dirname(path), asset));
  const hash = createHash("sha256").update(bytes).digest("hex").slice(0, 12);
  writeFileSync(path, source.replaceAll(ref, `"${asset}?v=${hash}"`));
}
versionAsset("site/portrait.js", "assets/rahil.webp");
versionAsset("site/wheel.js", "./wheel-art.js");
versionAsset("site/editor.js", "./portrait.js");
versionAsset("site/editor.js", "./wheel.js");
versionAsset("site/editor.js", "content.json");
versionAsset("site/index.html", "editor.css");
versionAsset("site/index.html", "editor.js");
versionAsset("code-wall.html", "glimpse.js");

writeFileSync(join(target, ".nojekyll"), "");
console.log("Static portfolio packaged in dist/");
