# Imgkeep privacy policy

Last updated: 20 December 2026

Imgkeep is a browser extension for Chrome, Microsoft Edge and Firefox that saves the image you right-click as PNG, JPG, WebP, GIF or PDF (or, from More options, as AVIF, APNG, ICO or BMP), or copies it as PNG.

## What Imgkeep collects

No personal data. Your images never leave your computer. The only thing Imgkeep sends is one anonymous daily summary of how its features were used, described below, and you can turn it off.

## What Imgkeep reads

Imgkeep reads only the image you right-click and choose to save. It converts that image on your computer and uploads nothing. Imgkeep doesn't read the sites you visit, with two exceptions you control: when you ask it to find an image on the page (Find image here, or since 0.15.0 the keyboard shortcut or Imgkeep's toolbar button), and when the image you right-clicked only exists inside its page (a blob: link, as on some web apps). Then it looks at that page, just once, at that moment. For a blob: image it reads only that image, and only after you allow the site. It never changes a page. Off until you turn it on. When you choose "Find image here" on a site that covers its images (like Instagram or Pinterest), Imgkeep looks at that one page, at that moment, only to find the addresses of the images on screen, and then saves the one you choose like any other. Nothing else from the page is read or kept. Since 0.15.0, the keyboard shortcut (Alt+S, or Alt+Shift+S in Firefox) and Imgkeep's toolbar button do the same on any site, only when you press or click them and with the same setting: the shortcut saves the image under the pointer, the button lists the images on screen to pick from. You can turn this off in Options, under "Images that sites cover". When a site refuses to hand over an image that Imgkeep requested (HTTP 401 or 403, usually to stop other sites from showing its images), and you allow it, Imgkeep repeats that one request with the address of the site you were on (only the site, not the page) as its Referer, the way your browser does when a page shows the image. This uses one optional permission, "declarativeNetRequestWithHostAccess", asked together with the site question; the temporary rule matches only that image request, is removed as soon as it ends, and cannot read or change anything else. If you turn on "Save the full-size version" in Options (it is off unless you do) and the image you clicked is a smaller copy made by an image service that also keeps the full-size file (for example Pinterest, X, Etsy, Reddit, Wikipedia, Unsplash, or a shop or blog on Shopify or WordPress), Imgkeep requests that full-size file from the same service instead (since 0.14.0). If it can't get it, it uses the image you clicked. Nothing else is requested. Since 0.16.0: when you save one of Google Images' small copies, Imgkeep reads that Google page, once, to find where the full-size picture is (Google lists it in the page), and requests the full-size picture from the website it's on instead of Google's copy. It reads nothing else from the page. It asks you first: to read the Google page, and, if the picture's website blocks requests from other sites, for access to that website or to all websites (you choose; you can remove it any time in Options). If you choose "Save the small copy", it saves Google's copy and doesn't ask again. Also since 0.16.0, on pages drawn on a canvas (as PDF viewers and online magazines do), Find image here, the keyboard shortcut and the toolbar button read the picture on that canvas, at that moment, the same way they read image addresses, and change nothing.

## The anonymous daily summary

Since version 0.7.0, Imgkeep counts on your computer how often its features are used. Once a day it sends the totals of the previous day it was used to PostHog, an open-source analytics service, in its EU cloud (eu.i.posthog.com), to learn which features to improve and whether saves fail. (Up to version 0.8.1, summaries went to Aptabase, also hosted in the EU.) It is on by default in Chrome and Edge. In Firefox it is off unless you allow it: Firefox asks when you install Imgkeep ("technical and interaction data"), and you can change it later in Imgkeep's Options or in Firefox's add-on settings. Turn it off in Imgkeep's Options, under "Anonymous usage counts"; anything counted and not yet sent is then deleted. The same section shows exactly what has been counted and the last summary sent.

A summary contains only:

- successful saves per format (PNG, JPG, WebP, AVIF, APNG, GIF, PDF, ICO, BMP, original) and per save mode (Downloads, a folder you chose, ask every time), how many were made smaller by the maximum width, and how many used the "last used" format at the top of the menu;
- for each conversion, the format the image had and the format it was saved as (for example WebP to JPG), read from the image itself (since 0.8.1);
- failed saves per type of error (for example "the site blocked it" or "couldn't read the image"), and failed copies;
- since 0.13.0, for a failed save where the site answered with an HTTP status, which kind of answer it was ("refused", "not found" or "other", never the address or the site), and how many saves only worked after Imgkeep sent the address of the site you were on along with the request, and how often it asked for your OK to do that;
- since 0.14.0, how many saves used the full-size file of an image ("Save the full-size version");
- how many images were copied, how often More options was opened and used to save;
- how often a colour palette was opened (and whether for an image Find image here found), and how often one colour or all of them were copied or saved as a PNG, GIMP or Adobe file (since 0.11.0), never the colours themselves;
- how often a site-access or folder question was shown and a site was allowed, whether the rating question was shown in the right-click menu, in one of Imgkeep's windows or in its own small window after a save (since 0.12.1), whether it was a first or a later ask (since 0.15.1), whether its menu item was clicked (since 0.11.0) and how it was answered (rate, later or don't ask again), and how often Find image here was turned on and found an image, showed a list or found nothing, and how often it or the shortcut found a page drawn on a canvas (since 0.16.0);
- on Google Images, how often the full-size picture was saved instead of Google's small copy, how often Imgkeep asked to read the Google page or to fetch from the picture's website, and how often "Save the small copy" was chosen (since 0.16.0), never the pictures or their addresses;
- whether the welcome page opened after a new install, whether its sample picture was saved from it, and whether the shortcut was turned on there (since 0.17.0);
- whether Imgkeep was installed that day (a count of 1, since 0.10.2), so we know how many people install it;
- the extension's version, the browser (Chrome, Edge or Firefox) and its language.

It never contains images, image or page addresses, site names, file or folder names, the text of your settings, or any identifier for you or your device. Each summary carries a new random number, so summaries can't be linked to each other.

Like any service your browser connects to, PostHog receives your IP address when a summary arrives. Imgkeep's PostHog project is set to discard it, and each summary asks PostHog not to look up a location from it, so no IP address, country or city is stored. Each summary is sent as an anonymous event: PostHog keeps no profile of a person for it. PostHog keeps events for up to one year on Imgkeep's plan. Its privacy policy: https://posthog.com/privacy

## Where your settings live

Your settings (save mode, subfolder, file-name template, quality, background colour, maximum width, whether to save the full-size version and whether the daily summary is on) are stored in your browser's sync storage. If sync is on in your browser, it copies them across your devices. If you choose a folder (Chrome and Edge only), the browser's handle to that folder is stored locally in the extension's IndexedDB and never leaves your computer. The extension's local storage on this computer keeps the format and width you last used in More options, today's counts until they are summarised, and a count of saves that worked or failed, used only to decide when to ask you once for a rating (the question says how many images Imgkeep has saved or copied for you, from this count) and to label new menu items after an update, the last number used for {n} in file names, and whether you chose to save Google Images' small copies (so Imgkeep stops asking; since 0.16.0). If your file-name template uses {title}, the title of the page you were on is used only to name that file, and only when your browser shares it with Imgkeep (on sites you've allowed, or on any site when Find image here is turned on); it stays in the browser's memory only while that save or its window is open, and is never sent anywhere.

## The clipboard

Imgkeep writes to your clipboard only when you choose "Copy as PNG", and only the image you picked. It never reads your clipboard.

## Access to sites

Some sites block other sites from reading their images. Only then, and only after you click a button, Imgkeep asks your browser for access to that one site, to fetch the images you pick there. You can remove that access at any time in Imgkeep's Options, under "Sites you've allowed".

## When you remove Imgkeep

If you remove Imgkeep, your browser opens a short, optional Google Form asking why (two questions). Imgkeep adds only its version number to the form's address and sends nothing itself. The form doesn't collect email addresses, and answering is up to you. It is hosted by Google, so Google's privacy policy applies to that page.

## The imgkeep.app website

The website counts, anonymously, which pages are visited and which pages lead people to the Chrome Web Store, Edge Add-ons or Firefox Add-ons, so we know which guides help. For each page view it sends the page's path, the name of the site you came from (for example "google.com", never the full address), what kind of site that is (a search engine, an AI assistant, a browser's add-on store, a social site, another site, another imgkeep.app page or none) and the kind of device (phone, tablet or computer, worked out in the page; your browser's details aren't sent); for each click on a store button, the page, which store and that same kind of site; on the Free Image Converter, which formats were converted (for example "webp → jpg", or "→ clipboard" for Copy as PNG) and how many files, with that same kind of site, never the images, their names or sizes. It sends this to PostHog, the same EU analytics service as the extension's daily summary, with one direct request and no PostHog code. It sets no cookies and stores nothing in your browser, every event gets a new random number so visits can't be linked to each other or to you, no IP address is stored and no location is looked up. Nothing is sent if your browser asks sites not to track you (Global Privacy Control or Do Not Track). The code is short and public: imgkeep.app/count.js

## What Imgkeep never does

No ads, no tracking across sites, no personal data, and your data is never sold.

## Changes

Any change to this policy will be announced before it ships.

## Contact

helloimgkeep@gmail.com · https://imgkeep.app
