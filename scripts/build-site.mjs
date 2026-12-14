import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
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
  assert.deepEqual(content[key] ?? [], config[key] ?? [], `Refresh ${key} with node scripts/build-data.mjs`);
}
assert.ok(themes.length > 0);
assert.deepEqual(themes.map((theme) => theme.name), content.palettes.map((theme) => theme.name));
assert.deepEqual(themes.map((theme) => theme.slug), wall.themes.map((theme) => theme.name));
assert.ok(wall.files.length > 0);
assert.ok(existsSync(join(root, "site/assets/boot-animation.mp4")), "Missing boot video");
for (const image of ["rahil.png", "hoodie.webp"]) {
  assert.ok(existsSync(join(root, "site/assets", image)), `Missing portrait layer: ${image}`);
}
assert.ok(existsSync(join(root, "site/assets/letterprint.png")), "Missing portrait title texture");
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

// Version the portrait dependencies first so their hashes reach the editor
// entry points. This keeps a cached script and a newer stylesheet in sync.
function versionAsset(file, asset) {
  const path = join(target, "site", file);
  const source = readFileSync(path, "utf8");
  const ref = `"${asset}"`;
  assert.ok(source.includes(ref), `Missing ${asset} in ${file}`);
  const bytes = readFileSync(join(target, "site", asset));
  const hash = createHash("sha256").update(bytes).digest("hex").slice(0, 12);
  writeFileSync(path, source.replaceAll(ref, `"${asset}?v=${hash}"`));
}
versionAsset("editor.css", "assets/letterprint.png");
versionAsset("editor.js", "./portrait.js");
versionAsset("index.html", "editor.css");
versionAsset("index.html", "editor.js");

writeFileSync(join(target, ".nojekyll"), "");
console.log("Static portfolio packaged in dist/");
