// New Arrivals: the 50 newest live products, already in the page HTML.
import { loadProducts, cardHtml, fillGrid, listingHero, statusKey, byOrder, page } from "../_seo.js";

export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const res = await env.ASSETS.fetch(new Request(new URL("/new-arrivals/", url.origin).toString(), request));
  if (!res.ok || url.search) return res;
  const products = await loadProducts(env);
  if (!products) return res;
  const list = products.filter((p) => statusKey(p) !== "sold").sort(byOrder).slice(0, 50);
  let html = await res.text();
  html = listingHero(html, "New Arrivals", list.length, "The 50 latest pieces added to 64CAST — fresh in-hand drops and newly opened pre-orders, newest first.");
  html = fillGrid(html, "stockGrid", list.map((p) => cardHtml(p, { badge: statusKey(p) === "preorder" ? "Pre-Order" : "" })).join(""));
  return page(html);
}
