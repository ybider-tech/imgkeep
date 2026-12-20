# Microsoft Edge Add-ons listing: Imgkeep 0.8.0

Live: https://microsoftedge.microsoft.com/addons/detail/kokbmagcbobpjclpidebikeklmpafhhd (approved 2026-09-29, category Photos)

Same package as the Chrome Web Store (`dist/imgkeep-0.4.0.zip`). Submit through Microsoft Partner Center: https://partner.microsoft.com/dashboard/microsoftedge/overview

## Properties
- **Category:** Photos (if it isn't offered, Productivity)
- **Privacy policy required?** Yes. URL: https://imgkeep.app/privacy.html
- **Website URL:** https://imgkeep.app
- **Support contact:** https://imgkeep.app/support.html (email helloimgkeep@gmail.com)
- **Mature content:** No

## Store listing (English)
- **Display name:** comes from the Edge package (`scripts/build-edge.mjs`, `store/edge-names.json` since 0.15.2): Save image as PNG, JPG or WebP - Imgkeep. Since 0.12.0: Edge rejected 0.11.0 on 2026-11-03 under policy 1.1.2, "The title contains excessive search terms", for the five-format name Chrome and Firefox keep. If this one is rejected too, the fallback is "Save and convert images - Imgkeep".
- **Store logo (300×300):** `store/edge-logo-300.png`
- **Small promotional tile (440×280):** `store/promo-tile-440x280.png`
- **Screenshots (1280×800):** `store/screenshot-1-menu.png`, `store/screenshot-2-options.png`, `store/screenshot-3-trust.png`, `store/screenshot-4-site-access.png`, `store/screenshot-6-find.png`, `store/screenshot-7-palette.png` (0.11.0: add 6 and 7; Edge allows 10)
- **YouTube video URL:** https://youtu.be/A0kO0Whgqhs (the 30 s brand tour; Edge still shows the old demo https://youtu.be/QZfq5xLYdmo. Change it once 0.12.0 is approved, as a listing update, in every language.)
- **Search terms** (7 max, ≤30 characters each, ≤21 words in total; these are 21):
  1. save image as png
  2. save image as jpg
  3. webp to jpg
  4. webp to png
  5. image converter
  6. avif to jpg
  7. webp converter

  Proposed 2026-11-26 (store/listing-keywords-report.md), a Partner Center edit you make: "image color palette" → "image converter" (Edge's own suggestion for "image conv"), "converter" → "webp converter" (Trends; Brazil). Before: 5. image color palette, 7. converter.
- **Short description** (0.15.2, from the manifest): Convert WebP and AVIF to JPG or PNG from the right-click menu, or save any image as PDF or GIF. On your device, no uploads.
- **Description:** v11 is `storeDescription` in store/i18n/<lang>.json (browser-neutral); the block below is the old v10 English.

### Description
```text
Imgkeep is a free image converter for your right-click menu. Save any image as PNG, JPG, WebP, GIF or PDF, take its colour palette, convert WebP and AVIF, and save photos even on sites that hide them from the right-click.

Right-click an image → Imgkeep → choose your format. It's saved straight to your chosen folder, or copy it as PNG and paste it into another app. Images are converted on your computer: no uploads, no account.

WORKS WHERE RIGHT-CLICK DOESN'T

On sites like Instagram and Pinterest, a layer over the photo stops the browser's own "Save image as" from reaching it. Right-click over the photo and choose "Imgkeep: Find image here": Imgkeep finds the image behind the layer, at its largest available size. If it isn't sure which image you meant, it shows you the images on screen to pick from.

Find image here is off until you turn it on, in Options or the first time you use it. It looks at the current page only when you ask, and never changes it.

CONVERT WEBP AND AVIF TO PNG OR JPG

Many sites now use WebP and AVIF images, which other apps often can't open. Imgkeep saves them in a format that works wherever you need it.

• Standard image files: JPGs are saved as .jpg, not .jfif. SVG and data: images work too.
• Keep animations moving: animated WebP, AVIF and APNG become a GIF that keeps its timing and transparency. Animated GIFs are saved unchanged.
• Save as PDF: a one-page PDF sized to the image, transparency kept. Useful for receipts, documents and sharing.
• Copy as PNG: put the image on your clipboard as a real PNG, transparency kept, and paste it straight into a design or slide tool like Canva or Google Slides.
• Save as AVIF: in More options, files often half the size of a JPG that looks the same, transparency kept.
• Icons and bitmaps: in More options, save as ICO (16 to 256 px in one file, for desktop shortcuts and favicons) or BMP.
• Keep the original: save the image in its original format when you don't need a conversion.

TAKE THE COLOURS FROM ANY IMAGE

Right-click an image → Imgkeep → Get colour palette. See its main colours, largest first, and click one to copy it as HEX, RGB or HSL.

• Copy all at once as CSS variables, a Tailwind snippet, JSON or a plain list.
• Save the palette as a PNG swatch strip, a .gpl file for GIMP or an .ase file for Adobe apps.
• Works with Find image here, so you can take colours from photos on sites like Instagram and Pinterest that block the right-click.
• Worked out on your computer. The image and its colours never leave it.

RESIZE IMAGES AND CONTROL QUALITY

• Resize automatically: set a maximum width in Options. Larger images scale down proportionally; smaller ones are never enlarged.
• Preview before saving: More options shows the result's size in pixels and kilobytes. Choose format, width, quality, background and file name for that image.
• Adjust quality: JPG and WebP quality sliders, and a background colour for transparent images saved as JPG.

CHOOSE YOUR FOLDERS AND FILE NAMES

• Save to your folder: choose a folder once, use your browser's Downloads folder, or ask every time. Organise images into subfolders like Imgkeep/{host}.
• Custom file names: build names from {name}, {host}, {date}, {time}, {w} and {h}, e.g. {name}-{w}x{h}.
• Never overwrites: if a file with the same name exists, the new one gets a number like " (1)".

LOCAL CONVERSION AND ACCESS YOU CONTROL

• No uploads: images are converted on your computer. No account.
• No background page reading: Imgkeep looks at a page only when you ask it to find an image there, and never changes a page.
• Four permissions only: contextMenus, downloads, storage, offscreen. Two more, activeTab and scripting, only if you turn on Find image here.
• One anonymous daily summary: usage counts and failures, like "12 saves as JPG, 1 failed", so we know what to improve. Never images, website addresses or file names. One click in Options turns it off.
• Open source under the MIT licence, with no build step: the code you read is the code that runs. The one compiled part, the AVIF encoder, is the open-source libavif, unchanged and checked by its fingerprint.
• Free, with no limits: no ads, no welcome tabs, and one request for a rating, ever. Every feature available today stays free, including colour palettes.

WHEN A SITE BLOCKS AN IMAGE

A few sites stop other sites from reading their images. Only then, and only after you click to allow it, Imgkeep asks your browser for access to that one site. You can remove it any time in Options. Or choose "Save original format instead".

Suggest features and vote on ideas: https://imgkeep.app/ideas.html
```

## Notes for certification
```text
Imgkeep adds a right-click menu on images ("Imgkeep" → PNG, JPG, WebP, GIF, PDF, Original format, Copy as PNG, Get colour palette, More options…). To test: right-click any image on any website and pick a format; the file is saved to Downloads. "Copy as PNG" opens a small window that copies the image to the clipboard and closes itself. "More options…" opens a window with a preview, where you can pick format, maximum width, quality and file name before saving.

Permissions: contextMenus (the menu), downloads (saving files), storage (settings), offscreen (a hidden page with a canvas to convert the image locally). Optional host access is requested for one site at a time, only when that site blocks cross-site image reads and only after the user clicks "Allow and save". No declared content scripts and no remote code (the optional Find image feature, below, runs one packaged function only when the user clicks it). One anonymous daily summary of feature use (counts only, no URLs or file names) is sent to Aptabase (eu.aptabase.com); it can be turned off in Options. Source code: https://github.com/ybider-tech/imgkeep

New in 0.6.1: the extension name now starts with what it does ("Save image as PNG, JPG, WebP, GIF or PDF — Imgkeep"). Menu items added since a user's previous version show "✨ New" for 30 days after an update. After at least 15 successful saves over 7 days, Imgkeep asks once for a rating (in its own window after a copy or save, and as a menu item for up to 14 days); "No thanks" ends it for good. No incentives. These counts stay in the extension's local storage and are never sent anywhere. Options has "What's new" and "Rate Imgkeep" links.

New in 0.7.0: an anonymous daily usage summary, on by default and switched off with one click in Options ("Anonymous usage counts", which also shows exactly what was counted and sent). Once a day the extension sends one event to Aptabase (https://eu.aptabase.com/api/v0/event, an open-source analytics service hosted in the EU) with the previous day's totals: saves per format and save mode, failures by error type, copies, and similar counts, plus version, browser and language. It never contains image or page URLs, site or file names, or any identifier; each summary has a new random session id. This was announced on imgkeep.app and in the privacy policy before this version. The code is in extension/lib/telemetry.js (one fetch, to that one address). Also new: the format used last appears at the top of the right-click submenu, e.g. "JPG (last used)".

New in 0.8.0: "Imgkeep: Find image here", a right-click item shown only on sites that cover their images with another layer (Instagram, Pinterest, Facebook, X, Tumblr, Flickr, Threads). It uses two OPTIONAL permissions, activeTab and scripting, which stay off until the user turns them on (in Options or the first time they use it). When clicked, it runs a packaged function once in that tab that reads the addresses of the images on screen, then opens the chosen one in the extension's own window to save. It never changes the page. To test: turn it on in Options → "Images that sites cover", open an Instagram profile, right-click a photo, choose "Imgkeep: Find image here".

New in 0.8.1: the anonymous daily summary also counts conversions by the original's format and the chosen one (for example webp_to_jpg), read from the image's bytes. Still no URLs, site or file names. Listed in the privacy policy.

New in 0.10.0: More options can save as AVIF. Browsers can't encode AVIF, so the package includes libavif 1.0.1 (with libaom) compiled to WebAssembly, unchanged from the open-source npm package @jsquash/avif 2.1.1, in extension/vendor/avif with its licences and a README giving SHA-256 checksums to compare with the published package. The manifest therefore sets content_security_policy extension_pages to "script-src 'self' 'wasm-unsafe-eval'; object-src 'self'" (WebAssembly only; no remote code, no eval). The encoder is loaded only by offscreen.js, only when the user saves as AVIF, and offscreen.js reads the .wasm from inside the package and passes it in, so the encoder's loader makes no network request. No new permission. To test: right-click an image, Imgkeep: Save image as → More options…, Format → AVIF, Save.

New in 0.9.0: More options can save as ICO (16/32/48/256 px PNGs in one icon file, written by extension/lib/ico.js) and BMP (24-bit, extension/lib/bmp.js); both are small hand-written encoders, no library. The anonymous daily summary goes to PostHog's EU cloud (https://eu.i.posthog.com/i/v0/e/) instead of Aptabase; same counts, still one request a day from extension/lib/telemetry.js. Each summary is an anonymous event with a new random id ($process_person_profile: false) and location lookup turned off ($geoip_disable: true); the project discards IP addresses. Announced on imgkeep.app before this version.

New in 0.7.1: after an uninstall, the browser opens a short, optional Google Form asking why (chrome.runtime.setUninstallURL). Only the extension version is in the form's address; the form collects no email addresses. No new permission.

Imgkeep is also on the Chrome Web Store (https://chromewebstore.google.com/detail/fkclfgbmjaafglfifenonfcahfdmajbl) and Firefox Add-ons (https://addons.mozilla.org/firefox/addon/imgkeep/), both at 0.12.0.

New in 0.11.0: "Get colour palette" in the right-click menu (and as a button in More options). It opens the extension's own window with the image's main colours, worked out locally from the same image fetch and offscreen canvas the conversions use. Clicking a colour copies its value to the clipboard from that focused window (no clipboard permission); palettes can be saved as a PNG, a .gpl or an .ase file through downloads. No new permission and no new network request. The menu's name is now just "Imgkeep". The daily summary counts palettes opened, copied and saved (never the colours), listed in the privacy policy.

New in 0.12.0 (resubmission after the 2026-11-03 certification report, policy 1.1.2, "The title contains excessive search terms"): the Edge title is now shorter in every language, "Save image as PNG, JPG or WebP - Imgkeep" (it listed five formats before). Also: the extension and its listing are in 50 languages; images that exist only inside their page (blob: links, as on WhatsApp Web) can be saved by reading that one image in the page, using the optional scripting permission plus access to that one site, both asked for only when the user clicks "Allow" in Imgkeep's window. No new required permission. New listing images.

New in 0.16.0: (1) On Google Images search pages, saving one of Google's small preview copies first finds the full-size picture's address in the Google page itself: with the OPTIONAL scripting permission and access to that Google site (asked first, in the extension's own window), a packaged function runs once in that tab and returns that one address. The full-size picture is then fetched; if its website blocks cross-site reads, the user is asked for access to all websites (the manifest's existing optional http://*/*, https://*/*) or to just that site, or can keep the small copy. To test: search Google Images, right-click a result, choose JPG, allow when asked. (2) Find image here, Alt+S and the toolbar button also read pictures drawn on a <canvas> (PDF viewers, online magazines) with toDataURL; nothing is changed on the page. No new required permissions. Privacy policy updated (https://imgkeep.app/privacy.html).

New in 0.17.0: after a new install (not after updates), the extension opens its own packaged page, welcome.html, once. It has a sample picture (welcome/sunset.webp, packaged) to try the right-click menu and the Alt+S shortcut on, a button to turn on the optional activeTab + scripting permissions for the shortcut on other sites (the browser's own permission prompt), a tip to pin the toolbar button, and a button to open Options. The page loads nothing from the web. To test: install the package; the page opens; right-click the picture, choose Imgkeep, then JPG. No new permissions. Privacy policy updated (https://imgkeep.app/privacy.html).
```
