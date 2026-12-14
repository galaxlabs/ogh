import Link from "next/link";
import type { Article } from "@/lib/data";

// Headline ticker for magazine/financial hubs. The track is rendered twice and
// translated -50% so the marquee loops seamlessly; it pauses on hover/focus.
export function HeadlineTicker({
  items,
  label,
  accent,
}: {
  items: Article[];
  label: string;
  accent: string;
}) {
  if (items.length === 0) return null;
  const loop = items.length < 4 ? [...items, ...items, ...items, ...items] : items;

  return (
    <section
      className={`overflow-hidden border-b bg-slate-950 py-2 text-sm text-slate-100 dark:border-slate-800 ${accent}`}
    >
      <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 sm:px-6 lg:px-8">
        <span className="shrink-0 rounded bg-red-600 px-2 py-0.5 text-xs font-bold uppercase tracking-wider text-white">
          {label}
        </span>
        <div className="group relative flex-1 overflow-hidden" tabIndex={0}>
          <div className="flex w-max [animation:ogh-marquee_45s_linear_infinite] group-hover:[animation-play-state:paused] focus-visible:[animation-play-state:paused]">
            {[0, 1].map((copy) => (
              <div key={copy} className="flex gap-8 pr-8" aria-hidden={copy === 1 ? "true" : undefined}>
                {loop.map((article) => (
                  <Link
                    key={`${copy}-${article.slug}`}
                    href={`/articles/${article.slug}`}
                    className="whitespace-nowrap transition-colors hover:text-amber-300"
                  >
                    <span className="mr-2 text-slate-500">{article.category}</span>
                    {article.title}
                  </Link>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
