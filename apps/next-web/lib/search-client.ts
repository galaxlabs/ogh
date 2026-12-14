import { Meilisearch } from "meilisearch";
import { articles } from "@/lib/data";
import { SOFTWARE_DIRECTORY, filterDirectory } from "@/lib/directory";
import { fetchPublishedArticles } from "@/lib/galaxy-ops-api";
import { cmsMediaUrl } from "@/lib/cms/media-url";

export interface SearchResult {
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  image: string;
  readingTime: number;
  publishDate: string;
  author: string;
  score?: number;
  kind?: "article" | "software";
  url?: string;
  language?: string;
  publication?: string;
  license?: string;
}

const MEILI_HOST = process.env.MEILI_HOST || "";
const MEILI_KEY = process.env.MEILI_KEY || "";
const MEILI_INDEX = "articles";
const FALLBACK_API = process.env.NEXT_PUBLIC_ADMIN_API_URL || "https://pf.digigalaxy.cloud";

let meiliClient: Meilisearch | null = null;

function getClient(): Meilisearch | null {
  if (!MEILI_HOST) return null;
  if (!meiliClient) {
    meiliClient = new Meilisearch({ host: MEILI_HOST, apiKey: MEILI_KEY || undefined });
  }
  return meiliClient;
}

export async function searchMeili(query: string, limit = 20): Promise<SearchResult[]> {
  const client = getClient();
  if (!client) return searchViaFrappe(query, limit);

  try {
    const index = client.index(MEILI_INDEX);
    const result = await index.search(query, { limit });
    return (result.hits || []).map((hit: Record<string, unknown>) => ({
      slug: String(hit.slug || ""),
      title: String(hit.title || ""),
      excerpt: String(hit.excerpt || ""),
      category: String(hit.category || ""),
      image: String(hit.image || ""),
      readingTime: Number(hit.readingTime) || 1,
      publishDate: String(hit.publishDate || ""),
      author: String(hit.author || ""),
      score: hit._rankingScore as number | undefined,
    }));
  } catch {
    return searchViaFrappe(query, limit);
  }
}

export async function searchViaFrappe(query: string, limit = 20): Promise<SearchResult[]> {
  try {
    const url = `${FALLBACK_API.replace(/\/+$/, "")}/api/method/gop.api.search`;
    const res = await fetch(`${url}?q=${encodeURIComponent(query)}&limit=${limit}`, {
      next: { revalidate: 60 },
      headers: { Accept: "application/json" },
    });
    if (!res.ok) return fallbackSearch(query, limit);
    const data = await res.json();
    const results = data?.message?.results;
    if (results && Array.isArray(results)) return results;
    return fallbackSearch(query, limit);
  } catch {
    return fallbackSearch(query, limit);
  }
}

export function fallbackSearch(query: string, limit = 20): SearchResult[] {
  const q = query.toLowerCase().trim();
  if (!q) return [];

  return articles
    .filter((a) => {
      const haystack = `${a.title} ${a.excerpt} ${a.category} ${(a.tags || []).join(" ")}`.toLowerCase();
      return haystack.includes(q);
    })
    .slice(0, limit)
    .map((a) => ({
      slug: a.slug,
      title: a.title,
      excerpt: a.excerpt,
      category: a.category,
      image: a.image,
      readingTime: a.readingTime,
      publishDate: a.publishDate,
      author: a.author?.name || "OpenGuideHub",
    }));
}

export function searchDirectory(query: string, limit = 12): SearchResult[] {
  return filterDirectory(SOFTWARE_DIRECTORY, { query })
    .slice(0, limit)
    .map((entry) => ({
      slug: entry.slug,
      title: entry.name,
      excerpt: entry.tagline,
      category: entry.category,
      image: entry.screenshotUrl,
      readingTime: 3,
      publishDate: "",
      author: entry.repo,
      kind: "software",
      url: `/directory/${entry.slug}`,
      language: entry.language,
      publication: entry.hub,
      license: entry.license,
    }));
}

async function searchLiveCms(query: string, limit = 20): Promise<SearchResult[]> {
  const q = query.toLowerCase().trim();
  if (!q) return [];
  try {
    const res = await fetchPublishedArticles({ page: 1 });
    if (!res?.items?.length) return [];
    return res.items
      .filter((item) => {
        const hay = [
          item.title,
          item.excerpt || "",
          item.meta_description || "",
          item.category || "",
          item.primary_keyword || "",
          item.language || "",
        ]
          .join(" ")
          .toLowerCase();
        return hay.includes(q);
      })
      .slice(0, limit)
      .map((item) => ({
        slug: item.slug,
        title: item.title,
        excerpt: item.excerpt || item.meta_description || "",
        category: item.category || item.content_type || "Guides",
        image: item.featured_image
          ? cmsMediaUrl(item.featured_image)
          : "/images/article-placeholder.svg",
        readingTime: 4,
        publishDate: item.published_at || item.updated_at || "",
        author: "OpenGuideHub",
        kind: "article",
        url: `/articles/${item.slug}`,
        language: item.language || "English",
        publication: item.publication,
      }));
  } catch {
    return [];
  }
}

function matchesLanguageFilter(itemLang: string | undefined, wanted: string): boolean {
  const cleanWanted = wanted.trim().toLowerCase();
  if (!cleanWanted || cleanWanted === "all") return true;
  const hay = (itemLang || "english").trim().toLowerCase();
  if (cleanWanted === "ur" || cleanWanted === "urdu") {
    return hay === "ur" || hay === "urdu";
  }
  if (cleanWanted === "en" || cleanWanted === "english") {
    return hay === "en" || hay === "english";
  }
  return hay === cleanWanted;
}

export async function searchCombined(
  query: string,
  opts: {
    type?: "all" | "articles" | "software";
    category?: string;
    language?: string;
    limit?: number;
  } = {}
): Promise<{
  source: string;
  results: SearchResult[];
  counts: { total: number; articles: number; software: number };
}> {
  const type = opts.type || "all";
  const category = (opts.category || "").trim().toLowerCase();
  const language = (opts.language || "all").trim().toLowerCase();
  const limit = opts.limit || 24;

  const softwareMatches = searchDirectory(query, limit).filter((item) =>
    !category || item.category.toLowerCase() === category
  );

  let articleMatches = await searchMeili(query, limit);
  const usedMeili = articleMatches.some((item) => typeof item.score === "number");
  if (articleMatches.length === 0) {
    articleMatches = await searchLiveCms(query, limit);
  }
  const normalizedArticles: SearchResult[] = articleMatches
    .map((item) => ({
      ...item,
      kind: "article" as const,
      url: item.url || `/articles/${item.slug}`,
      language: item.language || "English",
    }))
    .filter((item) => {
      if (category && item.category.toLowerCase() !== category) return false;
      return matchesLanguageFilter(item.language, language);
    });

  const merged =
    type === "software"
      ? softwareMatches
      : type === "articles"
        ? normalizedArticles
        : [...softwareMatches, ...normalizedArticles].slice(0, limit);

  return {
    source: usedMeili ? "meilisearch" : "local",
    results: merged,
    counts: {
      total: softwareMatches.length + normalizedArticles.length,
      articles: normalizedArticles.length,
      software: softwareMatches.length,
    },
  };
}

export async function indexArticle(doc: Record<string, unknown>): Promise<boolean> {
  const client = getClient();
  if (!client) return false;
  try {
    const index = client.index(MEILI_INDEX);
    await index.addDocuments([doc], { primaryKey: "slug" });
    return true;
  } catch {
    return false;
  }
}

export async function removeArticle(slug: string): Promise<boolean> {
  const client = getClient();
  if (!client) return false;
  try {
    const index = client.index(MEILI_INDEX);
    await index.deleteDocument(slug);
    return true;
  } catch {
    return false;
  }
}
