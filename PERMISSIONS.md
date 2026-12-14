# Permissions

Imgkeep asks for as little as it can. This table lists everything in `extension/manifest.json`.
`npm test` fails if the manifest ever differs from it.

| Permission | Type | Why Imgkeep needs it | Since |
|---|---|---|---|
| `contextMenus` | Required | Adds "Imgkeep" (PNG, JPG, WebP, GIF, PDF, Original format, Copy as PNG, Get colour palette, More options…) to the right-click menu on images. | 0.3.0 |
| `downloads` | Required | Saves files through Chrome's downloads with your subfolder and file name, never overwriting (`conflictAction: "uniquify"`). | 0.3.0 |
| `storage` | Required | Keeps your settings in Chrome sync storage, a pending save in session storage while one of Imgkeep's small windows is open, the format and width you last used in More options, a count of saves for the one-time rating ask and the "New" menu labels, and today's anonymous usage counts until they're sent as the one daily summary (off in Options), in local storage. Nothing else in storage is sent anywhere. | 0.3.0 |
| `offscreen` | Required | A hidden extension page with a canvas, to decode and re-encode the image on your computer and write into your chosen folder. Service workers have no canvas. | 0.3.0 |
| `activeTab` | Optional, off until turned on | For **Find image here** on sites that cover their images (Instagram, Pinterest…), and since 0.15.0 for the keyboard shortcut (Alt+S; Alt+Shift+S in Firefox) and the toolbar button on any site. When you click that menu item, press the shortcut or click the button, the browser lets Imgkeep look at that one tab, at that moment. Turned on in Options → Images that sites cover, or the first time you use it. No install warning. | 0.8.0 |
| `scripting` | Optional, off until turned on | Runs the small finder (`extension/lib/find-image.js`) once in that tab, using the access above. It only reads the addresses of the images on screen; it never changes the page. Since 0.12.0 also: when you right-click an image that only exists inside its page (a `blob:` link, as on some web apps), runs `extension/lib/read-blob.js` once in that tab to read that one image, on a site you allowed (or right after Find image here's activeTab). Since 0.16.0 also: when you save one of Google Images' small copies, runs `extension/lib/google-images.js` once in that Google tab to read where the full-size picture is, after you allow the Google site; and the finder reads the picture on a `<canvas>` (PDF viewers, online magazines). No install warning. | 0.8.0 |
| `declarativeNetRequestWithHostAccess` | Optional, off until turned on | Only when a site refuses an image that Imgkeep asked for directly (HTTP 401 or 403, usually hotlink protection). Imgkeep then repeats that one request with the address of the site you were on as its `Referer`, as your browser would have sent it, using a temporary rule that matches only that image address and only requests made by Imgkeep's own pages (never the page's). The rule is removed as soon as the request ends. Asked together with the site question, only for that site, and only after you click Allow. It cannot see or change any other request. No install warning. | 0.13.0 |
| `http://*/*`, `https://*/*` | Optional, per site | Not granted at install. Asked for one site at a time (`https://that-site/*`), only when that site blocks cross-site image reads, and only after you click "Allow and save". Since 0.16.0, also all sites at once, only if you click "Allow all websites" when a Google Images picture's website blocks it (Google's pictures come from any site). Removable in Options → Sites you've allowed ("All websites"). | 0.3.0 |

## What Imgkeep does not ask for

- No `host_permissions`, no `<all_urls>`. Without the two optional permissions below it can't read the pages you visit, and it never changes them.
- No content scripts (nothing runs on pages by itself), no `tabs`. `scripting` is only optional, for Find image here and the shortcut. The shortcut and toolbar button (`commands`, `action`) need no permission of their own. ("Open image" uses `chrome.tabs.create`, which needs no permission.)
- No `clipboardWrite` or `clipboardRead`. Copy as PNG writes the image from Imgkeep's own small window, which has focus, so the browser allows it without a permission (and without the install warning a new permission would bring). Get colour palette copies colour values the same way. Imgkeep never reads the clipboard.
- Get colour palette (0.11.0) needs no permission of its own: it uses the same image fetch, the offscreen canvas and the downloads above, and the colours are worked out on your computer.
- No `unlimitedStorage`, `history`, `cookies`, `webRequest` (the optional `declarativeNetRequestWithHostAccess` above sets one header and can read nothing) or `identity`.

## Network use

Two network requests, and only these:

- `fetch()` of the image you clicked, in `extension/offscreen.js`. Since 0.14.0, with "Save the full-size version" turned on in Options (off by default), that request can be for the full-size file of the same image instead, on the same image service (Pinterest, X, Shopify, WordPress, Etsy, Reddit, imgix/Unsplash, Wikimedia), worked out from the clicked address by the rules in `extension/lib/cdn-rules.js`; a test checks every rule stays on the same site. If that fails, the clicked image is fetched as before. No new permission: a full-size file the browser won't hand over is simply skipped.
- Since 0.7.0, one anonymous daily summary of feature use, in `extension/lib/telemetry.js`, to exactly `https://eu.i.posthog.com/i/v0/e/` (PostHog, EU cloud; Aptabase until 0.8.1). Sent as an anonymous event (`$process_person_profile: false`) with location lookup off (`$geoip_disable: true`); the project discards client IP addresses. On by default, off in Options. What it contains is listed in the privacy policy, and Options shows it.

Not a request: after an uninstall, the browser opens the optional uninstall form (`chrome.runtime.setUninstallURL`, a Google Form whose address carries only the version). Imgkeep sends nothing there itself.

Neither needs a permission: the image request uses the optional per-site access when needed, and PostHog allows cross-origin requests. The static check (`tests/static-check.mjs`) fails the build if `fetch(` appears in any other file, if `lib/telemetry.js` makes more than one request or to any other address, or if any file references a URL other than imgkeep.app, the two stores or Aptabase.

## Content security policy (since 0.10.0)

`manifest.json` sets `"content_security_policy": { "extension_pages": "script-src 'self' 'wasm-unsafe-eval'; object-src 'self'" }`. That's Chrome's default plus one thing: WebAssembly, for the AVIF encoder (`extension/vendor/avif`, libavif compiled to WebAssembly), the one compiled part of Imgkeep. It adds no permission and shows no install warning. Scripts still come only from the extension itself: no remote code, no `eval`. The static check pins this exact policy and the encoder's two files by SHA-256, allows `.wasm` nowhere else, and lets only `offscreen.js` load vendored code. `offscreen.js` reads the `.wasm` file from inside the extension and hands it to the encoder, so the encoder's own loader never makes a request.
