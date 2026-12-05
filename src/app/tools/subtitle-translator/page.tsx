"use client";

import React, { useState, useRef, useCallback, useEffect, useMemo } from "react";
import Link from "next/link";
import { useDropzone } from "react-dropzone";
import { FFmpeg, type FFFSType } from "@ffmpeg/ffmpeg";
import { fetchFile, toBlobURL } from "@ffmpeg/util";
import BackButton from "@/components/BackButton";
import ToolSeoContent from "@/components/ToolSeoContent";
import {
  Languages,
  Upload,
  FileVideo,
  FileAudio,
  Sparkles,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Download,
  Volume2,
  Subtitles,
  ShieldCheck,
  Trash2,
  Copy,
  Check,
  Info,
  HelpCircle,
  BookOpen,
} from "lucide-react";

type StageId =
  | "idle"
  | "extracting"
  | "transcribing"
  | "translating"
  | "generating"
  | "done"
  | "error";

interface TranscriptChunk {
  timestamp: [number, number | null];
  text: string;
}

interface TranslatedCue {
  index: number;
  startSec: number;
  endSec: number;
  originalText: string;
  translatedText: string;
}

interface WorkerMessage {
  type:
    | "model-progress"
    | "model-ready"
    | "transcribe-progress"
    | "complete"
    | "error";
  status?: string;
  file?: string;
  progress?: number;
  loaded?: number;
  total?: number;
  model?: string;
  fromCache?: boolean;
  chunksProcessed?: number;
  estimatedChunks?: number;
  text?: string;
  chunks?: TranscriptChunk[];
  message?: string;
}

interface TargetLanguageOption {
  code: "ur" | "hi" | "ar" | "en" | "es";
  label: string;
  nativeName: string;
  rtl: boolean;
}

interface VoiceOption {
  id: string;
  label: string;
  gender: "Male" | "Female";
  targetLang: "ur" | "hi" | "ar" | "en" | "es";
  voiceId: string;
  ttsLang: string;
  provider: "edge";
}

const SOURCE_LANGUAGES = [
  { code: "en", label: "English (en)" },
  { code: "ur", label: "Urdu — اردو (ur)" },
  { code: "hi", label: "Hindi — हिन्दी (hi)" },
  { code: "ar", label: "Arabic — العربية (ar)" },
  { code: "es", label: "Spanish — Español (es)" },
  { code: "fr", label: "French — Français (fr)" },
  { code: "de", label: "German — Deutsch (de)" },
  { code: "tr", label: "Turkish — Türkçe (tr)" },
];

const TARGET_LANGUAGES: TargetLanguageOption[] = [
  { code: "ur", label: "Urdu — اردو", nativeName: "اردو", rtl: true },
  { code: "hi", label: "Hindi — हिन्दी", nativeName: "हिन्दी", rtl: false },
  { code: "ar", label: "Arabic — العربية", nativeName: "العربية", rtl: true },
  { code: "en", label: "English", nativeName: "English", rtl: false },
  { code: "es", label: "Spanish — Español", nativeName: "Español", rtl: false },
];

const AI_VOICES: VoiceOption[] = [
  // Urdu (Genuine Male & Female Neural Voices)
  {
    id: "ur-asad-male",
    label: "Asad — Male (Urdu Neural)",
    gender: "Male",
    targetLang: "ur",
    voiceId: "ur-PK-AsadNeural",
    ttsLang: "ur",
    provider: "edge",
  },
  {
    id: "ur-uzma-female",
    label: "Uzma — Female (Urdu Neural)",
    gender: "Female",
    targetLang: "ur",
    voiceId: "ur-PK-UzmaNeural",
    ttsLang: "ur",
    provider: "edge",
  },
  // Hindi (Genuine Male & Female Neural Voices)
  {
    id: "hi-madhur-male",
    label: "Madhur — Male (Hindi Neural)",
    gender: "Male",
    targetLang: "hi",
    voiceId: "hi-IN-MadhurNeural",
    ttsLang: "hi",
    provider: "edge",
  },
  {
    id: "hi-swara-female",
    label: "Swara — Female (Hindi Neural)",
    gender: "Female",
    targetLang: "hi",
    voiceId: "hi-IN-SwaraNeural",
    ttsLang: "hi",
    provider: "edge",
  },
  // Arabic (Genuine Male & Female Neural Voices)
  {
    id: "ar-hamed-male",
    label: "Hamed — Male (Arabic Neural)",
    gender: "Male",
    targetLang: "ar",
    voiceId: "ar-SA-HamedNeural",
    ttsLang: "ar",
    provider: "edge",
  },
  {
    id: "ar-zariyah-female",
    label: "Zariyah — Female (Arabic Neural)",
    gender: "Female",
    targetLang: "ar",
    voiceId: "ar-SA-ZariyahNeural",
    ttsLang: "ar",
    provider: "edge",
  },
  // English (Genuine Male & Female Neural Voices)
  {
    id: "en-guy-male",
    label: "Guy (US) — Male (English Neural)",
    gender: "Male",
    targetLang: "en",
    voiceId: "en-US-GuyNeural",
    ttsLang: "en-US",
    provider: "edge",
  },
  {
    id: "en-ryan-male",
    label: "Ryan (UK) — Male (English Neural)",
    gender: "Male",
    targetLang: "en",
    voiceId: "en-GB-RyanNeural",
    ttsLang: "en-GB",
    provider: "edge",
  },
  {
    id: "en-aria-female",
    label: "Aria (US) — Female (English Neural)",
    gender: "Female",
    targetLang: "en",
    voiceId: "en-US-AriaNeural",
    ttsLang: "en-US",
    provider: "edge",
  },
  {
    id: "en-sonia-female",
    label: "Sonia (UK) — Female (English Neural)",
    gender: "Female",
    targetLang: "en",
    voiceId: "en-GB-SoniaNeural",
    ttsLang: "en-GB",
    provider: "edge",
  },
  // Spanish (Genuine Male & Female Neural Voices)
  {
    id: "es-alvaro-male",
    label: "Alvaro — Male (Spanish Neural)",
    gender: "Male",
    targetLang: "es",
    voiceId: "es-ES-AlvaroNeural",
    ttsLang: "es",
    provider: "edge",
  },
  {
    id: "es-elvira-female",
    label: "Elvira — Female (Spanish Neural)",
    gender: "Female",
    targetLang: "es",
    voiceId: "es-ES-ElviraNeural",
    ttsLang: "es",
    provider: "edge",
  },
];

const PIPELINE_STEPS: Array<{ id: Exclude<StageId, "idle" | "done" | "error">; label: string }> = [
  { id: "extracting", label: "Extracting Audio" },
  { id: "transcribing", label: "Transcribing" },
  { id: "translating", label: "Translating" },
  { id: "generating", label: "Generating Audio/Subtitles" },
];

const VIDEO_EXTENSIONS = new Set([
  "mp4",
  "mov",
  "mkv",
  "avi",
  "webm",
  "m4v",
  "flv",
  "3gp",
]);

const SUBTITLE_TRANSLATOR_FAQS = [
  {
    question: "Are my video or audio files uploaded to a remote server?",
    answer:
      "No. Both FFmpeg WebAssembly audio extraction and Whisper AI speech recognition run 100% locally inside your web browser. Only the short translated text segments are sent to the free translation and Text-to-Speech APIs to generate your translated captions and MP3 voiceover.",
  },
  {
    question: "Can I import the downloaded .srt subtitles and .mp3 voiceover into CapCut?",
    answer:
      "Yes! The .srt file is saved in standard UTF-8 with BOM encoding so Urdu, Hindi, Arabic, English, and Spanish scripts render cleanly without garbled characters. In CapCut, Premiere Pro, or DaVinci Resolve, simply mute your original audio track, drop in the downloaded MP3 voiceover, and import the .srt subtitle file.",
  },
  {
    question: "Does the AI voiceover clone the original speaker's voice?",
    answer:
      "No. To keep the tool 100% free with zero sign-up or GPU server costs, the AI voiceover uses a clear, standard male or female narrator voice suited to your target language rather than cloning the original speaker.",
  },
  {
    question: "What languages can I translate my video subtitles and voiceover into?",
    answer:
      "You can translate your video into Urdu, Hindi, Arabic, English, and Spanish—receiving both a timestamped .srt subtitle file and a downloadable .mp3 AI voiceover in one streamlined workflow.",
  },
];

const FAQ_JSON_LD = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: SUBTITLE_TRANSLATOR_FAQS.map((faq) => ({
    "@type": "Question",
    name: faq.question,
    acceptedAnswer: {
      "@type": "Answer",
      text: faq.answer,
    },
  })),
};

function isVideoFile(file: File): boolean {
  if (file.type.startsWith("video/")) return true;
  if (file.type.startsWith("audio/")) return false;
  const ext = file.name.split(".").pop()?.toLowerCase() || "";
  return VIDEO_EXTENSIONS.has(ext);
}

function formatBytes(bytes: number): string {
  if (!bytes) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
}

function formatSrtTime(totalSeconds: number): string {
  const safe = Math.max(0, Number.isFinite(totalSeconds) ? totalSeconds : 0);
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = Math.floor(safe % 60);
  const millis = Math.round((safe - Math.floor(safe)) * 1000);
  const clampedMillis = Math.min(999, Math.max(0, millis));
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(
    2,
    "0"
  )}:${String(seconds).padStart(2, "0")},${String(clampedMillis).padStart(
    3,
    "0"
  )}`;
}

function buildSrtContent(cues: TranslatedCue[]): string {
  return cues
    .map(
      (cue, idx) =>
        `${idx + 1}\r\n${formatSrtTime(cue.startSec)} --> ${formatSrtTime(
          cue.endSec
        )}\r\n${cue.translatedText.trim()}\r\n`
    )
    .join("\r\n");
}

function parsePcm16MonoWav(
  arrayBuffer: ArrayBuffer
): { pcm: Float32Array; duration: number } | null {
  if (arrayBuffer.byteLength < 44) return null;
  const view = new DataView(arrayBuffer);
  const readFourCC = (offset: number) =>
    String.fromCharCode(
      view.getUint8(offset),
      view.getUint8(offset + 1),
      view.getUint8(offset + 2),
      view.getUint8(offset + 3)
    );

  if (readFourCC(0) !== "RIFF" || readFourCC(8) !== "WAVE") return null;

  let audioFormat = 0;
  let numChannels = 0;
  let sampleRate = 0;
  let bitsPerSample = 0;
  let dataOffset = -1;
  let dataSize = 0;

  let offset = 12;
  while (offset + 8 <= arrayBuffer.byteLength) {
    const chunkId = readFourCC(offset);
    const chunkSize = view.getUint32(offset + 4, true);
    const chunkDataStart = offset + 8;

    if (chunkId === "fmt " && chunkDataStart + 16 <= arrayBuffer.byteLength) {
      audioFormat = view.getUint16(chunkDataStart, true);
      numChannels = view.getUint16(chunkDataStart + 2, true);
      sampleRate = view.getUint32(chunkDataStart + 4, true);
      bitsPerSample = view.getUint16(chunkDataStart + 14, true);
    } else if (chunkId === "data") {
      dataOffset = chunkDataStart;
      dataSize = Math.min(chunkSize, arrayBuffer.byteLength - chunkDataStart);
      break;
    }

    offset = chunkDataStart + chunkSize + (chunkSize % 2);
  }

  if (
    audioFormat !== 1 ||
    numChannels !== 1 ||
    sampleRate !== 16000 ||
    bitsPerSample !== 16 ||
    dataOffset < 0 ||
    dataSize <= 0
  ) {
    return null;
  }

  const sampleCount = Math.floor(dataSize / 2);
  const pcm = new Float32Array(sampleCount);
  for (let i = 0; i < sampleCount; i++) {
    pcm[i] = view.getInt16(dataOffset + i * 2, true) / 32768.0;
  }

  return { pcm, duration: sampleCount / sampleRate };
}

async function decodeAudioFallbackTo16kMono(
  arrayBuffer: ArrayBuffer
): Promise<{ pcm: Float32Array; duration: number }> {
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext })
      .webkitAudioContext;

  const audioCtx = new AudioCtx({ sampleRate: 16000 });
  try {
    const decoded = await audioCtx.decodeAudioData(arrayBuffer.slice(0));
    let targetBuffer = decoded;

    if (decoded.sampleRate !== 16000) {
      const targetLength = Math.max(1, Math.ceil(decoded.duration * 16000));
      const offlineCtx = new OfflineAudioContext(1, targetLength, 16000);
      const source = offlineCtx.createBufferSource();
      source.buffer = decoded;
      source.connect(offlineCtx.destination);
      source.start(0);
      targetBuffer = await offlineCtx.startRendering();
    }

    const pcm = new Float32Array(targetBuffer.getChannelData(0));
    return { pcm, duration: targetBuffer.duration };
  } finally {
    await audioCtx.close().catch(() => {});
  }
}

/**
 * Extracts ONLY clean spoken words from the translated cue array for TTS—
 * stripping any SRT sequence numbers, timestamps, arrows, or Whisper tokens,
 * and adding natural sentence-end punctuation between segments for smooth pauses.
 */
function extractCleanSpokenText(
  cues: TranslatedCue[],
  targetLang: "ur" | "hi" | "ar" | "en" | "es"
): string {
  const sentenceStop =
    targetLang === "ur" ? "۔" : targetLang === "hi" ? "।" : ".";

  const cleanedSegments: string[] = [];

  for (const cue of cues) {
    const raw = typeof cue.translatedText === "string" ? cue.translatedText : "";
    const lines = raw.replace(/\r\n/g, "\n").split("\n");
    const keptLines: string[] = [];

    for (const lineRaw of lines) {
      let line = lineRaw.trim();
      if (!line) continue;
      // Drop standalone SRT cue indices (e.g. "1", "12")
      if (/^\d{1,5}$/.test(line)) continue;
      // Drop SRT timestamp arrow lines (e.g. "00:00:01,000 --> 00:00:04,500")
      if (
        /^\d{1,2}:\d{2}(?::\d{2})?(?:[.,]\d{1,3})?\s*(?:-->|->|→|-)\s*\d{1,2}:\d{2}(?::\d{2})?(?:[.,]\d{1,3})?$/.test(
          line
        )
      ) {
        continue;
      }

      line = line
        .replace(/<\|[^|]*\|>/g, " ")
        .replace(
          /\d{1,2}:\d{2}(?::\d{2})?(?:[.,]\d{1,3})?\s*(?:-->|->|→)\s*\d{1,2}:\d{2}(?::\d{2})?(?:[.,]\d{1,3})?/g,
          " "
        )
        .replace(/[\[(]\s*\d{1,2}:\d{2}(?::\d{2})?(?:[.,]\d{1,3})?\s*[\])]/g, " ")
        .replace(/\b\d{2}:\d{2}:\d{2}[.,]\d{3}\b/g, " ")
        .replace(/-->|->|→/g, " ")
        .replace(/\s+/g, " ")
        .trim();

      if (line) keptLines.push(line);
    }

    const segment = keptLines.join(" ").trim();
    if (!segment) continue;

    // Ensure natural pause punctuation at the end of each subtitle cue
    const hasEndingPunctuation = /[.!?؟۔।,،;؛]$/.test(segment);
    cleanedSegments.push(
      hasEndingPunctuation ? segment : `${segment}${sentenceStop}`
    );
  }

  return cleanedSegments.join(" ").replace(/\s+/g, " ").trim();
}

function splitTextForTtsRequests(text: string, maxLen = 2000): string[] {
  const cleaned = text.replace(/\s+/g, " ").trim();
  if (!cleaned) return [];
  if (cleaned.length <= maxLen) return [cleaned];

  const sentences = cleaned.match(/[^.!?؟۔।]+[.!?؟۔।]*|\S+/g) || [cleaned];
  const groups: string[] = [];
  let buf = "";

  for (const s of sentences) {
    const trimmed = s.trim();
    if (!trimmed) continue;
    if ((buf + " " + trimmed).trim().length <= maxLen) {
      buf = (buf + " " + trimmed).trim();
    } else {
      if (buf) groups.push(buf);
      if (trimmed.length <= maxLen) {
        buf = trimmed;
      } else {
        for (let i = 0; i < trimmed.length; i += maxLen) {
          groups.push(trimmed.slice(i, i + maxLen));
        }
        buf = "";
      }
    }
  }
  if (buf) groups.push(buf);
  return groups;
}

function concatBuffers(buffers: Uint8Array[]): Uint8Array {
  const total = buffers.reduce((sum, b) => sum + b.byteLength, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const b of buffers) {
    out.set(b, offset);
    offset += b.byteLength;
  }
  return out;
}

export default function SubtitleTranslatorPage() {
  const [mediaFile, setMediaFile] = useState<File | null>(null);
  const [sourceLang, setSourceLang] = useState<string>("en");
  const [targetLang, setTargetLang] = useState<"ur" | "hi" | "ar" | "en" | "es">("ur");
  const [selectedVoiceId, setSelectedVoiceId] = useState<string>("ur-asad-male");
  const [regeneratingVoice, setRegeneratingVoice] = useState<boolean>(false);

  const [stage, setStage] = useState<StageId>("idle");
  const [progress, setProgress] = useState<number>(0);
  const [statusText, setStatusText] = useState<string>(
    "Upload a video or audio file, choose your target language, and click Translate & Generate."
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Results
  const [cues, setCues] = useState<TranslatedCue[]>([]);
  const [srtContent, setSrtContent] = useState<string>("");
  const [srtBlobUrl, setSrtBlobUrl] = useState<string | null>(null);
  const [audioBlobUrl, setAudioBlobUrl] = useState<string | null>(null);
  const [activePreviewTab, setActivePreviewTab] = useState<"cues" | "srt">("cues");
  const [copiedSrt, setCopiedSrt] = useState<boolean>(false);

  const ffmpegRef = useRef<FFmpeg | null>(null);
  const workerRef = useRef<Worker | null>(null);

  const voicesForTarget = useMemo(
    () => AI_VOICES.filter((v) => v.targetLang === targetLang),
    [targetLang]
  );

  const selectedTargetMeta = useMemo(
    () =>
      TARGET_LANGUAGES.find((l) => l.code === targetLang) || TARGET_LANGUAGES[0],
    [targetLang]
  );

  const selectedVoice = useMemo(
    () =>
      voicesForTarget.find((v) => v.id === selectedVoiceId) ||
      voicesForTarget[0] ||
      AI_VOICES[0],
    [voicesForTarget, selectedVoiceId]
  );

  // Automatically pick a matching voice when Target Language changes
  const handleTargetLangChange = (
    nextLang: "ur" | "hi" | "ar" | "en" | "es"
  ) => {
    setTargetLang(nextLang);
    const matchingVoice = AI_VOICES.find((v) => v.targetLang === nextLang);
    if (matchingVoice) {
      setSelectedVoiceId(matchingVoice.id);
    }
  };

  // Cleanup URLs, Worker, and FFmpeg on unmount
  useEffect(() => {
    return () => {
      if (workerRef.current) {
        workerRef.current.terminate();
        workerRef.current = null;
      }
      if (ffmpegRef.current) {
        try {
          ffmpegRef.current.terminate();
        } catch {
          // ignore
        }
        ffmpegRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    return () => {
      if (srtBlobUrl) URL.revokeObjectURL(srtBlobUrl);
    };
  }, [srtBlobUrl]);

  useEffect(() => {
    return () => {
      if (audioBlobUrl) URL.revokeObjectURL(audioBlobUrl);
    };
  }, [audioBlobUrl]);

  const clearResults = () => {
    setCues([]);
    setSrtContent("");
    setSrtBlobUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    setAudioBlobUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    setErrorMessage(null);
  };

  const onDrop = useCallback((acceptedFiles: File[]) => {
    if (!acceptedFiles || acceptedFiles.length === 0) return;
    const file = acceptedFiles[0];
    setMediaFile(file);
    clearResults();
    setStage("idle");
    setProgress(0);
    setStatusText(
      `Ready: ${file.name} (${formatBytes(file.size)}). Click "Translate & Generate" to begin.`
    );
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    multiple: false,
    accept: {
      "video/*": [".mp4", ".mov", ".webm", ".mkv", ".avi", ".m4v"],
      "audio/*": [".mp3", ".wav", ".m4a", ".ogg", ".flac", ".aac", ".webm"],
    },
  });

  const handleRemoveFile = () => {
    setMediaFile(null);
    clearResults();
    setStage("idle");
    setProgress(0);
    setStatusText(
      "Upload a video or audio file, choose your target language, and click Translate & Generate."
    );
  };

  const extract16kMonoAudio = async (
    file: File
  ): Promise<{ pcm: Float32Array; duration: number }> => {
    setStage("extracting");
    setProgress(5);
    setStatusText("Loading FFmpeg WebAssembly locally...");

    const ffmpeg = new FFmpeg();
    ffmpegRef.current = ffmpeg;

    ffmpeg.on("progress", ({ progress: p }) => {
      const clamped = Math.min(1, Math.max(0, p));
      setProgress(Math.round(10 + clamped * 15));
    });

    try {
      // Load self-hosted FFmpeg WASM first for reliability, fallback to CDN
      try {
        await ffmpeg.load({
          coreURL: "/ffmpeg/ffmpeg-core.js",
          wasmURL: "/ffmpeg/ffmpeg-core.wasm",
        });
      } catch {
        const baseURL = "https://unpkg.com/@ffmpeg/core@0.12.6/dist/umd";
        await ffmpeg.load({
          coreURL: await toBlobURL(`${baseURL}/ffmpeg-core.js`, "text/javascript"),
          wasmURL: await toBlobURL(`${baseURL}/ffmpeg-core.wasm`, "application/wasm"),
        });
      }

      setProgress(10);
      setStatusText("Extracting 16kHz mono audio track with FFmpeg...");

      const mountDir = "/input";
      const ext = file.name.split(".").pop()?.toLowerCase() || "mp4";
      const fallbackInputName = `input_media.${ext}`;
      const outputName = "extracted_16k.wav";
      let usedWorkerFS = false;
      let inputPath = "";

      try {
        try {
          await ffmpeg.createDir(mountDir);
        } catch {
          // ignore if exists
        }
        await ffmpeg.mount("WORKERFS" as FFFSType, { files: [file] }, mountDir);
        usedWorkerFS = true;
        inputPath = `${mountDir}/${file.name}`;
      } catch {
        const data = await fetchFile(file);
        await ffmpeg.writeFile(fallbackInputName, data);
        inputPath = fallbackInputName;
      }

      try {
        await ffmpeg.exec([
          "-i",
          inputPath,
          "-vn",
          "-ac",
          "1",
          "-ar",
          "16000",
          "-c:a",
          "pcm_s16le",
          outputName,
        ]);

        const outData = (await ffmpeg.readFile(outputName)) as Uint8Array;
        const wavBuffer = outData.slice().buffer;

        const parsed = parsePcm16MonoWav(wavBuffer);
        if (parsed) {
          setProgress(25);
          return parsed;
        }
        return await decodeAudioFallbackTo16kMono(wavBuffer);
      } finally {
        await ffmpeg.deleteFile(outputName).catch(() => {});
        if (usedWorkerFS) {
          await ffmpeg.unmount(mountDir).catch(() => {});
        } else {
          await ffmpeg.deleteFile(fallbackInputName).catch(() => {});
        }
      }
    } finally {
      try {
        ffmpeg.terminate();
      } catch {
        // ignore
      }
      ffmpegRef.current = null;
    }
  };

  const transcribeLocallyWithWhisper = async (
    pcm: Float32Array,
    duration: number,
    srcLang: string
  ): Promise<{ text: string; chunks: TranscriptChunk[] }> => {
    setStage("transcribing");
    setProgress(28);
    setStatusText("Initializing local Whisper AI speech recognition model...");

    return new Promise((resolve, reject) => {
      if (!workerRef.current) {
        workerRef.current = new Worker(
          new URL("../ai-transcriber/whisper.worker.ts", import.meta.url),
          { type: "module" }
        );
      }
      const worker = workerRef.current;

      const modelId =
        srcLang === "en" ? "Xenova/whisper-base" : "Xenova/whisper-small";

      const handleMessage = (event: MessageEvent<WorkerMessage>) => {
        const msg = event.data;
        if (!msg) return;

        if (msg.type === "model-progress") {
          const pct = typeof msg.progress === "number" ? Math.round(msg.progress) : 0;
          setProgress(Math.min(40, Math.round(28 + pct * 0.12)));
          setStatusText(
            `Loading Whisper AI model (${pct}%) — cached locally after first run...`
          );
        } else if (msg.type === "model-ready") {
          setProgress(42);
          setStatusText("Whisper AI ready. Generating timestamped transcript...");
        } else if (msg.type === "transcribe-progress") {
          const subPct = msg.progress ?? 0;
          setProgress(Math.min(62, Math.round(42 + subPct * 0.2)));
          setStatusText(
            `Transcribing speech locally (chunk ${msg.chunksProcessed ?? 0}/${
              msg.estimatedChunks ?? 1
            })...`
          );
        } else if (msg.type === "complete") {
          worker.removeEventListener("message", handleMessage);
          worker.removeEventListener("error", handleError);
          setProgress(65);
          resolve({
            text: msg.text || "",
            chunks: msg.chunks || [],
          });
        } else if (msg.type === "error") {
          worker.removeEventListener("message", handleMessage);
          worker.removeEventListener("error", handleError);
          reject(new Error(msg.message || "Whisper AI transcription failed."));
        }
      };

      const handleError = (err: ErrorEvent) => {
        worker.removeEventListener("message", handleMessage);
        worker.removeEventListener("error", handleError);
        reject(new Error(err.message || "Web Worker error during transcription."));
      };

      worker.addEventListener("message", handleMessage);
      worker.addEventListener("error", handleError);

      worker.postMessage({
        type: "transcribe",
        audio: pcm,
        model: modelId,
        language: srcLang,
        durationSeconds: duration,
      });
    });
  };

  const translateChunksViaApi = async (
    rawChunks: TranscriptChunk[],
    audioDuration: number,
    srcLang: string,
    tgtLang: string
  ): Promise<TranslatedCue[]> => {
    setStage("translating");
    setProgress(68);
    setStatusText(`Translating subtitles into ${selectedTargetMeta.label}...`);

    const nonEmpty = rawChunks.filter((c) => c.text && c.text.trim().length > 0);
    if (nonEmpty.length === 0) {
      throw new Error(
        "No spoken speech was detected in this file. Please check the audio track and try again."
      );
    }

    // Batch translate 25 subtitle cues at a time for smooth progress & reliability
    const batchSize = 25;
    const translatedTexts: string[] = [];

    for (let i = 0; i < nonEmpty.length; i += batchSize) {
      const batch = nonEmpty.slice(i, i + batchSize).map((c) => c.text.trim());
      const res = await fetch("/api/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chunks: batch,
          sourceLang: srcLang,
          targetLang: tgtLang,
        }),
      });

      const data = (await res.json()) as {
        translatedChunks?: string[];
        error?: string;
      };

      if (!res.ok || !Array.isArray(data.translatedChunks)) {
        throw new Error(
          data.error || "Translation failed. Please retry in a few seconds."
        );
      }

      translatedTexts.push(...data.translatedChunks);
      const doneRatio = Math.min(1, (i + batch.length) / nonEmpty.length);
      setProgress(Math.round(68 + doneRatio * 14));
      setStatusText(
        `Translating subtitles (${Math.min(
          i + batch.length,
          nonEmpty.length
        )}/${nonEmpty.length} cues)...`
      );
    }

    return nonEmpty.map((chunk, idx) => {
      const startSec =
        typeof chunk.timestamp?.[0] === "number" ? chunk.timestamp[0] : 0;
      const nextStart =
        idx + 1 < nonEmpty.length &&
        typeof nonEmpty[idx + 1].timestamp?.[0] === "number"
          ? nonEmpty[idx + 1].timestamp[0]
          : audioDuration;
      const rawEnd = chunk.timestamp?.[1];
      const endSec =
        typeof rawEnd === "number" && rawEnd > startSec
          ? rawEnd
          : Math.max(startSec + 1.5, Math.min(nextStart, startSec + 6));

      return {
        index: idx + 1,
        startSec,
        endSec,
        originalText: chunk.text.trim(),
        translatedText: (translatedTexts[idx] || chunk.text).trim(),
      };
    });
  };

  const generateVoiceoverMp3 = async (
    fullTranslatedText: string,
    voice: VoiceOption
  ): Promise<Blob> => {
    setStage("generating");
    setProgress(86);
    setStatusText("Building .srt subtitles and synthesizing AI MP3 voiceover...");

    const segments = splitTextForTtsRequests(fullTranslatedText, 2000);
    if (segments.length === 0) {
      throw new Error("Translated text is empty; cannot synthesize voiceover.");
    }

    const audioBuffers: Uint8Array[] = [];
    for (let i = 0; i < segments.length; i++) {
      setStatusText(
        `Generating AI voiceover audio (${i + 1}/${segments.length})...`
      );
      const res = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: segments[i],
          voice: voice.voiceId,
          lang: voice.ttsLang,
          provider: voice.provider,
        }),
      });

      if (!res.ok) {
        let errText = "Failed to generate AI voiceover MP3.";
        try {
          const j = (await res.json()) as { error?: string };
          if (j.error) errText = j.error;
        } catch {
          // ignore
        }
        throw new Error(errText);
      }

      const buf = new Uint8Array(await res.arrayBuffer());
      audioBuffers.push(buf);
      const ratio = (i + 1) / segments.length;
      setProgress(Math.round(86 + ratio * 13));
    }

    const merged = concatBuffers(audioBuffers);
    const arrayBuf = merged.buffer.slice(
      merged.byteOffset,
      merged.byteOffset + merged.byteLength
    ) as ArrayBuffer;
    return new Blob([arrayBuf], { type: "audio/mpeg" });
  };

  const handleTranslateAndGenerate = async () => {
    if (!mediaFile) return;

    clearResults();
    setErrorMessage(null);

    try {
      // 1. Extracting Audio (16kHz Mono PCM via FFmpeg WASM)
      const { pcm, duration } = await extract16kMonoAudio(mediaFile);

      // 2. Transcribing locally with Whisper (@xenova/transformers)
      const transcriptResult = await transcribeLocallyWithWhisper(
        pcm,
        duration,
        sourceLang
      );

      const rawChunks: TranscriptChunk[] =
        transcriptResult.chunks && transcriptResult.chunks.length > 0
          ? transcriptResult.chunks
          : transcriptResult.text.trim()
          ? [{ timestamp: [0, duration], text: transcriptResult.text.trim() }]
          : [];

      // 3. Translating timestamped chunks via /api/translate
      const translatedCues = await translateChunksViaApi(
        rawChunks,
        duration,
        sourceLang,
        targetLang
      );

      // 4. Generating .srt Blob (with timestamps) & AI MP3 voiceover Blob (ONLY clean spoken text)
      const srtText = buildSrtContent(translatedCues);
      // UTF-8 BOM ensures Urdu, Hindi & Arabic display cleanly in CapCut / Premiere / Notepad
      const srtBlob = new Blob(["\uFEFF" + srtText], {
        type: "application/x-subrip;charset=utf-8",
      });
      const nextSrtUrl = URL.createObjectURL(srtBlob);

      // Extract ONLY clean spoken words (never SRT numbers, arrows, or timestamps)
      const spokenTextOnly = extractCleanSpokenText(translatedCues, targetLang);

      const mp3Blob = await generateVoiceoverMp3(spokenTextOnly, selectedVoice);
      const nextAudioUrl = URL.createObjectURL(mp3Blob);

      setCues(translatedCues);
      setSrtContent(srtText);
      setSrtBlobUrl(nextSrtUrl);
      setAudioBlobUrl(nextAudioUrl);
      setProgress(100);
      setStage("done");
      setStatusText(
        `Done! Generated ${translatedCues.length} translated subtitle cues (.srt) and your AI voiceover (.mp3) using ${selectedVoice.label}.`
      );
    } catch (err: unknown) {
      setStage("error");
      const msg =
        err instanceof Error
          ? err.message
          : "Something went wrong during translation. Please try again.";
      setErrorMessage(msg);
      setStatusText("Processing stopped due to an error.");
    }
  };

  /**
   * Quickly regenerates ONLY the AI MP3 voiceover using a newly chosen Male/Female voice
   * without re-running FFmpeg audio extraction, Whisper transcription, or translation.
   */
  const handleSwitchVoiceAndRegenerate = async (nextVoiceId: string) => {
    setSelectedVoiceId(nextVoiceId);
    if (stage !== "done" || cues.length === 0) return;

    const nextVoice =
      voicesForTarget.find((v) => v.id === nextVoiceId) || selectedVoice;
    setRegeneratingVoice(true);
    setErrorMessage(null);
    try {
      const spokenTextOnly = extractCleanSpokenText(cues, targetLang);
      const mp3Blob = await generateVoiceoverMp3(spokenTextOnly, nextVoice);
      const nextAudioUrl = URL.createObjectURL(mp3Blob);
      setAudioBlobUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return nextAudioUrl;
      });
      setProgress(100);
      setStage("done");
      setStatusText(`Voiceover updated to ${nextVoice.label}!`);
    } catch (err: unknown) {
      setStage("done");
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "Failed to regenerate voiceover with the selected voice."
      );
    } finally {
      setRegeneratingVoice(false);
    }
  };

  const baseOutputName = useMemo(() => {
    if (!mediaFile) return `translated-${targetLang}`;
    const stem = mediaFile.name.replace(/\.[^/.]+$/, "");
    return `${stem}-${targetLang}`;
  }, [mediaFile, targetLang]);

  const handleDownloadSrt = () => {
    if (!srtBlobUrl) return;
    const a = document.createElement("a");
    a.href = srtBlobUrl;
    a.download = `${baseOutputName}.srt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleDownloadMp3 = () => {
    if (!audioBlobUrl) return;
    const a = document.createElement("a");
    a.href = audioBlobUrl;
    a.download = `${baseOutputName}-voiceover.mp3`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleCopySrt = async () => {
    if (!srtContent) return;
    try {
      await navigator.clipboard.writeText(srtContent);
      setCopiedSrt(true);
      setTimeout(() => setCopiedSrt(false), 2000);
    } catch {
      // ignore clipboard error
    }
  };

  const isRunning =
    stage === "extracting" ||
    stage === "transcribing" ||
    stage === "translating" ||
    stage === "generating";

  const activeStepIndex = useMemo(() => {
    if (stage === "extracting") return 0;
    if (stage === "transcribing") return 1;
    if (stage === "translating") return 2;
    if (stage === "generating") return 3;
    if (stage === "done") return 4;
    return -1;
  }, [stage]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(FAQ_JSON_LD) }}
      />

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
        <BackButton />

        {/* Header */}
        <header className="space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/15 border border-indigo-500/30 text-indigo-300 text-xs font-semibold">
            <Languages className="w-3.5 h-3.5" />
            AI Tools • Client-Side Whisper + Free Translation &amp; Voiceover
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
            Video Subtitle &amp; Voiceover Translator
          </h1>
          <p className="text-sm sm:text-base text-slate-400 max-w-3xl leading-relaxed">
            Upload any video or audio file to extract audio locally with FFmpeg,
            transcribe timestamps in your browser using Whisper AI, translate
            into Urdu, Hindi, Arabic, English, or Spanish, and download both a
            synced <strong className="text-slate-200">.SRT subtitle file</strong>{" "}
            and an <strong className="text-slate-200">AI MP3 voiceover</strong>.
          </p>
        </header>

        {/* Main Workspace Card */}
        <section className="bg-slate-900/70 border border-slate-800 rounded-2xl p-6 sm:p-8 space-y-6 shadow-2xl shadow-black/40">
          {/* Step 1: Upload Zone */}
          <div className="space-y-2.5">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2">
              <Upload className="w-3.5 h-3.5 text-indigo-400" />
              1. Upload Video or Audio File
            </label>

            {!mediaFile ? (
              <div
                {...getRootProps()}
                className={`border-2 border-dashed rounded-2xl p-8 sm:p-10 text-center cursor-pointer transition-all ${
                  isDragActive
                    ? "border-indigo-400 bg-indigo-500/10"
                    : "border-slate-700 hover:border-indigo-500/60 bg-slate-950/60 hover:bg-slate-950/90"
                }`}
              >
                <input {...getInputProps()} />
                <div className="w-14 h-14 rounded-2xl bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center mx-auto mb-4">
                  <Upload className="w-7 h-7 text-indigo-400" />
                </div>
                <p className="text-base font-bold text-white">
                  {isDragActive
                    ? "Drop your video or audio file here"
                    : "Drag & drop a video or audio file, or click to browse"}
                </p>
                <p className="text-xs text-slate-400 mt-1.5">
                  Supports MP4, MOV, WebM, MKV, AVI, MP3, WAV, M4A, OGG &amp;
                  FLAC • Processed 100% locally in your browser
                </p>
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-950/80 border border-slate-800 rounded-xl p-4">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-11 h-11 rounded-xl bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center shrink-0">
                    {isVideoFile(mediaFile) ? (
                      <FileVideo className="w-5 h-5 text-indigo-400" />
                    ) : (
                      <FileAudio className="w-5 h-5 text-cyan-400" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-white truncate">
                      {mediaFile.name}
                    </p>
                    <p className="text-xs text-slate-400">
                      {formatBytes(mediaFile.size)} •{" "}
                      {isVideoFile(mediaFile) ? "Video File" : "Audio File"}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={isRunning}
                  onClick={handleRemoveFile}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-rose-300 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 transition disabled:opacity-50"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Change File
                </button>
              </div>
            )}
          </div>

          {/* Step 2: Language & AI Voice Controls */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <label
                htmlFor="source-lang-select"
                className="text-xs font-bold uppercase tracking-wider text-slate-400 block"
              >
                Video Spoken Language
              </label>
              <select
                id="source-lang-select"
                value={sourceLang}
                disabled={isRunning}
                onChange={(e) => setSourceLang(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 focus:border-indigo-500 rounded-xl px-3.5 py-2.5 text-sm text-slate-100 outline-none disabled:opacity-60"
              >
                {SOURCE_LANGUAGES.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <label
                htmlFor="target-lang-select"
                className="text-xs font-bold uppercase tracking-wider text-slate-400 block"
              >
                Target Language
              </label>
              <select
                id="target-lang-select"
                value={targetLang}
                disabled={isRunning}
                onChange={(e) =>
                  handleTargetLangChange(
                    e.target.value as "ur" | "hi" | "ar" | "en" | "es"
                  )
                }
                className="w-full bg-slate-950 border border-slate-700 focus:border-indigo-500 rounded-xl px-3.5 py-2.5 text-sm text-slate-100 outline-none disabled:opacity-60"
              >
                {TARGET_LANGUAGES.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <label
                htmlFor="ai-voice-select"
                className="text-xs font-bold uppercase tracking-wider text-slate-400 block"
              >
                AI Voice (Male / Female)
              </label>
              <select
                id="ai-voice-select"
                value={selectedVoice.id}
                disabled={isRunning || regeneratingVoice}
                onChange={(e) => handleSwitchVoiceAndRegenerate(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 focus:border-indigo-500 rounded-xl px-3.5 py-2.5 text-sm text-slate-100 outline-none disabled:opacity-60"
              >
                {voicesForTarget.map((voice) => (
                  <option key={voice.id} value={voice.id}>
                    {voice.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Standard Voice Disclaimer */}
          <div className="flex items-start gap-3 bg-amber-500/10 border border-amber-500/30 rounded-xl p-4 text-xs sm:text-sm text-amber-200 leading-relaxed">
            <Info className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <p>
              <strong>Note:</strong> The AI voiceover uses a standard voice, not
              the original speaker&apos;s voice. You can mix this MP3 with your
              video in CapCut.
            </p>
          </div>

          {/* Action Button */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-1">
            <div className="flex items-center gap-2 text-xs text-emerald-400">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>
                FFmpeg &amp; Whisper run 100% locally — your video file never
                leaves your device.
              </span>
            </div>

            <button
              type="button"
              disabled={!mediaFile || isRunning}
              onClick={handleTranslateAndGenerate}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-sm font-bold text-white bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 shadow-lg shadow-indigo-600/25 transition disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              {isRunning ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  Translate &amp; Generate
                </>
              )}
            </button>
          </div>

          {/* 4-Stage Pipeline Progress Bar */}
          {(isRunning || stage === "done" || stage === "error") && (
            <div className="bg-slate-950/90 border border-slate-800 rounded-2xl p-5 space-y-4">
              {/* Stepper Labels */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {PIPELINE_STEPS.map((step, idx) => {
                  const isCompleted = activeStepIndex > idx;
                  const isActive = activeStepIndex === idx && isRunning;
                  return (
                    <div
                      key={step.id}
                      className={`rounded-xl border px-3 py-2.5 flex items-center gap-2 text-xs font-semibold transition ${
                        isCompleted
                          ? "bg-emerald-500/10 border-emerald-500/40 text-emerald-300"
                          : isActive
                          ? "bg-indigo-500/15 border-indigo-500/50 text-indigo-200"
                          : "bg-slate-900/70 border-slate-800 text-slate-500"
                      }`}
                    >
                      {isCompleted ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                      ) : isActive ? (
                        <Loader2 className="w-4 h-4 text-indigo-400 animate-spin shrink-0" />
                      ) : (
                        <span className="w-4 h-4 rounded-full border border-slate-700 text-[10px] flex items-center justify-center shrink-0">
                          {idx + 1}
                        </span>
                      )}
                      <span className="truncate">{step.label}</span>
                    </div>
                  );
                })}
              </div>

              {/* Overall Progress Bar */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-300 font-medium">
                    {statusText}
                  </span>
                  <span className="text-indigo-400 font-bold tabular-nums">
                    {progress}%
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      stage === "error"
                        ? "bg-rose-500"
                        : stage === "done"
                        ? "bg-emerald-500"
                        : "bg-gradient-to-r from-indigo-500 via-purple-500 to-cyan-400"
                    }`}
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>

              {errorMessage && (
                <div className="flex items-start gap-2.5 bg-rose-500/10 border border-rose-500/30 text-rose-300 rounded-xl p-3.5 text-xs sm:text-sm">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
                  <span>{errorMessage}</span>
                </div>
              )}
            </div>
          )}

          {/* Results Area */}
          {stage === "done" && audioBlobUrl && srtBlobUrl && (
            <div className="bg-slate-950/90 border border-emerald-500/30 rounded-2xl p-6 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center">
                    <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-white">
                      Translated Subtitles &amp; AI Voiceover Ready
                    </h2>
                    <p className="text-xs text-slate-400">
                      Target: {selectedTargetMeta.label} • {cues.length}{" "}
                      timestamped subtitle cues
                    </p>
                  </div>
                </div>
              </div>

              {/* Audio Player */}
              <div className="space-y-2.5 bg-slate-900/80 border border-slate-800 rounded-xl p-4">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2 text-xs font-semibold text-indigo-300">
                    <Volume2 className="w-4 h-4" />
                    Preview Generated AI Voiceover ({selectedVoice.label})
                  </div>
                  {regeneratingVoice && (
                    <span className="inline-flex items-center gap-1.5 text-xs text-amber-300">
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      Switching voice...
                    </span>
                  )}
                </div>
                <audio
                  key={audioBlobUrl}
                  controls
                  src={audioBlobUrl}
                  className="w-full accent-indigo-500"
                />
              </div>

              {/* Two Primary Download Buttons */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={handleDownloadSrt}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl text-sm font-bold text-white bg-indigo-600 hover:bg-indigo-500 shadow-lg shadow-indigo-600/20 transition cursor-pointer"
                >
                  <Subtitles className="w-4 h-4" />
                  Download Subtitles (.srt)
                </button>

                <button
                  type="button"
                  onClick={handleDownloadMp3}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-500 shadow-lg shadow-emerald-600/20 transition cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  Download AI Voiceover (.mp3)
                </button>
              </div>

              {/* Subtitle & SRT Preview Tabs */}
              <div className="space-y-3 pt-2">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="inline-flex bg-slate-900 border border-slate-800 rounded-xl p-1">
                    <button
                      type="button"
                      onClick={() => setActivePreviewTab("cues")}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                        activePreviewTab === "cues"
                          ? "bg-indigo-600 text-white"
                          : "text-slate-400 hover:text-white"
                      }`}
                    >
                      Side-by-Side Cues ({cues.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setActivePreviewTab("srt")}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                        activePreviewTab === "srt"
                          ? "bg-indigo-600 text-white"
                          : "text-slate-400 hover:text-white"
                      }`}
                    >
                      Raw .SRT Preview
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={handleCopySrt}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-300 bg-slate-900 hover:bg-slate-800 border border-slate-700 transition cursor-pointer"
                  >
                    {copiedSrt ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        Copied .SRT
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        Copy .SRT Text
                      </>
                    )}
                  </button>
                </div>

                {activePreviewTab === "cues" ? (
                  <div className="max-h-80 overflow-y-auto space-y-2.5 pr-1">
                    {cues.map((cue) => (
                      <div
                        key={cue.index}
                        className="bg-slate-900/70 border border-slate-800 rounded-xl p-3.5 space-y-1.5"
                      >
                        <div className="flex items-center justify-between text-[11px] font-mono text-indigo-400">
                          <span>#{cue.index}</span>
                          <span>
                            {formatSrtTime(cue.startSec)} →{" "}
                            {formatSrtTime(cue.endSec)}
                          </span>
                        </div>
                        <p className="text-xs text-slate-400">
                          {cue.originalText}
                        </p>
                        <p
                          dir={selectedTargetMeta.rtl ? "rtl" : "ltr"}
                          className={`text-sm font-medium text-white ${
                            selectedTargetMeta.rtl ? "text-right leading-8" : ""
                          }`}
                        >
                          {cue.translatedText}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <pre
                    dir={selectedTargetMeta.rtl ? "rtl" : "ltr"}
                    className="max-h-80 overflow-y-auto bg-slate-900 border border-slate-800 rounded-xl p-4 text-xs font-mono text-slate-200 whitespace-pre-wrap leading-relaxed"
                  >
                    {srtContent}
                  </pre>
                )}
              </div>
            </div>
          )}
        </section>

        {/* SEO Content Section */}
        <ToolSeoContent
          toolName="QuickConvert Video Subtitle & Voiceover Translator"
          aboutParagraphs={[
            "Translating a video for global YouTube, TikTok, Instagram Reels, or educational audiences normally requires juggling three paid apps—one to transcribe speech, another to translate timestamps without breaking .SRT syntax, and a third to record a voiceover in Urdu, Hindi, Arabic, English, or Spanish. QuickConvert combines all four steps into a single privacy-first browser studio.",
            "Using FFmpeg WebAssembly and OpenAI Whisper running directly on your device, your raw video file never leaves your computer. Once timestamped captions are extracted locally, our lightweight translation and Text-to-Speech endpoints generate a ready-to-import UTF-8 .SRT subtitle file alongside a clear MP3 voiceover track you can drop straight into CapCut, Premiere Pro, or DaVinci Resolve.",
          ]}
          howToSteps={[
            {
              title: "Upload Any Video or Audio Clip",
              detail:
                "Drop an MP4, MOV, WebM, MKV, MP3, WAV, or M4A file into the uploader and select the spoken language.",
            },
            {
              title: "Pick Target Language & AI Voice",
              detail:
                "Choose Urdu, Hindi, Arabic, English, or Spanish as your target language and pick your preferred standard AI narrator voice.",
            },
            {
              title: "Download .SRT & .MP3 for CapCut",
              detail:
                "Click Translate & Generate to download both the synced .srt caption file and the MP3 voiceover track—then combine them with your video in CapCut.",
            },
          ]}
          highlights={[
            "100% client-side FFmpeg audio extraction & Whisper AI speech recognition—your raw video never uploads.",
            "Exports standards-compliant UTF-8 (with BOM) .SRT files so Urdu, Hindi, and Arabic scripts display crisply in CapCut & YouTube.",
            "Generates a playable & downloadable MP3 AI voiceover matched to your chosen target language.",
            "Completely free with no account registration, no watermarks, and instant browser downloads.",
          ]}
        />

        {/* FAQ Section */}
        <section
          aria-labelledby="subtitle-translator-faq"
          className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 sm:p-8 space-y-6"
        >
          <div className="flex items-center justify-between gap-4 flex-wrap border-b border-slate-800/80 pb-4">
            <div className="flex items-center gap-2.5">
              <HelpCircle className="w-5 h-5 text-indigo-400 shrink-0" />
              <h2
                id="subtitle-translator-faq"
                className="text-xl sm:text-2xl font-bold text-white tracking-tight"
              >
                Frequently Asked Questions
              </h2>
            </div>
            <Link
              href="/blog/how-to-translate-video-subtitles-and-generate-ai-voiceovers-for-free"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-400 hover:text-indigo-300 transition"
            >
              <BookOpen className="w-3.5 h-3.5" />
              Read the Complete Video Translation Guide →
            </Link>
          </div>

          <div className="space-y-4">
            {SUBTITLE_TRANSLATOR_FAQS.map((faq, idx) => (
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
      </main>
    </div>
  );
}
