import { BRANDS } from "./[brand].js";
import { loadProducts, statusKey, sameBrand } from "./_seo.js";

// Adds security headers to every response from 64cast.com (static pages and Functions alike).
// If anything here ever fails, the original response is returned unchanged, so the site keeps working.
const SECURITY_HEADERS = {
  "Strict-Transport-Security": "max-age=31536000",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "SAMEORIGIN",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
  "Content-Security-Policy": "object-src 'none'; base-uri 'self'; frame-ancestors 'self'"
};

// Leaves brands with no products out of the menu and the homepage brand grid; they return by themselves with stock.
async function hideEmptyBrands(context, res) {
  const path = new URL(context.request.url).pathname;
  if (context.request.method !== "GET" || res.status !== 200 || /^\/(admin|pay|linktree|api)/.test(path) || !/^text\/html/i.test(res.headers.get("content-type") || "")) return res;
  const html = await res.clone().text();
  if (!BRANDS.some((b) => html.includes(`/${b.slug}"`))) return res;
  const products = context.data.products !== undefined ? context.data.products : await loadProducts(context.env);
  if (!products) return res;
  const live = products.filter((p) => statusKey(p) !== "sold");
  const empty = new Set(BRANDS.filter((b) => !live.some((p) => sameBrand(p, b.name))).map((b) => b.slug));
  const out = html.replace(/<a\s[^>]*?href="(?:https:\/\/64cast\.com)?\/([a-z0-9]+)"[^>]*>[\s\S]*?<\/a>/g, (m, slug) => (empty.has(slug) ? "" : m));
  if (out === html) return res;
  const headers = new Headers(res.headers);
  for (const h of ["etag", "last-modified", "content-length", "content-encoding"]) headers.delete(h);
  return new Response(out, { status: 200, headers });
}

export async function onRequest(context) {
  let res = await context.next();
  try {
    res = await hideEmptyBrands(context, res);
  } catch (e) {}
  try {
    const out = new Response(res.body, res);
    for (const [k, v] of Object.entries(SECURITY_HEADERS)) {
      if (!out.headers.has(k)) out.headers.set(k, v);
    }
    const path = new URL(context.request.url).pathname;
    if (path.startsWith("/admin")) {
      // Keep the admin page out of search engines and caches
      out.headers.set("X-Robots-Tag", "noindex, nofollow");
      out.headers.set("Cache-Control", "no-store");
    }
    return out;
  } catch (e) {
    return res;
  }
}
