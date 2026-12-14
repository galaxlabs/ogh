import type { Metadata } from "next";
import Link from "next/link";
import { SiteShell } from "@/components/site-shell";

export const metadata: Metadata = {
  title: "Editorial & Verification Policy",
  description:
    "How OpenGuideHub researches, verifies, translates, and updates technical, open-source, science, and historical guides.",
  alternates: { canonical: "/editorial-policy" },
};

export default function EditorialPolicyPage() {
  return (
    <SiteShell>
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
        <h1 className="mb-4 text-4xl font-bold tracking-tight">Editorial &amp; Verification Policy</h1>
        <p className="mb-8 text-lg text-muted-foreground">
          OpenGuideHub publishes practical guides, verified open-source solutions, scientific research
          explainers, and evergreen historical references in English and Urdu. Every publication follows
          strict source-first standards.
        </p>

        <div className="space-y-8 text-sm leading-relaxed text-foreground/90">
          <section className="rounded-2xl border bg-card p-6">
            <h2 className="mb-3 text-xl font-semibold">1. Source-First Verification</h2>
            <p className="mb-3">
              We prioritize verifiable evidence over speculation. Technical fixes and troubleshooting
              articles are grounded in official project repositories, maintainer-confirmed GitHub
              issues, accepted forum solutions, and official documentation.
            </p>
            <p>
              Scientific, medical, chemistry, and engineering summaries cite peer-reviewed records
              (such as PubMed, Europe PMC, and arXiv preprints) with direct source links and DOIs.
            </p>
          </section>

          <section className="rounded-2xl border bg-card p-6">
            <h2 className="mb-3 text-xl font-semibold">2. Rewriting &amp; Modernizing Classic Topics</h2>
            <p>
              When covering classic developer or computing problems, we never copy or spin third-party
              articles. We identify what has become outdated in older workflows and write original,
              up-to-date guides aligned with current software versions, security practices, and tools.
            </p>
          </section>

          <section className="rounded-2xl border bg-card p-6">
            <h2 className="mb-3 text-xl font-semibold">3. Bilingual Quality &amp; Human Review</h2>
            <p>
              Our editorial workflow uses AI tools strictly for research structuring, citation extraction,
              and initial drafting. Every article goes through human editorial approval before
              publication, and Urdu editions are written for natural readability rather than literal
              machine translation.
            </p>
          </section>

          <section className="rounded-2xl border bg-card p-6">
            <h2 className="mb-3 text-xl font-semibold">4. Corrections &amp; Disclaimers</h2>
            <p className="mb-3">
              Science, health-related research, and market intelligence articles are provided strictly
              for educational and informational purposes — never as medical, legal, or financial advice.
            </p>
            <p>
              If you spot a factual inaccuracy, outdated command, or broken citation, please reach out
              via our{" "}
              <Link href="/contact" className="font-medium text-primary underline-offset-4 hover:underline">
                Contact page
              </Link>{" "}
              so our team can review and issue a correction.
            </p>
          </section>
        </div>
      </div>
    </SiteShell>
  );
}
