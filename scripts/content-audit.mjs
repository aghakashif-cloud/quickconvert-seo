#!/usr/bin/env node
/**
 * Read-only Content Audit Script (GET-only, no mutations)
 *
 * Fetches ${BASE_URL}/sitemap.xml, crawls each URL with limited concurrency,
 * extracts SEO metadata, main-content word count, internal link graph,
 * last-updated dates, and cross-page duplicate boilerplate paragraphs
 * (Jaccard >= 0.80 on word sets), and writes audit.csv to the project root.
 */

import fs from "node:fs/promises";
import path from "node:path";
import { load } from "cheerio";

const RAW_BASE_URL = (
  process.env.BASE_URL || "https://www.quickconvertseo.com"
).trim();
const BASE_URL = RAW_BASE_URL.replace(/\/+$/, "");
const BASE_ORIGIN = new URL(BASE_URL).origin;
const CONCURRENCY = Math.max(
  1,
  Math.min(8, Number.parseInt(process.env.AUDIT_CONCURRENCY || "4", 10) || 4)
);
const FETCH_TIMEOUT_MS = 30_000;
const MIN_PARAGRAPH_WORDS = 8;
const JACCARD_THRESHOLD = 0.8;
const MAX_CONVERT_DUPLICATES_PER_PAGE = 5;
const OUTPUT_PATH = path.resolve(process.cwd(), "audit.csv");
const DUPLICATES_OUTPUT_PATH = path.resolve(process.cwd(), "duplicates.txt");

const USER_AGENT =
  "QuickConvertSEO-ContentAudit/1.0 (+read-only-audit; Node fetch)";

/**
 * Normalizes a same-origin URL: resolves relative paths, removes hash & query,
 * strips trailing slash. Returns null for non-same-origin or invalid URLs.
 */
function normalizeInternalUrl(rawHref, pageUrl) {
  if (!rawHref) return null;
  const trimmed = rawHref.trim();
  if (
    !trimmed ||
    trimmed.startsWith("#") ||
    /^(?:mailto|tel|javascript|data):/i.test(trimmed)
  ) {
    return null;
  }

  try {
    const resolved = new URL(trimmed, pageUrl);
    if (resolved.origin !== BASE_ORIGIN) return null;
    resolved.hash = "";
    resolved.search = "";
    return resolved.toString().replace(/\/+$/, "");
  } catch {
    return null;
  }
}

/**
 * Performs a strictly GET-only fetch with a 30-second timeout.
 */
async function fetchTextGetOnly(url) {
  const res = await fetch(url, {
    method: "GET",
    redirect: "follow",
    headers: {
      "User-Agent": USER_AGENT,
      Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    },
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });

  if (!res.ok) {
    throw new Error(`HTTP ${res.status} ${res.statusText}`);
  }
  return await res.text();
}

/**
 * Recursively searches parsed JSON-LD objects/arrays for dateModified.
 */
function findDateModifiedInJsonLd(node) {
  if (!node || typeof node !== "object") return "";
  if (Array.isArray(node)) {
    for (const item of node) {
      const found = findDateModifiedInJsonLd(item);
      if (found) return found;
    }
    return "";
  }
  if (typeof node.dateModified === "string" && node.dateModified.trim()) {
    return node.dateModified.trim();
  }
  if (Array.isArray(node["@graph"])) {
    const found = findDateModifiedInJsonLd(node["@graph"]);
    if (found) return found;
  }
  for (const val of Object.values(node)) {
    if (val && typeof val === "object") {
      const found = findDateModifiedInJsonLd(val);
      if (found) return found;
    }
  }
  return "";
}

/**
 * Extracts text from a Cheerio root while inserting spaces between block boundaries
 * so adjacent elements (e.g., </h2><p>) never concatenate words.
 */
function extractReadableText($, $root) {
  const parts = [];
  function walk(node) {
    if (!node) return;
    if (node.type === "text") {
      if (node.data) parts.push(node.data);
      return;
    }
    if (node.children && node.children.length > 0) {
      const isBlock =
        node.type === "tag" &&
        /^(?:p|div|section|article|main|h[1-6]|li|ul|ol|tr|td|th|br|hr|blockquote|pre|dt|dd|figcaption)$/i.test(
          node.name
        );
      if (isBlock) parts.push(" ");
      for (const child of node.children) {
        walk(child);
      }
      if (isBlock) parts.push(" ");
    }
  }
  $root.each((_, el) => walk(el));
  return parts.join("").replace(/\s+/g, " ").trim();
}

/**
 * Counts word tokens containing at least one letter or number (ignores pure punctuation).
 */
function countWords(text) {
  if (!text) return 0;
  const tokens = text.split(/\s+/);
  let count = 0;
  for (const token of tokens) {
    if (/[\p{L}\p{N}]/u.test(token)) {
      count++;
    }
  }
  return count;
}

/**
 * Normalizes a paragraph: lowercase, strip punctuation, collapse whitespace.
 */
function normalizeParagraph(text) {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Computes Jaccard similarity between two word Sets.
 */
function jaccardSimilarity(setA, setB) {
  const minSize = Math.min(setA.size, setB.size);
  const maxSize = Math.max(setA.size, setB.size);
  if (maxSize === 0) return 0;
  // Necessary mathematical upper bound: |A ∩ B| <= min(|A|, |B|) and |A ∪ B| >= max(|A|, |B|)
  if (minSize / maxSize < JACCARD_THRESHOLD) return 0;

  const [smaller, larger] = setA.size <= setB.size ? [setA, setB] : [setB, setA];
  let intersection = 0;
  for (const word of smaller) {
    if (larger.has(word)) intersection++;
  }
  const union = setA.size + setB.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

/**
 * Parses a single fetched HTML page according to Step C requirements.
 */
function analyzeHtmlPage(rawUrl, html) {
  const normalizedSelfUrl =
    normalizeInternalUrl(rawUrl, BASE_URL) || rawUrl.replace(/\/+$/, "");
  const $ = load(html);

  // Extract metadata & H1 before stripping script/header chrome
  const title = $("title").first().text().replace(/\s+/g, " ").trim();
  const h1 = $("h1").first().text().replace(/\s+/g, " ").trim();

  // last_updated priority 1: meta[property="article:modified_time"]
  let lastUpdated =
    $('meta[property="article:modified_time"]').first().attr("content")?.trim() ||
    "";

  // last_updated priority 2: JSON-LD dateModified
  if (!lastUpdated) {
    $('script[type="application/ld+json"]').each((_, el) => {
      if (lastUpdated) return;
      const rawJson = $(el).html();
      if (!rawJson) return;
      try {
        const parsed = JSON.parse(rawJson);
        const found = findDateModifiedInJsonLd(parsed);
        if (found) lastUpdated = found;
      } catch {
        // ignore malformed JSON-LD
      }
    });
  }

  // Extract time[datetime] & "Last updated:" text fallback before removing elements
  const fullBodyTextBeforeRemoval = $("body").text().replace(/\s+/g, " ");
  const docTimeDatetime = $("time[datetime]").first().attr("datetime")?.trim() || "";

  // Remove chrome & non-content elements strictly as specified
  $(
    'script, style, noscript, nav, header, footer, aside, [role="navigation"], [role="contentinfo"]'
  ).remove();

  // Prefer main / article as content root; fallback to body
  let $root = $("main").first();
  if ($root.length === 0 || !extractReadableText($, $root)) {
    $root = $("article").first();
  }
  if ($root.length === 0 || !extractReadableText($, $root)) {
    $root = $("body").first();
  }
  if ($root.length === 0) {
    $root = $.root();
  }

  const mainText = extractReadableText($, $root);
  const wordCount = countWords(mainText);

  // last_updated priority 3: time[datetime] (prefer inside content root, fallback to doc)
  if (!lastUpdated) {
    lastUpdated =
      $root.find("time[datetime]").first().attr("datetime")?.trim() ||
      docTimeDatetime ||
      "";
  }

  // last_updated priority 4: "Last updated: ..." text pattern
  if (!lastUpdated) {
    const matchMain = mainText.match(
      /Last updated[:\s]+([A-Za-z]+\s+\d{1,2},?\s+\d{4}|\d{4}-\d{2}-\d{2}|[A-Za-z0-9 ,-]+)/i
    );
    const matchFull =
      matchMain ||
      fullBodyTextBeforeRemoval.match(
        /Last updated[:\s]+([A-Za-z]+\s+\d{1,2},?\s+\d{4}|\d{4}-\d{2}-\d{2}|[A-Za-z0-9 ,-]+)/i
      );
    if (matchFull && matchFull[1]) {
      const candidate = matchFull[1].trim().replace(/[.,-]+$/, "").trim();
      if (candidate && !/^loading$/i.test(candidate)) {
        lastUpdated = candidate;
      }
    }
  }

  // Extract normalized paragraphs (>= 8 words) inside content root, preserving readable text
  const paragraphs = [];
  $root.find("p").each((_, el) => {
    const rawP = $(el).text();
    const readableText = rawP.replace(/\s+/g, " ").trim();
    const norm = normalizeParagraph(rawP);
    if (!norm) return;
    const words = norm.split(" ").filter(Boolean);
    if (words.length >= MIN_PARAGRAPH_WORDS) {
      paragraphs.push({
        rawText: readableText || norm,
        normalized: norm,
        wordSet: new Set(words),
      });
    }
  });

  // Extract deduplicated same-origin internal links inside content root (excluding self)
  const internalLinkSet = new Set();
  $root.find("a[href]").each((_, el) => {
    const href = $(el).attr("href");
    if (!href) return;
    const trimmed = href.trim();
    if (!trimmed.startsWith("/") && !trimmed.startsWith(BASE_URL)) {
      return;
    }
    const normalized = normalizeInternalUrl(trimmed, rawUrl);
    if (normalized && normalized !== normalizedSelfUrl) {
      internalLinkSet.add(normalized);
    }
  });

  return {
    url: rawUrl,
    normalizedUrl: normalizedSelfUrl,
    title,
    h1,
    wordCount,
    paragraphs,
    internalLinksOut: Array.from(internalLinkSet),
    lastUpdated,
    duplicateParagraphCount: 0,
    duplicateDetails: [],
    internalLinksIn: 0,
  };
}

/**
 * Runs an async worker pool with bounded concurrency.
 */
async function mapWithConcurrency(items, limit, worker) {
  const results = new Array(items.length);
  let nextIndex = 0;

  async function runWorker() {
    while (true) {
      const current = nextIndex++;
      if (current >= items.length) break;
      results[current] = await worker(items[current], current);
    }
  }

  const workers = Array.from({ length: Math.min(limit, items.length) }, () =>
    runWorker()
  );
  await Promise.all(workers);
  return results;
}

/**
 * RFC 4180 CSV field escaping.
 */
function csvEscape(value) {
  const str = String(value ?? "");
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

async function main() {
  const generatedIso = new Date().toISOString();
  const sitemapUrl = `${BASE_URL}/sitemap.xml`;
  console.log(`[audit:content] Fetching sitemap: ${sitemapUrl}`);

  const sitemapXml = await fetchTextGetOnly(sitemapUrl);
  const $xml = load(sitemapXml, { xmlMode: true });
  const rawUrls = $xml("loc")
    .map((_, el) => $xml(el).text().trim())
    .get()
    .filter(Boolean);

  // Deduplicate sitemap URLs while preserving order
  const seenSitemap = new Set();
  const urls = [];
  for (const u of rawUrls) {
    // If BASE_URL was overridden to another host (e.g. localhost), map sitemap paths to BASE_URL
    let targetUrl = u;
    try {
      const parsed = new URL(u);
      if (parsed.origin !== BASE_ORIGIN) {
        targetUrl = `${BASE_URL}${parsed.pathname}${parsed.search}`;
      }
    } catch {
      continue;
    }
    const key = targetUrl.replace(/\/+$/, "");
    if (!seenSitemap.has(key)) {
      seenSitemap.add(key);
      urls.push(targetUrl);
    }
  }

  console.log(
    `[audit:content] Found ${urls.length} unique URLs in sitemap. Crawling with concurrency=${CONCURRENCY}...`
  );

  const failedUrls = [];
  const auditedPages = [];

  await mapWithConcurrency(urls, CONCURRENCY, async (url, idx) => {
    try {
      const html = await fetchTextGetOnly(url);
      const pageData = analyzeHtmlPage(url, html);
      auditedPages.push(pageData);
      if ((idx + 1) % 15 === 0 || idx + 1 === urls.length) {
        console.log(`[audit:content] Progress: ${idx + 1}/${urls.length}`);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      failedUrls.push({ url, error: message });
      console.warn(`[audit:content] Skipped ${url}: ${message}`);
    }
  });

  // Step D: Build global inbound internal link map
  const inboundCount = new Map();
  for (const page of auditedPages) {
    for (const target of page.internalLinksOut) {
      inboundCount.set(target, (inboundCount.get(target) || 0) + 1);
    }
  }
  for (const page of auditedPages) {
    page.internalLinksIn = inboundCount.get(page.normalizedUrl) || 0;
  }

  // Step E: Duplicate boilerplate detection across OTHER pages (Jaccard >= 0.80)
  // Build global paragraph index with exact-match hash fast path + word-set Jaccard check
  const exactParagraphSources = new Map();
  const allParagraphs = [];

  for (const page of auditedPages) {
    for (const p of page.paragraphs) {
      allParagraphs.push({
        sourceUrl: page.normalizedUrl,
        rawUrl: page.url,
        normalized: p.normalized,
        wordSet: p.wordSet,
      });
      let set = exactParagraphSources.get(p.normalized);
      if (!set) {
        set = new Set();
        exactParagraphSources.set(p.normalized, set);
      }
      set.add(page.normalizedUrl);
    }
  }

  for (const page of auditedPages) {
    const isConvertPage = page.url.includes("/convert/");
    let dupCount = 0;
    const duplicateDetails = [];

    for (const p of page.paragraphs) {
      if (!isConvertPage) {
        // Fast path for non-/convert/ pages: only need boolean match for count
        const exactSources = exactParagraphSources.get(p.normalized);
        if (exactSources && exactSources.size > 1) {
          dupCount++;
          continue;
        }
        let matchedOther = false;
        for (const other of allParagraphs) {
          if (other.sourceUrl === page.normalizedUrl) continue;
          if (jaccardSimilarity(p.wordSet, other.wordSet) >= JACCARD_THRESHOLD) {
            matchedOther = true;
            break;
          }
        }
        if (matchedOther) dupCount++;
      } else {
        // For /convert/ pages, collect all other page URLs with >=80% Jaccard match
        const matchedOtherUrls = new Set();
        for (const other of allParagraphs) {
          if (other.sourceUrl === page.normalizedUrl) continue;
          if (
            other.normalized === p.normalized ||
            jaccardSimilarity(p.wordSet, other.wordSet) >= JACCARD_THRESHOLD
          ) {
            matchedOtherUrls.add(other.rawUrl);
          }
        }
        if (matchedOtherUrls.size > 0) {
          dupCount++;
          duplicateDetails.push({
            text: p.rawText || p.normalized,
            matchedUrls: Array.from(matchedOtherUrls).sort(),
          });
        }
      }
    }

    page.duplicateParagraphCount = dupCount;
    page.duplicateDetails = duplicateDetails;
  }

  // Sort rows by word_count ascending (deterministic tie-breaker by URL)
  auditedPages.sort(
    (a, b) => a.wordCount - b.wordCount || a.url.localeCompare(b.url)
  );

  // Summary metrics
  const under300 = auditedPages.filter((p) => p.wordCount < 300);
  const top15Boilerplate = [...auditedPages]
    .sort(
      (a, b) =>
        b.duplicateParagraphCount - a.duplicateParagraphCount ||
        a.wordCount - b.wordCount ||
        a.url.localeCompare(b.url)
    )
    .slice(0, 15);

  const summaryLines = [
    `# CONTENT AUDIT SUMMARY — generated: ${generatedIso}`,
    `# Base URL: ${BASE_URL} | Sort order: word_count ascending`,
    `# Total URLs: ${auditedPages.length} (Sitemap URLs: ${urls.length}, Failed/Skipped: ${failedUrls.length})`,
    `# Pages under 300 words (${under300.length}): ${
      under300.length > 0
        ? under300.map((p) => `${p.url} (${p.wordCount})`).join("; ")
        : "None"
    }`,
    `# Top 15 pages by duplicate boilerplate: ${top15Boilerplate
      .map((p) => `${p.url} (${p.duplicateParagraphCount})`)
      .join("; ")}`,
  ];

  if (failedUrls.length > 0) {
    summaryLines.push(
      `# Failed URLs (${failedUrls.length}): ${failedUrls
        .map((f) => `${f.url} (${f.error})`)
        .join("; ")}`
    );
  }

  const csvHeader =
    "url,title,h1,word_count,duplicate_paragraph_count,internal_links_in,internal_links_out,last_updated";

  const csvRows = auditedPages.map((p) =>
    [
      csvEscape(p.url),
      csvEscape(p.title),
      csvEscape(p.h1),
      csvEscape(p.wordCount),
      csvEscape(p.duplicateParagraphCount),
      csvEscape(p.internalLinksIn),
      csvEscape(p.internalLinksOut.length),
      csvEscape(p.lastUpdated),
    ].join(",")
  );

  const outputContent = [
    ...summaryLines,
    "",
    csvHeader,
    ...csvRows,
    "",
  ].join("\n");

  await fs.writeFile(OUTPUT_PATH, outputContent, "utf8");

  // Generate duplicates.txt for every page whose URL contains /convert/
  const convertPages = auditedPages
    .filter((p) => p.url.includes("/convert/"))
    .sort((a, b) => a.url.localeCompare(b.url));

  const dupReportLines = [
    `DUPLICATE BOILERPLATE REPORT (/convert/ PAGES) — generated: ${generatedIso}`,
    `Base URL: ${BASE_URL} | Similarity threshold: >= ${Math.round(JACCARD_THRESHOLD * 100)}% Jaccard (word sets, >= ${MIN_PARAGRAPH_WORDS} words)`,
    `Total /convert/ pages audited: ${convertPages.length}`,
    "",
  ];

  for (const page of convertPages) {
    dupReportLines.push(
      "============================================================",
      `CONVERT PAGE: ${page.url}`,
      "============================================================"
    );

    const totalFound = page.duplicateDetails.length;
    if (totalFound === 0) {
      dupReportLines.push(
        "No duplicate paragraphs (>=80%) found on this page.",
        ""
      );
      continue;
    }

    const shown = page.duplicateDetails.slice(0, MAX_CONVERT_DUPLICATES_PER_PAGE);
    dupReportLines.push(
      totalFound <= MAX_CONVERT_DUPLICATES_PER_PAGE
        ? `Total duplicate paragraphs (>=80%) found: ${totalFound}`
        : `Total duplicate paragraphs (>=80%) found: ${totalFound} (showing first ${MAX_CONVERT_DUPLICATES_PER_PAGE})`,
      ""
    );

    shown.forEach((entry, idx) => {
      const n = entry.matchedUrls.length;
      dupReportLines.push(
        `Duplicate Paragraph #${idx + 1} (matches: ${n} other ${n === 1 ? "page" : "pages"})`,
        "Text:",
        `"${entry.text}"`,
        "Found on:",
        ...entry.matchedUrls.map((u) => `- ${u}`),
        ""
      );
    });
  }

  await fs.writeFile(
    DUPLICATES_OUTPUT_PATH,
    dupReportLines.join("\n"),
    "utf8"
  );

  console.log(`\n[audit:content] Audit complete! Wrote ${OUTPUT_PATH} and ${DUPLICATES_OUTPUT_PATH}`);
  console.log(summaryLines.join("\n"));
}

main().catch((err) => {
  console.error("[audit:content] Fatal error:", err);
  process.exit(1);
});
