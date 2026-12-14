import { Fragment, type ReactNode } from "react";
import Link from "next/link";
import { AlertTriangle, CheckCircle2, Info, Lightbulb, Sparkles } from "lucide-react";
import { CodeBlock } from "@/components/code-block";
import {
  classifyCallout,
  createHeadingSlugger,
  normalizeStructuredContent,
  parseMarkdownTable,
  splitDenseParagraph,
  type CalloutKind,
} from "@/lib/article-format";

function renderStyledSegment(segment = "", keyPrefix = "segment") {
  return String(segment || "")
    .split(/(`[^`]+`|\*\*[^*]+\*\*|==[^=]+==)/g)
    .filter(Boolean)
    .map((part, index) => {
      if (part.startsWith("**") && part.endsWith("**")) {
        return <strong key={`${keyPrefix}-bold-${index}`}>{part.slice(2, -2)}</strong>;
      }
      if (part.startsWith("==") && part.endsWith("==")) {
        return <mark key={`${keyPrefix}-mark-${index}`}>{part.slice(2, -2)}</mark>;
      }
      if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
        return (
          <code
            key={`${keyPrefix}-code-${index}`}
            dir="ltr"
            className="mx-0.5 inline-block rounded bg-muted px-1.5 py-0.5 font-mono text-[0.85em] text-foreground"
          >
            {part.slice(1, -1)}
          </code>
        );
      }
      return <Fragment key={`${keyPrefix}-text-${index}`}>{part}</Fragment>;
    });
}

function renderInlineContent(text = ""): ReactNode[] {
  const value = String(text || "");
  const regex =
    /\[([^\]]+)\]\((https?:\/\/[^\s)]+|\/[^\s)]+)\)|(https?:\/\/[^\s]+)|((?:www\.)?[a-z0-9.-]+\.[a-z]{2,}(?:\/[^\s]*)?)|(\/articles\?[^\s]+)/gi;
  const nodes: ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(value)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(...renderStyledSegment(value.slice(lastIndex, match.index), `text-${match.index}`));
    }

    const rawHref = match[2] || match[3] || match[4] || match[5] || "";
    const href =
      rawHref.startsWith("http") || rawHref.startsWith("/") ? rawHref : `https://${rawHref}`;
    const label = match[1] || rawHref.replace(/^https?:\/\/(www\.)?/, "");

    if (href.startsWith("/")) {
      nodes.push(
        <Link
          key={`${href}-${match.index}`}
          href={href}
          className="font-medium text-primary hover:underline"
        >
          {label}
        </Link>
      );
    } else {
      nodes.push(
        <a
          key={`${href}-${match.index}`}
          href={href}
          target="_blank"
          rel="noreferrer"
          className="break-all font-medium text-primary hover:underline"
        >
          {label}
        </a>
      );
    }

    lastIndex = regex.lastIndex;
  }

  if (lastIndex < value.length) {
    nodes.push(...renderStyledSegment(value.slice(lastIndex), `tail-${lastIndex}`));
  }

  return nodes;
}

export function stripRepeatedTitleFromContent(content = "", title = "") {
  const normalizedTitle = String(title || "").replace(/\s+/g, " ").trim().toLowerCase();
  if (!normalizedTitle) {
    return String(content || "");
  }

  const cleanedLines: string[] = [];
  let removedTitle = false;

  String(content || "")
    .replace(/\r\n/g, "\n")
    .split("\n")
    .forEach((line) => {
      const normalizedLine = String(line || "")
        .replace(/^#+\s*/, "")
        .replace(/\*\*/g, "")
        .replace(/\s+/g, " ")
        .trim()
        .toLowerCase();

      if (!removedTitle && normalizedLine === normalizedTitle) {
        removedTitle = true;
        return;
      }

      cleanedLines.push(line);
    });

  return cleanedLines.join("\n").replace(/^\s+/, "");
}

const CALLOUT_STYLES: Record<
  Exclude<CalloutKind, "quote">,
  { wrapper: string; badge: string; Icon: typeof Info }
> = {
  "quick-answer": {
    wrapper: "border-emerald-500/35 bg-emerald-500/5",
    badge: "text-emerald-700 dark:text-emerald-300",
    Icon: Sparkles,
  },
  tip: {
    wrapper: "border-sky-500/35 bg-sky-500/5",
    badge: "text-sky-700 dark:text-sky-300",
    Icon: Lightbulb,
  },
  warning: {
    wrapper: "border-amber-500/40 bg-amber-500/10",
    badge: "text-amber-800 dark:text-amber-300",
    Icon: AlertTriangle,
  },
  output: {
    wrapper: "border-teal-500/35 bg-teal-500/5",
    badge: "text-teal-700 dark:text-teal-300",
    Icon: CheckCircle2,
  },
  note: {
    wrapper: "border-slate-400/40 bg-muted/40",
    badge: "text-foreground",
    Icon: Info,
  },
};

export function renderArticleBody(
  content = "",
  labels: { copy?: string; copied?: string } = {}
): ReactNode[] {
  const lines = normalizeStructuredContent(content).split("\n");
  const elements: ReactNode[] = [];
  const nextHeadingId = createHeadingSlugger();
  let headingCounter = 0;

  let paragraphLines: string[] = [];
  let listType: "ul" | "ol" | null = null;
  let listItems: string[] = [];
  let quoteLines: string[] = [];
  let tableLines: string[] = [];
  let codeLines: string[] = [];
  let codeLanguage = "";
  let inCodeBlock = false;

  const flushParagraph = () => {
    if (!paragraphLines.length) return;
    const text = paragraphLines.join(" ").trim();
    if (text) {
      for (const chunk of splitDenseParagraph(text)) {
        elements.push(
          <p key={`p-${elements.length}`} className="mb-4 leading-8 text-foreground/90">
            {renderInlineContent(chunk)}
          </p>
        );
      }
    }
    paragraphLines = [];
  };

  const flushList = () => {
    if (!listItems.length) return;
    const Tag = listType === "ol" ? "ol" : "ul";
    const className =
      listType === "ol"
        ? "mb-5 ms-6 list-decimal space-y-2 leading-7"
        : "mb-5 ms-6 list-disc space-y-2 leading-7";

    elements.push(
      <Tag key={`list-${elements.length}`} className={className}>
        {listItems.map((item, index) => (
          <li key={`item-${index}`}>{renderInlineContent(item)}</li>
        ))}
      </Tag>
    );

    listItems = [];
    listType = null;
  };

  const flushQuote = () => {
    if (!quoteLines.length) return;
    const text = quoteLines.join(" ").trim();
    if (text) {
      const callout = classifyCallout(text);
      if (callout.kind === "quote") {
        elements.push(
          <blockquote
            key={`quote-${elements.length}`}
            className="my-5 rounded-e-xl border-s-4 border-primary/40 bg-muted/35 px-4 py-3 text-muted-foreground leading-7"
          >
            {renderInlineContent(text)}
          </blockquote>
        );
      } else {
        const style = CALLOUT_STYLES[callout.kind];
        const Icon = style.Icon;
        elements.push(
          <div
            key={`callout-${elements.length}`}
            className={`my-5 rounded-xl border p-4 shadow-xs ${style.wrapper}`}
          >
            {callout.label && (
              <div className={`mb-1.5 flex items-center gap-2 text-xs font-bold uppercase tracking-wide ${style.badge}`}>
                <Icon className="h-4 w-4 shrink-0" />
                <span>{callout.label}</span>
              </div>
            )}
            <div className="text-sm leading-7 text-foreground/90">
              {renderInlineContent(callout.body)}
            </div>
          </div>
        );
      }
    }
    quoteLines = [];
  };

  const flushTable = () => {
    if (!tableLines.length) return;
    const parsed = parseMarkdownTable(tableLines);
    if (!parsed) {
      paragraphLines.push(...tableLines);
      tableLines = [];
      flushParagraph();
      return;
    }

    elements.push(
      <div
        key={`table-${elements.length}`}
        className="my-6 overflow-x-auto rounded-xl border border-border/80 bg-card shadow-xs"
      >
        <table className="w-full border-collapse text-sm">
          <thead className="bg-muted/60">
            <tr>
              {parsed.headers.map((header, idx) => (
                <th
                  key={`th-${idx}`}
                  className="border-b border-border px-4 py-2.5 text-start font-semibold text-foreground"
                >
                  {renderInlineContent(header)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {parsed.rows.map((row, rowIdx) => (
              <tr
                key={`tr-${rowIdx}`}
                className={rowIdx % 2 === 1 ? "bg-muted/25" : "bg-background"}
              >
                {row.map((cell, cellIdx) => (
                  <td
                    key={`td-${rowIdx}-${cellIdx}`}
                    className="border-b border-border/60 px-4 py-2.5 align-top leading-6 text-foreground/90"
                  >
                    {renderInlineContent(cell)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
    tableLines = [];
  };

  const flushCode = () => {
    if (!codeLines.length && !codeLanguage) {
      inCodeBlock = false;
      return;
    }
    const code = codeLines.join("\n").replace(/\n+$/, "");
    elements.push(
      <CodeBlock
        key={`code-${elements.length}`}
        code={code}
        language={codeLanguage}
        copyLabel={labels.copy}
        copiedLabel={labels.copied}
      />
    );
    codeLines = [];
    codeLanguage = "";
    inCodeBlock = false;
  };

  lines.forEach((rawLine) => {
    const line = rawLine.trim();

    if (inCodeBlock) {
      if (line.startsWith("```")) {
        flushCode();
      } else {
        codeLines.push(rawLine.replace(/\r$/, ""));
      }
      return;
    }

    if (line.startsWith("```")) {
      flushParagraph();
      flushList();
      flushQuote();
      flushTable();
      inCodeBlock = true;
      codeLanguage = line.slice(3).trim();
      codeLines = [];
      return;
    }

    if (!line) {
      flushParagraph();
      flushList();
      flushQuote();
      flushTable();
      return;
    }

    if (/^>\s?/.test(line)) {
      flushParagraph();
      flushList();
      flushTable();
      quoteLines.push(line.replace(/^>\s?/, "").trim());
      return;
    }
    if (quoteLines.length) flushQuote();

    if (line.startsWith("|") && line.includes("|")) {
      flushParagraph();
      flushList();
      tableLines.push(line);
      return;
    }
    if (tableLines.length) flushTable();

    const headingMatch = line.match(/^(#{2,4})\s+(.*)$/);
    if (headingMatch) {
      flushParagraph();
      flushList();
      const level = headingMatch[1].length;
      const text = headingMatch[2].trim();
      const stepMatch = level === 3 ? text.match(/^(\d+)\.\s+(.+)$/) : null;

      let headingId: string | undefined;
      if (level === 2 || level === 3) {
        headingCounter += 1;
        headingId = nextHeadingId(text, headingCounter);
      }

      if (stepMatch) {
        elements.push(
          <h3
            key={`h-${elements.length}`}
            id={headingId}
            className="mt-8 mb-3 flex items-center gap-3 text-xl font-bold tracking-tight"
          >
            <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
              {stepMatch[1]}
            </span>
            <span>{renderInlineContent(stepMatch[2])}</span>
          </h3>
        );
        return;
      }

      const headingClass =
        level === 2
          ? "mt-10 mb-4 border-b border-border/70 pb-2 text-2xl font-bold tracking-tight text-foreground"
          : level === 3
            ? "mt-7 mb-3 text-xl font-semibold text-foreground"
            : "mt-5 mb-2 text-lg font-semibold text-foreground";
      const HeadingTag = level === 2 ? "h2" : level === 3 ? "h3" : "h4";
      elements.push(
        <HeadingTag key={`h-${elements.length}`} id={headingId} className={headingClass}>
          {renderInlineContent(text)}
        </HeadingTag>
      );
      return;
    }

    if (/^[-*]\s+/.test(line)) {
      flushParagraph();
      if (listType && listType !== "ul") {
        flushList();
      }
      listType = "ul";
      listItems.push(line.replace(/^[-*]\s+/, "").trim());
      return;
    }

    if (/^\d+\.\s+/.test(line)) {
      flushParagraph();
      if (listType && listType !== "ol") {
        flushList();
      }
      listType = "ol";
      listItems.push(line.replace(/^\d+\.\s+/, "").trim());
      return;
    }

    if (listItems.length) {
      flushList();
    }

    paragraphLines.push(line);
  });

  flushParagraph();
  flushList();
  flushQuote();
  flushTable();
  if (inCodeBlock) {
    flushCode();
  }

  return elements;
}

export function articleLanguageMeta(language?: string) {
  const value = (language || "").trim().toLowerCase();
  if (!value) {
    return { isUrdu: false, isArabic: false, direction: "ltr" as const, className: "", lang: "" };
  }
  if (value === "ur" || value === "urdu" || value === "ur-pk") {
    return { isUrdu: true, isArabic: false, direction: "rtl" as const, className: "ogh-urdu", lang: "ur" };
  }
  if (value === "ar" || value === "arabic" || value === "ar-sa" || value === "ar-eg") {
    return { isUrdu: false, isArabic: true, direction: "rtl" as const, className: "ogh-arabic", lang: "ar" };
  }
  if (value === "fa" || value === "persian") {
    return { isUrdu: false, isArabic: false, direction: "rtl" as const, className: "ogh-arabic", lang: "fa" };
  }
  if (value === "hi" || value === "hindi" || value === "hi-in") {
    return { isUrdu: false, isArabic: false, direction: "ltr" as const, className: "", lang: "hi" };
  }
  if (value === "es" || value === "spanish" || value === "es-es" || value === "es-mx") {
    return { isUrdu: false, isArabic: false, direction: "ltr" as const, className: "", lang: "es" };
  }
  if (value === "en" || value === "english") {
    return { isUrdu: false, isArabic: false, direction: "ltr" as const, className: "", lang: "en" };
  }
  return { isUrdu: false, isArabic: false, direction: "ltr" as const, className: "", lang: value };
}

export function MarkdownArticle({
  content,
  title,
  language,
  copyLabels,
}: {
  content: string;
  title?: string;
  language?: string;
  copyLabels?: { copy?: string; copied?: string };
}) {
  const cleaned = title ? stripRepeatedTitleFromContent(content, title) : content;
  const meta = articleLanguageMeta(language);
  const scriptClass = meta.className;
  return (
    <div
      className={`prose-article${scriptClass ? ` ${scriptClass}` : ""}`}
      dir={meta.direction}
      lang={meta.lang || undefined}
    >
      {renderArticleBody(cleaned, copyLabels)}
    </div>
  );
}
