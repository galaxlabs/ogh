import type { Metadata } from "next";
import Link from "next/link";
import { SiteShell } from "@/components/site-shell";

export const metadata: Metadata = {
  title: "Editorial Partnerships & Sponsorships",
  description:
    "Partner with OpenGuideHub for transparent sponsored guides, open-source tool evaluations, and hub sponsorships.",
  alternates: { canonical: "/partnerships" },
};

export default function PartnershipsPage() {
  return (
    <SiteShell>
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
        <h1 className="mb-4 text-4xl font-bold tracking-tight">
          Editorial Partnerships &amp; Sponsorships
        </h1>
        <p className="mb-8 text-lg text-muted-foreground">
          OpenGuideHub connects engineering teams, open-source maintainers, developer tools, and
          research platforms with bilingual English and Urdu audiences across seven specialized desks.
        </p>

        <div className="grid gap-6 md:grid-cols-2">
          <section className="rounded-2xl border bg-card p-6">
            <h2 className="mb-2 text-lg font-semibold">Sponsored Technical Guides</h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              In-depth, reproducible tutorials and architecture walkthroughs demonstrating real-world
              workflows for developer tools, cloud platforms, and AI products.
            </p>
          </section>

          <section className="rounded-2xl border bg-card p-6">
            <h2 className="mb-2 text-lg font-semibold">Hub &amp; Newsletter Sponsorships</h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Dedicated sponsor placements across our specialized hubs (Tech, AI, FOSS, Science,
              Markets, News, and Knowledge) with clear audience alignment.
            </p>
          </section>

          <section className="rounded-2xl border bg-card p-6">
            <h2 className="mb-2 text-lg font-semibold">Tool &amp; Platform Reviews</h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Honest, fact-checked evaluations covering installation, strengths, limitations, licensing,
              and production suitability — published with full source citations.
            </p>
          </section>

          <section className="rounded-2xl border bg-card p-6">
            <h2 className="mb-2 text-lg font-semibold">Editorial Independence</h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Every sponsored placement or partnership is clearly labeled in line with our{" "}
              <Link href="/editorial-policy" className="font-medium text-primary underline-offset-4 hover:underline">
                Editorial Policy
              </Link>
              . We do not publish undisclosed paid placements, deceptive claims, or unverified reviews.
            </p>
          </section>
        </div>

        <div className="mt-8 rounded-2xl border bg-muted/40 p-6">
          <h2 className="mb-2 text-xl font-semibold">Start a Partnership Conversation</h2>
          <p className="mb-4 text-sm text-muted-foreground">
            Share your product, open-source project, or target hub and our editorial desk will respond
            with availability and guidelines.
          </p>
          <Link
            href="/contact"
            className="inline-flex items-center rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition hover:opacity-90"
          >
            Contact Editorial Desk
          </Link>
        </div>
      </div>
    </SiteShell>
  );
}
