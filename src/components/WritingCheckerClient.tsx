"use client";

import React, { useState } from "react";
import {
  analyzeWriting,
  AI_DISCLAIMER_TEXT,
  MAX_WRITING_CHECKER_CHARS,
  type WritingAnalysisResult,
} from "@/lib/writingCheckerUtils";
import {
  FileCheck2,
  Trash2,
  ShieldCheck,
  Sparkles,
  BookOpen,
  GraduationCap,
  AlignLeft,
  BarChart3,
  Repeat,
  AlertTriangle,
  MessageSquareWarning,
  Info,
  Lightbulb,
  CheckCircle2,
} from "lucide-react";

const SAMPLE_DRAFT = `In today's world, it is important to note that clear writing is crucial for keeping readers on your page. When a blog post is packed with long, complicated explanations that were written without editing, readers quickly lose focus and leave before reaching the main takeaway.

Short sentences create momentum. They help your audience scan key points on mobile screens without getting tired. Medium-length sentences add context and explain why an idea matters to the reader.

Furthermore, passive phrasing is often used when writers feel unsure about who did the work. The final draft was reviewed by the editor, and several generic phrases were removed. Ultimately, direct verbs make every paragraph sharper, clearer, and easier to trust.`;

export default function WritingCheckerClient() {
  const [text, setText] = useState<string>("");
  const [result, setResult] = useState<WritingAnalysisResult | null>(null);
  const [validationMsg, setValidationMsg] = useState<string | null>(null);

  const charCount = text.length;
  const remainingChars = MAX_WRITING_CHECKER_CHARS - charCount;

  const handleAnalyze = () => {
    if (!text.trim()) {
      setValidationMsg("Please paste or type some text before analyzing.");
      setResult(null);
      return;
    }
    setValidationMsg(null);
    setResult(analyzeWriting(text));
  };

  const handleClear = () => {
    setText("");
    setResult(null);
    setValidationMsg(null);
  };

  const handleLoadSample = () => {
    setText(SAMPLE_DRAFT);
    setValidationMsg(null);
    setResult(analyzeWriting(SAMPLE_DRAFT));
  };

  const fleschBadgeClass = (tone: WritingAnalysisResult["fleschTone"]) => {
    switch (tone) {
      case "emerald":
        return "bg-emerald-500/15 text-emerald-300 border-emerald-500/30";
      case "cyan":
        return "bg-cyan-500/15 text-cyan-300 border-cyan-500/30";
      case "amber":
        return "bg-amber-500/15 text-amber-300 border-amber-500/30";
      case "rose":
        return "bg-rose-500/15 text-rose-300 border-rose-500/30";
    }
  };

  const fleschBarWidth = result
    ? Math.min(100, Math.max(0, result.fleschReadingEase))
    : 0;

  return (
    <div className="space-y-6">
      {/* Privacy Banner */}
      <div className="bg-emerald-500/10 border border-emerald-500/25 rounded-xl px-4 py-3 flex items-center justify-center gap-2.5 text-center">
        <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
        <p className="text-xs sm:text-sm font-medium text-emerald-300">
          100% Browser-Local &amp; Private: Your writing stays on your device—no API calls, no uploads, and no text storage.
        </p>
      </div>

      {/* Input Card */}
      <div className="bg-slate-900/75 border border-slate-800 rounded-2xl p-4 sm:p-6 space-y-4 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label
            htmlFor="writing-checker-textarea"
            className="text-xs sm:text-sm font-semibold text-slate-200 flex items-center gap-2"
          >
            <FileCheck2 className="w-4 h-4 text-cyan-400" />
            Paste or write your text below
          </label>
          <div className="flex items-center gap-3 text-xs">
            <span
              className={`font-mono font-medium ${
                remainingChars < 500 ? "text-amber-300" : "text-slate-400"
              }`}
              aria-live="polite"
            >
              {charCount.toLocaleString()} /{" "}
              {MAX_WRITING_CHECKER_CHARS.toLocaleString()} chars
            </span>
          </div>
        </div>

        <textarea
          id="writing-checker-textarea"
          aria-label="Text to analyze for writing quality and readability"
          value={text}
          maxLength={MAX_WRITING_CHECKER_CHARS}
          onChange={(e) => {
            setText(e.target.value.slice(0, MAX_WRITING_CHECKER_CHARS));
            if (validationMsg) setValidationMsg(null);
          }}
          rows={9}
          placeholder="Paste your blog post, essay, email, or YouTube script here (up to 10,000 characters), then click Analyze Text..."
          className="w-full rounded-xl bg-slate-950 border border-slate-700/90 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/40 focus:outline-none px-4 py-3.5 text-sm text-slate-100 placeholder:text-slate-400 leading-relaxed resize-y"
        />

        {validationMsg && (
          <div
            role="alert"
            className="text-xs text-amber-200 bg-amber-500/10 border border-amber-500/30 rounded-lg px-3.5 py-2.5 flex items-center gap-2"
          >
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
            <span>{validationMsg}</span>
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleAnalyze}
              className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-600 hover:from-indigo-500 hover:to-cyan-500 text-white text-sm font-bold shadow-lg shadow-indigo-600/25 transition flex items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
            >
              <Sparkles className="w-4 h-4" />
              Analyze Text
            </button>

            <button
              type="button"
              onClick={handleClear}
              disabled={!text && !result}
              className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-45 disabled:cursor-not-allowed text-slate-200 text-sm font-semibold border border-slate-700 transition flex items-center justify-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
            >
              <Trash2 className="w-4 h-4" />
              Clear
            </button>
          </div>

          <button
            type="button"
            onClick={handleLoadSample}
            className="text-xs font-medium text-cyan-300 hover:text-cyan-200 underline underline-offset-4 self-start sm:self-center transition"
          >
            Try with a sample draft
          </button>
        </div>
      </div>

      {/* Results Dashboard */}
      {result && result.wordCount > 0 && (
        <section
          aria-labelledby="analysis-results-heading"
          className="space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2
              id="analysis-results-heading"
              className="text-lg sm:text-xl font-bold text-white flex items-center gap-2"
            >
              <BarChart3 className="w-5 h-5 text-indigo-400" />
              Readability &amp; Style Report
            </h2>
            <span className="text-xs text-slate-400">
              Analyzed {result.wordCount.toLocaleString()} words across{" "}
              {result.sentenceCount.toLocaleString()}{" "}
              {result.sentenceCount === 1 ? "sentence" : "sentences"}
            </span>
          </div>

          {/* Primary 4 Metric Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* 1. Word & Sentence Count */}
            <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 flex flex-col justify-between gap-3">
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-indigo-300">
                  <span>Words &amp; Sentences</span>
                  <AlignLeft className="w-4 h-4 text-indigo-400" />
                </div>
                <div className="flex items-baseline gap-3">
                  <div>
                    <span className="text-2xl sm:text-3xl font-extrabold text-white font-mono">
                      {result.wordCount.toLocaleString()}
                    </span>
                    <span className="text-xs text-slate-400 ml-1">words</span>
                  </div>
                  <span className="text-slate-600">/</span>
                  <div>
                    <span className="text-xl sm:text-2xl font-bold text-cyan-300 font-mono">
                      {result.sentenceCount.toLocaleString()}
                    </span>
                    <span className="text-xs text-slate-400 ml-1">
                      {result.sentenceCount === 1 ? "sent." : "sents."}
                    </span>
                  </div>
                </div>
              </div>
              <p className="text-xs text-slate-300 border-t border-slate-800/80 pt-2.5 flex items-start gap-1.5">
                <Lightbulb className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                <span>
                  {result.wordCount < 50
                    ? "Add a few more sentences for a more representative readability score."
                    : "Break long sections with clear subheadings every 150–300 words."}
                </span>
              </p>
            </div>

            {/* 2. Flesch Reading Ease */}
            <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 flex flex-col justify-between gap-3">
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-cyan-300">
                  <span>Flesch Reading Ease</span>
                  <BookOpen className="w-4 h-4 text-cyan-400" />
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-2xl sm:text-3xl font-extrabold text-white font-mono">
                    {result.fleschReadingEase}
                  </span>
                  <span
                    className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${fleschBadgeClass(
                      result.fleschTone
                    )}`}
                  >
                    {result.fleschLabel}
                  </span>
                </div>
                <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-indigo-500 to-cyan-400 transition-all duration-300"
                    style={{ width: `${fleschBarWidth}%` }}
                  />
                </div>
              </div>
              <p className="text-xs text-slate-300 border-t border-slate-800/80 pt-2.5 flex items-start gap-1.5">
                <Lightbulb className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                <span>{result.fleschTip}</span>
              </p>
            </div>

            {/* 3. Flesch-Kincaid Grade Level */}
            <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 flex flex-col justify-between gap-3">
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-indigo-300">
                  <span>Grade Level</span>
                  <GraduationCap className="w-4 h-4 text-indigo-400" />
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl sm:text-3xl font-extrabold text-white font-mono">
                    {result.fleschKincaidGrade}
                  </span>
                  <span className="text-xs text-slate-400">FK Grade</span>
                </div>
                <p className="text-xs font-medium text-cyan-300">
                  {result.gradeLabel}
                </p>
              </div>
              <p className="text-xs text-slate-300 border-t border-slate-800/80 pt-2.5 flex items-start gap-1.5">
                <Lightbulb className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                <span>{result.gradeTip}</span>
              </p>
            </div>

            {/* 4. Average Sentence Length */}
            <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 flex flex-col justify-between gap-3">
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-cyan-300">
                  <span>Avg Sentence Length</span>
                  <FileCheck2 className="w-4 h-4 text-cyan-400" />
                </div>
                <div className="flex items-baseline gap-1.5">
                  <span className="text-2xl sm:text-3xl font-extrabold text-white font-mono">
                    {result.avgSentenceLength}
                  </span>
                  <span className="text-xs text-slate-400">words / sentence</span>
                </div>
              </div>
              <p className="text-xs text-slate-300 border-t border-slate-800/80 pt-2.5 flex items-start gap-1.5">
                <Lightbulb className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                <span>{result.avgSentenceTip}</span>
              </p>
            </div>
          </div>

          {/* Row 2: Sentence Length Variety Chart + Passive Voice Estimate */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Sentence Length Variety */}
            <div className="lg:col-span-7 bg-slate-900/80 border border-slate-800 rounded-2xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm sm:text-base font-bold text-white flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-cyan-400" />
                  Sentence Length Variety
                </h3>
                <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">
                  {result.sentenceVariety.label}
                </span>
              </div>

              {/* Stacked Distribution Bar */}
              <div
                className="w-full h-3.5 rounded-full bg-slate-800 overflow-hidden flex"
                role="img"
                aria-label={`Sentence length distribution: ${result.sentenceVariety.shortPct}% short, ${result.sentenceVariety.mediumPct}% medium, ${result.sentenceVariety.longPct}% long`}
              >
                {result.sentenceVariety.shortPct > 0 && (
                  <div
                    className="bg-emerald-500 h-full transition-all duration-300"
                    style={{ width: `${result.sentenceVariety.shortPct}%` }}
                  />
                )}
                {result.sentenceVariety.mediumPct > 0 && (
                  <div
                    className="bg-cyan-500 h-full transition-all duration-300"
                    style={{ width: `${result.sentenceVariety.mediumPct}%` }}
                  />
                )}
                {result.sentenceVariety.longPct > 0 && (
                  <div
                    className="bg-amber-500 h-full transition-all duration-300"
                    style={{ width: `${result.sentenceVariety.longPct}%` }}
                  />
                )}
              </div>

              {/* Individual Bucket Bars */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-3 space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-emerald-300">
                      Short (&lt;12 words)
                    </span>
                    <span className="font-mono text-slate-200 font-bold">
                      {result.sentenceVariety.shortCount}
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-emerald-500"
                      style={{ width: `${result.sentenceVariety.shortPct}%` }}
                    />
                  </div>
                  <p className="text-[11px] text-slate-400">
                    {result.sentenceVariety.shortPct}% of sentences
                  </p>
                </div>

                <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-3 space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-cyan-300">
                      Medium (12–20 words)
                    </span>
                    <span className="font-mono text-slate-200 font-bold">
                      {result.sentenceVariety.mediumCount}
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-cyan-500"
                      style={{ width: `${result.sentenceVariety.mediumPct}%` }}
                    />
                  </div>
                  <p className="text-[11px] text-slate-400">
                    {result.sentenceVariety.mediumPct}% of sentences
                  </p>
                </div>

                <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-3 space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-amber-300">
                      Long (&gt;20 words)
                    </span>
                    <span className="font-mono text-slate-200 font-bold">
                      {result.sentenceVariety.longCount}
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-amber-500"
                      style={{ width: `${result.sentenceVariety.longPct}%` }}
                    />
                  </div>
                  <p className="text-[11px] text-slate-400">
                    {result.sentenceVariety.longPct}% of sentences
                  </p>
                </div>
              </div>

              <p className="text-xs text-slate-300 border-t border-slate-800/80 pt-3 flex items-start gap-1.5">
                <Lightbulb className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                <span>{result.sentenceVariety.tip}</span>
              </p>
            </div>

            {/* Passive Voice Estimate */}
            <div className="lg:col-span-5 bg-slate-900/80 border border-slate-800 rounded-2xl p-5 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm sm:text-base font-bold text-white flex items-center gap-2">
                    <MessageSquareWarning className="w-4 h-4 text-indigo-400" />
                    Passive Voice Estimate
                  </h3>
                  <span
                    className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${
                      result.passiveVoicePct > 20
                        ? "bg-amber-500/15 text-amber-300 border-amber-500/30"
                        : "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
                    }`}
                  >
                    {result.passiveVoicePct > 20 ? "High" : "Balanced"}
                  </span>
                </div>

                <div className="flex items-baseline gap-2">
                  <span className="text-3xl font-extrabold text-white font-mono">
                    {result.passiveVoicePct}%
                  </span>
                  <span className="text-xs text-slate-400">
                    of sentences ({result.passiveSentenceCount} of{" "}
                    {result.sentenceCount})
                  </span>
                </div>

                <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-all duration-300 ${
                      result.passiveVoicePct > 20
                        ? "bg-amber-500"
                        : "bg-emerald-500"
                    }`}
                    style={{ width: `${Math.min(100, result.passiveVoicePct)}%` }}
                  />
                </div>

                <p className="text-xs text-slate-400 leading-relaxed">
                  Heuristic estimate based on auxiliary verbs (is, are, was, were, be, been, being, am) followed by regular or irregular past participles. Detected{" "}
                  <strong className="text-slate-200">
                    {result.passiveMatchCount}
                  </strong>{" "}
                  potential passive {result.passiveMatchCount === 1 ? "phrase" : "phrases"}.
                </p>
              </div>

              <p className="text-xs text-slate-300 border-t border-slate-800/80 pt-3 flex items-start gap-1.5">
                <Lightbulb className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                <span>{result.passiveVoiceTip}</span>
              </p>
            </div>
          </div>

          {/* Row 3: Top 10 Repeated Words & Filler / Generic Phrases */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Top 10 Repeated Words */}
            <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm sm:text-base font-bold text-white flex items-center gap-2">
                    <Repeat className="w-4 h-4 text-cyan-400" />
                    Top 10 Repeated Words
                  </h3>
                  <span className="text-[11px] text-slate-400">
                    Stop words excluded
                  </span>
                </div>

                {result.topRepeatedWords.length > 0 ? (
                  <div className="space-y-2">
                    {result.topRepeatedWords.map((item) => {
                      const maxCount = result.topRepeatedWords[0].count || 1;
                      const barPct = Math.max(
                        12,
                        Math.round((item.count / maxCount) * 100)
                      );
                      return (
                        <div
                          key={item.word}
                          className="flex items-center gap-3 text-xs"
                        >
                          <span className="w-28 sm:w-32 truncate font-medium text-slate-200">
                            {item.word}
                          </span>
                          <div className="flex-1 h-2 bg-slate-800 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-gradient-to-r from-indigo-500 to-cyan-500 rounded-full"
                              style={{ width: `${barPct}%` }}
                            />
                          </div>
                          <span className="w-9 text-right font-mono font-bold text-cyan-300">
                            {item.count}×
                          </span>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-xs text-slate-400">
                    Not enough content words yet to rank repetition.
                  </p>
                )}
              </div>

              <p className="text-xs text-slate-300 border-t border-slate-800/80 pt-3 flex items-start gap-1.5">
                <Lightbulb className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                <span>{result.repeatedWordsTip}</span>
              </p>
            </div>

            {/* Filler / Generic Phrases Found */}
            <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm sm:text-base font-bold text-white flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-400" />
                    Filler &amp; Generic Phrases Found
                  </h3>
                  <span
                    className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${
                      result.fillerPhraseTotal > 0
                        ? "bg-amber-500/15 text-amber-300 border-amber-500/30"
                        : "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
                    }`}
                  >
                    {result.fillerPhraseTotal} found
                  </span>
                </div>

                {result.fillerPhrases.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {result.fillerPhrases.map((match) => (
                      <span
                        key={match.phrase}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200"
                      >
                        <span className="font-medium">&ldquo;{match.phrase}&rdquo;</span>
                        <span className="font-mono font-bold text-amber-300 bg-amber-500/20 px-1.5 py-0.5 rounded">
                          {match.count}×
                        </span>
                      </span>
                    ))}
                  </div>
                ) : (
                  <div className="bg-emerald-500/10 border border-emerald-500/25 rounded-xl p-3.5 flex items-center gap-2 text-xs text-emerald-300">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>
                      Great job! None of the tracked filler or generic phrases appeared in your text.
                    </span>
                  </div>
                )}
              </div>

              <p className="text-xs text-slate-300 border-t border-slate-800/80 pt-3 flex items-start gap-1.5">
                <Lightbulb className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                <span>{result.fillerPhrasesTip}</span>
              </p>
            </div>
          </div>

          {/* Mandatory Strict AI-Detection Disclaimer Box */}
          <div
            role="note"
            className="bg-slate-900/90 border border-indigo-500/35 rounded-xl px-4 py-3.5 flex items-start gap-3 text-xs sm:text-sm text-slate-200"
          >
            <Info className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
            <p className="font-medium leading-relaxed">{AI_DISCLAIMER_TEXT}</p>
          </div>
        </section>
      )}
    </div>
  );
}
