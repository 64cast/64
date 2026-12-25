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

export async function onRequest(context) {
  const res = await context.next();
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
