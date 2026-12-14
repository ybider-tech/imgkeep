# Chrome Web Store listing: Imgkeep 0.15.2

Live: https://chromewebstore.google.com/detail/fkclfgbmjaafglfifenonfcahfdmajbl

## Basics

- **Name** (from the manifest): Save image as PNG, JPG or PDF, convert WebP to JPG — Imgkeep (0.15.2; was "Save image as PNG, JPG, WebP, GIF or PDF — Imgkeep". Why: store/listing-keywords-report.md)
- **Tagline:** Right format. Right folder. Nothing else.
- **Summary** (≤132 chars, from the manifest): Convert WebP and AVIF to JPG or PNG from the right-click menu, or save any image as PDF or GIF. On your device, no uploads.
- **Category:** Tools
- **Language:** English (default) plus 50 more: names and summaries come from the package (`extension/_locales`), descriptions from `store/i18n/<lang>.json`
- **Homepage:** https://imgkeep.app
- **Support URL:** https://imgkeep.app/support.html (email: helloimgkeep@gmail.com)
- **Privacy policy:** https://imgkeep.app/privacy.html

## Description

v11 (for 0.15.2): adds SAVE WITH ONE KEY (Alt+S and the toolbar button), Save the full-size version, APNG, the {site}/{title}/{n} tokens, the Referer retry in WHEN A SITE BLOCKS AN IMAGE; fixes the rating line (at most three times) and the permissions line (the shortcut, access to one site). v10 (for 0.11.0) added the colour palette. The browser-neutral version for Edge and the translations: store/i18n/<lang>.json (storeDescription).

```text
Imgkeep is a free image converter for your right-click menu. Save any image as PNG, JPG, WebP, GIF or PDF, take its colour palette, convert WebP and AVIF, and save photos even on sites that hide them from the right-click.

Right-click an image → Imgkeep → choose your format. It's saved straight to your chosen folder, or copy it as PNG and paste it into another app. Images are converted on your computer: no uploads, no account.

WORKS WHERE RIGHT-CLICK DOESN'T

On sites like Instagram and Pinterest, a layer over the photo stops the browser's own "Save image as" from reaching it. Right-click over the photo and choose "Imgkeep: Find image here": Imgkeep finds the image behind the layer, at its largest available size. If it isn't sure which image you meant, it shows you the images on screen to pick from.

Find image here is off until you turn it on, in Options or the first time you use it. It looks at the current page only when you ask, and never changes it.

SAVE WITH ONE KEY

• Press Alt+S to save the image under your pointer in the format you used last. No menu, and it works on sites that block the right-click.
• Or click Imgkeep's toolbar button to see the images on screen and pick the one to save.
• Both use the same setting as Find image here, and look at the page only at the moment you press or click. You can change the shortcut in Chrome's extension shortcuts.

CONVERT WEBP AND AVIF TO PNG OR JPG

Many sites now use WebP and AVIF images, which other apps often can't open. Imgkeep saves them in a format that works wherever you need it.

• Standard image files: JPGs are saved as .jpg, not .jfif. SVG and data: images work too.
• Keep animations moving: animated WebP, AVIF and APNG become a GIF that keeps its timing and transparency. Animated GIFs are saved unchanged.
• Save as PDF: a one-page PDF sized to the image, transparency kept. Useful for receipts, documents and sharing.
• Copy as PNG: put the image on your clipboard as a real PNG, transparency kept, and paste it straight into a design or slide tool like Canva or Google Slides.
• Save as AVIF or APNG: in More options. AVIF files are often half the size of a JPG that looks the same; APNG keeps an animation in full colour with real transparency.
• Icons and bitmaps: in More options, save as ICO (16 to 256 px in one file, for desktop shortcuts and favicons) or BMP.
• Keep the original: save the image in its original format when you don't need a conversion.

TAKE THE COLOURS FROM ANY IMAGE

Right-click an image → Imgkeep → Get colour palette. See its main colours, largest first, and click one to copy it as HEX, RGB or HSL.

• Copy all at once as CSS variables, a Tailwind snippet, JSON or a plain list.
• Save the palette as a PNG swatch strip, a .gpl file for GIMP or an .ase file for Adobe apps.
• Works with Find image here, so you can take colours from photos on sites like Instagram and Pinterest that block the right-click.
• Worked out on your computer. The image and its colours never leave it.

RESIZE IMAGES AND CONTROL QUALITY

• Save the full-size version: many sites show a smaller copy of an image. Turn this on in Options and Imgkeep saves the full-size file instead, on many popular sites, shops and blogs. If it can't get it, you get the image you clicked. Off unless you turn it on.
• Resize automatically: set a maximum width in Options. Larger images scale down proportionally; smaller ones are never enlarged.
• Preview before saving: More options shows the result's size in pixels and kilobytes. Choose format, width, quality, background and file name for that image.
• Adjust quality: JPG, WebP and AVIF quality sliders, and a background colour for transparent images saved as JPG.

CHOOSE YOUR FOLDERS AND FILE NAMES

• Save to your folder: choose a folder once, use Chrome's Downloads folder, or ask every time. Organise images into subfolders like Imgkeep/{site}.
• Custom file names: build names from {name}, {site}, {title}, {date}, {time}, {w}, {h} and a counting {n}, e.g. {name}-{w}x{h}.
• Never overwrites: if a file with the same name exists, the new one gets a number like " (1)".

LOCAL CONVERSION AND ACCESS YOU CONTROL

• No uploads: images are converted on your computer. No account.
• No background page reading: Imgkeep looks at a page only when you ask (Find image here, Alt+S or the toolbar button), and never changes a page.
• Four permissions only: contextMenus, downloads, storage, offscreen. Others are optional and asked only when needed: activeTab and scripting if you turn on Find image here and the shortcut, and access to one site, if that site blocks an image and you allow it.
• One anonymous daily summary: usage counts and failures, like "12 saves as JPG, 1 failed", so we know what to improve. Never images, website addresses or file names. One click in Options turns it off.
• Open source under the MIT licence, with no build step: the code you read is the code that runs. The one compiled part, the AVIF encoder, is the open-source libavif, unchanged and checked by its fingerprint.
• Free, with no limits: no ads and no welcome tabs. It asks for a rating at most three times, and stops as soon as you rate it or say no. Every feature available today stays free, including colour palettes.

WHEN A SITE BLOCKS AN IMAGE

A few sites stop other sites from reading their images. Only then, and only after you click to allow it, Imgkeep asks your browser for access to that one site. If the site still refuses, Imgkeep can ask for the image the way your browser does, by telling the site which site you were on (never the page). You can remove access any time in Options. Or choose "Save original format instead".

Suggest features and vote on ideas: https://imgkeep.app/ideas.html
```

## Privacy practices tab

### Single purpose

Save and reuse the images you right-click: convert them to the format you choose, copy them, or take their colours.

(Until 0.10.2: "Save the image you right-click in the format and folder you choose.")

### Permission justifications

The dashboard's seven boxes, in its order, word for word (updated 2026-12-14 for 0.16.0; the live text before that said storage was never sent and activeTab was only for Find image here). Kept in sync with the dashboard by hand.

- **contextMenus:** Adds the "Imgkeep" entry (PNG, JPG, WebP, GIF, PDF, Original format, Copy as PNG, Get colour palette, More options…) to the right-click menu on images, and an "Imgkeep: Find image here…" item on sites that cover their images with another layer (only usable after the user turns that feature on). An occasional "Enjoying Imgkeep? Rate it…" item may appear in the same menu. This menu is the main way to use the extension.
- **downloads:** Saves the converted image, the original file, or a colour palette file (PNG, .gpl, .ase) through Chrome's downloads, with the subfolder and file name the user set, and without overwriting existing files.
- **storage:** Stores the user's settings in Chrome sync storage, keeps a pending save in session storage while one of Imgkeep's small windows is open, and keeps in local storage: the last format and width used, a count of successful and failed saves (to time the rating request and label new menu items), the last number used in file names, and whether the user chose to keep Google Images' small copies. It also keeps today's anonymous usage counts until they are sent as one daily summary (declared under Data usage as User activity; if turned off in Options, they are deleted). Nothing else in storage leaves the computer.
- **offscreen:** Creates an offscreen document to decode the image and re-encode it with a canvas on the user's computer, to work out its main colours for Get colour palette, and to write the file into the folder the user chose. Service workers have no DOM or canvas for this.
- **activeTab (optional):** Optional, off until the user turns it on. Used only when the user clicks "Imgkeep: Find image here" (on sites that cover their images), presses the Alt+S shortcut, or clicks Imgkeep's toolbar button. activeTab then gives access to that one tab at that moment, to find the image under the pointer or list the images on screen, including pages drawn on a canvas such as PDF viewers. The user turns it on in Options or the first time they use it.
- **scripting (optional):** Optional, off until the user turns it on. Runs small packaged functions once in a tab, never on pages by itself: (1) with the activeTab access above, one that reads the addresses of the images on screen (or the picture on a canvas); (2) when the user saves an image that only exists inside its page (a blob: link), one that reads that image, on a site the user allowed; (3) when the user saves one of Google Images' small copies and allows the Google site, one that reads where the full-size picture is on that Google page. None changes the page, and nothing else from the page is kept or sent anywhere.
- **declarativeNetRequestWithHostAccess (optional):** Optional permission, requested only when a site refuses a direct image download (HTTP 401/403) and the user approves that one site in Imgkeep's own prompt. Imgkeep then adds a temporary rule that sets the Referer header to the page's own address for that single request, so hotlink-protected images can be saved. The rule applies only to Imgkeep's own requests, is removed immediately afterwards, and is never used for blocking, redirecting or reading any other traffic.
- **Optional host access (http://\*/\*, https://\*/\*):** the dashboard has no box for it. Asked one site at a time when a site blocks an image, or, since 0.16.0, all sites at once if the user clicks "Allow all websites" for a Google Images picture. Removable in Options.

### Remote code

No, I am not using remote code. All code is packaged in the extension. There are no external scripts, fonts, eval or dynamically loaded code.

### Data usage

What user data do you plan to collect from users now or in the future? Since 0.7.0: **User activity** only (tick it; leave every other category unticked).

Why: 0.7.0 sends one anonymous daily summary of feature use (counts of saves per format and mode, failures by error type, copies, More options, colour palettes opened, copied and saved, where the rating request was shown (0.11.0), site-access and rating answers, version, browser, language) to PostHog (EU cloud; Aptabase until 0.8.1). No images, URLs, site or file names, or identifiers. Since 0.9.0 no location at all: the PostHog project discards IP addresses and each event turns off location lookup. If the form's "Location" definition (region, IP address) seems to cover a country derived by the analytics service, tick Location too: over-disclosing is safe, under-disclosing is not.

Justification text, if asked: "Anonymous daily counts of which features were used and which saves failed (for example: 12 saves as JPG, 1 failed), sent to PostHog (EU) to decide what to improve. No personal data, URLs or file names. On by default, one click off in Options."

Certifications (tick all three):

- [x] I do not sell or transfer user data to third parties, outside of the approved use cases.
- [x] I do not use or transfer user data for purposes that are unrelated to my item's single purpose. (The counts are used only to improve saving images, which is the single purpose.)
- [x] I do not use or transfer user data to determine creditworthiness or for lending purposes.

## Distribution

- Visibility: Public
- Regions: All regions
- Trader status: Non-trader
- Pricing: Free

## Images

| File | Size | Use |
|---|---|---|
| `extension/icons/icon128.png` | 128×128 | Store icon |
| `store/screenshot-1-menu.png` | 1280×800 | Screenshot 1: the right-click menu over a product page |
| `store/screenshot-2-options.png` | 1280×800 | Screenshot 2: the options page |
| `store/screenshot-3-trust.png` | 1280×800 | Screenshot 3: the trust list |
| `store/screenshot-4-site-access.png` | 1280×800 | Not on the Chrome Web Store since 0.8.0 (the store allows 5 screenshots; this rare case is covered in the description). Edge keeps it (up to 10). |
| `store/screenshot-5-gif.png` | 1280×800 | Screenshot 5: GIF keeps animation |
| `store/screenshot-6-find.png` | 1280×800 | Screenshot 6 (new in 0.8.0): Find image here on a photo feed. Drag it to second place, right after the menu: it's the differentiator. Chrome order (Yaron 2026-10-12): menu, find, GIF, options, trust (features first, trust last). Uses a made-up site, not Instagram's interface (trademarks). |
| `store/screenshot-7-palette.png` | 1280×800 | Screenshot 7 (new in 0.11.0): Get colour palette on a made-up interior photo (`store/palette-room.svg`), one colour just copied. Chrome allows 5: menu, find, palette, GIF, trust (options moves out; Edge keeps all). |
| `store/promo-tile-440x280.png` | 440×280 | Small promo tile |
| `store/marquee-1400x560.png` | 1400×560 | Marquee promo tile (needed to be eligible for the homepage carousel) |
| Promo video (YouTube link field) | https://youtu.be/A0kO0Whgqhs | Brand tour, 30 s (2026-11-10, replaced the 28 s demo https://youtu.be/QZfq5xLYdmo). Submitted with the brand images on 2026-11-10. |

Regenerate them with `npm run store` (renders `store/scenes.html` with Playwright).
