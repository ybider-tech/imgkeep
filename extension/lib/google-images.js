// Google Images (since 0.16.0): the results grid only shows small copies, kept on Google's own servers
// (encrypted-tbn0.gstatic.com) or inside the page (data: URLs). The full-size picture is on the website Google
// found it on, and its address can't be worked out from the copy's (lib/cdn-rules.js can't help). Google's page
// lists it though, next to each result's ID, for the results it loaded with the page (the first ~100).
//
// googleOriginalInPage runs inside the Google page, once, right after the user saves one of its pictures (the
// scripting API, with access to the page). It must be self-contained: no imports, no outer variables. It reads
// only the page and returns one address; it never changes the page.

// A Google search page (google.com, google.co.uk, …). Only Images results have pictures to look up.
export function isGooglePage(pageUrl) {
  try {
    const u = new URL(pageUrl);
    return u.protocol === "https:" && /^(www\.|images\.)?google\.(com|[a-z]{2,3}|com?\.[a-z]{2})$/.test(u.hostname) && u.pathname === "/search";
  } catch {
    return false;
  }
}

// Google's small copy of a result: on its image server, or the page's own data: copy.
export const isGoogleCopy = (url) => /^https:\/\/encrypted-tbn\d\.gstatic\.com\/images\?/.test(url || "") || /^data:image\//.test(url || "");

// → { url, width, height } of the full-size picture, or null when the page doesn't say (a result that loaded
// later, or a page Google laid out differently).
export function googleOriginalInPage(srcUrl) {
  const text = [...document.scripts].map((s) => s.textContent).join("\n");
  // The data reads [n,"<result ID>",["<small copy>",h,w],["<full-size picture>",h,w], …], with the addresses
  // written as JSON strings (= for "=", and so on).
  const after = (from) => {
    const m = /^",\d+,\d+\],\["(https?:[^"]+)",(\d+),(\d+)\]/.exec(text.slice(from, from + 4000));
    if (!m) return null;
    try {
      const url = JSON.parse(`"${m[1]}"`);
      return /^https?:\/\//.test(url) ? { url, height: Number(m[2]), width: Number(m[3]) } : null;
    } catch {
      return null;
    }
  };
  const img = [...document.images].find((i) => i.src === srcUrl || i.currentSrc === srcUrl);
  // By the result's ID, which works for copies inside the page too.
  const id = img?.closest("[data-docid]")?.getAttribute("data-docid");
  if (id && /^[\w-]+$/.test(id)) {
    const key = `"${id}",["`;
    for (let at = text.indexOf(key); at >= 0; at = text.indexOf(key, at + 1)) {
      const end = text.indexOf('"', at + key.length);
      if (end > 0 && /^https:\/\/encrypted-tbn\d\.gstatic\.com\//.test(text.slice(at + key.length, end))) {
        const found = after(end);
        if (found) return found;
      }
    }
  }
  // By the small copy's own ID (tbn:…), for a copy outside a result (the preview panel while it loads).
  const tbn = /[?&]q=tbn:([\w-]+)/.exec(srcUrl || "")?.[1];
  if (tbn) {
    const key = `tbn:${tbn}`;
    for (let at = text.indexOf(key); at >= 0; at = text.indexOf(key, at + 1)) {
      const end = text.indexOf('"', at);
      const found = end > 0 ? after(end) : null;
      if (found) return found;
    }
  }
  return null;
}
