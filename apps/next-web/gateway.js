// Cloudflare Workers Cache gateway for the OpenNext app.
//
// The Workers Cache key is entrypoint + path + query — the hostname is NOT part
// of it, so this multi-subdomain tenant cannot cache the default entrypoint
// directly. The gateway (cache disabled in wrangler.toml) forwards every
// request to the CachedApp entrypoint (cache enabled) with an explicit
// cf.cacheKey of hostname + path + search, and CachedApp stamps edge TTLs on
// public document responses while forcing everything else to no-store (a 200
// with no Cache-Control would otherwise be cached heuristically for ~2h).
import { WorkerEntrypoint } from "cloudflare:workers";
import app, {
  DOQueueHandler,
  DOShardedTagCache,
  BucketCachePurge,
} from "./.open-next/worker.js";

export { DOQueueHandler, DOShardedTagCache, BucketCachePurge };

const EDGE_MAX_AGE = 300;
const EDGE_STALE_WHILE_REVALIDATE = 120;

const NEVER_CACHE_PREFIXES = ["/api", "/admin", "/_next", "/cdn-cgi"];

function isCacheablePath(pathname) {
  return !NEVER_CACHE_PREFIXES.some((p) => pathname.startsWith(p));
}

function isCacheableDocument(request, response) {
  if (request.method !== "GET" && request.method !== "HEAD") return false;
  if (response.status !== 200) return false;
  if (response.headers.has("set-cookie")) return false;
  if (request.headers.has("authorization")) return false;
  const contentType = response.headers.get("content-type") || "";
  return contentType.includes("text/html") || contentType.includes("text/x-component");
}

export class CachedApp extends WorkerEntrypoint {
  async fetch(request) {
    const response = await app.fetch(request, this.env, this.ctx);
    const url = new URL(request.url);
    const headers = new Headers(response.headers);

    if (url.pathname.startsWith("/_next/static/") && response.status === 200) {
      // Build-time content-hashed chunks (CSS/JS/fonts): the URL changes with
      // every rebuild, so browsers may cache them forever.
      headers.set("cache-control", "public, max-age=31536000, immutable");
    } else if (
      isCacheablePath(url.pathname) &&
      isCacheableDocument(request, response)
    ) {
      // Browser revalidates; Cloudflare edge holds the copy for EDGE_MAX_AGE.
      headers.set("cache-control", "public, max-age=0");
      headers.set(
        "cdn-cache-control",
        `max-age=${EDGE_MAX_AGE}, stale-while-revalidate=${EDGE_STALE_WHILE_REVALIDATE}`
      );
    } else if (!headers.has("cache-control")) {
      headers.set("cache-control", "private, no-store");
    }

    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  }
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    return ctx.exports.CachedApp.fetch(request, {
      cf: { cacheKey: `${url.hostname}${url.pathname}${url.search}` },
    });
  },
};
