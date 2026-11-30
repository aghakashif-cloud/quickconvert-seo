"use client";

import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import Link from "next/link";
import BackButton from "@/components/BackButton";
import ToolSeoContent from "@/components/ToolSeoContent";
import { FFmpeg } from "@ffmpeg/ffmpeg";
import { fetchFile, toBlobURL } from "@ffmpeg/util";
import {
  Volume2,
  Mic,
  Play,
  Square,
  Download,
  Loader2,
  AlertTriangle,
  AlertCircle,
  ShieldCheck,
  Sparkles,
  Globe,
  Sliders,
  FileAudio,
  CheckCircle2,
  Trash2,
  Radio,
  BookOpen,
} from "lucide-react";

interface VoiceOption {
  name: string;
  lang: string;
  voiceURI: string;
  localService: boolean;
  isRecommended: boolean;
}

const SAMPLE_SCRIPTS: { label: string; text: string }[] = [
  {
    label: "YouTube Intro Hook",
    text: "Stop spending hours recording voiceovers in a noisy room. In the next sixty seconds, I am going to show you how to turn any written script into a crisp, studio-paced narration right inside your browser—completely free and with zero software installs.",
  },
  {
    label: "Shorts / Reels Fact",
    text: "Did you know that over seventy percent of viewers decide whether to keep watching a short video within the first three seconds? A clear, confident voiceover paired with tight pacing is the fastest way to double your audience retention.",
  },
  {
    label: "Product Explainer",
    text: "Meet your new creative workflow. Upload your footage, trim awkward pauses automatically, and add clean narration in seconds—all processed privately on your own computer without uploading a single megabyte to external servers.",
  },
];

function formatBytes(bytes?: number): string {
  if (!bytes || bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
}

/**
 * Splits long scripts into sentence-sized chunks (~180 chars max) so Chrome's
 * native speechSynthesis engine never silently stalls after ~15 seconds.
 */
function splitScriptIntoChunks(text: string): string[] {
  const cleaned = text.replace(/\s+/g, " ").trim();
  if (!cleaned) return [];

  const rawSentences = cleaned.match(/[^.!?؟۔]+[.!?؟۔]*|\S+/g) || [cleaned];
  const chunks: string[] = [];
  let buffer = "";

  for (const sentence of rawSentences) {
    const s = sentence.trim();
    if (!s) continue;
    if ((buffer + " " + s).trim().length <= 180) {
      buffer = (buffer + " " + s).trim();
    } else {
      if (buffer) chunks.push(buffer);
      if (s.length <= 180) {
        buffer = s;
      } else {
        // Split very long run-on sentences cleanly by words
        const words = s.split(" ");
        let wordBuf = "";
        for (const w of words) {
          if ((wordBuf + " " + w).trim().length <= 170) {
            wordBuf = (wordBuf + " " + w).trim();
          } else {
            if (wordBuf) chunks.push(wordBuf);
            wordBuf = w;
          }
        }
        buffer = wordBuf;
      }
    }
  }
  if (buffer) chunks.push(buffer);
  return chunks;
}

export default function AiVoiceoverPage() {
  const [script, setScript] = useState<string>(SAMPLE_SCRIPTS[0].text);
  const [voices, setVoices] = useState<VoiceOption[]>([]);
  const [languageFilter, setLanguageFilter] = useState<string>("all");
  const [selectedVoiceURI, setSelectedVoiceURI] = useState<string>("");

  const [rate, setRate] = useState<number>(1.0);
  const [pitch, setPitch] = useState<number>(1.0);
  const [volume, setVolume] = useState<number>(1.0);

  const [speechSupported, setSpeechSupported] = useState<boolean>(true);
  const [status, setStatus] = useState<
    "idle" | "previewing" | "recording" | "done" | "error"
  >("idle");
  const [activeChunkIndex, setActiveChunkIndex] = useState<number>(-1);
  const [totalChunks, setTotalChunks] = useState<number>(0);
  const [statusMessage, setStatusMessage] = useState<string>(
    "Enter your script, choose a voice & language, and click Generate Voice."
  );
  const [error, setError] = useState<string | null>(null);

  // Recorded audio outputs (WebM + optional on-demand MP3 via FFmpeg WASM)
  const [webmBlob, setWebmBlob] = useState<Blob | null>(null);
  const [webmUrl, setWebmUrl] = useState<string | null>(null);
  const [mp3Url, setMp3Url] = useState<string | null>(null);
  const [mp3Size, setMp3Size] = useState<number>(0);
  const [convertingMp3, setConvertingMp3] = useState<boolean>(false);

  const rawVoicesRef = useRef<SpeechSynthesisVoice[]>([]);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const displayStreamRef = useRef<MediaStream | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const cancelledRef = useRef<boolean>(false);
  const ffmpegRef = useRef<FFmpeg | null>(null);

  const releaseFFmpeg = useCallback(() => {
    if (ffmpegRef.current) {
      try {
        ffmpegRef.current.terminate();
      } catch {
        // ignore
      }
      ffmpegRef.current = null;
    }
  }, []);

  const stopDisplayTracks = useCallback(() => {
    if (displayStreamRef.current) {
      displayStreamRef.current.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {
          // ignore
        }
      });
      displayStreamRef.current = null;
    }
  }, []);

  // Load available browser SpeechSynthesis voices
  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      setSpeechSupported(false);
      return;
    }

    const loadVoices = () => {
      const list = window.speechSynthesis.getVoices();
      if (!list || list.length === 0) return;

      rawVoicesRef.current = list;
      const mapped: VoiceOption[] = list
        .map((v) => ({
          name: v.name,
          lang: v.lang,
          voiceURI: v.voiceURI,
          localService: v.localService,
          isRecommended: /google|natural|neural|online|aria|guy|jenny/i.test(
            v.name
          ),
        }))
        .sort((a, b) => {
          if (a.isRecommended !== b.isRecommended) {
            return a.isRecommended ? -1 : 1;
          }
          return a.lang.localeCompare(b.lang) || a.name.localeCompare(b.name);
        });

      setVoices(mapped);

      setSelectedVoiceURI((prev) => {
        if (prev && mapped.some((v) => v.voiceURI === prev)) return prev;
        const preferredEn =
          mapped.find(
            (v) => v.isRecommended && v.lang.toLowerCase().startsWith("en")
          ) ||
          mapped.find((v) => v.lang.toLowerCase().startsWith("en")) ||
          mapped[0];
        return preferredEn ? preferredEn.voiceURI : "";
      });
    };

    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;

    return () => {
      window.speechSynthesis.onvoiceschanged = null;
      window.speechSynthesis.cancel();
      stopDisplayTracks();
      releaseFFmpeg();
    };
  }, [stopDisplayTracks, releaseFFmpeg]);

  useEffect(() => {
    return () => {
      if (webmUrl) URL.revokeObjectURL(webmUrl);
    };
  }, [webmUrl]);

  useEffect(() => {
    return () => {
      if (mp3Url) URL.revokeObjectURL(mp3Url);
    };
  }, [mp3Url]);

  const availableLanguages = useMemo(() => {
    const map = new Map<string, number>();
    for (const v of voices) {
      const base = v.lang.split("-")[0].toUpperCase();
      map.set(base, (map.get(base) || 0) + 1);
    }
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [voices]);

  const filteredVoices = useMemo(() => {
    if (languageFilter === "all") return voices;
    return voices.filter(
      (v) => v.lang.split("-")[0].toUpperCase() === languageFilter
    );
  }, [voices, languageFilter]);

  useEffect(() => {
    if (
      filteredVoices.length > 0 &&
      !filteredVoices.some((v) => v.voiceURI === selectedVoiceURI)
    ) {
      setSelectedVoiceURI(filteredVoices[0].voiceURI);
    }
  }, [filteredVoices, selectedVoiceURI]);

  const wordCount = useMemo(() => {
    const trimmed = script.trim();
    return trimmed ? trimmed.split(/\s+/).length : 0;
  }, [script]);

  const estimatedSeconds = useMemo(() => {
    if (wordCount === 0) return 0;
    const wordsPerMinute = 150 * rate;
    return Math.max(1, Math.round((wordCount / wordsPerMinute) * 60));
  }, [wordCount, rate]);

  const speakChunksSequentially = (
    chunks: string[],
    voiceObj: SpeechSynthesisVoice | undefined
  ): Promise<void> => {
    return new Promise((resolve, reject) => {
      let idx = 0;

      const speakNext = () => {
        if (cancelledRef.current) {
          resolve();
          return;
        }
        if (idx >= chunks.length) {
          resolve();
          return;
        }

        setActiveChunkIndex(idx);
        const utterance = new SpeechSynthesisUtterance(chunks[idx]);
        if (voiceObj) {
          utterance.voice = voiceObj;
          utterance.lang = voiceObj.lang;
        }
        utterance.rate = rate;
        utterance.pitch = pitch;
        utterance.volume = volume;

        utterance.onend = () => {
          idx += 1;
          speakNext();
        };
        utterance.onerror = (event) => {
          if (event.error === "canceled" || event.error === "interrupted") {
            resolve();
          } else {
            reject(
              new Error(
                `Speech synthesis error (${event.error || "unknown"}). Try another voice in Chrome.`
              )
            );
          }
        };

        window.speechSynthesis.speak(utterance);
      };

      window.speechSynthesis.cancel();
      speakNext();
    });
  };

  const handleStop = useCallback(() => {
    cancelledRef.current = true;
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state !== "inactive"
    ) {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        // ignore
      }
    }
    stopDisplayTracks();
    setStatus("idle");
    setActiveChunkIndex(-1);
    setStatusMessage("Playback stopped.");
  }, [stopDisplayTracks]);

  const handlePreviewVoice = async () => {
    if (!speechSupported) {
      setError("Your browser does not support the Web Speech Synthesis API.");
      return;
    }
    const chunks = splitScriptIntoChunks(script);
    if (chunks.length === 0) {
      setError("Please type or paste a voiceover script first.");
      return;
    }

    cancelledRef.current = false;
    setError(null);
    setTotalChunks(chunks.length);
    setStatus("previewing");
    setStatusMessage("Playing live voiceover preview...");

    const voiceObj = rawVoicesRef.current.find(
      (v) => v.voiceURI === selectedVoiceURI
    );

    try {
      await speakChunksSequentially(chunks, voiceObj);
      if (!cancelledRef.current) {
        setStatus("idle");
        setActiveChunkIndex(-1);
        setStatusMessage("Preview complete. Click Generate Voice to record & download.");
      }
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Failed to play speech preview."
      );
      setStatus("error");
      setActiveChunkIndex(-1);
    }
  };

  /**
   * Speaks the script via window.speechSynthesis while capturing the tab's audio stream
   * via MediaRecorder so the user can download the voiceover as WebM or convert to MP3 locally.
   */
  const handleGenerateAndRecordVoice = async () => {
    if (!speechSupported) {
      setError("Your browser does not support window.speechSynthesis.");
      return;
    }
    const chunks = splitScriptIntoChunks(script);
    if (chunks.length === 0) {
      setError("Please type or paste a voiceover script first.");
      return;
    }
    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getDisplayMedia !== "function" ||
      typeof MediaRecorder === "undefined"
    ) {
      setError(
        "Audio capture via MediaRecorder requires a modern desktop browser. For best results, use Google Chrome on a desktop computer."
      );
      return;
    }

    cancelledRef.current = false;
    setError(null);
    setTotalChunks(chunks.length);
    if (webmUrl) URL.revokeObjectURL(webmUrl);
    if (mp3Url) URL.revokeObjectURL(mp3Url);
    setWebmBlob(null);
    setWebmUrl(null);
    setMp3Url(null);
    setMp3Size(0);

    setStatus("recording");
    setStatusMessage(
      "In the browser prompt, pick THIS tab and make sure 'Share tab audio' is enabled to record the voiceover..."
    );

    try {
      const displayStream = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        },
        // Chrome-supported hint to preselect the current tab for 1-click audio capture
        ...({ preferCurrentTab: true } as Record<string, unknown>),
      });
      displayStreamRef.current = displayStream;

      const audioTracks = displayStream.getAudioTracks();
      if (!audioTracks || audioTracks.length === 0) {
        stopDisplayTracks();
        throw new Error(
          "No tab audio track was shared. Please click Generate Voice again, select 'This Tab', and check 'Also share tab audio' before clicking Share."
        );
      }

      const audioOnlyStream = new MediaStream(audioTracks);
      const preferredMimeTypes = [
        "audio/webm;codecs=opus",
        "audio/webm",
        "audio/ogg;codecs=opus",
      ];
      const supportedMime =
        preferredMimeTypes.find((m) => MediaRecorder.isTypeSupported(m)) || "";

      recordedChunksRef.current = [];
      const recorder = supportedMime
        ? new MediaRecorder(audioOnlyStream, {
            mimeType: supportedMime,
            audioBitsPerSecond: 128000,
          })
        : new MediaRecorder(audioOnlyStream);

      mediaRecorderRef.current = recorder;

      const recordingStoppedPromise = new Promise<Blob>((resolve, reject) => {
        recorder.ondataavailable = (event) => {
          if (event.data && event.data.size > 0) {
            recordedChunksRef.current.push(event.data);
          }
        };
        recorder.onerror = () => {
          reject(new Error("MediaRecorder encountered an error while capturing audio."));
        };
        recorder.onstop = () => {
          const finalBlob = new Blob(recordedChunksRef.current, {
            type: supportedMime || "audio/webm",
          });
          resolve(finalBlob);
        };
      });

      recorder.start(250);
      setStatusMessage(
        "Recording voiceover live via MediaRecorder... Keep this tab active until speech finishes."
      );

      const voiceObj = rawVoicesRef.current.find(
        (v) => v.voiceURI === selectedVoiceURI
      );

      // Small 250ms lead-in so the first syllable is never clipped
      await new Promise((r) => setTimeout(r, 250));
      await speakChunksSequentially(chunks, voiceObj);
      // Small 350ms tail padding so the last word fades cleanly
      await new Promise((r) => setTimeout(r, 350));

      if (recorder.state !== "inactive") {
        recorder.stop();
      }
      const capturedBlob = await recordingStoppedPromise;
      stopDisplayTracks();

      if (cancelledRef.current) {
        setStatus("idle");
        setActiveChunkIndex(-1);
        return;
      }

      if (capturedBlob.size === 0) {
        throw new Error(
          "Recorded audio file was empty. Ensure your tab is not muted and 'Share tab audio' is checked."
        );
      }

      const blobUrl = URL.createObjectURL(capturedBlob);
      setWebmBlob(capturedBlob);
      setWebmUrl(blobUrl);
      setStatus("done");
      setActiveChunkIndex(-1);
      setStatusMessage(
        "Voiceover recorded! Listen below and download as WebM or convert to MP3 locally."
      );
    } catch (err: unknown) {
      stopDisplayTracks();
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
      const msg =
        err instanceof DOMException && err.name === "NotAllowedError"
          ? "Tab audio permission was cancelled. Click Generate Voice again and allow sharing this tab's audio to capture your downloadable file (or click Preview Voice to listen without recording)."
          : err instanceof Error
          ? err.message
          : "Failed to generate and record voiceover.";
      setError(msg);
      setStatus("error");
      setActiveChunkIndex(-1);
    }
  };

  /**
   * Optional 1-click local FFmpeg WASM conversion from recorded WebM to universal MP3.
   */
  const handleConvertToMp3 = async () => {
    if (!webmBlob || convertingMp3) return;
    setConvertingMp3(true);
    setError(null);

    let ffmpeg: FFmpeg | null = null;
    try {
      releaseFFmpeg();
      ffmpeg = new FFmpeg();
      ffmpegRef.current = ffmpeg;

      const candidateBaseUrls = [
        `${window.location.origin}/ffmpeg`,
        "https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.6/dist/umd",
        "https://unpkg.com/@ffmpeg/core@0.12.6/dist/umd",
      ];

      let loaded = false;
      for (const baseURL of candidateBaseUrls) {
        try {
          await ffmpeg.load({
            coreURL: await toBlobURL(
              `${baseURL}/ffmpeg-core.js`,
              "text/javascript"
            ),
            wasmURL: await toBlobURL(
              `${baseURL}/ffmpeg-core.wasm`,
              "application/wasm"
            ),
          });
          loaded = true;
          break;
        } catch {
          // try next fallback
        }
      }

      if (!loaded) {
        throw new Error("Could not load FFmpeg WASM to convert WebM to MP3.");
      }

      await ffmpeg.writeFile("voice_in.webm", await fetchFile(webmBlob));
      const exitCode = await ffmpeg.exec([
        "-i",
        "voice_in.webm",
        "-vn",
        "-c:a",
        "libmp3lame",
        "-b:a",
        "192k",
        "voiceover.mp3",
      ]);

      if (exitCode !== 0) {
        throw new Error(`MP3 conversion failed (exit code ${exitCode}).`);
      }

      const data = await ffmpeg.readFile("voiceover.mp3");
      const bytes =
        data instanceof Uint8Array
          ? data
          : new TextEncoder().encode(String(data));
      const mp3Blob = new Blob([bytes.buffer as ArrayBuffer], {
        type: "audio/mpeg",
      });
      const url = URL.createObjectURL(mp3Blob);
      if (mp3Url) URL.revokeObjectURL(mp3Url);
      setMp3Url(url);
      setMp3Size(mp3Blob.size);
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not convert WebM to MP3. You can still download the WebM file directly."
      );
    } finally {
      if (ffmpeg) {
        await ffmpeg.deleteFile("voice_in.webm").catch(() => {});
        await ffmpeg.deleteFile("voiceover.mp3").catch(() => {});
      }
      releaseFFmpeg();
      setConvertingMp3(false);
    }
  };

  const isBusy = status === "previewing" || status === "recording";

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 py-10 px-4 sm:px-6">
      <div className="max-w-5xl mx-auto space-y-8">
        <BackButton />

        {/* Hero Header */}
        <div className="bg-gradient-to-br from-indigo-500/15 via-purple-500/10 to-emerald-500/10 border border-slate-800 rounded-2xl p-6 md:p-8 space-y-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-500/15 border border-indigo-500/30 text-indigo-300 text-xs font-bold">
              <Volume2 className="w-3.5 h-3.5" />
              AI Tools • Text-to-Speech Studio
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-semibold">
              <ShieldCheck className="w-3.5 h-3.5" />
              100% Free Browser Speech &amp; Recording
            </span>
          </div>

          <h1 className="text-3xl md:text-4xl font-extrabold text-white tracking-tight">
            AI Voiceover Generator
          </h1>
          <p className="text-slate-300 text-sm md:text-base max-w-3xl leading-relaxed">
            Paste your YouTube, Shorts, or explainer script, choose from your
            browser&apos;s natural voices and languages, and generate a
            downloadable WebM or MP3 voiceover 100% locally with zero API fees
            or account logins.
          </p>
        </div>

        {/* Required Chrome Desktop Quality Warning */}
        <div className="flex items-start gap-3.5 p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs md:text-sm leading-relaxed">
          <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <p>
            <strong className="text-amber-100">Tip: </strong>
            For the best voice quality, use Google Chrome on a desktop. When
            clicking <strong>Generate Voice</strong>, select{" "}
            <strong>This Tab</strong> and enable{" "}
            <strong>Share tab audio</strong> so MediaRecorder can save your
            voiceover file cleanly.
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
                    disabled={isBusy}
                    onClick={() => setScript(sample.text)}
                    className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-indigo-500/20 hover:text-indigo-200 border border-slate-700 text-[11px] font-semibold text-slate-300 transition disabled:opacity-40"
                  >
                    {sample.label}
                  </button>
                ))}
                <button
                  type="button"
                  disabled={isBusy || !script}
                  onClick={() => setScript("")}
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
              value={script}
              onChange={(e) => setScript(e.target.value)}
              disabled={isBusy}
              placeholder="Type or paste your voiceover script here..."
              className="w-full p-4 rounded-xl bg-slate-950/90 border border-slate-800 focus:border-indigo-500 focus:outline-none text-sm md:text-base text-slate-100 leading-relaxed resize-y disabled:opacity-60"
            />

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
              <span>
                {wordCount} words • {script.length} characters
              </span>
              <span className="font-mono text-indigo-300">
                Est. Duration: ~{estimatedSeconds}s
              </span>
            </div>
          </div>

          {/* Voice & Language Selection */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-xl bg-slate-950/75 border border-slate-800 space-y-2">
              <label
                htmlFor="voice-lang-filter"
                className="flex items-center gap-1.5 text-xs font-bold text-slate-300"
              >
                <Globe className="w-3.5 h-3.5 text-indigo-400" />
                Filter by Language
              </label>
              <select
                id="voice-lang-filter"
                value={languageFilter}
                onChange={(e) => setLanguageFilter(e.target.value)}
                disabled={isBusy || voices.length === 0}
                className="w-full px-3 py-2.5 rounded-lg bg-slate-900 border border-slate-700 text-sm text-white focus:outline-none focus:border-indigo-500 disabled:opacity-50"
              >
                <option value="all">
                  All Languages ({voices.length} voices)
                </option>
                {availableLanguages.map(([langCode, count]) => (
                  <option key={langCode} value={langCode}>
                    {langCode} ({count})
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2 p-4 rounded-xl bg-slate-950/75 border border-slate-800 space-y-2">
              <label
                htmlFor="voice-select"
                className="flex items-center gap-1.5 text-xs font-bold text-slate-300"
              >
                <Volume2 className="w-3.5 h-3.5 text-indigo-400" />
                Select Voice &amp; Accent
              </label>
              <select
                id="voice-select"
                value={selectedVoiceURI}
                onChange={(e) => setSelectedVoiceURI(e.target.value)}
                disabled={isBusy || filteredVoices.length === 0}
                className="w-full px-3 py-2.5 rounded-lg bg-slate-900 border border-slate-700 text-sm text-white focus:outline-none focus:border-indigo-500 disabled:opacity-50"
              >
                {filteredVoices.length === 0 ? (
                  <option value="">Loading browser voices...</option>
                ) : (
                  filteredVoices.map((v) => (
                    <option key={v.voiceURI} value={v.voiceURI}>
                      {v.isRecommended ? "★ " : ""}
                      {v.name} ({v.lang})
                    </option>
                  ))
                )}
              </select>
            </div>
          </div>

          {/* Speed, Pitch & Volume Sliders */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 rounded-xl bg-slate-950/75 border border-slate-800">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-300 flex items-center gap-1.5">
                  <Sliders className="w-3.5 h-3.5 text-indigo-400" />
                  Speed
                </span>
                <span className="font-mono text-indigo-300 font-bold">
                  {rate.toFixed(2)}x
                </span>
              </div>
              <input
                type="range"
                min={0.6}
                max={1.8}
                step={0.05}
                value={rate}
                disabled={isBusy}
                onChange={(e) => setRate(parseFloat(e.target.value))}
                className="w-full accent-indigo-500 cursor-pointer"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-300">Pitch</span>
                <span className="font-mono text-purple-300 font-bold">
                  {pitch.toFixed(2)}
                </span>
              </div>
              <input
                type="range"
                min={0.5}
                max={1.5}
                step={0.05}
                value={pitch}
                disabled={isBusy}
                onChange={(e) => setPitch(parseFloat(e.target.value))}
                className="w-full accent-purple-500 cursor-pointer"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-300">Volume</span>
                <span className="font-mono text-emerald-300 font-bold">
                  {Math.round(volume * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0.2}
                max={1}
                step={0.05}
                value={volume}
                disabled={isBusy}
                onChange={(e) => setVolume(parseFloat(e.target.value))}
                className="w-full accent-emerald-500 cursor-pointer"
              />
            </div>
          </div>

          {/* Primary Action Buttons */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <button
              type="button"
              onClick={handleGenerateAndRecordVoice}
              disabled={isBusy || !script.trim() || !speechSupported}
              className="sm:col-span-7 py-3.5 px-6 rounded-xl bg-gradient-to-r from-indigo-600 via-purple-600 to-rose-600 hover:from-indigo-500 hover:via-purple-500 hover:to-rose-500 disabled:opacity-50 text-white font-bold text-sm md:text-base transition flex items-center justify-center gap-2.5 shadow-lg shadow-indigo-600/25"
            >
              {status === "recording" ? (
                <>
                  <Radio className="w-5 h-5 animate-pulse text-rose-200" />
                  Recording Voiceover (
                  {activeChunkIndex >= 0 ? activeChunkIndex + 1 : 1}/
                  {Math.max(1, totalChunks)})...
                </>
              ) : (
                <>
                  <Sparkles className="w-5 h-5" />
                  Generate Voice (Record &amp; Download)
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handlePreviewVoice}
              disabled={isBusy || !script.trim() || !speechSupported}
              className="sm:col-span-3 py-3.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-50 border border-slate-700 text-white font-bold text-sm transition flex items-center justify-center gap-2"
            >
              {status === "previewing" ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-indigo-400" />
                  Speaking...
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 text-indigo-400" />
                  Preview Voice
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleStop}
              disabled={!isBusy}
              className="sm:col-span-2 py-3.5 px-4 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 disabled:opacity-35 border border-rose-500/35 text-rose-200 font-bold text-sm transition flex items-center justify-center gap-1.5"
            >
              <Square className="w-4 h-4 fill-current" />
              Stop
            </button>
          </div>

          {/* Live Status Bar */}
          <div className="p-3.5 rounded-xl bg-slate-950/90 border border-slate-800 flex items-center justify-between gap-3 text-xs">
            <span className="flex items-center gap-2 text-slate-300">
              {status === "recording" ? (
                <Radio className="w-4 h-4 text-rose-400 animate-pulse shrink-0" />
              ) : status === "previewing" ? (
                <Volume2 className="w-4 h-4 text-indigo-400 animate-pulse shrink-0" />
              ) : status === "done" ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              ) : (
                <Mic className="w-4 h-4 text-slate-500 shrink-0" />
              )}
              {statusMessage}
            </span>
            {isBusy && totalChunks > 0 && activeChunkIndex >= 0 && (
              <span className="font-mono text-indigo-300 font-bold shrink-0">
                Segment {activeChunkIndex + 1}/{totalChunks}
              </span>
            )}
          </div>

          {/* Error Banner */}
          {error && (
            <div className="flex items-start gap-3 p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-200 text-xs md:text-sm">
              <AlertCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-bold text-rose-300">Voiceover Issue</p>
                <p>{error}</p>
              </div>
            </div>
          )}
        </div>

        {/* Recorded Audio Player & WebM / MP3 Download Card */}
        {webmUrl && webmBlob && (
          <div className="bg-slate-900/80 border border-emerald-500/30 rounded-2xl p-6 space-y-5 shadow-xl shadow-emerald-950/20">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-bold">
                  <FileAudio className="w-3.5 h-3.5" />
                  Voiceover Captured Locally
                </span>
                <h2 className="text-xl font-extrabold text-white">
                  Download Your Voiceover Audio
                </h2>
                <p className="text-xs text-slate-400">
                  WebM Audio: {formatBytes(webmBlob.size)}
                  {mp3Size > 0 ? ` • MP3 Audio: ${formatBytes(mp3Size)}` : ""}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <a
                  href={webmUrl}
                  download={`ai-voiceover-${Date.now()}.webm`}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm transition shadow-lg shadow-emerald-600/25"
                >
                  <Download className="w-4 h-4" />
                  Download WebM
                </a>

                {mp3Url ? (
                  <a
                    href={mp3Url}
                    download={`ai-voiceover-${Date.now()}.mp3`}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-sm transition shadow-lg shadow-indigo-600/25"
                  >
                    <Download className="w-4 h-4" />
                    Download MP3
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={handleConvertToMp3}
                    disabled={convertingMp3}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-indigo-600/25 hover:bg-indigo-600/40 border border-indigo-500/40 text-indigo-200 font-bold text-sm transition disabled:opacity-50"
                  >
                    {convertingMp3 ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Converting to MP3...
                      </>
                    ) : (
                      <>
                        <FileAudio className="w-4 h-4" />
                        Convert to MP3
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-950/85 border border-slate-800">
              <audio src={mp3Url || webmUrl} controls className="w-full" />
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
                browser-recorded voiceovers inside CapCut or Premiere Pro.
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

        <ToolSeoContent
          toolName="AI Voiceover Generator (Free Text-to-Speech)"
          aboutParagraphs={[
            "Our free AI Voiceover Generator transforms any YouTube script, TikTok hook, presentation narration, or explainer text into spoken audio directly inside your browser using the native Web Speech Synthesis API—requiring zero paid character credits, zero accounts, and zero server uploads.",
            "Choose from dozens of built-in system and Google neural voices across multiple languages, fine-tune speaking speed and pitch, preview your narration instantly, and capture the playback with MediaRecorder to download a clean WebM or FFmpeg-converted MP3 file ready for your video editor.",
          ]}
          howToSteps={[
            {
              title: "Write or Paste Your Script",
              detail:
                "Type your video script into the editor or load one of the quick creator templates. Long scripts are automatically split into natural sentences so playback never cuts off.",
            },
            {
              title: "Choose Voice, Language & Pacing",
              detail:
                "Filter voices by language, pick a natural Google or desktop voice, and adjust speed, pitch, and volume sliders to match your channel's tone.",
            },
            {
              title: "Record & Download WebM or MP3",
              detail:
                "Click Generate Voice, share this tab's audio when Chrome prompts, and download your finished voiceover instantly as WebM or convert it to universal MP3 locally.",
            },
          ]}
          highlights={[
            "100% free and private browser-based Text-to-Speech with zero monthly subscriptions or word limits.",
            "Supports all native desktop Chrome Google voices and multilingual accents with adjustable speed and pitch.",
            "Captures spoken audio directly via MediaRecorder and exports clean WebM or locally converted MP3 audio.",
            "Smart sentence chunking prevents long scripts from cutting off mid-narration.",
          ]}
        />
      </div>
    </div>
  );
}
