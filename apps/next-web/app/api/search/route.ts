import { NextRequest, NextResponse } from "next/server";
import { searchCombined } from "@/lib/search-client";

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const q = params.get("q")?.trim();
  if (!q) {
    return NextResponse.json({
      query: "",
      source: "local",
      results: [],
      counts: { total: 0, articles: 0, software: 0 },
    });
  }

  const rawType = (params.get("type") || "all").trim().toLowerCase();
  const type =
    rawType === "articles" || rawType === "software" ? rawType : "all";
  const category = params.get("category")?.trim() || undefined;
  const language = params.get("language")?.trim() || "all";

  const { source, results, counts } = await searchCombined(q, {
    type,
    category,
    language,
  });

  return NextResponse.json({
    query: q,
    source,
    results,
    counts,
  });
}
