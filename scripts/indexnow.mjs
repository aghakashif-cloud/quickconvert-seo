#!/usr/bin/env node
/**
 * Manual IndexNow submission script (NOT run automatically during build).
 *
 * Usage:
 *   INDEXNOW_KEY=<your-key> npm run indexnow
 *   INDEXNOW_KEY=<your-key> npm run indexnow -- https://www.quickconvertseo.com/blog https://www.quickconvertseo.com/tools/writing-checker
 *   INDEXNOW_KEY=<your-key> npm run indexnow -- /blog /tools/writing-checker
 *
 * Also reads INDEXNOW_KEY from .env.local if not already set in the environment.
 * If no URLs are passed on the command line, fetches all <loc> URLs from ${BASE_URL}/sitemap.xml.
 */

import fs from "node:fs";
import path from "node:path";
import { load } from "cheerio";

const RAW_BASE_URL = (
  process.env.BASE_URL || "https://www.quickconvertseo.com"
).trim();
const BASE_URL = RAW_BASE_URL.replace(/\/+$/, "");
const HOST = new URL(BASE_URL).host;
const INDEXNOW_ENDPOINT = "https://api.indexnow.org/IndexNow";
const MAX_URLS_PER_REQUEST = 10_000;
const TIMEOUT_MS = 30_000;

/**
 * Loads INDEXNOW_KEY from .env.local as a convenience when not exported in shell env.
 */
function resolveIndexNowKey() {
  const fromEnv = process.env.INDEXNOW_KEY?.trim();
  if (fromEnv) return fromEnv;

  const envLocalPath = path.resolve(process.cwd(), ".env.local");
  if (fs.existsSync(envLocalPath)) {
    const content = fs.readFileSync(envLocalPath, "utf8");
    for (const line of content.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const match = trimmed.match(/^INDEXNOW_KEY\s*=\s*(.+)$/);
      if (match && match[1]) {
        return match[1].trim().replace(/^["']|["']$/g, "");
      }
    }
  }

  return "";
}

function normalizeUrlList(rawInputs) {
  const seen = new Set();
  const urls = [];

  for (const item of rawInputs) {
    const trimmed = String(item || "").trim();
    if (!trimmed) continue;

    let resolved;
    try {
      resolved = trimmed.startsWith("/")
        ? new URL(trimmed, BASE_URL)
        : new URL(trimmed);
    } catch {
      console.warn(`[indexnow] Skipping invalid URL: ${trimmed}`);
      continue;
    }

    if (resolved.host !== HOST) {
      console.warn(
        `[indexnow] Skipping URL on different host (${resolved.host} !== ${HOST}): ${resolved.toString()}`
      );
      continue;
    }

    const finalUrl = resolved.toString();
    if (!seen.has(finalUrl)) {
      seen.add(finalUrl);
      urls.push(finalUrl);
    }
  }

  return urls;
}

async function fetchSitemapUrls() {
  const sitemapUrl = `${BASE_URL}/sitemap.xml`;
  console.log(`[indexnow] No CLI URLs provided; fetching ${sitemapUrl}...`);

  const res = await fetch(sitemapUrl, {
    method: "GET",
    headers: {
      Accept: "application/xml, text/xml;q=0.9, */*;q=0.8",
      "User-Agent": "QuickConvertSEO-IndexNow/1.0",
    },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });

  if (!res.ok) {
    throw new Error(
      `Failed to fetch ${sitemapUrl}: HTTP ${res.status} ${res.statusText}`
    );
  }

  const xml = await res.text();
  const $ = load(xml, { xmlMode: true });
  const locs = $("loc")
    .map((_, el) => $(el).text().trim())
    .get()
    .filter(Boolean);

  return normalizeUrlList(locs);
}

async function main() {
  const key = resolveIndexNowKey();

  if (!key || key === "YOUR_KEY") {
    console.error(
      "[indexnow] Error: INDEXNOW_KEY is missing (or still set to placeholder YOUR_KEY)."
    );
    console.error(
      "[indexnow] Set INDEXNOW_KEY in your environment or .env.local, and ensure public/<key>.txt exists."
    );
    process.exit(1);
  }

  if (!/^[a-zA-Z0-9-]{8,128}$/.test(key)) {
    console.error(
      "[indexnow] Error: INDEXNOW_KEY must be 8-128 characters containing only letters, digits, or hyphens."
    );
    process.exit(1);
  }

  const keyFilePath = path.resolve(process.cwd(), "public", `${key}.txt`);
  if (!fs.existsSync(keyFilePath)) {
    console.warn(
      `[indexnow] Warning: Local verification file public/${key}.txt was not found. Make sure https://${HOST}/${key}.txt is deployed before submitting.`
    );
  }

  const cliArgs = process.argv.slice(2).filter((arg) => arg !== "--");
  const urlList =
    cliArgs.length > 0 ? normalizeUrlList(cliArgs) : await fetchSitemapUrls();

  if (urlList.length === 0) {
    console.error("[indexnow] No valid URLs to submit. Exiting.");
    process.exit(1);
  }

  const keyLocation = `${BASE_URL}/${key}.txt`;
  console.log(
    `[indexnow] Submitting ${urlList.length} URL(s) for host=${HOST} using keyLocation=${keyLocation}`
  );

  let allOk = true;

  for (let i = 0; i < urlList.length; i += MAX_URLS_PER_REQUEST) {
    const batch = urlList.slice(i, i + MAX_URLS_PER_REQUEST);
    const payload = {
      host: HOST,
      key,
      keyLocation,
      urlList: batch,
    };

    const res = await fetch(INDEXNOW_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json; charset=utf-8",
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });

    const responseBody = await res.text().catch(() => "");
    const isOk = res.status === 200 || res.status === 202;

    console.log(
      `[indexnow] Batch ${Math.floor(i / MAX_URLS_PER_REQUEST) + 1}: HTTP ${res.status} ${res.statusText} (${
        isOk ? "OK — accepted by IndexNow" : "FAILED"
      })`
    );
    if (responseBody.trim()) {
      console.log(`[indexnow] Response body: ${responseBody.trim()}`);
    }

    if (!isOk) {
      allOk = false;
    }
  }

  if (!allOk) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error("[indexnow] Fatal error:", err);
  process.exit(1);
});
