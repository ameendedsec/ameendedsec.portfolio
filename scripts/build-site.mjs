import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { professionalProfile } from "./build-quicklook.mjs";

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
for (const { id } of readJSON("site/labs/index.json")) {
  assert.ok(Object.hasOwn(readJSON(`site/labs/${id}.json`), "objective"), `Missing objective for ${id}`);
}
for (const image of ["rahil-display.webp", "hoodie.webp", "portfolio-preview.jpg"]) {
  assert.ok(existsSync(join(root, "site/assets", image)), `Missing portfolio image: ${image}`);
}
for (const theme of themes) assert.ok(existsSync(join(root, "site", theme.image)), `Missing theme image: ${theme.slug}`);
for (const project of content.projects) {
  for (const shot of project.images) assert.ok(existsSync(join(root, "site", shot.file)), `Missing project image: ${shot.file}`);
}

for (const file of ["glimpse.js", "entry-hold.js", "intros/shared/common.js", ...readdirSync(join(root, "site")).filter((file) => file.endsWith(".js")).map((file) => `site/${file}`)]) {
  execFileSync(process.execPath, ["--check", join(root, file)], { stdio: "inherit" });
}

const target = join(root, "dist");
rmSync(target, { recursive: true, force: true });
mkdirSync(target);
for (const name of ["LICENSE", "index.html", "code-wall.html", "entry-hold.js", "favicon.svg", "glimpse.css", "glimpse.js", "github-snapshot.json", "themes.json", "wall.json", "wall.txt", "assets", "intros", "site"]) {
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
versionAsset("site/portrait.js", "assets/rahil-display.webp");
versionAsset("site/portrait.js", "assets/rahil.webp");
versionAsset("site/index.html", "assets/rahil-display.webp");
versionAsset("site/portrait.js", "assets/hoodie.webp");
versionAsset("site/index.html", "assets/hoodie.webp");
versionAsset("site/index.html", "assets/editor-loading.gif");
versionAsset("site/index.html", "assets/editor-loading-still.png");
for (const asset of ["rahil-display.webp", "hoodie.webp", "editor-loading.gif"]) {
  versionAsset("code-wall.html", "./site/assets/" + asset);
}
versionAsset("site/watch.js", "./worm.js");
versionAsset("glimpse.js", "./site/ascii-waves.js");
versionAsset("glimpse.js", "./intros/shared/common.js");
versionAsset("code-wall.html", "./intros/shared/frame.css");
versionAsset("site/index.html", "../intros/shared/frame.css");
versionAsset("site/wheel.js", "./wheel-art.js");
for (const module of ["portrait", "wheel", "watch", "circuit-background", "bar", "terminal", "system-state", "evidence", "entities", "lab"]) {
  versionAsset("site/editor.js", `./${module}.js`);
}
const editorPage = join(target, "site/index.html");
const themeThumbs = { ...content.themeThumbs };
for (const theme of themes) {
  const thumbnail = themeThumbs[theme.slug] || theme.image;
  if (thumbnail.endsWith(".svg")) {
    themeThumbs[theme.slug] = "data:image/svg+xml;base64," + readFileSync(join(root, "site", thumbnail)).toString("base64");
  }
}
const editorData = JSON.stringify([{ ...content, themeThumbs }, { themes }, readJSON("site/stack.json"), readJSON("site/months.json"), snapshot])
  .replaceAll("<", "\\u003c");
const editorTemplate = readFileSync(editorPage, "utf8");
assert.ok(editorTemplate.includes("<!-- EDITOR DATA -->"));
const editorSource = readFileSync(join(target, "site/editor.js"), "utf8");
const preloadImports = new Set(Array.from(
  editorSource.matchAll(/^import .+ from "(\.\/[a-z-]+\.js(?:\?v=[a-f0-9]+)?)";$/gm),
  ([, url]) => url
));
const editorPreloads = Array.from(preloadImports, (url) => `<link rel="modulepreload" href="${url}">`).join("\n");
writeFileSync(editorPage, editorTemplate
  .replace("<!-- EDITOR PRELOADS -->", () => editorPreloads)
  .replace("<!-- EDITOR DATA -->", () => editorData));
versionAsset("site/editor.js", "content.json");
versionAsset("site/editor.js", "assets/themes-card.webp");
versionAsset("site/index.html", "editor.css");
versionAsset("site/index.html", "editor.js");
versionAsset("site/index.html", "lab.css");
versionAsset("site/index.html", "boot.css");
versionAsset("site/index.html", "boot.js");
versionAsset("code-wall.html", "./site/assets/boot-animation.mp4");
versionAsset("glimpse.js", "./entry-hold.js");
versionAsset("code-wall.html", "./site/boot.css");
versionAsset("code-wall.html", "./site/boot.js");
versionAsset("code-wall.html", "glimpse.css");
versionAsset("code-wall.html", "glimpse.js");

const photos = (config.certifications ?? []).filter((item) => !item.review && item.photo).map((item) => item.photo);
for (const photo of photos) {
  assert.ok(Number.isInteger(photo.width) && photo.width > 0 && Number.isInteger(photo.height) && photo.height > 0,
    `Missing dimensions for ${photo.file}`);
  for (const path of [photo.file, photo.thumbnail]) {
    assert.match(path, /^certificates\/[a-z0-9-]+\.webp$/);
    assert.ok(existsSync(join(root, "site/recruiter", path)), `Missing certificate asset ${path}`);
  }
}
const quicklookFile = join(target, "site/recruiter/index.html");
const quicklookTemplate = readFileSync(quicklookFile, "utf8");
writeFileSync(quicklookFile, quicklookTemplate.replace("<!-- PROFESSIONAL PROFILE -->", () => professionalProfile(config, content)));
versionAsset("site/recruiter/quicklook.css", "../../assets/fonts/archivo-quicklook.woff");
versionAsset("site/recruiter/index.html", "quicklook.css");
versionAsset("site/recruiter/index.html", "portrait.webp");
for (const asset of new Set(photos.flatMap((photo) => [photo.file, photo.thumbnail]))) {
  versionAsset("site/recruiter/index.html", asset);
}
versionAsset("site/recruiter/index.html", "../boot.css");
versionAsset("site/recruiter/index.html", "../boot.js");

writeFileSync(join(target, ".nojekyll"), "");
console.log("Static portfolio packaged in dist/");
