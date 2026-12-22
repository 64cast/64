// All Stock page. Filtered links (?brand=, ?q=, ?status=) are left to the page script.
import { renderListing } from "../[brand].js";
import { page } from "../_seo.js";

export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const res = await env.ASSETS.fetch(new Request(new URL("/current-stock/", url.origin).toString(), request));
  if (!res.ok || url.search) return res;
  return page(await renderListing(await res.text(), env, null, null));
}
