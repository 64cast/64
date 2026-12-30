// New Arrivals: the 50 newest live products, already in the page HTML.
import { loadProducts, cardHtml, fillGrid, listingHero, statusKey, byOrder, page } from "../_seo.js";

export async function onRequestGet(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const res = await env.ASSETS.fetch(new Request(new URL("/new-arrivals/", url.origin).toString(), request));
  if (!res.ok || url.search) return res;
  const products = await loadProducts(env);
  context.data.products = products;
  if (!products) return res;
  const list = products.filter((p) => statusKey(p) !== "sold").sort(byOrder).slice(0, 50);
  let html = await res.text();
  html = listingHero(html, "New 1:64 Diecast Arrivals in the UAE", list.length, "The 50 newest 1:64 models at 64CAST, with cars already in hand and newly opened pre-orders. Newest first, so check here if you collect a brand and want to catch each release.");
  html = fillGrid(html, "stockGrid", list.map((p) => cardHtml(p, { badge: statusKey(p) === "preorder" ? "Pre-Order" : "" })).join(""));
  return page(html);
}
