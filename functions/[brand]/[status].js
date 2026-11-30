// /<brand>/instock and /<brand>/preorder - the brand page with one status pre-selected.
// Anything else with two path parts (e.g. /events/events.json, /assets/brands/x.png) passes straight through.
import { STATUS_ROUTES, findBrand, renderBrandPage } from "../[brand].js";

export async function onRequest(context) {
  const { params } = context;
  const status = STATUS_ROUTES[String(params.status || "").toLowerCase().replace(/[-\s]+/g, "")];
  if (!status) return context.next();
  const brand = findBrand(params.brand);
  if (!brand) return context.next();
  return renderBrandPage(context, brand, status);
}
