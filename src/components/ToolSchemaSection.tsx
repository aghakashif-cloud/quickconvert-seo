import React from "react";
import Link from "next/link";
import { ChevronRight, HelpCircle } from "lucide-react";

const SITE_URL = "https://www.quickconvertseo.com";

export interface ToolFaqItem {
  question: string;
  answer: string;
}

export function ToolBreadcrumb({
  toolName,
  toolPath,
}: {
  toolName: string;
  toolPath: string;
}) {
  const normalizedPath = toolPath.startsWith("/") ? toolPath : `/${toolPath}`;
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
      {
        "@type": "ListItem",
        position: 3,
        name: toolName,
        item: `${SITE_URL}${normalizedPath}`,
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <nav
        aria-label="Breadcrumb"
        className="flex items-center gap-1.5 text-xs text-slate-400"
      >
        <Link href="/" className="hover:text-indigo-300 transition">
          Home
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
        <Link href="/tools" className="hover:text-indigo-300 transition">
          Tools
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
        <span className="text-slate-200 font-medium truncate max-w-[220px] sm:max-w-none">
          {toolName}
        </span>
      </nav>
    </>
  );
}

export function ToolFaqSection({
  faqs,
  heading = "Frequently Asked Questions",
}: {
  faqs: ToolFaqItem[];
  heading?: string;
}) {
  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: faq.answer,
      },
    })),
  };

  return (
    <section
      aria-labelledby="tool-faq-heading"
      className="mt-8 bg-slate-900/60 border border-slate-800 rounded-2xl p-6 sm:p-8 space-y-5"
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />
      <div className="flex items-center gap-2.5 border-b border-slate-800/80 pb-4">
        <HelpCircle className="w-5 h-5 text-indigo-400 shrink-0" />
        <h2
          id="tool-faq-heading"
          className="text-xl sm:text-2xl font-bold text-white tracking-tight"
        >
          {heading}
        </h2>
      </div>

      <div className="space-y-4">
        {faqs.map((faq, idx) => (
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
  );
}
