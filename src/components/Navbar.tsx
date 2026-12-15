"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Zap,
  ChevronDown,
  Menu,
  X,
  FileVideo,
  FileAudio,
  FileImage,
  FileText,
  Youtube,
  Sparkles,
  Minimize2,
  Building2,
  Mail,
  Shield,
  Scale,
  AlertTriangle,
  ArrowRight,
  Film,
  ImageDown,
  BarChart3,
  Scissors,
  Mic,
  Headphones,
  Wand2,
  Files,
  Images,
  Percent,
  AlignLeft,
  KeyRound,
  Globe,
  Landmark,
  Box,
  MonitorPlay,
  Eraser,
  Clapperboard,
  Volume2,
  Languages,
  PenTool,
  FileCheck2,
} from "lucide-react";

interface NavDropdownItem {
  label: string;
  description: string;
  href: string;
  icon: React.ReactNode;
}

interface NavCategory {
  title: string;
  twoColumn?: boolean;
  footerLink?: { label: string; href: string };
  items: NavDropdownItem[];
}

const NAV_CATEGORIES: NavCategory[] = [
  {
    title: "Convert",
    twoColumn: true,
    footerLink: { label: "All Converters", href: "/convert" },
    items: [
      {
        label: "Universal File Converter",
        description: "MP4, MP3, PNG, PDF & DOCX locally",
        href: "/",
        icon: <FileVideo className="w-4 h-4 text-indigo-400" />,
      },
      {
        label: "Audio Converter",
        description: "MP4 to MP3, WAV, OGG & FLAC",
        href: "/convert/mp4-to-mp3",
        icon: <FileAudio className="w-4 h-4 text-amber-400" />,
      },
      {
        label: "MOV to MP4",
        description: "iPhone & QuickTime MOV to MP4",
        href: "/convert/mov-to-mp4",
        icon: <FileVideo className="w-4 h-4 text-cyan-400" />,
      },
      {
        label: "Video to GIF Converter",
        description: "MP4, MOV & WebM to looping GIF",
        href: "/convert/video-to-gif",
        icon: <Film className="w-4 h-4 text-purple-400" />,
      },
      {
        label: "Image Converter",
        description: "HEIC to JPG & batch photo formats",
        href: "/convert/heic-to-jpg",
        icon: <FileImage className="w-4 h-4 text-emerald-400" />,
      },
      {
        label: "PNG to WebP",
        description: "Lightweight WebP with transparency",
        href: "/convert/png-to-webp",
        icon: <FileImage className="w-4 h-4 text-cyan-400" />,
      },
      {
        label: "WebP to JPG",
        description: "Convert WebP photos to standard JPG",
        href: "/convert/webp-to-jpg",
        icon: <FileImage className="w-4 h-4 text-indigo-400" />,
      },
      {
        label: "Compress Image",
        description: "Shrink JPG, PNG & WebP locally",
        href: "/convert/compress-image",
        icon: <Minimize2 className="w-4 h-4 text-emerald-400" />,
      },
      {
        label: "Document Converter",
        description: "Convert PDF files to editable DOCX",
        href: "/convert/pdf-to-docx",
        icon: <FileText className="w-4 h-4 text-cyan-400" />,
      },
      {
        label: "DOCX to PDF",
        description: "Turn Word documents into clean PDF",
        href: "/convert/docx-to-pdf",
        icon: <FileText className="w-4 h-4 text-rose-400" />,
      },
      {
        label: "PDF to Audiobook",
        description: "Listen to any PDF with browser TTS",
        href: "/tools/pdf-to-audiobook",
        icon: <Headphones className="w-4 h-4 text-cyan-400" />,
      },
      {
        label: "Merge PDF",
        description: "Combine & reorder multiple PDFs",
        href: "/tools/merge-pdf",
        icon: <Files className="w-4 h-4 text-rose-400" />,
      },
      {
        label: "Sign PDF",
        description: "Draw or upload signatures onto PDF",
        href: "/tools/sign-pdf",
        icon: <PenTool className="w-4 h-4 text-indigo-400" />,
      },
      {
        label: "Merge Images",
        description: "Combine photos into one JPG or PDF",
        href: "/tools/merge-images",
        icon: <Images className="w-4 h-4 text-emerald-400" />,
      },
    ],
  },
  {
    title: "AI Tools",
    items: [
      {
        label: "YouTube AI Studio",
        description: "Metadata Generator: SEO descriptions, high-CTR titles & viral tags",
        href: "/tools/youtube-ai-studio",
        icon: <Youtube className="w-4 h-4 text-rose-400" />,
      },
      {
        label: "YouTube SEO Audit & Analyzer",
        description: "Audit any video URL for a 0-100 SEO score & fixes",
        href: "/tools/youtube-seo-audit",
        icon: <BarChart3 className="w-4 h-4 text-amber-400" />,
      },
      {
        label: "AI Audio/Video Transcriber",
        description: "Transcribe audio & video locally in-browser with Whisper AI",
        href: "/tools/ai-transcriber",
        icon: <Mic className="w-4 h-4 text-cyan-400" />,
      },
      {
        label: "AI Voiceover Generator",
        description: "Convert scripts to natural speech & download MP3 locally",
        href: "/tools/ai-voiceover",
        icon: <Volume2 className="w-4 h-4 text-purple-400" />,
      },
      {
        label: "Subtitle Translator",
        description: "Translate video subtitles (.srt) & generate AI MP3 voiceovers free",
        href: "/tools/subtitle-translator",
        icon: <Languages className="w-4 h-4 text-emerald-400" />,
      },
      {
        label: "Video-to-SEO Generator",
        description: "Auto-transcribe video into SEO title, tags & 1280×720 HD thumbnail",
        href: "/tools/video-to-seo",
        icon: <Wand2 className="w-4 h-4 text-rose-400" />,
      },
      {
        label: "Background Remover",
        description: "Remove & replace image backgrounds free 100% locally with AI",
        href: "/tools/background-remover",
        icon: <Eraser className="w-4 h-4 text-emerald-400" />,
      },
      {
        label: "Image to 3D",
        description: "Turn any 2D photo into an interactive 3D parallax scene with AI",
        href: "/tools/image-to-3d",
        icon: <Box className="w-4 h-4 text-purple-400" />,
      },
      {
        label: "YouTube Thumbnail Downloader",
        description: "Download HD & 4K YouTube thumbnails (maxresdefault)",
        href: "/tools/thumbnail-downloader",
        icon: <ImageDown className="w-4 h-4 text-emerald-400" />,
      },
    ],
  },
  {
    title: "Video Tools",
    items: [
      {
        label: "AI Video Editor",
        description: "Auto-edit videos, merge clips, remove silences & generate viral Shorts",
        href: "/tools/ai-video-editor",
        icon: <Scissors className="w-4 h-4 text-indigo-400" />,
      },
      {
        label: "AI Image to Video (B-Roll)",
        description: "Animate any photo into 3–5s Zoom & Pan B-Roll MP4 locally",
        href: "/tools/image-to-video",
        icon: <Clapperboard className="w-4 h-4 text-cyan-400" />,
      },
      {
        label: "3D Tilt Player",
        description: "Watch MP4 & WebM videos in an interactive 3D parallax player",
        href: "/tools/3d-video-player",
        icon: <MonitorPlay className="w-4 h-4 text-indigo-400" />,
      },
      {
        label: "Compress Video",
        description: "Shrink 4K & 1080p MP4/MOV clips under 25MB with zero uploads",
        href: "/convert/compress-video",
        icon: <Minimize2 className="w-4 h-4 text-amber-400" />,
      },
      {
        label: "MOV to MP4",
        description: "Convert iPhone & QuickTime MOV videos to universal MP4 locally",
        href: "/convert/mov-to-mp4",
        icon: <FileVideo className="w-4 h-4 text-cyan-400" />,
      },
    ],
  },
  {
    title: "Utilities",
    items: [
      {
        label: "Percentage Calculator",
        description: "Calculate X% of Y, percent of total & increase/decrease instantly",
        href: "/tools/percentage-calculator",
        icon: <Percent className="w-4 h-4 text-indigo-400" />,
      },
      {
        label: "Word & Character Counter",
        description: "Real-time words, characters, sentences, paragraphs & SEO limits",
        href: "/tools/word-counter",
        icon: <AlignLeft className="w-4 h-4 text-cyan-400" />,
      },
      {
        label: "Writing Checker",
        description: "Flesch readability, grade level, filler phrases & passive voice",
        href: "/tools/writing-checker",
        icon: <FileCheck2 className="w-4 h-4 text-indigo-400" />,
      },
      {
        label: "Password Generator",
        description: "Cryptographically secure random passwords via Web Crypto API",
        href: "/tools/password-generator",
        icon: <KeyRound className="w-4 h-4 text-emerald-400" />,
      },
      {
        label: "Currency Converter",
        description: "Convert 15+ major currencies with live exchange rates",
        href: "/tools/currency-converter",
        icon: <Globe className="w-4 h-4 text-indigo-400" />,
      },
      {
        label: "Tax Calculator",
        description: "Salary & property tax estimator for PK, IN, US, UK & UAE",
        href: "/tools/tax-calculator",
        icon: <Landmark className="w-4 h-4 text-amber-400" />,
      },
    ],
  },
  {
    title: "Company",
    items: [
      {
        label: "About Us",
        description: "Our mission & privacy-first browser architecture",
        href: "/about",
        icon: <Building2 className="w-4 h-4 text-indigo-400" />,
      },
      {
        label: "Contact",
        description: "Get in touch with our support & product team",
        href: "/contact",
        icon: <Mail className="w-4 h-4 text-emerald-400" />,
      },
      {
        label: "Privacy Policy",
        description: "Zero-upload guarantee, cookies & AdSense policy",
        href: "/privacy-policy",
        icon: <Shield className="w-4 h-4 text-amber-400" />,
      },
      {
        label: "Terms & Conditions",
        description: "Terms of service & usage guidelines",
        href: "/terms",
        icon: <Scale className="w-4 h-4 text-cyan-400" />,
      },
      {
        label: "Disclaimer",
        description: "Legal notices for local conversion & AI outputs",
        href: "/disclaimer",
        icon: <AlertTriangle className="w-4 h-4 text-rose-400" />,
      },
    ],
  },
];

export default function Navbar() {
  const pathname = usePathname() || "/";
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openMobileCategory, setOpenMobileCategory] = useState<string | null>("Convert");

  const isConverterActive = pathname === "/";
  const isYouTubeActive = pathname === "/tools/youtube-ai-studio";
  const isBlogActive = pathname === "/blog" || pathname.startsWith("/blog/");

  // Close mobile menu on route change
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  // Lock background scroll and allow Escape key to close while mobile menu is open
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [mobileMenuOpen]);

  const toggleMobileCategory = (title: string) => {
    setOpenMobileCategory((prev) => (prev === title ? null : title));
  };

  return (
    <>
      <header
        className={`sticky top-0 border-b border-slate-800/90 bg-slate-900/95 backdrop-blur-xl ${
          mobileMenuOpen ? "z-[1000]" : "z-50"
        }`}
      >
        <div className="relative z-50 max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        {/* Left: Brand Logo & Name */}
        <Link
          href="/"
          onClick={() => setMobileMenuOpen(false)}
          className="flex items-center gap-2.5 sm:gap-3 group min-w-0"
        >
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 flex items-center justify-center shadow-lg shadow-indigo-500/25 group-hover:scale-105 transition-transform shrink-0">
            <Zap className="w-5 h-5 text-white" />
          </div>
          <div className="min-w-0">
            <span className="text-sm sm:text-base font-extrabold tracking-tight text-white group-hover:text-indigo-300 transition block leading-snug truncate">
              QuickConvert <span className="text-indigo-400">&amp; SEO Tools</span>
            </span>
            <span className="text-[10px] sm:text-[11px] text-slate-400 block leading-tight truncate">
              All-in-One File Converter &amp; AI SEO Suite
            </span>
          </div>
        </Link>

        {/* Center / Right: Desktop Hover Dropdown Menus */}
        <nav
          aria-label="Global SaaS Navigation"
          className="hidden lg:flex items-center gap-1"
        >
          {NAV_CATEGORIES.map((category) => (
            <div key={category.title} className="relative group">
              <button
                type="button"
                className="px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-300 group-hover:text-white group-hover:bg-slate-800/80 transition flex items-center gap-1.5"
              >
                <span>{category.title}</span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 group-hover:text-indigo-400 group-hover:rotate-180 transition-transform duration-200" />
              </button>

              {/* Dropdown Panel */}
              <div
                className={`invisible opacity-0 translate-y-1 group-hover:visible group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-150 ease-out absolute left-0 top-full pt-2 z-50 ${
                  category.twoColumn ? "w-[540px]" : "w-72"
                }`}
              >
                <div className="bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl shadow-black/60 p-2">
                  <div
                    className={
                      category.twoColumn
                        ? "grid grid-cols-2 gap-1"
                        : "space-y-1"
                    }
                  >
                    {category.items.map((item) => (
                      <Link
                        key={item.label}
                        href={item.href}
                        className="flex items-start gap-2.5 p-2 rounded-xl hover:bg-slate-800/90 transition group/item"
                      >
                        <div className="p-2 rounded-lg bg-slate-950 border border-slate-800 group-hover/item:border-indigo-500/40 transition shrink-0 mt-0.5">
                          {item.icon}
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-slate-100 group-hover/item:text-indigo-300 transition flex items-center gap-1">
                            <span className="truncate">{item.label}</span>
                          </div>
                          <p className="text-[11px] text-slate-400 leading-snug mt-0.5 line-clamp-1">
                            {item.description}
                          </p>
                        </div>
                      </Link>
                    ))}
                  </div>

                  {category.footerLink && (
                    <div className="mt-2 pt-2 border-t border-slate-800/90 px-2 pb-1">
                      <Link
                        href={category.footerLink.href}
                        className="flex items-center justify-between px-3 py-2 rounded-xl bg-indigo-600/15 hover:bg-indigo-600 text-indigo-300 hover:text-white border border-indigo-500/30 text-xs font-bold transition"
                      >
                        <span>{category.footerLink.label} →</span>
                      </Link>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
          <Link
            href="/blog"
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition ${
              isBlogActive
                ? "text-white bg-slate-800/90 border border-slate-700"
                : "text-slate-300 hover:text-white hover:bg-slate-800/80"
            }`}
          >
            Blog
          </Link>
        </nav>

        {/* Right: Quick Action CTA Buttons (Desktop) */}
        <div className="hidden lg:flex items-center gap-2.5">
          <Link
            href="/"
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition ${
              isConverterActive
                ? "text-white bg-indigo-600 border-indigo-500 shadow-lg shadow-indigo-600/25"
                : "text-slate-200 bg-slate-800/90 hover:bg-slate-800 border-slate-700/80"
            }`}
          >
            File Converter
          </Link>
          <Link
            href="/tools/youtube-ai-studio"
            className={`px-4 py-2 rounded-xl text-xs font-semibold text-white bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 shadow-lg shadow-indigo-600/25 transition flex items-center gap-1.5 ${
              isYouTubeActive ? "ring-2 ring-rose-400/70" : ""
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            YouTube AI Studio
          </Link>
        </div>

        {/* Mobile Hamburger Button */}
        <button
          type="button"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={mobileMenuOpen}
          className="lg:hidden p-2.5 rounded-xl bg-slate-800/90 hover:bg-slate-800 text-slate-200 border border-slate-700/80 transition"
        >
          {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>
      </header>

      {/* Mobile Backdrop Overlay & Solid Fixed Drawer (Rendered Outside <header> to Avoid backdrop-blur Containing Block Trap) */}
      {mobileMenuOpen && (
        <>
          <div
            aria-hidden="true"
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden fixed inset-0 bg-black/60 backdrop-blur-sm z-[998]"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation menu"
            className="lg:hidden fixed top-16 left-0 right-0 max-h-[calc(100dvh-4rem)] bg-slate-950 border-t border-b border-slate-800 shadow-2xl overflow-y-auto z-[999] p-5 space-y-4"
          >
            <div className="grid grid-cols-3 gap-2 pb-2 border-b border-slate-800">
              <Link
                href="/"
                onClick={() => setMobileMenuOpen(false)}
                className={`p-3 rounded-xl border text-xs font-bold text-center flex items-center justify-center gap-1.5 ${
                  isConverterActive
                    ? "bg-indigo-600 border-indigo-400 text-white"
                    : "bg-indigo-600/20 border-indigo-500/40 text-indigo-200"
                }`}
              >
                <FileVideo className="w-4 h-4 text-indigo-400" />
                Converter
              </Link>
              <Link
                href="/tools/youtube-ai-studio"
                onClick={() => setMobileMenuOpen(false)}
                className={`p-3 rounded-xl border text-xs font-bold text-center flex items-center justify-center gap-1.5 ${
                  isYouTubeActive
                    ? "bg-rose-600 border-rose-400 text-white"
                    : "bg-rose-600/20 border-rose-500/40 text-rose-200"
                }`}
              >
                <Youtube className="w-4 h-4 text-rose-400" />
                YouTube AI
              </Link>
              <Link
                href="/blog"
                onClick={() => setMobileMenuOpen(false)}
                className={`p-3 rounded-xl border text-xs font-bold text-center flex items-center justify-center gap-1.5 ${
                  isBlogActive
                    ? "bg-emerald-600 border-emerald-400 text-white"
                    : "bg-emerald-600/20 border-emerald-500/40 text-emerald-200"
                }`}
              >
                <FileText className="w-4 h-4 text-emerald-400" />
                Blog
              </Link>
            </div>

            <div className="space-y-2.5">
              {NAV_CATEGORIES.map((category) => {
                const isOpen = openMobileCategory === category.title;
                return (
                  <div
                    key={category.title}
                    className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => toggleMobileCategory(category.title)}
                      aria-expanded={isOpen}
                      className="w-full px-4 py-3.5 text-left flex items-center justify-between text-sm font-bold text-slate-100"
                    >
                      <span>{category.title}</span>
                      <ChevronDown
                        className={`w-4 h-4 text-slate-400 transition-transform ${
                          isOpen ? "rotate-180 text-indigo-400" : ""
                        }`}
                      />
                    </button>

                    {isOpen && (
                      <div className="px-3 pb-3 pt-1 space-y-1 border-t border-slate-800/70">
                        {category.items.map((item) => (
                          <Link
                            key={item.label}
                            href={item.href}
                            onClick={() => setMobileMenuOpen(false)}
                            className="flex items-center justify-between gap-3 p-2.5 rounded-xl hover:bg-slate-800/80 transition"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="p-2 rounded-lg bg-slate-950 border border-slate-800 shrink-0">
                                {item.icon}
                              </div>
                              <div className="min-w-0">
                                <div className="text-xs font-semibold text-slate-100">
                                  {item.label}
                                </div>
                                <div className="text-[11px] text-slate-400 truncate">
                                  {item.description}
                                </div>
                              </div>
                            </div>
                            <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          </Link>
                        ))}
                        {category.footerLink && (
                          <div className="pt-2 mt-1 border-t border-slate-800/70">
                            <Link
                              href={category.footerLink.href}
                              onClick={() => setMobileMenuOpen(false)}
                              className="flex items-center justify-between px-3 py-2.5 rounded-xl bg-indigo-600/15 hover:bg-indigo-600 text-indigo-300 hover:text-white border border-indigo-500/30 text-xs font-bold transition"
                            >
                              <span>{category.footerLink.label} →</span>
                            </Link>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}
    </>
  );
}
