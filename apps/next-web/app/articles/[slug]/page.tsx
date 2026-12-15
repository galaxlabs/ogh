import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { SiteShell } from "@/components/site-shell";
import { ArticleDetailClient } from "@/components/article-detail-client";
import { categories, buildCategoryStats, type Article } from "@/lib/data";
import {
  publishedArticleToArticle,
  loadCategoryTree,
  topicCategoryStats,
} from "@/lib/cms";
import { fetchArticleBySlug, fetchPublishedArticles } from "@/lib/galaxy-ops-api";
import {
  getPublicationBySubdomain,
  isPublicationActive,
  isPublicationPaused,
  publicationVisualTheme,
  resolvePublicationForArticle,
} from "@/lib/publications";
import { extractFaq } from "@/lib/cms/article-template";
import {
  absoluteOgImageUrl,
  buildArticleJsonLd,
  buildHreflangAlternates,
  canonicalArticleUrl,
  openGraphLocale,
  publicationOrigin,
} from "@/lib/seo";

interface ArticleDetailPageProps {
  params: Promise<{ slug: string }>;
}

// Articles are API/CMS-driven; render dynamically rather than static export.
export const dynamic = "force-dynamic";

function buildSeoKeywords(article: Article) {
  const values = [
    article?.title,
    article?.category,
    `${article?.category || "technology"} guide`,
    `${article?.category || "technology"} article`,
    ...(article?.tags || []),
  ];

  const keywords: string[] = [];
  values.forEach((value) => {
    String(value || "")
      .split(/[,\n]/)
      .map((item) => item.trim())
      .filter(Boolean)
      .forEach((item) => {
        if (!keywords.some((existing) => existing.toLowerCase() === item.toLowerCase())) {
          keywords.push(item);
        }
      });
  });

  return keywords.slice(0, 12);
}

export async function generateMetadata({
  params,
}: ArticleDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const headerStore = await headers();
  const publication = getPublicationBySubdomain(headerStore.get("x-ogh-publication"));
  const cmsArticle = await fetchArticleBySlug(slug, publication?.code);
  const article = cmsArticle ? publishedArticleToArticle(cmsArticle) : null;

  if (!article || !cmsArticle) return {};

  const owningPub =
    publication && isPublicationActive(publication)
      ? publication
      : resolvePublicationForArticle({
          publication: cmsArticle.publication,
          category: cmsArticle.category,
          topic: article.topic,
        });
  const origin = publicationOrigin(owningPub);
  const canonicalUrl = canonicalArticleUrl({ slug: article.slug, owningPub });
  const hreflang = buildHreflangAlternates({
    slug: article.slug,
    language: article.language,
    translations: article.translations,
    origin,
  });
  const seoKeywords = buildSeoKeywords(article);
  const siteName = owningPub?.name || publication?.name || "OpenGuideHub";
  const shouldNoIndex = cmsArticle.noindex === 1 || isPublicationPaused(publication);
  const ogImageUrl = absoluteOgImageUrl(article.image, origin);
  const ogDescription = String(cmsArticle.meta_description || article.excerpt || "").trim().slice(0, 300);

  return {
    title: cmsArticle.seo_title || article.title,
    description: ogDescription,
    ...(shouldNoIndex ? { robots: { index: false, follow: true } } : {}),
    keywords: seoKeywords,
    alternates: {
      canonical: canonicalUrl,
      ...(Object.keys(hreflang).length > 0 ? { languages: hreflang } : {}),
    },
    openGraph: {
      type: "article",
      url: canonicalUrl,
      title: cmsArticle.seo_title || article.title,
      description: ogDescription,
      locale: openGraphLocale(article.language),
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          alt: article.title,
        },
      ],
      siteName,
      publishedTime: article.publishDate,
      modifiedTime: cmsArticle.updated_at || article.publishDate,
      section: article.topic || article.category,
      authors: [article.author?.name || siteName],
      tags: article.tags || [],
    },
    twitter: {
      card: "summary_large_image",
      title: cmsArticle.seo_title || article.title,
      description: ogDescription,
      images: [ogImageUrl],
    },
    ...(process.env.NEXT_PUBLIC_FB_APP_ID
      ? { other: { "fb:app_id": process.env.NEXT_PUBLIC_FB_APP_ID } }
      : {}),
    authors: [{ name: article.author?.name || siteName }],
  };
}

export default async function ArticleDetailPage({ params }: ArticleDetailPageProps) {
  const { slug } = await params;
  const headerStore = await headers();
  const publication = getPublicationBySubdomain(headerStore.get("x-ogh-publication"));
  const cmsArticle = await fetchArticleBySlug(slug, publication?.code);
  const article = cmsArticle ? publishedArticleToArticle(cmsArticle) : null;

  if (!article || !cmsArticle) notFound();

  const owningPub =
    publication && isPublicationActive(publication)
      ? publication
      : resolvePublicationForArticle({
          publication: cmsArticle.publication,
          category: cmsArticle.category,
          topic: article.topic,
        });
  const origin = publicationOrigin(owningPub);
  const canonicalUrl = canonicalArticleUrl({ slug: article.slug, owningPub });
  const theme = publicationVisualTheme(owningPub);
  const publisherName = owningPub?.name || "OpenGuideHub";
  const jsonLd = buildArticleJsonLd({
    title: article.title,
    excerpt: article.excerpt,
    slug: article.slug,
    publishDate: article.publishDate,
    updatedDate: cmsArticle.updated_at,
    image: article.image,
    category: article.category,
    topic: article.topic,
    tags: article.tags,
    language: article.language,
    authorName: article.author?.name || publisherName,
    origin,
    canonicalUrl,
    publisherName,
    schemaType: theme.schemaType,
    faq: extractFaq(article.content || ""),
  });

  const [response, tree] = await Promise.all([
    fetchPublishedArticles({ publication: publication?.code }),
    loadCategoryTree({}),
  ]);
  const cmsArticles = (response?.items || []).map(publishedArticleToArticle);
  const allArticles = cmsArticles;
  const liveStats = topicCategoryStats(tree, allArticles);
  const categoryStats = liveStats.length ? liveStats : buildCategoryStats(categories, allArticles);

  return (
    <SiteShell>
      {jsonLd.map((data, index) => (
        <script
          key={`jsonld-${index}`}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
        />
      ))}
      <ArticleDetailClient
        article={article}
        allArticles={allArticles}
        categoryStats={categoryStats}
      />
    </SiteShell>
  );
}
