import assert from "node:assert/strict";
import { test } from "node:test";
import {
  DIRECTORY_CATEGORIES,
  SOFTWARE_DIRECTORY,
  buildSoftwareJsonLd,
  filterDirectory,
  findDirectoryEntry,
  findLinkedArticlesForSoftware,
  findRelatedSoftwareForArticle,
  sortDirectory,
} from "./directory.ts";

test("SOFTWARE_DIRECTORY covers all 12 FOSS industry domains with 48+ entries and GitHub previews", () => {
  assert.equal(DIRECTORY_CATEGORIES.length, 12);
  assert.ok(SOFTWARE_DIRECTORY.length >= 48);

  const categoriesSeen = new Set(SOFTWARE_DIRECTORY.map((item) => item.category));
  for (const category of DIRECTORY_CATEGORIES) {
    assert.ok(categoriesSeen.has(category), `missing category ${category}`);
  }
  for (const item of SOFTWARE_DIRECTORY) {
    assert.ok(
      item.screenshotUrl.startsWith("https://opengraph.githubassets.com/1/"),
      `unexpected screenshotUrl for ${item.slug}`
    );
    assert.ok(item.taglineUr.trim().length > 0, `missing Urdu tagline for ${item.slug}`);
  }
});

test("filterDirectory and sortDirectory work across domains, languages, and licenses", () => {
  const erps = filterDirectory(SOFTWARE_DIRECTORY, { category: "ERP & Accounting" });
  assert.ok(erps.length >= 4);
  assert.ok(erps.every((item) => item.category === "ERP & Accounting"));

  const posMatches = filterDirectory(SOFTWARE_DIRECTORY, { query: "pos" });
  assert.ok(posMatches.some((item) => item.slug === "pos-awesome"));
  assert.ok(posMatches.some((item) => item.slug === "opensourcepos"));

  const mitPython = filterDirectory(SOFTWARE_DIRECTORY, {
    language: "python",
    license: "mit",
  });
  assert.ok(mitPython.some((item) => item.slug === "frappe"));
  assert.ok(mitPython.some((item) => item.slug === "fastapi"));

  const sortedByLinked = sortDirectory(erps, "linked", { dolibarr: 7, erpnext: 3 });
  assert.equal(sortedByLinked[0].slug, "dolibarr");
  assert.equal(sortedByLinked[1].slug, "erpnext");

  const sortedAlpha = sortDirectory(erps, "name");
  assert.equal(sortedAlpha[0].slug, "akaunting");
});

test("bidirectional linking matches software <-> articles accurately", () => {
  const erpnext = findDirectoryEntry("erpnext");
  assert.ok(erpnext);

  const sampleArticles = [
    {
      slug: "fix-erpnext-bench-migrate",
      title: "How to Fix ERPNext Bench Migrate Timeout",
      excerpt: "Resolve Frappe bench database lock issues.",
      topic: "open-source",
      tags: ["erpnext"],
    },
    {
      slug: "n8n-ai-workflow-guide",
      title: "Building AI Agents with n8n and MCP",
      excerpt: "Automate webhooks locally.",
      topic: "ai-agents",
      tags: ["n8n"],
    },
  ];

  const linked = findLinkedArticlesForSoftware(erpnext, sampleArticles);
  assert.deepEqual(
    linked.map((a) => a.slug),
    ["fix-erpnext-bench-migrate"]
  );

  const reverse = findRelatedSoftwareForArticle(sampleArticles[0]);
  assert.ok(reverse.some((sw) => sw.slug === "erpnext"));
  assert.ok(reverse.some((sw) => sw.slug === "frappe"));
});

test("buildSoftwareJsonLd emits SoftwareApplication and BreadcrumbList", () => {
  const erpnext = findDirectoryEntry("erpnext");
  assert.ok(erpnext);
  const nodes = buildSoftwareJsonLd(erpnext, "https://foss.openguidehub.org");
  assert.equal(nodes.length, 2);
  assert.equal(nodes[0]["@type"], "SoftwareApplication");
  assert.equal(nodes[0]["url"], "https://foss.openguidehub.org/directory/erpnext");
  assert.equal(nodes[0]["screenshot"], "https://opengraph.githubassets.com/1/frappe/erpnext");
  assert.equal(nodes[1]["@type"], "BreadcrumbList");
});

test("topic words alone never link an unrelated article (netdata had 37 unrelated AI guides)", () => {
  const netdata = findDirectoryEntry("netdata");
  assert.ok(netdata);
  assert.ok(netdata.matchKeywords.includes("ai"), "fixture: netdata carries the generic 'ai' topic");
  const articles = [
    { slug: "openviking", title: "OpenViking Guide: AI agent memory", excerpt: "An AI database", tags: ["ai"] },
    { slug: "netdata-alerts", title: "Set up Netdata alerts on Ubuntu", excerpt: "Monitoring", tags: ["devops"] },
    { slug: "repo-mention", title: "Server monitoring", excerpt: "Install netdata/netdata with Docker" },
  ];
  assert.deepEqual(
    findLinkedArticlesForSoftware(netdata, articles).map((a) => a.slug),
    ["netdata-alerts", "repo-mention"]
  );
  assert.ok(!findRelatedSoftwareForArticle(articles[0]).some((e) => e.slug === "netdata"));
});

test("README details are present for most entries", () => {
  const withOverview = SOFTWARE_DIRECTORY.filter((e) => (e.overview || "").length > 60);
  assert.ok(withOverview.length >= 70, `only ${withOverview.length} entries have an overview`);
  const netdata = findDirectoryEntry("netdata");
  assert.ok(netdata && !netdata.keyFeatures.includes("Community-maintained on GitHub"));
});
