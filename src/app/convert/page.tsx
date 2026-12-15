import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import {
  Layers,
  FileVideo,
  FileAudio,
  FileImage,
  FileText,
  Film,
  Minimize2,
  ArrowRight,
  ChevronRight,
  ShieldCheck,
  Files,
  PenTool,
  Images,
} from "lucide-react";
import { buildPageMetadata, SITE_URL } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({
    title: "All Free File Converters (MP4, MP3, GIF, PDF & More)",
    description:
      "Browse all free browser-based file converters for video, audio, images, and PDFs. Convert MP4, MP3, GIF, HEIC, WebP, DOCX, and more locally with zero uploads.",
    path: "/convert",
  });
}

interface ConverterItem {
  title: string;
  description: string;
  href: string;
  icon: React.ReactNode;
}

interface ConverterCategory {
  id: string;
  heading: string;
  subtitle: string;
  items: ConverterItem[];
}

const CONVERTER_CATEGORIES: ConverterCategory[] = [
  {
    id: "video-converters",
    heading: "Video Converters",
    subtitle: "Encode, compress, and convert video formats locally with FFmpeg WebAssembly.",
    items: [
      {
        title: "Video to GIF Converter",
        description: "Turn MP4, MOV, or WebM clips into looping animated GIFs with custom FPS, width, and duration.",
        href: "/convert/video-to-gif",
        icon: <Film className="w-5 h-5 text-purple-400" />,
      },
      {
        title: "Compress Video",
        description: "Shrink large 4K and 1080p MP4 or MOV videos locally with CRF quality and bitrate controls.",
        href: "/convert/compress-video",
        icon: <Minimize2 className="w-5 h-5 text-amber-400" />,
      },
      {
        title: "MOV to MP4 Converter",
        description: "Convert Apple iPhone and QuickTime .mov videos into universal H.264 MP4 files.",
        href: "/convert/mov-to-mp4",
        icon: <FileVideo className="w-5 h-5 text-cyan-400" />,
      },
      {
        title: "Universal File Converter",
        description: "Auto-detect and convert MP4, WebM, MKV, AVI, audio, images, and documents in one workspace.",
        href: "/",
        icon: <Layers className="w-5 h-5 text-indigo-400" />,
      },
    ],
  },
  {
    id: "audio-converters",
    heading: "Audio Converters",
    subtitle: "Extract clean audio tracks or switch between MP3, WAV, OGG, M4A, and FLAC offline.",
    items: [
      {
        title: "MP4 to MP3 Converter",
        description: "Extract crisp MP3, WAV, or M4A audio directly from MP4 and MOV videos in your browser.",
        href: "/convert/mp4-to-mp3",
        icon: <FileAudio className="w-5 h-5 text-amber-400" />,
      },
    ],
  },
  {
    id: "image-converters",
    heading: "Image Converters",
    subtitle: "Batch convert, compress, and combine photos instantaneously using HTML5 Canvas.",
    items: [
      {
        title: "HEIC to JPG Converter",
        description: "Convert Apple iPhone HEIC and HEIF photos into standard JPG files in batches.",
        href: "/convert/heic-to-jpg",
        icon: <FileImage className="w-5 h-5 text-emerald-400" />,
      },
      {
        title: "PNG to WebP Converter",
        description: "Convert PNG images into fast, lightweight WebP graphics with transparency preserved.",
        href: "/convert/png-to-webp",
        icon: <FileImage className="w-5 h-5 text-cyan-400" />,
      },
      {
        title: "WebP to JPG Converter",
        description: "Turn downloaded WebP images into universal JPGs for Word, PowerPoint, and Photoshop.",
        href: "/convert/webp-to-jpg",
        icon: <FileImage className="w-5 h-5 text-indigo-400" />,
      },
      {
        title: "Compress Image",
        description: "Reduce JPG, PNG, and WebP file sizes locally with custom quality and resize controls.",
        href: "/convert/compress-image",
        icon: <Minimize2 className="w-5 h-5 text-emerald-400" />,
      },
      {
        title: "Merge Images (JPG or PDF)",
        description: "Combine multiple JPG, PNG, and WebP photos into one vertical JPG or multi-page PDF.",
        href: "/tools/merge-images",
        icon: <Images className="w-5 h-5 text-emerald-400" />,
      },
    ],
  },
  {
    id: "pdf-document-converters",
    heading: "PDF & Document Converters",
    subtitle: "Convert and combine PDFs and Word documents privately with zero server uploads.",
    items: [
      {
        title: "PDF to DOCX Converter",
        description: "Extract text from PDF files into editable Microsoft Word (.docx) documents locally.",
        href: "/convert/pdf-to-docx",
        icon: <FileText className="w-5 h-5 text-rose-400" />,
      },
      {
        title: "DOCX to PDF Converter",
        description: "Convert Word (.docx) documents into clean, shareable PDF files directly in your browser.",
        href: "/convert/docx-to-pdf",
        icon: <FileText className="w-5 h-5 text-cyan-400" />,
      },
      {
        title: "Merge PDF",
        description: "Combine and reorder multiple PDF files into a single document 100% locally.",
        href: "/tools/merge-pdf",
        icon: <Files className="w-5 h-5 text-rose-400" />,
      },
      {
        title: "Sign PDF",
        description: "Add a drawn, typed, or uploaded signature to any PDF privately in your browser.",
        href: "/tools/sign-pdf",
        icon: <PenTool className="w-5 h-5 text-indigo-400" />,
      },
    ],
  },
];

export default function ConvertDirectoryPage() {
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
        name: "Convert",
        item: `${SITE_URL}/convert`,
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
            <span className="text-slate-200 font-medium">Convert</span>
          </nav>

          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-indigo-400">
              <Layers className="w-4 h-4 shrink-0" />
              <span>100% Client-Side File Conversion Directory</span>
            </div>
            <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-white tracking-tight">
              All Free File Converters
            </h1>
            <p className="text-sm sm:text-base text-slate-400 max-w-3xl leading-relaxed">
              Convert videos, audio tracks, photos, PDFs, and Word documents directly inside your browser with zero uploads, zero watermarks, and complete privacy.
            </p>
          </div>

          <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-xs font-medium text-emerald-300">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>Your files never leave your device — every converter runs locally in your browser.</span>
          </div>
        </header>

        {/* Categorized Directory */}
        <div className="space-y-10">
          {CONVERTER_CATEGORIES.map((category) => (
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
                      <span>Open converter</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </Link>
                ))}
              </div>
            </section>
          ))}
        </div>

        {/* Cross-link to All Tools Hub */}
        <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-base sm:text-lg font-bold text-white">
              Looking for AI Tools, Video Editors, or Calculators?
            </h2>
            <p className="text-xs sm:text-sm text-slate-400">
              Explore our complete suite of AI transcription, YouTube SEO, image editing, and utility tools.
            </p>
          </div>
          <Link
            href="/tools"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs sm:text-sm font-bold shadow-lg shadow-indigo-600/20 transition shrink-0"
          >
            <span>Browse All Tools</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </main>
    </div>
  );
}
