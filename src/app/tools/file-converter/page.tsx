import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { Layers, HelpCircle, BookOpen } from "lucide-react";
import BackButton from "@/components/BackButton";
import RelatedToolsStrip from "@/components/RelatedToolsStrip";
import ToolSeoContent from "@/components/ToolSeoContent";
import FileConverterWorkspace from "./FileConverterWorkspace";
import { buildPageMetadata } from "@/lib/seo";

const VIDEO_COMPRESSOR_FAQS = [
  {
    question: "How much can I compress a video?",
    answer:
      "On typical 4K smartphone clips and OBS screen recordings, downscaling to crisp 1080p or 720p H.264 MP4 at 1.5–3.0 Mbps routinely shrinks file sizes by 70% to 93%. For example, a 240 MB 4K iPhone recording can drop under 15 MB—easily passing Gmail's 25 MB limit, Outlook's 20 MB cap, and WhatsApp's 16 MB sharing limit.",
  },
  {
    question: "Will compressing ruin the quality?",
    answer:
      "Not when you match resolution to bitrate properly. The key is lowering resolution slightly (such as 4K down to 1080p or 720p) rather than starving a massive 4K frame of bitrate. At 1080p with 2–4 Mbps H.264 MP4 and 128 kbps AAC audio, faces, colors, and UI text stay sharp and clear on phones and desktop monitors.",
  },
  {
    question: "Are my videos uploaded to a server or stamped with a watermark?",
    answer:
      "No—never. Our Universal File Converter & Video Compressor runs FFmpeg WebAssembly 100% locally inside your web browser memory. Your private work demos, client deliverables, and family recordings never leave your device, and every exported MP4 or WebM is completely watermark-free.",
  },
];

const VIDEO_COMPRESSOR_FAQ_LD = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: VIDEO_COMPRESSOR_FAQS.map((faq) => ({
    "@type": "Question",
    name: faq.question,
    acceptedAnswer: {
      "@type": "Answer",
      text: faq.answer,
    },
  })),
};

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({
    title: "Free File Converter & Video Compressor - MP4, MP3 & PDF (No Upload)",
    description:
      "Convert and compress MP4, MOV, WebM, MP3, JPG, WebP, and PDF files locally in your browser without losing quality. 100% private, free, and watermark-free.",
    path: "/",
  });
}

export default function FileConverterPage() {
  return (
    <div className="flex-1 flex flex-col w-full bg-slate-950 text-slate-100">
      <main className="w-full flex-1 flex flex-col min-w-0">
        <div className="border-b border-slate-800/80 bg-slate-950/60">
          <div className="max-w-5xl w-full mx-auto px-4 sm:px-6 py-6 flex flex-col gap-4">
            <div>
              <BackButton />
            </div>

            <div className="flex flex-col gap-2 min-w-0 w-full">
              <div className="inline-flex items-start sm:items-center gap-2 text-xs font-medium text-indigo-400 leading-snug">
                <Layers className="w-3.5 h-3.5 shrink-0 mt-0.5 sm:mt-0" />
                <span className="break-words">
                  100% Client-Side Browser Media &amp; Document Studio
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-white tracking-tight leading-tight break-words">
                Universal Client-Side File Converter
              </h1>
            </div>
          </div>
        </div>

        <div className="px-4 py-6 sm:px-6 md:p-8 max-w-5xl w-full mx-auto flex-1">
          <FileConverterWorkspace />

          <RelatedToolsStrip currentTool="file-converter" />

          {/* FAQPage Structured Data */}
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{
              __html: JSON.stringify(VIDEO_COMPRESSOR_FAQ_LD),
            }}
          />

          {/* Deep 400+ Word SEO Guide: How to Compress Video Without Losing Quality */}
          <section className="mt-8 bg-slate-900/70 border border-slate-800 rounded-2xl p-6 md:p-8 space-y-6">
            <div className="space-y-3">
              <h2 className="text-xl md:text-2xl font-extrabold text-white tracking-tight">
                How to Compress Video Without Losing Quality
              </h2>
              <p className="text-sm text-slate-300 leading-relaxed">
                Modern smartphones and desktop screen recorders capture stunning 4K footage—but they also write massive{" "}
                <strong className="text-white">35 to 60 Mbps</strong> raw bitrates that turn a simple one-minute video into a bloated{" "}
                <strong className="text-white">250 MB to 400 MB</strong> file. The moment you try to attach that recording in Gmail (25 MB limit), Outlook (20 MB limit), Discord (10 MB free limit), or WhatsApp, uploads either bounce outright or get aggressively crushed into blurry blocks. Understanding{" "}
                <strong className="text-white">
                  how to compress video without losing quality
                </strong>{" "}
                lets you shrink giant MP4, MOV, WebM, and MKV files by up to 90% while keeping faces, colors, and on-screen text razor sharp.
              </p>
              <p className="text-sm text-slate-300 leading-relaxed">
                Instead of uploading confidential recordings to slow cloud queues that stamp logos onto your footage, QuickConvert runs real{" "}
                <strong className="text-white">FFmpeg WebAssembly</strong> strictly inside your web browser. The secret to clean, blur-free compression is balancing{" "}
                <strong className="text-white">resolution</strong> and{" "}
                <strong className="text-white">bitrate</strong> together: downscaling an oversized 4K recording to crisp{" "}
                <strong className="text-white">1080p Full HD</strong> or{" "}
                <strong className="text-white">720p HD</strong> at a steady{" "}
                <strong className="text-white">1.5 to 3.5 Mbps H.264 MP4</strong> bitrate eliminates invisible redundant pixel data while keeping every frame sharp on laptops and mobile screens. Based on calculated file sizes, downscaling a 240 MB 4K phone clip to 1080p at 2.2 Mbps yields an estimated 14.8 MB (93% smaller) while preserving crisp visual detail.
              </p>
              <p className="text-sm text-slate-300 leading-relaxed">
                You can also trim dead intro or outro seconds directly inside the{" "}
                <strong className="text-white">Advanced</strong> settings drawer before encoding—cutting unused seconds saves megabytes immediately without touching image quality at all. Need to remove silent pauses automatically across multiple talking-head clips first? Run them through our{" "}
                <Link
                  href="/tools/ai-video-editor"
                  className="text-indigo-400 hover:text-indigo-300 underline underline-offset-4 font-semibold"
                >
                  AI Video Editor
                </Link>{" "}
                or turn a 5-second highlight into an instant loop with our{" "}
                <Link
                  href="/convert/video-to-gif"
                  className="text-indigo-400 hover:text-indigo-300 underline underline-offset-4 font-semibold"
                >
                  Video to GIF Converter
                </Link>
                .
              </p>
            </div>

            <div className="space-y-3">
              <h3 className="text-base md:text-lg font-bold text-white">
                4-Step Local Video Compression Workflow (Zero Uploads, Zero Watermarks)
              </h3>
              <ol className="space-y-2.5 text-sm text-slate-300 list-decimal list-inside leading-relaxed">
                <li>
                  <strong className="text-white">Drop your video file(s):</strong> Drag one or multiple MP4, MOV, MKV, AVI, or WebM files into the converter above. Everything stays strictly on your own device.
                </li>
                <li>
                  <strong className="text-white">Select MP4 or WebM output:</strong> Pick <strong className="text-white">MP4 (H.264)</strong> for universal playback across email, phones, and YouTube, or <strong className="text-white">WebM</strong> for ultra-fast website banners.
                </li>
                <li>
                  <strong className="text-white">Set resolution, bitrate &amp; trim points:</strong> Open <strong className="text-white">Advanced</strong> to choose 1080p or 720p, pick 2 Mbps or Auto bitrate (aiming under 18 MB for Gmail/Outlook), and optionally trim start/end timestamps.
                </li>
                <li>
                  <strong className="text-white">Convert &amp; download locally:</strong> Click <strong className="text-white">Convert</strong>, inspect your exact before-and-after MB savings right on the card, and save your sharp, watermark-free video instantly.
                </li>
              </ol>
            </div>

            <div className="pt-4 border-t border-slate-800/80 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <BookOpen className="w-5 h-5 text-indigo-400 shrink-0 mt-0.5" />
                <p className="text-xs md:text-sm text-slate-400">
                  Want exact bitrate tables for Gmail 25MB, Outlook 20MB, WhatsApp, and OBS 4K screen recordings? Read our full video compression playbook.
                </p>
              </div>
              <Link
                href="/blog/how-to-compress-video-files-for-free-without-losing-quality"
                className="shrink-0 px-4 py-2 rounded-xl bg-indigo-500/15 hover:bg-indigo-500/25 border border-indigo-500/30 text-indigo-300 text-xs font-bold transition"
              >
                Read Compression Guide
              </Link>
            </div>
          </section>

          {/* FAQ Section */}
          <section
            aria-labelledby="video-compressor-faq-heading"
            className="mt-6 bg-slate-900/70 border border-slate-800 rounded-2xl p-6 md:p-8 space-y-5"
          >
            <div className="flex items-center gap-2.5">
              <HelpCircle className="w-5 h-5 text-indigo-400 shrink-0" />
              <h2
                id="video-compressor-faq-heading"
                className="text-xl md:text-2xl font-extrabold text-white tracking-tight"
              >
                Frequently Asked Questions: Video Compression
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {VIDEO_COMPRESSOR_FAQS.map((faq) => (
                <div
                  key={faq.question}
                  className="p-5 rounded-xl bg-slate-950/80 border border-slate-800 space-y-2"
                >
                  <h3 className="text-sm md:text-base font-bold text-white leading-snug">
                    {faq.question}
                  </h3>
                  <p className="text-xs md:text-sm text-slate-400 leading-relaxed">
                    {faq.answer}
                  </p>
                </div>
              ))}
            </div>
          </section>

          <ToolSeoContent
            toolName="Universal Client-Side File Converter"
            aboutParagraphs={[
              "The Universal Client-Side File Converter lets you convert and compress videos, audio files, images, PDFs, and Word documents directly inside your web browser without uploading private files to external cloud servers. Built with FFmpeg WebAssembly, HTML5 Canvas, pdf-lib, PDF.js, and mammoth.js, every conversion runs locally on your own device for complete privacy and instant downloads.",
              "Whether you need to convert MP4 to MP3, compress large videos for WhatsApp or Discord, turn modern WebP and AVIF photos into JPG or PNG, or transform PDF and DOCX files, QuickConvert automatically detects each file's true format and gives you granular controls for quality, resolution, bitrate, resizing, and video trimming.",
            ]}
            howToSteps={[
              {
                title: "Drop One or Multiple Files",
                detail:
                  "Drag and drop video, audio, image, PDF, or document files into the upload zone above for automatic magic-byte format detection.",
              },
              {
                title: "Select Output Format & Options",
                detail:
                  "Pick your target format (MP4, WebM, MP3, WAV, PNG, JPG, WebP, PDF, TXT) and optionally adjust resolution, bitrate, quality, or trim points.",
              },
              {
                title: "Convert & Save Locally",
                detail:
                  "Click Convert to run the conversion locally inside your browser memory, then download your finished files immediately with zero upload queues.",
              },
            ]}
            highlights={[
              "Zero server uploads: your private videos, audio tracks, photos, and PDFs never leave your device.",
              "Batch conversion across video (MP4, WebM, MOV, MKV, GIF), audio (MP3, WAV, OGG, FLAC), images (PNG, JPG, WebP, AVIF, ICO), and documents (PDF, DOCX).",
              "Built-in video compressor, image quality slider, custom dimensions, and clip start/end trimming.",
              "100% free with no account sign-up, no file watermarks, and instant browser downloads.",
            ]}
          />
        </div>
      </main>
    </div>
  );
}
