// Shared helpers for the page functions: product data, server-rendered cards, breadcrumbs.
// (No onRequest export, so this file is not a route of its own.)
export const SITE = "https://64cast.com";
const API = "https://64cast-products-api.trailsec5.workers.dev";
const IMG_BASE = "https://pub-93350f16ecf844b7824fa0a683487d84.r2.dev/PI/";
const NO_IMG = "/assets/no-image.png";

// Returns the product list, or null if the API is slow or down (pages then behave as plain static pages).
export async function loadProducts(env) {
  try {
    const res = await fetch(env.PRODUCT_API_URL || API, {
      headers: { Accept: "application/json" },
      cf: { cacheTtl: 60, cacheEverything: true },
      signal: AbortSignal.timeout(4000)
    });
    if (!res.ok) return null;
    const data = await res.json();
    const list = Array.isArray(data) ? data : data.products || data.data;
    return Array.isArray(list) && list.length ? list : null;
  } catch (e) {
    return null;
  }
}

// Search titles and descriptions keyed by model number: { t: title, d: description }. Empty if the file can't be read.
export async function loadProductSeo(env) {
  try {
    const res = await env.ASSETS.fetch(new Request(SITE + "/assets/product-seo.json"));
    return res.ok ? await res.json() : {};
  } catch (e) {
    return {};
  }
}

export function esc(v) {
  return String(v == null ? "" : v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
export const jsonForScript = (v) => JSON.stringify(v).replace(/</g, "\\u003c");
export const modelOf = (p) => String(p["MODEL NO."] || "").trim();
export const statusKey = (p) => {
  const s = String(p.STATUS || "").toLowerCase().replace(/[\s_-]+/g, "");
  if (["sold", "soldout", "outofstock", "out"].includes(s) || Number(p.QTY || 0) <= 0) return "sold";
  return s.startsWith("preorder") ? "preorder" : "instock";
};
export const sameBrand = (p, name) => String(p.BRAND || "").trim().toLowerCase() === name.trim().toLowerCase();
// The name shown to visitors. Product data and scripts keep their own spelling.
export const brandLabel = (name) => (/^pop\s*race$/i.test(String(name || "").trim()) ? "Pop Race" : String(name || "").trim());
const order = (p) => Number(p.SORTORDER) || 999999;
export const byOrder = (a, b) => order(a) - order(b);
// Same order as the listing page script: pre-orders first, then admin sort order
export const byListing = (a, b) => (statusKey(a) === "preorder" ? 0 : 1) - (statusKey(b) === "preorder" ? 0 : 1) || byOrder(a, b);
export function imgOf(p, field = "REF IMG") {
  const raw = String(p[field] || p.IMG1 || "").trim();
  return !raw ? NO_IMG : /^(https?:|data:)/.test(raw) ? raw : IMG_BASE + raw;
}
// Leaves out photo addresses that lead to no photo. An address that can't be checked in time is left out too.
export async function existingPhotos(urls) {
  const ok = await Promise.all(urls.map(async (u) => {
    try {
      const res = await fetch(u, { method: "HEAD", cf: { cacheEverything: true, cacheTtlByStatus: { "200-299": 86400, "400-599": 300 } }, signal: AbortSignal.timeout(1500) });
      return res.ok;
    } catch (e) {
      return false;
    }
  }));
  return urls.filter((u, i) => ok[i]);
}
export const productPath = (p) => "/product/" + encodeURIComponent(modelOf(p));

// Static copy of the product card. The page script replaces it with the interactive one.
export function cardHtml(p, { home = false, badge = "" } = {}) {
  const name = esc(p["PRODUCT NAME"]);
  const href = esc(productPath(p));
  return `<div class="product-card" style="${home ? "flex:0 0 220px;" : ""}border-radius:18px;overflow:hidden;">` +
    `<div style="position:relative;aspect-ratio:1/1;background:#fff;overflow:hidden;"><a href="${href}" tabindex="-1" style="display:block;width:100%;height:100%;"><img src="${esc(imgOf(p, home ? "IMG1" : "REF IMG"))}" alt="${name}" loading="lazy" decoding="async" style="width:100%;height:100%;object-fit:cover;"></a>` +
    (badge ? `<div style="position:absolute;top:8px;left:8px;">${esc(badge)}</div>` : "") + `</div>` +
    `<div style="padding:12px 14px 14px;"><div style="font-size:.64rem;">${esc(p.BRAND)}</div>` +
    `<div class="cardTitle" style="font-size:.88rem;font-weight:500;margin:3px 0 10px;line-height:1.3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;"><a href="${href}" style="color:inherit;">${name}</a></div>` +
    `<div style="display:flex;align-items:baseline;justify-content:space-between;gap:8px;"><div style="font-size:.92rem;font-weight:500;white-space:nowrap;">AED ${Number(p.PRICE || 0)}</div><span class="addbtn"></span></div></div></div>`;
}
export function fillGrid(html, id, cards) {
  if (!cards) return html;
  // Grids hold only skeleton placeholders (or nothing) in the static files
  return html.replace(new RegExp(`(<div id="${id}"[^>]*>)(?:\\s*<div class="skel-card"></div>)*\\s*</div>`), (m, open) => `${open}${cards}</div>`);
}
export function listingHero(html, title, count, intro) {
  const hero = `<div id="byHero"><div><h1><span id="byTitle">${esc(title)}</span><sup id="byCount">(${count})</sup></h1><p id="byIntro">${esc(intro)}</p></div><a class="ph" href="/events/" aria-label="See our events"><span>Events →</span></a></div>`;
  return html.replace('<div id="activeFiltersRow"', () => hero + '<div id="activeFiltersRow"');
}
// Page numbers (?page=2). Returns null for a number past the last page.
export const PAGE_SIZE = 25;
export function pageOf(url, total) {
  const page = Math.max(1, parseInt(url.searchParams.get("page"), 10) || 1);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  return page > pages ? null : { page, pages };
}
export const pageQuery = (page) => (page > 1 ? `?page=${page}` : "");
export const pageTitle = (title, page) => (page > 1 ? title.replace(/ (\||—) 64CAST$/, ` — Page ${page} | 64CAST`) : title);
// Plain page links for visitors and search engines without scripts. The page script replaces them.
export function fillPageLinks(html, path, { page, pages }) {
  if (pages < 2) return html;
  const links = Array.from({ length: pages }, (_, i) => i + 1).map((n) =>
    `<a href="${path}${pageQuery(n)}"${n === page ? ' aria-current="page"' : ""} style="height:36px;min-width:36px;padding:0 10px;border-radius:999px;display:inline-flex;align-items:center;justify-content:center;font-size:.7rem;border:1px solid ${n === page ? "#0a0a0a" : "rgba(0,0,0,.12)"};background:${n === page ? "#0a0a0a" : "#fff"};color:${n === page ? "#fff" : "#0a0a0a"};">${n}</a>`).join(" ");
  return html.replace(/<div id="loadMoreWrap" style="display:none;([^"]*)"><\/div>/, (m, css) => `<div id="loadMoreWrap" style="display:flex;${css}">${links}</div>`);
}
export function addToHead(html, tag) {
  return html.replace("</head>", () => tag + "\n</head>");
}
export function breadcrumb(items) {
  return `<script type="application/ld+json">${jsonForScript({
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: SITE + path }))
  })}</script>`;
}
export function page(html, status = 200, maxAge = 300) {
  return new Response(html, { status, headers: { "content-type": "text/html; charset=UTF-8", "cache-control": `public, max-age=${maxAge}` } });
}
export async function notFound(context) {
  const res = await context.env.ASSETS.fetch(new Request(new URL("/404", context.request.url).toString()));
  return new Response(await res.text(), { status: 404, headers: { "content-type": "text/html; charset=UTF-8", "cache-control": "no-store" } });
}
