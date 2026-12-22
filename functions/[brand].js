import { loadProducts, cardHtml, fillGrid, listingHero, statusKey, sameBrand, byListing, breadcrumb, addToHead, esc } from "./_seo.js";

export const BRANDS = [
  { slug: "hotwheels", name: "Hot Wheels", logo: "" },
  { slug: "minigt", name: "Mini GT", logo: "https://pub-93350f16ecf844b7824fa0a683487d84.r2.dev/PI/minigt.jpg" },
  { slug: "tarmacworks", name: "Tarmac Works", logo: "https://pub-93350f16ecf844b7824fa0a683487d84.r2.dev/PI/tarmacworks.jpg" },
  { slug: "inno64", name: "Inno64", logo: "https://pub-93350f16ecf844b7824fa0a683487d84.r2.dev/PI/inno64.jpg" },
  { slug: "poprace", name: "PopRace", logo: "https://pub-93350f16ecf844b7824fa0a683487d84.r2.dev/PI/poprace.jpg" },
  { slug: "bbrmodels", name: "BBR Models", logo: "https://pub-93350f16ecf844b7824fa0a683487d84.r2.dev/PI/bbrmodels.jpg" },
  { slug: "cmmodel", name: "CM Model", logo: "https://pub-93350f16ecf844b7824fa0a683487d84.r2.dev/PI/cmmodel.jpg" },
  { slug: "hobbyjapan", name: "Hobby Japan", logo: "https://pub-93350f16ecf844b7824fa0a683487d84.r2.dev/PI/hobbyjapan.jpg" },
  { slug: "ignitionmodel", name: "Ignition Model", logo: "https://pub-93350f16ecf844b7824fa0a683487d84.r2.dev/PI/ignitionmodel.png" },
  { slug: "kaidohouse", name: "Kaido House", logo: "https://pub-93350f16ecf844b7824fa0a683487d84.r2.dev/PI/kaidohouse.jpg" },
  { slug: "lego", name: "Lego", logo: "https://pub-93350f16ecf844b7824fa0a683487d84.r2.dev/PI/lego.jpg" },
  { slug: "motorhelix", name: "Motorhelix", logo: "https://pub-93350f16ecf844b7824fa0a683487d84.r2.dev/PI/motorhelix.jpg" },
  { slug: "arbox", name: "AR Box", logo: "/assets/brands/arbox.png" },
  { slug: "trendshobby", name: "Trends Hobby", logo: "/assets/brands/trends-hobby.png" },
  { slug: "americandiorama", name: "American Diorama", logo: "/assets/brands/american-diorama.png" },
  { slug: "gcd", name: "GCD", logo: "/assets/brands/gcd.png" },
  { slug: "tiny", name: "Tiny", logo: "/assets/brands/tiny.png" },
  { slug: "sparkmodel", name: "Spark Model", logo: "/assets/brands/sparky.png" },
  { slug: "sparky", name: "Spark Model", logo: "/assets/brands/sparky.png" },
  { slug: "uniquemodel", name: "Unique Model", logo: "/assets/brands/unique-model.png" },
  { slug: "pgm", name: "PGM", logo: "/assets/brands/pgm.png" },
  { slug: "kyosho", name: "Kyosho", logo: "/assets/brands/kyosho.png" },
  { slug: "bmcreations", name: "BM Creations", logo: "https://pub-93350f16ecf844b7824fa0a683487d84.r2.dev/PI/bmcreations.png" },
  { slug: "works", name: "Works", logo: "https://pub-93350f16ecf844b7824fa0a683487d84.r2.dev/PI/works.png" }
];

// Matches /minigt, /MiniGT, /poprace, etc. at the root level (no hyphens).
// Falls through (context.next()) for anything that isn't a known brand slug,
// so it never shadows /current-stock, /new-arrivals, /faq, /admin-8822, /product/*.
export const STATUS_ROUTES = { instock: "instock", currentstock: "instock", preorder: "preorder", preorders: "preorder" };

export async function onRequest(context) {
  const { params } = context;
  const slug = decodeURIComponent(params.brand || "").trim().toLowerCase().replace(/[-\s]+/g, "");
  // Site-wide status pages: /instock and /preorder
  if (STATUS_ROUTES[slug]) return renderBrandPage(context, null, STATUS_ROUTES[slug]);
  const brand = BRANDS.find((b) => b.slug === slug);
  if (!brand) return context.next();
  return renderBrandPage(context, brand, null);
}

export function findBrand(slugRaw) {
  const slug = decodeURIComponent(slugRaw || "").trim().toLowerCase().replace(/[-\s]+/g, "");
  return BRANDS.find((b) => b.slug === slug) || null;
}

// Serves the shop page for a brand (or all brands) and an optional status (instock / preorder).
export async function renderBrandPage(context, brand, status) {
  const { request, env } = context;
  const url = new URL(request.url);
  const pageUrl = new URL("/current-stock/", url.origin);
  const pageRes = await env.ASSETS.fetch(new Request(pageUrl.toString(), request));
  let html = await pageRes.text();

  const brandSlug = brand ? (brand.slug === "sparky" ? "sparkmodel" : brand.slug) : "";
  const inject = [];
  if (brand) inject.push(`window.__BRAND_ROUTE__=${JSON.stringify(brand.name)};window.__BRAND_LOGO__=${JSON.stringify(brand.logo)};`);
  inject.push(`window.__BRAND_SLUG__=${JSON.stringify(brandSlug)};`);
  if (status) inject.push(`window.__STATUS_ROUTE__=${JSON.stringify(status)};`);
  html = html.replace("</head>", `<script>${inject.join("")}</script></head>`);

  const who = brand ? brand.name + " " : "";
  let title, description, path;
  if (status === "instock") {
    title = `${who}Instock — 64CAST`;
    description = `${who}1:64 diecast in stock now at 64CAST, UAE — order on WhatsApp, no upfront payment.`;
    path = brand ? `/${brandSlug}/instock` : "/instock";
  } else if (status === "preorder") {
    title = `${who}Pre-Orders — 64CAST`;
    description = `Pre-order upcoming ${who}1:64 diecast at 64CAST, UAE — reserve on WhatsApp, no upfront payment.`;
    path = brand ? `/${brandSlug}/preorder` : "/preorder";
  } else {
    title = `${brand.name} — 64CAST`;
    description = `Shop ${brand.name} 1:64 diecast — instock and pre-orders, checkout on WhatsApp.`;
    path = `/${brandSlug}`;
  }
  const canonical = `https://64cast.com${path}`;
  html = upsertMeta(html, "og:title", title, "property");
  html = upsertMeta(html, "og:description", description, "property");
  if (brand && brand.logo) html = upsertMeta(html, "og:image", brand.logo, "property");
  html = upsertMeta(html, "twitter:title", title, "name");
  html = upsertMeta(html, "twitter:description", description, "name");
  html = html.replace(/<title[^>]*>.*?<\/title>/i, `<title id="pageTitle">${escapeHtml(title)}</title>`);
  html = upsertMeta(html, "description", description, "name");
  html = upsertMeta(html, "og:url", canonical, "property");
  html = html.replace(/<link rel="canonical"[^>]*>/i, `<link rel="canonical" href="${canonical}">`);

  if (brand) {
    const crumbs = [["Home", "/"], [brand.name, `/${brandSlug}`]];
    if (status) crumbs.push([status === "preorder" ? "Pre-Orders" : "Instock", path]);
    html = addToHead(html, breadcrumb(crumbs));
  }
  html = await renderListing(html, env, brand, status);

  return new Response(html, {
    status: 200,
    headers: { "content-type": "text/html; charset=UTF-8", "cache-control": "public, max-age=300" }
  });
}

const INTRO = {
  all: ["All Stock", "1:64 diecast instock and on pre-order — Mini GT, Tarmac Works, Inno64, POP RACE and more, hand-picked for UAE collectors. Order on WhatsApp, no upfront payment."],
  instock: ["Instock", "1:64 diecast instock now — Mini GT, Tarmac Works, Inno64, POP RACE and more. Order on WhatsApp, no upfront payment."],
  preorder: ["Pre-Order", "Lock in upcoming releases before they land. Reserve on WhatsApp with no upfront payment — we confirm stock and ETA before you pay."]
};

// Puts the heading and the first page of products into the HTML; the page script then takes over.
export async function renderListing(html, env, brand, status) {
  if (brand) html = html.replace(/<div id="brandHeroName"([^>]*)><\/div>/, (m, attrs) => `<h1 id="brandHeroName"${attrs.replace("margin-bottom:4px", "font-weight:inherit;margin:0 0 4px")}>${esc(brand.name)}</h1>`);
  const products = await loadProducts(env);
  const live = products ? products.filter((p) => statusKey(p) !== "sold" && (!brand || sameBrand(p, brand.name))) : [];
  const list = live.filter((p) => !status || statusKey(p) === status).sort(byListing);
  if (brand) {
    html = html.replace('id="brandHero" style="display:none;', 'id="brandHero" style="display:flex;')
      .replace('<img id="brandHeroLogo" alt=""', () => `<img id="brandHeroLogo" alt=""${brand.logo ? ` src="${esc(brand.logo)}"` : " hidden"}`);
    if (products) html = html.replace(/(<div id="brandHeroCount"[^>]*>)/, (m) => `${m}${live.length} ${live.length === 1 ? "Piece" : "Pieces"}`);
  } else if (products) {
    html = listingHero(html, ...[INTRO[status || "all"]].flatMap(([t, i]) => [t, list.length, i]));
  }
  return fillGrid(html, "stockGrid", list.slice(0, 25).map((p) => cardHtml(p, { badge: statusKey(p) === "preorder" ? "Pre-Order" : "" })).join(""));
}

function escapeHtml(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
function upsertMeta(html, key, content, attr) {
  const escaped = escapeHtml(content);
  const re = new RegExp(`<meta\\s+[^>]*${attr}=["']${key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}["'][^>]*>`, "i");
  const tag = `<meta ${attr}="${key}" content="${escaped}">`;
  if (re.test(html)) return html.replace(re, tag);
  return html.replace("</head>", `${tag}\n</head>`);
}
