import assert from "node:assert/strict";
import test from "node:test";
import {
  classifyCallout,
  detectPreferredLanguage,
  extractTableOfContents,
  nativeLanguageLabel,
  parseMarkdownTable,
  splitDenseParagraph,
  unicodeHeadingId,
} from "./article-format.ts";

test("detectPreferredLanguage and nativeLanguageLabel cover all 5 supported languages", () => {
  assert.equal(detectPreferredLanguage("ur-PK"), "ur");
  assert.equal(detectPreferredLanguage("ar-SA"), "ar");
  assert.equal(detectPreferredLanguage("hi-IN"), "hi");
  assert.equal(detectPreferredLanguage("es-MX"), "es");
  assert.equal(detectPreferredLanguage("fr-FR"), "en");
  assert.equal(detectPreferredLanguage(undefined), "en");

  assert.equal(nativeLanguageLabel("English"), "English");
  assert.equal(nativeLanguageLabel("urdu"), "اردو");
  assert.equal(nativeLanguageLabel("ar"), "العربية");
  assert.equal(nativeLanguageLabel("hi"), "हिन्दी");
  assert.equal(nativeLanguageLabel("Spanish"), "Español");
});

test("extractTableOfContents extracts H2/H3 Unicode headings and skips code blocks", () => {
  const md = [
    "## Quick Start",
    "",
    "```bash",
    "# comment inside code block should not become a heading",
    "## Fake Heading",
    "```",
    "",
    "## مرحلہ وار رہنمائی",
    "### 1. Docker سروس چیک کریں",
    "### 1. Docker سروس چیک کریں",
    "## ت्वरित समाधान",
  ].join("\n");

  const toc = extractTableOfContents(md);
  assert.equal(toc.length, 5);
  assert.deepEqual(
    toc.map((item) => item.level),
    [2, 2, 3, 3, 2]
  );
  assert.ok(!toc.some((item) => item.text.includes("Fake Heading")));
  assert.equal(toc[0].id, "quick-start");
  assert.ok(toc[1].id.includes("مرحلہ-وار-رہنمائی"));
  assert.notEqual(toc[2].id, toc[3].id);
  assert.equal(unicodeHeadingId("!!!", 4), "section-4");
});

test("classifyCallout detects multilingual Quick Answer, Warning, Tip, Note, and Output", () => {
  const qa = classifyCallout("**Quick answer:** Restart PgBouncer after raising max_client_conn.");
  assert.equal(qa.kind, "quick-answer");
  assert.match(qa.body, /Restart PgBouncer/);

  const urQa = classifyCallout("**خلاصہ:** سرور پر میموری لیک بند کریں۔");
  assert.equal(urQa.kind, "quick-answer");

  const warn = classifyCallout("**Warning:** Never expose port 5432 to the public internet.");
  assert.equal(warn.kind, "warning");

  const tip = classifyCallout("**مشورہ:** پہلے بیک اپ ضرور لیں۔");
  assert.equal(tip.kind, "tip");

  const output = classifyCallout("**Expected Output:** HTTP/1.1 200 OK");
  assert.equal(output.kind, "output");

  const quote = classifyCallout("Plain editorial quote without label.");
  assert.equal(quote.kind, "quote");
});

test("parseMarkdownTable parses valid GFM tables and rejects malformed lines", () => {
  const table = parseMarkdownTable([
    "| Error Code | Root Cause | Fix |",
    "| --- | --- | --- |",
    "| 502 Bad Gateway | Upstream down | `systemctl restart app` |",
    "| 403 Forbidden | Rate limit | Add API token |",
  ]);
  assert.ok(table);
  assert.deepEqual(table.headers, ["Error Code", "Root Cause", "Fix"]);
  assert.equal(table.rows.length, 2);
  assert.equal(table.rows[0][0], "502 Bad Gateway");

  assert.equal(parseMarkdownTable(["Just a line", "No separator"]), null);
});

test("splitDenseParagraph splits long wall-of-text paragraphs at sentence boundaries", () => {
  const sentence = "This is a verified configuration step that keeps PostgreSQL stable in production.";
  const longText = `${sentence} `.repeat(8).trim();
  const chunks = splitDenseParagraph(longText, 220);
  assert.ok(chunks.length >= 3);
  assert.ok(chunks.every((c) => c.length <= 260));

  const shortText = "Short one-line explanation.";
  assert.deepEqual(splitDenseParagraph(shortText, 220), [shortText]);
});
