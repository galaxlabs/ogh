import rawDirectory from "../data/foss-directory.json" with { type: "json" };

export type DirectoryCategory =
  | "ERP & Accounting"
  | "POS & E-Commerce"
  | "CRM & Business Ops"
  | "Frameworks"
  | "AI & Automation"
  | "Databases & Search"
  | "DevOps & Cloud"
  | "Linux & Virtualization"
  | "Self-Hosted & Productivity"
  | "Creative, Media & 3D"
  | "Security & Privacy"
  | "Developer Tools";

export const DIRECTORY_CATEGORIES: readonly DirectoryCategory[] = [
  "ERP & Accounting",
  "POS & E-Commerce",
  "CRM & Business Ops",
  "Frameworks",
  "AI & Automation",
  "Databases & Search",
  "DevOps & Cloud",
  "Linux & Virtualization",
  "Self-Hosted & Productivity",
  "Creative, Media & 3D",
  "Security & Privacy",
  "Developer Tools",
];

export interface DirectoryEntry {
  slug: string;
  name: string;
  repo: string;
  category: DirectoryCategory;
  hub: "foss" | "tech" | "ai";
  tagline: string;
  taglineUr: string;
  description: string;
  license: string;
  language: string;
  website: string;
  githubUrl: string;
  docsUrl: string;
  forumUrl?: string;
  screenshotUrl: string;
  bestFor: string[];
  keyFeatures: string[];
  installSummary: string;
  /** Short overview taken from the project's own README. */
  overview?: string;
  /** Link to the project's install guide when the README has no short command. */
  installUrl?: string;
  alternatives: string[];
  matchKeywords: string[];
}

export const SOFTWARE_DIRECTORY: DirectoryEntry[] = rawDirectory as DirectoryEntry[];

export interface ArticleMatchable {
  slug: string;
  title: string;
  excerpt?: string;
  topic?: string;
  category?: string;
  tags?: string[];
}

export function findDirectoryEntry(slug: string): DirectoryEntry | null {
  const clean = (slug || "").trim().toLowerCase();
  if (!clean) return null;
  return SOFTWARE_DIRECTORY.find((item) => item.slug.toLowerCase() === clean) || null;
}

export function filterDirectory(
  entries: DirectoryEntry[],
  opts: { query?: string; category?: string; language?: string; license?: string } = {}
): DirectoryEntry[] {
  const q = (opts.query || "").trim().toLowerCase();
  const cat = (opts.category || "").trim().toLowerCase();
  const lang = (opts.language || "").trim().toLowerCase();
  const lic = (opts.license || "").trim().toLowerCase();

  return entries.filter((entry) => {
    if (cat && cat !== "all" && entry.category.toLowerCase() !== cat) return false;
    if (lang && lang !== "all" && !entry.language.toLowerCase().includes(lang)) return false;
    if (lic && lic !== "all" && entry.license.toLowerCase() !== lic) return false;
    if (!q) return true;
    const haystack = [
      entry.name,
      entry.repo,
      entry.category,
      entry.tagline,
      entry.taglineUr,
      entry.description,
      entry.language,
      entry.license,
      ...entry.bestFor,
      ...entry.matchKeywords,
    ]
      .join(" ")
      .toLowerCase();
    return haystack.includes(q);
  });
}

export type DirectorySortMode = "linked" | "name" | "category";

export function sortDirectory(
  entries: DirectoryEntry[],
  sortBy: DirectorySortMode = "linked",
  linkedCounts: Record<string, number> = {}
): DirectoryEntry[] {
  const copy = [...entries];
  if (sortBy === "name") {
    return copy.sort((a, b) => a.name.localeCompare(b.name));
  }
  if (sortBy === "category") {
    return copy.sort(
      (a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name)
    );
  }
  return copy.sort((a, b) => {
    const diff = (linkedCounts[b.slug] || 0) - (linkedCounts[a.slug] || 0);
    return diff !== 0 ? diff : a.name.localeCompare(b.name);
  });
}

function matchesKeyword(haystack: string, keyword: string): boolean {
  const kw = keyword.trim().toLowerCase();
  if (!kw) return false;
  if (kw.includes(" ") || kw.includes("-")) {
    return haystack.includes(kw);
  }
  const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, "i").test(haystack);
}

// Names too common to identify one project on their own ("cli", "crm"...): only the owner/repo form counts.
const GENERIC_NAMES = new Set([
  "cli", "crm", "app", "api", "web", "core", "server", "docs", "sdk", "ui", "container", "agent", "agents",
]);

/** Keywords that really name this project. Topic words ("ai", "database") never link on their own. */
export function strongKeywords(entry: DirectoryEntry): string[] {
  const repo = entry.repo.toLowerCase();
  const names = [entry.name.toLowerCase(), entry.slug.toLowerCase(), repo.split("/")[1] || ""];
  return Array.from(
    new Set([repo, ...names.filter((n) => n.length >= 3 && !GENERIC_NAMES.has(n))])
  );
}

function rankFor(entry: DirectoryEntry, titleText: string, fullText: string): number {
  const strong = strongKeywords(entry);
  let rank = 0;
  for (const kw of strong) {
    if (matchesKeyword(titleText, kw)) rank += 3;
    else if (matchesKeyword(fullText, kw)) rank += 1;
  }
  if (rank === 0) return 0; // the article never names this project: topic words alone do not link it
  for (const kw of entry.matchKeywords) {
    if (strong.includes(kw.toLowerCase())) continue;
    if (matchesKeyword(fullText, kw)) rank += 0.5;
  }
  return rank;
}

export function findLinkedArticlesForSoftware<T extends ArticleMatchable>(
  entry: DirectoryEntry,
  articles: T[]
): T[] {
  const scored: { article: T; rank: number }[] = [];

  for (const article of articles) {
    const titleText = (article.title || "").toLowerCase();
    const fullText = [
      article.title,
      article.excerpt || "",
      article.topic || "",
      article.category || "",
      ...(article.tags || []),
    ]
      .join(" ")
      .toLowerCase();

    const rank = rankFor(entry, titleText, fullText);
    if (rank > 0) {
      scored.push({ article, rank });
    }
  }

  return scored
    .sort((a, b) => b.rank - a.rank)
    .map((item) => item.article);
}

export function findRelatedSoftwareForArticle(
  article: Partial<ArticleMatchable>,
  limit = 3
): DirectoryEntry[] {
  const titleText = (article.title || "").toLowerCase();
  const fullText = [
    article.title || "",
    article.excerpt || "",
    article.topic || "",
    article.category || "",
    ...(article.tags || []),
  ]
    .join(" ")
    .toLowerCase();

  if (!fullText.trim()) return [];

  const ranked: { entry: DirectoryEntry; score: number }[] = [];
  for (const entry of SOFTWARE_DIRECTORY) {
    const score = rankFor(entry, titleText, fullText);
    if (score > 0) {
      ranked.push({ entry, score });
    }
  }

  return ranked
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((r) => r.entry);
}

export function buildSoftwareJsonLd(
  entry: DirectoryEntry,
  origin: string
): Record<string, unknown>[] {
  const cleanOrigin = origin.replace(/\/+$/, "");
  const pageUrl = `${cleanOrigin}/directory/${entry.slug}`;

  const softwareLd: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: entry.name,
    description: entry.description,
    applicationCategory: entry.category,
    operatingSystem: "Cross-platform",
    softwareRequirements: entry.language,
    license: entry.license,
    codeRepository: entry.githubUrl,
    screenshot: entry.screenshotUrl,
    url: pageUrl,
    sameAs: [entry.website, entry.githubUrl, entry.docsUrl].filter(Boolean),
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
    },
  };

  const breadcrumbLd: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "OpenGuideHub", item: `${cleanOrigin}/` },
      { "@type": "ListItem", position: 2, name: "Directory", item: `${cleanOrigin}/directory` },
      { "@type": "ListItem", position: 3, name: entry.name, item: pageUrl },
    ],
  };

  return [softwareLd, breadcrumbLd];
}
