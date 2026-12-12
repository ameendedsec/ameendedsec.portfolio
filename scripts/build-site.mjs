import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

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
assert.equal(themes.length, 8);
assert.ok(wall.files.length > 0);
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
mkdirSync(join(target, "entry", "licenses"), { recursive: true });
cpSync(join(root, "entry", "assets"), join(target, "entry", "assets"), { recursive: true });
cpSync(join(root, "entry", "entry.css"), join(target, "entry", "entry.css"));
cpSync(join(root, "node_modules", "three", "LICENSE"), join(target, "entry", "licenses", "three.txt"));
writeFileSync(join(target, "entry", "licenses", "gsap.txt"),
  "GSAP © 2008–2025 GreenSock. Subject to the standard license at https://gsap.com/standard-license.\n");
await build({
  absWorkingDir: root,
  entryPoints: ["entry/main.js"],
  outdir: join(target, "entry"),
  chunkNames: "chunks/[name]-[hash]",
  bundle: true,
  minify: true,
  splitting: true,
  format: "esm",
  target: "es2022",
  logLevel: "info"
});
writeFileSync(join(target, ".nojekyll"), "");
console.log("Static portfolio packaged in dist/");
