import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const PAGES = ["/", "/work", "/work/infosys", "/work/bosch", "/work/kumbara", "/about", "/atlas", "/lab", "/notes"];
const still = (page: Page) => page.addInitScript(() => localStorage.setItem("nly-mode", "still"));
const fly = (page: Page) => page.addInitScript(() => localStorage.setItem("nly-mode", "fly"));

test.describe("without the trip", () => {
  test("everything can be read with JavaScript switched off", async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1, name: "Nine light years" })).toBeVisible();
    for (const words of ["I moved a Swedish insurer's website", "Bosch's Logistics Operating System", "Orion only looks like Orion from here"]) await expect(page.getByText(words).first()).toBeVisible();
    await expect(page.getByRole("link", { name: /@gmail\.com/ })).toBeVisible();
    await context.close();
  });

  test("asking for less motion gives pictures instead", async ({ browser }) => {
    const context = await browser.newContext({ reducedMotion: "reduce" });
    const page = await context.newPage();
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("data-mode", "still");
    await expect(page.locator("canvas")).toBeHidden();
    await expect(page.getByRole("button", { name: "Start motion" })).toBeVisible();
    await context.close();
  });
});

test.describe("the trip", () => {
  test.beforeEach(async ({ page }) => {
    await fly(page);
    await page.goto("/");
    await page.waitForSelector(".fly[data-ready]", { timeout: 60_000 });
  });

  test("the date follows the distance", async ({ page }) => {
    await expect(page.locator(".live")).not.toHaveAttribute("data-on");
    await page.evaluate(() => { document.documentElement.style.scrollBehavior = "auto"; location.hash = "centauri"; });
    await expect(page.locator(".live")).toContainText("August 2022", { timeout: 30_000 });
    await expect(page.locator(".route-far")).toHaveText("4.34 light years from home");
    await expect(page.locator('[data-leg="centauri"] .beat')).toHaveAttribute("data-on", "");
    await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
    await expect(page.locator(".live")).toContainText("Right now", { timeout: 30_000 });
  });

  test("tabbing to hidden words flies you to them", async ({ page }) => {
    await page.getByRole("link", { name: "What I did at Mindtree" }).focus();
    await expect(page.locator('[data-leg="barnard"] .beat')).toHaveAttribute("data-on", "", { timeout: 30_000 });
  });

  test("you can race the pulsar and blow up a star", async ({ page }) => {
    await page.getByRole("button", { name: "Tap to race it" }).focus();
    await page.keyboard.press("Enter");
    await expect(page.getByText(/This page (answered in|took) \d+ milliseconds/)).toBeVisible({ timeout: 20_000 });
    await page.getByRole("button", { name: "Blow it up" }).focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("button", { name: "Put it back" })).toBeVisible();
  });
});

test("the lab tells the right time", async ({ page }) => {
  await page.goto("/lab");
  const near = page.getByRole("slider", { name: /How close/ });
  await near.fill("-1.6");
  await expect(page.getByText(/An hour here is 2\.\d hours at home/)).toBeVisible();
  await page.getByRole("button", { name: "Wormhole" }).click();
  await page.getByRole("slider", { name: /Where you are/ }).fill("6");
  await expect(page.getByText("You're through, in Orion.")).toBeVisible();
});

test("every page has its own title, one heading, and an address of its own", async ({ page, request }) => {
  await still(page);
  const map = await (await request.get("/sitemap.xml")).text();
  const paths = [...map.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]!).pathname);
  expect(paths.length).toBeGreaterThan(12);
  const titles = new Set<string>(), broken: string[] = [];
  page.on("pageerror", (e) => broken.push(String(e)));
  page.on("console", (m) => { if (m.type() === "error") broken.push(m.text()); });
  for (const path of paths) {
    expect((await page.goto(path))?.status(), path).toBe(200);
    titles.add(await page.title());
    await expect(page.locator("h1"), path).toHaveCount(1);
    expect(new URL((await page.locator('link[rel="canonical"]').getAttribute("href"))!).pathname, path).toBe(path);
    expect((await page.locator('meta[name="description"]').getAttribute("content"))!.length, path).toBeGreaterThan(50);
  }
  expect(titles.size).toBe(paths.length);
  expect(broken).toEqual([]);
  expect((await request.get("/nowhere")).status()).toBe(404);
});

test("no link inside the site is dead", async ({ page, request }) => {
  await still(page);
  const seen = new Set<string>();
  for (const path of PAGES) {
    await page.goto(path);
    for (const href of await page.locator('a[href^="/"]').evaluateAll((all) => all.map((a) => a.getAttribute("href")!))) seen.add(href);
  }
  for (const href of seen) {
    const [path, hash] = href.split("#");
    const res = await request.get(path || "/");
    expect(res.status(), href).toBe(200);
    if (hash) expect((await res.text()).includes(`id="${hash}"`), `${href} has something to land on`).toBe(true);
  }
});

test("security headers are set", async ({ request }) => {
  const h = (await request.get("/")).headers();
  expect(h["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(h["x-content-type-options"]).toBe("nosniff");
  expect(h["strict-transport-security"]).toBeTruthy();
});

for (const path of PAGES) {
  test(`accessible: ${path}`, async ({ page }) => {
    await still(page);
    await page.goto(path);
    const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(" | ")}`)).toEqual([]);
  });
}

test("nothing spills sideways on a phone", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 360, height: 740 } });
  const page = await context.newPage();
  await still(page);
  for (const path of [...PAGES, "/nowhere"]) {
    await page.goto(path);
    expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBeLessThanOrEqual(360);
  }
  await context.close();
});
