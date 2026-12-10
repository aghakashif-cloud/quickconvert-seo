import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { Zap, ShieldCheck, Cpu, Sparkles, Globe, User } from "lucide-react";
import { buildPageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({
    title: "About Us | QuickConvert & SEO Tools",
    description:
      "Meet Muhammad Kashif from Karachi, Pakistan, creator of QuickConvert & SEO Tools—free, browser-based file conversion and YouTube SEO tools.",
    path: "/about",
  });
}

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 flex flex-col">
      <div className="max-w-4xl mx-auto w-full py-12 px-6 space-y-10">
        {/* Hero Section */}
        <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-8 md:p-10 space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 text-xs font-semibold">
            <Zap className="w-3.5 h-3.5" />
            About QuickConvert &amp; SEO Tools
          </div>
          <h1 className="text-3xl md:text-4xl font-extrabold text-white tracking-tight">
            Built for Creators &amp; Everyday Users — Free &amp; Private
          </h1>
          <p className="text-slate-300 leading-relaxed text-sm md:text-base">
            I&apos;m <strong className="text-white">Muhammad Kashif</strong>, a
            content creator from{" "}
            <strong className="text-white">Karachi, Pakistan</strong>, and the
            person behind{" "}
            <strong className="text-white">QuickConvert &amp; SEO Tools</strong>
            . I&apos;ve been through the same struggles that new YouTubers and
            everyday users face: files that won&apos;t convert, tools that
            upload your private videos to unknown servers, and SEO advice
            that&apos;s hard to act on.
          </p>
          <p className="text-slate-300 leading-relaxed text-sm md:text-base">
            I built this site to solve those problems for others. Everything
            here is free, and the file tools run in your browser, so your files
            stay on your device. If something doesn&apos;t work or you have an
            idea, please reach out through the{" "}
            <Link
              href="/contact"
              className="text-indigo-400 hover:underline font-medium"
            >
              Contact page
            </Link>
            .
          </p>
        </div>

        {/* Core Pillars Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 space-y-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <h2 className="text-lg font-bold text-white">
              Browser-Based File Conversion
            </h2>
            <p className="text-sm text-slate-400 leading-relaxed">
              Instead of uploading your personal videos, audio recordings, PDFs,
              and photos to remote servers, QuickConvert &amp; SEO Tools
              processes your files locally on your device using WebAssembly
              (FFmpeg WASM) and the HTML5 Canvas API. Your files stay on your
              device.
            </p>
          </div>

          <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 space-y-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
              <Sparkles className="w-5 h-5" />
            </div>
            <h2 className="text-lg font-bold text-white">
              Actionable YouTube SEO Tools
            </h2>
            <p className="text-sm text-slate-400 leading-relaxed">
              Our AI YouTube Studio, SEO Audit, and Video-to-SEO utilities turn
              rough video ideas and scripts into practical titles, structured
              descriptions, thumbnail hooks, and search tags you can apply right
              away in YouTube Studio.
            </p>
          </div>

          <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 space-y-3">
            <div className="w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400">
              <Cpu className="w-5 h-5" />
            </div>
            <h2 className="text-lg font-bold text-white">
              Fast, Clean Web Utilities
            </h2>
            <p className="text-sm text-slate-400 leading-relaxed">
              Built with Next.js, TypeScript, and Tailwind CSS, every tool works
              directly in modern desktop and mobile browsers without forcing
              heavy software downloads.
            </p>
          </div>

          <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 space-y-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
              <Globe className="w-5 h-5" />
            </div>
            <h2 className="text-lg font-bold text-white">
              Free Without Paywalls
            </h2>
            <p className="text-sm text-slate-400 leading-relaxed">
              Essential creator and file utilities shouldn&apos;t hide behind
              forced sign-ups or watermarks. Open any tool and get your work
              done immediately.
            </p>
          </div>
        </div>

        {/* Founder Note */}
        <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-8 space-y-4">
          <div className="flex items-center gap-2.5 text-indigo-400 font-semibold text-sm">
            <User className="w-4 h-4" />
            <span>From the Founder — Karachi, Pakistan</span>
          </div>
          <h2 className="text-xl font-bold text-white">
            Feedback, Bug Reports &amp; Tool Ideas
          </h2>
          <p className="text-sm text-slate-400 leading-relaxed">
            QuickConvert &amp; SEO Tools is actively maintained and improved
            based on real user feedback. If a format isn&apos;t converting the
            way you expect, if you spot a bug, or if you want a new tool added,
            send me a note through the{" "}
            <Link
              href="/contact"
              className="text-indigo-400 hover:underline font-medium"
            >
              Contact page
            </Link>
            .
          </p>
        </div>
      </div>
    </div>
  );
}
