// 0.17.0: the welcome page, opened once after a new install, with a sample picture to try the menu and Alt+S on.
import { test, expect } from "@playwright/test";
import { rm } from "node:fs/promises";
import { launchWithExtension } from "./launch.mjs";

let ctx;
test.describe.configure({ mode: "serial" });

test.beforeAll(async () => {
  ctx = await launchWithExtension();
});

test.afterAll(async () => {
  await ctx?.context.close();
  if (ctx) await rm(ctx.userDataDir, { recursive: true, force: true });
});

const welcomeUrl = () => `chrome-extension://${ctx.extensionId}/welcome.html`;
const sampleUrl = () => `chrome-extension://${ctx.extensionId}/welcome/sunset.webp`;
const counts = () => ctx.sw.evaluate(async () => (await globalThis.imgkeepCount(), chrome.storage.local.get("counts")).then((r) => r.counts?.c || {}));
const saved = (re) =>
  expect
    .poll(() => ctx.sw.evaluate((re) => chrome.downloads.search({ filenameRegex: re, state: "complete" }).then((d) => d.length), re), { timeout: 15_000 })
    .toBeGreaterThan(0);
const tabIdOf = (page) => page.evaluate(() => chrome.tabs.getCurrent().then((t) => t.id));

async function openWelcome() {
  const opened = ctx.context.waitForEvent("page", { predicate: (p) => p.url().endsWith("/welcome.html") });
  await ctx.sw.evaluate(() => globalThis.imgkeepOpenWelcome());
  const page = await opened;
  await page.waitForLoadState("load");
  return page;
}

test("a copy loaded unpacked doesn't open it on install (developers, tests); an update never does", async () => {
  const before = ctx.context.pages().length;
  await ctx.sw.evaluate(() => globalThis.imgkeepOnInstalled({ reason: "install" }));
  await ctx.sw.evaluate(() => globalThis.imgkeepOnInstalled({ reason: "update", previousVersion: "0.16.0" }));
  await new Promise((r) => setTimeout(r, 500));
  expect(ctx.context.pages().filter((p) => p.url().includes("welcome.html"))).toHaveLength(0);
  expect(ctx.context.pages().length).toBe(before);
});

test("a store install opens it in a tab, and it's counted", async () => {
  const page = await openWelcome();
  await expect(page).toHaveTitle("Welcome to Imgkeep");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Imgkeep is ready");
  await expect(page.locator("#sample")).toHaveAttribute("alt", "A sample picture to try Imgkeep on");
  expect(await page.locator("#sample").evaluate((img) => img.naturalWidth)).toBe(640);
  await expect(page.locator("#stepMenu")).toContainText("choose JPG");
  await expect(page.locator("#keyTitle kbd")).not.toBeEmpty();
  await expect(page.locator("#turnOn")).toBeVisible(); // the shortcut isn't on for other sites yet
  await expect(page.locator("#turnOnBody")).toContainText("never change it");
  // The shortcut sits where the sentence puts it, not tacked on at the end.
  expect(await page.locator("#turnOnBody").evaluate((p) => p.firstChild.textContent)).toBe("On other sites, ");
  expect(await page.locator("#turnOnBody kbd").count()).toBe(1);
  expect((await counts()).welcome_opened).toBeGreaterThan(0);
  await page.close();
});

test("right-click → JPG on the sample: saved as a JPG, the page says so, and it's no real save", async () => {
  const page = await openWelcome();
  const before = await ctx.sw.evaluate(() => chrome.storage.local.get("usage").then((r) => r.usage));
  const tabId = await tabIdOf(page);
  const result = await ctx.sw.evaluate(
    ([srcUrl, pageUrl, tabId]) => globalThis.imgkeepMenuClicked({ menuItemId: "imgkeep-jpg", srcUrl, pageUrl, frameId: 0 }, { id: tabId, title: "" }),
    [sampleUrl(), welcomeUrl(), tabId],
  );
  expect(result).toMatchObject({ ok: true, mime: "image/jpeg" });
  await saved("sunset\\.jpg$");
  await expect(page.locator("#status")).toHaveText("Done: saved as JPG. It's in your downloads.");
  await expect(page.locator("#stepMenu h2")).toHaveClass(/done/);
  const c = await counts();
  expect(c.welcome_saved).toBe(1);
  expect(c.save_jpg).toBeUndefined(); // the product's numbers stay real saves
  // Doesn't move the rating ask along either.
  expect(await ctx.sw.evaluate(() => chrome.storage.local.get("usage").then((r) => r.usage))).toEqual(before);
  await page.close();
});

test("Alt+S on the sample works before the shortcut is turned on (it's Imgkeep's own page)", async () => {
  const page = await openWelcome();
  const tabId = await tabIdOf(page);
  // The browser hides the tab's address from Imgkeep (no tabs permission): the page says it's the welcome page.
  const press = () => ctx.sw.evaluate((tabId) => globalThis.imgkeepSaveFromPage(tabId, undefined, true), tabId);
  // Not pointing at the picture: a hint, no save, no window.
  await page.mouse.move(5, 5);
  await press();
  await expect(page.locator("#status")).toHaveText("Point at the picture first, then press the shortcut.");
  // Pointing at it: saved in the format used last (JPG, from the menu just now).
  await page.locator("#sample").hover();
  expect(await press()).toMatchObject({ ok: true, mime: "image/jpeg" });
  await expect(page.locator("#status")).toHaveText("Done: saved as JPG. It's in your downloads.");
  await expect(page.locator("#stepKey h2")).toHaveClass(/done/);
  expect((await counts()).welcome_saved).toBe(2);
  // The toolbar button here explains itself.
  await ctx.sw.evaluate((tabId) => globalThis.imgkeepSaveFromPage(tabId, undefined, false), tabId);
  await expect(page.locator("#status")).toContainText("On other pages, it shows the images to choose from.");
  expect(ctx.context.pages().some((p) => p.url().includes("/find.html"))).toBe(false);
  await page.close();
});

test("Options opens from the page, and Options links back to it", async () => {
  const page = await openWelcome();
  const options = ctx.context.waitForEvent("page", { predicate: (p) => p.url().includes("/options.html") });
  await page.getByRole("button", { name: "Open Options" }).click();
  const opt = await options;
  await expect(opt.getByRole("link", { name: "Getting started" })).toHaveAttribute("href", "welcome.html");
  await opt.close();
  await page.close();
});

test("right to left and translated: the page follows the browser's language", async () => {
  const page = await openWelcome();
  expect(await page.evaluate(() => document.documentElement.dir)).toBe("ltr");
  expect(await page.locator("[data-i18n]").evaluateAll((els) => els.filter((e) => /^(welcome|opt|find)[A-Z]/.test(e.textContent)).length)).toBe(0);
  await page.close();
});
