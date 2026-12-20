// Settings, output formats and file-name templating.
// Pure helpers (no chrome.* at import time) so tests can import this file in Node.

// Set to a waitlist URL to show "Get notified" on the Options page. Empty = hidden.
export const PRO_WAITLIST_URL = "https://imgkeep.app/pro.html";

export const DEFAULTS = {
  saveMode: "downloads", // "downloads" | "folder" | "ask"
  subfolder: "",
  filenameTemplate: "{name}",
  jpgQuality: 92,
  webpQuality: 90,
  jpgBackground: "#ffffff",
  maxWidth: 0, // pixels; 0 keeps every image's own size
  originalSize: false, // save the full-size file when the site's image service has one (lib/cdn-rules.js)
  usageCounts: true, // the anonymous daily summary (lib/telemetry.js); one click off in Options
};

export const FORMATS = {
  png: { mime: "image/png", ext: "png", label: "PNG" },
  jpg: { mime: "image/jpeg", ext: "jpg", label: "JPG" },
  webp: { mime: "image/webp", ext: "webp", label: "WebP" },
  // GIF keeps animation: animated WebP/AVIF/APNG are re-encoded frame by frame, GIFs are kept as they are.
  gif: { mime: "image/gif", ext: "gif", label: "GIF", animated: true },
  // PDF: one page, exactly the image. Uses the JPG quality setting for photos.
  pdf: { mime: "application/pdf", ext: "pdf", label: "PDF" },
  // ICO (More options only): 16, 32 and 48 px, plus 256 px for big images, in one icon file.
  ico: { mime: "image/x-icon", ext: "ico", label: "ICO" },
  // BMP (More options only): 24-bit; transparent areas get the background colour, like JPG.
  bmp: { mime: "image/bmp", ext: "bmp", label: "BMP" },
  // AVIF (More options only): libavif compiled to WebAssembly (vendor/avif). Transparency kept.
  avif: { mime: "image/avif", ext: "avif", label: "AVIF" },
  // APNG (More options only, since 0.15.0): animated PNG, every frame in full colour with transparency; saved as .png.
  apng: { mime: "image/apng", ext: "png", label: "APNG", animated: true },
};

// Caps for making GIFs, so a huge animation can't hang the browser. Over a cap → "too-large".
export const GIF_LIMITS = {
  maxFrames: 600,
  maxTotalPixels: 150_000_000, // source width × height × frames
  maxWidth: 800, // wider animations are scaled down, keeping their shape
  timeoutMs: 90_000, // stop an encode that takes longer than this → "timeout"
};

// Extensions we trust when saving the original file as-is.
const IMAGE_EXTS = ["png", "jpg", "jpeg", "jfif", "gif", "webp", "avif", "svg", "bmp", "ico", "tif", "tiff", "apng", "heic"];
const MIME_EXTS = { "image/jpeg": "jpg", "image/svg+xml": "svg", "image/x-icon": "ico", "image/vnd.microsoft.icon": "ico" };

export async function getSettings() {
  const stored = await chrome.storage.sync.get(DEFAULTS);
  return { ...DEFAULTS, ...stored };
}

// A colour from <input type="color">: "#rrggbb", anything else falls back.
export function cleanColour(value, fallback = DEFAULTS.jpgBackground) {
  return /^#[0-9a-f]{6}$/i.test(String(value ?? "")) ? String(value).toLowerCase() : fallback;
}

export function clampQuality(value, fallback) {
  const n = Math.round(Number(value));
  return Number.isFinite(n) ? Math.min(100, Math.max(50, n)) : fallback;
}

function lastSegment(url) {
  try {
    const u = new URL(url);
    // Also the extension's own packaged pictures (the welcome page's sample, since 0.17.0).
    if (!["http:", "https:", "file:", "chrome-extension:", "moz-extension:"].includes(u.protocol)) return "";
    const seg = u.pathname.split("/").filter(Boolean).pop() || "";
    try { return decodeURIComponent(seg); } catch { return seg; }
  } catch {
    return "";
  }
}

// {name}: last path segment without its extension; "image" for data:/blob: URLs.
export function nameFromUrl(url) {
  const seg = lastSegment(url);
  const dot = seg.lastIndexOf(".");
  const base = dot > 0 ? seg.slice(0, dot) : seg;
  return base.trim() || "image";
}

// {host}: hostname without a leading "www."; empty for data:/blob: URLs.
export function hostFromUrl(url) {
  try {
    const u = new URL(url);
    if (u.protocol === "blob:") return hostFromUrl(u.pathname);
    return u.hostname.replace(/^www\./i, "");
  } catch {
    return "";
  }
}

// Extension for "Original format": from the URL path, or the MIME type of a data: URL.
export function extFromUrl(url) {
  const data = /^data:(image\/[a-z0-9.+-]+)/i.exec(url);
  if (data) {
    const mime = data[1].toLowerCase();
    return MIME_EXTS[mime] || mime.split("/")[1].replace(/\+.*$/, "");
  }
  const seg = lastSegment(url);
  const dot = seg.lastIndexOf(".");
  const ext = dot > 0 ? seg.slice(dot + 1).toLowerCase() : "";
  return IMAGE_EXTS.includes(ext) ? (ext === "jpeg" || ext === "jfif" ? "jpg" : ext) : "";
}

const pad = (n, len = 2) => String(n).padStart(len, "0");

// {original}: the file's own name on the site, with its extension ("summer-banner.webp"); empty for data:/blob:.
export function originalName(url) {
  const seg = lastSegment(url).trim();
  return seg.includes(".") ? seg : "";
}

// Does a template (file name or subfolder) use {n}? Then a number is used up for this save.
export const usesNumber = (settings) => /\{n\}/.test(`${settings.filenameTemplate || ""}${settings.subfolder || ""}`);

// url: the image's address. pageUrl and title: the page it was on ({site}, {title}; {title} is known only where
// the browser lets Imgkeep see the page's title, otherwise empty). n: this save's number, when {n} is used.
export function tokensFor({ url, pageUrl = "", title = "", n, width, height, now = new Date() }) {
  return {
    name: nameFromUrl(url),
    host: hostFromUrl(url),
    site: /^https?:/i.test(pageUrl) ? hostFromUrl(pageUrl) : "",
    title: String(title || "").trim(),
    original: originalName(url),
    n: n ? String(n) : "",
    date: `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`,
    time: `${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`,
    w: width ? String(width) : "",
    h: height ? String(height) : "",
  };
}

export function fillTemplate(template, tokens) {
  let out = String(template ?? "");
  // Without known dimensions (Original format), drop "{w}x{h}" as a unit.
  if (!tokens.w || !tokens.h) out = out.replace(/\{w\}x\{h\}/g, "{w}");
  // Empty tokens become a marker, then take their leading separator with them ("photo-{host}" -> "photo").
  out = out.replace(/\{(name|host|site|title|original|n|date|time|w|h)\}/g, (_, key) => tokens[key] || "\u0000");
  return out.replace(/[-_ ]*\u0000/g, "").replace(/^[-_ ]+/, "");
}

const RESERVED = /^(con|prn|aux|nul|com[0-9]|lpt[0-9])$/i;

// Make one path segment safe on Windows and macOS.
export function sanitizeSegment(text) {
  let s = String(text ?? "")
    .replace(/[<>:"/\\|?*\u0000-\u001f\u007f]/g, "")
    .replace(/\s+/g, " ")
    .replace(/^[\s.]+|[\s.]+$/g, "");
  if (s.length > 120) s = s.slice(0, 120).replace(/[\s.]+$/g, "");
  if (RESERVED.test(s)) s += "_";
  return s;
}

// Returns { dirs: ["Imgkeep", "example.com"], name: "photo-320x200", ext: "png" }.
// `sample` overrides tokens (the Options preview uses it instead of a real URL).
// `name` (typed in More options) replaces the name template; the subfolder still applies.
export function buildTarget({ settings, url, pageUrl, title, n, width, height, ext, now, sample, name: typedName }) {
  const tokens = { ...tokensFor({ url, pageUrl, title, n, width, height, now }), ...sample };
  const dirs = String(settings.subfolder || "")
    .split("/")
    .map((part) => sanitizeSegment(fillTemplate(part, tokens)))
    .filter(Boolean);
  const name =
    sanitizeSegment(String(typedName ?? "").replace(/\.(png|jpe?g|jfif|webp|gif|pdf|avif|ico|bmp)$/i, "")) ||
    sanitizeSegment(fillTemplate(settings.filenameTemplate || "{name}", tokens)) ||
    sanitizeSegment(tokens.name) ||
    "image";
  return { dirs, name, ext };
}

export function targetPath({ dirs, name, ext }) {
  return [...dirs, ext ? `${name}.${ext}` : name].join("/");
}
