"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Search, ExternalLink, BookOpen, GitBranch, RotateCcw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DIRECTORY_CATEGORIES,
  filterDirectory,
  sortDirectory,
  type DirectoryEntry,
  type DirectorySortMode,
} from "@/lib/directory";

const PAGE_SIZE = 18;

interface DirectoryExplorerProps {
  entries: DirectoryEntry[];
  linkedCounts: Record<string, number>;
  initialCategory?: string;
  initialQuery?: string;
}

export function DirectoryExplorer({
  entries,
  linkedCounts,
  initialCategory = "all",
  initialQuery = "",
}: DirectoryExplorerProps) {
  const matchedInitCategory =
    DIRECTORY_CATEGORIES.find(
      (cat) => cat.toLowerCase() === initialCategory.trim().toLowerCase()
    ) || "all";

  const [query, setQuery] = useState(initialQuery);
  const [category, setCategory] = useState(matchedInitCategory);
  const [language, setLanguage] = useState("all");
  const [license, setLicense] = useState("all");
  const [sortBy, setSortBy] = useState<DirectorySortMode>("linked");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const languages = useMemo(() => {
    const tokens = new Set<string>();
    for (const item of entries) {
      for (const part of item.language.split("/")) {
        const clean = part.trim();
        if (clean) tokens.add(clean);
      }
    }
    return Array.from(tokens).sort();
  }, [entries]);

  const licenses = useMemo(
    () => Array.from(new Set(entries.map((e) => e.license))).sort(),
    [entries]
  );

  const filtered = useMemo(() => {
    const matches = filterDirectory(entries, { query, category, language, license });
    return sortDirectory(matches, sortBy, linkedCounts);
  }, [entries, query, category, language, license, sortBy, linkedCounts]);

  const visibleEntries = filtered.slice(0, visibleCount);
  const remaining = Math.max(0, filtered.length - visibleEntries.length);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { all: entries.length };
    for (const cat of DIRECTORY_CATEGORIES) {
      counts[cat] = entries.filter((e) => e.category === cat).length;
    }
    return counts;
  }, [entries]);

  const hasFilters =
    query.trim() !== "" || category !== "all" || language !== "all" || license !== "all";

  const resetFilters = () => {
    setQuery("");
    setCategory("all");
    setLanguage("all");
    setLicense("all");
    setVisibleCount(PAGE_SIZE);
  };

  return (
    <div className="space-y-8">
      <div className="rounded-2xl border bg-card p-5 shadow-sm">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setVisibleCount(PAGE_SIZE);
              }}
              placeholder="Search any FOSS app: ERPNext, POS, CRM, Docker, Postgres, Ollama, Blender, Keycloak..."
              className="pl-9"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter by language"
              value={language}
              onChange={(e) => {
                setLanguage(e.target.value);
                setVisibleCount(PAGE_SIZE);
              }}
              className="h-9 rounded-md border bg-background px-3 text-sm"
            >
              <option value="all">All Languages</option>
              {languages.map((lang) => (
                <option key={lang} value={lang.toLowerCase()}>
                  {lang}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by license"
              value={license}
              onChange={(e) => {
                setLicense(e.target.value);
                setVisibleCount(PAGE_SIZE);
              }}
              className="h-9 rounded-md border bg-background px-3 text-sm"
            >
              <option value="all">All Licenses</option>
              {licenses.map((lic) => (
                <option key={lic} value={lic.toLowerCase()}>
                  {lic}
                </option>
              ))}
            </select>

            <select
              aria-label="Sort projects"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as DirectorySortMode)}
              className="h-9 rounded-md border bg-background px-3 text-sm"
            >
              <option value="linked">Sort: Most Linked Fixes</option>
              <option value="name">Sort: A – Z</option>
              <option value="category">Sort: By Domain</option>
            </select>

            {hasFilters && (
              <Button variant="ghost" size="sm" onClick={resetFilters} className="gap-1.5">
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </Button>
            )}
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <Button
            size="sm"
            variant={category === "all" ? "default" : "outline"}
            onClick={() => {
              setCategory("all");
              setVisibleCount(PAGE_SIZE);
            }}
          >
            All Domains ({categoryCounts.all})
          </Button>
          {DIRECTORY_CATEGORIES.map((cat) => (
            <Button
              key={cat}
              size="sm"
              variant={category === cat ? "default" : "outline"}
              onClick={() => {
                setCategory(cat);
                setVisibleCount(PAGE_SIZE);
              }}
            >
              {cat} ({categoryCounts[cat] || 0})
            </Button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
        <span>
          Showing <strong className="text-foreground">{visibleEntries.length}</strong> of{" "}
          <strong className="text-foreground">{filtered.length}</strong> matching FOSS projects (
          {entries.length} total across {DIRECTORY_CATEGORIES.length} domains)
        </span>
        <Link href="/search" className="font-medium text-primary underline-offset-4 hover:underline">
          Search across all guides &amp; solutions →
        </Link>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border bg-muted/30 p-10 text-center">
          <p className="mb-3 text-base font-medium">No matching open-source projects found.</p>
          <Button variant="outline" size="sm" onClick={resetFilters}>
            Clear filters
          </Button>
        </div>
      ) : (
        <>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {visibleEntries.map((entry) => {
              const linkedCount = linkedCounts[entry.slug] || 0;
              return (
                <div
                  key={entry.slug}
                  className="group flex flex-col overflow-hidden rounded-2xl border bg-card transition-all hover:border-primary/60 hover:shadow-md"
                >
                  <Link href={`/directory/${entry.slug}`} className="block overflow-hidden bg-muted">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={entry.screenshotUrl}
                      alt={`${entry.name} GitHub preview`}
                      loading="lazy"
                      onError={(e) => {
                        e.currentTarget.src = "/images/article-placeholder.svg";
                      }}
                      className="aspect-[1200/630] w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                    />
                  </Link>

                  <div className="flex flex-1 flex-col p-5">
                    <div className="mb-2 flex flex-wrap items-center gap-1.5">
                      <Badge>{entry.category}</Badge>
                      <Badge variant="outline">{entry.license}</Badge>
                      <Badge variant="secondary">{entry.language}</Badge>
                    </div>

                    <Link href={`/directory/${entry.slug}`} className="mb-1">
                      <h2 className="text-xl font-bold transition-colors group-hover:text-primary">
                        {entry.name}
                      </h2>
                    </Link>

                    <p className="mb-2 text-sm text-muted-foreground">{entry.tagline}</p>
                    <p
                      className="ogh-urdu mb-4 text-sm text-foreground/85"
                      dir="rtl"
                      lang="ur"
                    >
                      {entry.taglineUr}
                    </p>

                    <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t pt-3 text-xs">
                      <Link
                        href={`/directory/${entry.slug}`}
                        className="inline-flex items-center gap-1.5 font-medium text-primary hover:underline"
                      >
                        <BookOpen className="h-3.5 w-3.5" />
                        {linkedCount > 0
                          ? `${linkedCount} linked fix${linkedCount === 1 ? "" : "es"}`
                          : "Specs & setup"}
                      </Link>

                      <div className="flex items-center gap-3">
                        <a
                          href={entry.githubUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground"
                        >
                          <GitBranch className="h-3.5 w-3.5" />
                          GitHub
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {remaining > 0 && (
            <div className="flex justify-center pt-2">
              <Button
                variant="outline"
                size="lg"
                onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
              >
                Show more projects ({remaining} remaining)
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
