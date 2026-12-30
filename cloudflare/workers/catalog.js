import sitemap from "../../apps/catalog/api/sitemap.js";
import track from "../../apps/catalog/api/track.js";
import botPages from "../../apps/catalog/middleware.js";
import { withHeaders } from "./responses.js";

const LIVE_HOST = "deera.id";
const BOT_PAGE_RE = /^\/(catalog\/?|(code|pasar)(\/.*)?)?$/;

export function withVisitorPlace(request) {
  const { country, regionCode, city } = request.cf ?? {};
  const headers = new Headers(request.headers);
  const place = {
    "x-vercel-ip-country": country,
    "x-vercel-ip-country-region": regionCode,
    "x-vercel-ip-city": city,
  };
  for (const [name, value] of Object.entries(place)) {
    if (value) headers.set(name, encodeURIComponent(value));
    else headers.delete(name);
  }
  return new Request(request, { headers });
}

async function serverResponse(request, pathname) {
  if (pathname === "/api/track") return track(withVisitorPlace(request));
  if (pathname === "/sitemap.xml" || pathname === "/api/sitemap") return sitemap();
  if (!BOT_PAGE_RE.test(pathname)) return null;
  const page = await botPages(request).catch(() => null);
  return page?.headers.has("x-middleware-next") ? null : page;
}

export default {
  async fetch(request, env) {
    const { hostname, pathname } = new URL(request.url);
    const response = await serverResponse(request, pathname);
    if (!response) return env.ASSETS.fetch(request);
    return withHeaders(response, hostname === LIVE_HOST ? {} : { "X-Robots-Tag": "noindex" });
  },
};
