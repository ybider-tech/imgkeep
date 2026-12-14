// "Find image here": finds the image under the right-click on sites that cover their images with another
// layer (Instagram, Pinterest…), where the browser's own "image" right-click never fires.
//
// findImageInPage runs inside the page, once, right after the user clicks "Find image here"
// (the scripting API, with activeTab). It must be self-contained: no imports, no outer variables.
// It reads only the page's image elements and returns their addresses; nothing else leaves the page.
//
// linkUrl: the link the right-click landed on, if any (Chrome gives it with the click). On feeds the cover
// layer is usually that link (Pinterest, Instagram grids), and it is the only reliable mark of the spot:
// by the time this runs the menu has closed, and the pointer (so :hover) is where the menu item was,
// often over a different image.

//
// exact: the pointer is still where the user pointed (Alt+S, pressed over the image), so the hovered image is
// taken as it is, with no "other images nearby" guess.

export function findImageInPage(linkUrl, exact = false) {
  const MIN = 80; // ignore icons, avatars and tracking pixels (CSS pixels, either side)

  // The best address for an <img>: the widest srcset entry, else what the browser loaded.
  const bestSrc = (img) => {
    let best = img.currentSrc || img.src || "";
    let bestW = 0;
    for (const part of (img.srcset || "").split(",")) {
      const [url, size] = part.trim().split(/\s+/);
      const w = parseFloat(size) || 0;
      if (url && w > bestW) [best, bestW] = [new URL(url, location.href).href, w];
    }
    return best;
  };

  const bgUrl = (el) => {
    const m = /url\(["']?(.*?)["']?\)/.exec(getComputedStyle(el).backgroundImage || "");
    return m && !m[1].startsWith("data:image/svg") ? new URL(m[1], location.href).href : "";
  };

  const visible = (r) =>
    r.width >= MIN && r.height >= MIN && r.bottom > 0 && r.right > 0 && r.top < innerHeight && r.left < innerWidth;

  // A <canvas> as an image (since 0.16.0): PDF viewers, e-magazines and flipbooks draw their pages on one,
  // so there is no image address to save. Its pixels as a data: URL, PNG (JPEG when the PNG is very large),
  // or "" when the browser won't let them be read (pictures from other sites drawn on it), when it's blank
  // (a 3D canvas that doesn't keep its picture) or when it's too big. Reading never changes the canvas.
  let canvasBudget = 6e6; // characters of data: URLs in all, so the found images fit Imgkeep's window storage
  const canvasUrl = (c) => {
    if (!c.width || !c.height || c.width * c.height > 25e6 || canvasBudget <= 0) return "";
    try {
      const probe = document.createElement("canvas");
      probe.width = probe.height = 8;
      const g = probe.getContext("2d");
      g.drawImage(c, 0, 0, 8, 8);
      if (!g.getImageData(0, 0, 8, 8).data.some((v, i) => i % 4 === 3 && v > 0)) return "";
      let url = c.toDataURL("image/png");
      if (url.length > 4e6) url = c.toDataURL("image/jpeg", 0.92);
      if (!url.startsWith("data:image/") || url.length > canvasBudget) return "";
      canvasBudget -= url.length;
      return url;
    } catch {
      return ""; // SecurityError: the canvas holds pictures from other sites
    }
  };

  // Every image-like thing on screen: <img>, <video poster>, and elements with a background image.
  const candidates = [];
  for (const img of document.images) {
    const r = img.getBoundingClientRect();
    const url = bestSrc(img);
    if (url && visible(r)) candidates.push({ url, rect: r, kind: "img", el: img });
  }
  for (const v of document.querySelectorAll("video[poster]")) {
    const r = v.getBoundingClientRect();
    if (visible(r)) candidates.push({ url: new URL(v.poster, location.href).href, rect: r, kind: "poster", el: v });
  }
  for (const el of document.querySelectorAll("div, a, span, figure, section")) {
    const url = bgUrl(el);
    if (!url) continue;
    const r = el.getBoundingClientRect();
    if (visible(r)) candidates.push({ url, rect: r, kind: "background", el });
  }
  // Canvases on screen, the one under the pointer first, then biggest first: only those are read.
  // (A PDF viewer's text layer sits over its canvas, so the hovered element is beside it, not inside it.)
  const pr = [...document.querySelectorAll(":hover")].pop()?.getBoundingClientRect();
  const overPointer = (r) => (pr ? Math.max(0, Math.min(r.right, pr.right) - Math.max(r.left, pr.left)) * Math.max(0, Math.min(r.bottom, pr.bottom) - Math.max(r.top, pr.top)) : 0);
  const canvases = [...document.querySelectorAll("canvas")]
    .map((el) => ({ el, rect: el.getBoundingClientRect() }))
    .filter((c) => visible(c.rect))
    .sort((a, b) => overPointer(b.rect) - overPointer(a.rect) || b.rect.width * b.rect.height - a.rect.width * a.rect.height)
    .slice(0, 4);
  for (const c of canvases) {
    const url = canvasUrl(c.el);
    if (url) candidates.push({ url, rect: c.rect, kind: "canvas", el: c.el });
  }

  // Where was the right-click? Without a link, the deepest hovered element is the best guess left,
  // and only a guess: the pointer may have moved up to a menu's length since (REACH, CSS pixels).
  // The whole page (html, body), or a layer covering most of the screen (a sign-in wall, a lightbox
  // backdrop), doesn't tell us the spot: then the picker takes over.
  const last = [...document.querySelectorAll(":hover")].pop();
  const lr = last?.getBoundingClientRect();
  // A picture bigger than the screen (a PDF page, a photo opened large) is still the spot: the hovered element
  // is the picture, or a box that sits right on it (IoU over 0.9).
  const iou = (a, b) => {
    const i = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
    return i / (a.width * a.height + b.width * b.height - i);
  };
  const onPicture = lr && candidates.some((c) => c.el === last || iou(c.rect, lr) > 0.9);
  const tooBig = lr && lr.width * lr.height > 0.6 * innerWidth * innerHeight && !onPicture;
  const hovered = last && last !== document.documentElement && last !== document.body && !tooBig ? last : null;

  const area = (r) => r.width * r.height;
  const overlap = (a, b) => {
    const w = Math.min(a.right, b.right) - Math.max(a.left, b.left);
    const h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
    return w > 0 && h > 0 ? w * h : 0;
  };
  // The image that best matches the layer under the pointer: covers layers usually sit exactly on their
  // image, so the share of shared area (intersection over union) is highest for the right one.
  // An image inside the element counts as a full match.
  const matching = (box) => {
    const br = box.getBoundingClientRect();
    return candidates.map((c) => {
      if (box.contains(c.el)) return { c, score: 1 + area(c.rect) / 1e9 };
      const inter = overlap(c.rect, br);
      return { c, score: inter / (area(c.rect) + area(br) - inter) };
    });
  };
  const best = (scored) => scored.filter((x) => x.score > 0.3).sort((x, y) => y.score - x.score).map((x) => x.c);

  let under = [];
  let via = null;
  const links = linkUrl ? [...document.querySelectorAll("a[href]")].filter((a) => a.href === linkUrl) : [];
  if (links.length) {
    // The right-clicked link is known: only its image, never a guess from the pointer.
    // Nothing there (a text link) means the picker.
    under = best(links.flatMap(matching));
    via = "link";
  } else if (hovered) {
    under = best(matching(hovered));
    via = "hover";
  }
  const unique = (list) => [...new Map(list.map((c) => [c.url, c])).values()];

  // A guess is only opened directly when no other image is within the pointer's reach (one big photo).
  // Otherwise the picker shows, with the guess first: one more click beats the wrong image.
  let guess = null;
  if (via === "hover" && under.length && !exact) {
    const REACH = 480;
    const hr = hovered.getBoundingClientRect();
    const near = (r) =>
      r.right > hr.left - REACH && r.left < hr.right + REACH && r.bottom > hr.top - REACH && r.top < hr.bottom + REACH;
    if (unique(candidates).some((c) => c.url !== under[0].url && near(c.rect))) [guess, under] = [under[0], []];
  }

  const out = (c) => ({ url: c.url, kind: c.kind, width: Math.round(c.rect.width), height: Math.round(c.rect.height) });
  return {
    hoveredTag: hovered ? hovered.tagName.toLowerCase() : null,
    via,
    found: under.length ? out(under[0]) : null,
    guess: guess ? out(guess) : null,
    // For a picker when the image under the click isn't certain: the guess first, then biggest first.
    onScreen: unique(candidates)
      .sort((a, b) => (b.url === guess?.url) - (a.url === guess?.url) || area(b.rect) - area(a.rect))
      .slice(0, 12)
      .map(out),
  };
}
