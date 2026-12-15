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

export const DEFAULT_ORGANIZATION_SAME_AS = [
  "https://www.galaxydigilabs.com/",
  "https://www.linkedin.com/company/galaxydigilabs/about/",
  "https://github.com/galaxidigilabs",
] as const;

export function buildOrganizationJsonLd(opts: {
  name: string;
  origin: string;
  sameAs?: readonly string[];
}): Record<string, unknown> {
  const origin = opts.origin.replace(/\/+$/, "") || ROOT_SITE_URL;
  const links = (opts.sameAs?.length ? [...opts.sameAs] : [...DEFAULT_ORGANIZATION_SAME_AS]).filter(Boolean);
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: opts.name,
    url: `${origin}/`,
    logo: { "@type": "ImageObject", url: `${ROOT_SITE_URL}/icon.svg` },
    sameAs: links,
  };
}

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
  sameAs?: readonly string[];
}): Record<string, unknown>[] {
  const origin = opts.origin.replace(/\/+$/, "");
  const section = (opts.topic || opts.category || "Guides").trim();
  const sameAsLinks = (opts.sameAs?.length ? [...opts.sameAs] : [...DEFAULT_ORGANIZATION_SAME_AS]).filter(Boolean);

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
      sameAs: sameAsLinks,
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

const OG_LOCALE_MAP: Record<string, string> = {
  en: "en_US",
  ur: "ur_PK",
  ar: "ar_AR",
  hi: "hi_IN",
  es: "es_ES",
  fr: "fr_FR",
  de: "de_DE",
  tr: "tr_TR",
  id: "id_ID",
  fa: "fa_IR",
  pt: "pt_BR",
};

export const DEFAULT_OG_IMAGE = "https://pf.digigalaxy.cloud/files/og-image.png";

export function openGraphLocale(lang?: string | null): string {
  const iso = languageToIso(lang);
  return OG_LOCALE_MAP[iso] || "en_US";
}

export function absoluteOgImageUrl(image: string | null | undefined, origin: string): string {
  const raw = String(image || "").trim();
  if (!raw) return DEFAULT_OG_IMAGE;
  if (/^https?:\/\//i.test(raw)) return raw;
  const cleanOrigin = origin.replace(/\/+$/, "") || ROOT_SITE_URL;
  return `${cleanOrigin}/${raw.replace(/^\/+/, "")}`;
}

export function buildFacebookShareText(opts: {
  title: string;
  excerpt?: string | null;
  content?: string | null;
  url: string;
  hashtags?: string[];
}): string {
  const lines: string[] = [opts.title.trim()];
  const cleanExcerpt = String(opts.excerpt || "").replace(/\s+/g, " ").trim();
  if (cleanExcerpt) {
    lines.push("", cleanExcerpt.slice(0, 320));
  }

  const rawBody = String(opts.content || "")
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/\r\n/g, "\n");
  const highlights: string[] = [];
  for (const rawLine of rawBody.split("\n")) {
    const cleanLine = rawLine
      .trim()
      .replace(/^#{2,4}\s+/, "• ")
      .replace(/^[-*]\s+/, "• ")
      .replace(/^\d+\.\s+/, "• ")
      .replace(/^>\s*/, "")
      .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
      .replace(/[*`]/g, "")
      .replace(/\s+/g, " ")
      .trim();
    if (!cleanLine || cleanLine.replace(/^•\s*/, "").length < 8) continue;
    if (cleanLine.toLowerCase() === opts.title.trim().toLowerCase()) continue;
    if (highlights.includes(cleanLine)) continue;
    highlights.push(cleanLine.startsWith("• ") ? cleanLine : `• ${cleanLine}`);
    if (highlights.length >= 4) break;
  }

  if (highlights.length > 0) {
    lines.push("", highlights.join("\n").slice(0, 560));
  }

  const tags = (opts.hashtags || [])
    .map((t) => `#${String(t || "").replace(/[^A-Za-z0-9\p{L}]/gu, "")}`)
    .filter((t) => t.length > 1)
    .slice(0, 4);
  if (tags.length > 0) {
    lines.push("", tags.join(" "));
  }

  lines.push("", opts.url.trim());
  return lines.join("\n").trim();
}
