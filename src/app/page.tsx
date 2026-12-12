import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import {
  Layers,
  ShieldCheck,
  Zap,
  HelpCircle,
  Sparkles,
  FileAudio,
  FileVideo,
  Film,
  FileImage,
  Images,
  Minimize2,
} from "lucide-react";
import MoreToolsStrip from "@/components/MoreToolsStrip";
import ToolSeoContent from "@/components/ToolSeoContent";
import ClientFileConverter from "@/components/ClientFileConverter";
import { buildPageMetadata } from "@/lib/seo";

const homeTitle = "Free Online File Converter & AI Tools - QuickConvert";
const homeDescription =
  "Convert video, audio, images, and PDFs for free online. 100% secure client-side conversion. Also generate YouTube titles and tags with AI.";

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({
    title: homeTitle,
    description: homeDescription,
    path: "/",
  });
}

const homepageFaqs = [
  {
    question: "Is this online file converter really free?",
    answer:
      "Yes. QuickConvert is a 100% free online file converter with no subscriptions, no daily conversion caps, no watermarks, and no account registration required. Because all processing runs locally in your browser rather than on expensive cloud servers, every video, audio, image, PDF, and AI tool stays completely free.",
  },
  {
    question: "Can I convert files without uploading them?",
    answer:
      "Yes. QuickConvert lets you convert videos, audio, and PDFs without uploading a single byte to external servers. Powered by FFmpeg WebAssembly, HTML5 Canvas, and pdf-lib, every file is processed directly inside your device's local browser memory and stays 100% private.",
  },
  {
    question: "What formats are supported?",
    answer:
      "QuickConvert supports all major media and document formats: video (MP4, WebM, MOV, MKV, AVI, GIF), audio (MP3, WAV, FLAC, OGG, M4A, AAC), images (PNG, JPG, WebP, AVIF, HEIC, ICO), and documents (PDF, DOCX, TXT). You can also convert video to MP3, turn MP4 clips into animated GIFs, merge PDFs, or transcribe audio directly in your browser.",
  },
  {
    question: "Is QuickConvert 100% secure for confidential PDFs and personal videos?",
    answer:
      "Absolutely. Fast and secure client-side conversion means your personal videos, financial PDFs, client recordings, and family photos never touch a third-party cloud server or get stored in any database. When you close the browser tab, your temporary workspace clears automatically.",
  },
];

export default function HomePage() {
  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: homepageFaqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: faq.answer,
      },
    })),
  };

  const brandSchema = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "QuickConvert & SEO Tools",
    alternateName: "QuickConvert",
    url: "https://www.quickconvertseo.com/",
  };

  return (
    <div className="flex-1 flex flex-col w-full bg-slate-950 text-slate-100">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(brandSchema) }}
      />

      {/* Main Full-Width Content Area */}
      <main className="w-full flex-1 flex flex-col min-w-0">
        {/* Centered Workspace Sub-Header Bar — Converter Appears Immediately Below H1 */}
        <div className="border-b border-slate-800/80 bg-slate-950/60">
          <div className="max-w-5xl w-full mx-auto px-4 sm:px-6 py-5 flex flex-col gap-2">
            <div className="inline-flex items-start sm:items-center gap-2 text-xs font-medium text-indigo-400 leading-snug">
              <Layers className="w-3.5 h-3.5 shrink-0 mt-0.5 sm:mt-0" />
              <span className="break-words">
                Free Online File Converter • 100% Private
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-white tracking-tight leading-tight break-words">
              Free Online File Converter
            </h1>
            <p className="text-sm sm:text-base text-slate-400 max-w-3xl leading-relaxed">
              100% private, client-side conversion in your browser—convert videos, audio, images, and PDFs with zero server uploads.
            </p>
          </div>
        </div>

        {/* Centered Active Tool Workspace */}
        <div className="px-4 py-6 sm:px-6 md:p-8 max-w-5xl w-full mx-auto flex-1">
          <ClientFileConverter />

          {/* Popular Converters Strip */}
          <section
            aria-labelledby="popular-converters-heading"
            className="mt-6 bg-slate-900/40 border border-slate-800/70 rounded-xl px-4 py-3.5 sm:px-5 sm:py-4"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h2
                id="popular-converters-heading"
                className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 shrink-0"
              >
                Popular converters
              </h2>
              <nav
                aria-label="Popular converters"
                className="flex flex-wrap items-center gap-2"
              >
                <Link
                  href="/convert/mp4-to-mp3"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-300 bg-slate-950/60 border border-slate-800/80 hover:text-white hover:bg-slate-800/70 hover:border-indigo-500/40 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                >
                  <FileAudio className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span>MP4 to MP3</span>
                </Link>
                <Link
                  href="/convert/video-to-gif"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-300 bg-slate-950/60 border border-slate-800/80 hover:text-white hover:bg-slate-800/70 hover:border-indigo-500/40 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                >
                  <Film className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                  <span>Video to GIF</span>
                </Link>
                <Link
                  href="/convert/heic-to-jpg"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-300 bg-slate-950/60 border border-slate-800/80 hover:text-white hover:bg-slate-800/70 hover:border-indigo-500/40 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                >
                  <FileImage className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span>HEIC to JPG</span>
                </Link>
                <Link
                  href="/convert/compress-video"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-300 bg-slate-950/60 border border-slate-800/80 hover:text-white hover:bg-slate-800/70 hover:border-indigo-500/40 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                >
                  <Minimize2 className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                  <span>Compress Video</span>
                </Link>
                <Link
                  href="/convert/mov-to-mp4"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-300 bg-slate-950/60 border border-slate-800/80 hover:text-white hover:bg-slate-800/70 hover:border-indigo-500/40 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                >
                  <FileVideo className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                  <span>MOV to MP4</span>
                </Link>
                <Link
                  href="/tools/merge-images"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-300 bg-slate-950/60 border border-slate-800/80 hover:text-white hover:bg-slate-800/70 hover:border-indigo-500/40 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                >
                  <Images className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span>Merge Images</span>
                </Link>
              </nav>
            </div>
          </section>

          <ToolSeoContent
            toolName="QuickConvert Universal File Converter"
            aboutParagraphs={[
              "QuickConvert Universal Client-Side File Converter lets you transform videos, audio tracks, images, PDFs, and Word documents directly inside your web browser without uploading a single byte to external cloud servers. Powered by FFmpeg WebAssembly, HTML5 Canvas, pdf-lib, and mammoth.js, every conversion runs locally on your own device for complete privacy and instant downloads.",
              "Whether you need to convert MP4 to MP3, compress large videos for WhatsApp or Discord, turn iPhone HEIC and WebP photos into standard JPG or PNG files, or convert PDF and DOCX documents, QuickConvert automatically detects your file type and displays every compatible output format along with optional resolution, quality, bitrate, and trim controls.",
            ]}
            howToSteps={[
              {
                title: "Add Your Files",
                detail:
                  "Drag and drop one or multiple video, audio, image, PDF, or document files into the dropzone above.",
              },
              {
                title: "Choose an Output Format",
                detail:
                  "Select your target format (such as MP4, MP3, WebP, JPG, PNG, or PDF) and optionally adjust resolution, bitrate, quality, or trim times.",
              },
              {
                title: "Convert & Download Locally",
                detail:
                  "Click Convert to process files directly in your browser memory, then save the finished output immediately with zero upload wait time.",
              },
            ]}
            highlights={[
              "100% private client-side file conversion—your personal videos, photos, and PDFs never leave your device.",
              "Supports batch file conversion across video (MP4, WebM, MOV, MKV), audio (MP3, WAV, FLAC), images (PNG, JPG, WebP, AVIF, ICO), and documents (PDF, DOCX).",
              "Built-in YouTube Creator Suite including AI Transcriber, Video-to-SEO Generator, YouTube SEO Audit, AI Video Editor, and Thumbnail Downloader.",
              "Completely free with no account registration, no watermarks, and instant browser downloads.",
            ]}
          />

          {/* Why Choose Us — Generic SEO Content Section */}
          <section
            aria-labelledby="why-choose-quickconvert"
            className="mt-10 bg-slate-900/60 border border-slate-800 rounded-2xl p-6 sm:p-8 space-y-6"
          >
            <div className="space-y-2 border-b border-slate-800/80 pb-4">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-indigo-400">
                <Sparkles className="w-3.5 h-3.5" />
                Why Choose QuickConvert
              </div>
              <h2
                id="why-choose-quickconvert"
                className="text-xl sm:text-2xl font-bold text-white tracking-tight"
              >
                The Best Free Online File Converter
              </h2>
            </div>

            <div className="space-y-4 text-sm sm:text-base text-slate-300 leading-7">
              <p>
                Finding a dependable{" "}
                <strong className="text-white font-semibold">
                  free online file converter
                </strong>{" "}
                should never force you to choose between speed, quality, and
                privacy. Most traditional conversion websites require you to wait
                through slow upload queues, cap your file sizes behind paid
                tiers, stamp watermarks on finished media, and store your
                personal files on remote servers. QuickConvert was built from
                the ground up to eliminate every one of those roadblocks with{" "}
                <strong className="text-white font-semibold">
                  fast and secure client-side conversion
                </strong>{" "}
                that runs completely inside your web browser.
              </p>

              <p>
                With QuickConvert, you can{" "}
                <strong className="text-white font-semibold">
                  convert videos, audio, and PDFs without uploading
                </strong>{" "}
                a single file to the cloud. Whether you want to convert video to
                MP3 for a podcast, compress a 4K MP4 clip for email or Discord,
                use our free PDF converter to switch between DOCX and PDF, or
                batch-convert iPhone HEIC and WebP images into universal JPG and
                PNG files, your hardware processes everything locally using
                FFmpeg WebAssembly and modern browser APIs. Because nothing
                travels over the internet, conversions start immediately and
                remain 100% secure even for sensitive contracts, invoices,
                lectures, and private family recordings.
              </p>

              <p>
                Beyond universal file conversion, QuickConvert brings together a
                complete browser-based AI and media toolkit in one clean
                workspace. Turn short clips into crisp animations with our{" "}
                <Link
                  href="/convert/video-to-gif"
                  className="text-indigo-400 hover:text-indigo-300 underline underline-offset-2"
                >
                  Video to GIF Converter
                </Link>
                , generate local speech-to-text transcripts with our{" "}
                <Link
                  href="/tools/ai-transcriber"
                  className="text-indigo-400 hover:text-indigo-300 underline underline-offset-2"
                >
                  AI Audio &amp; Video Transcriber
                </Link>
                , listen to documents with our{" "}
                <Link
                  href="/tools/pdf-to-audiobook"
                  className="text-indigo-400 hover:text-indigo-300 underline underline-offset-2"
                >
                  PDF to Audio Converter
                </Link>
                , or combine documents effortlessly using our{" "}
                <Link
                  href="/tools/merge-pdf"
                  className="text-indigo-400 hover:text-indigo-300 underline underline-offset-2"
                >
                  Merge PDF Tool
                </Link>
                . No sign-ups, no hidden paywalls, and no software downloads—just
                instant, reliable tools ready whenever you need them.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div className="bg-slate-950/70 border border-slate-800/80 rounded-xl p-4 flex items-start gap-3">
                <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-sm font-semibold text-white">
                    100% Secure Zero-Upload Privacy
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-400 mt-1 leading-relaxed">
                    Convert videos, audio, and PDFs without uploading—every byte
                    stays on your own computer or phone from start to finish.
                  </p>
                </div>
              </div>

              <div className="bg-slate-950/70 border border-slate-800/80 rounded-xl p-4 flex items-start gap-3">
                <Zap className="w-5 h-5 text-indigo-400 shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-sm font-semibold text-white">
                    Fast &amp; Secure Client-Side Conversion
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-400 mt-1 leading-relaxed">
                    Skip server queues and bandwidth limits. FFmpeg WebAssembly
                    and native browser engines convert files locally in seconds.
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* Homepage FAQ Section */}
          <section
            aria-labelledby="homepage-faq-heading"
            className="mt-8 bg-slate-900/60 border border-slate-800 rounded-2xl p-6 sm:p-8 space-y-6"
          >
            <div className="flex items-center gap-2.5 border-b border-slate-800/80 pb-4">
              <HelpCircle className="w-5 h-5 text-indigo-400 shrink-0" />
              <h2
                id="homepage-faq-heading"
                className="text-xl sm:text-2xl font-bold text-white tracking-tight"
              >
                Frequently Asked Questions
              </h2>
            </div>

            <div className="space-y-4">
              {homepageFaqs.map((faq, index) => (
                <div
                  key={index}
                  className="bg-slate-950/70 border border-slate-800/80 rounded-xl p-5 space-y-2"
                >
                  <h3 className="text-sm sm:text-base font-semibold text-white">
                    {faq.question}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                    {faq.answer}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* Subtle More Tools Strip */}
          <MoreToolsStrip />
        </div>
      </main>
    </div>
  );
}
