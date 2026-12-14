"use client";

import Link from "next/link";
import { useState, useEffect, useRef } from "react";
import { useSearchParams } from "next/navigation";
import { ArticleCard } from "@/components/article-card";
import { SearchBar } from "@/components/search-bar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { SearchResult } from "@/lib/search-client";

const QUICK_TOPICS = [
  "ERPNext",
  "POS",
  "Odoo",
  "Docker",
  "Nextcloud",
  "PostgreSQL",
  "Ollama",
  "Blender",
  "Keycloak",
  "n8n",
];

export function SearchResults() {
  const searchParams = useSearchParams();

  const initialQuery = searchParams.get("q") || "";
  const [query, setQuery] = useState(initialQuery);
  const [typeFilter, setTypeFilter] = useState<"all" | "articles" | "software">("all");
  const [languageFilter, setLanguageFilter] = useState<"all" | "en" | "ur">("all");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [counts, setCounts] = useState({ total: 0, articles: 0, software: 0 });
  const [loading, setLoading] = useState(false);
  const [source, setSource] = useState<string>("");
  const [searched, setSearched] = useState(false);
  const scheduled = useRef(false);

  const doSearch = async (
    q: string,
    nextType: "all" | "articles" | "software" = typeFilter,
    nextLang: "all" | "en" | "ur" = languageFilter
  ) => {
    if (!q.trim()) {
      setResults([]);
      setCounts({ total: 0, articles: 0, software: 0 });
      setSearched(false);
      return;
    }
    setLoading(true);
    setSearched(true);
    try {
      const qs = new URLSearchParams({
        q: q.trim(),
        type: nextType,
        language: nextLang,
      });
      const res = await fetch(`/api/search?${qs.toString()}`);
      const data = await res.json();
      setResults(data.results || []);
      setCounts(data.counts || { total: (data.results || []).length, articles: 0, software: 0 });
      setSource(data.source || "local");
    } catch {
      setResults([]);
      setCounts({ total: 0, articles: 0, software: 0 });
      setSource("error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialQuery && !scheduled.current) {
      scheduled.current = true;
      const timer = setTimeout(() => doSearch(initialQuery, typeFilter, languageFilter), 0);
      return () => clearTimeout(timer);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSearch = (q: string) => {
    setQuery(q);
    doSearch(q, typeFilter, languageFilter);
  };

  const handleTypeChange = (nextType: "all" | "articles" | "software") => {
    setTypeFilter(nextType);
    if (query.trim()) doSearch(query, nextType, languageFilter);
  };

  const handleLangChange = (nextLang: "all" | "en" | "ur") => {
    setLanguageFilter(nextLang);
    if (query.trim()) doSearch(query, typeFilter, nextLang);
  };

  return (
    <div className="space-y-6">
      <div className="max-w-2xl space-y-3">
        <SearchBar
          value={query}
          onChange={setQuery}
          onSearch={handleSearch}
          placeholder="Search ERP, POS, open-source fixes, science, or Urdu/English guides..."
        />

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-muted-foreground">Popular:</span>
          {QUICK_TOPICS.map((topic) => (
            <button
              key={topic}
              type="button"
              onClick={() => handleSearch(topic)}
              className="rounded-full border bg-muted/40 px-3 py-1 text-xs font-medium transition hover:border-primary hover:bg-primary/10"
            >
              {topic}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 border-b pb-4">
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant={typeFilter === "all" ? "default" : "outline"}
            onClick={() => handleTypeChange("all")}
          >
            All{searched ? ` (${counts.total})` : ""}
          </Button>
          <Button
            size="sm"
            variant={typeFilter === "articles" ? "default" : "outline"}
            onClick={() => handleTypeChange("articles")}
          >
            Guides &amp; Fixes{searched ? ` (${counts.articles})` : ""}
          </Button>
          <Button
            size="sm"
            variant={typeFilter === "software" ? "default" : "outline"}
            onClick={() => handleTypeChange("software")}
          >
            FOSS / ERP / POS Directory{searched ? ` (${counts.software})` : ""}
          </Button>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground">Language:</span>
          {(
            [
              ["all", "All"],
              ["en", "English"],
              ["ur", "Urdu"],
            ] as const
          ).map(([code, label]) => (
            <Button
              key={code}
              size="sm"
              variant={languageFilter === code ? "secondary" : "ghost"}
              onClick={() => handleLangChange(code)}
            >
              {label}
            </Button>
          ))}
        </div>
      </div>

      {loading && (
        <div className="flex items-center justify-center py-12">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
        </div>
      )}

      {!loading && searched && (
        <>
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              {results.length === 0
                ? `No results for "${query}"`
                : `Found ${results.length} result${results.length === 1 ? "" : "s"} for "${query}"`}
            </p>
            {source === "meilisearch" && (
              <span className="text-xs text-muted-foreground">Powered by MeiliSearch</span>
            )}
          </div>

          {results.length > 0 && (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {results.map((result, index) =>
                result.kind === "software" ? (
                  <Link
                    key={`sw-${result.slug}`}
                    href={result.url || `/directory/${result.slug}`}
                    className="group flex flex-col overflow-hidden rounded-2xl border bg-card transition hover:border-primary/60 hover:shadow-md"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={result.image || "/images/article-placeholder.svg"}
                      alt={`${result.title} preview`}
                      loading="lazy"
                      className="aspect-[1200/630] w-full object-cover"
                    />
                    <div className="flex flex-1 flex-col p-5">
                      <div className="mb-2 flex flex-wrap gap-1.5">
                        <Badge>Directory Hub</Badge>
                        <Badge variant="outline">{result.category}</Badge>
                        {result.license && <Badge variant="secondary">{result.license}</Badge>}
                      </div>
                      <h3 className="mb-1 text-lg font-bold group-hover:text-primary">
                        {result.title}
                      </h3>
                      <p className="line-clamp-2 text-sm text-muted-foreground">
                        {result.excerpt}
                      </p>
                      <span className="mt-auto pt-3 text-xs font-medium text-primary">
                        View specs &amp; linked fixes →
                      </span>
                    </div>
                  </Link>
                ) : (
                  <ArticleCard
                    key={`art-${result.slug}`}
                    article={{
                      id: index + 1,
                      slug: result.slug,
                      title: result.title,
                      excerpt: result.excerpt,
                      category: result.category,
                      image: result.image,
                      language: result.language,
                      readingTime: result.readingTime || 1,
                      publishDate: result.publishDate,
                      featured: false,
                      tags: [],
                      author: { name: result.author, avatar: "", bio: "" },
                      content: result.excerpt,
                    }}
                    index={index}
                  />
                )
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
