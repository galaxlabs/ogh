import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { ExternalLink, BookOpen, GitBranch, MessageSquare, Terminal, CheckCircle2 } from "lucide-react";
import { SiteShell } from "@/components/site-shell";
import { Breadcrumb } from "@/components/breadcrumb";
import { SocialShareBar } from "@/components/social-share-bar";
import { Badge } from "@/components/ui/badge";
import { ArticleCard } from "@/components/article-card";
import { publishedArticleToArticle } from "@/lib/cms";
import { fetchAllPublishedArticles } from "@/lib/galaxy-ops-api";
import {
  buildSoftwareJsonLd,
  findDirectoryEntry,
  findLinkedArticlesForSoftware,
  SOFTWARE_DIRECTORY,
} from "@/lib/directory";
import { getPublicationBySubdomain, isPublicationPaused } from "@/lib/publications";
import { publicationOrigin } from "@/lib/seo";

interface DirectoryDetailProps {
  params: Promise<{ slug: string }>;
}

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: DirectoryDetailProps): Promise<Metadata> {
  const { slug } = await params;
  const entry = findDirectoryEntry(slug);
  if (!entry) return {};

  const headerStore = await headers();
  const publication = getPublicationBySubdomain(headerStore.get("x-ogh-publication"));
  const origin = publicationOrigin(publication);
  const canonicalUrl = `${origin}/directory/${entry.slug}`;

  if (isPublicationPaused(publication)) {
    return { title: entry.name, robots: { index: false, follow: false } };
  }

  return {
    title: `${entry.name} — Open-Source ${entry.category} Guide, Specs & Verified Fixes`,
    description: entry.description,
    alternates: { canonical: canonicalUrl },
    openGraph: {
      type: "website",
      url: canonicalUrl,
      siteName: "OpenGuideHub Directory",
      locale: "en_US",
      title: `${entry.name} (${entry.category}) — OpenGuideHub Directory`,
      description: entry.description,
      images: [
        {
          url: entry.screenshotUrl,
          width: 1200,
          height: 630,
          alt: `${entry.name} preview`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: `${entry.name} — Open-Source ${entry.category}`,
      description: entry.tagline,
      images: [entry.screenshotUrl],
    },
  };
}

export default async function DirectoryDetailPage({ params }: DirectoryDetailProps) {
  const { slug } = await params;
  const entry = findDirectoryEntry(slug);
  if (!entry) notFound();

  const headerStore = await headers();
  const publication = getPublicationBySubdomain(headerStore.get("x-ogh-publication"));
  const origin = publicationOrigin(publication);

  const rawArticles = (await fetchAllPublishedArticles()) || [];
  const allArticles = rawArticles.map(publishedArticleToArticle);
  const linkedArticles = findLinkedArticlesForSoftware(entry, allArticles);
  const alternatives = entry.alternatives
    .map((altSlug) => SOFTWARE_DIRECTORY.find((item) => item.slug === altSlug))
    .filter((item): item is NonNullable<typeof item> => Boolean(item));

  const jsonLd = buildSoftwareJsonLd(entry, origin);

  return (
    <SiteShell>
      {jsonLd.map((node, index) => (
        <script
          key={`sw-jsonld-${index}`}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(node) }}
        />
      ))}

      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <Breadcrumb
          items={[
            { label: "Directory", href: "/directory" },
            { label: entry.name },
          ]}
        />

        <div className="mb-10 grid gap-8 lg:grid-cols-5">
          <div className="lg:col-span-3">
            <div className="mb-4 flex flex-wrap items-center gap-2">
              <Badge>{entry.category}</Badge>
              <Badge variant="outline">{entry.license}</Badge>
              <Badge variant="secondary">{entry.language}</Badge>
              <Badge variant="outline">Repo: {entry.repo}</Badge>
            </div>

            <h1 className="mb-3 text-4xl font-bold tracking-tight md:text-5xl">{entry.name}</h1>
            <p className="mb-3 text-lg text-muted-foreground">{entry.description}</p>
            {entry.overview && entry.overview !== entry.description && (
              <p className="mb-3 text-base leading-relaxed text-foreground/90">{entry.overview}</p>
            )}
            <p className="ogh-urdu mb-6 text-base text-foreground/90" dir="rtl" lang="ur">
              {entry.taglineUr}
            </p>

            <div className="flex flex-wrap gap-3">
              <a
                href={entry.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition hover:opacity-90"
              >
                <GitBranch className="h-4 w-4" />
                GitHub Repo
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
              <a
                href={entry.docsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium transition hover:bg-muted"
              >
                <BookOpen className="h-4 w-4" />
                Official Docs
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
              {entry.forumUrl && (
                <a
                  href={entry.forumUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium transition hover:bg-muted"
                >
                  <MessageSquare className="h-4 w-4" />
                  Official Forum
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
              <a
                href={entry.website}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium transition hover:bg-muted"
              >
                Website
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>

            <SocialShareBar
              title={`${entry.name} — ${entry.category} (Open Source)`}
              excerpt={`${entry.tagline}\n${entry.taglineUr}`}
              content={`${entry.description}\n${entry.keyFeatures.join("\n")}\nInstall: ${entry.installSummary}`}
              path={`/directory/${entry.slug}`}
              hashtags={["OpenSource", "FOSS", entry.category.replace(/[^A-Za-z0-9]/g, ""), "OpenGuideHub"]}
            />
          </div>

          <div className="lg:col-span-2">
            <div className="overflow-hidden rounded-2xl border bg-muted shadow-sm">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={entry.screenshotUrl}
                alt={`${entry.name} repository preview`}
                className="aspect-[1200/630] w-full object-cover"
              />
            </div>
          </div>
        </div>

        <div className="mb-12 grid gap-6 md:grid-cols-3">
          <section className="rounded-2xl border bg-card p-6">
            <h2 className="mb-3 text-lg font-semibold">Key Capabilities</h2>
            <ul className="space-y-2 text-sm text-muted-foreground">
              {entry.keyFeatures.map((feat) => (
                <li key={feat} className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="rounded-2xl border bg-card p-6">
            <h2 className="mb-3 text-lg font-semibold">Best For</h2>
            <div className="flex flex-wrap gap-2">
              {entry.bestFor.map((useCase) => (
                <Badge key={useCase} variant="secondary">
                  {useCase}
                </Badge>
              ))}
            </div>
          </section>

          <section className="rounded-2xl border bg-card p-6">
            <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold">
              <Terminal className="h-4 w-4 text-primary" />
              Quick Start
            </h2>
            {/* A bare "git clone" is not how most projects install; with a real guide link, show the link only. */}
            {!(entry.installUrl && entry.installSummary.startsWith("git clone")) && (
              <pre className="overflow-x-auto whitespace-pre rounded-lg bg-muted p-3 font-mono text-xs text-foreground">
                <code>{entry.installSummary}</code>
              </pre>
            )}
            {entry.installUrl && (
              <a
                href={entry.installUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
              >
                Full install guide
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </section>
        </div>

        <section className="mb-12">
          <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <h2 className="text-2xl font-bold">
                Linked Verified Fixes &amp; Guides ({linkedArticles.length})
              </h2>
              <p className="text-sm text-muted-foreground">
                Troubleshooting steps, deployment workflows, and guides linked to {entry.name}.
              </p>
            </div>
            <Link
              href={`/search?q=${encodeURIComponent(entry.name)}`}
              className="text-sm font-medium text-primary underline-offset-4 hover:underline"
            >
              Search all {entry.name} discussions →
            </Link>
          </div>

          {linkedArticles.length > 0 ? (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {linkedArticles.slice(0, 9).map((article, idx) => (
                <ArticleCard key={article.slug} article={article} index={idx} />
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border bg-muted/30 p-6 text-sm text-muted-foreground">
              No published troubleshooting articles are linked to {entry.name} yet. Browse{" "}
              <Link href="/articles" className="font-medium text-primary hover:underline">
                all published articles
              </Link>{" "}
              or{" "}
              <Link
                href={`/search?q=${encodeURIComponent(entry.name)}`}
                className="font-medium text-primary hover:underline"
              >
                search the hub
              </Link>
              .
            </div>
          )}
        </section>

        {alternatives.length > 0 && (
          <section>
            <h2 className="mb-4 text-2xl font-bold">Related Alternatives &amp; Companion Tools</h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {alternatives.map((alt) => (
                <Link
                  key={alt.slug}
                  href={`/directory/${alt.slug}`}
                  className="rounded-2xl border bg-card p-5 transition hover:border-primary/60 hover:shadow-sm"
                >
                  <div className="mb-2 flex items-center gap-2">
                    <Badge>{alt.category}</Badge>
                    <Badge variant="outline">{alt.license}</Badge>
                  </div>
                  <h3 className="mb-1 text-lg font-semibold">{alt.name}</h3>
                  <p className="line-clamp-2 text-sm text-muted-foreground">{alt.tagline}</p>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </SiteShell>
  );
}
