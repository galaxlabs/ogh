import assert from "node:assert/strict";
import { test } from "node:test";
import {
  absoluteOgImageUrl,
  buildArticleJsonLd,
  buildFacebookShareText,
  buildHreflangAlternates,
  buildOrganizationJsonLd,
  buildRobotsRules,
  canonicalArticleUrl,
  languageToIso,
  openGraphLocale,
  publicationOrigin,
} from "./seo.ts";

test("languageToIso maps CMS names and ISO codes safely", () => {
  assert.equal(languageToIso("Urdu"), "ur");
  assert.equal(languageToIso("urdu"), "ur");
  assert.equal(languageToIso("Arabic"), "ar");
  assert.equal(languageToIso("English"), "en");
  assert.equal(languageToIso(null), "en");
  assert.equal(languageToIso(undefined), "en");
});

test("publicationOrigin and canonicalArticleUrl never return external repo URLs", () => {
  assert.equal(publicationOrigin(null), "https://openguidehub.org");
  assert.equal(
    publicationOrigin({ primaryHostname: "foss.openguidehub.org" }),
    "https://foss.openguidehub.org"
  );
  assert.equal(
    canonicalArticleUrl({
      slug: "docker-overlay2-fix",
      owningPub: { primaryHostname: "foss.openguidehub.org" },
    }),
    "https://foss.openguidehub.org/articles/docker-overlay2-fix"
  );
  assert.equal(
    canonicalArticleUrl({
      slug: "/root-guide",
      owningPub: null,
    }),
    "https://openguidehub.org/articles/root-guide"
  );
});

test("buildHreflangAlternates returns empty object without translations and builds map with translations", () => {
  assert.deepEqual(
    buildHreflangAlternates({
      slug: "only-english",
      language: "English",
      translations: [],
      origin: "https://tech.openguidehub.org",
    }),
    {}
  );

  assert.deepEqual(
    buildHreflangAlternates({
      slug: "docker-guide-ur",
      language: "Urdu",
      translations: [{ slug: "docker-guide-en", language: "English" }],
      origin: "https://tech.openguidehub.org",
    }),
    {
      ur: "https://tech.openguidehub.org/articles/docker-guide-ur",
      en: "https://tech.openguidehub.org/articles/docker-guide-en",
      "x-default": "https://tech.openguidehub.org/articles/docker-guide-en",
    }
  );
});

test("buildArticleJsonLd outputs hub-specific schema type, language, breadcrumbs, and FAQPage", () => {
  const scienceLd = buildArticleJsonLd({
    title: "Catalyst Efficiency Study",
    excerpt: "Peer-reviewed summary.",
    slug: "catalyst-study",
    publishDate: "2026-12-14",
    updatedDate: "2026-12-14",
    image: "https://pf.digigalaxy.cloud/files/cover.png",
    category: "Explainer",
    topic: "chemistry",
    tags: ["chemistry"],
    language: "Urdu",
    origin: "https://science.openguidehub.org",
    canonicalUrl: "https://science.openguidehub.org/articles/catalyst-study",
    publisherName: "OpenGuideHub Science",
    schemaType: "ScholarlyArticle",
    faq: [{ question: "What was measured?", answer: "Reaction yield." }],
  });

  assert.equal(scienceLd.length, 3);
  assert.equal(scienceLd[0]["@type"], "ScholarlyArticle");
  assert.equal(scienceLd[0]["inLanguage"], "ur");
  assert.equal(scienceLd[1]["@type"], "BreadcrumbList");
  assert.equal(scienceLd[2]["@type"], "FAQPage");

  const newsLd = buildArticleJsonLd({
    title: "Release Update",
    excerpt: "Summary.",
    slug: "release-update",
    publishDate: "2026-12-14",
    image: "https://pf.digigalaxy.cloud/files/news.png",
    category: "News",
    origin: "https://news.openguidehub.org",
    canonicalUrl: "https://news.openguidehub.org/articles/release-update",
    publisherName: "OpenGuideHub News",
    schemaType: "NewsArticle",
  });
  assert.equal(newsLd.length, 2);
  assert.equal(newsLd[0]["@type"], "NewsArticle");
});

test("buildRobotsRules blocks paused hubs and points active hubs to per-subdomain sitemap", () => {
  assert.deepEqual(
    buildRobotsRules({
      publication: { primaryHostname: "jobs.openguidehub.org" },
      paused: true,
    }),
    {
      rules: { userAgent: "*", disallow: "/" },
    }
  );

  assert.deepEqual(
    buildRobotsRules({
      publication: { primaryHostname: "ai.openguidehub.org" },
      paused: false,
    }),
    {
      rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api/", "/health"] },
      sitemap: "https://ai.openguidehub.org/sitemap.xml",
    }
  );
});

test("openGraphLocale, absoluteOgImageUrl, and buildFacebookShareText prepare complete Facebook shares", () => {
  assert.equal(openGraphLocale("Urdu"), "ur_PK");
  assert.equal(openGraphLocale("ar"), "ar_AR");
  assert.equal(openGraphLocale("hi"), "hi_IN");
  assert.equal(openGraphLocale("es"), "es_ES");

  assert.equal(
    absoluteOgImageUrl("/images/guide.png", "https://tech.openguidehub.org"),
    "https://tech.openguidehub.org/images/guide.png"
  );
  assert.equal(
    absoluteOgImageUrl("", "https://tech.openguidehub.org"),
    "https://pf.digigalaxy.cloud/files/og-image.png"
  );

  const post = buildFacebookShareText({
    title: "Fix Docker OOM Kills",
    excerpt: "Solve container memory crashes step by step.",
    content: "## Quick Check\nInspect docker stats.\n\n- Raise mem_limit in compose",
    url: "https://foss.openguidehub.org/articles/docker-oom",
    hashtags: ["OpenSource", "Docker", "DevOps"],
  });
  assert.match(post, /^Fix Docker OOM Kills/);
  assert.match(post, /Solve container memory crashes/);
  assert.match(post, /• Quick Check/);
  assert.match(post, /#OpenSource #Docker #DevOps/);
  assert.ok(post.endsWith("https://foss.openguidehub.org/articles/docker-oom"));
});

test("buildOrganizationJsonLd and publisher.sameAs link GalaxyDigiLabs and LinkedIn", () => {
  const orgLd = buildOrganizationJsonLd({
    name: "OpenGuideHub",
    origin: "https://openguidehub.org",
  });
  assert.equal(orgLd["@type"], "Organization");
  assert.deepEqual(orgLd["sameAs"], [
    "https://www.galaxydigilabs.com/",
    "https://www.linkedin.com/company/galaxydigilabs/about/",
    "https://github.com/galaxidigilabs",
  ]);

  const articleLd = buildArticleJsonLd({
    title: "ERPNext Guide",
    excerpt: "Quick fix.",
    slug: "erpnext-guide",
    publishDate: "2026-12-15",
    image: "https://pf.digigalaxy.cloud/files/a.png",
    category: "Guide",
    origin: "https://foss.openguidehub.org",
    canonicalUrl: "https://foss.openguidehub.org/articles/erpnext-guide",
    publisherName: "OpenGuideHub FOSS",
    schemaType: "TechArticle",
  });
  const publisher = articleLd[0].publisher as { sameAs?: string[] };
  assert.deepEqual(publisher.sameAs, [
    "https://www.galaxydigilabs.com/",
    "https://www.linkedin.com/company/galaxydigilabs/about/",
    "https://github.com/galaxidigilabs",
  ]);
});
