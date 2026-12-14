import type { Article } from "@/lib/data";
import { articles } from "@/lib/data";
import type { PublicationConfig } from "@/lib/galaxy-ops-api";

export type PublicationKey =
  | "news"
  | "foss"
  | "science"
  | "tech"
  | "ai"
  | "jobs"
  | "health"
  | "markets"
  | "knowledge";

export interface Publication {
  key: PublicationKey;
  code: string;
  name: string;
  subdomain: string;
  primaryHostname: string;
  tagline: string;
  defaultLanguage: string;
  // Category names (from Article.category) that this publication shows.
  categories: string[];
  // DB-driven theme key (Publication.theme_key). Resolved against the theme
  // library before falling back to the hub's static identity.
  themeKey?: string;
}

export const ACTIVE_PUBLICATION_KEYS: readonly PublicationKey[] = [
  "news",
  "foss",
  "science",
  "tech",
  "ai",
  "markets",
  "knowledge",
];

export const PAUSED_PUBLICATION_KEYS: readonly PublicationKey[] = ["jobs", "health"];

export function isPublicationPaused(
  pub: Publication | PublicationKey | null | undefined
): boolean {
  if (!pub) return false;
  const key = typeof pub === "string" ? pub : pub.key;
  return PAUSED_PUBLICATION_KEYS.includes(key);
}

export function isPublicationActive(
  pub: Publication | PublicationKey | null | undefined
): boolean {
  if (!pub) return false;
  const key = typeof pub === "string" ? pub : pub.key;
  return ACTIVE_PUBLICATION_KEYS.includes(key);
}

export interface PublicationVisualTheme {
  shell: string;
  hero: string;
  panel: string;
  card: string;
  badge: string;
  // Homepage identity: magazine = breaking ticker + editorial lead grid,
  // financial = market pulse strip. Default "classic".
  layout?: "classic" | "magazine" | "financial" | "developer" | "research" | "library" | "lab";
  // Decorative overlay rendered inside the hero image frame.
  heroGlow?: string;
  // One-line hero paragraph for the hub.
  heroBlurb?: string;
  // Distinct per-hub masthead mark + editorial verification banner + schema type.
  brandAccent: string;
  brandInitial: string;
  articleBannerLabel: string;
  articleBannerNote: string;
  schemaType: "NewsArticle" | "TechArticle" | "ScholarlyArticle" | "Article";
}

// Map publication subdomain -> categories. Derived from the GalaxyOps niche
// model (spec 06) so it can later be served from the API instead.
export const PUBLICATIONS: Record<PublicationKey, Publication> = {
  news: {
    key: "news",
    code: "NEWS",
    name: "OpenGuideHub News",
    subdomain: "news",
    primaryHostname: "news.openguidehub.org",
    tagline: "Latest news and updates across technology and open source.",
    defaultLanguage: "en",
    categories: ["news", "product-news"],
  },
  foss: {
    key: "foss",
    code: "FOSS",
    name: "OpenGuideHub FOSS",
    subdomain: "foss",
    primaryHostname: "foss.openguidehub.org",
    tagline: "Open source projects, repo reviews, and FOSS updates worth your terminal.",
    defaultLanguage: "en",
    categories: ["open-source", "repo-reviews", "foss-updates"],
  },
  science: {
    key: "science",
    code: "SCIENCE",
    name: "OpenGuideHub Science",
    subdomain: "science",
    primaryHostname: "science.openguidehub.org",
    tagline: "Physics, chemistry, and the world of scientific discovery.",
    defaultLanguage: "en",
    categories: ["physics", "chemistry", "biology", "earth-science", "space-astronomy", "environmental-science"],
  },
  tech: {
    key: "tech",
    code: "TECH",
    name: "OpenGuideHub Tech",
    subdomain: "tech",
    primaryHostname: "tech.openguidehub.org",
    tagline: "Programming, cloud, devops, and developer tools.",
    defaultLanguage: "en",
    categories: ["programming", "cloud-devops", "computer-science", "software", "web-development", "cybersecurity", "data-science"],
  },
  ai: {
    key: "ai",
    code: "AI_TOOLS",
    name: "OpenGuideHub AI",
    subdomain: "ai",
    primaryHostname: "ai.openguidehub.org",
    tagline: "Artificial intelligence, agents, and AI tooling.",
    defaultLanguage: "en",
    categories: ["artificial-intelligence", "ai-agents", "machine-learning", "ai-tools-topic"],
  },
  jobs: {
    key: "jobs",
    code: "JOBS",
    name: "OpenGuideHub Jobs",
    subdomain: "jobs",
    primaryHostname: "jobs.openguidehub.org",
    tagline: "Career guidance and jobs in tech and beyond.",
    defaultLanguage: "en",
    categories: ["career", "job-search", "interviews", "remote-work"],
  },
  health: {
    key: "health",
    code: "HEALTH",
    name: "OpenGuideHub Health",
    subdomain: "health",
    primaryHostname: "health.openguidehub.org",
    tagline: "Health, wellness, and medical knowledge.",
    defaultLanguage: "en",
    categories: ["nutrition", "fitness", "mental-health", "medicine", "public-health"],
  },
  markets: {
    key: "markets",
    code: "MARKETS",
    name: "OpenGuideHub Markets",
    subdomain: "markets",
    primaryHostname: "markets.openguidehub.org",
    tagline: "Markets and financial intelligence.",
    defaultLanguage: "en",
    categories: ["stocks", "crypto", "economics", "personal-finance"],
  },
  knowledge: {
    key: "knowledge",
    code: "KNOWLEDGE",
    name: "OpenGuideHub Knowledge",
    subdomain: "knowledge",
    primaryHostname: "knowledge.openguidehub.org",
    tagline: "Guides, tutorials, and evergreen knowledge.",
    defaultLanguage: "en",
    categories: ["tutorials", "guides", "research-notes"],
  },
};

export function getPublicationBySubdomain(sub: string | null | undefined): Publication | null {
  if (!sub) return null;
  const key = sub.toLowerCase().replace(/\.openguidehub\.org$/, "") as PublicationKey;
  return PUBLICATIONS[key] || null;
}

// Merge a dynamic API publication config (hero/tagline/languages from Frappe)
// with the static fallback, so a subdomain shows backend-configured branding.
// Frappe stores language doctypes as names ("English"); HTML lang wants codes.
const LANGUAGE_CODE: Record<string, string> = {
  english: "en",
  urdu: "ur",
  arabic: "ar",
};

function languageCode(value: string | undefined | null): string | undefined {
  if (!value) return undefined;
  return LANGUAGE_CODE[value.trim().toLowerCase()] || value.trim().toLowerCase();
}

export function mergePublicationConfig(
  pub: Publication,
  config: PublicationConfig | null
): Publication {
  if (!config) return pub;
  return {
    ...pub,
    name: config.site_title || config.name || pub.name,
    tagline: config.site_tagline || pub.tagline,
    defaultLanguage: languageCode(config.default_language) || pub.defaultLanguage,
    themeKey: config.theme_key || pub.themeKey,
  };
}

export function filterArticlesForPublication(
  pub: Publication | null,
  all: Article[] = articles
): Article[] {
  if (!pub || pub.categories.length === 0) return all;
  const wanted = pub.categories.map((value) => value.toLowerCase());
  return all.filter((article) => {
    const topic = (article.topic || "").toLowerCase();
    const legacy = (article.category || "").toLowerCase();
    const legacySlug = legacy.replace(/[^a-z0-9]+/g, "-");
    return (
      wanted.includes(topic) ||
      wanted.includes(legacy) ||
      wanted.includes(legacySlug)
    );
  });
}

// Theme library. A hub resolves its look in this order:
//   Publication.theme_key from the GalaxyOps API (DB-driven, "Provision" ready)
//   -> the hub's static key
//   -> classic.
// Adding a niche look = add one entry here and set theme_key in the backend.
export const THEME_LIBRARY: Record<string, PublicationVisualTheme> = {
  classic: {
    layout: "classic",
    shell: "bg-background",
    hero: "border bg-muted/30",
    panel: "bg-background",
    card: "bg-card",
    badge: "bg-primary/10 text-primary",
    brandAccent: "bg-gradient-to-br from-primary to-secondary",
    brandInitial: "O",
    articleBannerLabel: "Editorial Guide",
    articleBannerNote: "Reviewed practical guide published on OpenGuideHub.",
    schemaType: "Article",
  },
  news: {
    layout: "magazine",
    shell: "bg-[radial-gradient(circle_at_top_left,rgba(185,28,28,0.14),transparent_30%),linear-gradient(180deg,rgba(254,242,242,0.9),rgba(255,255,255,1)_40%)] dark:bg-[radial-gradient(circle_at_top_left,rgba(185,28,28,0.3),transparent_30%),linear-gradient(180deg,rgba(20,6,8,1),rgba(2,6,23,1)_48%)]",
    hero: "border-red-200 bg-red-50/80 dark:border-red-950 dark:bg-[linear-gradient(135deg,rgba(69,10,10,0.85),rgba(2,6,23,0.9))]",
    panel: "bg-white/85 backdrop-blur dark:bg-slate-950/75",
    card: "border-red-100 bg-white/90 hover:border-red-500 dark:border-red-950 dark:bg-slate-950/80",
    badge: "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-200",
    heroGlow: "bg-[linear-gradient(180deg,rgba(127,29,29,0.55),transparent_45%),radial-gradient(circle_at_15%_10%,rgba(239,68,68,0.3),transparent_30%)]",
    heroBlurb: "A magazine newsroom desk: breaking stories, fast briefs, and reporting across technology, science, and world events.",
    brandAccent: "bg-gradient-to-br from-red-600 to-rose-900",
    brandInitial: "N",
    articleBannerLabel: "Newsroom Brief",
    articleBannerNote: "Reported summary with source links and timeline context.",
    schemaType: "NewsArticle",
  },
  markets: {
    layout: "financial",
    shell: "bg-[radial-gradient(circle_at_top_right,rgba(245,158,11,0.12),transparent_30%),linear-gradient(180deg,rgba(248,250,252,0.95),rgba(255,255,255,1)_40%)] dark:bg-[radial-gradient(circle_at_top_right,rgba(245,158,11,0.16),transparent_30%),linear-gradient(180deg,rgba(2,8,23,1),rgba(15,23,42,1)_50%)]",
    hero: "border-amber-200 bg-amber-50/70 dark:border-amber-950 dark:bg-[linear-gradient(135deg,rgba(30,41,59,0.9),rgba(2,6,23,0.95))]",
    panel: "bg-white/85 backdrop-blur dark:bg-slate-950/75",
    card: "border-slate-200 bg-white/90 hover:border-amber-500 dark:border-slate-800 dark:bg-slate-950/80",
    badge: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200",
    heroGlow: "bg-[linear-gradient(180deg,rgba(2,6,23,0.6),transparent_40%),repeating-linear-gradient(90deg,rgba(245,158,11,0.12)_0,rgba(245,158,11,0.12)_1px,transparent_1px,transparent_72px)]",
    heroBlurb: "A market intelligence desk: stocks, crypto, commodities, and macro briefs for reading the tape.",
    brandAccent: "bg-gradient-to-br from-amber-500 to-slate-900",
    brandInitial: "M",
    articleBannerLabel: "Market Intelligence",
    articleBannerNote: "Analytical market brief for informational purposes only — not financial advice.",
    schemaType: "Article",
  },
  science: {
    layout: "research",
    shell: "bg-[radial-gradient(circle_at_top_left,rgba(20,184,166,0.16),transparent_34%),linear-gradient(180deg,rgba(236,253,245,0.9),rgba(255,255,255,1)_42%)] dark:bg-[radial-gradient(circle_at_top_left,rgba(20,184,166,0.22),transparent_34%),linear-gradient(180deg,rgba(4,47,46,0.85),rgba(2,6,23,1)_46%)]",
    hero: "border-emerald-200 bg-emerald-50/80 dark:border-emerald-900/70 dark:bg-emerald-950/30",
    panel: "bg-white/80 backdrop-blur dark:bg-slate-950/70",
    card: "border-emerald-200 bg-white/90 hover:border-emerald-500 dark:border-emerald-900 dark:bg-slate-950/80",
    badge: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200",
    heroGlow: "bg-[radial-gradient(circle_at_25%_20%,rgba(45,212,191,0.28),transparent_28%)]",
    heroBlurb: "A focused science reading desk for physics, chemistry, biology, earth science, astronomy, and environmental learning.",
    brandAccent: "bg-gradient-to-br from-teal-600 to-cyan-900",
    brandInitial: "S",
    articleBannerLabel: "Research Explainer",
    articleBannerNote: "Plain-language summary of published scientific literature. Informational only — not medical or professional advice.",
    schemaType: "ScholarlyArticle",
  },
  tech: {
    layout: "developer",
    shell: "bg-[radial-gradient(circle_at_top_right,rgba(59,130,246,0.18),transparent_34%),linear-gradient(180deg,rgba(239,246,255,0.95),rgba(255,255,255,1)_42%)] dark:bg-[radial-gradient(circle_at_top_right,rgba(59,130,246,0.24),transparent_34%),linear-gradient(180deg,rgba(15,23,42,1),rgba(2,6,23,1)_48%)]",
    hero: "border-blue-200 bg-blue-50/80 dark:border-blue-900/70 dark:bg-blue-950/30",
    panel: "bg-white/80 backdrop-blur dark:bg-slate-950/70",
    card: "border-blue-200 bg-white/90 hover:border-blue-500 dark:border-blue-900 dark:bg-slate-950/80",
    badge: "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-200",
    heroGlow: "bg-[linear-gradient(90deg,rgba(59,130,246,0.22)_1px,transparent_1px),linear-gradient(rgba(59,130,246,0.16)_1px,transparent_1px)] bg-[size:56px_56px]",
    heroBlurb: "A developer publication for programming, cloud infrastructure, security, data, and modern web engineering.",
    brandAccent: "bg-gradient-to-br from-blue-600 to-indigo-900",
    brandInitial: "T",
    articleBannerLabel: "Modern Technical Guide",
    articleBannerNote: "Updated for current tooling and practical production workflows.",
    schemaType: "TechArticle",
  },
  ai: {
    layout: "lab",
    shell: "bg-[radial-gradient(circle_at_top,rgba(217,70,239,0.2),transparent_35%),linear-gradient(180deg,rgba(250,245,255,0.95),rgba(255,255,255,1)_42%)] dark:bg-[radial-gradient(circle_at_top,rgba(217,70,239,0.25),transparent_35%),linear-gradient(180deg,rgba(46,16,101,0.7),rgba(2,6,23,1)_46%)]",
    hero: "border-fuchsia-200 bg-fuchsia-50/80 dark:border-fuchsia-900/70 dark:bg-fuchsia-950/30",
    panel: "bg-white/80 backdrop-blur dark:bg-slate-950/70",
    card: "border-fuchsia-200 bg-white/90 hover:border-fuchsia-500 dark:border-fuchsia-900 dark:bg-slate-950/80",
    badge: "bg-fuchsia-100 text-fuchsia-800 dark:bg-fuchsia-950 dark:text-fuchsia-200",
    heroGlow: "bg-[radial-gradient(circle_at_50%_25%,rgba(217,70,239,0.32),transparent_30%)]",
    heroBlurb: "An AI publication for tools, agents, automation, and practical artificial intelligence guides.",
    brandAccent: "bg-gradient-to-br from-fuchsia-600 to-violet-900",
    brandInitial: "AI",
    articleBannerLabel: "AI Lab & Systems",
    articleBannerNote: "Practical agent, model, and automation breakdown with reproducible steps.",
    schemaType: "TechArticle",
  },
  foss: {
    layout: "developer",
    shell: "bg-[radial-gradient(circle_at_bottom_left,rgba(16,185,129,0.16),transparent_34%),linear-gradient(180deg,rgba(240,253,244,0.95),rgba(255,255,255,1)_42%)] dark:bg-[radial-gradient(circle_at_bottom_left,rgba(16,185,129,0.22),transparent_34%),linear-gradient(180deg,rgba(2,44,34,0.85),rgba(2,6,23,1)_46%)]",
    hero: "border-green-200 bg-green-50/80 dark:border-green-900/70 dark:bg-green-950/30",
    panel: "bg-white/80 backdrop-blur dark:bg-slate-950/70",
    card: "border-green-200 bg-white/90 hover:border-green-500 dark:border-green-900 dark:bg-slate-950/80",
    badge: "bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-200",
    heroGlow: "bg-[linear-gradient(0deg,rgba(6,78,59,0.35),transparent_35%),radial-gradient(circle_at_70%_15%,rgba(16,185,129,0.3),transparent_30%)]",
    heroBlurb: "An open source desk for releases, repo reviews, licenses, and FOSS community moves worth tracking.",
    brandAccent: "bg-gradient-to-br from-emerald-600 to-teal-900",
    brandInitial: "F",
    articleBannerLabel: "Verified Open-Source Guide",
    articleBannerNote: "Grounded in official open-source repositories, issue trackers, and community-verified solutions.",
    schemaType: "TechArticle",
  },
  knowledge: {
    layout: "library",
    shell: "bg-[radial-gradient(circle_at_top_left,rgba(99,102,241,0.14),transparent_34%),linear-gradient(180deg,rgba(238,242,255,0.9),rgba(255,255,255,1)_42%)] dark:bg-[radial-gradient(circle_at_top_left,rgba(99,102,241,0.2),transparent_34%),linear-gradient(180deg,rgba(30,27,75,0.85),rgba(2,6,23,1)_48%)]",
    hero: "border-indigo-200 bg-indigo-50/80 dark:border-indigo-900/70 dark:bg-indigo-950/30",
    panel: "bg-white/85 backdrop-blur dark:bg-slate-950/75",
    card: "border-indigo-200 bg-white/90 hover:border-indigo-500 dark:border-indigo-900 dark:bg-slate-950/80",
    badge: "bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-200",
    heroGlow: "bg-[radial-gradient(circle_at_30%_20%,rgba(99,102,241,0.28),transparent_30%)]",
    heroBlurb: "Evergreen knowledge library: deep explainers, historical essays, and step-by-step reference guides.",
    brandAccent: "bg-gradient-to-br from-indigo-600 to-slate-800",
    brandInitial: "K",
    articleBannerLabel: "Knowledge Library",
    articleBannerNote: "Evergreen reference and historical context reviewed for clarity and source accuracy.",
    schemaType: "Article",
  },
};

export function publicationVisualTheme(pub: Publication | null): PublicationVisualTheme {
  if (pub?.themeKey) {
    const themed = THEME_LIBRARY[pub.themeKey.trim().toLowerCase()];
    if (themed) return themed;
  }
  if (pub && THEME_LIBRARY[pub.key]) return THEME_LIBRARY[pub.key];
  return THEME_LIBRARY.classic;
}

// Article/magazine desks read essays and reports; lesson content types
// (tutorials, guides, downloads, courses) belong on the knowledge hub.
const LESSON_CONTENT_TYPES = new Set(["tutorial", "guide", "download", "course"]);

export function excludeLessonTypes(pub: Publication | null, list: Article[]): Article[] {
  if (!pub || pub.key === "knowledge") return list;
  return list.filter((article) => !LESSON_CONTENT_TYPES.has((article.category || "").toLowerCase()));
}

// ---- Topic-cluster internal linking ----
//
// Keep internal links focused within each active publication's own topic
// clusters rather than forcing sitewide cross-subdomain link networks.

export interface CategoryLink {
  name: string;
  publication: string; // publication key (subdomain)
  url: string; // /articles?category=...
}

// Category -> which publication subdomain owns it (primary home).
const CATEGORY_HOME: Record<string, string> = {
  Physics: "science",
  Chemistry: "science",
  Biology: "science",
  "Artificial Intelligence": "ai",
  "AI Tools": "ai",
  "Machine Learning": "ai",
  Programming: "tech",
  "Cloud & DevOps": "tech",
  Cybersecurity: "tech",
  "Repo Reviews": "foss",
  "Open Source": "foss",
  "FOSS Updates": "foss",
  Tutorials: "knowledge",
  Guides: "knowledge",
  Reviews: "news",
  News: "news",
};

// Per-category related categories for topic-cluster linking.
const CATEGORY_RELATED: Record<string, string[]> = {
  Physics: ["Chemistry", "Tutorials", "Artificial Intelligence"],
  Chemistry: ["Physics", "Tutorials", "Cloud & DevOps"],
  "Artificial Intelligence": ["Machine Learning", "Tutorials", "Programming"],
  Programming: ["Tutorials", "Cloud & DevOps", "Artificial Intelligence"],
  "Cloud & DevOps": ["Programming", "Cybersecurity", "Tutorials"],
  "Open Source": ["Repo Reviews", "Programming", "FOSS Updates"],
  Tutorials: ["Guides", "Programming", "Physics"],
  Guides: ["Tutorials", "Open Source"],
  "Repo Reviews": ["Open Source", "FOSS Updates", "Programming"],
  "FOSS Updates": ["Open Source", "Repo Reviews", "Programming"],
};

function normalizeTopicSlug(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Resolve which active hub owns an article by publication code/key or topic/category. */
export function resolvePublicationForArticle(article: {
  publication?: string | null;
  category?: string | null;
  topic?: string | null;
}): Publication | null {
  const pubToken = (article.publication || "").trim().toLowerCase();
  if (pubToken) {
    const byPub = ACTIVE_PUBLICATION_KEYS.map((key) => PUBLICATIONS[key]).find(
      (pub) =>
        pub.key.toLowerCase() === pubToken ||
        pub.code.toLowerCase() === pubToken ||
        pub.subdomain.toLowerCase() === pubToken
    );
    if (byPub) return byPub;
  }

  const candidates = [article.topic, article.category]
    .map((v) => (v || "").trim())
    .filter(Boolean);

  for (const raw of candidates) {
    const slug = normalizeTopicSlug(raw);
    const byCategory = ACTIVE_PUBLICATION_KEYS.map((key) => PUBLICATIONS[key]).find((pub) =>
      pub.categories.some((cat) => normalizeTopicSlug(cat) === slug)
    );
    if (byCategory) return byCategory;

    const mappedKey = Object.entries(CATEGORY_HOME).find(
      ([cat]) => normalizeTopicSlug(cat) === slug
    )?.[1] as PublicationKey | undefined;
    if (mappedKey && isPublicationActive(mappedKey)) {
      return PUBLICATIONS[mappedKey];
    }
  }

  return null;
}

// Get the categories owned directly by a publication (no forced global links).
export function publicationCategories(pub: Publication | null): string[] {
  if (!pub) return [];
  return [...pub.categories];
}

// Build topic-cluster category links within the active publication itself.
export function categoryLinkNetwork(pub: Publication | null): CategoryLink[] {
  if (!pub) return [];
  return pub.categories.map((cat) => ({
    name: cat,
    publication: pub.key,
    url: `/articles?category=${encodeURIComponent(normalizeTopicSlug(cat))}`,
  }));
}

// Related categories for the article detail "related" block (active hubs only).
export function relatedCategoriesFor(category: string): CategoryLink[] {
  const related = CATEGORY_RELATED[category] || [];
  return related
    .map((name): CategoryLink | null => {
      const homePub = (CATEGORY_HOME[name] || "knowledge") as PublicationKey;
      if (!isPublicationActive(homePub)) return null;
      return {
        name,
        publication: homePub,
        url: `https://${homePub}.openguidehub.org/articles?category=${encodeURIComponent(normalizeTopicSlug(name))}`,
      };
    })
    .filter((item): item is CategoryLink => item !== null);
}
