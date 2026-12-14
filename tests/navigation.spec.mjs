import { expect, test } from "@playwright/test";

const editor = "/site/?from-wall=1";

async function edit(page, file) {
  await page.keyboard.press(":");
  await page.keyboard.type(`e ${file}`);
  await page.keyboard.press("Enter");
}

test("the original clip leads to the code wall and a held key opens the editor", async ({ page }) => {
  test.setTimeout(35_000);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  const intro = page.locator(".boot-intro");
  await expect(intro).toBeVisible();
  await expect.poll(() => intro.locator("video").evaluate((video) => video.currentTime)).toBeGreaterThan(0);
  await expect(intro).toBeHidden({ timeout: 23_000 });
  await expect(page.locator(".note")).toHaveText("// Every system leaves clues.");
  await expect(page).toHaveURL(/code-wall\.html/);
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/code-wall\.html/);
  await page.keyboard.down("Enter");
  await expect(page.locator(".enter")).toHaveAttribute("data-holding", "");
  await expect(page.locator(".dive")).toBeVisible();
  await expect(page).toHaveURL(/\/site\//);
  await page.keyboard.up("Enter");
  await expect(page.locator(".portrait.is-ready")).toBeVisible({ timeout: 10_000 });
});

test("Tab reaches the contact links and Enter opens LinkedIn", async ({ page, context }) => {
  await context.route("https://www.linkedin.com/**", (route) => route.fulfill({ body: "LinkedIn" }));
  await page.goto(editor + "#contact");
  const buffer = page.locator('.buffer[data-kind="contact"]');
  const github = buffer.getByRole("link", { name: "GitHub", exact: true });
  const linkedIn = buffer.getByRole("link", { name: "LinkedIn", exact: true });
  await expect(github).toBeVisible();
  await buffer.focus();
  await page.keyboard.press("Tab");
  await expect(github).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(linkedIn).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(github).toBeFocused();
  await page.keyboard.press("Tab");
  const popup = page.waitForEvent("popup");
  await page.keyboard.press("Enter");
  await expect(await popup).toHaveURL("https://www.linkedin.com/in/rahil-ameen-s78664");
});

test("explicit file opens create history and wheel previews keep the current URL", async ({ page }) => {
  await page.goto(editor);
  await expect(page.locator(".portrait.is-ready")).toBeVisible();
  await page.keyboard.press("j");
  await expect(page.locator(".shipment-example")).toBeVisible();
  await expect(page).toHaveURL(/#about$/);
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#chainshield-ai-2\.0$/);
  await edit(page, "explore-karnataka");
  const project = page.locator(".buffer");
  await expect(project.getByRole("link", { name: /Open live site/ })).toHaveAttribute("href", "https://ameendedsec.github.io/explorekarnataka/");
  await expect(project.getByRole("link", { name: "View source" })).toHaveAttribute("href", "https://github.com/ameendedsec/explorekarnataka");
  for (const [index, image] of ["hampi", "coorg", "masala-dosa"].entries()) {
    await project.getByRole("button", { name: `Shot ${index + 1} of 3` }).click();
    const active = project.locator(`img.is-on[src="shots/${image}.webp"]`);
    await expect(active).toHaveJSProperty("complete", true);
    await expect.poll(() => active.evaluate((node) => node.naturalWidth)).toBeGreaterThan(0);
  }
  await page.goBack();
  await expect(project.locator(".shipment-example")).toBeVisible();
  await page.goBack();
  await expect(page.locator(".portrait.is-ready")).toBeVisible();
  await page.goForward();
  await expect(project.locator(".shipment-example")).toBeVisible();
  await page.goForward();
  await expect(project.getByRole("link", { name: /Open live site/ })).toBeVisible();
});

test.describe("mobile", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test("the stack calendar and tool counts fit a small phone", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto(editor + "#stack");
    await expect(page.locator(".t-cal")).toBeVisible();
    const buffer = page.locator(".buffer");
    expect(await buffer.evaluate((node) => node.scrollWidth <= node.clientWidth)).toBe(true);
    const row = page.locator(".t-tools .tx").first();
    expect(await row.evaluate((node) => [...node.querySelectorAll(".md-num")].every((count) =>
      count.getBoundingClientRect().top === count.previousElementSibling.getBoundingClientRect().top
    ))).toBe(true);
  });

  test("file drawer and profile work with failed GitHub statistics", async ({ page }) => {
    await page.route(`**${editor}`, async (route) => {
      const response = await route.fetch();
      const html = await response.text();
      // Exercise the fallback used when a build has no embedded snapshot.
      const body = html.replace(/(<script id="editor-data" type="application\/json">)(.*?)(<\/script>)/s,
        (_, start, json, end) => {
          const data = JSON.parse(json);
          data.pop();
          return start + JSON.stringify(data).replaceAll("<", "\\u003c") + end;
        });
      await route.fulfill({ response, body });
    });
    await page.route("**/github-snapshot.json", (route) => route.abort());
    await page.goto(editor);
    await expect(page.locator(".portrait.is-ready")).toBeVisible();
    const drawer = page.getByRole("button", { name: /Browse files/ });
    expect((await drawer.boundingBox()).height).toBeGreaterThanOrEqual(44);
    await drawer.tap();
    await page.getByRole("option", { name: "chainshield-ai-2.0", exact: true }).tap();
    await expect(drawer).toHaveAttribute("aria-expanded", "false");
    await expect(page.locator(".shipment-example")).toBeVisible();
    await page.goBack();
    await expect(page.locator(".portrait.is-ready")).toBeVisible();
    await edit(page, "skills.md");
    await expect(page.locator(".skill-group")).toHaveText(["Security", "Development", "AI & Research"]);
  });
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("landing page shows the static portfolio summary", async ({ page }) => {
    await page.goto("/");
    const summary = page.locator(".static-summary");
    await expect(summary.getByRole("heading", { name: "Rahil Ameen S" })).toBeVisible();
    await expect(summary.getByRole("link", { name: "Explore Karnataka" })).toBeVisible();
  });
});
