import { expect, test } from "@playwright/test";

const editor = "/site/?from-wall=1";
const quicklook = "/site/recruiter/";

async function command(page, value) {
  await page.keyboard.press(":");
  await page.keyboard.type(value);
  await page.keyboard.press("Enter");
}

test("Skip, Escape, portrait failure, and replay leave the intro usable", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Skip" }).click();
  await expect(page.getByRole("link", { name: "Enter", exact: true })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator(".portrait.is-ready")).toBeVisible();

  await page.route("**/rahil.webp?*", (route) => {
    if (route.request().frame().url().includes("code-wall")) return route.abort();
    return route.continue();
  });
  await page.getByRole("button", { name: "Replay intro" }).click();
  await expect(page.locator(".boot-intro")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator(".boot-intro")).toBeHidden();
  await expect(page.getByRole("link", { name: "Enter", exact: true })).toBeFocused();
});

test("normal motion keeps the code-wall entry transition", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  await expect(page.locator(".boot-intro")).toBeVisible();
  await expect(page.locator(".boot-intro img")).toHaveJSProperty("complete", true);
  await expect(page.locator(".boot-intro")).toBeHidden();
  await page.getByRole("link", { name: "Enter", exact: true }).click();
  await expect(page.locator("html")).toHaveClass(/is-leaving/);
  await expect(page.locator(".portrait.is-ready")).toBeVisible({ timeout: 10_000 });
});

test("Quicklook opens from the header, a command, and direct hashes", async ({ page }) => {
  await page.goto(editor);
  await expect(page.locator(".portrait.is-ready")).toBeVisible();
  await page.getByRole("link", { name: "Quicklook", exact: true }).press("Enter");
  await expect(page).toHaveURL(new RegExp(quicklook + "$"));
  await expect(page.getByRole("heading", { name: "Rahil Ameen S" })).toBeVisible();
  await expect(page.getByRole("link", { name: "LinkedIn" })).toHaveAttribute("href", "https://www.linkedin.com/in/rahil-ameen-s78664");
  await expect(page.getByRole("link", { name: "GitHub", exact: true })).toHaveAttribute("href", "https://github.com/ameendedsec");
  await expect(page.getByRole("link", { name: /resume|résumé/i })).toHaveCount(0);
  await page.getByRole("link", { name: /Open editor/ }).click();
  await expect(page.locator(".portrait.is-ready")).toBeVisible();
  await command(page, "recruiter");
  await expect(page).toHaveURL(new RegExp(quicklook + "$"));
  for (const url of ["/#recruiter", "/site/#recruiter", "/code-wall.html#recruiter"]) {
    await page.goto(url);
    await expect(page.getByRole("heading", { name: "Rahil Ameen S" })).toBeVisible();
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

test("the four portrait treatments preserve the original photograph without WebGL", async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return type.includes("webgl") ? null : original.call(this, type, ...args);
    };
  });
  await page.goto(editor);
  const portrait = page.locator(".portrait.is-ready");
  await expect(portrait.locator("img")).toHaveAttribute("src", /assets\/rahil\.webp/);
  await expect(portrait).not.toHaveAttribute("data-contours-playing", "");
  for (const mode of ["Contour", "Halftone", "Trace", "Photo"]) {
    await page.getByRole("button", { name: mode, exact: true }).press("Enter");
    await expect(portrait).toHaveAttribute("data-portrait-mode", mode.toLowerCase());
  }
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
  await page.getByRole("button", { name: "Hint", exact: true }).press("Enter");
  await expect(page.getByRole("status")).toContainText("WORM");
  const route = page.getByRole("combobox", { name: "Next connection" });
  for (const connection of ["router", "firewall", "app"]) {
    await route.press("Home");
    await expect(route).toHaveValue(connection);
    await page.getByRole("button", { name: "Add connection" }).press("Enter");
  }
  await page.getByRole("button", { name: "Run trace" }).press("Enter");
  await expect(page.getByRole("status")).toContainText("Trace complete");
  await page.getByRole("button", { name: "Reset", exact: true }).press("Enter");
  await expect(page.locator(".lab-route")).toHaveText("Route · Client");

  await page.getByRole("link", { name: "All labs" }).click();
  await page.getByRole("link", { name: /Web Response Inspector/ }).click();
  const choices = page.getByRole("checkbox");
  await expect(choices).toHaveCount(4);
  for (const checkbox of (await choices.all()).slice(0, 3)) await checkbox.press("Space");
  await page.getByRole("button", { name: "Check response" }).press("Enter");
  await expect(page.getByRole("status")).toContainText("Analysis complete");
  await page.getByRole("button", { name: "Reset", exact: true }).press("Enter");
  await expect(page.locator(".lab-choices :checked")).toHaveCount(0);
  await expect(page.locator(".lab-reasons")).toBeHidden();

  await page.getByRole("link", { name: "All labs" }).click();
  await page.getByRole("link", { name: /ChainShield Incident/ }).click();
  await page.getByRole("button", { name: /GHOST replay/ }).press("Enter");
  await expect(page.getByText(/Replay complete/)).toBeVisible();
  await page.getByRole("radio", { name: /8.3 °C/ }).check();
  await page.getByRole("button", { name: "Check finding" }).press("Enter");
  await expect(page.getByRole("status")).toContainText("Case closed");
  await page.getByRole("button", { name: "Reset", exact: true }).press("Enter");
  await expect(page.locator(".lab-choices :checked")).toHaveCount(0);
  await page.getByRole("link", { name: "All labs" }).click();
  await expect(page.getByText("3 of 3 cases complete.")).toBeVisible();
  await page.getByRole("link", { name: /why-security/ }).press("Enter");
  await expect(page.getByRole("heading", { name: "Why security?" })).toBeVisible();
  expect(outbound).toEqual([]);
});

test("Quicklook is readable and printable without JavaScript", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 360, height: 800 } });
  const page = await context.newPage();
  await page.goto(new URL(quicklook, test.info().project.use.baseURL).href);
  await expect(page.getByRole("heading", { name: "Rahil Ameen S" })).toBeVisible();
  await page.emulateMedia({ media: "print" });
  await expect(page.getByRole("heading", { name: "Selected work" })).toBeVisible();
  await expect(page.getByRole("link", { name: /Open editor/ })).toBeHidden();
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

  test("lab, portrait treatments, and Quicklook fit a narrow touch screen", async ({ page }) => {
    const fits = () => page.evaluate(() => document.documentElement.scrollWidth === innerWidth);
    await page.goto(editor);
    await expect(page.locator(".portrait.is-ready")).toBeVisible();
    await page.getByRole("button", { name: "Trace", exact: true }).tap();
    await expect(page.locator(".portrait")).toHaveAttribute("data-portrait-mode", "trace");
    expect(await fits()).toBe(true);
    await page.getByRole("link", { name: "lab", exact: true }).tap();
    await page.getByRole("link", { name: /ChainShield Incident/ }).tap();
    await expect(page.getByRole("heading", { name: "ChainShield Incident" })).toBeVisible();
    await page.getByText("+40 min · 8.3 °C", { exact: true }).tap();
    await page.getByRole("button", { name: "Check finding" }).tap();
    await expect(page.getByRole("status")).toContainText("Case closed");
    expect(await fits()).toBe(true);
    await page.getByRole("link", { name: "Quicklook", exact: true }).tap();
    await expect(page.getByRole("heading", { name: "Rahil Ameen S" })).toBeVisible();
    expect(await fits()).toBe(true);
  });
});
