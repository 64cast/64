// /sitemap.xml - built from the live product list, so new products appear by themselves.
import { BRANDS } from "./[brand].js";
import { SITE, loadProducts, statusKey, sameBrand, modelOf, productPath, imgOf, esc } from "./_seo.js";

export async function onRequestGet({ env }) {
  const products = await loadProducts(env);
  if (!products) return new Response("Product list unavailable, try again shortly.", { status: 503, headers: { "retry-after": "300", "cache-control": "no-store" } });
  const live = products.filter((p) => statusKey(p) !== "sold" && modelOf(p));
  const urls = ["/", "/new-arrivals/", "/current-stock/", "/instock", "/preorder", "/events/", "/faq/"].map((u) => [u]);
  for (const b of BRANDS) {
    if (b.slug === "sparky") continue; // alias of sparkmodel
    const own = live.filter((p) => sameBrand(p, b.name));
    if (!own.length) continue;
    urls.push([`/${b.slug}`]);
    // A status page that repeats the whole brand page is left out (its canonical link points to the brand page)
    for (const s of ["instock", "preorder"]) if (own.some((p) => statusKey(p) === s) && own.some((p) => statusKey(p) !== s)) urls.push([`/${b.slug}/${s}`]);
  }
  for (const p of live) {
    const img = imgOf(p, "IMG1");
    urls.push([productPath(p), /^https:/.test(img) ? img : ""]);
  }
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n` +
    urls.map(([u, img]) => `<url><loc>${esc(SITE + u)}</loc>${img ? `<image:image><image:loc>${esc(img)}</image:loc></image:image>` : ""}</url>`).join("\n") + `\n</urlset>\n`;
  return new Response(xml, { headers: { "content-type": "application/xml; charset=UTF-8", "cache-control": "public, max-age=3600" } });
}
