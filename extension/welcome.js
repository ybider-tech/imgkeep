// The welcome page (since 0.17.0), opened once after a new install (never after an update). A sample picture to try
// the right-click menu and Alt+S on, here and now. The page is one of Imgkeep's own, so it loads nothing from the
// web. The background tells it when a save from this page is done, and asks it which picture is under the pointer
// when Alt+S is pressed here (no permission needed: it's Imgkeep's own page).

import { t, localisePage } from "./lib/i18n.js";

localisePage();

const $ = (id) => document.getElementById(id);
const sample = $("sample");
const FIND_PERMISSIONS = { permissions: ["activeTab", "scripting"] };

// The shortcut as this browser shows it ("Alt+S", "⌥S", Firefox's "Alt+Shift+S"), or none if the user removed it.
const shortcut = await chrome.commands
  .getAll()
  .then((all) => all.find((c) => c.name === "save-image")?.shortcut || "")
  .catch(() => "");
const kbd = (text) => Object.assign(document.createElement("kbd"), { textContent: text });
// A message with the shortcut in a <kbd>, wherever the translation puts it.
function withKey(key, label) {
  const marker = "\uE000"; // as in richText (lib/i18n.js): the browser drops some characters, not this one
  const [before, after = ""] = t(key, [marker]).split(marker);
  return [before, kbd(label), after];
}
if (shortcut) {
  $("keyTitle").replaceChildren(...withKey("welcomeKeyTitle", shortcut));
  $("keyBody").textContent = t("welcomeKeyBody");
  $("turnOnBody").replaceChildren(...withKey("welcomeTurnOnBody", shortcut));
} else {
  $("stepKey").hidden = true;
  $("turnOn").hidden = true;
}

// The picture under the pointer, for Alt+S on this page.
let hovered = null;
sample.addEventListener("mouseenter", () => (hovered = sample));
sample.addEventListener("mouseleave", () => (hovered = null));

const status = $("status");
function say(text, kind) {
  status.textContent = text;
  status.className = kind || "";
}

// Messages name the tab they're for: another welcome page in another tab stays quiet.
const ownTab = await chrome.tabs.getCurrent().catch(() => null);
chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg?.target !== "welcome" || msg.tabId !== ownTab?.id) return false;
  if (msg.type === "pointer") {
    sendResponse({ here: true, url: hovered ? hovered.currentSrc || hovered.src : null });
    return false;
  }
  if (msg.type === "saved") {
    if (msg.ok) {
      say(t("welcomeSaved", [msg.format.toUpperCase()]), "ok");
      const step = $(msg.via === "shortcut" ? "stepKey" : "stepMenu");
      step.querySelector("h2").classList.add("done");
    } else if (msg.reason === "error") {
      say(t("welcomeFailed"), "error");
    } else {
      say(""); // a question opened in Imgkeep's window (a folder to choose, for example)
    }
  }
  if (msg.type === "nothing") say(t("welcomePointFirst"));
  if (msg.type === "toolbar") say(t("welcomeToolbar"), "ok");
  return false;
});

// The shortcut and the toolbar button on other sites use Find image here's optional permissions.
async function showTurnOn() {
  if (!shortcut) return;
  const on = await chrome.permissions.contains(FIND_PERMISSIONS).catch(() => false);
  $("turnOn").hidden = on;
}
$("turnOnButton").addEventListener("click", async () => {
  const granted = await chrome.permissions.request(FIND_PERMISSIONS).catch(() => false);
  if (granted) chrome.runtime.sendMessage({ target: "background", type: "turnedOnFromWelcome" }).catch(() => {});
  await showTurnOn();
});
await showTurnOn();

// The pin tip, until Imgkeep is on the toolbar (Chrome and Edge can tell; Firefox can't, so it stays).
async function showPin() {
  const settings = await chrome.action?.getUserSettings?.().catch(() => null);
  $("pin").hidden = settings?.isOnToolbar === true;
  return settings;
}
if (await showPin()) {
  const timer = setInterval(async () => {
    if ((await showPin())?.isOnToolbar) clearInterval(timer);
  }, 2000);
}

$("options").addEventListener("click", () => chrome.runtime.openOptionsPage());
