import { expect, test, type Browser } from "@playwright/test";

/** A phone as the page sees it: a tall screen, a finger, and three real pixels for each CSS one. */
async function phone(browser: Browser, { width = 390, height = 761, pixels = 3, mode = "still" } = {}) {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: pixels, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  await page.addInitScript((m) => localStorage.setItem("nly-mode", m), mode);
  return { context, page };
}

test("phones, tablets and computers each get their own picture, with enough pixels", async ({ browser }) => {
  for (const [width, height, pixels, shape] of [[390, 761, 3, "phone"], [360, 640, 2, "phone"], [412, 915, 2.625, "phone"], [820, 1180, 2, "tall"], [1440, 900, 1, "wide"]] as const) {
    const { context, page } = await phone(browser, { width, height, pixels });
    await page.goto("/");
    const img = page.locator('[data-leg="hole"] .leg-still');
    await expect.poll(() => img.evaluate((e: HTMLImageElement) => e.complete && e.naturalWidth > 0)).toBe(true);
    const got = await img.evaluate((e: HTMLImageElement) => {
      // naturalWidth is divided by the chosen density, so read the file's real width from its name.
      const file = Number(/-(\d+)\.\w+$/.exec(e.currentSrc)![1]), box = e.getBoundingClientRect(), shown = Math.max(box.width, (box.height * e.naturalWidth) / e.naturalHeight);
      return { src: e.currentSrc, ratio: file / (shown * devicePixelRatio) };
    });
    expect(got.src, `${width}x${height}`).toMatch(new RegExp(`/pictures/[0-9a-f]{8}/hole-${shape}-\\d+\\.avif$`));
    expect(got.ratio, `${got.src} at ${width}x${height}`).toBeGreaterThan(0.85);
    await context.close();
  }
});

test("a phone at rest gets every pixel it can show, and downloads no spare pictures", async ({ browser }) => {
  const { context, page } = await phone(browser, { width: 360, height: 640, pixels: 2, mode: "fly" });
  const pictures = new Set<string>();
  page.on("request", (r) => { if (r.url().includes("/pictures/")) pictures.add(r.url()); });
  await page.goto("/");
  await page.waitForSelector(".fly[data-sharp]", { timeout: 80_000 });
  expect(await page.locator("canvas").evaluate((c: HTMLCanvasElement) => [c.width, c.height])).toEqual([720, 1280]);
  const first = pictures.size;
  expect(first).toBeLessThanOrEqual(3);
  await page.evaluate(() => { document.documentElement.style.scrollBehavior = "auto"; location.hash = "saturn"; });
  await expect(page.locator(".live")).toContainText("minutes ago", { timeout: 30_000 });
  await page.waitForSelector(".fly[data-sharp]", { timeout: 60_000 });
  expect(pictures.size).toBe(first);
  await context.close();
});

test("on phones the words, the headline and the route never touch", async ({ browser }) => {
  for (const [width, height] of [[390, 761], [390, 664], [360, 640], [412, 915], [320, 568]] as const) {
    const { context, page } = await phone(browser, { width, height, pixels: 1, mode: "fly" });
    await page.goto("/");
    await page.waitForSelector(".fly[data-ready]", { timeout: 60_000 });
    const bad = await page.evaluate(() => {
      const label = document.querySelector(".route-far")!.getBoundingClientRect().top, out: string[] = [];
      for (const beat of document.querySelectorAll(".beat")) {
        const boxes = [...beat.querySelectorAll("p, a, button, dd, h2, li")].map((e) => e.getBoundingClientRect()).filter((b) => b.height > 2);
        const low = Math.max(0, ...boxes.map((b) => b.bottom));
        const high = Math.min(...[...beat.querySelectorAll(".seen, p, h2")].map((e) => e.getBoundingClientRect()).filter((b) => b.height > 2).map((b) => b.top));
        const date = document.querySelector(".live")!.getBoundingClientRect().bottom, leg = beat.closest<HTMLElement>("[data-leg]")!.dataset.leg!;
        if (!beat.classList.contains("mid") && leg !== "hole" && leg !== "worm" && high < date) out.push(`${leg}: words start at ${high}, the date ends at ${date}`);
        if (low > label) out.push(`${beat.closest<HTMLElement>("[data-leg]")?.dataset.leg}: words end at ${low}, the route starts at ${label}`);
      }
      const h1 = document.querySelector<HTMLElement>(".hero h1")!, size = parseFloat(getComputedStyle(h1).fontSize);
      // The tail of the y hangs about a fifth of the letter size below its line.
      const tail = [...h1.querySelectorAll(".w")].at(-1)!.getBoundingClientRect().bottom + size * 0.06, text = document.querySelector(".hero-text")!.getBoundingClientRect().top;
      if (tail > text) out.push(`headline ends at ${tail}, words start at ${text}`);
      return out;
    });
    expect(bad, `${width}x${height}`).toEqual([]);
    await context.close();
  }
});
