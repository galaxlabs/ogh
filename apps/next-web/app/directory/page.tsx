import type { Metadata } from "next";
import { headers } from "next/headers";
import { SiteShell } from "@/components/site-shell";
import { Breadcrumb } from "@/components/breadcrumb";
import { DirectoryExplorer } from "@/components/directory-explorer";
import { publishedArticleToArticle } from "@/lib/cms";
import { fetchAllPublishedArticles } from "@/lib/galaxy-ops-api";
import { findLinkedArticlesForSoftware, SOFTWARE_DIRECTORY } from "@/lib/directory";
import { getPublicationBySubdomain, isPublicationPaused } from "@/lib/publications";
import { publicationOrigin } from "@/lib/seo";

export const dynamic = "force-dynamic";

interface DirectoryPageProps {
  searchParams: Promise<{ category?: string; q?: string }>;
}

export async function generateMetadata(): Promise<Metadata> {
  const headerStore = await headers();
  const publication = getPublicationBySubdomain(headerStore.get("x-ogh-publication"));
  const origin = publicationOrigin(publication);

  if (isPublicationPaused(publication)) {
    return { title: "Complete FOSS Industry Directory", robots: { index: false, follow: false } };
  }

  return {
    title: "Complete FOSS Industry Directory — ERP, POS, Frameworks, AI, DevOps, Security & More",
    description:
      "Explore the complete open-source software industry across 12 domains: ERP, POS, CRM, Frameworks, AI & Automation, Databases, DevOps, Linux, Self-Hosted, 3D/Media, Security & DevTools.",
    alternates: { canonical: `${origin}/directory` },
    openGraph: {
      url: `${origin}/directory`,
      title: "Complete Open-Source Software Industry Directory — OpenGuideHub",
      description:
        "Browse verified FOSS apps, ERP, POS, frameworks, databases, DevOps & security tools linked directly to real troubleshooting fixes in English and Urdu.",
    },
  };
}

export default async function DirectoryPage({ searchParams }: DirectoryPageProps) {
  const params = await searchParams;
  const rawArticles = (await fetchAllPublishedArticles()) || [];
  const allArticles = rawArticles.map(publishedArticleToArticle);

  const linkedCounts: Record<string, number> = {};
  for (const entry of SOFTWARE_DIRECTORY) {
    linkedCounts[entry.slug] = findLinkedArticlesForSoftware(entry, allArticles).length;
  }

  return (
    <SiteShell>
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <Breadcrumb items={[{ label: "Directory" }]} />
        <div className="mb-8">
          <h1 className="mb-3 text-4xl font-bold tracking-tight md:text-5xl">
            Complete FOSS Industry Directory
          </h1>
          <p className="max-w-3xl text-lg text-muted-foreground">
            Every corner of the Free &amp; Open-Source Software ecosystem — ERP, POS, CRM,
            Frameworks, AI &amp; Automation, Databases, DevOps, Linux, Self-Hosted Apps, 3D/Media,
            Security, and Developer Tools — each linked to GitHub previews and verified fixes.
          </p>
          <p className="ogh-urdu mt-2 max-w-3xl text-base text-foreground/85" dir="rtl" lang="ur">
            پوری اوپن سورس (FOSS) انڈسٹری کے 12 بڑے شعبے: ای آر پی، پی او ایس، سی آر ایم، فریم ورکس،
            اے آئی، ڈیٹابیس، ڈیوآپس، لینکس، سیلف ہوسٹڈ ایپس، سیکیورٹی اور ڈویلپر ٹولز — گٹ ہب سکرین شاٹس
            اور مصدقہ مسائل کے حل کے ساتھ۔
          </p>
        </div>

        <DirectoryExplorer
          entries={SOFTWARE_DIRECTORY}
          linkedCounts={linkedCounts}
          initialCategory={params.category || "all"}
          initialQuery={params.q || ""}
        />
      </div>
    </SiteShell>
  );
}
