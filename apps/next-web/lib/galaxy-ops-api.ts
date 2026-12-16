export interface PublicationConfig {
  publication: string;
  name: string;
  site_title?: string;
  site_tagline?: string;
  hero_image?: string;
  hero_image_alt?: string;
  logo_image?: string;
  hero_overlay_color?: string;
  theme_key?: string;
  default_language?: string;
  languages?: string[];
  categories?: string[];
  content_profile?: string;
  internal_link_profile?: string;
  agent_posting_enabled?: boolean;
  agent_languages?: string[];
}

export interface PublishedArticle {
  name: string;
  title: string;
  slug: string;
  excerpt?: string;
  content_type?: string;
  featured_image?: string;
  category?: string;
  noindex?: number;
  published_at?: string;
  updated_at?: string;
  seo_title?: string;
  meta_description?: string;
  primary_keyword?: string;
  publication?: string;
  language?: string;
  translation_group?: string;
  /** Minutes to read, counted by the CMS from the body (the list itself carries no body). */
  reading_time?: number;
  word_count?: number;
}

export interface ArticleTranslation {
  name: string;
  title: string;
  slug: string;
  language?: string;
}

export interface PublishedArticleDetail extends PublishedArticle {
  body?: string;
  canonical_url?: string;
  value_type?: string;
  related?: PublishedArticle[];
  translations?: ArticleTranslation[];
}

export interface CategoryNode {
  name: string;
  code: string;
  slug: string;
  description: string;
  icon: string;
  publication_code: string | null;
  subdomain: string | null;
  hostname: string | null;
  is_global: boolean;
  sort_order: number;
  featured: boolean;
  content_types: string[];
  children: CategoryNode[];
  /** Number of published articles in this node and its children. */
  article_count?: number;
}

const FALLBACK_API = "https://pf.digigalaxy.cloud";
const CACHE_PREFIX = "ogh_api_";
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

function apiBase(): string {
  const configured = process.env.NEXT_PUBLIC_ADMIN_API_URL?.trim();
  if (configured) return configured.replace(/\/+$/, "");
  return FALLBACK_API;
}

interface CacheEntry<T> {
  data: T;
  ts: number;
}

function cacheGet<T>(key: string): T | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(CACHE_PREFIX + key);
    if (!raw) return null;
    const entry: CacheEntry<T> = JSON.parse(raw);
    if (Date.now() - entry.ts > CACHE_TTL_MS) {
      localStorage.removeItem(CACHE_PREFIX + key);
      return null;
    }
    return entry.data;
  } catch {
    return null;
  }
}

function cacheSet<T>(key: string, data: T): void {
  if (typeof window === "undefined") return;
  try {
    const entry: CacheEntry<T> = { data, ts: Date.now() };
    localStorage.setItem(CACHE_PREFIX + key, JSON.stringify(entry));
  } catch {
    // localStorage full or unavailable — ignore
  }
}

// Server-side (per Worker isolate) cache so layout + page fetches of the same
// endpoint collapse into one upstream call on force-dynamic renders.
const SERVER_CACHE_TTL_MS = 60 * 1000;
const serverCache = new Map<string, CacheEntry<unknown>>();

function serverCacheGet<T>(key: string): T | undefined {
  const hit = serverCache.get(key);
  if (!hit) return undefined;
  if (Date.now() - hit.ts > SERVER_CACHE_TTL_MS) {
    serverCache.delete(key);
    return undefined;
  }
  return hit.data as T;
}

async function getJson<T>(path: string, fresh = false): Promise<T | null> {
  if (typeof window === "undefined") {
    const hit = serverCacheGet<T>(path);
    if (hit !== undefined) return hit;
  }
  const cached = fresh ? null : cacheGet<T>(path);
  if (cached !== null) return cached;

  try {
    const res = await fetch(`${apiBase()}/api/method/gop.api.${path}`, {
      ...(fresh ? { cache: "no-store" as const } : { next: { revalidate: 120 } }),
      headers: {
        Accept: "application/json",
        "Cache-Control": "public, s-maxage=120, stale-while-revalidate=300",
      },
    });
    if (!res.ok) return null;
    const data = await res.json();
    const result = data?.message ?? null;
    if (result !== null) {
      if (!fresh) cacheSet(path, result);
      if (typeof window === "undefined") serverCache.set(path, { data: result, ts: Date.now() });
    }
    return result;
  } catch {
    return null;
  }
}

export async function fetchPublicationConfig(code?: string, host?: string): Promise<PublicationConfig | null> {
  const params = new URLSearchParams();
  if (code) params.set("code", code);
  if (host) params.set("host", host);
  const qs = params.toString() ? `?${params.toString()}` : "";
  return getJson<PublicationConfig>(`publication_config${qs}`);
}

export async function fetchPublishedArticles(opts: {
  publication?: string;
  language?: string;
  category?: string;
  page?: number;
}): Promise<{ items: PublishedArticle[]; total: number; page: number } | null> {
  const params = new URLSearchParams({
    page: String(opts.page || 1),
    // Fresh cache key after moving the static catalogue into the CMS.
    page_size: "48",
  });
  if (opts.publication) params.set("publication", opts.publication);
  if (opts.language) params.set("language", opts.language);
  if (opts.category) params.set("category", opts.category);
  return getJson(`list_published?${params.toString()}`);
}

/** Load every page for views that filter or paginate the complete catalogue. */
export async function fetchAllPublishedArticles(opts: { publication?: string } = {}): Promise<PublishedArticle[] | null> {
  const first = await fetchPublishedArticles({ ...opts, page: 1 });
  if (!first) return null;
  const items = [...first.items];
  const pageSize = 48;
  const lastPage = Math.ceil(first.total / pageSize);
  if (lastPage > 1) {
    const rest = await Promise.all(
      Array.from({ length: lastPage - 1 }, (_, i) =>
        fetchPublishedArticles({ ...opts, page: i + 2 })
      )
    );
    for (const next of rest) {
      if (!next || !next.items.length) return null;
      items.push(...next.items);
    }
  }
  return [...new Map(items.map((item) => [item.slug, item])).values()];
}

export async function fetchArticleBySlug(
  slug: string,
  publication?: string
): Promise<PublishedArticleDetail | null> {
  const params = new URLSearchParams({ slug });
  if (publication) params.set("publication", publication);
  return getJson<PublishedArticleDetail>(`get_by_slug?${params.toString()}`);
}

export interface ContentCategoryNode {
  slug: string;
  name: string;
  code: string;
  niche: string;
  level: number;
  description: string;
  icon: string;
  subdomain: string;
  content_types: string[];
  featured: boolean;
  article_count: number;
  children: ContentCategoryNode[];
}

/** Hierarchical article category tree: main group, subgroup, and leaves. */
export async function fetchContentCategories(niche?: string): Promise<ContentCategoryNode[] | null> {
  const params = new URLSearchParams();
  if (niche) params.set("niche", niche);
  const qs = params.toString();
  const message = await getJson<ContentCategoryNode[] | { categories?: ContentCategoryNode[] }>(
    `list_content_categories${qs ? `?${qs}` : ""}`
  );
  if (!message) return null;
  const categories = Array.isArray(message) ? message : message.categories;
  return Array.isArray(categories) ? categories : null;
}

export async function fetchCategories(opts: {
  code?: string;
  host?: string;
}): Promise<CategoryNode[] | null> {
  const params = new URLSearchParams();
  if (opts.code) params.set("code", opts.code);
  if (opts.host) params.set("host", opts.host);
  const qs = params.toString() ? `?${params.toString()}` : "";
  const data = await getJson<{ categories: CategoryNode[] }>(`list_categories${qs}`);
  return data?.categories ?? null;
}
