import { expect, test } from "@playwright/test";

const editor = "/site/?from-wall=1";
const quicklook = "/site/recruiter/";

async function command(page, value) {
  await page.keyboard.press(":");
  await page.keyboard.type(value);
  await page.keyboard.press("Enter");
}

test("Skip, Escape, media failure, and replay leave the old intro usable", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  const skip = page.getByRole("button", { name: "Skip" });
  await expect(page.locator('a[href*="recruiter"]')).toHaveCount(0);
  await expect(skip).toHaveCSS("width", "48px");
  await expect(skip.locator("svg")).toBeVisible();
  await expect(skip.locator("span")).toHaveCSS("opacity", "0");
  await skip.hover();
  await expect(skip.locator("span")).toHaveCSS("opacity", "1");
  await page.mouse.move(50, 50);
  await expect(skip).toHaveCSS("width", "48px");
  await page.keyboard.press("Tab");
  await expect(skip).toBeFocused();
  await expect(skip.locator("span")).toHaveCSS("opacity", "1");
  await page.keyboard.press("Enter");
  const entry = page.getByRole("link", { name: /Hold Enter to open/ });
  await expect(entry).toBeFocused();
  await page.keyboard.down("Enter");
  await expect(page.locator(".dive")).toBeVisible();
  await expect(page).toHaveURL(/\/site\//);
  await page.keyboard.up("Enter");
  await expect(page.locator(".portrait.is-ready")).toBeVisible({ timeout: 10_000 });

  await expect(page.getByRole("button", { name: "Replay intro" })).toHaveCount(0);
  await expect(page.locator(".circuit-background")).toBeVisible();
  await command(page, "intro");
  await expect(page.locator(".boot-intro")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator(".boot-intro")).toBeHidden();
  await expect(entry).toBeFocused();

  await page.route("**/boot-animation.mp4?*", (route) => route.abort());
  await page.reload();
  await expect(entry).toBeFocused();
  await expect(page.locator(".boot-intro")).toBeHidden();
});

test("a tap or early key release leaves the code wall open", async ({ page }) => {
  await page.goto("/");
  const entry = page.getByRole("link", { name: /Hold Enter to open/ });
  await entry.click();
  await expect(page.locator(".boot-intro")).toBeHidden();
  await expect(page).toHaveURL(/code-wall\.html/);
  await page.keyboard.down("Enter");
  await expect(entry).toHaveAttribute("data-holding", "");
  await page.keyboard.up("Enter");
  await expect(entry).not.toHaveAttribute("data-holding", "");
  await page.keyboard.down("Enter");
  await expect(page.locator(".portrait.is-ready")).toBeVisible();
  await page.keyboard.up("Enter");
});

test("Professional Mode plays its portrait intro and opens from all previous routes", async ({ page }) => {
  await page.goto(editor);
  await expect(page.locator(".portrait.is-ready")).toBeVisible();
  await page.getByRole("link", { name: "Professional Mode", exact: true }).press("Enter");
  await expect(page).toHaveURL(new RegExp(quicklook + "$"));
  const intro = page.getByRole("dialog", { name: /Professional Mode/ });
  await expect(intro).toBeVisible();
  await expect(intro.locator("video")).toHaveCount(0);
  await expect(intro).toBeHidden();
  await expect(page.locator("main").getByRole("heading", { name: "Rahil Ameen S" })).toBeVisible();
  const contact = page.getByRole("navigation", { name: "Contact links" });
  await expect(contact.getByRole("link", { name: "LinkedIn" })).toHaveAttribute("href", "https://www.linkedin.com/in/rahil-ameen-s78664");
  await expect(contact.getByRole("link", { name: "GitHub", exact: true })).toHaveAttribute("href", "https://github.com/ameendedsec");
  await expect(page.getByRole("link", { name: /resume|résumé/i })).toHaveCount(0);
  await page.getByRole("link", { name: /Terminal Mode/ }).click();
  await expect(page).toHaveURL(/\/site\/#about$/);
  await expect(page.locator(".portrait.is-ready")).toBeVisible();
  await expect(page.locator(".boot-intro")).toHaveCount(0);
  await command(page, "professional");
  await expect(page).toHaveURL(new RegExp(quicklook + "$"));
  for (const url of ["/#recruiter", "/site/#recruiter", "/code-wall.html#recruiter"]) {
    await page.goto(url);
    await expect(page.locator("main").getByRole("heading", { name: "Rahil Ameen S" })).toBeVisible();
    await expect(page).toHaveURL(new RegExp(quicklook + "$"));
  }
});

test("evidence distinguishes source links from portfolio listings and EYE inspects artifacts", async ({ page }) => {
  await page.goto(editor + "#evidence");
  await expect(page.getByRole("heading", { name: "Evidence", exact: true })).toBeVisible();
  const registered = page.locator(".evidence-section").filter({ has: page.getByRole("heading", { name: "Linked evidence" }) });
  await expect(registered.getByRole("link", { name: "Project repository" })).toHaveAttribute("href", "https://github.com/ameendedsec/explorekarnataka");
  const credentials = page.locator(".evidence-entry").filter({ hasText: "Oracle Cloud Infrastructure" });
  await expect(credentials.getByRole("link")).toHaveCount(0);
  await command(page, "e explore-karnataka");
  const inspect = page.getByRole("button", { name: /Inspect evidence/ });
  await inspect.press("Enter");
  await expect(inspect).toHaveAttribute("aria-expanded", "true");
  await expect(page.getByRole("heading", { name: "Evidence register" })).toBeVisible();
  await expect(page.locator("[data-k=eye]")).toHaveText("inspecting");
  await page.getByRole("link", { name: "lab", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Investigation Lab" })).toBeVisible();
  await expect(page.locator("[data-k=eye]")).not.toHaveText("inspecting");
});

test("the single interactive portrait preserves the original photograph without WebGL", async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return type.includes("webgl") ? null : original.call(this, type, ...args);
    };
  });
  await page.goto(editor);
  const portrait = page.locator(".portrait.is-ready");
  await expect(portrait.locator("img")).toHaveAttribute("src", /assets\/rahil-display\.webp/);
  await expect(portrait).not.toHaveAttribute("data-contours-playing", "");
  await expect(portrait.getByRole("group", { name: "Portrait treatments" })).toHaveCount(0);
  await expect(portrait.getByRole("button", { name: /switch between photograph and hooded mask/ })).toBeEnabled();
  await expect(page.getByRole("button", { name: "Play portrait animation" })).toBeVisible();
});

test("WORM and GHOST are discoverable and the guide begins on request", async ({ page }) => {
  await page.goto(editor);
  await expect(page.locator(".portrait.is-ready")).toBeVisible();
  const worm = page.getByRole("button", { name: "worm", exact: true });
  const state = await worm.getAttribute("aria-pressed");
  await worm.press("Enter");
  await expect(worm).not.toHaveAttribute("aria-pressed", state);
  await command(page, "entities");
  await expect(page.getByRole("heading", { name: "System entities" })).toBeVisible();
  await expect(page.locator(".ghost-guide li")).toHaveCount(0);
  await page.getByRole("button", { name: /Replay editor guide/ }).press("Enter");
  await expect(page.locator(".ghost-guide li")).toHaveCount(3);
  await expect(page.getByText("Editor guide complete.")).toBeVisible();
  await command(page, "help");
  await expect(page.getByRole("heading", { name: "Editor help" })).toBeVisible();
});

test("three local cases solve and reset deterministically and unlock the note", async ({ page, baseURL }) => {
  const outbound = [];
  await page.route("**/*", (route) => {
    if (route.request().url().startsWith(baseURL)) return route.continue();
    outbound.push(route.request().url());
    return route.abort();
  });
  await page.goto(editor + "#lab");
  await expect(page.getByRole("heading", { name: "Investigation Lab" })).toBeVisible();
  await expect(page.getByText("0 of 3 cases complete.")).toBeVisible();
  await page.getByRole("link", { name: /Route Trace/ }).press("Enter");
  await page.getByRole("button", { name: "WORM hint", exact: true }).press("Enter");
  await expect(page.getByRole("status")).toContainText("WORM");
  const diagram = page.getByRole("region", { name: "Simulated network map" });
  for (const connection of ["Router", "Firewall", "Monitor"]) {
    await diagram.getByRole("button", { name: connection, exact: true }).press("Enter");
  }
  const send = page.getByRole("button", { name: "Send packet" });
  await send.press("Enter");
  await expect(page.getByRole("status")).toContainText("Undo the last hop");
  await page.getByRole("button", { name: "Undo hop" }).press("Enter");
  await diagram.getByRole("button", { name: "App", exact: true }).press("Enter");
  await send.press("Enter");
  await expect(page.getByRole("status")).toContainText("Trace complete");
  await expect(page.getByRole("list", { name: "Simulated packet log" })).toContainText("Forwarded to App");
  await page.getByRole("button", { name: "Reset", exact: true }).press("Enter");
  await expect(page.locator(".lab-route")).toHaveText("Plotted route · Client");

  await page.getByRole("link", { name: "All labs" }).click();
  await page.getByRole("link", { name: /Web Response Inspector/ }).click();
  for (const clue of [/Server: ExampleServer/, /Set-Cookie: session=DEMO/, /Content-Security-Policy: absent/]) {
    await page.getByRole("button", { name: clue }).press("Enter");
    await page.getByRole("button", { name: "Mark finding" }).press("Enter");
  }
  await page.getByRole("button", { name: "Submit review" }).press("Enter");
  await expect(page.getByRole("status")).toContainText("Analysis complete");
  await expect(page.getByRole("button", { name: /Secure; HttpOnly/ })).toBeVisible();
  await page.getByRole("button", { name: "Original", exact: true }).press("Enter");
  await expect(page.getByRole("button", { name: /ExampleServer/ })).toBeVisible();
  await page.getByRole("button", { name: "Reset", exact: true }).press("Enter");
  await expect(page.getByText("0 marked · 3 to find")).toBeVisible();

  await page.getByRole("link", { name: "All labs" }).click();
  await page.getByRole("link", { name: /ChainShield Incident/ }).click();
  await page.getByRole("button", { name: /GHOST replay/ }).press("Enter");
  await expect(page.getByText(/Replay complete/)).toBeVisible();
  const timeline = page.getByRole("slider", { name: "Review timeline" });
  await timeline.press("ArrowLeft");
  await expect(timeline).toHaveAttribute("aria-valuetext", "+40 min · 8.3 °C");
  await page.getByRole("button", { name: "Log first crossing" }).press("Enter");
  await expect(page.getByRole("status")).toContainText("Case closed");
  await page.getByRole("button", { name: "Reset", exact: true }).press("Enter");
  await expect(timeline).toHaveValue("0");
  await page.getByRole("link", { name: "All labs" }).click();
  await expect(page.getByText("3 of 3 cases complete.")).toBeVisible();
  await page.getByRole("link", { name: /why-security/ }).press("Enter");
  await expect(page.getByRole("heading", { name: "Why security?" })).toBeVisible();
  expect(outbound).toEqual([]);
});

test("Professional Mode is readable and printable without JavaScript", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 360, height: 800 } });
  const page = await context.newPage();
  await page.goto(new URL(quicklook, test.info().project.use.baseURL).href);
  await expect(page.getByRole("heading", { name: "Rahil Ameen S" })).toBeVisible();
  await page.emulateMedia({ media: "print" });
  await expect(page.getByRole("heading", { name: "Selected work" })).toBeVisible();
  await expect(page.getByRole("link", { name: /Terminal Mode/ })).toBeHidden();
  await context.close();
});

test("the selected theme survives file opens and a fresh editor visit", async ({ page }) => {
  await page.goto(editor);
  await expect(page.locator(".portrait.is-ready")).toBeVisible();
  await command(page, "theme blueprint");
  await expect.poll(() => page.evaluate(() => Object.values(localStorage))).toContain("blueprint");
  await page.goto(editor + "#lab");
  await expect(page.getByRole("heading", { name: "Investigation Lab" })).toBeVisible();
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(17, 26, 32)");
});

test.describe("touch", () => {
  test.use({ viewport: { width: 360, height: 800 }, hasTouch: true, isMobile: true });

  test("touch visitors must complete a hold to enter", async ({ page }) => {
    await page.goto("/");
    const entry = page.getByRole("link", { name: /Hold Enter to open/ });
    await expect(entry).toContainText("Press and hold");
    await entry.tap();
    await expect(page).toHaveURL(/code-wall\.html/);
    const rect = await entry.boundingBox();
    const session = await page.context().newCDPSession(page);
    await session.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 }],
    });
    await expect(entry).toHaveAttribute("data-holding", "");
    await expect(page.locator(".portrait.is-ready")).toBeVisible();
    await session.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  });

  test("lab, the interactive portrait, and Professional Mode fit a narrow touch screen", async ({ page }) => {
    const fits = () => page.evaluate(() => document.documentElement.scrollWidth === innerWidth);
    await page.goto(editor);
    await expect(page.locator(".portrait.is-ready")).toBeVisible();
    await page.getByRole("button", { name: /switch between photograph and hooded mask/ }).tap();
    expect(await fits()).toBe(true);
    const worm = await page.getByRole("button", { name: "worm", exact: true }).boundingBox();
    const eye = await page.locator(".eye-dock").boundingBox();
    expect(worm.x + worm.width).toBeLessThanOrEqual(eye.x);

    await page.getByRole("link", { name: "lab", exact: true }).tap();
    await page.getByRole("link", { name: /ChainShield Incident/ }).tap();
    await expect(page.getByRole("heading", { name: "ChainShield Incident" })).toBeVisible();
    await page.getByRole("button", { name: "+40 min · 8.3 °C", exact: true }).tap();
    await page.getByRole("button", { name: "Log first crossing" }).tap();
    await expect(page.getByRole("status")).toContainText("Case closed");
    expect(await fits()).toBe(true);
    await page.getByRole("link", { name: "Professional Mode", exact: true }).tap();
    await expect(page.locator("main").getByRole("heading", { name: "Rahil Ameen S" })).toBeVisible();
    expect(await fits()).toBe(true);
  });
});

test("the eye and progress reverse together and resume from a partial rewind", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/code-wall.html");
  const entry = page.locator(".enter");
  const scene = page.locator(".dive");
  const progress = () => entry.evaluate((node) => Number(node.style.getPropertyValue("--progress")));
  await expect(entry).toBeVisible();
  await page.keyboard.down("Enter");
  await expect(scene).toBeVisible();
  await expect.poll(progress).toBeGreaterThan(.48);
  await page.keyboard.up("Enter");
  const atRelease = await progress();
  await expect.poll(progress, { intervals: [20] }).toBeLessThan(atRelease - .08);
  await expect(scene).toBeVisible();
  const rewound = await progress();
  await page.keyboard.down("Enter");
  await expect.poll(progress, { intervals: [20] }).toBeGreaterThan(rewound + .03);
  await page.keyboard.press("Escape");
  await page.keyboard.up("Enter");
  await expect(scene).toBeHidden();
  expect(await progress()).toBe(0);
  await expect(page).toHaveURL(/code-wall/);
  await page.locator(".theme-key").click();
  await page.keyboard.press("Escape");
});

test("moving off the hold control cancels entry, including on lost focus", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/code-wall.html");
  const entry = page.locator(".enter");
  const scene = page.locator(".dive");
  await entry.hover();
  await page.mouse.down();
  await expect(scene).toBeVisible();
  await page.mouse.move(1, 1);
  await expect(scene).toBeHidden();
  await page.mouse.up();
  await page.keyboard.down("Enter");
  await expect(scene).toBeVisible();
  await page.evaluate(() => window.dispatchEvent(new Event("blur")));
  await page.keyboard.up("Enter");
  await expect(scene).toBeHidden();
  await expect(page).toHaveURL(/code-wall/);
});

test.describe("touch animation", () => {
  test.use({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });

  test("a touch hold rewinds on release and a full second hold opens whoami", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto("/");
    const skip = page.getByRole("button", { name: "Skip" });
    await expect(skip).toHaveCSS("width", "48px");
    await skip.tap();
    const entry = page.locator(".enter");
    await expect(entry).toBeVisible();
    const rect = await entry.boundingBox();
    const session = await page.context().newCDPSession(page);
    const touch = (type) => session.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: type === "touchStart" ? [{ x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 }] : [],
    });
    await touch("touchStart");
    await expect.poll(() => entry.evaluate((el) => Number(el.style.getPropertyValue("--progress")))).toBeGreaterThan(.25);
    await expect(page.locator(".dive")).toBeVisible();
    await touch("touchEnd");
    await expect(page.locator(".dive")).toBeHidden();
    await expect(page).toHaveURL(/code-wall/);
    await touch("touchStart");
    await expect(page.locator(".portrait.is-ready")).toBeVisible({ timeout: 10_000 });
    await touch("touchEnd");
    await expect(page).toHaveURL(/#about$/);
  });
});

test("on a short desktop, EYE traces typing and the desk responds to input", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.addInitScript(() => {
    const events = window.deskEvents = { keys: 0, mouse: 0, laser: 0 };
    const drawText = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (text, x, y, ...rest) {
      if (this.canvas.matches(".overlay")) {
        const desk = document.querySelector(".desk").getBoundingClientRect();
        if (/^X /.test(text)) events.mouse++;
        if (text === "f" && desk.top < y && y < desk.bottom) events.keys++;
      }
      return drawText.call(this, text, x, y, ...rest);
    };
    const lineTo = CanvasRenderingContext2D.prototype.lineTo;
    CanvasRenderingContext2D.prototype.lineTo = function (x, y) {
      if (this.canvas.matches(".overlay") && this.lineWidth === 1) {
        const buffer = document.querySelector(".buffer").getBoundingClientRect();
        if (x > buffer.left && x < buffer.right && y > buffer.top && y < buffer.bottom) events.laser++;
      }
      return lineTo.call(this, x, y);
    };
  });
  await page.goto(editor);
  await expect(page.locator(".t-cmd").first()).toHaveText("whoami");
  await expect.poll(() => page.evaluate(() => window.deskEvents.laser)).toBeGreaterThan(0);
  await page.keyboard.press("f");
  await expect.poll(() => page.evaluate(() => window.deskEvents.keys)).toBeGreaterThan(0);
  await page.mouse.move(720, 320);
  await expect.poll(() => page.evaluate(() => window.deskEvents.mouse)).toBeGreaterThan(0);
  await command(page, "q");
  await expect(page).toHaveURL(/code-wall\.html\?return=1$/);
  await expect(page.locator(".enter")).toBeVisible();
});

test("project output and system cards print while the eye runs ASCII", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.addInitScript(() => {
    const samples = window.eyeSamples = { matrix: new Set(), hits: new Set() };
    const { fillText, lineTo } = CanvasRenderingContext2D.prototype;
    CanvasRenderingContext2D.prototype.fillText = function (text, x, y, ...rest) {
      if (!this.canvas.isConnected && this.font.startsWith("5.5px") && text.trim().length > 8) {
        samples.matrix.add(text);
      }
      return fillText.call(this, text, x, y, ...rest);
    };
    CanvasRenderingContext2D.prototype.lineTo = function (x, y) {
      if (this.canvas.matches(".overlay") && this.lineWidth === 1) {
        const area = document.querySelector(".buffer").getBoundingClientRect();
        if (area.left <= x && x < area.right && area.top <= y && y < area.bottom) {
          const row = [...document.querySelectorAll(".buffer .ln")].find((node) => {
            const rect = node.getBoundingClientRect();
            return rect.top <= y && y < rect.bottom;
          });
          if (row?.matches(".reading-row")) samples.hits.add("project output");
          if (row?.querySelector(".t-cmd")) samples.hits.add(row.querySelector(".t-cmd").textContent);
        }
      }
      return lineTo.call(this, x, y);
    };
  });
  await page.goto(editor + "#chainshield-ai-2.0");
  await expect(page.locator(".buffer .reading-row").first()).toBeVisible();
  await expect.poll(() => page.evaluate(() => window.eyeSamples.hits.has("project output"))).toBe(true);
  const initial = await page.evaluate(() => [...window.eyeSamples.matrix]);
  expect(initial.length).toBeGreaterThan(0);
  expect(initial.every((line) => /^[A-Za-z0-9 @#$%&!?<>\[\]{}=+*/:;]+$/.test(line))).toBe(true);
  await expect.poll(() => page.evaluate((rows) => [...window.eyeSamples.matrix].some((line) => !rows.includes(line)), initial)).toBe(true);

  await page.getByRole("link", { name: "lab", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Investigation Lab" })).toBeVisible();
  await expect.poll(() => page.evaluate(() => window.eyeSamples.hits.has("open lab/"))).toBe(true);
  for (const [file, heading] of [["evidence", "Evidence"], ["entities", "System entities"]]) {
    await page.evaluate((name) => { location.hash = name; }, file);
    const title = page.getByRole("heading", { name: heading, exact: true });
    await expect(title).toBeVisible();
    await expect.poll(() => page.evaluate(() => window.eyeSamples.hits.has(
      document.querySelector(".buffer .t-cmd").textContent
    ))).toBe(true);
  }
});

test("the hourglass covers initial preparation and the phone follows the printed text", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 680 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  let releasePortrait;
  const gate = new Promise((resolve) => { releasePortrait = resolve; });
  await page.route("**/assets/rahil-display.webp?*", async (route) => {
    await gate;
    await route.continue();
  });
  const loader = page.locator(".editor-pending img");
  try {
    await page.goto(editor, { waitUntil: "domcontentloaded" });
    await expect(loader).toBeVisible();
    await expect.poll(() => loader.evaluate((node) => node.complete && node.naturalWidth === 400)).toBe(true);
    // The previous timeout revealed the shell at 2.4 seconds.
    await page.waitForTimeout(2500);
    await expect(page.locator(".editor-ready")).toHaveCount(0);
    await expect(loader).toBeVisible();
  } finally {
    releasePortrait();
  }
  await expect(page.locator(".portrait.is-ready")).toBeVisible();
  await expect(loader).toBeHidden();
  await expect.poll(() => page.locator(".buffer").evaluate((node) => node.scrollTop), { timeout: 10000 }).toBeGreaterThan(80);
  await expect(page.locator(".profile-highlight").first()).toContainText("REVA University");
});

test("the Stack file types one character at a time and scans individual GitHub boxes", async ({ page }) => {
  test.setTimeout(35_000);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.addInitScript(() => {
    window.promptLengths = [];
    const observer = new MutationObserver((records) => {
      for (const { target } of records) {
        if (target.matches?.(".t-host .print-live")) window.promptLengths.push(target.textContent.length);
      }
    });
    observer.observe(document, { childList: true, subtree: true });
  });
  await page.goto(editor + "#stack");
  await expect(page.locator(".buffer .t-host").first()).toHaveText("@hacker");
  await expect.poll(() => page.evaluate(() => window.promptLengths.slice(0, 7))).toEqual([1, 2, 3, 4, 5, 6, 7]);
  const days = page.locator(".t-cal > i");
  const total = await days.count();
  expect(total).toBeGreaterThan(30);
  await expect.poll(() => page.locator(".t-cal > i.is-on").count(), { timeout: 24_000 }).toBeGreaterThan(0);
  expect(await page.locator(".t-cal > i.is-on").count()).toBeLessThan(total);
  await expect(page.locator(".t-cal > i.is-head")).toHaveCount(1);
});

test("work keeps dates and prose aligned on a narrow screen", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto(editor + "#work");
  const entries = page.locator(".work-entry");
  await expect(entries).toHaveCount(2);
  await expect(entries.first().locator(".work-date")).toHaveText("2026 – present");
  await expect(entries.first().getByRole("heading")).toHaveText("BCA · Cybersecurity");
  await expect(entries.last().getByRole("link", { name: /ChainShield/ })).toHaveAttribute("href", "#chainshield-ai-2.0");
  const layout = await page.locator(".buffer").evaluate((buffer) => {
    const date = buffer.querySelector(".work-date").getBoundingClientRect();
    const description = buffer.querySelector(".work-description").getBoundingClientRect();
    return {
      fits: buffer.scrollWidth <= buffer.clientWidth,
      stacks: description.top > date.bottom && Math.abs(date.left - description.left) < 1,
    };
  });
  expect(layout).toEqual({ fits: true, stacks: true });
});

test("Professional Mode shows responsive previews that open each original certificate image", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(quicklook + "?intro=0#credentials");
  const photos = page.locator(".certificate-photo img");
  await expect(photos).toHaveCount(2);
  for (const photo of await photos.all()) {
    await photo.scrollIntoViewIfNeeded();
    await expect.poll(() => photo.evaluate((image) => image.complete && image.naturalWidth >= 600)).toBe(true);
  }
  for (const label of [/View full certificate for Oracle Cloud Infrastructure/, /View full certificate for One Million Prompters/]) {
    const heading = page.getByRole("link", { name: label });
    const href = await heading.evaluate((node) => node.href);
    const image = await page.request.get(href);
    expect(image.ok()).toBe(true);
    expect(image.headers()["content-type"]).toContain("image/webp");
    await image.dispose();
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
