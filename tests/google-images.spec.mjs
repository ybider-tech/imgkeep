// 0.16.0: Google Images. The results grid shows Google's small copies; the page says where each full-size
// picture is. The lookup on a page laid out like Google's, then the save in the real extension: the full-size
// picture when its website allows it, the questions when it doesn't, and "Save the small copy".
import { test, expect } from "@playwright/test";
import { rm } from "node:fs/promises";
import { launchWithExtension } from "./launch.mjs";
import { startServer } from "./servers.mjs";
import { googleOriginalInPage, isGoogleCopy, isGooglePage } from "../extension/lib/google-images.js";

test.describe("which pages and images (no browser)", () => {
  test("Google search pages in any country, and nothing else", () => {
    for (const u of ["https://www.google.com/search?q=fox&udm=2", "https://www.google.co.uk/search?q=fox&tbm=isch", "https://www.google.de/search?q=fuchs", "https://www.google.com.au/search?q=fox", "https://images.google.com/search?q=fox"]) {
      expect(isGooglePage(u), u).toBe(true);
    }
    for (const u of ["https://www.google.com/maps", "http://www.google.com/search?q=fox", "https://google.evil.com/search", "https://www.google.com.evil.net/search", "https://example.com/search", "not a url", ""]) {
      expect(isGooglePage(u), u).toBe(false);
    }
  });

  test("Google's small copies: its image server, or a copy inside the page", () => {
    expect(isGoogleCopy("https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9Gc&s=10")).toBe(true);
    expect(isGoogleCopy("data:image/jpeg;base64,/9j/4AAQ")).toBe(true);
    expect(isGoogleCopy("https://www.nps.gov/fox.jpg")).toBe(false);
    expect(isGoogleCopy("https://encrypted-tbn0.gstatic.com.evil.net/images?q=1")).toBe(false);
  });
});

test.describe("in the page", () => {
  let server, browser;
  test.beforeAll(async () => {
    server = await startServer({ cors: true });
    ({ chromium: browser } = await import("@playwright/test"));
    browser = await browser.launch();
  });
  test.afterAll(async () => {
    await browser?.close();
    await server?.close();
  });

  const lookup = (page, src) => page.evaluate(`(${googleOriginalInPage.toString()})(${JSON.stringify(src)})`);

  test("a result's full-size picture, by its ID, for copies inside the page and on Google's server", async () => {
    const page = await browser.newPage();
    await page.goto(`${server.url}/google/search.html`);
    const src = (id) => page.locator(`#${id}`).evaluate((i) => i.src);
    // The address is unescaped (= → "=", & → "&"), and an entry that isn't a result is skipped.
    expect(await lookup(page, await src("inpage"))).toEqual({ url: "https://photos.example.com/full/fox.jpg?size=large&v=2", width: 1200, height: 1600 });
    expect(await lookup(page, await src("served"))).toEqual({ url: "https://cdn.example.org/bread.webp", width: 900, height: 1400 });
    await page.close();
  });

  test("by the small copy's own ID when it isn't in a result (the preview panel while it loads)", async () => {
    const page = await browser.newPage();
    await page.goto(`${server.url}/google/search.html`);
    expect(await lookup(page, "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcCCC&s=10")).toEqual({ url: "https://example.net/panel.png", width: 500, height: 600 });
    await page.close();
  });

  test("a result the page has no data for (loaded later, while scrolling): null, so the small copy is saved", async () => {
    const page = await browser.newPage();
    await page.goto(`${server.url}/google/search.html`);
    expect(await lookup(page, await page.locator("#later").evaluate((i) => i.src))).toBeNull();
    expect(await lookup(page, "https://encrypted-tbn0.gstatic.com/images?q=tbn:Unknown&s=10")).toBeNull();
    await page.close();
  });

  test("the lookup only reads: the page is unchanged afterwards", async () => {
    const page = await browser.newPage();
    await page.goto(`${server.url}/google/search.html`);
    const before = await page.content();
    await lookup(page, await page.locator("#inpage").evaluate((i) => i.src));
    expect(await page.content()).toBe(before);
    await page.close();
  });
});

test.describe("in the extension", () => {
  test.describe.configure({ mode: "serial" });
  let ctx, cors, plain, tabId;
  const PAGE = "https://www.google.com/search?q=fox&udm=2";
  // Google's small copy: a 4x2 PNG inside the page.
  const SMALL = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAQAAAACCAYAAAB/qH1jAAAAEklEQVR4nGM4ISf3HxkzoAsAAA81EBmbqAf0AAAAAElFTkSuQmCC";

  test.beforeAll(async () => {
    cors = await startServer({ cors: true });
    plain = await startServer({ cors: false });
    ctx = await launchWithExtension();
    // The page read is stood in for (the test can't load Google): it answers with globalThis.googleAnswer, or
    // fails as it does without access to the page.
    await ctx.sw.evaluate(() => {
      globalThis.realExecute = chrome.scripting?.executeScript;
      chrome.scripting = {
        ...(chrome.scripting || {}),
        executeScript: async ({ func, args }) => {
          globalThis.lastLookup = { name: func.name, args };
          if (globalThis.denyPage) throw new Error("Cannot access contents of the page");
          return [{ result: func.name === "googleOriginalInPage" ? globalThis.googleAnswer : null }];
        },
      };
    });
    tabId = await ctx.sw.evaluate(() => chrome.tabs.query({}).then((t) => t[0].id));
  });

  test.afterAll(async () => {
    await ctx?.context.close();
    await cors?.close();
    await plain?.close();
    if (ctx) await rm(ctx.userDataDir, { recursive: true, force: true });
  });

  test.afterEach(async () => {
    await ctx.sw.evaluate(() => {
      globalThis.denyPage = false;
      globalThis.googleAnswer = null;
      return chrome.storage.local.remove(["googleSmall", "counts"]);
    });
  });

  const run = (input) => ctx.sw.evaluate((input) => globalThis.imgkeepRunJob(input, { interactive: false }), input);
  const save = (format, extra = {}) => run({ url: SMALL, pageUrl: PAGE, tabId, frameId: 0, format, ...extra });
  const answer = (url) => ctx.sw.evaluate((url) => (globalThis.googleAnswer = url ? { url, width: 1, height: 1 } : null), url);
  const counts = () => ctx.sw.evaluate(() => chrome.storage.local.get("counts").then((s) => s.counts?.c || {}));
  const filename = (id) => expect.poll(() => ctx.sw.evaluate((id) => chrome.downloads.search({ id }).then(([d]) => (d?.state === "complete" ? d.filename : "")), id));

  test("the full-size picture, when its website lets Imgkeep fetch it, whatever the Original size setting", async () => {
    await answer(`${cors.url}/wide.webp`);
    const result = await save("jpg");
    expect(result, JSON.stringify(result)).toMatchObject({ ok: true, fromOriginal: true });
    expect(result.width).toBeGreaterThan(4);
    await filename(result.downloadId).toMatch(/wide\.jpg$/); // named after the full-size picture
    expect(await ctx.sw.evaluate(() => globalThis.lastLookup)).toEqual({ name: "googleOriginalInPage", args: [SMALL] });
    expect(await counts()).toMatchObject({ google_full_size: 1 });
  });

  test("the page has no data for it: Google's small copy, with no question", async () => {
    await answer(null);
    const result = await save("png");
    expect(result).toMatchObject({ ok: true, width: 4, height: 2, fromOriginal: false });
  });

  test("no access to the Google page yet: asks to read it; Save the small copy stops asking", async () => {
    await ctx.sw.evaluate(() => (globalThis.denyPage = true));
    expect(await save("png")).toMatchObject({ ok: false, reason: "google", step: "page", origin: "https://www.google.com/*", host: "www.google.com" });
    expect(await counts()).toMatchObject({ google_asked_page: 1 });
    await ctx.sw.evaluate(() => chrome.storage.local.set({ googleSmall: true }));
    expect(await save("png")).toMatchObject({ ok: true, width: 4, height: 2 });
  });

  test("the picture's website blocks other sites: asks for access there; after Save the small copy, the small copy", async () => {
    await answer(`${plain.url}/wide.webp`);
    expect(await save("png")).toMatchObject({ ok: false, reason: "google", step: "site", origin: "http://127.0.0.1/*", host: "127.0.0.1" });
    expect(await counts()).toMatchObject({ google_asked_site: 1 });
    await ctx.sw.evaluate(() => chrome.storage.local.set({ googleSmall: true }));
    expect(await save("png")).toMatchObject({ ok: true, width: 4, height: 2, fromOriginal: false });
  });

  test("a missing picture (404) isn't a question: the small copy", async () => {
    await answer(`${cors.url}/no-such-picture.jpg`);
    expect(await save("png")).toMatchObject({ ok: true, width: 4, height: 2, fromOriginal: false });
  });

  test("Original format: the browser downloads the full-size picture itself, which no website blocks", async () => {
    await answer(`${plain.url}/wide.webp`);
    const result = await save("original");
    expect(result).toMatchObject({ ok: true, fromOriginal: true });
    await filename(result.downloadId).toMatch(/wide\.webp$/);
  });

  test("not a Google page, or not Google's small copy: no lookup at all", async () => {
    await answer(`${cors.url}/wide.webp`);
    await ctx.sw.evaluate(() => (globalThis.lastLookup = null));
    expect(await run({ url: SMALL, pageUrl: `${cors.url}/photo.svg`, tabId, frameId: 0, format: "png" })).toMatchObject({ ok: true, width: 4 });
    expect(await run({ url: `${cors.url}/photo.jpg`, pageUrl: PAGE, tabId, frameId: 0, format: "png" })).toMatchObject({ ok: true, fromOriginal: false });
    expect(await ctx.sw.evaluate(() => globalThis.lastLookup)).toBeNull();
  });

  test("the questions read clearly, with Save the small copy next to them", async () => {
    await answer(`${plain.url}/wide.webp`);
    const opened = ctx.context.waitForEvent("page", { predicate: (p) => p.url().includes("/ask.html") });
    await ctx.sw.evaluate(([url, pageUrl, tabId]) => globalThis.imgkeepMenuClicked({ menuItemId: "imgkeep-png", srcUrl: url, pageUrl, frameId: 0 }, { id: tabId }), [SMALL, PAGE, tabId]);
    const ask = await opened;
    await expect(ask.locator("#title")).toHaveText("Save the full-size picture?");
    await expect(ask.locator("#body strong")).toHaveText("127.0.0.1");
    await expect(ask.locator("#body")).toContainText("if you allow all websites, Imgkeep won't need to ask again");
    await expect(ask.locator("#body")).toContainText("Your browser will say this lets Imgkeep read and change data on all websites.");
    for (const name of ["Allow all websites", "Allow this site", "Save the small copy", "Cancel"]) await expect(ask.getByRole("button", { name })).toBeVisible();
    // Save the small copy: saved, and remembered.
    await ask.getByRole("button", { name: "Save the small copy" }).click();
    await expect(ask.locator("#status")).toContainText(/Saved/);
    expect(await ctx.sw.evaluate(() => chrome.storage.local.get("googleSmall").then((s) => s.googleSmall))).toBe(true);
    expect(await counts()).toMatchObject({ google_small: 1 });

    await ctx.sw.evaluate(() => chrome.storage.local.remove("googleSmall").then(() => (globalThis.denyPage = true)));
    const opened2 = ctx.context.waitForEvent("page", { predicate: (p) => p.url().includes("/ask.html") });
    await ctx.sw.evaluate(([url, pageUrl, tabId]) => globalThis.imgkeepMenuClicked({ menuItemId: "imgkeep-png", srcUrl: url, pageUrl, frameId: 0 }, { id: tabId }), [SMALL, PAGE, tabId]);
    const ask2 = await opened2;
    await expect(ask2.locator("#body")).toContainText("Google Images only shows a small copy.");
    for (const name of ["Allow and save full size", "Save the small copy", "Cancel"]) await expect(ask2.getByRole("button", { name })).toBeVisible();
    await ask2.close();
  });

  test("Options: turning on Save the full-size version brings the question back", async () => {
    await ctx.sw.evaluate(() => chrome.storage.local.set({ googleSmall: true }));
    const options = await ctx.context.newPage();
    await options.goto(`chrome-extension://${ctx.extensionId}/options.html`);
    await options.locator("#originalSize").check();
    await expect.poll(() => ctx.sw.evaluate(() => chrome.storage.local.get("googleSmall").then((s) => s.googleSmall ?? null))).toBeNull();
    await options.locator("#originalSize").uncheck();
    await options.close();
  });

  test("More options from the menu: opens with the full-size picture when the page says where it is", async () => {
    await answer(`${cors.url}/wide.webp`);
    const opened = ctx.context.waitForEvent("page", { predicate: (p) => p.url().includes("/editor.html") });
    await ctx.sw.evaluate(([url, pageUrl, tabId]) => globalThis.imgkeepMenuClicked({ menuItemId: "imgkeep-more", srcUrl: url, pageUrl, frameId: 0 }, { id: tabId }), [SMALL, PAGE, tabId]);
    const editor = await opened;
    const jobId = new URL(editor.url()).searchParams.get("job");
    const job = await ctx.sw.evaluate((id) => chrome.storage.session.get(`job:${id}`).then((s) => s[`job:${id}`]), jobId);
    expect(job).toMatchObject({ url: SMALL, original: `${cors.url}/wide.webp` });
    // The window's preview converts the full-size picture, as its Save does.
    const preview = await editor.evaluate((jobId) => chrome.runtime.sendMessage({ target: "background", type: "preview", jobId, format: "png", options: {} }), jobId);
    expect(preview).toMatchObject({ ok: true, fromOriginal: true });
    await editor.close();
  });
});
