import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { BookOpen, Sparkles, ShieldCheck } from "lucide-react";
import { BLOG_POSTS, type BlogPost } from "@/lib/blogData";
import BlogDirectoryClient, {
  type BlogCardSummary,
  type BlogCategoryMeta,
} from "@/components/BlogDirectoryClient";

const SITE_URL = "https://www.quickconvertseo.com";
const OG_IMAGE_PATH = "/og-image-v2.jpg";

interface CategoryRule {
  id: string;
  label: string;
  match: (post: BlogPost) => boolean;
}

const BLOG_CATEGORY_RULES: CategoryRule[] = [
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

function assignPrimaryCategoryGroup(post: BlogPost): string {
  for (const rule of BLOG_CATEGORY_RULES) {
    if (rule.match(post)) return rule.id;
  }
  return "utilities-privacy";
}

export const metadata: Metadata = {
  title: "Blog & Guides | QuickConvert & SEO Tools",
  description:
    "Read step-by-step tutorials, AI video & voiceover workflows, file conversion guides, and YouTube SEO strategies from QuickConvert & SEO Tools.",
  alternates: {
    canonical: `${SITE_URL}/blog`,
  },
  openGraph: {
    title: "Blog & Guides | QuickConvert & SEO Tools",
    description:
      "Read step-by-step tutorials, AI video & voiceover workflows, file conversion guides, and YouTube SEO strategies from QuickConvert & SEO Tools.",
    url: `${SITE_URL}/blog`,
    siteName: "QuickConvert & SEO Tools",
    type: "website",
    images: [
      {
        url: OG_IMAGE_PATH,
        width: 1200,
        height: 630,
        alt: "Blog & Guides | QuickConvert & SEO Tools",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Blog & Guides | QuickConvert & SEO Tools",
    description:
      "Read step-by-step tutorials, AI video & voiceover workflows, file conversion guides, and YouTube SEO strategies from QuickConvert & SEO Tools.",
    images: [OG_IMAGE_PATH],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function BlogIndexPage() {
  const summaries: BlogCardSummary[] = BLOG_POSTS.map((post) => ({
    slug: post.slug,
    title: post.title,
    excerpt: post.excerpt,
    category: post.category,
    categoryGroupId: assignPrimaryCategoryGroup(post),
    readTime: post.readTime,
    publishedAt: post.publishedAt,
    trending: post.trending,
  }));

  const categories: BlogCategoryMeta[] = [
    { id: "all", label: "All Articles", count: summaries.length },
    ...BLOG_CATEGORY_RULES.map((rule) => ({
      id: rule.id,
      label: rule.label,
      count: summaries.filter((p) => p.categoryGroupId === rule.id).length,
    })).filter((c) => c.count > 0),
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 py-12 px-6">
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

        {/* All Blog Posts Grouped by Category with Client-Side Filter */}
        <BlogDirectoryClient posts={summaries} categories={categories} />

        {/* Bottom CTA Banner */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-8 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-2 text-center md:text-left">
            <h2 className="text-xl font-bold text-white">
              Ready to Convert Your Files or Boost Your YouTube SEO?
            </h2>
            <p className="text-xs md:text-sm text-slate-400">
              Try our 100% browser-based File Converter and Gemini AI YouTube
              Metadata Studio for free.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              href="/"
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
