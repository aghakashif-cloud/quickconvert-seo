"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  Clock,
  Calendar,
  ArrowRight,
  Flame,
  Layers,
} from "lucide-react";

export interface BlogCardSummary {
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  categoryGroupId: string;
  readTime: string;
  publishedAt: string;
  trending?: boolean;
}

export interface BlogCategoryMeta {
  id: string;
  label: string;
  count: number;
}

interface BlogDirectoryClientProps {
  posts: BlogCardSummary[];
  categories: BlogCategoryMeta[];
}

export default function BlogDirectoryClient({
  posts,
  categories,
}: BlogDirectoryClientProps) {
  const [activeCategoryId, setActiveCategoryId] = useState<string>("all");

  const visibleGroups = useMemo(() => {
    const groupCategories = categories.filter((c) => c.id !== "all");
    if (activeCategoryId === "all") {
      return groupCategories
        .map((cat) => ({
          id: cat.id,
          label: cat.label,
          posts: posts.filter((p) => p.categoryGroupId === cat.id),
        }))
        .filter((g) => g.posts.length > 0);
    }
    const selected = categories.find((c) => c.id === activeCategoryId);
    return [
      {
        id: activeCategoryId,
        label: selected?.label || "Articles",
        posts: posts.filter((p) => p.categoryGroupId === activeCategoryId),
      },
    ];
  }, [activeCategoryId, categories, posts]);

  const visibleTotal = useMemo(
    () => visibleGroups.reduce((sum, g) => sum + g.posts.length, 0),
    [visibleGroups]
  );

  const activeLabel =
    categories.find((c) => c.id === activeCategoryId)?.label || "All Articles";

  return (
    <div className="space-y-8">
      {/* Client-Side Category Filter Tabs */}
      <div className="space-y-4">
        <div
          role="tablist"
          aria-label="Filter blog articles by category"
          className="flex flex-wrap items-center gap-2"
        >
          {categories.map((cat) => {
            const isActive = cat.id === activeCategoryId;
            return (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveCategoryId(cat.id)}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold border transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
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
                      : "bg-slate-800 text-slate-300"
                  }`}
                >
                  {cat.count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-indigo-400" />
            Showing{" "}
            <strong className="text-slate-200">{visibleTotal}</strong>{" "}
            {activeCategoryId === "all"
              ? "articles across all categories"
              : `articles in ${activeLabel}`}
          </span>
        </div>
      </div>

      {/* Category-Grouped Articles Grid (All links present in static SSR HTML) */}
      <div className="space-y-10">
        {visibleGroups.map((group) => (
          <section
            key={group.id}
            aria-labelledby={`blog-cat-${group.id}`}
            className="space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-800/80 pb-2.5">
              <h2
                id={`blog-cat-${group.id}`}
                className="text-lg md:text-xl font-bold text-white tracking-tight"
              >
                {group.label}
              </h2>
              <span className="text-xs font-mono text-slate-400">
                {group.posts.length}{" "}
                {group.posts.length === 1 ? "guide" : "guides"}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {group.posts.map((post) => (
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

                    <h3 className="text-lg font-bold text-white group-hover:text-indigo-300 transition leading-snug">
                      <Link href={`/blog/${post.slug}`}>{post.title}</Link>
                    </h3>

                    <p className="text-xs md:text-sm text-slate-400 leading-relaxed">
                      {post.excerpt}
                    </p>
                  </div>

                  <div className="pt-6 mt-6 border-t border-slate-800/80 flex items-center justify-between text-xs">
                    <span className="flex items-center gap-1.5 text-slate-400">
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
          </section>
        ))}
      </div>
    </div>
  );
}
