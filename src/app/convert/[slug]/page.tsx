import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import {
  Layers,
  HelpCircle,
  ArrowRight,
  Sparkles,
  ListChecks,
  BookOpen,
  ChevronRight,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import BackButton from "@/components/BackButton";
import ClientFileConverter from "@/components/ClientFileConverter";
import MoreToolsStrip from "@/components/MoreToolsStrip";
import {
  CONVERT_PAGE_SLUGS,
  CONVERT_PAGES_DATA,
  getConvertPageBySlug,
} from "@/lib/convertPagesData";

interface ConvertPageProps {
  params: Promise<{ slug: string }>;
}

export const dynamicParams = false;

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
      siteName: "QuickConvert & SEO Tools",
      type: "website",
      images: [
        {
          url: "/og-image-v2.jpg",
          width: 1200,
          height: 630,
          alt: pageData.title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: pageData.title,
      description: pageData.metaDescription,
      images: ["/og-image-v2.jpg"],
    },
  };
}

export default async function ConvertLandingPage({ params }: ConvertPageProps) {
  const { slug } = await params;
  const pageData = getConvertPageBySlug(slug);

  if (!pageData) {
    notFound();
  }

  const siteUrl = "https://www.quickconvertseo.com";
  const currentUrl = `${siteUrl}/convert/${pageData.slug}`;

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

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Home",
        item: `${siteUrl}/`,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Convert",
        item: `${siteUrl}/convert`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: pageData.h1,
        item: currentUrl,
      },
    ],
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
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />

      <main className="w-full flex-1 flex flex-col min-w-0">
        {/* Clean Focused Header — Tool Dropzone Appears Immediately Below H1 */}
        <div className="border-b border-slate-800/80 bg-slate-950/60">
          <div className="max-w-5xl w-full mx-auto px-4 sm:px-6 py-5 flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <BackButton />
              <nav
                aria-label="Breadcrumb"
                className="flex items-center gap-1.5 text-xs text-slate-400"
              >
                <Link href="/" className="hover:text-indigo-300 transition">
                  Home
                </Link>
                <ChevronRight className="w-3.5 h-3.5 text-slate-600 shrink-0" />
                <Link href="/convert" className="hover:text-indigo-300 transition">
                  Convert
                </Link>
                <ChevronRight className="w-3.5 h-3.5 text-slate-600 shrink-0" />
                <span className="text-slate-200 font-medium truncate max-w-[220px] sm:max-w-none">
                  {pageData.h1}
                </span>
              </nav>
            </div>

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
          </div>
        </div>

        {/* Main Tool (First Interactive Element) + 3-Step Guide + 400+ Word Copy + FAQs */}
        <div className="px-4 py-6 sm:px-6 md:p-8 max-w-5xl w-full mx-auto flex-1 space-y-10">
          {/* Lazy-loaded Client Tool pre-selected to defaultOutputFormat */}
          <ClientFileConverter
            defaultOutputFormat={pageData.defaultOutputFormat}
            defaultCompressMode={pageData.defaultCompressMode}
          />

          {/* Format-Specific Disclaimer Note (e.g., PDF to DOCX formatting notice) */}
          {pageData.disclaimerNote && (
            <div
              role="note"
              className="flex items-start gap-3 px-4 py-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs sm:text-sm text-amber-200 leading-relaxed"
            >
              <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <p>{pageData.disclaimerNote}</p>
            </div>
          )}

          {/* 3-Step "How to Convert" Section */}
          <section
            aria-labelledby="how-to-convert-heading"
            className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 sm:p-8 space-y-6"
          >
            <div className="flex items-center gap-2.5 border-b border-slate-800/80 pb-4">
              <ListChecks className="w-5 h-5 text-indigo-400 shrink-0" />
              <h2
                id="how-to-convert-heading"
                className="text-xl sm:text-2xl font-bold text-white tracking-tight"
              >
                {pageData.howToHeading}
              </h2>
            </div>

            <ol className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {pageData.howToSteps.map((step, idx) => (
                <li
                  key={idx}
                  className="bg-slate-950/70 border border-slate-800/80 rounded-xl p-5 flex flex-col gap-2.5"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="w-7 h-7 rounded-full bg-indigo-500/20 border border-indigo-500/40 text-indigo-300 text-xs font-extrabold flex items-center justify-center shrink-0">
                      {idx + 1}
                    </span>
                    <h3 className="text-sm sm:text-base font-bold text-white">
                      {step.title}
                    </h3>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                    {step.detail}
                  </p>
                </li>
              ))}
            </ol>
          </section>

          {/* Optional Tips Section (e.g., Tips for Smaller GIF Files) */}
          {pageData.tipsHeading &&
            pageData.tipsBullets &&
            pageData.tipsBullets.length > 0 && (
              <section
                aria-labelledby="convert-tips-heading"
                className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 sm:p-8 space-y-5"
              >
                <div className="flex items-center gap-2.5 border-b border-slate-800/80 pb-4">
                  <Sparkles className="w-5 h-5 text-emerald-400 shrink-0" />
                  <h2
                    id="convert-tips-heading"
                    className="text-xl sm:text-2xl font-bold text-white tracking-tight"
                  >
                    {pageData.tipsHeading}
                  </h2>
                </div>
                <ul className="space-y-3">
                  {pageData.tipsBullets.map((tip, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-3 bg-slate-950/70 border border-slate-800/80 rounded-xl p-4 text-xs sm:text-sm text-slate-300 leading-relaxed"
                    >
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                      <span>{tip}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

          {/* Unique 400+ Word SEO Guide Section */}
          <section
            aria-labelledby="convert-about-heading"
            className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 sm:p-8 space-y-5"
          >
            <div className="space-y-2 border-b border-slate-800/80 pb-4">
              <div className="flex items-center gap-2.5">
                <Sparkles className="w-5 h-5 text-indigo-400 shrink-0" />
                <h2
                  id="convert-about-heading"
                  className="text-xl sm:text-2xl font-bold text-white tracking-tight"
                >
                  Why Use QuickConvert to {pageData.h1}
                </h2>
              </div>
              <p className="text-sm sm:text-base text-slate-200 font-medium leading-relaxed">
                {pageData.uniqueIntro}
              </p>
            </div>

            <div className="space-y-4 text-sm sm:text-base text-slate-300 leading-7">
              {pageData.content.map((paragraph, idx) => (
                <p key={idx}>{paragraph}</p>
              ))}
            </div>

            {pageData.blogGuideUrl && (
              <div className="pt-4 border-t border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className="p-2 rounded-lg bg-indigo-500/15 border border-indigo-500/30 text-indigo-400 shrink-0 mt-0.5">
                    <BookOpen className="w-4 h-4" />
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-indigo-300">
                      In-Depth Tutorial
                    </p>
                    <p className="text-sm font-medium text-slate-200">
                      {pageData.blogGuideTitle}
                    </p>
                  </div>
                </div>
                <Link
                  href={pageData.blogGuideUrl}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600/20 hover:bg-indigo-600 text-indigo-300 hover:text-white border border-indigo-500/40 text-xs sm:text-sm font-semibold transition shrink-0"
                >
                  <span>{pageData.blogGuideCtaLabel || "Read the full guide"}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            )}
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
                  href="/"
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

          {/* Subtle More Tools Strip */}
          <MoreToolsStrip />
        </div>
      </main>
    </div>
  );
}
