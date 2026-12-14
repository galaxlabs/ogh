export const SUPPORTED_UI_LANGUAGES = ["en", "ur", "ar", "hi", "es"] as const;
export type SupportedUiLanguage = (typeof SUPPORTED_UI_LANGUAGES)[number];

export const NATIVE_LANGUAGE_LABELS: Record<string, string> = {
  en: "English",
  english: "English",
  ur: "اردو",
  urdu: "اردو",
  ar: "العربية",
  arabic: "العربية",
  hi: "हिन्दी",
  hindi: "हिन्दी",
  es: "Español",
  spanish: "Español",
  fr: "Français",
  french: "Français",
  de: "Deutsch",
  german: "Deutsch",
  tr: "Türkçe",
  turkish: "Türkçe",
  id: "Bahasa Indonesia",
  indonesian: "Bahasa Indonesia",
  fa: "فارسی",
  persian: "فارسی",
  pt: "Português",
  portuguese: "Português",
};

export function nativeLanguageLabel(lang?: string | null): string {
  const key = String(lang || "").trim().toLowerCase();
  if (!key) return "English";
  if (NATIVE_LANGUAGE_LABELS[key]) return NATIVE_LANGUAGE_LABELS[key];
  const prefix = key.split(/[-_]/)[0];
  return NATIVE_LANGUAGE_LABELS[prefix] || String(lang).trim();
}

export function detectPreferredLanguage(navigatorLang?: string | null): SupportedUiLanguage {
  const prefix = String(navigatorLang || "")
    .trim()
    .toLowerCase()
    .split(/[-_]/)[0];
  if (prefix === "ur" || prefix === "ar" || prefix === "hi" || prefix === "es") {
    return prefix;
  }
  return "en";
}

export function cleanHeadingText(raw = ""): string {
  return String(raw || "")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/[*_`~]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function unicodeHeadingId(text: string, index: number): string {
  const normalized = cleanHeadingText(text)
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
  return normalized || `section-${index}`;
}

export function createHeadingSlugger() {
  const seen = new Map<string, number>();
  return (text: string, index: number): string => {
    const base = unicodeHeadingId(text, index);
    const count = seen.get(base) || 0;
    seen.set(base, count + 1);
    return count === 0 ? base : `${base}-${count}`;
  };
}

export interface TocItem {
  id: string;
  text: string;
  level: 2 | 3;
}

export function normalizeStructuredContent(content = ""): string {
  return String(content || "")
    .replace(/\r\n/g, "\n")
    .replace(/(^|\n)\s*##\s*(?=\n)/g, "$1")
    .replace(
      /([.!?])\s+(TL;DR|What happened|What this AI update says|Steps to know|Risk to know|Project snapshot|Software snapshot|Research goal|Context to understand|How it works|Key points|Key findings|Why it matters|Why it matters for builders|Why it matters for safety|Why it matters for the community|Limits and caution|Continue exploring|Download section|Free tools and downloads|Sources and further reading|یہ ٹیوٹوریل کس بارے میں ہے|مرحلہ وار رہنمائی|اہم نکات|یہ کیوں اہم ہے|ڈاؤن لوڈ سیکشن|ماخذ اور مزید مطالعہ)\s*:?\s*/gi,
      "$1\n\n## $2\n"
    )
    .replace(
      /##\s*\n+\s*(TL;DR|What happened|What this AI update says|Steps to know|Risk to know|Project snapshot|Software snapshot|Research goal|Context to understand|How it works|Key points|Key findings|Why it matters|Why it matters for builders|Why it matters for safety|Why it matters for the community|Limits and caution|Continue exploring|Download section|Free tools and downloads|Sources and further reading|یہ ٹیوٹوریل کس بارے میں ہے|مرحلہ وار رہنمائی|اہم نکات|یہ کیوں اہم ہے|ڈاؤن لوڈ سیکشن|ماخذ اور مزید مطالعہ)\b/gi,
      "## $1"
    )
    .replace(/(^|\n)\s*(TL;DR)\s*:?\s*(?!\n)/gi, "$1## TL;DR\n")
    .replace(
      /(^|\n)\s*(What happened|What this AI update says|Steps to know|Risk to know|Project snapshot|Software snapshot|Research goal|Context to understand|How it works|یہ ٹیوٹوریل کس بارے میں ہے|مرحلہ وار رہنمائی)\s*:?\s*(?!\n)/gi,
      "$1## $2\n"
    )
    .replace(/(^|\n)\s*(Key points|Key findings|اہم نکات)\s*[-:]?\s*/gi, "$1## $2\n- ")
    .replace(
      /(^|\n)\s*(Why it matters|Why it matters for builders|Why it matters for safety|Why it matters for the community|Limits and caution|یہ کیوں اہم ہے)\s*:?\s*(?!\n)/gi,
      "$1## $2\n"
    )
    .replace(/(^|\n)\s*(Continue exploring|ڈاؤن لوڈ سیکشن|Download section)\s*:?\s*(?!\n)/gi, "$1## $2\n")
    .replace(/(^|\n)\s*(Free tools and downloads)\s*[-:]?\s*/gi, "$1## Free tools and downloads\n- ")
    .replace(/(^|\n)\s*(Sources and further reading|ماخذ اور مزید مطالعہ)\s*[-:]?\s*/gi, "$1## $2\n- ")
    .replace(/\s+- \[/g, "\n- [")
    .replace(/\s+- Source report:/g, "\n- Source report:")
    .replace(/\n-\s*-\s+/g, "\n- ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function extractTableOfContents(content: string): TocItem[] {
  const lines = normalizeStructuredContent(content).split("\n");
  const toc: TocItem[] = [];
  const nextId = createHeadingSlugger();
  let inCodeBlock = false;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (line.startsWith("```")) {
      inCodeBlock = !inCodeBlock;
      continue;
    }
    if (inCodeBlock) continue;

    const match = line.match(/^(#{2,3})\s+(.+)$/);
    if (!match) continue;
    const level = match[1].length as 2 | 3;
    const text = cleanHeadingText(match[2]);
    if (!text) continue;
    const id = nextId(text, toc.length + 1);
    toc.push({ id, text, level });
  }

  return toc;
}

export type CalloutKind = "quick-answer" | "tip" | "warning" | "note" | "output" | "quote";

export interface CalloutClassification {
  kind: CalloutKind;
  label?: string;
  body: string;
}

const CALLOUT_RULES: { kind: Exclude<CalloutKind, "quote">; pattern: RegExp }[] = [
  {
    kind: "quick-answer",
    pattern:
      /^(?:quick\s*answer|tl;dr|خلاصہ|فوری\s*جواب|الملخص\s*السريع|ملخص\s*سريع|त्वरित\s*उत्तर|resumen\s*rápido|resumen)/i,
  },
  {
    kind: "output",
    pattern:
      /^(?:expected\s*output|sample\s*output|output|متوقع\s*نتیجہ|النتيجة\s*المتوقعة|अपेक्षित\s*आउटपुट|resultado\s*esperado)/i,
  },
  {
    kind: "warning",
    pattern:
      /^(?:warning|caution|important|احتیاط|انتباہ|خبردار|تحذير|تنبيه|चेतावनी|सावधानी|advertencia|precaución)/i,
  },
  {
    kind: "tip",
    pattern: /^(?:pro\s*tip|tip|مشورہ|اہم\s*مشورہ|نصيحة|सुझाव|consejo|truco)/i,
  },
  {
    kind: "note",
    pattern: /^(?:note|وضاحت|نوٹ|ملاحظة|نोट|ध्यान\s*दें|nota)/i,
  },
];

export function classifyCallout(text: string): CalloutClassification {
  const trimmed = String(text || "").trim();
  if (!trimmed) return { kind: "quote", body: "" };

  // Match bold "**Label:** body" or plain "Label: body" (using [\s\S]* for broad TS target compatibility)
  const prefixMatch = trimmed.match(/^(?:\*\*([^*:]{2,40}?):?\*\*|([^:\n]{2,35}?)):(?:\s+|\s*\*\*)\s*([\s\S]*)$/)
    || trimmed.match(/^\*\*([^*]{2,40}?)\*\*:\s*([\s\S]*)$/);

  if (prefixMatch) {
    const rawLabel = (prefixMatch[1] || prefixMatch[2] || "").replace(/[*_`]/g, "").trim();
    const rest = (prefixMatch[3] ?? prefixMatch[2] ?? "").replace(/^\*\*\s*/, "").trim();
    for (const rule of CALLOUT_RULES) {
      if (rule.pattern.test(rawLabel)) {
        return {
          kind: rule.kind,
          label: rawLabel,
          body: rest || trimmed,
        };
      }
    }
  }

  return { kind: "quote", body: trimmed };
}

export interface ParsedTable {
  headers: string[];
  rows: string[][];
}

function splitTableRow(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((cell) => cell.trim());
}

const TABLE_SEPARATOR_RE = /^\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)+\|?$/;

export function parseMarkdownTable(lines: string[]): ParsedTable | null {
  if (!Array.isArray(lines) || lines.length < 2) return null;
  const headerLine = lines[0]?.trim() || "";
  const sepLine = lines[1]?.trim() || "";
  if (!headerLine.includes("|") || !TABLE_SEPARATOR_RE.test(sepLine)) {
    return null;
  }

  const headers = splitTableRow(headerLine);
  if (headers.length < 2) return null;

  const rows = lines
    .slice(2)
    .map((line) => line.trim())
    .filter((line) => line.includes("|"))
    .map((line) => {
      const cells = splitTableRow(line);
      while (cells.length < headers.length) cells.push("");
      return cells.slice(0, headers.length);
    });

  return { headers, rows };
}

export function splitDenseParagraph(text: string, maxChars = 440): string[] {
  const clean = String(text || "").replace(/\s+/g, " ").trim();
  if (!clean) return [];
  if (clean.length <= maxChars) return [clean];

  const sentences = clean.split(/(?<=[.!?۔؟।])\s+/u).filter(Boolean);
  if (sentences.length <= 1) return [clean];

  const chunks: string[] = [];
  let current = "";

  for (const sentence of sentences) {
    if (!current) {
      current = sentence;
      continue;
    }
    if (current.length + 1 + sentence.length <= maxChars) {
      current = `${current} ${sentence}`;
    } else {
      chunks.push(current);
      current = sentence;
    }
  }

  if (current) chunks.push(current);
  return chunks.length > 0 ? chunks : [clean];
}
