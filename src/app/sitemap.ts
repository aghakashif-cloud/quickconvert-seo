import type { MetadataRoute } from "next";
import { BLOG_POSTS } from "@/lib/blogData";
import { CONVERT_PAGE_SLUGS } from "@/lib/convertPagesData";

export const dynamic = "force-static";

/**
 * Static lastModified dates — update a date ONLY when that page's content changes.
 * Never use dynamic `new Date()` (which falsely tells Google every URL changed today).
 */
const HOMEPAGE_LAST_MOD = new Date("2026-12-09T00:00:00Z");
const HUB_PAGES_LAST_MOD = new Date("2026-12-15T00:00:00Z");
const CONVERT_PAGES_LAST_MOD = new Date("2026-12-09T00:00:00Z");
const STATIC_LEGAL_PAGES_LAST_MOD = new Date("2026-11-20T00:00:00Z");
const BLOG_FALLBACK_DATE = new Date("2026-11-17T00:00:00Z");

const TOOL_LAST_MOD: Record<string, Date> = {
  "subtitle-translator": new Date("2026-12-06T00:00:00Z"),
  "ai-transcriber": new Date("2026-12-04T00:00:00Z"),
  "pdf-to-audiobook": new Date("2026-12-04T00:00:00Z"),
  "ai-voiceover": new Date("2026-12-02T00:00:00Z"),
  "image-to-video": new Date("2026-12-02T00:00:00Z"),
  "ai-video-editor": new Date("2026-12-01T00:00:00Z"),
  "youtube-ai-studio": new Date("2026-11-28T00:00:00Z"),
  "thumbnail-downloader": new Date("2026-12-09T00:00:00Z"),
  "youtube-seo-audit": new Date("2026-11-28T00:00:00Z"),
  "merge-pdf": new Date("2026-11-26T00:00:00Z"),
  "sign-pdf": new Date("2026-12-15T00:00:00Z"),
  "merge-images": new Date("2026-11-26T00:00:00Z"),
  "video-to-seo": new Date("2026-11-28T00:00:00Z"),
  "background-remover": new Date("2026-11-29T00:00:00Z"),
  "image-to-3d": new Date("2026-11-26T00:00:00Z"),
  "3d-video-player": new Date("2026-12-09T00:00:00Z"),
  "percentage-calculator": new Date("2026-11-25T00:00:00Z"),
  "word-counter": new Date("2026-11-25T00:00:00Z"),
  "writing-checker": new Date("2026-12-15T00:00:00Z"),
  "password-generator": new Date("2026-11-25T00:00:00Z"),
  "currency-converter": new Date("2026-11-25T00:00:00Z"),
  "tax-calculator": new Date("2026-11-25T00:00:00Z"),
};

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

  // Dedicated programmatic /convert/[slug] landing pages (static date)
  const convertEntries: MetadataRoute.Sitemap = CONVERT_PAGE_SLUGS.map(
    (slug) => ({
      url: `${baseUrl}/convert/${slug}`,
      lastModified: CONVERT_PAGES_LAST_MOD,
      changeFrequency: "weekly",
      priority: 0.9,
    })
  );

  // Blog posts use each post's actual publish/update date from blogData.ts
  const blogEntries: MetadataRoute.Sitemap = BLOG_POSTS.map((post) => ({
    url: `${baseUrl}/blog/${post.slug.split("?")[0]}`,
    lastModified: parseBlogDateUtc(post.publishedAt),
    changeFrequency: "monthly",
    priority: 0.85,
  }));

  // Blog index reflects the most recent article's actual publish date
  const latestBlogDate = BLOG_POSTS.reduce<Date>((latest, post) => {
    const postDate = parseBlogDateUtc(post.publishedAt);
    return postDate.getTime() > latest.getTime() ? postDate : latest;
  }, BLOG_FALLBACK_DATE);

  return [
    {
      url: baseUrl,
      lastModified: HOMEPAGE_LAST_MOD,
      changeFrequency: "weekly",
      priority: 1.0,
    },
    {
      url: `${baseUrl}/convert`,
      lastModified: HUB_PAGES_LAST_MOD,
      changeFrequency: "weekly",
      priority: 0.95,
    },
    {
      url: `${baseUrl}/tools`,
      lastModified: HUB_PAGES_LAST_MOD,
      changeFrequency: "weekly",
      priority: 0.95,
    },
    {
      url: `${baseUrl}/tools/youtube-ai-studio`,
      lastModified: TOOL_LAST_MOD["youtube-ai-studio"],
      changeFrequency: "weekly",
      priority: 0.95,
    },
    {
      url: `${baseUrl}/tools/thumbnail-downloader`,
      lastModified: TOOL_LAST_MOD["thumbnail-downloader"],
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/tools/youtube-seo-audit`,
      lastModified: TOOL_LAST_MOD["youtube-seo-audit"],
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/tools/ai-video-editor`,
      lastModified: TOOL_LAST_MOD["ai-video-editor"],
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/tools/image-to-video`,
      lastModified: TOOL_LAST_MOD["image-to-video"],
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/tools/ai-transcriber`,
      lastModified: TOOL_LAST_MOD["ai-transcriber"],
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/tools/ai-voiceover`,
      lastModified: TOOL_LAST_MOD["ai-voiceover"],
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/tools/subtitle-translator`,
      lastModified: TOOL_LAST_MOD["subtitle-translator"],
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/tools/pdf-to-audiobook`,
      lastModified: TOOL_LAST_MOD["pdf-to-audiobook"],
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/tools/merge-pdf`,
      lastModified: TOOL_LAST_MOD["merge-pdf"],
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/tools/sign-pdf`,
      lastModified: TOOL_LAST_MOD["sign-pdf"],
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/tools/merge-images`,
      lastModified: TOOL_LAST_MOD["merge-images"],
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/tools/video-to-seo`,
      lastModified: TOOL_LAST_MOD["video-to-seo"],
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/tools/background-remover`,
      lastModified: TOOL_LAST_MOD["background-remover"],
      changeFrequency: "weekly",
      priority: 0.95,
    },
    {
      url: `${baseUrl}/tools/image-to-3d`,
      lastModified: TOOL_LAST_MOD["image-to-3d"],
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/tools/3d-video-player`,
      lastModified: TOOL_LAST_MOD["3d-video-player"],
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/tools/percentage-calculator`,
      lastModified: TOOL_LAST_MOD["percentage-calculator"],
      changeFrequency: "monthly",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/tools/word-counter`,
      lastModified: TOOL_LAST_MOD["word-counter"],
      changeFrequency: "monthly",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/tools/writing-checker`,
      lastModified: TOOL_LAST_MOD["writing-checker"],
      changeFrequency: "monthly",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/tools/password-generator`,
      lastModified: TOOL_LAST_MOD["password-generator"],
      changeFrequency: "monthly",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/tools/currency-converter`,
      lastModified: TOOL_LAST_MOD["currency-converter"],
      changeFrequency: "monthly",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/tools/tax-calculator`,
      lastModified: TOOL_LAST_MOD["tax-calculator"],
      changeFrequency: "monthly",
      priority: 0.9,
    },
    ...convertEntries,
    {
      url: `${baseUrl}/blog`,
      lastModified: latestBlogDate,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    ...blogEntries,
    {
      url: `${baseUrl}/about`,
      lastModified: STATIC_LEGAL_PAGES_LAST_MOD,
      changeFrequency: "yearly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/contact`,
      lastModified: STATIC_LEGAL_PAGES_LAST_MOD,
      changeFrequency: "yearly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/privacy-policy`,
      lastModified: STATIC_LEGAL_PAGES_LAST_MOD,
      changeFrequency: "yearly",
      priority: 0.7,
    },
    {
      url: `${baseUrl}/terms`,
      lastModified: STATIC_LEGAL_PAGES_LAST_MOD,
      changeFrequency: "yearly",
      priority: 0.7,
    },
    {
      url: `${baseUrl}/disclaimer`,
      lastModified: STATIC_LEGAL_PAGES_LAST_MOD,
      changeFrequency: "yearly",
      priority: 0.7,
    },
  ];
}
