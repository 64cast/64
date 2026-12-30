// Homepage: the static page with the three product rows already filled in.
import { loadProducts, cardHtml, fillGrid, statusKey, byOrder, page } from "./_seo.js";

export async function onRequestGet(context) {
  const { request, env } = context;
  const res = await env.ASSETS.fetch(request);
  const products = await loadProducts(env);
  context.data.products = products;
  if (!products || !res.ok) return res;
  let html = await res.text();
  const live = products.filter((p) => statusKey(p) !== "sold").sort(byOrder);
  const row = (list, badge) => list.slice(0, 12).map((p) => cardHtml(p, { home: true, badge: badge(p) })).join("");
  const pre = (p) => (statusKey(p) === "preorder" ? "Pre-Order" : "");
  html = fillGrid(html, "newArrivalsGrid", row(live, pre));
  html = fillGrid(html, "stockGrid", row(live.filter((p) => statusKey(p) === "instock"), () => "In Stock"));
  html = fillGrid(html, "preorderGrid", row(live.filter((p) => statusKey(p) === "preorder"), pre));
  return page(html, 200, 60);
}
