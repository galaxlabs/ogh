import type { MetadataRoute } from "next";
import { headers } from "next/headers";
import { fetchPublishedArticles } from "@/lib/galaxy-ops-api";
import { publishedArticleToArticle } from "@/lib/cms";
import { SOFTWARE_DIRECTORY } from "@/lib/directory";
import {
  getPublicationBySubdomain,
  isPublicationPaused,
  resolvePublicationForArticle,
} from "@/lib/publications";
import { publicationOrigin } from "@/lib/seo";
import { isSitemapIndexable } from "@/lib/sitemap-indexability";

// Generate from current CMS data rather than freezing the list at build time.
export const dynamic = "force-dynamic";

const ROOT_STATIC_ROUTES = [
  "",
  "/articles",
  "/directory",
  "/categories",
  "/about",
  "/editorial-policy",
  "/partnerships",
  "/contact",
  "/privacy",
  "/terms",
  "/disclaimer",
];

const SUBDOMAIN_STATIC_ROUTES = [
  "",
  "/articles",
  "/directory",
  "/categories",
  "/about",
  "/editorial-policy",
  "/partnerships",
  "/contact",
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const headerStore = await headers();
  const publication = getPublicationBySubdomain(headerStore.get("x-ogh-publication"));
  if (isPublicationPaused(publication)) {
    return [];
  }

  const origin = publicationOrigin(publication);
  const now = new Date();
  const staticRoutes = publication ? SUBDOMAIN_STATIC_ROUTES : ROOT_STATIC_ROUTES;

  const staticEntries = staticRoutes.map((route) => ({
    url: `${origin}${route}`,
    lastModified: now,
    changeFrequency: "weekly" as const,
    priority: route === "" ? 1 : 0.7,
  }));

  // Only published CMS articles; static seed data omitted.
  let articleEntries: MetadataRoute.Sitemap[number][] = [];
  try {
    const firstPage = await fetchPublishedArticles({
      publication: publication?.code,
      page: 1,
    });
    if (!firstPage) throw new Error("Published articles unavailable");
    const items = [...firstPage.items];
    for (let page = 2; items.length < firstPage.total; page += 1) {
      const response = await fetchPublishedArticles({
        publication: publication?.code,
        page,
      });
      if (!response || response.items.length === 0) {
        throw new Error("Published article pagination incomplete");
      }
      items.push(...response.items);
    }
    // Include only indexable articles, and on root omit articles that belong to a dedicated active subdomain.
    const indexable = items.filter((item) => {
      if (!isSitemapIndexable(item)) return false;
      if (!publication && resolvePublicationForArticle(item) !== null) return false;
      return true;
    });
    const uniqueArticles = [...new Map(indexable.map((item) => [item.slug, item])).values()];
    articleEntries = uniqueArticles.map(publishedArticleToArticle).map((article) => ({
      url: `${origin}/articles/${article.slug}`,
      lastModified: article.publishDate ? new Date(article.publishDate) : now,
      changeFrequency: "monthly" as const,
      priority: 0.8,
    }));
  } catch {
    // Keep static entries on error.
  }

  const includeDirectory =
    !publication || ["foss", "tech", "ai"].includes(publication.key);
  const directoryEntries: MetadataRoute.Sitemap[number][] = includeDirectory
    ? SOFTWARE_DIRECTORY.map((entry) => ({
        url: `${origin}/directory/${entry.slug}`,
        lastModified: now,
        changeFrequency: "weekly" as const,
        priority: 0.8,
      }))
    : [];

  return [...staticEntries, ...directoryEntries, ...articleEntries];
}
