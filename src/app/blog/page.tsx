import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import {
  BookOpen,
  Clock,
  Calendar,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  ShieldCheck,
  Flame,
  Layers,
} from "lucide-react";
import { BLOG_POSTS, type BlogPost } from "@/lib/blogData";

const POSTS_PER_PAGE = 9;

interface CategoryFilter {
  id: string;
  label: string;
  match: (post: BlogPost) => boolean;
}

const BLOG_CATEGORIES: CategoryFilter[] = [
  {
    id: "all",
    label: "All Articles",
    match: () => true,
  },
  {
    id: "ai-tools",
    label: "AI Tools",
    match: (post) =>
      /\b(ai|voice|photo editor|transcription)\b/i.test(post.category),
  },
  {
    id: "video-audio",
    label: "Video & Audio",
    match: (post) =>
      /\b(video|audio|animation|compression)\b/i.test(post.category),
  },
  {
    id: "youtube-seo",
    label: "YouTube SEO",
    match: (post) => /\byoutube\b/i.test(post.category),
  },
  {
    id: "images-pdf",
    label: "Images & PDF",
    match: (post) => /\b(image|photo|pdf|document)\b/i.test(post.category),
  },
  {
    id: "utilities-privacy",
    label: "Utilities & Privacy",
    match: (post) =>
      /\b(utilities|finance|productivity|privacy|security|career)\b/i.test(
        post.category
      ),
  },
];

export const dynamic = "force-dynamic";

const SITE_URL = "https://www.quickconvertseo.com";

const CATEGORY_ALIASES: Record<string, string> = {
  ai: "ai-tools",
  video: "video-audio",
  audio: "video-audio",
  youtube: "youtube-seo",
  seo: "youtube-seo",
  images: "images-pdf",
  image: "images-pdf",
  pdf: "images-pdf",
  utilities: "utilities-privacy",
  privacy: "utilities-privacy",
};

interface BlogIndexPageProps {
  searchParams: Promise<{
    page?: string | string[];
    category?: string | string[];
  }>;
}

function getFirstParam(value?: string | string[]): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value;
}

function buildBlogHref(categoryId: string, page: number): string {
  const params = new URLSearchParams();
  if (categoryId && categoryId !== "all") {
    params.set("category", categoryId);
  }
  if (page > 1) {
    params.set("page", String(page));
  }
  const qs = params.toString();
  return qs ? `/blog?${qs}` : "/blog";
}

function resolveBlogPagination(
  rawCategory?: string | string[],
  rawPage?: string | string[]
) {
  const categoryStr = getFirstParam(rawCategory)?.trim().toLowerCase() || "all";
  const mappedId = CATEGORY_ALIASES[categoryStr] || categoryStr;
  const activeCategory =
    BLOG_CATEGORIES.find((c) => c.id === mappedId) || BLOG_CATEGORIES[0];

  const filteredPosts = BLOG_POSTS.filter((post) => activeCategory.match(post));
  const totalPosts = filteredPosts.length;
  const totalPages = Math.max(1, Math.ceil(totalPosts / POSTS_PER_PAGE));

  // Strict positive-integer validation so invalid values ("abc", "-2", "0", "2foo") safely fall back to Page 1
  const pageStr = getFirstParam(rawPage)?.trim() || "";
  const isStrictPositiveInt = /^\d+$/.test(pageStr);
  const parsedPage = isStrictPositiveInt ? Number.parseInt(pageStr, 10) : 1;
  const currentPage =
    Number.isFinite(parsedPage) && parsedPage >= 1
      ? Math.min(parsedPage, totalPages)
      : 1;

  return {
    activeCategory,
    filteredPosts,
    totalPosts,
    totalPages,
    currentPage,
  };
}

export async function generateMetadata({
  searchParams,
}: BlogIndexPageProps): Promise<Metadata> {
  const resolved = await searchParams;
  const { activeCategory, totalPosts, totalPages, currentPage } =
    resolveBlogPagination(resolved.category, resolved.page);

  const baseTitle =
    activeCategory.id === "all"
      ? "Blog & Guides"
      : `${activeCategory.label} Guides`;

  const title =
    currentPage > 1
      ? `${baseTitle} - Page ${currentPage} | QuickConvert`
      : `${baseTitle} | QuickConvert & SEO Tools`;

  const description =
    activeCategory.id === "all"
      ? currentPage > 1
        ? `Browse page ${currentPage} of ${totalPages} of QuickConvert tutorials, AI video & voiceover workflows, file conversion guides, and YouTube SEO strategies.`
        : "Read step-by-step tutorials, AI video & voiceover workflows, file conversion guides, and YouTube SEO strategies from QuickConvert & SEO Tools."
      : currentPage > 1
      ? `Browse page ${currentPage} of ${totalPages} of our ${activeCategory.label} tutorials and guides (${totalPosts} articles) on QuickConvert & SEO Tools.`
      : `Explore ${totalPosts} free ${activeCategory.label} tutorials and step-by-step guides from QuickConvert & SEO Tools.`;

  // Exact self-referencing canonical URL for every paginated & filtered page (never collapses page 2+ to /blog)
  const canonicalUrl = `${SITE_URL}${buildBlogHref(
    activeCategory.id,
    currentPage
  )}`;

  return {
    title,
    description,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      siteName: "QuickConvert & SEO Tools",
      type: "website",
      images: [
        {
          url: "/og-image.png",
          width: 1200,
          height: 630,
          alt: title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: ["/og-image.png"],
    },
    robots:
      currentPage > 1
        ? { index: false, follow: true }
        : { index: true, follow: true },
  };
}

export default async function BlogIndexPage({
  searchParams,
}: BlogIndexPageProps) {
  const resolved = await searchParams;
  const {
    activeCategory,
    filteredPosts,
    totalPosts,
    totalPages,
    currentPage,
  } = resolveBlogPagination(resolved.category, resolved.page);

  const startIndex = (currentPage - 1) * POSTS_PER_PAGE;
  const endIndex = Math.min(startIndex + POSTS_PER_PAGE, totalPosts);
  const paginatedPosts = filteredPosts.slice(startIndex, endIndex);

  const pageNumbers = Array.from({ length: totalPages }, (_, i) => i + 1);
  const prevUrl =
    currentPage > 1
      ? `${SITE_URL}${buildBlogHref(activeCategory.id, currentPage - 1)}`
      : null;
  const nextUrl =
    currentPage < totalPages
      ? `${SITE_URL}${buildBlogHref(activeCategory.id, currentPage + 1)}`
      : null;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 py-12 px-6">
      {/* React 19 hoists rel="prev" / rel="next" <link> tags directly into <head> */}
      {prevUrl && <link rel="prev" href={prevUrl} />}
      {nextUrl && <link rel="next" href={nextUrl} />}
      <div className="max-w-5xl mx-auto space-y-8">
        {/* Hero Header */}
        <div className="bg-gradient-to-r from-indigo-500/10 via-purple-500/10 to-rose-500/10 border border-slate-800 rounded-2xl p-8 md:p-10 space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/15 border border-indigo-500/30 text-indigo-300 text-xs font-semibold">
            <BookOpen className="w-3.5 h-3.5" />
            Tutorials, Guides &amp; Creator SEO Tips
          </div>
          <h1 className="text-3xl md:text-4xl font-extrabold text-white tracking-tight">
            QuickConvert &amp; SEO Blog
          </h1>
          <p className="text-slate-400 text-sm md:text-base max-w-2xl leading-relaxed">
            Explore practical guides on client-side video, audio, image, and PDF
            conversion alongside actionable AI creator workflows and YouTube SEO
            strategies.
          </p>
        </div>

        {/* Category Filter Tabs + Result Counter */}
        <div className="space-y-4">
          <nav
            aria-label="Blog Categories"
            className="flex flex-wrap items-center gap-2"
          >
            {BLOG_CATEGORIES.map((cat) => {
              const count = BLOG_POSTS.filter((p) => cat.match(p)).length;
              const isActive = cat.id === activeCategory.id;
              return (
                <Link
                  key={cat.id}
                  href={buildBlogHref(cat.id, 1)}
                  aria-current={isActive ? "page" : undefined}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold border transition ${
                    isActive
                      ? "bg-indigo-600 border-indigo-500 text-white shadow-lg shadow-indigo-600/25"
                      : "bg-slate-900/80 border-slate-800 text-slate-300 hover:border-indigo-500/50 hover:text-white"
                  }`}
                >
                  <span>{cat.label}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded-md text-[10px] font-mono ${
                      isActive
                        ? "bg-white/20 text-white"
                        : "bg-slate-800 text-slate-400"
                    }`}
                  >
                    {count}
                  </span>
                </Link>
              );
            })}
          </nav>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-indigo-400" />
              Showing{" "}
              <strong className="text-slate-200">
                {totalPosts === 0 ? 0 : startIndex + 1}–{endIndex}
              </strong>{" "}
              of <strong className="text-slate-200">{totalPosts}</strong>{" "}
              {activeCategory.id === "all"
                ? "articles"
                : `articles in ${activeCategory.label}`}
            </span>
            <span className="font-mono text-slate-400">
              Page {currentPage} of {totalPages}
            </span>
          </div>
        </div>

        {/* Paginated Blog Posts Grid (9 per page) */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {paginatedPosts.map((post) => (
            <article
              key={post.slug}
              className="bg-slate-900/70 border border-slate-800 hover:border-indigo-500/50 rounded-2xl p-6 flex flex-col justify-between transition group shadow-lg shadow-black/20"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {post.trending && (
                      <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-amber-500/15 text-amber-300 border border-amber-500/30 font-bold">
                        <Flame className="w-3 h-3 text-amber-400" />
                        Trending
                      </span>
                    )}
                    <span className="px-2.5 py-1 rounded-md bg-indigo-500/10 text-indigo-300 border border-indigo-500/20 font-semibold">
                      {post.category.replace(/^Trending\s*•\s*/, "")}
                    </span>
                  </div>
                  <span className="flex items-center gap-1 text-slate-400 shrink-0">
                    <Clock className="w-3.5 h-3.5" />
                    {post.readTime}
                  </span>
                </div>

                <h2 className="text-lg font-bold text-white group-hover:text-indigo-300 transition leading-snug">
                  <Link href={`/blog/${post.slug}`}>{post.title}</Link>
                </h2>

                <p className="text-xs md:text-sm text-slate-400 leading-relaxed">
                  {post.excerpt}
                </p>
              </div>

              <div className="pt-6 mt-6 border-t border-slate-800/80 flex items-center justify-between text-xs">
                <span className="flex items-center gap-1.5 text-slate-500">
                  <Calendar className="w-3.5 h-3.5" />
                  {post.publishedAt}
                </span>

                <Link
                  href={`/blog/${post.slug}`}
                  className="inline-flex items-center gap-1 font-semibold text-indigo-400 group-hover:text-indigo-300 transition"
                >
                  Read Article
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                </Link>
              </div>
            </article>
          ))}
        </div>

        {/* Pagination Controls (Previous / Page Numbers / Next) */}
        {totalPages > 1 && (
          <nav
            aria-label="Blog Pagination"
            className="flex flex-wrap items-center justify-between gap-4 pt-2"
          >
            {/* Previous Button */}
            {currentPage > 1 ? (
              <Link
                href={buildBlogHref(activeCategory.id, currentPage - 1)}
                rel="prev"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-indigo-500/50 text-xs sm:text-sm font-bold text-slate-200 transition"
              >
                <ChevronLeft className="w-4 h-4" />
                Previous
              </Link>
            ) : (
              <span
                aria-disabled="true"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-900/40 border border-slate-800/60 text-xs sm:text-sm font-bold text-slate-600 cursor-not-allowed"
              >
                <ChevronLeft className="w-4 h-4" />
                Previous
              </span>
            )}

            {/* Page Number Links */}
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              {pageNumbers.map((num) => {
                const isCurrent = num === currentPage;
                return (
                  <Link
                    key={num}
                    href={buildBlogHref(activeCategory.id, num)}
                    aria-current={isCurrent ? "page" : undefined}
                    className={`w-9 h-9 rounded-xl flex items-center justify-center text-xs sm:text-sm font-bold border transition ${
                      isCurrent
                        ? "bg-indigo-600 border-indigo-500 text-white shadow-lg shadow-indigo-600/25"
                        : "bg-slate-900 border-slate-800 text-slate-300 hover:border-indigo-500/50 hover:text-white"
                    }`}
                  >
                    {num}
                  </Link>
                );
              })}
            </div>

            {/* Next Button */}
            {currentPage < totalPages ? (
              <Link
                href={buildBlogHref(activeCategory.id, currentPage + 1)}
                rel="next"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-indigo-500/50 text-xs sm:text-sm font-bold text-slate-200 transition"
              >
                Next
                <ChevronRight className="w-4 h-4" />
              </Link>
            ) : (
              <span
                aria-disabled="true"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-900/40 border border-slate-800/60 text-xs sm:text-sm font-bold text-slate-600 cursor-not-allowed"
              >
                Next
                <ChevronRight className="w-4 h-4" />
              </span>
            )}
          </nav>
        )}

        {/* Bottom CTA Banner */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-8 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-2 text-center md:text-left">
            <h3 className="text-xl font-bold text-white">
              Ready to Convert Your Files or Boost Your YouTube SEO?
            </h3>
            <p className="text-xs md:text-sm text-slate-400">
              Try our 100% browser-based File Converter and Gemini AI YouTube
              Metadata Studio for free.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              href="/tools/file-converter"
              className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center gap-1.5 shadow-lg shadow-indigo-600/25 transition"
            >
              <ShieldCheck className="w-4 h-4" />
              Open File Converter
            </Link>
            <Link
              href="/tools/youtube-ai-studio"
              className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold flex items-center gap-1.5 transition"
            >
              <Sparkles className="w-4 h-4 text-rose-400" />
              YouTube AI Studio
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
