"use client";

import { useEffect } from "react";
import Link from "next/link";
import { ArticleImage } from "@/components/article-image";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Clock, Calendar, ShieldCheck, Globe, ListTree, ArrowRight } from "lucide-react";
import { Breadcrumb } from "@/components/breadcrumb";
import { AuthorBox } from "@/components/author-box";
import { RelatedPosts } from "@/components/related-posts";
import { Sidebar } from "@/components/sidebar";
import { AiReader } from "@/components/ai-reader";
import { SocialShareBar } from "@/components/social-share-bar";
import { MarkdownArticle, articleLanguageMeta, stripRepeatedTitleFromContent } from "@/components/markdown-article";
import { useLanguage } from "@/components/language-provider";
import { usePublication } from "@/components/publication-provider";
import { useReadability, ReadabilityToggle, readabilityClasses } from "@/components/readability-toggle";
import { extractTableOfContents, nativeLanguageLabel } from "@/lib/article-format";
import { formatFullDate } from "@/lib/date";
import { findRelatedSoftwareForArticle } from "@/lib/directory";
import { publicationVisualTheme } from "@/lib/publications";
import { languageToIso } from "@/lib/seo";
import type { Article, CategoryStats } from "@/lib/data";

export function ArticleDetailClient({
  article,
  allArticles,
  categoryStats,
}: {
  article: Article;
  allArticles: Article[];
  categoryStats: CategoryStats[];
}) {
  const { currentLanguage, translations } = useLanguage();
  const { publication } = usePublication();
  const theme = publicationVisualTheme(publication);
  const [readability, setReadability] = useReadability();

  // Count one read for the editorial statistics panel.
  useEffect(() => {
    if (!article.slug) return;
    const timer = setTimeout(() => {
      fetch("/api/cms/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug: article.slug }),
        keepalive: true,
      }).catch(() => undefined);
    }, 1200);
    return () => clearTimeout(timer);
  }, [article.slug]);

  const localeMap: Record<string, string> = {
    en: "en-US",
    ur: "ur-PK",
    ar: "ar-SA",
    hi: "hi-IN",
    es: "es-ES",
  };
  const locale = localeMap[currentLanguage] || "en-US";
  const sameTopic = article.topic
    ? allArticles.filter((a) => a.topic === article.topic && a.id !== article.id)
    : [];
  const sameTopicIds = new Set(sameTopic.map((a) => a.id));
  const sameCategory = allArticles.filter(
    (a) => a.category === article.category && a.id !== article.id && !sameTopicIds.has(a.id)
  );
  const relatedArticles = [...sameTopic, ...sameCategory].slice(0, 3);
  const linkedSoftware = findRelatedSoftwareForArticle(article);

  const titleScript = articleLanguageMeta(article.language);
  const articleContent = stripRepeatedTitleFromContent(article.content, article.title);
  const toc = extractTableOfContents(articleContent);
  const articleLangIso = languageToIso(article.language);
  const matchingTranslation =
    currentLanguage !== articleLangIso
      ? (article.translations || []).find(
          (t) => languageToIso(t.language) === currentLanguage && t.slug
        )
      : undefined;

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <article>
        <div className="grid gap-12 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <Breadcrumb
              items={[
                { label: translations?.nav?.articles || "Articles", href: "/articles" },
                { label: article.title },
              ]}
            />

            <div className="mb-8">
              <div className="mb-4 flex flex-wrap items-center gap-2">
                {article.topic && (
                  <Link
                    href={`/categories/${article.topic}`}
                    className="inline-flex items-center rounded-full bg-primary/10 px-3 py-1 text-sm font-medium text-primary transition hover:bg-primary/20"
                  >
                    {article.topic.replace(/-/g, " ")}
                  </Link>
                )}
                <Badge>{article.category}</Badge>
                {article.language && (
                  <Badge variant="outline" className="gap-1">
                    <Globe className="h-3 w-3" />
                    {nativeLanguageLabel(article.language)}
                  </Badge>
                )}
                {(article.translations || []).map((translation) => (
                  <Link
                    key={translation.slug}
                    href={`/articles/${translation.slug}`}
                    className="inline-flex items-center gap-1 rounded-full border border-black/10 px-3 py-1 text-sm font-medium transition hover:border-primary hover:bg-primary/5 dark:border-white/10"
                  >
                    <Globe className="h-3 w-3 text-muted-foreground" />
                    {nativeLanguageLabel(translation.language) || translation.title}
                  </Link>
                ))}
              </div>
              <h1
          className={`mb-6 text-4xl font-bold md:text-5xl${titleScript.className ? ` ${titleScript.className}` : ""}`}
          dir={titleScript.direction}
          lang={titleScript.lang || undefined}
        >
          {article.title}
        </h1>

              <div className="mb-6 flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4" />
                  <span>{article.readingTime} min read</span>
                </div>
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4" />
                  <span>{formatFullDate(article.publishDate, locale)}</span>
                </div>
                <div className="ml-auto">
                  <ReadabilityToggle level={readability} onChange={setReadability} />
                </div>
              </div>
            </div>

            <ArticleImage
              src={article.image}
              alt={article.title}
              width={1200}
              height={675}
              priority
              fetchPriority="high"
              className="mb-8 aspect-video w-full rounded-2xl object-cover"
            />

            <div className="mb-6">
              <AiReader article={article} />
            </div>

            <div className={`mb-8 flex flex-col gap-2 rounded-xl border p-4 sm:flex-row sm:items-center sm:justify-between ${theme.card}`}>
              <div className="flex items-start gap-3">
                <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                <div>
                  <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${theme.badge}`}>
                    {theme.articleBannerLabel}
                  </span>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    {theme.articleBannerNote}
                  </p>
                </div>
              </div>
              <Link
                href="/editorial-policy"
                className="shrink-0 text-xs font-medium text-primary underline-offset-4 hover:underline"
              >
                {translations?.article?.editorialPolicy || "Editorial Policy"}
              </Link>
            </div>

            {matchingTranslation && (
              <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/30 bg-primary/5 px-4 py-3">
                <div className="flex items-center gap-2 text-sm font-medium">
                  <Globe className="h-4 w-4 text-primary" />
                  <span>
                    {translations?.article?.readInYourLanguage || "Read this guide in"}{" "}
                    <strong>{nativeLanguageLabel(currentLanguage)}</strong>
                  </span>
                </div>
                <Link
                  href={`/articles/${matchingTranslation.slug}`}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground transition hover:opacity-90"
                >
                  <span>{nativeLanguageLabel(matchingTranslation.language)}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            )}

            {toc.length >= 2 && (
              <nav
                aria-label={translations?.article?.tableOfContents || "Table of Contents"}
                dir={titleScript.direction}
                className={`mb-8 rounded-xl border bg-muted/25 p-4${titleScript.className ? ` ${titleScript.className}` : ""}`}
              >
                <div className="mb-2.5 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  <ListTree className="h-4 w-4 text-primary" />
                  <span>{translations?.article?.tableOfContents || "Table of Contents"}</span>
                </div>
                <ol className="grid gap-1.5 text-sm sm:grid-cols-2">
                  {toc.map((item) => (
                    <li key={item.id} className={item.level === 3 ? "ps-4 text-muted-foreground" : "font-medium"}>
                      <a
                        href={`#${item.id}`}
                        className="inline-block py-0.5 transition hover:text-primary hover:underline"
                      >
                        {item.text}
                      </a>
                    </li>
                  ))}
                </ol>
              </nav>
            )}

            <div className={`prose-article mb-8 ${readabilityClasses(readability)}`}>
              <MarkdownArticle
                content={articleContent}
                language={article.language}
                copyLabels={{
                  copy: translations?.article?.copy,
                  copied: translations?.article?.copied,
                }}
              />
            </div>

            <SocialShareBar
              title={article.title}
              excerpt={article.excerpt}
              content={articleContent}
              path={`/articles/${article.slug}`}
              hashtags={[
                article.topic || article.category || "Guide",
                "OpenGuideHub",
                ...(article.tags || []).slice(0, 2),
              ]}
            />

            {article.tags && article.tags.length > 0 && (
              <div className="mb-8 flex flex-wrap gap-2">
                {article.tags.map((tag) => (
                  <Link
                    key={tag}
                    href={`/articles?tag=${encodeURIComponent(
                      tag.toLowerCase().replace(/[^a-z0-9]+/g, "-")
                    )}`}
                  >
                    <Badge
                      variant="secondary"
                      className="transition-colors hover:bg-primary hover:text-primary-foreground"
                    >
                      {tag}
                    </Badge>
                  </Link>
                ))}
              </div>
            )}

            {linkedSoftware.length > 0 && (
              <div className="mb-10 rounded-2xl border bg-muted/30 p-6">
                <div className="mb-4 flex items-center justify-between gap-2">
                  <h2 className="text-lg font-bold">
                    {translations?.article?.relatedSoftware || "Related Software & Hub"}
                  </h2>
                  <Link
                    href="/directory"
                    className="text-xs font-medium text-primary underline-offset-4 hover:underline"
                  >
                    {translations?.article?.browseDirectory || "Browse full directory →"}
                  </Link>
                </div>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {linkedSoftware.map((sw) => (
                    <Link
                      key={sw.slug}
                      href={`/directory/${sw.slug}`}
                      className="group flex flex-col overflow-hidden rounded-xl border bg-card transition hover:border-primary/60"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={sw.screenshotUrl}
                        alt={`${sw.name} preview`}
                        loading="lazy"
                        className="aspect-[1200/630] w-full object-cover"
                      />
                      <div className="p-3">
                        <div className="mb-1 flex flex-wrap gap-1">
                          <Badge>{sw.category}</Badge>
                          <Badge variant="outline">{sw.license}</Badge>
                        </div>
                        <div className="font-semibold group-hover:text-primary">{sw.name}</div>
                        <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{sw.tagline}</p>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            <Separator className="my-12" />

            <AuthorBox author={article.author} />

            <Separator className="my-12" />

            {relatedArticles.length > 0 && (
              <RelatedPosts articles={relatedArticles} currentArticleId={article.id} />
            )}
          </div>

          <div className="lg:col-span-1">
            <div className="sticky top-24">
              <Sidebar popularPosts={allArticles} categories={categoryStats} />
            </div>
          </div>
        </div>
      </article>
    </div>
  );
}
