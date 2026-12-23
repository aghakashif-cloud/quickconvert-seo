import { execFileSync } from "node:child_process";
import type { MetadataRoute } from "next";
import { BLOG_POSTS } from "@/lib/blogData";
import { CONVERT_PAGE_SLUGS } from "@/lib/convertPagesData";

export const dynamic = "force-static";

const BLOG_FALLBACK_DATE = new Date("2026-11-17T00:00:00Z");

/**
 * Verified per-file last-change dates from full git history (git log -1 --format=%cs -- <file>).
 * Used as fallback if the build runs inside a shallow clone (e.g. Vercel depth=1) or without git.
 */
const FALLBACK_FILE_DATES: Record<string, string> = {
  "src/app/page.tsx": "2026-12-12",
  "src/app/convert/page.tsx": "2026-12-15",
  "src/app/tools/page.tsx": "2026-12-15",
  "src/app/blog/page.tsx": "2026-12-22",
  "src/app/about/page.tsx": "2026-12-23",
  "src/app/contact/page.tsx": "2026-12-22",
  "src/app/privacy-policy/page.tsx": "2026-12-10",
  "src/app/terms/page.tsx": "2026-12-10",
  "src/app/disclaimer/page.tsx": "2026-12-10",
  "src/app/convert/[slug]/page.tsx": "2026-12-21",
  "src/lib/convertPagesData.ts": "2026-12-14",
  "src/lib/blogData.ts": "2026-12-22",
  "src/app/tools/youtube-ai-studio/page.tsx": "2026-12-10",
  "src/app/tools/thumbnail-downloader/page.tsx": "2026-12-09",
  "src/app/tools/youtube-seo-audit/page.tsx": "2026-12-23",
  "src/app/tools/ai-video-editor/page.tsx": "2026-12-09",
  "src/app/tools/image-to-video/page.tsx": "2026-12-09",
  "src/app/tools/ai-transcriber/page.tsx": "2026-12-21",
  "src/app/tools/ai-voiceover/page.tsx": "2026-12-21",
  "src/app/tools/subtitle-translator/page.tsx": "2026-12-21",
  "src/app/tools/pdf-to-audiobook/page.tsx": "2026-12-21",
  "src/app/tools/merge-pdf/page.tsx": "2026-12-15",
  "src/app/tools/sign-pdf/page.tsx": "2026-12-21",
  "src/app/tools/merge-images/page.tsx": "2026-12-12",
  "src/app/tools/video-to-seo/page.tsx": "2026-12-09",
  "src/app/tools/background-remover/page.tsx": "2026-12-10",
  "src/app/tools/image-to-3d/page.tsx": "2026-12-09",
  "src/app/tools/3d-video-player/page.tsx": "2026-12-09",
  "src/app/tools/percentage-calculator/page.tsx": "2026-12-09",
  "src/app/tools/word-counter/page.tsx": "2026-12-09",
  "src/app/tools/writing-checker/page.tsx": "2026-12-15",
  "src/app/tools/password-generator/page.tsx": "2026-12-09",
  "src/app/tools/currency-converter/page.tsx": "2026-12-10",
  "src/app/tools/tax-calculator/page.tsx": "2026-12-10",
};

let cachedIsFullGitRepo: boolean | null = null;
const gitDateCache = new Map<string, Date | undefined>();

function isFullGitHistoryAvailable(): boolean {
  if (cachedIsFullGitRepo !== null) return cachedIsFullGitRepo;
  try {
    const shallow = execFileSync(
      "git",
      ["rev-parse", "--is-shallow-repository"],
      { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }
    ).trim();
    cachedIsFullGitRepo = shallow === "false";
  } catch {
    cachedIsFullGitRepo = false;
  }
  return cachedIsFullGitRepo;
}

/**
 * Reads the real last-change date for one or more source files via
 * `git log -1 --format=%cs -- <file>`, falling back to the verified git-history
 * map when running in a shallow clone (depth=1) or without git.
 * If history is shallow and the file is missing from FALLBACK_FILE_DATES,
 * returns `undefined` so `lastModified` is omitted rather than using HEAD's date.
 */
function getGitLastModDate(filePaths: string[]): Date | undefined {
  const cacheKey = filePaths.join("|");
  if (gitDateCache.has(cacheKey)) {
    return gitDateCache.get(cacheKey);
  }

  let bestDateStr = "";

  if (isFullGitHistoryAvailable()) {
    try {
      const out = execFileSync(
        "git",
        ["log", "-1", "--format=%cs", "--", ...filePaths],
        { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }
      ).trim();
      if (/^\d{4}-\d{2}-\d{2}$/.test(out)) {
        bestDateStr = out;
      }
    } catch {
      // fall through to verified fallback map
    }
  }

  if (!bestDateStr) {
    for (const file of filePaths) {
      const candidate = FALLBACK_FILE_DATES[file];
      if (candidate && candidate > bestDateStr) {
        bestDateStr = candidate;
      }
    }
  }

  const resolved = bestDateStr
    ? new Date(`${bestDateStr}T00:00:00Z`)
    : undefined;
  gitDateCache.set(cacheKey, resolved);
  return resolved;
}

function withOptionalLastMod(
  entry: Omit<MetadataRoute.Sitemap[number], "lastModified">,
  lastModified: Date | undefined
): MetadataRoute.Sitemap[number] {
  return lastModified ? { ...entry, lastModified } : entry;
}

/**
 * Parses human-readable blog dates like "December 5, 2026" deterministically in UTC
 * so lastModified never shifts by a day across timezones.
 */
function parseBlogDateUtc(dateStr?: string): Date {
  if (!dateStr) return BLOG_FALLBACK_DATE;
  const parsed = new Date(`${dateStr.trim()} UTC`);
  if (!Number.isNaN(parsed.getTime())) {
    return parsed;
  }
  const fallback = new Date(dateStr);
  return Number.isNaN(fallback.getTime()) ? BLOG_FALLBACK_DATE : fallback;
}

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = "https://www.quickconvertseo.com";

  const convertPageLastMod = getGitLastModDate([
    "src/app/convert/[slug]/page.tsx",
    "src/lib/convertPagesData.ts",
  ]);

  const convertEntries: MetadataRoute.Sitemap = CONVERT_PAGE_SLUGS.map(
    (slug) =>
      withOptionalLastMod(
        {
          url: `${baseUrl}/convert/${slug}`,
          changeFrequency: "weekly",
          priority: 0.9,
        },
        convertPageLastMod
      )
  );

  // Blog posts use each post's actual publish/update date from blogData.ts
  const blogEntries: MetadataRoute.Sitemap = BLOG_POSTS.map((post) => ({
    url: `${baseUrl}/blog/${post.slug.split("?")[0]}`,
    lastModified: parseBlogDateUtc(post.publishedAt),
    changeFrequency: "monthly",
    priority: 0.85,
  }));

  const blogIndexLastMod = getGitLastModDate([
    "src/app/blog/page.tsx",
    "src/lib/blogData.ts",
  ]);

  const toolRoutes: Array<{
    slug: string;
    changeFrequency: "weekly" | "monthly";
    priority: number;
  }> = [
    { slug: "youtube-ai-studio", changeFrequency: "weekly", priority: 0.95 },
    { slug: "thumbnail-downloader", changeFrequency: "weekly", priority: 0.9 },
    { slug: "youtube-seo-audit", changeFrequency: "weekly", priority: 0.9 },
    { slug: "ai-video-editor", changeFrequency: "weekly", priority: 0.9 },
    { slug: "image-to-video", changeFrequency: "weekly", priority: 0.9 },
    { slug: "ai-transcriber", changeFrequency: "weekly", priority: 0.9 },
    { slug: "ai-voiceover", changeFrequency: "weekly", priority: 0.9 },
    { slug: "subtitle-translator", changeFrequency: "weekly", priority: 0.9 },
    { slug: "pdf-to-audiobook", changeFrequency: "weekly", priority: 0.9 },
    { slug: "merge-pdf", changeFrequency: "weekly", priority: 0.9 },
    { slug: "sign-pdf", changeFrequency: "weekly", priority: 0.9 },
    { slug: "merge-images", changeFrequency: "weekly", priority: 0.9 },
    { slug: "video-to-seo", changeFrequency: "weekly", priority: 0.9 },
    { slug: "background-remover", changeFrequency: "weekly", priority: 0.95 },
    { slug: "image-to-3d", changeFrequency: "weekly", priority: 0.9 },
    { slug: "3d-video-player", changeFrequency: "weekly", priority: 0.9 },
    { slug: "percentage-calculator", changeFrequency: "monthly", priority: 0.9 },
    { slug: "word-counter", changeFrequency: "monthly", priority: 0.9 },
    { slug: "writing-checker", changeFrequency: "monthly", priority: 0.9 },
    { slug: "password-generator", changeFrequency: "monthly", priority: 0.9 },
    { slug: "currency-converter", changeFrequency: "monthly", priority: 0.9 },
    { slug: "tax-calculator", changeFrequency: "monthly", priority: 0.9 },
  ];

  const toolEntries: MetadataRoute.Sitemap = toolRoutes.map((t) =>
    withOptionalLastMod(
      {
        url: `${baseUrl}/tools/${t.slug}`,
        changeFrequency: t.changeFrequency,
        priority: t.priority,
      },
      getGitLastModDate([`src/app/tools/${t.slug}/page.tsx`])
    )
  );

  return [
    withOptionalLastMod(
      {
        url: baseUrl,
        changeFrequency: "weekly",
        priority: 1.0,
      },
      getGitLastModDate(["src/app/page.tsx"])
    ),
    withOptionalLastMod(
      {
        url: `${baseUrl}/convert`,
        changeFrequency: "weekly",
        priority: 0.95,
      },
      getGitLastModDate(["src/app/convert/page.tsx"])
    ),
    withOptionalLastMod(
      {
        url: `${baseUrl}/tools`,
        changeFrequency: "weekly",
        priority: 0.95,
      },
      getGitLastModDate(["src/app/tools/page.tsx"])
    ),
    ...toolEntries,
    ...convertEntries,
    withOptionalLastMod(
      {
        url: `${baseUrl}/blog`,
        changeFrequency: "weekly",
        priority: 0.9,
      },
      blogIndexLastMod
    ),
    ...blogEntries,
    withOptionalLastMod(
      {
        url: `${baseUrl}/about`,
        changeFrequency: "yearly",
        priority: 0.8,
      },
      getGitLastModDate(["src/app/about/page.tsx"])
    ),
    withOptionalLastMod(
      {
        url: `${baseUrl}/contact`,
        changeFrequency: "yearly",
        priority: 0.8,
      },
      getGitLastModDate(["src/app/contact/page.tsx"])
    ),
    withOptionalLastMod(
      {
        url: `${baseUrl}/privacy-policy`,
        changeFrequency: "yearly",
        priority: 0.7,
      },
      getGitLastModDate(["src/app/privacy-policy/page.tsx"])
    ),
    withOptionalLastMod(
      {
        url: `${baseUrl}/terms`,
        changeFrequency: "yearly",
        priority: 0.7,
      },
      getGitLastModDate(["src/app/terms/page.tsx"])
    ),
    withOptionalLastMod(
      {
        url: `${baseUrl}/disclaimer`,
        changeFrequency: "yearly",
        priority: 0.7,
      },
      getGitLastModDate(["src/app/disclaimer/page.tsx"])
    ),
  ];
}
