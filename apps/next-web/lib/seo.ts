export type ArticleSchemaType = "NewsArticle" | "TechArticle" | "ScholarlyArticle" | "Article";

export interface PublicationOriginLike {
  primaryHostname: string;
}

export interface TranslationLike {
  slug: string;
  language?: string | null;
}

export interface FaqItemLike {
  question: string;
  answer: string;
}

export const ROOT_SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://openguidehub.org"
).replace(/\/+$/, "");

const LANGUAGE_ISO: Record<string, string> = {
  english: "en",
  en: "en",
  urdu: "ur",
  ur: "ur",
  arabic: "ar",
  ar: "ar",
  hindi: "hi",
  hi: "hi",
  turkish: "tr",
  tr: "tr",
  persian: "fa",
  fa: "fa",
  french: "fr",
  fr: "fr",
  spanish: "es",
  es: "es",
  german: "de",
  de: "de",
  indonesian: "id",
  id: "id",
  portuguese: "pt",
  pt: "pt",
};

export function languageToIso(lang?: string | null): string {
  const key = (lang || "").trim().toLowerCase();
  if (!key) return "en";
  return LANGUAGE_ISO[key] || "en";
}

export function publicationOrigin(pub: PublicationOriginLike | null | undefined): string {
  if (!pub?.primaryHostname) return ROOT_SITE_URL;
  return `https://${pub.primaryHostname.replace(/^https?:\/\//i, "").replace(/\/+$/, "")}`;
}

export function canonicalArticleUrl(opts: {
  slug: string;
  owningPub: PublicationOriginLike | null | undefined;
}): string {
  const origin = publicationOrigin(opts.owningPub);
  const cleanSlug = opts.slug.replace(/^\/+/, "");
  return `${origin}/articles/${cleanSlug}`;
}

export function buildHreflangAlternates(opts: {
  slug: string;
  language?: string | null;
  translations?: TranslationLike[] | null;
  origin: string;
}): Record<string, string> {
  const validTranslations = (opts.translations || []).filter(
    (item) => Boolean(item?.slug && item.slug.trim())
  );
  if (validTranslations.length === 0) return {};

  const origin = opts.origin.replace(/\/+$/, "");
  const selfIso = languageToIso(opts.language);
  const selfUrl = `${origin}/articles/${opts.slug.replace(/^\/+/, "")}`;

  const alternates: Record<string, string> = {
    [selfIso]: selfUrl,
  };

  for (const translation of validTranslations) {
    const iso = languageToIso(translation.language);
    if (!alternates[iso]) {
      alternates[iso] = `${origin}/articles/${translation.slug.trim().replace(/^\/+/, "")}`;
    }
  }

  alternates["x-default"] = alternates.en || selfUrl;
  return alternates;
}

export function buildArticleJsonLd(opts: {
  title: string;
  excerpt: string;
  slug: string;
  publishDate: string;
  updatedDate?: string;
  image: string;
  category: string;
  topic?: string;
  tags?: string[];
  language?: string | null;
  authorName?: string;
  origin: string;
  canonicalUrl: string;
  publisherName: string;
  schemaType: ArticleSchemaType;
  faq?: FaqItemLike[];
}): Record<string, unknown>[] {
  const origin = opts.origin.replace(/\/+$/, "");
  const section = (opts.topic || opts.category || "Guides").trim();

  const articleLd: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": opts.schemaType,
    headline: opts.title,
    description: opts.excerpt,
    url: opts.canonicalUrl,
    mainEntityOfPage: { "@type": "WebPage", "@id": opts.canonicalUrl },
    datePublished: opts.publishDate,
    dateModified: opts.updatedDate || opts.publishDate,
    author: {
      "@type": "Organization",
      name: opts.authorName || opts.publisherName,
      url: origin,
    },
    publisher: {
      "@type": "Organization",
      name: opts.publisherName,
      url: origin,
      logo: { "@type": "ImageObject", url: `${ROOT_SITE_URL}/icon.svg` },
    },
    image: opts.image,
    articleSection: section,
    keywords: (opts.tags || []).join(", "),
    inLanguage: languageToIso(opts.language),
    isAccessibleForFree: true,
  };

  const breadcrumbItems: Record<string, unknown>[] = [
    {
      "@type": "ListItem",
      position: 1,
      name: opts.publisherName,
      item: `${origin}/`,
    },
    {
      "@type": "ListItem",
      position: 2,
      name: "Articles",
      item: `${origin}/articles`,
    },
  ];

  if (opts.topic?.trim()) {
    const cleanTopic = opts.topic.trim();
    breadcrumbItems.push({
      "@type": "ListItem",
      position: 3,
      name: cleanTopic.replace(/-/g, " "),
      item: `${origin}/categories/${encodeURIComponent(cleanTopic)}`,
    });
  }

  breadcrumbItems.push({
    "@type": "ListItem",
    position: breadcrumbItems.length + 1,
    name: opts.title,
    item: opts.canonicalUrl,
  });

  const breadcrumbLd: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: breadcrumbItems,
  };

  const nodes: Record<string, unknown>[] = [articleLd, breadcrumbLd];

  if (opts.faq && opts.faq.length > 0) {
    nodes.push({
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: opts.faq.map((item) => ({
        "@type": "Question",
        name: item.question,
        acceptedAnswer: { "@type": "Answer", text: item.answer },
      })),
    });
  }

  return nodes;
}

export function buildRobotsRules(opts: {
  publication: PublicationOriginLike | null | undefined;
  paused: boolean;
}): {
  rules: { userAgent: string; allow?: string; disallow: string | string[] };
  sitemap?: string;
} {
  if (opts.paused) {
    return {
      rules: {
        userAgent: "*",
        disallow: "/",
      },
    };
  }
  const origin = publicationOrigin(opts.publication);
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/api/", "/health"],
    },
    sitemap: `${origin}/sitemap.xml`,
  };
}
