import { SITE, loadProducts, notFound, esc, statusKey, breadcrumb, addToHead } from "../_seo.js";
import { findBrand } from "../[brand].js";

const FALLBACK_IMAGE = "https://pub-93350f16ecf844b7824fa0a683487d84.r2.dev/64_LOGO_Falcon.png";

export async function onRequest(context) {
  const { request, params, env } = context;
  const url = new URL(request.url);
  const model = decodeURIComponent(params.model || "").trim();

  // Unknown models get a real "not found" page. If the product list can't be reached, show the shop as before.
  const products = await loadProducts(env);
  const product = products ? products.find((p) => productModel(p) === model) || null : null;
  if (products && !product) return notFound(context);

  const indexRes = await env.ASSETS.fetch(new Request(new URL("/", url.origin).toString(), request));
  let html = await indexRes.text();

  const origin = SITE;
  const fallback = {
    title: model ? `64CAST — ${model}` : "64CAST",
    description: "64CAST product preview.",
    image: FALLBACK_IMAGE,
    url: `${origin}/product/${encodeURIComponent(model)}`
  };

  const meta = product ? buildMeta(product, origin, model) : fallback;

  html = upsertMeta(html, "property", "og:type", "product");
  html = upsertMeta(html, "property", "og:title", meta.title);
  html = upsertMeta(html, "property", "og:description", meta.description);
  html = upsertMeta(html, "property", "og:image", meta.image);
  html = upsertMeta(html, "property", "og:image:secure_url", meta.image);
  html = upsertMeta(html, "property", "og:url", meta.url);
  html = upsertMeta(html, "name", "twitter:card", "summary_large_image");
  html = upsertMeta(html, "name", "twitter:title", meta.title);
  html = upsertMeta(html, "name", "twitter:description", meta.description);
  html = upsertMeta(html, "name", "twitter:image", meta.image);
  html = html.replace(/<title[^>]*>.*?<\/title>/i, `<title>${escapeAttr(meta.title)} — 64CAST</title>`);
  html = upsertMeta(html, "name", "description", meta.description);
  html = html.replace(/<link rel="canonical"[^>]*>/i, `<link rel="canonical" href="${escapeAttr(meta.url)}">`);
  if (product) {
    const status = String(product.STATUS || "").toLowerCase();
    const availability = status === "preorder" ? "https://schema.org/PreOrder"
      : (status === "sold" || Number(product.QTY || 0) <= 0) ? "https://schema.org/OutOfStock"
      : "https://schema.org/InStock";
    const ld = {
      "@context": "https://schema.org",
      "@type": "Product",
      name: productName(product) || model,
      sku: model,
      image: [meta.image],
      brand: productBrand(product) ? { "@type": "Brand", name: productBrand(product) } : undefined,
      url: meta.url,
      description: meta.description,
      offers: {
        "@type": "Offer",
        price: String(Number(product.PRICE || 0)),
        priceCurrency: "AED",
        availability,
        itemCondition: "https://schema.org/NewCondition",
        url: meta.url,
        seller: { "@type": "Organization", name: "64CAST" },
        shippingDetails: [
          { "@type": "OfferShippingDetails", shippingRate: { "@type": "MonetaryAmount", value: "20", currency: "AED" }, shippingDestination: { "@type": "DefinedRegion", addressCountry: "AE", addressRegion: ["DU"] }, deliveryTime: { "@type": "ShippingDeliveryTime", handlingTime: { "@type": "QuantitativeValue", minValue: 0, maxValue: 1, unitCode: "DAY" }, transitTime: { "@type": "QuantitativeValue", minValue: 0, maxValue: 4, unitCode: "DAY" } } },
          { "@type": "OfferShippingDetails", shippingRate: { "@type": "MonetaryAmount", value: "30", currency: "AED" }, shippingDestination: { "@type": "DefinedRegion", addressCountry: "AE", addressRegion: ["AZ", "SH"] }, deliveryTime: { "@type": "ShippingDeliveryTime", handlingTime: { "@type": "QuantitativeValue", minValue: 0, maxValue: 1, unitCode: "DAY" }, transitTime: { "@type": "QuantitativeValue", minValue: 0, maxValue: 4, unitCode: "DAY" } } }
        ],
        hasMerchantReturnPolicy: { "@type": "MerchantReturnPolicy", applicableCountry: "AE", returnPolicyCategory: "https://schema.org/MerchantReturnNotPermitted" }
      }
    };
    html = html.replace("</head>", () => `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, "\\u" + "003c")}</script>\n</head>`);
  }
  if (product) {
    const brand = findBrand(productBrand(product));
    const crumbs = [["Home", "/"]];
    if (brand) crumbs.push([brand.name, `/${brand.slug === "sparky" ? "sparkmodel" : brand.slug}`]);
    crumbs.push([productName(product) || model, `/product/${encodeURIComponent(model)}`]);
    html = addToHead(html, breadcrumb(crumbs));
    // The product is this page's main heading, so the shop slogan steps down
    html = html.replace(/<h1>(Limited Pieces[\s\S]*?)<\/h1>/, '<div class="h1">$1</div>');
    html = html.replace('<div id="productDetailOverlay" class="drawer-overlay">', '<div id="productDetailOverlay" class="drawer-overlay open">');
    html = html.replace('<div id="detailContent" style="flex:1;"></div>', () => `<div id="detailContent" style="flex:1;">${detailHtml(product, model, brand)}</div>`);
  }
  html = html.replace("</head>", () => `<script>window.__PRODUCT_ROUTE_MODEL__=${JSON.stringify(model).replace(/</g, "\\u003c")};</script></head>`);

  return new Response(html, {
    status: 200,
    headers: {
      "content-type": "text/html; charset=UTF-8",
      "cache-control": "public, max-age=300"
    }
  });
}

function __off(p){var a=Number(p&&p.PRICE||0),m=Number(p&&p.ORIGPRICE||0);return a>0&&m>a?Math.round((m-a)/m*100):0;}
function __offBadge(p){var o=__off(p);return o>0?'<div class="offbadge">'+o+'% off</div>':'';}
function __mrpS(p){return __off(p)>0?'<s class="mrp"><span class="vh">Market price </span>AED '+Number(p.ORIGPRICE)+'</s>':'';}
function __mrpL(p){var o=__off(p);if(!o)return '';var m=Number(p.ORIGPRICE),sv=+(m-Number(p.PRICE)).toFixed(2);return '<s class="mrp"><span class="vh">Market price </span>AED '+m+'</s><div class="mrpoff">You save AED '+sv+' ('+o+'% off market price)</div>';}
function detailHtml(p, model, brand) {
  const st = statusKey(p);
  const status = st === "sold" ? "Sold" : st === "preorder" ? `Pre-Order · ${p.ETA || "TBD"}` : String(p.STATUS || "").toLowerCase() === "readytocollect" ? "Ready to Collect" : "Ready Stock";
  return `<div data-ssr="1"><div style="aspect-ratio:1/1;background:#fff;border-radius:12px;overflow:hidden;margin-bottom:20px;"><img src="${esc(productImage(p))}" alt="${esc(productName(p))}" style="width:100%;height:100%;object-fit:cover;"></div>` +
    `<div style="font-size:.62rem;letter-spacing:2px;text-transform:uppercase;margin-bottom:6px;">${brand ? `<a href="/${brand.slug === "sparky" ? "sparkmodel" : brand.slug}" style="color:#6b6b6b;">${esc(productBrand(p))}</a>` : esc(productBrand(p))}</div>` +
    `<h1 style="font-size:1rem;font-weight:400;text-transform:uppercase;line-height:1.4;margin:0 0 10px;">${esc(productName(p))}</h1>` +
    `<div style="font-size:1rem;font-weight:500;margin-bottom:10px;">AED ${Number(p.PRICE || 0)}${__mrpL(p)}</div>` +
    `<div style="display:inline-block;padding:5px 10px;border-radius:6px;font-size:.6rem;letter-spacing:1px;text-transform:uppercase;font-weight:500;background:rgba(240,112,14,.15);color:#dd5912;">${esc(status)}</div>` +
    `<p style="font-size:.75rem;">Model ${esc(model)}${p.CARBRAND ? " · " + esc(p.CARBRAND) : ""}</p></div>`;
}

function productModel(p) {
  return String((p && (p["MODEL NO."] || p.modelNo || p.model || p.MODEL)) || "").trim();
}
function productName(p) {
  return String((p && (p["PRODUCT NAME"] || p.name || p.productName || p.TITLE)) || "").trim();
}
function productBrand(p) {
  return String((p && (p.BRAND || p.brand)) || "").trim();
}
function productPrice(p) {
  const v = p && (p.PRICE || p.price || p.RATE || p.rate);
  const n = Number(v || 0);
  return n ? `AED ${Number.isInteger(n) ? n : n.toFixed(2)}` : "";
}
function productImage(p, origin) {
  const base = "https://pub-93350f16ecf844b7824fa0a683487d84.r2.dev/PI/";
  let img = String((p && (p.IMG1 || p.img1 || p.image || p.imageUrl || p["IMAGE URL"])) || "").trim();
  if (!img) return FALLBACK_IMAGE;
  if (/^https?:\/\//i.test(img)) return img;
  return base + img.replace(/^\/+/, "");
}
function buildMeta(p, origin, model) {
  const brand = productBrand(p);
  const name = productName(p);
  const price = productPrice(p);
  const title = ([brand, name].filter(Boolean).join(" ") || model) + " 1:64" + (price ? ` — ${price}, UAE` : " — UAE");
  const descParts = [];
  descParts.push([brand, name].filter(Boolean).join(" ") || model);
  if (model) descParts.push(model);
  if (price) descParts.push(price);
  const st = String(p.STATUS || "").toLowerCase();
  descParts.push(st === "preorder" ? "Pre-order on WhatsApp at 64CAST, UAE" : st === "sold" ? "Sold out — see more 1:64 diecast at 64CAST, UAE" : "In stock — order on WhatsApp at 64CAST, UAE");
  if (st !== "sold") descParts.push("Delivery to Dubai, Abu Dhabi and Sharjah");
  return {
    title,
    description: descParts.join(" · "),
    image: productImage(p, origin),
    url: `${origin}/product/${encodeURIComponent(model)}`
  };
}
function escapeAttr(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}
function upsertMeta(html, attr, key, content) {
  const escaped = escapeAttr(content);
  const re = new RegExp(`<meta\\s+[^>]*${attr}=["']${escapeRegExp(key)}["'][^>]*>`, "i");
  const tag = `<meta ${attr}="${key}" content="${escaped}">`;
  if (re.test(html)) return html.replace(re, tag);
  return html.replace("</head>", `${tag}\n</head>`);
}
function escapeRegExp(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
