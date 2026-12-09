"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import Link from "next/link";
import BackButton from "@/components/BackButton";
import ToolSeoContent from "@/components/ToolSeoContent";
import RelatedToolsStrip from "@/components/RelatedToolsStrip";
import {
  Volume2,
  Mic,
  Download,
  Loader2,
  AlertCircle,
  ShieldCheck,
  Sparkles,
  Globe,
  FileAudio,
  CheckCircle2,
  Trash2,
  BookOpen,
  Gauge,
} from "lucide-react";

interface VoicePreset {
  id: string;
  label: string;
  accent: string;
  voiceId: string;
  lang: string;
  provider: "streamelements" | "google";
  tag?: string;
}

const MAX_CHARS = 2500;

const VOICE_PRESETS: VoicePreset[] = [
  {
    id: "se-brian",
    label: "Brian — Deep British Male",
    accent: "English (UK)",
    voiceId: "Brian",
    lang: "en-GB",
    provider: "streamelements",
    tag: "Most Popular",
  },
  {
    id: "se-matthew",
    label: "Matthew — Warm American Male",
    accent: "English (US)",
    voiceId: "Matthew",
    lang: "en-US",
    provider: "streamelements",
    tag: "YouTube Favorite",
  },
  {
    id: "se-joanna",
    label: "Joanna — Clear American Female",
    accent: "English (US)",
    voiceId: "Joanna",
    lang: "en-US",
    provider: "streamelements",
  },
  {
    id: "se-amy",
    label: "Amy — Crisp British Female",
    accent: "English (UK)",
    voiceId: "Amy",
    lang: "en-GB",
    provider: "streamelements",
  },
  {
    id: "se-joey",
    label: "Joey — Energetic American Male",
    accent: "English (US)",
    voiceId: "Joey",
    lang: "en-US",
    provider: "streamelements",
  },
  {
    id: "se-salli",
    label: "Salli — Friendly American Female",
    accent: "English (US)",
    voiceId: "Salli",
    lang: "en-US",
    provider: "streamelements",
  },
  {
    id: "se-russell",
    label: "Russell — Australian Male",
    accent: "English (AU)",
    voiceId: "Russell",
    lang: "en-AU",
    provider: "streamelements",
  },
  {
    id: "se-nicole",
    label: "Nicole — Australian Female",
    accent: "English (AU)",
    voiceId: "Nicole",
    lang: "en-AU",
    provider: "streamelements",
  },
  {
    id: "se-raveena",
    label: "Raveena — Indian English Female",
    accent: "English (IN)",
    voiceId: "Raveena",
    lang: "en-IN",
    provider: "streamelements",
  },
  {
    id: "g-ur",
    label: "Urdu — اردو (Natural Female)",
    accent: "Urdu (ur)",
    voiceId: "Brian",
    lang: "ur",
    provider: "google",
  },
  {
    id: "g-hi",
    label: "Hindi — हिन्दी (Natural Female)",
    accent: "Hindi (hi)",
    voiceId: "Aditi",
    lang: "hi",
    provider: "google",
  },
  {
    id: "se-zeina",
    label: "Zeina — Arabic (العربية)",
    accent: "Arabic (ar)",
    voiceId: "Zeina",
    lang: "ar",
    provider: "streamelements",
  },
  {
    id: "se-miguel",
    label: "Miguel — Spanish Male (Español)",
    accent: "Spanish (es)",
    voiceId: "Miguel",
    lang: "es",
    provider: "streamelements",
  },
  {
    id: "se-celine",
    label: "Celine — French Female (Français)",
    accent: "French (fr)",
    voiceId: "Celine",
    lang: "fr",
    provider: "streamelements",
  },
  {
    id: "se-hans",
    label: "Hans — German Male (Deutsch)",
    accent: "German (de)",
    voiceId: "Hans",
    lang: "de",
    provider: "streamelements",
  },
  {
    id: "se-ricardo",
    label: "Ricardo — Portuguese Male",
    accent: "Portuguese (pt)",
    voiceId: "Ricardo",
    lang: "pt",
    provider: "streamelements",
  },
  {
    id: "se-filiz",
    label: "Filiz — Turkish Female (Türkçe)",
    accent: "Turkish (tr)",
    voiceId: "Filiz",
    lang: "tr",
    provider: "streamelements",
  },
];

const SAMPLE_SCRIPTS: { label: string; text: string }[] = [
  {
    label: "YouTube Intro Hook",
    text: "Stop spending hours recording voiceovers in a noisy room. In the next sixty seconds, I am going to show you how to turn any written script into a crisp, downloadable MP3 narration—completely free and with zero sign-up required.",
  },
  {
    label: "Shorts / Reels Fact",
    text: "Did you know that over seventy percent of viewers decide whether to keep watching a short video within the first three seconds? A clear, confident voiceover paired with tight pacing is the fastest way to double your audience retention.",
  },
  {
    label: "Product Explainer",
    text: "Meet your new creative workflow. Write your script, choose your favorite narrator voice, and download a clean MP3 audio file in seconds—ready to drop straight into CapCut, Premiere Pro, or YouTube Shorts.",
  },
];

const PLAYBACK_SPEEDS = [0.85, 1.0, 1.1, 1.25, 1.5] as const;

function formatBytes(bytes?: number): string {
  if (!bytes || bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
}

export default function AiVoiceoverPage() {
  const [script, setScript] = useState<string>(SAMPLE_SCRIPTS[0].text);
  const [selectedVoiceId, setSelectedVoiceId] = useState<string>(
    VOICE_PRESETS[0].id
  );
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1.0);

  const [status, setStatus] = useState<"idle" | "generating" | "done" | "error">(
    "idle"
  );
  const [error, setError] = useState<string | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [audioSize, setAudioSize] = useState<number>(0);
  const [generatedVoiceLabel, setGeneratedVoiceLabel] = useState<string>("");

  const audioRef = useRef<HTMLAudioElement | null>(null);

  const selectedVoice = useMemo(
    () =>
      VOICE_PRESETS.find((v) => v.id === selectedVoiceId) || VOICE_PRESETS[0],
    [selectedVoiceId]
  );

  useEffect(() => {
    return () => {
      if (audioUrl) URL.revokeObjectURL(audioUrl);
    };
  }, [audioUrl]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = playbackSpeed;
    }
  }, [playbackSpeed, audioUrl]);

  const wordCount = useMemo(() => {
    const trimmed = script.trim();
    return trimmed ? trimmed.split(/\s+/).length : 0;
  }, [script]);

  const estimatedSeconds = useMemo(() => {
    if (wordCount === 0) return 0;
    return Math.max(1, Math.round((wordCount / 150) * 60));
  }, [wordCount]);

  const handleGenerateAudio = async () => {
    const trimmed = script.trim();
    if (!trimmed) {
      setError("Please type or paste a script before generating audio.");
      return;
    }
    if (trimmed.length > MAX_CHARS) {
      setError(
        `Your script is ${trimmed.length} characters. Please keep it under ${MAX_CHARS} characters per generation.`
      );
      return;
    }

    setStatus("generating");
    setError(null);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 45000);

    try {
      const res = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: trimmed,
          voice: selectedVoice.voiceId,
          lang: selectedVoice.lang,
          provider: selectedVoice.provider,
        }),
        signal: controller.signal,
      });

      const contentType = res.headers.get("content-type") || "";

      if (!res.ok) {
        if (contentType.includes("application/json")) {
          const errData = (await res.json()) as { error?: string };
          throw new Error(
            errData.error ||
              "Failed to generate voiceover audio. Please try again."
          );
        }
        throw new Error(
          "The Text-to-Speech service is temporarily busy. Please try again in a few seconds."
        );
      }

      if (!contentType.includes("audio")) {
        throw new Error(
          "Unexpected response from TTS server. Please try again or pick another voice."
        );
      }

      const audioBlob = await res.blob();
      if (!audioBlob || audioBlob.size === 0) {
        throw new Error(
          "Generated audio file was empty. Please check your script and try again."
        );
      }

      const blobUrl = URL.createObjectURL(audioBlob);
      if (audioUrl) URL.revokeObjectURL(audioUrl);

      setAudioUrl(blobUrl);
      setAudioSize(audioBlob.size);
      setGeneratedVoiceLabel(`${selectedVoice.label} (${selectedVoice.accent})`);
      setStatus("done");
    } catch (err: unknown) {
      const message =
        err instanceof DOMException && err.name === "AbortError"
          ? "The voiceover request timed out. Please try a shorter script or try again."
          : err instanceof Error
          ? err.message
          : "Failed to generate voiceover audio. Please try again.";
      setError(message);
      setStatus("error");
    } finally {
      clearTimeout(timeoutId);
    }
  };

  const downloadFilename = `ai-voiceover-${selectedVoice.voiceId.toLowerCase()}-${Date.now()}.mp3`;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 py-10 px-4 sm:px-6">
      <div className="max-w-5xl mx-auto space-y-8">
        <BackButton />

        {/* Hero Header */}
        <div className="bg-gradient-to-br from-indigo-500/15 via-purple-500/10 to-emerald-500/10 border border-slate-800 rounded-2xl p-6 md:p-8 space-y-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-500/15 border border-indigo-500/30 text-indigo-300 text-xs font-bold">
              <Volume2 className="w-3.5 h-3.5" />
              AI Tools • Free MP3 Voiceover Generator
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-semibold">
              <ShieldCheck className="w-3.5 h-3.5" />
              Direct MP3 Download • Works on Desktop &amp; Mobile
            </span>
          </div>

          <h1 className="text-3xl md:text-4xl font-extrabold text-white tracking-tight">
            AI Voiceover Generator
          </h1>
          <p className="text-slate-300 text-sm md:text-base max-w-3xl leading-relaxed">
            Paste your YouTube, Shorts, Reels, or explainer script, choose a
            narrator voice (Brian, Matthew, Joanna, Amy, Urdu, Hindi, Arabic,
            Spanish &amp; more), listen instantly in the built-in player, and
            download a real <strong>.MP3</strong> audio file for free.
          </p>
        </div>

        {/* Main Studio Card */}
        <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-6 space-y-6 shadow-xl shadow-black/25">
          {/* Script Input Area */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="voiceover-script"
                className="text-sm font-bold text-white flex items-center gap-2"
              >
                <Mic className="w-4 h-4 text-indigo-400" />
                Voiceover Script
              </label>

              <div className="flex flex-wrap items-center gap-2">
                {SAMPLE_SCRIPTS.map((sample) => (
                  <button
                    key={sample.label}
                    type="button"
                    disabled={status === "generating"}
                    onClick={() => setScript(sample.text)}
                    className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-indigo-500/20 hover:text-indigo-200 border border-slate-700 text-[11px] font-semibold text-slate-300 transition disabled:opacity-40"
                  >
                    {sample.label}
                  </button>
                ))}
                <button
                  type="button"
                  disabled={status === "generating" || !script}
                  onClick={() => {
                    setScript("");
                    setError(null);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-rose-500/20 hover:text-rose-300 border border-slate-700 text-[11px] font-semibold text-slate-400 transition flex items-center gap-1 disabled:opacity-40"
                >
                  <Trash2 className="w-3 h-3" />
                  Clear
                </button>
              </div>
            </div>

            <textarea
              id="voiceover-script"
              rows={6}
              maxLength={MAX_CHARS}
              value={script}
              onChange={(e) => setScript(e.target.value)}
              disabled={status === "generating"}
              placeholder="Type or paste your voiceover script here..."
              className="w-full p-4 rounded-xl bg-slate-950/90 border border-slate-800 focus:border-indigo-500 focus:outline-none text-sm md:text-base text-slate-100 leading-relaxed resize-y disabled:opacity-60"
            />

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
              <span>
                {wordCount} words •{" "}
                <span
                  className={
                    script.length > MAX_CHARS * 0.9
                      ? "text-amber-300 font-semibold"
                      : ""
                  }
                >
                  {script.length} / {MAX_CHARS} characters
                </span>
              </span>
              <span className="font-mono text-indigo-300">
                Est. Duration: ~{estimatedSeconds}s
              </span>
            </div>
          </div>

          {/* Voice / Language Selector */}
          <div className="p-4 rounded-xl bg-slate-950/75 border border-slate-800 space-y-2.5">
            <label
              htmlFor="voice-preset-select"
              className="flex items-center gap-1.5 text-xs font-bold text-slate-200"
            >
              <Globe className="w-3.5 h-3.5 text-indigo-400" />
              Select Narrator Voice &amp; Language
            </label>
            <select
              id="voice-preset-select" aria-label="Select AI voice preset"
              value={selectedVoiceId}
              onChange={(e) => setSelectedVoiceId(e.target.value)}
              disabled={status === "generating"}
              className="w-full px-3.5 py-2.5 rounded-lg bg-slate-900 border border-slate-700 text-sm text-white focus:outline-none focus:border-indigo-500 disabled:opacity-50"
            >
              {VOICE_PRESETS.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.label} — {v.accent}
                  {v.tag ? ` ★ ${v.tag}` : ""}
                </option>
              ))}
            </select>
            <p className="text-[11px] text-slate-400">
              Generates a real, universally playable <strong>.MP3</strong> audio
              file directly—no screen recording or browser permission prompts
              required.
            </p>
          </div>

          {/* Generate Voice Button */}
          <button
            type="button"
            onClick={handleGenerateAudio}
            disabled={status === "generating" || !script.trim()}
            className="w-full py-3.5 px-6 rounded-xl bg-gradient-to-r from-indigo-600 via-purple-600 to-rose-600 hover:from-indigo-500 hover:via-purple-500 hover:to-rose-500 disabled:opacity-50 text-white font-bold text-sm md:text-base transition flex items-center justify-center gap-2.5 shadow-lg shadow-indigo-600/25"
          >
            {status === "generating" ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Generating MP3 Voiceover ({selectedVoice.voiceId})...
              </>
            ) : (
              <>
                <Sparkles className="w-5 h-5" />
                Generate Voice
              </>
            )}
          </button>

          {/* Error Banner */}
          {error && (
            <div className="flex items-start gap-3 p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-200 text-xs md:text-sm">
              <AlertCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-bold text-rose-300">
                  Voiceover Generation Failed
                </p>
                <p>{error}</p>
              </div>
            </div>
          )}
        </div>

        {/* HTML5 Audio Player & Direct Download MP3 Card */}
        {audioUrl && (
          <div className="bg-slate-900/80 border border-emerald-500/30 rounded-2xl p-6 space-y-5 shadow-xl shadow-emerald-950/20">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-bold">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  MP3 Voiceover Ready
                </span>
                <h2 className="text-xl font-extrabold text-white">
                  Listen &amp; Download Your Voiceover
                </h2>
                <p className="text-xs text-slate-400 flex items-center gap-2">
                  <FileAudio className="w-3.5 h-3.5 text-emerald-400" />
                  <span>
                    {generatedVoiceLabel} • {formatBytes(audioSize)} (MP3)
                  </span>
                </p>
              </div>

              <a
                href={audioUrl}
                download={downloadFilename}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm transition shadow-lg shadow-emerald-600/25"
              >
                <Download className="w-4 h-4" />
                Download Audio (.MP3)
              </a>
            </div>

            {/* HTML5 Audio Controls Player */}
            <div className="p-4 rounded-xl bg-slate-950/85 border border-slate-800 space-y-3">
              <audio
                ref={audioRef}
                src={audioUrl}
                controls
                autoPlay
                className="w-full"
              />

              {/* Preview Playback Speed */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800/80">
                <span className="text-xs text-slate-400 flex items-center gap-1.5">
                  <Gauge className="w-3.5 h-3.5 text-indigo-400" />
                  Player Preview Speed
                </span>
                <div className="flex items-center gap-1.5">
                  {PLAYBACK_SPEEDS.map((spd) => (
                    <button
                      key={spd}
                      type="button"
                      onClick={() => setPlaybackSpeed(spd)}
                      className={`px-2.5 py-1 rounded-md text-xs font-mono font-bold border transition ${
                        playbackSpeed === spd
                          ? "bg-indigo-600/25 border-indigo-500 text-indigo-200"
                          : "bg-slate-900 border-slate-800 text-slate-400 hover:text-white"
                      }`}
                    >
                      {spd}x
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Helpful Guide Banner */}
        <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <BookOpen className="w-5 h-5 text-purple-400 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-bold text-white">
                How to Generate AI Voiceovers for Free (No Sign-Up Required)
              </p>
              <p className="text-xs text-slate-400 mt-0.5">
                Read our pro script punctuation tips and learn how to mix
                downloaded MP3 voiceovers inside CapCut or Premiere Pro.
              </p>
            </div>
          </div>
          <Link
            href="/blog/how-to-generate-ai-voiceovers-for-free-no-sign-up-required"
            className="shrink-0 px-4 py-2 rounded-xl bg-purple-500/15 hover:bg-purple-500/25 border border-purple-500/30 text-purple-300 text-xs font-bold transition flex items-center gap-1.5"
          >
            <Volume2 className="w-3.5 h-3.5" />
            Read Voiceover Guide
          </Link>
        </div>

        <RelatedToolsStrip currentTool="ai-voiceover" />

        <ToolSeoContent
          toolName="AI Voiceover Generator (Free Text-to-Speech MP3)"
          aboutParagraphs={[
            "Our free AI Voiceover Generator transforms any YouTube script, Shorts hook, presentation narration, or explainer text into a downloadable MP3 audio file—requiring zero sign-ups, zero subscriptions, and zero browser screen-recording workarounds.",
            "Choose from popular narrator voices like Brian (UK), Matthew (US), Joanna (US), Amy (UK), Joey, Russell, Raveena, plus multilingual support for Urdu, Hindi, Arabic, Spanish, French, German, Portuguese, and Turkish. Listen immediately in the HTML5 audio player and click Download Audio to save your .MP3 ready for CapCut or Adobe Premiere Pro.",
          ]}
          howToSteps={[
            {
              title: "Write or Paste Your Script",
              detail:
                "Type up to 2,500 characters into the script editor or load one of the quick creator templates. Long scripts are automatically split into natural sentences and merged into one seamless MP3.",
            },
            {
              title: "Choose Your Narrator Voice & Language",
              detail:
                "Pick from classic British, American, Australian, and Indian English narrators or switch to Urdu, Hindi, Arabic, Spanish, French, German, Portuguese, or Turkish.",
            },
            {
              title: "Generate, Preview & Download MP3",
              detail:
                "Click Generate Voice, preview the narration inside the built-in HTML5 audio player, and click Download Audio (.MP3) to save it straight to your device.",
            },
          ]}
          highlights={[
            "Generates a real, universally playable .MP3 audio file with one click—works on desktop and mobile browsers.",
            "17 narrator voices and languages including Brian (UK), Matthew (US), Joanna (US), Urdu, Hindi, Arabic, and Spanish.",
            "Automatic multi-chunk sentence splitting stitches longer scripts into a single continuous MP3 download.",
            "100% free with zero account login, zero credit cards, and zero watermarks.",
          ]}
        />
      </div>
    </div>
  );
}
