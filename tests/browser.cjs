const assert = require("node:assert/strict");
const fs = require("node:fs");
const { chromium } = require("playwright");

const url = process.env.PORTFOLIO_URL ?? "http://127.0.0.1:3000/ameendedsec.portfolio/";
const output = "test-results";
const launch = (args = []) => chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox", "--enable-unsafe-swiftshader", ...args]
});
const viewport = { width: 1440, height: 900 };
const fail = (error) => { console.error(error); process.exitCode = 1; };

async function clickMode(page, mode) {
  await page.getByRole("button", { name: `Switch to ${mode} mode` }).click();
  await page.locator(`body[data-mode="${mode}"]`).waitFor();
}

async function openApp(page, name) {
  await page.getByRole("button", { name: "Open phone", exact: true }).click();
  await page.locator("#phone").getByRole("button", { name, exact: true }).click();
}

async function checkCube(page) {
  await page.locator("#cube-navigator").scrollIntoViewIfNeeded();
  const cube = page.locator("#cubeCanvas");
  const reset = page.locator("#cubeReset");
  await reset.waitFor();
  await page.waitForFunction(() => document.getElementById("cubeCanvas").width > 300);
  const views = [
    [null, 0, "about"], ["ArrowLeft", 12, "projects"], ["ArrowLeft", 5, "expertise"],
    ["ArrowRight", 10, "lab"], ["ArrowDown", 8, "journey"], ["ArrowUp", 6, "contact"]
  ];
  for (const [key, turns, hash] of views) {
    await reset.click();
    await cube.focus();
    for (let turn = 0; turn < turns; turn++) await cube.press(key);
    await cube.press("Enter");
    await page.waitForURL(`**/#${hash}`);
  }
  await reset.click();
  await cube.scrollIntoViewIfNeeded();
  const bounds = await cube.boundingBox();
  await page.mouse.move(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
  await page.mouse.down();
  await page.mouse.move(bounds.x + bounds.width / 2 + 60, bounds.y + bounds.height / 2 - 10, { steps: 5 });
  await page.mouse.up();
  assert.ok(page.url().endsWith("#contact"), "dragging does not trigger navigation");
}

async function checkPuzzles(page) {
  const { layouts, rotate } = await import("../src/puzzle-model.js");
  await page.locator("#puzzles").scrollIntoViewIfNeeded();
  for (const [index, layout] of layouts.entries()) {
    await page.locator("#puzzle-select").selectOption(String(index));
    await page.locator("#puzzle-hint").click();
    assert.match(await page.locator("#puzzle-status").textContent(), /Try adjusting row/);
    let moves = 0;
    for (const tile of layout.path.slice(1, -1)) {
      const turns = [0, 1, 2, 3].find((count) => rotate(layout.initial[tile], count) === layout.solution[tile]);
      for (let turn = 0; turn < turns; turn++) {
        await page.locator(`[data-tile="${tile}"]`).click();
        moves++;
      }
    }
    assert.match(await page.locator("#puzzle-status").textContent(), new RegExp(`connected in ${moves} moves`));
    await page.locator("#puzzle-reward").click();
    assert.match(await page.locator("#dossier-title").textContent(), /Cut the noise/i);
    await page.keyboard.press("Escape");
    await page.locator("#puzzle-reset").click();
    assert.equal(await page.locator("#puzzle-board").getAttribute("data-solved"), "false");
  }
}

async function checkDesktop(browser) {
  const context = await browser.newContext({ viewport, reducedMotion: "reduce", permissions: ["clipboard-read", "clipboard-write"] });
  await context.addInitScript(() => {
    const AudioEngine = window.AudioContext;
    window.audioInstances = 0;
    window.AudioContext = class extends AudioEngine {
      constructor() {
        super();
        window.audioInstances++;
      }
    };
  });
  const errors = [];
  const page = await context.newPage();
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("response", (response) => { if (response.status() >= 400 && response.url().startsWith(url)) errors.push(response.url()); });
  await page.goto(url, { waitUntil: "networkidle" });
  await page.locator(".depth-ready").waitFor();
  await page.screenshot({ path: `${output}/desktop.png` });

  // Motion is enabled temporarily to confirm that the depth-displaced portrait responds.
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const portrait = page.locator(".portrait-panel");
  const bounds = await portrait.boundingBox();
  await page.mouse.move(bounds.x + 28, bounds.y + bounds.height / 2);
  const left = await portrait.screenshot();
  await page.mouse.move(bounds.x + bounds.width - 28, bounds.y + bounds.height / 2);
  const right = await portrait.screenshot();
  assert.notDeepEqual(left, right);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.getByRole("button", { name: "View profile" }).click();
  assert.match(await page.locator("#dossier-body").textContent(), /REVA University/);
  await page.keyboard.press("Escape");

  await page.getByRole("link", { name: "Enter the underground" }).click();
  const stage = page.locator('#world-screen[data-renderer="webgl"]');
  await stage.waitFor();
  await page.locator("#object-controls").getByRole("button", { name: "Router", exact: true }).click();
  assert.match(await page.locator("#profiler-description").textContent(), /tiles/);
  await page.locator("#profiler-close").click();
  const canvas = await stage.boundingBox();
  await page.mouse.click(canvas.x + canvas.width * .628, canvas.y + canvas.height * .564);
  assert.ok(await page.locator("#profiler").isVisible(), "canvas raycast opens a contextual profiler");
  assert.match(await page.locator("#profiler-name").textContent(), /network router/i);

  await page.keyboard.press("v");
  assert.equal(await page.locator("#scan-toggle").getAttribute("aria-pressed"), "true");
  await page.locator('[data-marker="router"]:not([hidden])').waitFor();
  await page.locator(".world-shell").screenshot({ path: `${output}/rooftop.png` });
  for (const feed of ["portrait", "workstation", "network", "overview", "main"]) {
    await page.locator(`#feed-controls [data-feed="${feed}"]`).click();
    await page.locator(`#world-screen[data-camera="${feed}"]`).waitFor();
  }

  await openApp(page, "Cameras");
  await page.locator('#phone [data-feed="overview"]').click();
  await page.locator('#world-screen[data-camera="overview"]').waitFor();
  await openApp(page, "NetHack");
  await page.locator("#phone-scan").click();
  assert.equal(await page.locator("#scan-toggle").getAttribute("aria-pressed"), "false");
  await page.locator("#phone-back").click();
  assert.equal(await page.locator("#phone .phone-app").count(), 9);
  await page.keyboard.press("Escape");
  for (const [app, button, hash] of [
    ["Profile", "Open profile", "about"], ["Network", "Open network map", "network"],
    ["Terminal", "Open terminal", "lab"], ["Archive", "Open archive", "archive"], ["Contact", "Open contact", "contact"]
  ]) {
    await openApp(page, app);
    await page.locator("#phone").getByRole("button", { name: button, exact: true }).click();
    await page.waitForURL(`**/#${hash}`);
  }
  await openApp(page, "Operations");
  await page.locator("#phone").getByRole("button", { name: "ChainShield AI 2.0" }).click();
  assert.match(await page.locator("#dossier-title").textContent(), /ChainShield/);
  await page.locator('[data-layer="2"]').click();
  assert.match(await page.locator(".architecture-detail").textContent(), /six deterministic/);
  await page.keyboard.press("Escape");

  assert.equal(await page.evaluate(() => window.audioInstances), 0);
  await openApp(page, "Settings");
  assert.equal(await page.locator("#sound-select").isChecked(), false);
  await page.locator("#quality-select").selectOption("low");
  await page.locator("#motion-select").check();
  await page.locator("#sound-select").check();
  assert.equal(await page.evaluate(() => window.audioInstances), 1);
  await page.locator("#sound-select").uncheck();
  await page.keyboard.press("Escape");

  await page.locator('[data-dossier="karnataka"]').click();
  assert.match(await page.locator("#dossier-body").textContent(), /image lightbox/);
  await page.keyboard.press("Escape");
  await page.locator('[data-dossier="calculator"]').click();
  assert.match(await page.locator("#dossier-body").textContent(), /whole-number score/);
  assert.ok(await page.getByRole("link", { name: "View source on GitHub" }).isVisible());
  await page.keyboard.press("Escape");

  await page.locator("#topology").getByRole("button", { name: "Linux", exact: true }).click();
  assert.match(await page.locator("#network-detail").textContent(), /command line/);
  await page.keyboard.press("Control+k");
  await page.locator("#palette-filter").fill("terminal");
  await page.locator("#palette-filter").press("Enter");
  const input = page.locator("#terminal-input");
  assert.equal(await input.evaluate((element) => document.activeElement === element), true);
  for (const [command, result] of [
    ["help", /certifications/], ["whoami", /Rahil Ameen S/], ["education", /REVA University/],
    ["github", /github.com\/ameendedsec/], ["nethack", /NetHack enabled/],
    ["camera bogus", /Unknown camera/], ["dedsec", /Cut the noise/], ["x", /Unknown command/]
  ]) {
    await input.fill(command);
    await input.press("Enter");
    assert.match(await page.locator("#terminal-output > p").last().textContent(), result);
  }
  await input.press("ArrowUp");
  assert.equal(await input.inputValue(), "x");
  await input.fill("camera main");
  await input.press("Enter");
  await page.locator('#world-screen[data-camera="main"]').waitFor();
  await input.fill("clear");
  await input.press("Enter");
  assert.equal(await page.locator("#terminal-output").textContent(), "");

  await checkPuzzles(page);
  await checkCube(page);
  await page.getByRole("button", { name: "Copy profile link" }).click();
  assert.equal(await page.evaluate(() => navigator.clipboard.readText()), "https://www.linkedin.com/in/rahil-ameen-s78664");
  await clickMode(page, "professional");
  assert.equal(await page.locator("#underground").isHidden(), true);
  await page.reload();
  await page.locator('body[data-mode="professional"]').waitFor();
  await page.getByRole("link", { name: "Back to top" }).click();
  await page.screenshot({ path: `${output}/professional.png` });
  await clickMode(page, "immersive");

  for (const [width, height] of [[1920,1080], [1440,900], [1366,768], [1024,768], [768,1024], [390,844], [375,812], [320,780]]) {
    await page.setViewportSize({ width, height });
    await page.evaluate(() => new Promise(requestAnimationFrame));
    const measured = await page.evaluate(() => document.documentElement.scrollWidth);
    assert.equal(measured, width, `overflow at ${width}x${height}`);
  }
  assert.deepEqual(errors, []);
  await context.close();
}

async function checkMobile(browser) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, reducedMotion: "reduce" });
  await page.goto(url, { waitUntil: "networkidle" });
  await page.locator(".depth-ready").waitFor();
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390);
  await page.screenshot({ path: `${output}/mobile.png` });
  const menu = page.getByRole("button", { name: "Menu" });
  await menu.tap();
  assert.equal(await menu.getAttribute("aria-expanded"), "true");
  await page.getByRole("navigation").getByRole("link", { name: "Lab" }).tap();
  await page.waitForURL("**/#lab");
  assert.equal(await menu.getAttribute("aria-expanded"), "false");
  const cube = page.locator("#cubeCanvas");
  await cube.scrollIntoViewIfNeeded();
  await page.waitForFunction(() => document.getElementById("cubeCanvas").width > 300);
  const bounds = await cube.boundingBox();
  const before = await cube.screenshot();
  const cdp = await page.context().newCDPSession(page);
  const x = Math.round(bounds.x + bounds.width / 2);
  const y = Math.round(bounds.y + bounds.height / 2);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
  await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: x + 45, y: y + 18 }] });
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  assert.notDeepEqual(await cube.screenshot(), before, "touch drag rotates the cube");
  assert.ok(page.url().endsWith("#lab"));
  await page.close();
}

async function checkFallback() {
  const browser = await launch(["--disable-webgl"]);
  try {
    const page = await browser.newPage({ viewport, reducedMotion: "reduce" });
    await page.goto(`${url}#underground`);
    await page.locator('#world-screen[data-renderer="fallback"]').waitFor();
    await page.locator("#object-controls").getByRole("button", { name: "Cyber cube" }).click();
    await page.getByRole("button", { name: "Open the cube" }).click();
    await page.locator("#cubeFallback").waitFor();
    await page.locator("#cubeChips").getByRole("link", { name: "Projects" }).click();
    await page.waitForURL("**/#projects");
    assert.equal(await page.locator(".project").count(), 3);
    await clickMode(page, "professional");
    await page.getByRole("link", { name: "View projects" }).click();
    assert.ok(await page.getByRole("heading", { name: /selected work/i }).isVisible());
  } finally {
    await browser.close();
  }
}

(async () => {
  fs.mkdirSync(output, { recursive: true });
  const browser = await launch();
  try {
    await checkDesktop(browser);
    await checkMobile(browser);
  } finally {
    await browser.close();
  }
  await checkFallback();
  console.log("Desktop, mobile, WebGL, WebGL fallback, and portfolio interaction checks passed.");
})().catch(fail);
