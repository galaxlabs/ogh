import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import "./globals.css";
import { ThemeProvider } from "@/components/theme-provider";
import { LanguageProvider } from "@/components/language-provider";
import { FontProvider } from "@/components/font-provider";
import { Toaster } from "@/components/ui/sonner";
import { FONT_VARIABLES, GOOGLE_CORE_FONTS_HREF } from "@/lib/fonts";
import {
  getPublicationBySubdomain,
  isPublicationPaused,
  mergePublicationConfig,
} from "@/lib/publications";
import { fetchPublicationConfig } from "@/lib/galaxy-ops-api";
import { PublicationProvider } from "@/components/publication-provider";
import { buildOrganizationJsonLd, publicationOrigin } from "@/lib/seo";
import { ORGANIZATION_SAME_AS, SITE } from "@/lib/site";

export async function generateMetadata(): Promise<Metadata> {
  const headerStore = await headers();
  const staticPub = getPublicationBySubdomain(headerStore.get("x-ogh-publication"));
  const paused = isPublicationPaused(staticPub);

  let publication = staticPub;
  let dynamicConfig = null;
  if (staticPub && !paused) {
    dynamicConfig = await fetchPublicationConfig(staticPub.code);
    publication = mergePublicationConfig(staticPub, dynamicConfig);
  }

  const origin = publicationOrigin(publication);
  const siteName = publication?.name || SITE.name;
  const description = publication?.tagline || SITE.description;
  const ogImage = dynamicConfig?.hero_image || "https://pf.digigalaxy.cloud/files/og-image.png";

  const brandIcons = {
    icon: [
      { url: "/icon.svg?v=2", type: "image/svg+xml" },
      { url: "/favicon.ico?v=2", sizes: "any" },
    ],
    shortcut: "/favicon.ico?v=2",
    apple: "/apple-icon.png?v=2",
  };

  if (paused) {
    return {
      metadataBase: new URL(origin),
      title: siteName,
      description,
      icons: brandIcons,
      robots: { index: false, follow: false },
    };
  }

  return {
    metadataBase: new URL(origin),
    title: {
      default: siteName,
      template: `%s - ${siteName}`,
    },
    description,
    icons: brandIcons,
    keywords: [
      siteName,
      "OpenGuideHub",
      "open source",
      "AI",
      "tutorials",
      "technology",
      "science",
      "Urdu tutorials",
      "Arabic tutorials",
    ],
    authors: [{ name: siteName }],
    creator: siteName,
    openGraph: {
      type: "website",
      locale: "en_US",
      url: origin,
      siteName,
      title: siteName,
      description,
      images: [
        {
          url: ogImage,
          width: 1200,
          height: 630,
          alt: `${siteName} - guides, tutorials, and practical knowledge`,
        },
      ],
    },
    ...(process.env.NEXT_PUBLIC_FB_APP_ID
      ? { other: { "fb:app_id": process.env.NEXT_PUBLIC_FB_APP_ID } }
      : {}),
    twitter: {
      card: "summary_large_image",
      title: siteName,
      description,
      images: [ogImage],
    },
    robots: {
      index: true,
      follow: true,
      "max-image-preview": "large",
    },
  };
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0f172a" },
  ],
};

export const dynamic = "force-dynamic";

export default async function RootLayout({ children }: LayoutProps<"/">) {
  // Publication subdomain from middleware header (server-side read).
  const headerStore = await headers();
  const staticPublication = getPublicationBySubdomain(headerStore.get("x-ogh-publication"));

  // Merge the DB publication config so theme_key/branding apply site-wide
  // (shell colors, header) and not only on pages that fetch it themselves.
  let publication = staticPublication;
  if (staticPublication) {
    const config = await fetchPublicationConfig(staticPublication.code);
    publication = mergePublicationConfig(staticPublication, config);
  }

  const paused = isPublicationPaused(staticPublication);
  const organizationJsonLd = !paused
    ? buildOrganizationJsonLd({
        name: publication?.name || SITE.name,
        origin: publicationOrigin(publication),
        sameAs: ORGANIZATION_SAME_AS,
      })
    : null;

  return (
    <html
      lang={publication?.defaultLanguage || "en"}
      suppressHydrationWarning
      className={`${FONT_VARIABLES} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col font-[family-name:var(--font-ubuntu)]">
        {organizationJsonLd && (
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd) }}
          />
        )}
        {/* Article covers live on the Frappe files host — warm TLS early. */}
        <link
          rel="preconnect"
          href="https://pf.digigalaxy.cloud"
          // React 19 hoists this into <head>.
        />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="stylesheet" href={GOOGLE_CORE_FONTS_HREF} />
        <script
          dangerouslySetInnerHTML={{
            __html:
              "globalThis.__name=globalThis.__name||function(fn){return fn};",
          }}
        />
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <LanguageProvider>
            <FontProvider>
              <PublicationProvider publication={publication}>{children}</PublicationProvider>
            </FontProvider>
          </LanguageProvider>
        </ThemeProvider>
        <Toaster position="top-right" richColors />
      </body>
    </html>
  );
}
