"use client";

import { useEffect } from "react";
import Link from "next/link";
import { ArticleImage } from "@/components/article-image";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Clock, Calendar, ShieldCheck } from "lucide-react";
import { Breadcrumb } from "@/components/breadcrumb";
import { AuthorBox } from "@/components/author-box";
import { RelatedPosts } from "@/components/related-posts";
import { Sidebar } from "@/components/sidebar";
import { AiReader } from "@/components/ai-reader";
import { MarkdownArticle, articleLanguageMeta, stripRepeatedTitleFromContent } from "@/components/markdown-article";
import { useLanguage } from "@/components/language-provider";
import { usePublication } from "@/components/publication-provider";
import { useReadability, ReadabilityToggle, readabilityClasses } from "@/components/readability-toggle";
import { formatFullDate } from "@/lib/date";
import { findRelatedSoftwareForArticle } from "@/lib/directory";
import { publicationVisualTheme } from "@/lib/publications";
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

  const locale = currentLanguage === "ur" ? "ur-PK" : currentLanguage === "ar" ? "ar-SA" : "en-US";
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
                {article.language && <Badge variant="outline">{article.language}</Badge>}
                {(article.translations || []).map((translation) => (
                  <Link
                    key={translation.slug}
                    href={`/articles/${translation.slug}`}
                    className="inline-flex items-center rounded-full border border-black/10 px-3 py-1 text-sm font-medium transition hover:border-primary hover:bg-primary/5 dark:border-white/10"
                  >
                    {translation.language || translation.title}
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
                Editorial Policy
              </Link>
            </div>

            <div className={`prose-article mb-12 ${readabilityClasses(readability)}`}>
              <MarkdownArticle content={articleContent} language={article.language} />
            </div>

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
                  <h2 className="text-lg font-bold">Related Software &amp; Hub</h2>
                  <Link
                    href="/directory"
                    className="text-xs font-medium text-primary underline-offset-4 hover:underline"
                  >
                    Browse full directory →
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
