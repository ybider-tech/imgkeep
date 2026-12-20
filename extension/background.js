// Service worker: context menu, save jobs, and the extension's small windows
// (ask: a save needs your OK; copy: Copy as PNG; editor: More options; palette: Get colour palette).

import { FORMATS, GIF_LIMITS, getSettings as storedSettings, buildTarget, targetPath, extFromUrl, clampQuality, cleanColour, usesNumber } from "./lib/settings.js";
import { originalUrl } from "./lib/cdn-rules.js";
import { cleanMaxWidth } from "./lib/image.js";
import { JobError } from "./lib/job-error.js";

import { AVIF_DEFAULT_QUALITY } from "./lib/avif.js";
import { ANALYTICS, addCount, conversionKey, dayIsOver, dayOf, failureKey, httpClassKey, summaryEvent, summaryProps, sendSummary, COUNT_KEYS } from "./lib/telemetry.js";
import { storeFor } from "./lib/review.js";
import { uninstallUrl } from "./lib/uninstall.js";
import { findImageInPage } from "./lib/find-image.js";
import { googleOriginalInPage, isGoogleCopy, isGooglePage } from "./lib/google-images.js";
import { readBlobInPage } from "./lib/read-blob.js";
import { FOLDERS, countsAllowed, isStoreSite, isTestCopy } from "./lib/browser.js";
import { cleanHexes } from "./lib/palette.js";
import { DAY, NEW_DAYS, MENU_SINCE, newItemsSince, newUsage, recordUse, markAsked, menuAskVisible, windowCanAsk, markWindowAsked, askExpired, finishAsk, laterAsk, roundOf, reviewUrl } from "./lib/review.js";

const msg = (key, subs) => chrome.i18n.getMessage(key, subs);

// Settings as this browser can use them: Firefox can't write into a chosen folder (lib/browser.js), so a
// "folder" setting (synced from elsewhere, say) saves to Downloads there.
async function getSettings() {
  const settings = await storedSettings();
  return !FOLDERS && settings.saveMode === "folder" ? { ...settings, saveMode: "downloads" } : settings;
}

const MENU = {
  "imgkeep-png": "png",
  "imgkeep-jpg": "jpg",
  "imgkeep-webp": "webp",
  "imgkeep-gif": "gif",
  "imgkeep-pdf": "pdf",
  "imgkeep-original": "original",
};

const TITLES = {
  "imgkeep-png": () => "PNG",
  "imgkeep-jpg": () => "JPG",
  "imgkeep-webp": () => "WebP",
  "imgkeep-gif": () => msg("menuGif"),
  "imgkeep-pdf": () => "PDF",
  "imgkeep-original": () => msg("menuOriginal"),
  "imgkeep-copy": () => msg("menuCopyPng"),
  "imgkeep-palette": () => msg("menuPalette"),
  "imgkeep-more": () => msg("menuMoreOptions"),
};

// contextMenus has no getter, so the current titles are kept here (tests read them too).
const menuTitles = new Map();
globalThis.imgkeepMenuTitles = menuTitles;

const contexts = ["image"];
const ignoreError = () => void chrome.runtime.lastError;

// The format of the last save made from the menu, offered again at the top. Short names: "GIF", not "GIF (keeps animation)".
const SHORT = { png: "PNG", jpg: "JPG", webp: "WebP", gif: "GIF", pdf: "PDF", original: () => msg("menuOriginal") };
const lastUsedTitle = (format) => msg("menuLastUsed", [typeof SHORT[format] === "function" ? SHORT[format]() : SHORT[format]]);

async function createMenus() {
  const { lastFormat } = await chrome.storage.local.get("lastFormat");
  return new Promise((resolve) => {
    chrome.contextMenus.removeAll(() => {
      menuTitles.clear();
      chrome.contextMenus.create({ id: "imgkeep", title: msg("menuParent"), contexts });
      const item = (id, type) => {
        chrome.contextMenus.create({ id, parentId: "imgkeep", title: TITLES[id]?.(), type, contexts });
        if (TITLES[id]) menuTitles.set(id, TITLES[id]());
      };
      // Menus keep the order they were created in, so "last used" comes first, in the same spot every time.
      if (SHORT[lastFormat]) {
        chrome.contextMenus.create({ id: "imgkeep-last", parentId: "imgkeep", title: lastUsedTitle(lastFormat), contexts });
        menuTitles.set("imgkeep-last", lastUsedTitle(lastFormat));
        item("imgkeep-sep0", "separator");
      }
      for (const id of ["imgkeep-png", "imgkeep-jpg", "imgkeep-webp", "imgkeep-gif", "imgkeep-pdf"]) item(id);
      item("imgkeep-sep", "separator");
      item("imgkeep-original");
      item("imgkeep-sep2", "separator");
      item("imgkeep-copy");
      item("imgkeep-palette");
      item("imgkeep-more");
      createFindMenu();
      resolve();
    });
  });
}

// ---- Usage counts (local only) for the one rating ask ----

async function getUsage() {
  const { usage } = await chrome.storage.local.get("usage");
  return usage || newUsage(Date.now());
}

// One at a time, so saves finishing together don't overwrite each other's counts.
let usageQueue = Promise.resolve();
function countUse(ok) {
  usageQueue = usageQueue.then(async () => {
    await chrome.storage.local.set({ usage: recordUse(await getUsage(), ok) });
    await refreshMenus();
  });
  return usageQueue;
}

// "New" labels for a while after an update, and the "Rate it" item while the one ask is open.
async function refreshMenus() {
  const now = Date.now();
  const { menuNew } = await chrome.storage.local.get("menuNew");
  const fresh = menuNew && now < menuNew.until ? menuNew.items : [];
  if (menuNew && !fresh.length) await chrome.storage.local.remove("menuNew");
  for (const id of Object.keys(MENU_SINCE)) {
    const title = fresh.includes(id) ? msg("menuNew", [TITLES[id]()]) : TITLES[id]();
    if (menuTitles.get(id) === title) continue;
    chrome.contextMenus.update(id, { title }, ignoreError);
    menuTitles.set(id, title);
  }

  let usage = await getUsage();
  if (askExpired(usage, now)) {
    usage = laterAsk(usage, now); // left unanswered: that round is over, like "Later"
    await chrome.storage.local.set({ usage });
  }
  const showRate = menuAskVisible(usage, now);
  if (showRate && !usage.menuShown) {
    // The first time the "Rate it" item appears. Counted apart from the window note, to see which one people see.
    const keys = askKeys(usage, "rating_menu_shown");
    usage = { ...markAsked(usage, now), menuShown: true };
    await chrome.storage.local.set({ usage });
    count(...keys);
  }
  // Decided from storage every time, not from menuTitles: the worker may have restarted since the menu was built.
  // Creating an item that exists, or removing one that doesn't, is a harmless error.
  if (showRate) {
    chrome.contextMenus.create({ id: "imgkeep-sep3", parentId: "imgkeep", type: "separator", contexts }, ignoreError);
    chrome.contextMenus.create({ id: "imgkeep-rate", parentId: "imgkeep", title: msg("menuRate"), contexts }, ignoreError);
    menuTitles.set("imgkeep-rate", msg("menuRate"));
  } else {
    chrome.contextMenus.remove("imgkeep-rate", ignoreError);
    chrome.contextMenus.remove("imgkeep-sep3", ignoreError);
    menuTitles.delete("imgkeep-rate");
  }
}

async function onInstalled({ reason, previousVersion }) {
  await createMenus();
  const now = Date.now();
  const { usage } = await chrome.storage.local.get("usage");
  // Existing users start their 7 days from the update that added the ask.
  if (!usage) await chrome.storage.local.set({ usage: newUsage(now) });
  if (reason === "update" && previousVersion) {
    const items = newItemsSince(previousVersion);
    if (items.length) await chrome.storage.local.set({ menuNew: { items, until: now + NEW_DAYS * DAY } });
  }
  await refreshMenus();
  // A new install is counted once, like a save: no id, nothing about the person (anonymous daily summary).
  if (reason === "install") {
    await count("installed");
    await openWelcome();
  }
}

// ---- The welcome page (since 0.17.0; welcome.html) ----
// Opened once, after a new install (never after an update): a sample picture to try the menu and Alt+S on.
// Not for copies loaded unpacked (developers, automated tests), which would open it on every start.
const WELCOME_URL = chrome.runtime.getURL("welcome.html");
const onWelcome = (pageUrl) => typeof pageUrl === "string" && pageUrl.startsWith(WELCOME_URL);

async function openWelcome({ force = false } = {}) {
  if (!force && (await isTestCopy())) return;
  try {
    await chrome.tabs.create({ url: WELCOME_URL });
    await count("welcome_opened");
  } catch {
    // No window to open it in (the browser is closing, for example): nothing to do.
  }
}

// Tells a welcome page (the one in tabId) how a save from it went. Nothing listens when the page is closed.
const tellWelcome = (msg) => chrome.runtime.sendMessage({ target: "welcome", ...msg }).catch(() => null);

// For automated tests only: open it as a store install would.
globalThis.imgkeepOpenWelcome = () => openWelcome({ force: true });

chrome.runtime.onInstalled.addListener((details) => onInstalled(details).then(() => checkCounts()));

// After an uninstall the browser opens the short, optional uninstall form (lib/uninstall.js). Set on every
// start, so it always carries the current version. Needs no permission.
const uninstallPage = uninstallUrl(chrome.runtime.getManifest().version);
chrome.runtime.setUninstallURL(uninstallPage).then(
  () => (globalThis.imgkeepUninstallUrl = uninstallPage), // for automated tests only
  () => {},
);
// Menus survive restarts, but this module's record of their titles doesn't: rebuild both.
chrome.runtime.onStartup.addListener(() => createMenus().then(refreshMenus).then(() => checkCounts()));

// For automated tests only.
globalThis.imgkeepOnInstalled = onInstalled;
globalThis.imgkeepRefreshMenus = refreshMenus;
globalThis.imgkeepOpenRateWindow = () => openRateWindow();

function openRateWindow() {
  return chrome.windows.create({ url: chrome.runtime.getURL("rate.html"), type: "popup", width: 440, height: 300, focused: true });
}

// Remembers the format of a save made from the menu, and puts it at the top of the menu.
async function rememberFormat(format) {
  const { lastFormat } = await chrome.storage.local.get("lastFormat");
  if (lastFormat === format) return;
  await chrome.storage.local.set({ lastFormat: format });
  if (menuTitles.has("imgkeep-last")) {
    chrome.contextMenus.update("imgkeep-last", { title: lastUsedTitle(format) }, ignoreError);
    menuTitles.set("imgkeep-last", lastUsedTitle(format));
  } else {
    // The first time (or after the worker restarted): rebuild, since new items can only go at the end.
    await createMenus();
    await refreshMenus();
  }
}

// ---- Find image here (opt-in) ----
// Some sites cover their images with another layer, so the browser's "image" right-click never fires and
// Imgkeep's menu doesn't appear. On those sites only, "Find image here" looks at that one page, once, when
// the user clicks it (activeTab + scripting, both optional and off until turned on). It never changes a page.

const FIND_PERMISSIONS = { permissions: ["activeTab", "scripting"] };

const COVERED_SITES = [
  "*://*.instagram.com/*",
  "*://*.threads.com/*",
  "*://*.threads.net/*",
  "*://*.facebook.com/*",
  "*://x.com/*",
  "*://*.x.com/*",
  "*://twitter.com/*",
  "*://*.twitter.com/*",
  "*://*.tumblr.com/*",
  "*://*.flickr.com/*",
  ...["com", "co.uk", "ca", "de", "fr", "es", "it", "com.au", "jp", "com.mx", "pt", "at", "ch", "nz", "ie", "ph", "cl", "dk", "se", "co.kr"].map((tld) => `*://*.pinterest.${tld}/*`),
];

function createFindMenu() {
  chrome.contextMenus.create(
    { id: "imgkeep-find", title: msg("menuFindImage"), contexts: ["page", "link", "frame"], documentUrlPatterns: COVERED_SITES },
    ignoreError,
  );
}

const findTurnedOn = () => chrome.permissions.contains(FIND_PERMISSIONS);

// Runs the finder in the page the user asked about. Only image addresses come back.
async function findImage(info, tab) {
  const pageUrl = info.pageUrl || tab?.url || "";
  if (!(await findTurnedOn())) return openWindow("find", { mode: "enable", pageUrl });
  let result;
  try {
    [{ result } = {}] = await chrome.scripting.executeScript({
      target: { tabId: tab.id, frameIds: [info.frameId || 0] },
      func: findImageInPage,
      args: [typeof info.linkUrl === "string" ? info.linkUrl : null],
    });
  } catch {
    // Turned on after this page's right-click, or a page Chrome doesn't let extensions look at.
    return openWindow("find", { mode: "error", pageUrl });
  }
  globalThis.imgkeepLastFind = result; // for automated tests only
  const isWeb = (u) => typeof u === "string" && /^(https?:|data:image\/)/i.test(u);
  const onScreen = (result?.onScreen || []).filter((c) => isWeb(c.url)).slice(0, 12);
  if (isWeb(result?.found?.url)) {
    count(...(result.found.kind === "canvas" ? ["find_found", "canvas_found"] : ["find_found"]));
    return openWindow("editor", { url: result.found.url, pageUrl, via: "find" });
  }
  if (onScreen.length) {
    count("find_picker");
    return openWindow("find", { mode: "pick", pageUrl, candidates: onScreen });
  }
  count("find_nothing");
  return openWindow("find", { mode: "nothing", pageUrl });
}

// ---- Alt+S and the toolbar button (since 0.15.0) ----
// The shortcut saves the image under the pointer in the format used last; the toolbar button shows the images on
// screen to pick from. Both work on any site, including ones that block the right-click, and use the same
// optional activeTab + scripting as Find image here: the browser grants activeTab for that one press or click,
// and the finder runs once in that page. Nothing runs on a page by itself.

async function saveFromPage(tab, { pointer }) {
  const pageUrl = tab?.url || "";
  const via = pointer ? "shortcut" : "toolbar";
  // Without the tabs permission the browser hides a tab's address, even the welcome page's: so ask the page.
  if (!pageUrl || onWelcome(pageUrl)) {
    const answer = await tellWelcome({ type: "pointer", tabId: tab?.id });
    if (answer?.here) return welcomeKey(tab, pointer, answer.url);
  }
  if (!(await findTurnedOn())) return openWindow("find", { mode: "enable", pageUrl, via });
  let result;
  try {
    [{ result } = {}] = await chrome.scripting.executeScript({
      target: { tabId: tab.id, frameIds: [0] },
      func: findImageInPage,
      args: [null, pointer],
    });
  } catch {
    // A page the browser keeps extensions out of (its own pages, add-on stores), or one still loading.
    return openWindow("find", { mode: "error", pageUrl, via });
  }
  globalThis.imgkeepLastFind = result; // for automated tests only
  const isWeb = (u) => typeof u === "string" && /^(https?:|data:image\/)/i.test(u);
  const onScreen = (result?.onScreen || []).filter((c) => isWeb(c.url)).slice(0, 12);
  if (pointer && isWeb(result?.found?.url)) {
    if (result.found.kind === "canvas") count("canvas_found");
    const { lastFormat } = await chrome.storage.local.get("lastFormat");
    const format = MENU_FORMATS.includes(lastFormat) ? lastFormat : "png";
    return runJob({ url: result.found.url, pageUrl, pageTitle: tab?.title || "", tabId: tab?.id, frameId: 0, format });
  }
  if (onScreen.length) return openWindow("find", { mode: "pick", pageUrl, candidates: onScreen, via });
  return openWindow("find", { mode: "nothing", pageUrl, via });
}

// On the welcome page, Imgkeep's own page, the page itself says which picture is under the pointer: no
// permission is needed there, so the shortcut can be tried before it's turned on for other sites.
async function welcomeKey(tab, pointer, url) {
  const tabId = tab.id;
  if (!pointer) return tellWelcome({ type: "toolbar", tabId });
  if (!url) return tellWelcome({ type: "nothing", tabId });
  const { lastFormat } = await chrome.storage.local.get("lastFormat");
  const format = MENU_FORMATS.includes(lastFormat) ? lastFormat : "png";
  const result = await runJob({ url, pageUrl: WELCOME_URL, pageTitle: "", tabId, frameId: 0, format, origin: "welcome" });
  await tellWelcome({ type: "saved", tabId, via: "shortcut", format, ok: result.ok, reason: result.reason });
  return result;
}

chrome.commands?.onCommand.addListener((command, tab) => {
  if (command === "save-image") void saveFromPage(tab, { pointer: true });
});
chrome.action?.onClicked.addListener((tab) => void saveFromPage(tab, { pointer: false }));

// For automated tests only: as if Alt+S was pressed (pointer: true) or the toolbar button clicked, on a tab.
globalThis.imgkeepSaveFromPage = (tabId, url, pointer) => saveFromPage({ id: tabId, url, title: "" }, { pointer });

// For automated tests only: run the finder on a tab, as if "Find image here" was clicked there.
globalThis.imgkeepFindImage = (tabId, url) => findImage({ pageUrl: url, frameId: 0 }, { id: tabId, url });

// ---- Images that only exist inside their page (blob: links) ----
// Sites like WhatsApp Web or Google Photos show images from blob: links, which only their own page can read.
// With access to that page (Find image here's activeTab right after the right-click, or the site allowed in
// the ask window), Imgkeep reads the image there, once, and carries on with its bytes like any other image.
// It only reads the image the user right-clicked; it never changes the page.

// → { url } with the image as a data: URL, { needsPage: { origin, host } } when access is needed first, or
// { code } when it can't be read.
async function pageImage({ url, pageUrl, tabId, frameId }) {
  if (tabId == null) return { code: "blob" };
  try {
    const [{ result } = {}] = await chrome.scripting.executeScript({
      target: { tabId, frameIds: [frameId || 0] },
      world: "MAIN", // the page's own context: blob: links belong to it
      func: readBlobInPage,
      args: [url],
    });
    if (result?.dataUrl) return { url: result.dataUrl };
    return { code: result?.error || "blob" };
  } catch {
    // No scripting permission, or no access to this page yet.
    if (!/^https?:/i.test(pageUrl || "")) return { code: "blob" };
    return { needsPage: { origin: originPattern(pageUrl), host: new URL(pageUrl).hostname } };
  }
}

// The access the ask window requests for a blob: image: running the one function above, on this one site.
const pageAccess = (origin) => ({ permissions: ["scripting"], origins: [origin] });

async function menuClicked(info, tab) {
  if (info.menuItemId === "imgkeep-find") return findImage(info, tab);
  if (info.menuItemId === "imgkeep-rate") {
    count("rating_menu_clicked");
    return openRateWindow();
  }
  if (!info.srcUrl) return;
  // The tab's title is only there when the browser lets Imgkeep see this page (an allowed site): {title}.
  let input = { url: info.srcUrl, pageUrl: info.pageUrl, pageTitle: tab?.title || "", tabId: tab?.id, frameId: info.frameId || 0 };
  const action = { "imgkeep-copy": "copy", "imgkeep-palette": "palette", "imgkeep-more": "editor" }[info.menuItemId];
  // A window works on the image's bytes, so a blob: image is read from its page first.
  if (action && input.url.startsWith("blob:")) {
    const page = await pageImage(input);
    if (page.needsPage) return openAsk({ ...input, action, reason: "page", ...page.needsPage });
    if (page.code) return openAsk({ ...input, action, reason: "error", code: page.code });
    input = { ...input, url: page.url };
  }
  // Google Images: the window gets the full-size picture when the page says where it is and Imgkeep may read
  // the page already (no question here: a quick save asks).
  if (action && googleCopy(input)) {
    const found = await googleLookup(input);
    if (found?.url) input = { ...input, original: found.url };
  }
  if (action) return openWindow(action, input);
  let format = MENU[info.menuItemId];
  if (info.menuItemId === "imgkeep-last") {
    ({ lastFormat: format } = await chrome.storage.local.get("lastFormat"));
    count("last_used");
  }
  if (!MENU_FORMATS.includes(format)) return;
  rememberFormat(format).catch(() => {});
  if (onWelcome(input.pageUrl)) {
    const result = await runJob({ ...input, format, origin: "welcome" });
    await tellWelcome({ type: "saved", tabId: tab?.id, via: "menu", format, ok: result.ok, reason: result.reason });
    return result;
  }
  return runJob({ ...input, format });
}

const MENU_FORMATS = Object.values(MENU);
chrome.contextMenus.onClicked.addListener((info, tab) => void menuClicked(info, tab));

// For automated tests only.
globalThis.imgkeepMenuClicked = menuClicked;

// ---- Google Images: the full-size picture (since 0.16.0; lib/google-images.js) ----
// Google's results grid shows small copies. The page says where each full-size picture is (on the website Google
// found it on): Imgkeep reads that address there, with access to the Google page, and saves that picture
// instead, whether or not "Original size" is on. Two things may need the user's OK first, each asked in the
// ask window with "Save the small copy" next to it: reading the Google page, and fetching from the picture's
// website when it doesn't let other sites fetch its pictures (about two websites in three). "Save the small
// copy" means: don't ask again (until "Original size" is turned on in Options, which clears it).

const googleCopy = (job) => job.tabId != null && isGooglePage(job.pageUrl) && isGoogleCopy(job.url);

// → { url } of the full-size picture, { needsPage: true } without access to the page, or null.
async function googleLookup(job) {
  try {
    const [{ result } = {}] = await chrome.scripting.executeScript({
      target: { tabId: job.tabId, frameIds: [job.frameId || 0] },
      func: googleOriginalInPage,
      args: [job.url],
    });
    return /^https?:\/\//.test(result?.url || "") ? { url: result.url } : null;
  } catch {
    return { needsPage: true }; // no scripting permission, or no access to this Google page yet
  }
}

// For a save: → { original } (the full-size picture to try first), { ask } (a question first), or {}.
async function googleStep(job) {
  const found = await googleLookup(job);
  if (!found) return {};
  const { googleSmall } = await chrome.storage.local.get("googleSmall");
  if (found.needsPage) return googleSmall ? {} : { ask: { reason: "google", step: "page", origin: originPattern(job.pageUrl), host: new URL(job.pageUrl).hostname } };
  // Original format: the browser downloads the picture itself, which no website blocks.
  if (job.format === "original") return { original: found.url };
  const src = await toOffscreen({ type: "source", jobId: job.sourceId || job.id, url: job.url, original: found.url });
  if (src.ok && !src.fromOriginal && src.originalCode === "blocked" && !googleSmall) {
    return { ask: { reason: "google", step: "site", origin: originPattern(found.url), host: new URL(found.url).hostname } };
  }
  return { original: found.url };
}

// ---- Offscreen document (created on demand) ----
// Firefox has no offscreen documents, but its background is a page with a DOM: there, offscreen.js runs
// right here, with the same handlers and the same answers (lib/browser.js).

let creating = null;
let inPage = null; // Firefox: offscreen.js's handlers, loaded the first time they're needed

async function runInPage(msg) {
  inPage ??= import("./offscreen.js").then((m) => m.handle);
  return (await inPage)(msg);
}

async function ensureOffscreen() {
  const url = chrome.runtime.getURL("offscreen.html");
  const existing = await chrome.runtime.getContexts({ contextTypes: ["OFFSCREEN_DOCUMENT"], documentUrls: [url] });
  if (existing.length) return;
  creating ??= chrome.offscreen
    .createDocument({ url: "offscreen.html", reasons: ["BLOBS"], justification: "Convert the image you chose on this computer." })
    .finally(() => (creating = null));
  await creating;
}

// The converter stops long GIF encodes itself; this is a backstop so a save can never wait forever.
const OFFSCREEN_TIMEOUT_MS = GIF_LIMITS.timeoutMs + 30_000;

async function toOffscreen(msg) {
  let timer;
  const timeout = new Promise((resolve) => {
    timer = setTimeout(() => resolve({ ok: false, code: "timeout" }), OFFSCREEN_TIMEOUT_MS);
  });
  try {
    const answer = chrome.offscreen ? ensureOffscreen().then(() => chrome.runtime.sendMessage({ target: "offscreen", ...msg })) : runInPage(msg);
    const res = await Promise.race([answer, timeout]);
    return res || { ok: false, code: "unknown", detail: "No answer from the converter" };
  } finally {
    clearTimeout(timer);
  }
}

// Drop a job's converted file (and its source, with source: true) without starting the offscreen document just for that.
async function releaseIfOpen(jobId, { source = false } = {}) {
  if (!chrome.offscreen) return inPage && runInPage({ type: "release", jobId, all: source });
  const url = chrome.runtime.getURL("offscreen.html");
  const open = await chrome.runtime.getContexts({ contextTypes: ["OFFSCREEN_DOCUMENT"], documentUrls: [url] });
  if (open.length) await chrome.runtime.sendMessage({ target: "offscreen", type: "release", jobId, all: source });
}

async function dropSource(jobId) {
  if (!chrome.offscreen) return inPage && runInPage({ type: "release", jobId, pending: false, all: true });
  const url = chrome.runtime.getURL("offscreen.html");
  const open = await chrome.runtime.getContexts({ contextTypes: ["OFFSCREEN_DOCUMENT"], documentUrls: [url] });
  if (open.length) await chrome.runtime.sendMessage({ target: "offscreen", type: "release", jobId, pending: false, all: true }).catch(() => {});
}

// Blob URLs handed to chrome.downloads must stay alive until the download ends.
const blobDownloads = new Map(); // downloadId -> jobId

chrome.downloads.onChanged.addListener((delta) => {
  const jobId = blobDownloads.get(delta.id);
  const state = delta.state?.current;
  if (jobId && (state === "complete" || state === "interrupted")) {
    blobDownloads.delete(delta.id);
    releaseIfOpen(jobId);
  }
});

// ---- Jobs ----
// job: { id, url, format, pageUrl, options?, sourceId? }
//   options: choices from More options ({ maxWidth, quality, background, name }) instead of the saved settings.
//   sourceId: the window job whose fetched image this job reuses (More options saves and copies).

function originPattern(url) {
  const u = new URL(url);
  return `${u.protocol}//${u.hostname}/*`; // match patterns cover every port of the host
}

async function download({ url, filename, saveAs }) {
  const opts = { url, conflictAction: "uniquify", saveAs };
  if (filename) opts.filename = filename;
  try {
    return await chrome.downloads.download(opts);
  } catch (e) {
    throw new JobError("download", e.message);
  }
}

// Settings, with More options' choices on top.
function choicesFor(job, settings) {
  const o = job.options || {};
  const quality = job.format === "webp" ? settings.webpQuality : job.format === "avif" ? AVIF_DEFAULT_QUALITY : settings.jpgQuality; // PDF photos use JPG quality
  return {
    quality: o.quality ?? quality,
    background: o.background ?? settings.jpgBackground,
    maxWidth: o.maxWidth ?? settings.maxWidth,
    // File-size cap (JPG and WebP). In the pipeline and tested, but not offered in the UI yet: it's planned for Pro.
    maxBytes: o.maxBytes,
    minQuality: o.minQuality,
  };
}

// Fetch ladder, step 2 (0.13.0): a site that answers 401 or 403 to Imgkeep's own request often serves the same
// image to a request that says which page it is on, as the browser does (hotlink protection). So retry once with
// that page's address as the Referer, set by a session rule that exists only for this one request. Needs the
// optional declarativeNetRequestWithHostAccess permission and access to that site: asked in the same window as
// the site question. The Referer is the page's origin, as the browser itself would send to another site.
const REFERER_PERMISSIONS = ["declarativeNetRequestWithHostAccess"];
let refererRuleCount = 0;

async function refererStep(job, run) {
  if (!chrome.declarativeNetRequest && !chrome.permissions) return null;
  if (!/^https?:/.test(job.url) || !/^https?:/.test(job.pageUrl || "") || isStoreSite(job.url)) return null;
  if (/[*^|]/.test(job.url)) return null; // would be read as a filter pattern, not an address
  const origin = originPattern(job.url);
  const allowed = await chrome.permissions.contains({ permissions: REFERER_PERMISSIONS, origins: [origin] }).catch(() => false);
  if (!allowed) return { ask: { origin, host: new URL(job.url).hostname } };
  const id = 1000 + (refererRuleCount++ % 1000);
  try {
    await chrome.declarativeNetRequest.updateSessionRules({
      removeRuleIds: [id],
      addRules: [
        {
          id,
          priority: 1,
          action: { type: "modifyHeaders", requestHeaders: [{ header: "referer", operation: "set", value: `${new URL(job.pageUrl).origin}/` }] },
          // Only this address, and only requests Imgkeep's own pages make, never the page's.
          condition: { urlFilter: `|${job.url}|`, resourceTypes: ["xmlhttprequest"], initiatorDomains: [chrome.runtime.id] },
        },
      ],
    });
    return { conv: await run() };
  } finally {
    await chrome.declarativeNetRequest.updateSessionRules({ removeRuleIds: [id] }).catch(() => {});
  }
}

// "Original size" (Options, off by default): the full-size file's address, when the image comes from an image
// service that makes smaller copies (lib/cdn-rules.js). The offscreen document tries it first and quietly uses
// the clicked image if it can't get it: no new question, no error.
// Google Images' full-size picture (job.original) is tried whatever the setting.
const originalFor = (job, settings) => job.original || (settings.originalSize ? originalUrl(job.url) : null);

// {n}: one number per save that uses it, counting up (kept on this computer). One at a time, so saves
// finishing together never get the same number.
let numberQueue = Promise.resolve();
function nextNumber(settings) {
  if (!usesNumber(settings)) return Promise.resolve(undefined);
  const next = numberQueue.then(async () => {
    const { nameNumber = 0 } = await chrome.storage.local.get("nameNumber");
    await chrome.storage.local.set({ nameNumber: nameNumber + 1 });
    return nameNumber + 1;
  });
  numberQueue = next.catch(() => {});
  return next;
}

// Everything a file name can use, for this job (lib/settings.js buildTarget).
const nameParts = async (job, settings, url) => ({ settings, url, pageUrl: job.pageUrl, title: job.pageTitle, n: await nextNumber(settings) });

async function convertJob(job, settings, want) {
  const conv = await convertOnce(job, settings, want);
  if (conv.ok || conv.code !== "http" || !["401", "403"].includes(String(conv.detail))) return conv;
  // The retry is for the image that was clicked (the full-size file, if any, was already tried).
  const step = await refererStep(job, () => convertOnce({ ...job, original: null }, { ...settings, originalSize: false }, want)).catch(() => null);
  if (!step) return conv;
  if (step.ask) return { ok: false, code: "referer", ...step.ask };
  return step.conv.ok ? { ...step.conv, viaReferer: true } : conv; // the first answer is the one to explain
}

function convertOnce(job, settings, want) {
  return toOffscreen({
    type: "convert",
    jobId: job.id,
    sourceId: job.sourceId,
    url: job.url,
    original: originalFor(job, settings),
    mime: FORMATS[job.format].mime,
    ...choicesFor(job, settings),
    want,
  });
}

// A failed conversion → what the window should show. Blocked sites get the "allow this site?" question,
// except the browser's own add-on store, which no access can open.
async function failure(job, conv) {
  if (conv.code === "referer") return { ok: false, reason: "host", origin: conv.origin, host: conv.host, permissions: REFERER_PERMISSIONS, referer: true };
  if (conv.code === "blocked" && isStoreSite(job.url)) return { ok: false, reason: "error", code: "store" };
  if (conv.code === "blocked" && /^https?:/.test(job.url)) {
    const origin = originPattern(job.url);
    const allowed = await chrome.permissions.contains({ origins: [origin] });
    if (!allowed) return { ok: false, reason: "host", origin, host: new URL(job.url).hostname };
  }
  return { ok: false, reason: "error", code: conv.code, detail: conv.detail, detailSubs: conv.subs };
}

// "Original format" always goes through chrome.downloads, untouched.
// With "Original size" on, the full-size file instead, when there is one (as the site sends it, also untouched).
async function saveOriginal(job, settings) {
  if (job.url.startsWith("blob:")) return { ok: false, reason: "error", code: "blob" };
  // Google Images: the browser downloads the full-size picture from its website, as it is.
  if (job.original) {
    const ext = extFromUrl(job.original) || "jpg";
    const filename = targetPath(buildTarget({ ...(await nameParts(job, settings, job.original)), ext }));
    const downloadId = await download({ url: job.original, filename, saveAs: settings.saveMode === "ask" });
    return { ok: true, mode: "downloads", downloadId, filename, fromOriginal: true };
  }
  const original = originalFor(job, settings);
  if (original) {
    const res = await toOffscreen({ type: "originalFile", jobId: job.id, original });
    if (res.ok && res.found) {
      const filename = targetPath(buildTarget({ ...(await nameParts(job, settings, original)), ext: res.ext }));
      const downloadId = await download({ url: res.url, filename, saveAs: settings.saveMode === "ask" });
      if (res.url.startsWith("blob:")) blobDownloads.set(downloadId, job.id);
      else releaseIfOpen(job.id);
      return { ok: true, mode: "downloads", downloadId, filename, fromOriginal: true };
    }
  }
  const ext = extFromUrl(job.url);
  // Unknown type: let the browser name the file from the server's answer.
  const filename = ext ? targetPath(buildTarget({ ...(await nameParts(job, settings, job.url)), ext })) : "";
  const downloadId = await download({ url: job.url, filename, saveAs: settings.saveMode === "ask" });
  return { ok: true, mode: "downloads", downloadId, filename };
}

async function attempt(job) {
  const settings = await getSettings();
  if (job.format === "original") return saveOriginal(job, settings);
  if (!FORMATS[job.format]) throw new JobError("unknown", `Unknown format ${job.format}`);
  if (job.url.startsWith("blob:")) return { ok: false, reason: "error", code: "blob" };

  const mode = settings.saveMode;
  const conv = await convertJob(job, settings, mode === "folder" ? "none" : "url");
  if (!conv.ok) return failure(job, conv);

  // The extension comes from the checked output bytes, never from the menu item alone.
  // Named after the file that was saved: the full-size one, when "Original size" found it.
  const url = conv.fromOriginal ? originalFor(job, settings) : job.url;
  const target = buildTarget({ ...(await nameParts(job, settings, url)), width: conv.width, height: conv.height, ext: conv.ext, name: job.options?.name });
  const size = {
    width: conv.width,
    height: conv.height,
    mime: conv.mime,
    bytes: conv.size,
    resized: conv.width < conv.sourceWidth,
    sourceType: conv.sourceType,
    viaReferer: Boolean(conv.viaReferer),
    fromOriginal: Boolean(conv.fromOriginal),
  };

  if (mode === "folder") {
    const w = await toOffscreen({ type: "write", jobId: job.id, ...target });
    if (w.ok) return { ok: true, mode, path: w.path, ...size };
    if (w.code === "no-folder" || w.code === "folder-permission") {
      return { ok: false, reason: w.code, folderName: w.folderName || "", target };
    }
    return { ok: false, reason: "error", code: w.code, detail: w.detail, detailSubs: w.subs };
  }

  const filename = targetPath(target);
  const downloadId = await download({ url: conv.url, filename, saveAs: mode === "ask" });
  if (conv.url.startsWith("blob:")) blobDownloads.set(downloadId, job.id);
  else releaseIfOpen(job.id);
  return { ok: true, mode, downloadId, filename, ...size };
}

// Runs one save. If it needs the user's decision, opens the ask window (unless interactive is false).
async function runJob(input, { interactive = true } = {}) {
  const job = {
    id: input.id || crypto.randomUUID(),
    url: input.url,
    format: input.format,
    pageUrl: input.pageUrl || "",
    pageTitle: input.pageTitle || "",
    options: input.options,
    sourceId: input.sourceId,
    origin: input.origin, // "editor" for saves from More options (only for counting)
    tabId: input.tabId, // the page the image came from (blob: images are read there)
    frameId: input.frameId,
    original: input.original, // Google Images' full-size picture, when a window already found it
  };
  let result;
  try {
    if (!job.original && googleCopy(job)) {
      const google = await googleStep(job);
      if (google.ask) throw Object.assign(new Error("google"), { ask: google.ask });
      job.original = google.original;
    }
    if (job.url?.startsWith("blob:")) {
      const page = await pageImage(job);
      if (page.needsPage) throw Object.assign(new Error("page"), { page: page.needsPage });
      if (page.code) throw new JobError(page.code);
      job.url = page.url; // the same image, now as bytes; the original blob: link stays in the stored job
    }
    result = await attempt(job);
  } catch (e) {
    result = e.page
      ? { ok: false, reason: "page", ...e.page }
      : e.ask
        ? { ok: false, ...e.ask }
        : { ok: false, reason: "error", code: e.code || "unknown", detail: e.detail || e.message || "" };
    if (e.page) job.url = input.url;
  }
  result.jobId = job.id;
  // Once a save has its answer, the fetched image isn't needed (a retry fetches again). A window's image
  // stays until the window closes. A converted file waiting for a download or a folder stays too.
  if (!job.sourceId) await dropSource(job.id);
  // Successes and real failures count towards the rating ask (site access and folder questions don't).
  // Tries on the welcome page don't count.
  if ((result.ok || result.reason === "error") && job.origin !== "welcome") await countUse(result.ok).catch(() => {});
  await countJob(job, result); // counted before the result is returned, so the order is always the same
  if (!result.ok && interactive) await openAsk({ ...job, ...result });
  // A quick save from the menu opens no window, so when the one ask is due it gets a small window of its own.
  if (result.ok && interactive && !job.sourceId && !job.origin) askAfterQuickSave().catch(() => {});
  return result;
}

// What a rating ask counts as it appears: where it appeared, and, if this starts a round, which round
// (rating_asked for the first, rating_again for a later one, since 0.15.1).
const askKeys = (usage, shown) => (usage.ask === "waiting" ? [roundOf(usage) === 1 ? "rating_asked" : "rating_again", shown] : [shown]);

// The rating ask after a quick save: once a round (the same "once" as the note in Imgkeep's windows).
async function askAfterQuickSave() {
  await usageQueue;
  const now = Date.now();
  const usage = await getUsage();
  if (!windowCanAsk(usage, now)) return;
  count(...askKeys(usage, "rating_popup_shown"));
  await chrome.storage.local.set({ usage: markWindowAsked(usage, now) });
  await refreshMenus();
  await openRateWindow();
}

// For automated tests only.
globalThis.imgkeepRunJob = runJob;

// ---- Anonymous daily counts (lib/telemetry.js; on by default, off in Options) ----

let appKey = ANALYTICS.appKey;
let countsQueue = Promise.resolve();
let sendQueue = Promise.resolve();

// On in Options and, on Firefox, allowed by the user in the browser too (asked at install; lib/browser.js).
const countsOn = async () => (await getSettings()).usageCounts !== false && (await countsAllowed());

// Adds to today's counts. When a new day starts, yesterday's counts become one summary to send.
function count(...keys) {
  countsQueue = countsQueue
    .then(async () => {
      if (!(await countsOn())) return;
      const today = dayOf();
      let { counts } = await chrome.storage.local.get("counts");
      if (dayIsOver(counts, today)) {
        await chrome.storage.local.set({ countsOutbox: { day: counts.day, props: summaryProps(counts.c, storeFor(navigator.userAgent)) } });
        counts = null;
      }
      for (const key of keys) counts = addCount(counts, key, today);
      // Yesterday's counts must go once they're the summary: a wake-up that counts nothing used to leave
      // them in place, so every later wake-up sent the same summary again (fixed in 0.10.1).
      if (counts) await chrome.storage.local.set({ counts });
      else await chrome.storage.local.remove("counts");
      // Sending happens on its own queue: a save waits for its count to be stored, never for the network.
      sendQueue = sendQueue.then(sendOutbox).catch(() => {});
    })
    .catch(() => {});
  return countsQueue;
}

// Sends the waiting summary, if any. Kept for another try if it fails (offline); dropped after 7 days.
async function sendOutbox() {
  const { countsOutbox: box } = await chrome.storage.local.get("countsOutbox");
  if (!box) return;
  if (!(await countsAllowed())) return chrome.storage.local.remove("countsOutbox"); // Firefox: permission withdrawn
  const event = summaryEvent(box.props, {
    appVersion: chrome.runtime.getManifest().version,
    locale: chrome.i18n.getUILanguage(),
    isDebug: await isTestCopy(), // development and test copies stay out of the real numbers (lib/browser.js)
  });
  if (await sendSummary(event, appKey)) {
    await chrome.storage.local.set({ countsLastSent: { day: box.day, props: box.props, sentAt: Date.now() } });
    await chrome.storage.local.remove("countsOutbox");
  } else if (Date.now() - new Date(`${box.day}T12:00:00`).getTime() > 7 * DAY) {
    await chrome.storage.local.remove("countsOutbox");
  }
}

// A day may have ended while the browser was closed: check when Imgkeep starts.
const checkCounts = () => count();

function countJob(job, result) {
  if (result.ok && job.origin === "welcome") return count("welcome_saved");
  if (result.ok) {
    const keys = [`save_${job.format}`, `mode_${result.mode}`];
    if (result.resized) keys.push("resized");
    if (result.viaReferer) keys.push("referer_saved");
    if (result.fromOriginal) keys.push(job.original ? "google_full_size" : "original_size");
    const conversion = conversionKey(result.sourceType, job.format);
    if (conversion) keys.push(conversion);
    if (job.origin === "editor") keys.push("more_options_save");
    return count(...keys);
  }
  if (result.reason === "host" && result.referer) return count("site_access_asked", "referer_asked");
  if (result.reason === "host" || result.reason === "page") return count("site_access_asked");
  if (result.reason === "google") return count(`google_asked_${result.step}`);
  if (result.reason === "no-folder" || result.reason === "folder-permission") return count("folder_asked");
  if (result.code === "http") return count("fail_http", httpClassKey(result.detail));
  return count(failureKey(result.code));
}

// Turning counts off drops whatever was counted and not yet sent.
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "sync" && changes.usageCounts?.newValue === false) chrome.storage.local.remove(["counts", "countsOutbox"]);
});

// For automated tests only.
globalThis.imgkeepCount = async (...keys) => {
  await count(...keys);
  await sendQueue;
};
globalThis.imgkeepSetAppKey = (key) => (appKey = key);

// ---- Windows ----

const jobKey = (id) => `job:${id}`;

const WINDOWS = {
  ask: { width: 480, height: 380 },
  copy: { width: 400, height: 220 },
  editor: { width: 600, height: 780 },
  find: { width: 560, height: 560 },
  palette: { width: 500, height: 720 },
};

async function openWindow(page, input) {
  const job = { id: crypto.randomUUID(), pageUrl: "", ...input };
  if (page === "editor") count("more_options");
  if (page === "palette") count(...(input.via === "find" ? ["palette_open", "palette_from_find"] : ["palette_open"]));
  await chrome.storage.session.set({ [jobKey(job.id)]: job });
  await chrome.windows.create({
    url: chrome.runtime.getURL(`${page}.html?job=${encodeURIComponent(job.id)}`),
    type: "popup",
    ...WINDOWS[page],
    focused: true, // the clipboard only takes images from a focused window
  });
  return job.id;
}

const openAsk = (job) => openWindow("ask", job);

// For automated tests only.
globalThis.imgkeepOpenWindow = openWindow;

async function loadJob(jobId) {
  const key = jobKey(jobId);
  const stored = await chrome.storage.session.get(key);
  if (!stored[key]) throw new JobError("expired");
  return stored[key];
}

async function finishJob(jobId) {
  await chrome.storage.session.remove(jobKey(jobId));
  await releaseIfOpen(jobId, { source: true });
}

// More options' choices, checked: windows can only pick from what the UI offers.
function cleanOptions(o = {}) {
  const out = {};
  if (o.maxWidth !== undefined) out.maxWidth = cleanMaxWidth(o.maxWidth);
  if (o.quality !== undefined) out.quality = clampQuality(o.quality, 92);
  if (o.background !== undefined) out.background = cleanColour(o.background);
  if (o.name !== undefined) out.name = String(o.name).slice(0, 200);
  return out;
}

const WINDOW_FORMATS = ["png", "jpg", "webp", "avif", "apng", "ico", "bmp"];
const PALETTE_KINDS = ["png", "gpl", "ase"];

// Converts a window's image without saving it and returns the file as a data: URL (preview, clipboard).
async function convertForWindow(jobId, format, options) {
  if (!WINDOW_FORMATS.includes(format)) throw new JobError("unknown", `Unknown format ${format}`);
  const job = await loadJob(jobId);
  if (job.url.startsWith("blob:")) return { ok: false, reason: "error", code: "blob" };
  const run = { id: crypto.randomUUID(), sourceId: jobId, url: job.url, original: job.original, pageUrl: job.pageUrl, format, options: cleanOptions(options) };
  const conv = await convertJob(run, await getSettings(), "data");
  releaseIfOpen(run.id);
  return conv.ok ? conv : failure(job, conv);
}

// Requests from the extension's own windows.
const windowHandlers = {
  // Try again (e.g. after site access was granted). A new need for a decision updates the stored job.
  async retry({ jobId }, format) {
    const job = await loadJob(jobId);
    const result = await runJob({ ...job, format: format || job.format }, { interactive: false });
    if (!result.ok) await chrome.storage.session.set({ [jobKey(jobId)]: { ...job, ...result } });
    return result;
  },

  original({ jobId }) {
    return windowHandlers.retry({ jobId }, "original");
  },

  // Google Images: "Save the small copy". Remembered, so Imgkeep doesn't ask again (Options → Original size
  // clears it).
  async googleSmall({ jobId }) {
    await chrome.storage.local.set({ googleSmall: true });
    count("google_small");
    return windowHandlers.retry({ jobId });
  },

  // The converted file, for writing into the folder from the ask window.
  async blobFor({ jobId }) {
    const job = await loadJob(jobId);
    let res = await toOffscreen({ type: "take", jobId });
    if (!res.ok && res.code === "expired") {
      const conv = await convertJob(job, await getSettings(), "none");
      if (!conv.ok) return conv;
      res = await toOffscreen({ type: "take", jobId });
    }
    return res.ok ? { ok: true, dataUrl: res.dataUrl, target: job.target } : res;
  },

  // More options: the result for the chosen settings, with its real size.
  preview({ jobId, format, options }) {
    return convertForWindow(jobId, format, options);
  },

  // Copy as PNG: the PNG bytes for the window to put on the clipboard.
  copy({ jobId, options }) {
    return convertForWindow(jobId, "png", options);
  },

  // More options → Save: a normal save with the window's choices. Needs for a decision open the ask window.
  async save({ jobId, format, options }) {
    if (!WINDOW_FORMATS.includes(format)) throw new JobError("unknown", `Unknown format ${format}`);
    const job = await loadJob(jobId);
    return runJob({ url: job.url, original: job.original, pageUrl: job.pageUrl, pageTitle: job.pageTitle, format, options: cleanOptions(options), sourceId: jobId, origin: "editor" });
  },

  // Copy failed: save the same image as PNG the usual way instead.
  async savePng({ jobId, options }) {
    const job = await loadJob(jobId);
    return runJob({ url: job.url, original: job.original, pageUrl: job.pageUrl, pageTitle: job.pageTitle, format: "png", options: cleanOptions(options), sourceId: jobId });
  },

  // The window's job, for windows that open before anything was converted.
  async job({ jobId }) {
    const { id, url, pageUrl } = await loadJob(jobId);
    return { ok: true, id, url, pageUrl, settings: await getSettings() };
  },

  // Find image: what this window is for (turn on, pick, nothing found, or couldn't look).
  async finderJob({ jobId }) {
    const { mode, candidates = [], pageUrl, via = "menu" } = await loadJob(jobId);
    return { ok: true, mode, pageUrl, via, candidates: candidates.map(({ url, width, height }) => ({ url, width, height })) };
  },

  // Find image: the user picked one of the images found on screen. Only an index comes from the window;
  // the address is the one the finder stored.
  async pickImage({ jobId, index }) {
    const job = await loadJob(jobId);
    const pick = job.candidates?.[Number(index)];
    if (!pick) return { ok: false, code: "expired" };
    await openWindow("editor", { url: pick.url, pageUrl: job.pageUrl, via: "find" });
    return { ok: true };
  },

  // Find image: turned on from its window (the window asked the browser, which needs the click).
  async finderTurnedOn() {
    if (await findTurnedOn()) count("find_enabled");
    return { ok: true, on: await findTurnedOn() };
  },

  // A blob: image after its page was allowed: open the window it was for, or save it.
  async pageAllowed({ jobId }) {
    const job = await loadJob(jobId);
    if (!job.action) return windowHandlers.retry({ jobId });
    const page = await pageImage(job);
    if (!page.url) return { ok: false, reason: "error", code: page.code || "blob" };
    await openWindow(job.action, { url: page.url, pageUrl: job.pageUrl });
    return { ok: true, opened: true };
  },

  // More options → Get colour palette: the same image in the palette window.
  async openPalette({ jobId }) {
    const { url, pageUrl, via } = await loadJob(jobId);
    await openWindow("palette", { url, pageUrl, via });
    return { ok: true };
  },

  // Get colour palette: the image's main colours (for 5, 8 and 12) and a small preview.
  async palette({ jobId }) {
    const job = await loadJob(jobId);
    if (job.url.startsWith("blob:")) return { ok: false, reason: "error", code: "blob" };
    const res = await toOffscreen({ type: "palette", jobId, url: job.url, original: originalFor(job, await getSettings()) });
    if (!res.ok) {
      const result = await failure(job, res);
      count(result.reason === "host" ? "site_access_asked" : failureKey(res.code));
      return result;
    }
    await chrome.storage.session.set({ [jobKey(jobId)]: { ...job, width: res.width, height: res.height } });
    return res;
  },

  // Get colour palette → Save: a PNG swatch strip, a .gpl or an .ase file, named like the image plus
  // "-palette", saved the way the user saves images (Downloads, the chosen folder, or asking where).
  async savePalette({ jobId, kind, hexes }) {
    if (!PALETTE_KINDS.includes(kind)) throw new JobError("unknown", `Unknown palette file ${kind}`);
    const job = await loadJob(jobId);
    const clean = cleanHexes(hexes);
    if (!clean.length) throw new JobError("unknown", "No colours");
    const settings = await getSettings();
    const base = buildTarget({ settings, url: job.url, width: job.width, height: job.height, ext: kind });
    const target = { ...base, name: `${base.name}-palette` };
    const run = crypto.randomUUID();
    let mode = settings.saveMode;
    const file = await toOffscreen({ type: "swatchFile", jobId: run, kind, hexes: clean, name: target.name, want: mode === "folder" ? "none" : "url" });
    if (!file.ok) return { ok: false, reason: "error", code: file.code, detail: file.detail };
    let result;
    if (mode === "folder") {
      const w = await toOffscreen({ type: "write", jobId: run, ...target });
      if (w.ok) result = { ok: true, mode, path: w.path };
      else {
        // No folder, or the browser wants it allowed again: a palette is small, so it goes to Downloads instead.
        const again = await toOffscreen({ type: "take", jobId: run });
        if (!again.ok) return { ok: false, reason: "error", code: again.code };
        mode = "downloads";
        const downloadId = await download({ url: again.dataUrl, filename: targetPath(target), saveAs: false });
        result = { ok: true, mode, downloadId, filename: targetPath(target), folderFallback: true };
      }
    } else {
      const downloadId = await download({ url: file.url, filename: targetPath(target), saveAs: mode === "ask" });
      result = { ok: true, mode, downloadId, filename: targetPath(target) };
      if (file.url.startsWith("blob:")) blobDownloads.set(downloadId, run); // kept until the download ends
    }
    if (!file.url?.startsWith("blob:")) releaseIfOpen(run);
    count(`palette_save_${kind}`);
    return result;
  },

  // Open the image itself in a new tab (only web addresses).
  async openSource({ jobId }) {
    const job = await loadJob(jobId);
    if (!/^https?:/i.test(job.url)) return { ok: false };
    await chrome.tabs.create({ url: job.url });
    return { ok: true };
  },

  async done({ jobId }) {
    await finishJob(jobId);
    return { ok: true };
  },
};

// Only the extension's own pages may send these, and only about jobs started from the menu:
// a message names a job id, never a URL to fetch.
const fromOwnPage = (sender) => sender.id === chrome.runtime.id && sender.url?.startsWith(chrome.runtime.getURL(""));

// The rating ask, from any of the extension's windows (no job needed).
const reviewHandlers = {
  // The shortcut turned on for all sites from the welcome page.
  async turnedOnFromWelcome() {
    count("welcome_turned_on");
    return { ok: true };
  },
  // Show the ask in this window? Once a round, the first time it's ready.
  async shouldAskRating() {
    await usageQueue; // a use counted just now may be what makes it due
    const usage = await getUsage();
    if (!windowCanAsk(usage, Date.now())) return { ok: true, show: false };
    count(...askKeys(usage, "rating_window_shown"));
    await chrome.storage.local.set({ usage: markWindowAsked(usage, Date.now()) });
    await refreshMenus();
    return { ok: true, show: true, uses: usage.uses };
  },

  // How many images Imgkeep has saved or copied here (for the ask's first line). A number, nothing else.
  async ratingUses() {
    await usageQueue;
    return { ok: true, uses: (await getUsage()).uses || 0 };
  },

  // "rate" opens the store's review page for this browser and "no" (Don't ask again) closes the ask: either way
  // it's done. "later" closes it until the next round, or for good after the last one.
  async review({ action }) {
    const usage = await getUsage();
    const answer = ["rate", "no", "later"].includes(action) ? action : "no";
    await chrome.storage.local.set({ usage: answer === "later" ? laterAsk(usage, Date.now()) : finishAsk(usage, answer) });
    await refreshMenus();
    count(`rating_${answer}`);
    if (action === "rate") await chrome.tabs.create({ url: reviewUrl(navigator.userAgent) });
    return { ok: true };
  },

  // Counts only the windows know about: a site allowed from a window, a copy the clipboard refused.
  async count({ key }) {
    if (["site_access_allowed", "fail_copy", "palette_copy_one", "palette_copy_all"].includes(key)) count(key);
    return { ok: true };
  },

  // A copy reached the clipboard (copies happen in the windows, not here).
  async copied() {
    count("copy");
    await countUse(true);
    return { ok: true };
  },
};

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg?.target !== "background" || !fromOwnPage(sender)) return false;
  const handler = Object.hasOwn(reviewHandlers, msg.type)
    ? reviewHandlers[msg.type]
    : Object.hasOwn(windowHandlers, msg.type) && typeof msg.jobId === "string"
      ? windowHandlers[msg.type]
      : null;
  if (!handler) return false;
  handler(msg)
    .then(sendResponse)
    .catch((e) => sendResponse({ ok: false, reason: "error", code: e.code || "unknown", detail: e.detail || e.message || "" }));
  return true;
});
