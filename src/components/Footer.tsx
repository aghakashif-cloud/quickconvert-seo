import React from "react";
import Link from "next/link";
import { Zap } from "lucide-react";

const POPULAR_CONVERTERS = [
  { label: "MP4 to MP3 Converter", href: "/convert/mp4-to-mp3" },
  { label: "HEIC to JPG Converter", href: "/convert/heic-to-jpg" },
  { label: "PNG to WebP Converter", href: "/convert/png-to-webp" },
  { label: "WebP to JPG Converter", href: "/convert/webp-to-jpg" },
  { label: "PDF to DOCX Converter", href: "/convert/pdf-to-docx" },
  { label: "DOCX to PDF Converter", href: "/convert/docx-to-pdf" },
  { label: "MOV to MP4 Converter", href: "/convert/mov-to-mp4" },
  { label: "Video to GIF Converter", href: "/convert/video-to-gif" },
  { label: "Compress Video", href: "/convert/compress-video" },
  { label: "Compress Image", href: "/convert/compress-image" },
];

export default function Footer() {
  return (
    <footer className="border-t border-slate-800/80 bg-slate-950 text-slate-400">
      <div className="max-w-6xl mx-auto px-6 py-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-8">
        {/* Column 1: Brand, Badges & Copyright */}
        <div className="lg:col-span-5 flex flex-col items-start gap-4">
          <Link href="/" className="flex items-center gap-2 group">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 flex items-center justify-center shadow-sm">
              <Zap className="w-4 h-4 text-white" />
            </div>
            <span className="text-sm font-bold text-slate-100 group-hover:text-indigo-400 transition">
              QuickConvert <span className="text-indigo-400">&amp; SEO Tools</span>
            </span>
          </Link>

          <div className="flex flex-wrap items-center gap-3">
            {/* Product Hunt Featured Social Proof Badge */}
            <a
              href="https://www.producthunt.com/products/quickconvert-seo-tools?embed=true&utm_source=badge-featured&utm_medium=badge&utm_campaign=badge-quickconvert-seo-tools"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center transition-transform hover:scale-[1.02]"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                alt="QuickConvert & SEO Tools - Free Online File Converter & AI YouTube Metadata Generator | Product Hunt"
                width={250}
                height={54}
                loading="lazy"
                decoding="async"
                src="https://api.producthunt.com/widgets/embed-image/v1/featured.svg?post_id=1321214&theme=light&t=1795065974584"
                className="h-10 w-auto aspect-[250/54]"
              />
            </a>

            {/* LaunchBuff Featured Badge */}
            <a
              href="https://launchbuff.com/products/quickconvert-seo-tools-a0061l"
              target="_blank"
              rel="noopener noreferrer"
              title="Featured on LaunchBuff"
              className="inline-flex items-center transition-transform hover:scale-[1.02]"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="https://launchbuff.com/badge-featured-dark.svg"
                alt="Featured on LaunchBuff"
                width={256}
                height={80}
                loading="lazy"
                decoding="async"
                className="h-10 w-auto aspect-[256/80]"
              />
            </a>
          </div>

          <p className="text-xs text-slate-400">
            © {new Date().getFullYear()} QuickConvert &amp; SEO Tools. All rights reserved.
          </p>
        </div>

        {/* Column 2: Popular Converters (All 10 Convert Pages) */}
        <div className="lg:col-span-5 space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-200">
            Popular Converters
          </h2>
          <nav
            aria-label="Popular Converters"
            className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs font-medium"
          >
            {POPULAR_CONVERTERS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="text-slate-400 hover:text-indigo-400 transition"
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>

        {/* Column 3: Essential Legal & Site Navigation */}
        <div className="lg:col-span-2 space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-200">
            Resources
          </h2>
          <nav
            aria-label="Footer Legal Navigation"
            className="flex flex-col gap-2 text-xs font-medium"
          >
            <Link
              href="/"
              className="text-slate-400 hover:text-indigo-400 transition"
            >
              Home
            </Link>
            <Link
              href="/convert"
              className="text-slate-400 hover:text-indigo-400 transition"
            >
              All Converters
            </Link>
            <Link
              href="/tools"
              className="text-slate-400 hover:text-indigo-400 transition"
            >
              All Tools
            </Link>
            <Link
              href="/tools/writing-checker"
              className="text-slate-400 hover:text-indigo-400 transition"
            >
              Writing Checker
            </Link>
            <Link
              href="/blog"
              className="text-slate-400 hover:text-indigo-400 transition"
            >
              Blog
            </Link>
            <Link
              href="/about"
              className="text-slate-400 hover:text-indigo-400 transition"
            >
              About
            </Link>
            <Link
              href="/contact"
              className="text-slate-400 hover:text-indigo-400 transition"
            >
              Contact
            </Link>
            <Link
              href="/privacy-policy"
              className="text-slate-400 hover:text-indigo-400 transition"
            >
              Privacy Policy
            </Link>
            <Link
              href="/terms"
              className="text-slate-400 hover:text-indigo-400 transition"
            >
              Terms
            </Link>
            <Link
              href="/disclaimer"
              className="text-slate-400 hover:text-indigo-400 transition"
            >
              Disclaimer
            </Link>
          </nav>
        </div>
      </div>

      {/* Canonical Brand & Generic Keyword Summary for Search Clarity */}
      <div className="border-t border-slate-800/60">
        <div className="max-w-6xl mx-auto px-6 py-4 text-center lg:text-left">
          <p className="text-xs text-slate-400 leading-relaxed">
            <strong className="text-slate-300 font-semibold">QuickConvert</strong>{" "}
            is your free online file converter and AI tool suite for fast and
            secure client-side conversion—convert videos to MP3, use our free
            PDF converter, and edit media directly in your browser without
            uploading files to external servers.
          </p>
        </div>
      </div>
    </footer>
  );
}
