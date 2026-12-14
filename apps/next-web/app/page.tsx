import type { Metadata } from "next";
import { headers } from "next/headers";
import { SiteShell } from "@/components/site-shell";
import { HomeClient } from "@/components/home-client";
import { buildCategoryStats } from "@/lib/data";
import {
  getPublicationBySubdomain,
  isPublicationPaused,
  mergePublicationConfig,
  excludeLessonTypes,
} from "@/lib/publications";
import { fetchPublicationConfig, fetchPublishedArticles } from "@/lib/galaxy-ops-api";
import { loadCategoryTree, categoryNodeToStats, publishedArticleToArticle } from "@/lib/cms";
import type { CategoryNode } from "@/lib/cms";
import { publicationOrigin } from "@/lib/seo";
import { SITE } from "@/lib/site";

export async function generateMetadata(): Promise<Metadata> {
  const headerStore = await headers();
  const publication = getPublicationBySubdomain(headerStore.get("x-ogh-publication"));
  if (isPublicationPaused(publication)) {
    return {
      title: publication?.name || SITE.name,
      robots: { index: false, follow: false },
    };
  }

  const dynamicConfig = publication ? await fetchPublicationConfig(publication.code) : null;
  const resolvedPub = publication ? mergePublicationConfig(publication, dynamicConfig) : null;
  const origin = publicationOrigin(resolvedPub);
  const title = resolvedPub?.name || SITE.name;
  const description = resolvedPub?.tagline || SITE.description;
  const ogImage = dynamicConfig?.hero_image || "https://pf.digigalaxy.cloud/files/og-image.png";

  return {
    title,
    description,
    alternates: { canonical: `${origin}/` },
    openGraph: {
      url: `${origin}/`,
      siteName: title,
      title,
      description,
      images: [
        {
          url: ogImage,
          width: 1200,
          height: 630,
          alt: `${title} - guides, tutorials, and practical knowledge`,
        },
      ],
    },
  };
}

export default async function HomePage() {
  const headerStore = await headers();
  const publication = getPublicationBySubdomain(headerStore.get("x-ogh-publication"));

  // Upstream calls run in parallel; each is independently cached/fallback-able.
  const [dynamicConfig, liveArticles, tree] = await Promise.all([
    publication ? fetchPublicationConfig(publication.code) : Promise.resolve(null),
    fetchPublishedArticles({
      publication: publication?.code,
      page: 1,
    }),
    loadCategoryTree(publication ? { code: publication.code } : {}),
  ]);
  const resolvedPub = publication ? mergePublicationConfig(publication, dynamicConfig) : null;

  // Published CMS articles are the source of truth for the public site.
  const scopedArticles = excludeLessonTypes(
    publication,
    (liveArticles?.items || []).map(publishedArticleToArticle)
  );

  // CMS category tree (API-driven, falls back to static categories).
  // Home shows only the top-level topics: the full nested tree is ~190 cards
  // (≈300KB markup) and measurably delays LCP. All topics live on /categories.
  const baseStats = buildCategoryStats([], scopedArticles);
  const topLevel = tree.slice(0, 12);
  const categoryStats = topLevel.map((node: CategoryNode) => {
    const count =
      baseStats.find((s) => s.slug === node.slug)?.count ||
      scopedArticles.filter((a) => a.category === node.name).length;
    return categoryNodeToStats(node, count);
  });
  const contentTypes: string[] = [];
  const walkTypes = (list: CategoryNode[]) => {
    for (const n of list) {
      for (const t of n.content_types || []) if (!contentTypes.includes(t)) contentTypes.push(t);
      walkTypes(n.children || []);
    }
  };
  walkTypes(tree);

  return (
    <SiteShell>
      <HomeClient
        articles={scopedArticles.slice(0, 24)}
        categoryStats={categoryStats}
        categoryTree={topLevel.map((n) => ({ ...n, children: [] }))}
        contentTypes={contentTypes}
        currentSubdomain={publication?.subdomain ?? null}
        publication={resolvedPub}
        heroImage={dynamicConfig?.hero_image}
        heroImageAlt={dynamicConfig?.hero_image_alt}
      />
    </SiteShell>
  );
}
