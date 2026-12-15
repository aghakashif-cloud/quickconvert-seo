import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import {
  Sparkles,
  Youtube,
  BarChart3,
  Mic,
  Volume2,
  Languages,
  Wand2,
  Eraser,
  Box,
  ImageDown,
  Scissors,
  Clapperboard,
  MonitorPlay,
  Headphones,
  Files,
  PenTool,
  Images,
  Percent,
  AlignLeft,
  FileCheck2,
  KeyRound,
  Globe,
  Landmark,
  Layers,
  ArrowRight,
  ChevronRight,
  ShieldCheck,
} from "lucide-react";
import { buildPageMetadata, SITE_URL } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({
    title: "Free Online Tools - Converters, AI & Utilities",
    description:
      "Explore all free online tools on QuickConvert & SEO Tools: client-side file converters, AI transcriber, YouTube SEO tools, video editors, and everyday calculators.",
    path: "/tools",
  });
}

interface ToolDirectoryItem {
  title: string;
  description: string;
  href: string;
  icon: React.ReactNode;
}

interface ToolDirectoryCategory {
  id: string;
  heading: string;
  subtitle: string;
  items: ToolDirectoryItem[];
}

const TOOL_CATEGORIES: ToolDirectoryCategory[] = [
  {
    id: "ai-creator-tools",
    heading: "AI & YouTube Creator Tools",
    subtitle: "Browser-local AI transcription, voiceovers, subtitles, image AI, and YouTube SEO workflows.",
    items: [
      {
        title: "YouTube AI Studio",
        description: "Generate high-CTR YouTube titles, SEO descriptions, and keyword tags in seconds.",
        href: "/tools/youtube-ai-studio",
        icon: <Youtube className="w-5 h-5 text-rose-400" />,
      },
      {
        title: "YouTube SEO Audit & Analyzer",
        description: "Analyze any YouTube video URL for a 0–100 SEO score, tags, and actionable fixes.",
        href: "/tools/youtube-seo-audit",
        icon: <BarChart3 className="w-5 h-5 text-amber-400" />,
      },
      {
        title: "AI Audio & Video Transcriber",
        description: "Transcribe MP3, WAV, and MP4 files to text locally using Whisper AI with zero uploads.",
        href: "/tools/ai-transcriber",
        icon: <Mic className="w-5 h-5 text-cyan-400" />,
      },
      {
        title: "AI Voiceover Generator",
        description: "Turn written scripts into natural-sounding speech and download MP3 voiceovers free.",
        href: "/tools/ai-voiceover",
        icon: <Volume2 className="w-5 h-5 text-purple-400" />,
      },
      {
        title: "Subtitle & Voiceover Translator",
        description: "Transcribe video audio, translate subtitles to SRT, and generate translated MP3 voiceovers.",
        href: "/tools/subtitle-translator",
        icon: <Languages className="w-5 h-5 text-emerald-400" />,
      },
      {
        title: "Video-to-SEO Generator",
        description: "Transcribe a video clip into a ready-to-publish YouTube title, tags, and HD thumbnail.",
        href: "/tools/video-to-seo",
        icon: <Wand2 className="w-5 h-5 text-rose-400" />,
      },
      {
        title: "AI Background Remover",
        description: "Remove or replace photo backgrounds 100% locally in your browser with AI segmentation.",
        href: "/tools/background-remover",
        icon: <Eraser className="w-5 h-5 text-emerald-400" />,
      },
      {
        title: "Image to 3D Parallax",
        description: "Turn any 2D photo into an interactive 3D depth parallax scene directly in your browser.",
        href: "/tools/image-to-3d",
        icon: <Box className="w-5 h-5 text-purple-400" />,
      },
      {
        title: "YouTube Thumbnail Downloader",
        description: "Download crisp HD and 4K YouTube thumbnails instantly from any video URL.",
        href: "/tools/thumbnail-downloader",
        icon: <ImageDown className="w-5 h-5 text-emerald-400" />,
      },
    ],
  },
  {
    id: "video-document-studio",
    heading: "Video, Audio & PDF Studio",
    subtitle: "Edit videos, merge PDFs or photos, and listen to documents completely locally.",
    items: [
      {
        title: "AI Video Editor",
        description: "Auto-edit talking-head videos, remove silent pauses, merge clips, and export Shorts.",
        href: "/tools/ai-video-editor",
        icon: <Scissors className="w-5 h-5 text-indigo-400" />,
      },
      {
        title: "AI Image to Video (B-Roll)",
        description: "Animate static photos into smooth Zoom & Pan MP4 B-Roll clips locally.",
        href: "/tools/image-to-video",
        icon: <Clapperboard className="w-5 h-5 text-cyan-400" />,
      },
      {
        title: "3D Tilt Video Player",
        description: "Play MP4 and WebM clips inside an interactive 3D tilt and parallax viewer.",
        href: "/tools/3d-video-player",
        icon: <MonitorPlay className="w-5 h-5 text-indigo-400" />,
      },
      {
        title: "PDF to Audio Converter",
        description: "Convert PDF books, study notes, and articles into spoken audio with browser TTS.",
        href: "/tools/pdf-to-audiobook",
        icon: <Headphones className="w-5 h-5 text-cyan-400" />,
      },
      {
        title: "Merge PDF",
        description: "Combine and reorder multiple PDF documents into one clean file with zero uploads.",
        href: "/tools/merge-pdf",
        icon: <Files className="w-5 h-5 text-rose-400" />,
      },
      {
        title: "Sign PDF",
        description: "Draw, type, or upload a signature and place it anywhere on a PDF 100% locally.",
        href: "/tools/sign-pdf",
        icon: <PenTool className="w-5 h-5 text-indigo-400" />,
      },
      {
        title: "Combine Images (JPG or PDF)",
        description: "Combine multiple JPG, PNG, and WebP photos into one vertical JPG or multi-page PDF.",
        href: "/tools/merge-images",
        icon: <Images className="w-5 h-5 text-emerald-400" />,
      },
    ],
  },
  {
    id: "utilities-calculators",
    heading: "Utilities & Calculators",
    subtitle: "Fast, accurate everyday calculators and generators with zero sign-up required.",
    items: [
      {
        title: "Income & Property Tax Calculator",
        description: "Estimate salaried income and property tax for Pakistan (FY 2026-27), US, UK, India, and UAE.",
        href: "/tools/tax-calculator",
        icon: <Landmark className="w-5 h-5 text-amber-400" />,
      },
      {
        title: "Live Currency Converter",
        description: "Convert between 15+ major world currencies using real-time exchange rates.",
        href: "/tools/currency-converter",
        icon: <Globe className="w-5 h-5 text-indigo-400" />,
      },
      {
        title: "Percentage Calculator",
        description: "Find X% of Y, percentage change, and ratios instantly in a clean calculator.",
        href: "/tools/percentage-calculator",
        icon: <Percent className="w-5 h-5 text-indigo-400" />,
      },
      {
        title: "Word & Character Counter",
        description: "Count words, characters, sentences, reading time, and SEO meta length live.",
        href: "/tools/word-counter",
        icon: <AlignLeft className="w-5 h-5 text-cyan-400" />,
      },
      {
        title: "Writing Checker",
        description: "Check Flesch reading ease, grade level, sentence variety, filler phrases, and passive voice locally.",
        href: "/tools/writing-checker",
        icon: <FileCheck2 className="w-5 h-5 text-indigo-400" />,
      },
      {
        title: "Secure Password Generator",
        description: "Generate cryptographically strong random passwords locally via the Web Crypto API.",
        href: "/tools/password-generator",
        icon: <KeyRound className="w-5 h-5 text-emerald-400" />,
      },
    ],
  },
];

export default function ToolsDirectoryPage() {
  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Home",
        item: `${SITE_URL}/`,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Tools",
        item: `${SITE_URL}/tools`,
      },
    ],
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 py-10 px-4 sm:px-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />

      <main className="max-w-5xl mx-auto space-y-10">
        {/* Header & Breadcrumb */}
        <header className="border-b border-slate-800/80 pb-6 space-y-4">
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-1.5 text-xs text-slate-400"
          >
            <Link href="/" className="hover:text-indigo-300 transition">
              Home
            </Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span className="text-slate-200 font-medium">Tools</span>
          </nav>

          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-indigo-400">
              <Sparkles className="w-4 h-4 shrink-0" />
              <span>Complete Browser Toolkit Directory</span>
            </div>
            <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-white tracking-tight">
              Free Online Tools - Converters, AI &amp; Utilities
            </h1>
            <p className="text-sm sm:text-base text-slate-400 max-w-3xl leading-relaxed">
              Every free browser-based file converter, AI creator workflow, video &amp; PDF editor, and everyday utility calculator in one organized hub.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-xs font-medium text-emerald-300">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>100% Free &amp; Privacy-First — No Sign-Up Required</span>
            </div>
            <Link
              href="/convert"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600/20 hover:bg-indigo-600 text-indigo-200 hover:text-white border border-indigo-500/40 text-xs font-semibold transition"
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Browse File Converters</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </header>

        {/* Categorized Tool Directory */}
        <div className="space-y-10">
          {TOOL_CATEGORIES.map((category) => (
            <section
              key={category.id}
              aria-labelledby={category.id}
              className="space-y-4"
            >
              <div className="space-y-1 border-b border-slate-800/70 pb-3">
                <h2
                  id={category.id}
                  className="text-lg sm:text-xl font-bold text-white tracking-tight"
                >
                  {category.heading}
                </h2>
                <p className="text-xs sm:text-sm text-slate-400">
                  {category.subtitle}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {category.items.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="group bg-slate-900/75 hover:bg-slate-900 border border-slate-800 hover:border-indigo-500/50 rounded-2xl p-5 flex flex-col justify-between gap-3 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                  >
                    <div className="space-y-3">
                      <div className="w-10 h-10 rounded-xl bg-slate-950 border border-slate-800 group-hover:border-indigo-500/40 flex items-center justify-center transition">
                        {item.icon}
                      </div>
                      <div className="space-y-1">
                        <h3 className="text-sm sm:text-base font-bold text-white group-hover:text-indigo-300 transition">
                          {item.title}
                        </h3>
                        <p className="text-xs text-slate-400 leading-relaxed">
                          {item.description}
                        </p>
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-400 group-hover:text-indigo-300 transition">
                      <span>Launch tool</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </Link>
                ))}
              </div>
            </section>
          ))}
        </div>
      </main>
    </div>
  );
}
