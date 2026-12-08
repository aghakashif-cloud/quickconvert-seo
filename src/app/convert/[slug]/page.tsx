import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import {
  Layers,
  ShieldCheck,
  HelpCircle,
  ArrowRight,
  Sparkles,
} from "lucide-react";
import BackButton from "@/components/BackButton";
import QuickToolNav from "@/components/QuickToolNav";
import FileConverterWorkspace from "@/app/tools/file-converter/FileConverterWorkspace";
import {
  CONVERT_PAGE_SLUGS,
  CONVERT_PAGES_DATA,
  getConvertPageBySlug,
} from "@/lib/convertPagesData";

interface ConvertPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  return CONVERT_PAGE_SLUGS.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: ConvertPageProps): Promise<Metadata> {
  const { slug } = await params;
  const pageData = getConvertPageBySlug(slug);

  if (!pageData) {
    return {
      title: "Converter Not Found | QuickConvert",
    };
  }

  const canonicalUrl = `https://www.quickconvertseo.com/convert/${pageData.slug}`;

  return {
    title: pageData.title,
    description: pageData.metaDescription,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title: pageData.title,
      description: pageData.metaDescription,
      url: canonicalUrl,
      siteName: "QuickConvert",
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: pageData.title,
      description: pageData.metaDescription,
    },
  };
}

export default async function ConvertLandingPage({ params }: ConvertPageProps) {
  const { slug } = await params;
  const pageData = getConvertPageBySlug(slug);

  if (!pageData) {
    notFound();
  }

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: pageData.faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: faq.answer,
      },
    })),
  };

  const relatedPages = pageData.relatedSlugs
    .map((s) => CONVERT_PAGES_DATA[s])
    .filter(Boolean);

  return (
    <div className="flex-1 flex flex-col w-full bg-slate-950 text-slate-100">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />

      <main className="w-full flex-1 flex flex-col min-w-0">
        {/* Top Hero Header */}
        <div className="border-b border-slate-800/80 bg-slate-950/60">
          <div className="max-w-5xl w-full mx-auto px-4 sm:px-6 py-6 flex flex-col gap-4">
            <BackButton />

            <div className="flex flex-col gap-2 min-w-0 w-full">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-indigo-400">
                <Layers className="w-3.5 h-3.5 shrink-0" />
                <span>{pageData.badgeLabel}</span>
              </div>
              <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-white tracking-tight leading-tight">
                {pageData.h1}
              </h1>
              <p className="text-sm sm:text-base text-slate-400 max-w-3xl leading-relaxed">
                {pageData.subtitle}
              </p>
            </div>

            <QuickToolNav />
          </div>
        </div>

        {/* Main Tool + Unique SEO Content + FAQs */}
        <div className="px-4 py-6 sm:px-6 md:p-8 max-w-5xl w-full mx-auto flex-1 space-y-10">
          {/* Interactive Converter pre-selected to defaultOutputFormat */}
          <FileConverterWorkspace
            defaultOutputFormat={pageData.defaultOutputFormat}
            defaultCompressMode={pageData.defaultCompressMode}
          />

          {/* Unique 150-200 Word SEO Guide Section */}
          <section
            aria-labelledby="convert-about-heading"
            className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 sm:p-8 space-y-5"
          >
            <div className="flex items-center justify-between gap-3 flex-wrap border-b border-slate-800/80 pb-4">
              <div className="flex items-center gap-2.5">
                <Sparkles className="w-5 h-5 text-indigo-400 shrink-0" />
                <h2
                  id="convert-about-heading"
                  className="text-xl sm:text-2xl font-bold text-white tracking-tight"
                >
                  Why Use QuickConvert to {pageData.h1}?
                </h2>
              </div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-semibold">
                <ShieldCheck className="w-3.5 h-3.5" />
                100% Browser-Local Privacy
              </span>
            </div>

            <div className="space-y-4 text-sm sm:text-base text-slate-300 leading-7">
              {pageData.content.map((paragraph, idx) => (
                <p key={idx}>{paragraph}</p>
              ))}
            </div>
          </section>

          {/* Frequently Asked Questions Section */}
          <section
            aria-labelledby="convert-faq-heading"
            className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 sm:p-8 space-y-6"
          >
            <div className="flex items-center gap-2.5 border-b border-slate-800/80 pb-4">
              <HelpCircle className="w-5 h-5 text-indigo-400 shrink-0" />
              <h2
                id="convert-faq-heading"
                className="text-xl sm:text-2xl font-bold text-white tracking-tight"
              >
                Frequently Asked Questions
              </h2>
            </div>

            <div className="space-y-4">
              {pageData.faqs.map((faq, idx) => (
                <div
                  key={idx}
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

          {/* Related Converters Internal Linking */}
          {relatedPages.length > 0 && (
            <section
              aria-labelledby="related-converters-heading"
              className="bg-slate-900/50 border border-slate-800 rounded-2xl p-6 sm:p-8 space-y-5"
            >
              <div className="flex items-center justify-between gap-4 flex-wrap">
                <h2
                  id="related-converters-heading"
                  className="text-lg sm:text-xl font-bold text-white"
                >
                  Related Free Online Converters
                </h2>
                <Link
                  href="/tools/file-converter"
                  className="text-xs font-semibold text-indigo-400 hover:text-indigo-300 transition"
                >
                  Open Universal File Converter →
                </Link>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {relatedPages.map((rel) => (
                  <Link
                    key={rel.slug}
                    href={`/convert/${rel.slug}`}
                    className="group bg-slate-950/70 hover:bg-slate-900 border border-slate-800 hover:border-indigo-500/50 rounded-xl p-4 flex flex-col justify-between gap-2 transition"
                  >
                    <div>
                      <div className="text-sm font-bold text-white group-hover:text-indigo-300 transition">
                        {rel.h1}
                      </div>
                      <p className="text-xs text-slate-400 mt-1 line-clamp-2">
                        {rel.subtitle}
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-400">
                      Try Free <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>
      </main>
    </div>
  );
}
