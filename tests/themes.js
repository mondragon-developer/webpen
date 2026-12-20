const { chromium } = require("playwright");
const T = require("./tests");

// Opens the setup page, the privacy page and the popup with the device set to light and
// to dark, and reads the contrast of every piece of text against what is painted behind
// it (WCAG 2.2 AA: 4.5:1). The popup runs as an ordinary page with a stand-in for the
// extension API, so its pressed buttons are painted the way a live tab would paint them.
const PAGES = [
  ["setup page", "/bookmarklet/index.html", 1100],
  ["privacy page", "/bookmarklet/privacy.html", 1100],
  ["popup", "/extension/popup.html", 360],
];

const fakeExtension = () => {
  const live = { on: true, mode: "pen", color: "red", size: "thick", fill: false, allInput: false };
  window.chrome = { tabs: { query: () => Promise.resolve([{ id: 1 }]) }, runtime: { sendMessage: () => Promise.resolve(live) } };
};

const readText = () => {
  const rgb = (value) => { const m = value.match(/[\d.]+/g).map(Number); return { r: m[0], g: m[1], b: m[2], a: m.length > 3 ? m[3] : 1 }; };
  const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b); };
  const behind = (el) => {
    for (let node = el; node; node = node.parentElement) {
      const c = rgb(getComputedStyle(node).backgroundColor);
      if (c.a === 1) return c;
    }
    return null;
  };
  const found = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const el = node.parentElement;
    if (!node.textContent.trim() || el.closest("script,style,textarea") || el.disabled || !el.getClientRects().length) continue;
    const back = behind(el);
    if (!back) { found.push({ text: node.textContent.trim().slice(0, 24), ratio: 0, why: "nothing painted behind it" }); continue; }
    const a = lum(rgb(getComputedStyle(el).color)), b = lum(back);
    found.push({ text: node.textContent.trim().slice(0, 24), ratio: Math.round(((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)) * 100) / 100 });
  }
  const page = rgb(getComputedStyle(document.body).backgroundColor);
  const ratio = (a, b) => Math.round(((Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05)) * 100) / 100;
  const brand = Array.from(document.querySelectorAll(".brand")).map((b) => {
    const img = b.querySelector("img");
    return { text: b.textContent.trim(), loaded: !!img && img.complete && img.naturalWidth > 0, plate: img ? getComputedStyle(img).backgroundColor : null, height: img ? Math.round(img.getBoundingClientRect().height) : 0 };
  });
  const pressed = Array.from(document.querySelectorAll('button[aria-pressed="true"]')).map((b) => {
    const style = getComputedStyle(b);
    const ring = /inset/.test(style.boxShadow) ? rgb(style.boxShadow) : null;
    return { ring: style.boxShadow, onFill: ring ? ratio(ring, rgb(style.backgroundColor)) : 0, onPage: ring ? ratio(ring, page) : 0 };
  });
  return { found, pageLum: lum(page), pagePainted: page.a === 1, pressed, brand };
};

(async () => {
  const browser = await chromium.launch();
  for (const scheme of ["light", "dark"]) {
    for (const [name, path, width] of PAGES) {
      const ctx = await browser.newContext({ viewport: { width, height: 800 }, colorScheme: scheme });
      const page = await ctx.newPage();
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message.slice(0, 100)));
      if (name === "popup") await page.addInitScript(fakeExtension);
      await page.goto("http://127.0.0.1:8768" + path);
      await page.waitForTimeout(200);
      if (name === "setup page") await page.evaluate(() => { document.getElementById("status").textContent = "Copied."; document.querySelector("details").open = true; });
      const r = await page.evaluate(readText);
      const low = r.found.filter((f) => f.ratio < 4.5);
      const tag = name + ", " + scheme + ": ";
      T.log(tag + "every text reaches 4.5:1 (" + r.found.length + " read)", r.found.length > 0 && low.length === 0, low.length ? low : undefined);
      T.log(tag + "the page paints its own " + scheme + " background", r.pagePainted && (scheme === "dark" ? r.pageLum < 0.1 : r.pageLum > 0.8), { lum: Math.round(r.pageLum * 1000) / 1000 });
      if (name === "popup") T.log(tag + "pressed buttons carry a ring that reads on the fill and on the page (3:1)", r.pressed.length >= 2 && r.pressed.every((p) => p.onFill >= 3 && p.onPage >= 3), r.pressed);
      T.log(tag + "the MDragon Solutions mark loads, small, on a white plate", r.brand.length === 1 && r.brand[0].text === "MDragon Solutions" && r.brand[0].loaded && r.brand[0].plate === "rgb(255, 255, 255)" && r.brand[0].height <= 36, r.brand);
      T.log(tag + "no page errors", errors.length === 0, errors.length ? errors : undefined);
      await ctx.close();
    }
  }
  await browser.close();
  process.exit(T.summary() ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
