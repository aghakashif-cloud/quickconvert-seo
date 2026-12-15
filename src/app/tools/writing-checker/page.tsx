import React from "react";
import type { Metadata } from "next";
import BackButton from "@/components/BackButton";
import WritingCheckerClient from "@/components/WritingCheckerClient";
import RelatedToolsStrip from "@/components/RelatedToolsStrip";
import {
  ToolBreadcrumb,
  ToolFaqSection,
  type ToolFaqItem,
} from "@/components/ToolSchemaSection";
import { buildPageMetadata } from "@/lib/seo";
import { FileCheck2 } from "lucide-react";

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({
    title: "Free Writing Quality & Readability Checker",
    description:
      "Check word count, Flesch reading ease, grade level, sentence variety, repeated words, filler phrases, and passive voice locally in your browser.",
    path: "/tools/writing-checker",
  });
}

const WRITING_CHECKER_FAQS: ToolFaqItem[] = [
  {
    question: "Is this writing quality and readability checker free and private?",
    answer:
      "Yes. The tool is 100% free with no account required, and every calculation runs locally inside your web browser using JavaScript. Your text is never uploaded to a server, stored in a database, or sent to any third-party API.",
  },
  {
    question: "How are Flesch Reading Ease and Grade Level calculated?",
    answer:
      "Flesch Reading Ease uses the formula 206.835 - 1.015 × (words / sentences) - 84.6 × (syllables / words), where higher scores indicate easier reading. Flesch-Kincaid Grade Level uses 0.39 × (words / sentences) + 11.8 × (syllables / words) - 15.59 to estimate the U.S. school grade needed to understand the passage.",
  },
  {
    question: "Does this tool detect AI-written text?",
    answer:
      "No. This tool measures style and readability—such as sentence length, word repetition, filler phrases, and estimated passive voice. It cannot tell whether text was written by a human or an AI, and it intentionally never outputs an AI-detection score or verdict.",
  },
  {
    question: "What is a good Flesch Reading Ease score for blogs and emails?",
    answer:
      "For most blog posts, newsletters, product pages, and business emails, a Flesch Reading Ease score between 60 and 80 (Standard to Easy, roughly Grade 6 to Grade 9) works best. Technical documentation may naturally score between 45 and 60, while scores below 40 usually benefit from shorter sentences and simpler vocabulary.",
  },
];

export default function WritingCheckerPage() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 py-8 sm:py-10 px-4 sm:px-6">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <BackButton />
          <ToolBreadcrumb
            toolName="Writing Checker"
            toolPath="/tools/writing-checker"
          />
        </div>

        {/* H1 & Concise Intro Directly Above the Interactive Tool */}
        <header className="space-y-2 border-b border-slate-800/80 pb-5">
          <span className="text-xs font-semibold text-cyan-400 uppercase tracking-wider inline-flex items-center gap-1.5">
            <FileCheck2 className="w-4 h-4" />
            Utilities • Client-Side Style &amp; Readability Analyzer
          </span>
          <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-white tracking-tight">
            Free Writing Quality &amp; Readability Checker
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 max-w-3xl leading-relaxed">
            Analyze readability scores, grade level, sentence length variety, repeated words, filler phrases, and estimated passive voice instantly in your browser—with zero uploads.
          </p>
        </header>

        {/* Interactive Client-Side Writing Analyzer */}
        <WritingCheckerClient />

        {/* Related Tools Section */}
        <RelatedToolsStrip currentTool="writing-checker" />

        {/* 400+ Words of Helpful Unique Editorial SEO Content */}
        <article className="mt-8 bg-slate-900/60 border border-slate-800 rounded-2xl p-6 sm:p-8 space-y-5 text-slate-300 text-sm leading-relaxed">
          <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
            How to Improve Your Writing Clarity and Readability
          </h2>
          <p>
            Clear writing is rarely about using impressive vocabulary—it is about helping a busy reader grasp your point on the first pass. Whether you are publishing a blog article, drafting a client proposal, scripting a YouTube video, or writing a cover letter, small structural habits like overly long sentences, overused buzzwords, and heavy passive voice quietly slow readers down. Our Free Writing Quality &amp; Readability Checker evaluates your draft in seconds using transparent, browser-local linguistics formulas so you can spot friction points and tighten your prose before hitting publish.
          </p>

          <h3 className="text-base sm:text-lg font-bold text-white pt-1">
            Understanding Flesch Reading Ease and Grade Level
          </h3>
          <p>
            Two of the most widely trusted readability benchmarks are the Flesch Reading Ease score and the Flesch-Kincaid Grade Level. Both formulas weigh two simple factors: average sentence length (words per sentence) and average word complexity (syllables per word). A score between 60 and 80 signals clean, approachable prose that flows comfortably on mobile screens as well as desktops. If your draft scores below 50 or climbs above Grade 12, you do not need to dumb down your ideas—simply break 30-word sentences into two focused thoughts and swap unnecessarily dense phrasing for everyday words.
          </p>

          <h3 className="text-base sm:text-lg font-bold text-white pt-1">
            Why Sentence Variety Matters for Reader Engagement
          </h3>
          <p>
            Even grammatically spotless paragraphs feel robotic when every sentence has the exact same length. Strong editors mix short, punchy sentences under 12 words with medium 12–20 word sentences that carry supporting detail, using longer sentences sparingly for nuance or storytelling. Our sentence variety distribution chart makes rhythm visible at a glance so you can spot monotonous blocks of text or walls of 25-word sentences immediately.
          </p>

          <h3 className="text-base sm:text-lg font-bold text-white pt-1">
            Cutting Filler Phrases, Repetition, and Passive Voice
          </h3>
          <p>
            Stock openers such as &ldquo;in today&apos;s world&rdquo;, &ldquo;it is important to note&rdquo;, or &ldquo;at the end of the day&rdquo; rarely add meaning—cutting them makes your opening line twice as direct. Likewise, reviewing your top 10 repeated content words (with common stop words filtered out) reveals unintentional verbal tics you can replace with sharper, more concrete nouns and verbs. Finally, keeping passive voice under 15–20% ensures readers always know who is taking action, turning vague statements like &ldquo;mistakes were made&rdquo; into clear, accountable sentences.
          </p>

          <h3 className="text-base sm:text-lg font-bold text-white pt-1">
            Style Analysis Is Not AI Detection
          </h3>
          <p>
            Readability metrics and phrase checks are strictly editing aids designed to sharpen clarity, rhythm, and tone. They cannot—and should not—be used to judge whether a human or an AI drafted a passage. Good writing is measured by how clearly it serves the reader, and because this analyzer runs 100% locally in your browser without network requests, you can safely edit private emails, unpublished manuscripts, and confidential business documents with complete peace of mind.
          </p>
        </article>

        {/* 4 Visible FAQs + Matching FAQPage JSON-LD */}
        <ToolFaqSection faqs={WRITING_CHECKER_FAQS} />
      </div>
    </div>
  );
}
