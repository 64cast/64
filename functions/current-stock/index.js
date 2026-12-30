// All Stock page. Filtered links (?brand=, ?q=, ?status=) are left to the page script; ?page= is done here.
import { renderListing, pick } from "../[brand].js";
import { loadProducts, notFound, page, pageOf, pageQuery, pageTitle } from "../_seo.js";

export async function onRequestGet(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const res = await env.ASSETS.fetch(new Request(new URL("/current-stock/", url.origin).toString(), request));
  if (!res.ok || [...url.searchParams.keys()].some((k) => k !== "page")) return res;
  const products = await loadProducts(env);
  context.data.products = products;
  const paging = products ? pageOf(url, pick(products, null, null).list.length) : { page: 1, pages: 1 };
  if (!paging) return notFound(context);
  let html = await res.text();
  if (paging.page > 1) {
    const at = `https://64cast.com/current-stock/${pageQuery(paging.page)}`;
    html = html.replace(/(<title[^>]*>)([^<]*)(<\/title>)/, (m, a, t, b) => a + pageTitle(t, paging.page) + b)
      .replace(/(<meta (?:property|name)="(?:og|twitter):title" content=")([^"]*)/g, (m, a, t) => a + pageTitle(t, paging.page))
      .replace(/(<link rel="canonical" href=")[^"]*/, (m, a) => a + at)
      .replace(/(<meta property="og:url" content=")[^"]*/, (m, a) => a + at);
  }
  return page(renderListing(html, products, null, null, paging, "/current-stock/"));
}
