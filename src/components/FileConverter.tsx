"use client";

import React, { useState, useRef, useCallback, useEffect } from "react";
import Link from "next/link";
import { useDropzone } from "react-dropzone";
import SharedDropzone from "@/components/ui/SharedDropzone";
import type { FFmpeg as FFmpegInstance, FFFSType } from "@ffmpeg/ffmpeg";
import {
  GIF_DEFAULTS,
  LARGE_FILE_CLEANUP_THRESHOLD_BYTES,
  GIF_PRE_CONVERSION_WARNING,
  GIF_POST_CONVERSION_HINT,
  clampGifWidth,
  clampGifFps,
  clampGifDuration,
  estimateGifSizeBytes,
  formatEstimatedGifSize,
  shouldShowGifPreWarning,
  shouldShowGifPostHint,
  isFFmpegCrashError,
} from "@/lib/gifUtils";
import {
  type VideoQualityPreset,
  type VideoBitrateMode,
  type VideoResolutionOption,
  QUALITY_PRESET_OPTIONS,
  MANUAL_VIDEO_BITRATE_OPTIONS,
  LARGE_VIDEO_FAST_PRESET_NOTE,
  LOW_BITRATE_WARNING,
  FFMPEG_MEMORY_RESTART_MESSAGE,
  DEFAULT_VIDEO_FPS,
  getDefaultQualityPresetForSize,
  resolveOutputDimensions,
  getEffectiveVideoBitrateBps,
  getEffectiveDurationSeconds,
  estimateVideoSizeBytes,
  isLowBitrateForResolution,
  buildVideoFFmpegOutputArgs,
  getOutputFileExtension,
  containsFFmpegAbortText,
  parseTimecodeToSeconds,
} from "@/lib/videoEncodingUtils";
import {
  type Mp3QualityProfile,
  LARGE_AUDIO_EXTRACT_SIZE_BYTES,
  MAX_FFMPEG_LOG_LINES,
  LONG_AUDIO_GUARD_WARNING,
  OVER_1GB_M4A_RECOMMENDATION,
  FORCE_TRIM_REQUIRED_ERROR,
  isFastAudioCopyFormat,
  isOver1GBFile,
  shouldDefaultToFastAudioCopy,
  requiresLongAudioGuard,
  isLargeFileMissingTrimEnd,
  buildMp3ChunkPlan,
  buildAudioExtractStep1Args,
  buildChunkedMp3FFmpegArgs,
  buildConcatListContent,
  buildConcatMp3FFmpegArgs,
  buildFastAudioCopyFFmpegArgs,
  shouldUseChunkedMp3,
  parseDurationFromFFmpegLogs,
  verifyMediaOutputBytes,
  isExplicitOomError,
  extractFFmpegErrorSummary,
  formatFFmpegErrorDetails,
} from "@/lib/audioExtractionUtils";
import {
  Upload,
  FileVideo,
  FileAudio,
  FileImage,
  FileText,
  FileSpreadsheet,
  Download,
  Trash2,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Sparkles,
  ShieldCheck,
  Sliders,
  Play,
  Loader2,
  ChevronDown,
  ChevronUp,
  Settings2,
  Info,
  X,
} from "lucide-react";

type FileCategory =
  | "image"
  | "video"
  | "audio"
  | "pdf"
  | "spreadsheet"
  | "document"
  | "unknown";

class FFmpegDiagnosticError extends Error {
  summary: string;
  details: string;
  isOom: boolean;
  needsRestart: boolean;

  constructor(params: {
    summary: string;
    details: string;
    isOom: boolean;
    needsRestart: boolean;
  }) {
    super(params.summary);
    this.name = "FFmpegDiagnosticError";
    this.summary = params.summary;
    this.details = params.details;
    this.isOom = params.isOom;
    this.needsRestart = params.needsRestart;
  }
}

interface VideoMetadata {
  duration?: number;
  width?: number;
  height?: number;
  fps: number;
}

function extractVideoMetadata(file: File): Promise<VideoMetadata> {
  return new Promise((resolve) => {
    const fallback: VideoMetadata = { fps: DEFAULT_VIDEO_FPS };
    if (typeof document === "undefined") {
      resolve(fallback);
      return;
    }

    const video = document.createElement("video");
    const objectUrl = URL.createObjectURL(file);
    let settled = false;

    const finish = (meta: VideoMetadata) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      URL.revokeObjectURL(objectUrl);
      video.removeAttribute("src");
      video.load();
      resolve(meta);
    };

    const timer = setTimeout(() => finish(fallback), 4000);

    video.preload = "metadata";
    video.muted = true;
    video.onloadedmetadata = () => {
      finish({
        duration:
          Number.isFinite(video.duration) && video.duration > 0
            ? video.duration
            : undefined,
        width: video.videoWidth > 0 ? video.videoWidth : undefined,
        height: video.videoHeight > 0 ? video.videoHeight : undefined,
        fps: DEFAULT_VIDEO_FPS,
      });
    };
    video.onerror = () => finish(fallback);
    video.src = objectUrl;
  });
}

interface AdvancedSettings {
  // Image options
  quality: number; // 1 - 100
  resizeWidth: string;
  resizeHeight: string;
  // Video / Audio options
  resolution: VideoResolutionOption;
  qualityPreset: VideoQualityPreset;
  bitrateMode: VideoBitrateMode;
  manualVideoBitrate: string;
  bitrate: "auto" | "128k" | "192k" | "320k" | "2M";
  mp3Profile: Mp3QualityProfile;
  trimStart: string; // e.g., "00:00:00" or seconds
  trimEnd: string;   // e.g., "00:00:10" or seconds
  // Animated GIF options
  gifWidth: number;    // default 480 (160 - 1080)
  gifFps: number;      // default 12 (5 - 30)
  gifDuration: number; // default 6 (1 - 15)
}

interface QueueItem {
  id: string;
  file: File;
  detectedMime: string;
  category: FileCategory;
  targetFormat: string;
  showAdvanced: boolean;
  advanced: AdvancedSettings;
  autoFastPresetApplied?: boolean;
  videoMeta?: VideoMetadata;
  status: "idle" | "converting" | "done" | "error";
  progress: number;
  outputUrl?: string;
  outputName?: string;
  outputSize?: number;
  statusMessage?: string;
  errorMessage?: string;
  errorDetails?: string;
  showErrorDetails?: boolean;
}

const FORMAT_OPTIONS: Record<
  FileCategory,
  { label: string; value: string; mime: string }[]
> = {
  image: [
    { label: "PNG (Lossless)", value: "png", mime: "image/png" },
    { label: "JPG / JPEG", value: "jpg", mime: "image/jpeg" },
    { label: "WebP (Modern)", value: "webp", mime: "image/webp" },
    { label: "AVIF (Next-Gen)", value: "avif", mime: "image/avif" },
    { label: "BMP (Bitmap)", value: "bmp", mime: "image/bmp" },
    { label: "ICO (Icon 64x64)", value: "ico", mime: "image/x-icon" },
    { label: "PDF (Image to PDF)", value: "pdf", mime: "application/pdf" },
  ],
  video: [
    { label: "MP4 (H.264 Universal)", value: "mp4", mime: "video/mp4" },
    {
      label: "Maximum compatibility (Baseline)",
      value: "mp4-baseline",
      mime: "video/mp4",
    },
    { label: "WebM (VP8 Web)", value: "webm", mime: "video/webm" },
    { label: "GIF (Animated)", value: "gif", mime: "image/gif" },
    { label: "AVI (Audio Video Interleave)", value: "avi", mime: "video/x-msvideo" },
    { label: "MKV (Matroska)", value: "mkv", mime: "video/x-matroska" },
    { label: "MP3 (Extract Audio)", value: "mp3", mime: "audio/mpeg" },
    {
      label: "M4A (Audio Extract - Fast Copy)",
      value: "m4a-copy",
      mime: "audio/mp4",
    },
    { label: "WAV (Extract Lossless Audio)", value: "wav", mime: "audio/wav" },
  ],
  audio: [
    { label: "MP3 (Universal)", value: "mp3", mime: "audio/mpeg" },
    { label: "WAV (Uncompressed PCM)", value: "wav", mime: "audio/wav" },
    { label: "OGG (Vorbis)", value: "ogg", mime: "audio/ogg" },
    { label: "M4A / AAC", value: "m4a", mime: "audio/mp4" },
    { label: "FLAC (Lossless)", value: "flac", mime: "audio/flac" },
  ],
  pdf: [
    {
      label: "Word (DOCX)",
      value: "docx",
      mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    },
    {
      label: "Excel (XLSX)",
      value: "xlsx",
      mime: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    },
    { label: "PNG (PDF Page to PNG)", value: "png", mime: "image/png" },
    { label: "JPG (PDF Page to JPG)", value: "jpg", mime: "image/jpeg" },
    { label: "TXT (Extract PDF Text)", value: "txt", mime: "text/plain" },
  ],
  spreadsheet: [
    {
      label: "PDF (Spreadsheet to PDF Table)",
      value: "pdf",
      mime: "application/pdf",
    },
    {
      label: "Excel (XLSX)",
      value: "xlsx",
      mime: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    },
    {
      label: "CSV (Comma-Separated)",
      value: "csv",
      mime: "text/csv",
    },
  ],
  document: [
    { label: "PDF (Document to PDF)", value: "pdf", mime: "application/pdf" },
    { label: "TXT (Plain Text)", value: "txt", mime: "text/plain" },
    { label: "HTML (Formatted HTML)", value: "html", mime: "text/html" },
  ],
  unknown: [],
};

// Smart file type detection using magic bytes (file-type) + MIME + extension fallback
async function detectSmartCategory(
  file: File
): Promise<{ category: FileCategory; detectedMime: string; ext: string }> {
  const ext = file.name.split(".").pop()?.toLowerCase() || "";
  let mime = file.type.toLowerCase();

  // Check Office & CSV extensions before ZIP/CFB magic-byte inspection
  if (
    ext === "xlsx" ||
    ext === "xls" ||
    ext === "csv" ||
    mime.includes("spreadsheetml") ||
    mime === "application/vnd.ms-excel" ||
    mime === "text/csv"
  ) {
    const resolvedMime =
      ext === "csv" || mime === "text/csv"
        ? "text/csv"
        : ext === "xls" || mime === "application/vnd.ms-excel"
        ? "application/vnd.ms-excel"
        : "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
    return {
      category: "spreadsheet",
      detectedMime: resolvedMime,
      ext: ext || "xlsx",
    };
  }

  try {
    const slice = await file.slice(0, 4100).arrayBuffer();
    const { fileTypeFromBuffer } = await import("file-type");
    const detected = await fileTypeFromBuffer(new Uint8Array(slice));
    if (detected) {
      // Note: DOCX is a zip container, so check extension for docx first
      if (ext === "docx" || file.type.includes("wordprocessingml")) {
        return {
          category: "document",
          detectedMime:
            "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
          ext: "docx",
        };
      }
      mime = detected.mime.toLowerCase();
    }
  } catch {
    // Fallback to browser MIME and file extension
  }

  if (mime === "application/pdf" || ext === "pdf") {
    return { category: "pdf", detectedMime: "application/pdf", ext: "pdf" };
  }

  if (
    ext === "docx" ||
    ext === "doc" ||
    ext === "txt" ||
    ext === "md" ||
    ext === "rtf" ||
    mime.includes("wordprocessingml") ||
    mime.startsWith("text/")
  ) {
    return {
      category: "document",
      detectedMime: mime || "text/plain",
      ext,
    };
  }

  if (
    mime.startsWith("image/") ||
    ["png", "jpg", "jpeg", "webp", "avif", "bmp", "ico", "gif", "svg", "heic", "heif"].includes(ext)
  ) {
    return { category: "image", detectedMime: mime || `image/${ext}`, ext };
  }

  if (
    mime.startsWith("video/") ||
    ["mp4", "mov", "avi", "mkv", "webm", "m4v", "wmv", "flv"].includes(ext)
  ) {
    return { category: "video", detectedMime: mime || `video/${ext}`, ext };
  }

  if (
    mime.startsWith("audio/") ||
    ["mp3", "wav", "ogg", "aac", "flac", "m4a", "wma"].includes(ext)
  ) {
    return { category: "audio", detectedMime: mime || `audio/${ext}`, ext };
  }

  return { category: "unknown", detectedMime: mime || "unknown", ext };
}

function getDefaultTargetFormat(
  category: FileCategory,
  currentExt: string,
  preferredFormat?: string
): string {
  const options = FORMAT_OPTIONS[category];
  if (!options || options.length === 0) return "";
  if (preferredFormat) {
    const normalized = preferredFormat.trim().toLowerCase();
    const matched = options.find((o) => o.value === normalized);
    if (matched) return matched.value;
  }
  if (category === "image" && currentExt === "png") return "webp";
  if (category === "image" && (currentExt === "jpg" || currentExt === "jpeg")) return "png";
  if (category === "video" && currentExt === "mp4") return "mp3";
  if (category === "video" && currentExt === "mov") return "mp4";
  if (category === "pdf") return "docx";
  if (category === "spreadsheet") return "pdf";
  if (category === "document" && currentExt === "docx") return "pdf";
  if (category === "document" && currentExt === "txt") return "pdf";
  const diff = options.find((o) => o.value !== currentExt);
  return diff ? diff.value : options[0].value;
}

function formatBytes(bytes?: number): string {
  if (!bytes || bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
}

function formatDurationShort(seconds?: number): string | null {
  if (typeof seconds !== "number" || !Number.isFinite(seconds) || seconds <= 0) {
    return null;
  }
  const total = Math.round(seconds);
  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

// Helper to build a valid uncompressed 24/32-bit BMP file buffer from ImageData
function encodeBMPFromCanvas(canvas: HTMLCanvasElement): Blob {
  const width = canvas.width;
  const height = canvas.height;
  const ctx = canvas.getContext("2d")!;
  const imgData = ctx.getImageData(0, 0, width, height).data;

  const rowSize = Math.floor((32 * width + 31) / 32) * 4;
  const pixelArraySize = rowSize * height;
  const fileSize = 54 + pixelArraySize;

  const buffer = new ArrayBuffer(fileSize);
  const view = new DataView(buffer);

  // Bitmap file header (14 bytes)
  view.setUint8(0, 0x42); // 'B'
  view.setUint8(1, 0x4d); // 'M'
  view.setUint32(2, fileSize, true);
  view.setUint32(6, 0, true);
  view.setUint32(10, 54, true);

  // DIB header BITMAPINFOHEADER (40 bytes)
  view.setUint32(14, 40, true);
  view.setInt32(18, width, true);
  view.setInt32(22, -height, true); // top-down
  view.setUint16(26, 1, true);
  view.setUint16(28, 32, true); // 32-bit BGRA
  view.setUint32(30, 0, true);
  view.setUint32(34, pixelArraySize, true);
  view.setInt32(38, 2835, true);
  view.setInt32(42, 2835, true);
  view.setUint32(46, 0, true);
  view.setUint32(50, 0, true);

  let offset = 54;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      view.setUint8(offset++, imgData[idx + 2]); // B
      view.setUint8(offset++, imgData[idx + 1]); // G
      view.setUint8(offset++, imgData[idx]);     // R
      view.setUint8(offset++, imgData[idx + 3]); // A
    }
  }

  return new Blob([buffer], { type: "image/bmp" });
}

// Helper to wrap a PNG blob inside a valid Windows .ICO container
async function encodeICOFromCanvas(sourceCanvas: HTMLCanvasElement): Promise<Blob> {
  const iconCanvas = document.createElement("canvas");
  iconCanvas.width = 64;
  iconCanvas.height = 64;
  const ctx = iconCanvas.getContext("2d")!;
  ctx.drawImage(sourceCanvas, 0, 0, 64, 64);

  const pngBlob: Blob = await new Promise((res, rej) =>
    iconCanvas.toBlob((b) => (b ? res(b) : rej(new Error("ICO PNG encode failed"))), "image/png")
  );
  const pngBytes = new Uint8Array(await pngBlob.arrayBuffer());

  const icoBuffer = new ArrayBuffer(22 + pngBytes.length);
  const view = new DataView(icoBuffer);

  // ICONDIR header (6 bytes)
  view.setUint16(0, 0, true); // Reserved
  view.setUint16(2, 1, true); // Type 1 = ICO
  view.setUint16(4, 1, true); // 1 image

  // ICONDIRENTRY (16 bytes)
  view.setUint8(6, 64);  // Width
  view.setUint8(7, 64);  // Height
  view.setUint8(8, 0);   // Color palette
  view.setUint8(9, 0);   // Reserved
  view.setUint16(10, 1, true); // Color planes
  view.setUint16(12, 32, true); // Bits per pixel
  view.setUint32(14, pngBytes.length, true); // Image size
  view.setUint32(18, 22, true); // Offset

  new Uint8Array(icoBuffer, 22).set(pngBytes);
  return new Blob([icoBuffer], { type: "image/x-icon" });
}

export interface FileConverterProps {
  defaultOutputFormat?: string;
  defaultCompressMode?: boolean;
}

export default function FileConverter({
  defaultOutputFormat,
  defaultCompressMode = false,
}: FileConverterProps = {}) {
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [isBatchRunning, setIsBatchRunning] = useState(false);
  const [ffmpegLoaded, setFfmpegLoaded] = useState(false);
  const [ffmpegLoading, setFfmpegLoading] = useState(false);
  const [ffmpegRestarting, setFfmpegRestarting] = useState(false);
  const [ffmpegLog, setFfmpegLog] = useState<string>("");
  const [engineToast, setEngineToast] = useState<string | null>(null);
  const [defaultGifWidth, setDefaultGifWidth] = useState<number>(GIF_DEFAULTS.width);
  const [defaultGifFps, setDefaultGifFps] = useState<number>(GIF_DEFAULTS.fps);
  const [defaultGifDuration, setDefaultGifDuration] = useState<number>(GIF_DEFAULTS.duration);
  const ffmpegRef = useRef<FFmpegInstance | null>(null);
  const loadPromiseRef = useRef<Promise<FFmpegInstance> | null>(null);
  const activeItemIdRef = useRef<string | null>(null);
  const chunkProgressRangeRef = useRef<{ base: number; span: number } | null>(null);
  const ffmpegAbortedInLogRef = useRef<boolean>(false);
  const recentFfmpegLogsRef = useRef<string[]>([]);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const queueRef = useRef<QueueItem[]>([]);

  useEffect(() => {
    queueRef.current = queue;
  }, [queue]);

  const showEngineToast = useCallback((message: string) => {
    setEngineToast(message);
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = setTimeout(() => {
      setEngineToast(null);
      toastTimerRef.current = null;
    }, 8000);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
      queueRef.current.forEach((item) => {
        if (item.outputUrl) {
          URL.revokeObjectURL(item.outputUrl);
        }
      });
    };
  }, []);

  // Lazy-load @ffmpeg/ffmpeg & WebAssembly core ONLY when the user converts a video/audio file
  const ensureFFmpegLoaded = async (forceReload = false): Promise<FFmpegInstance> => {
    if (!forceReload && ffmpegRef.current && ffmpegLoaded) {
      return ffmpegRef.current;
    }

    if (!forceReload && loadPromiseRef.current) {
      return loadPromiseRef.current;
    }

    const loadTask = (async () => {
      setFfmpegLoaded(false);
      setFfmpegLoading(true);
      setFfmpegLog(
        forceReload
          ? "Restarting FFmpeg WebAssembly engine..."
          : "Loading FFmpeg WebAssembly engine on demand..."
      );

      try {
        const [{ FFmpeg }, { toBlobURL }] = await Promise.all([
          import("@ffmpeg/ffmpeg"),
          import("@ffmpeg/util"),
        ]);

        const ffmpeg = new FFmpeg();
        ffmpegRef.current = ffmpeg;

        ffmpeg.on("log", ({ message }) => {
          recentFfmpegLogsRef.current = [
            ...recentFfmpegLogsRef.current.slice(-(MAX_FFMPEG_LOG_LINES - 1)),
            message,
          ];
          if (containsFFmpegAbortText(message)) {
            ffmpegAbortedInLogRef.current = true;
          }
          setFfmpegLog(message);
        });

        ffmpeg.on("progress", ({ progress }) => {
          const currentId = activeItemIdRef.current;
          if (currentId) {
            const clamped = Math.min(1, Math.max(0, progress));
            const chunkRange = chunkProgressRangeRef.current;
            // Cap progress at 95% until final output has been read and header-verified
            const pct = chunkRange
              ? Math.min(
                  95,
                  Math.max(
                    5,
                    Math.round(chunkRange.base + clamped * chunkRange.span)
                  )
                )
              : Math.min(95, Math.max(8, Math.round(clamped * 95)));
            setQueue((prev) =>
              prev.map((item) =>
                item.id === currentId ? { ...item, progress: pct } : item
              )
            );
          }
        });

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

        setFfmpegLoaded(true);
        setFfmpegLoading(false);
        setFfmpegRestarting(false);
        setFfmpegLog("FFmpeg WASM ready (100% browser-local)");
        return ffmpeg;
      } catch (err) {
        ffmpegRef.current = null;
        setFfmpegLoaded(false);
        setFfmpegLoading(false);
        setFfmpegRestarting(false);
        if (isFFmpegCrashError(err) || containsFFmpegAbortText(String(err))) {
          const logs = [...recentFfmpegLogsRef.current];
          const isOom = isExplicitOomError(String(err), logs);
          throw new FFmpegDiagnosticError({
            summary: isOom
              ? FFMPEG_MEMORY_RESTART_MESSAGE
              : `FFmpeg WebAssembly failed to initialize: ${err instanceof Error ? err.message : String(err)}`,
            details: formatFFmpegErrorDetails({
              stage: "FFmpeg WASM Initialization",
              error: err,
              logs,
            }),
            isOom,
            needsRestart: true,
          });
        }
        throw new Error(
          `Failed to initialize FFmpeg WASM: ${err instanceof Error ? err.message : String(err)}`
        );
      } finally {
        loadPromiseRef.current = null;
      }
    })();

    loadPromiseRef.current = loadTask;
    return loadTask;
  };

  // Terminate and cleanly re-initialize FFmpeg to recover from WASM crashes or reclaim memory (>500MB files)
  const restartFFmpegEngine = async (reason?: string): Promise<void> => {
    setFfmpegLoaded(false);
    setFfmpegRestarting(true);
    setFfmpegLoading(true);
    setFfmpegLog(reason || "Restarting FFmpeg engine and clearing memory...");
    loadPromiseRef.current = null;

    const existing = ffmpegRef.current;
    ffmpegRef.current = null;
    if (existing) {
      try {
        await existing.terminate();
      } catch {
        // ignore terminate errors on an already-aborted instance
      }
    }

    try {
      await ensureFFmpegLoaded(true);
    } catch {
      setFfmpegLoaded(false);
      setFfmpegLoading(false);
      setFfmpegRestarting(false);
    }
  };

  // Smart Dropzone Handler
  const onDrop = useCallback(
    async (acceptedFiles: File[]) => {
      const newItems: QueueItem[] = [];

      for (const file of acceptedFiles) {
        const { category, detectedMime, ext } = await detectSmartCategory(file);
        const baseTarget = getDefaultTargetFormat(
          category,
          ext,
          defaultOutputFormat
        );
        // For >1 GB video files, default MP3 targets to Fast Audio Copy (M4A)
        // while still allowing the user to select two-step chunked MP3
        const resolvedTarget = shouldDefaultToFastAudioCopy({
          category,
          fileSizeBytes: file.size,
          targetFormat: baseTarget,
        })
          ? "m4a-copy"
          : baseTarget;
        const { preset: defaultPreset, autoFastApplied } =
          category === "video"
            ? getDefaultQualityPresetForSize(file.size)
            : { preset: "balanced" as VideoQualityPreset, autoFastApplied: false };
        const videoMeta =
          category === "video" || category === "audio"
            ? await extractVideoMetadata(file)
            : undefined;

        newItems.push({
          id: `${file.name}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          file,
          detectedMime,
          category,
          targetFormat: resolvedTarget,
          showAdvanced: defaultCompressMode && category !== "video",
          autoFastPresetApplied: autoFastApplied,
          videoMeta,
          advanced: {
            quality: defaultCompressMode ? 78 : 92,
            resizeWidth: "",
            resizeHeight: "",
            resolution: "original",
            qualityPreset: defaultPreset,
            bitrateMode: "auto",
            manualVideoBitrate: "2M",
            bitrate: defaultCompressMode ? "2M" : "auto",
            mp3Profile: "speech",
            trimStart: "",
            trimEnd: "",
            gifWidth: clampGifWidth(defaultGifWidth),
            gifFps: clampGifFps(defaultGifFps),
            gifDuration: clampGifDuration(defaultGifDuration),
          },
          status: category === "unknown" ? "error" : "idle",
          progress: 0,
          errorMessage:
            category === "unknown"
              ? "Unsupported file format. Please drop an Image, Video, Audio, PDF, or Document."
              : undefined,
        });
      }

      setQueue((prev) => [...prev, ...newItems]);
    },
    [
      defaultOutputFormat,
      defaultCompressMode,
      defaultGifWidth,
      defaultGifFps,
      defaultGifDuration,
    ]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    multiple: true,
  });

  // Instant Sample File Generators for 1-click testing across all categories
  const addDemoSample = async (type: "image" | "audio" | "pdf" | "document") => {
    if (type === "image") {
      const canvas = document.createElement("canvas");
      canvas.width = 800;
      canvas.height = 500;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        const grad = ctx.createLinearGradient(0, 0, 800, 500);
        grad.addColorStop(0, "#4f46e5");
        grad.addColorStop(0.5, "#9333ea");
        grad.addColorStop(1, "#ec4899");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 800, 500);
        ctx.fillStyle = "rgba(255,255,255,0.95)";
        ctx.font = "bold 42px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("QuickConvert & SEO Tools", 400, 225);
        ctx.font = "22px sans-serif";
        ctx.fillStyle = "rgba(255,255,255,0.85)";
        ctx.fillText("Convert to PNG, JPG, WebP, AVIF, BMP, ICO, or PDF", 400, 280);
      }
      canvas.toBlob((blob) => {
        if (!blob) return;
        const sampleFile = new File([blob], "sample-artwork.png", { type: "image/png" });
        onDrop([sampleFile]);
      }, "image/png");
    } else if (type === "audio") {
      const sampleRate = 44100;
      const durationSeconds = 2;
      const numSamples = sampleRate * durationSeconds;
      const buffer = new ArrayBuffer(44 + numSamples * 2);
      const view = new DataView(buffer);
      const writeString = (offset: number, str: string) => {
        for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
      };
      writeString(0, "RIFF");
      view.setUint32(4, 36 + numSamples * 2, true);
      writeString(8, "WAVE");
      writeString(12, "fmt ");
      view.setUint32(16, 16, true);
      view.setUint16(20, 1, true);
      view.setUint16(22, 1, true);
      view.setUint32(24, sampleRate, true);
      view.setUint32(28, sampleRate * 2, true);
      view.setUint16(32, 2, true);
      view.setUint16(34, 16, true);
      writeString(36, "data");
      view.setUint32(40, numSamples * 2, true);
      for (let i = 0; i < numSamples; i++) {
        const t = i / sampleRate;
        const freq = t < 1 ? 440 : 554.37;
        const envelope = Math.exp(-2.5 * (t % 1));
        const sample = Math.sin(2 * Math.PI * freq * t) * envelope * 0.6;
        view.setInt16(44 + i * 2, sample * 32767, true);
      }
      const wavBlob = new Blob([buffer], { type: "audio/wav" });
      onDrop([new File([wavBlob], "sample-chime.wav", { type: "audio/wav" })]);
    } else if (type === "pdf") {
      const { PDFDocument, StandardFonts, rgb } = await import("pdf-lib");
      const pdfDoc = await PDFDocument.create();
      const page = pdfDoc.addPage([600, 400]);
      const font = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
      const bodyFont = await pdfDoc.embedFont(StandardFonts.Helvetica);

      page.drawRectangle({
        x: 0,
        y: 0,
        width: 600,
        height: 400,
        color: rgb(0.08, 0.1, 0.18),
      });
      page.drawText("QuickConvert Universal PDF Sample", {
        x: 50,
        y: 310,
        size: 26,
        font,
        color: rgb(0.5, 0.55, 0.98),
      });
      page.drawText(
        "This PDF was generated 100% locally in your browser using pdf-lib.",
        { x: 50, y: 260, size: 14, font: bodyFont, color: rgb(0.9, 0.92, 0.95) }
      );
      page.drawText(
        "Convert this PDF into high-resolution PNG, JPG, or extracted TXT!",
        { x: 50, y: 230, size: 14, font: bodyFont, color: rgb(0.7, 0.75, 0.85) }
      );

      const pdfBytes = await pdfDoc.save();
      const pdfBlob = new Blob([pdfBytes.buffer as ArrayBuffer], {
        type: "application/pdf",
      });
      onDrop([new File([pdfBlob], "sample-brochure.pdf", { type: "application/pdf" })]);
    } else if (type === "document") {
      const sampleText = `QUICKCONVERT & SEO TOOLS — UNIVERSAL DOCUMENT CONVERTER\n\n1. 100% Client-Side Processing\nYour documents, PDFs, videos, audio tracks, and images never leave your device.\n\n2. Supported Document Workflows\n- Convert TXT, Markdown, or DOCX files directly to formatted PDF documents using jsPDF & mammoth.js.\n- Extract clean plain text or HTML from Word documents.\n\nGenerated locally on ${new Date().toLocaleDateString()}.`;
      const docBlob = new Blob([sampleText], { type: "text/plain" });
      onDrop([new File([docBlob], "sample-notes.txt", { type: "text/plain" })]);
    }
  };

  // Helper to update item progress smoothly
  const setItemProgress = (id: string, progress: number, statusMessage?: string) => {
    setQueue((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, progress, statusMessage: statusMessage ?? item.statusMessage }
          : item
      )
    );
  };

  // 1. IMAGE CONVERSIONS (HTML5 Canvas + pdf-lib for Image->PDF)
  const convertImage = async (
    item: QueueItem
  ): Promise<{ url: string; size: number; outputName: string }> => {
    setItemProgress(item.id, 25, "Decoding image into HTML5 Canvas...");

    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      const objectUrl = URL.createObjectURL(item.file);
      image.onload = () => {
        URL.revokeObjectURL(objectUrl);
        resolve(image);
      };
      image.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        reject(new Error("Failed to decode image in browser."));
      };
      image.src = objectUrl;
    });

    const targetW =
      parseInt(item.advanced.resizeWidth, 10) > 0
        ? parseInt(item.advanced.resizeWidth, 10)
        : img.naturalWidth || img.width;
    const targetH =
      parseInt(item.advanced.resizeHeight, 10) > 0
        ? parseInt(item.advanced.resizeHeight, 10)
        : img.naturalHeight || img.height;

    const canvas = document.createElement("canvas");
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Could not acquire 2D Canvas context.");

    if (item.targetFormat === "jpg" || item.targetFormat === "bmp") {
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    ctx.drawImage(img, 0, 0, targetW, targetH);

    setItemProgress(item.id, 65, `Encoding ${item.targetFormat.toUpperCase()}...`);
    const baseName = item.file.name.replace(/\.[^/.]+$/, "");
    const outputName = `${baseName}-converted.${item.targetFormat}`;
    const qualityRatio = Math.min(1, Math.max(0.05, item.advanced.quality / 100));

    // Image -> PDF using pdf-lib
    if (item.targetFormat === "pdf") {
      const pngBlob: Blob = await new Promise((res, rej) =>
        canvas.toBlob((b) => (b ? res(b) : rej(new Error("Canvas to PNG failed"))), "image/png")
      );
      const pngBytes = await pngBlob.arrayBuffer();
      const { PDFDocument } = await import("pdf-lib");
      const pdfDoc = await PDFDocument.create();
      const embeddedImage = await pdfDoc.embedPng(pngBytes);
      const page = pdfDoc.addPage([targetW, targetH]);
      page.drawImage(embeddedImage, { x: 0, y: 0, width: targetW, height: targetH });
      const pdfBytes = await pdfDoc.save();
      const pdfBlob = new Blob([pdfBytes.buffer as ArrayBuffer], {
        type: "application/pdf",
      });
      return {
        url: URL.createObjectURL(pdfBlob),
        size: pdfBlob.size,
        outputName,
      };
    }

    // Image -> BMP
    if (item.targetFormat === "bmp") {
      const bmpBlob = encodeBMPFromCanvas(canvas);
      return {
        url: URL.createObjectURL(bmpBlob),
        size: bmpBlob.size,
        outputName,
      };
    }

    // Image -> ICO
    if (item.targetFormat === "ico") {
      const icoBlob = await encodeICOFromCanvas(canvas);
      return {
        url: URL.createObjectURL(icoBlob),
        size: icoBlob.size,
        outputName,
      };
    }

    // Standard Canvas formats: PNG, JPG, WebP, AVIF
    const formatOption = FORMAT_OPTIONS.image.find((f) => f.value === item.targetFormat);
    const requestedMime = formatOption ? formatOption.mime : "image/png";

    const blob: Blob = await new Promise((resolve, reject) => {
      canvas.toBlob(
        (b) => {
          if (b) resolve(b);
          else reject(new Error("Canvas conversion failed to produce a valid image blob."));
        },
        requestedMime,
        qualityRatio
      );
    });

    return {
      url: URL.createObjectURL(blob),
      size: blob.size,
      outputName,
    };
  };

  // Helper: mount File(s) strictly via WORKERFS (zero full-file copy into MEMFS/RAM)
  const mountFilesViaWorkerFS = async (
    ffmpeg: FFmpegInstance,
    files: File[],
    mountDir: string
  ): Promise<void> => {
    try {
      await ffmpeg.unmount(mountDir);
    } catch {
      // not previously mounted
    }
    try {
      await ffmpeg.deleteDir(mountDir);
    } catch {
      // directory did not exist
    }
    try {
      await ffmpeg.createDir(mountDir);
    } catch {
      // ignore EEXIST if dir already exists
    }
    await ffmpeg.mount("WORKERFS" as FFFSType, { files }, mountDir);
  };

  // Helper: cleanly terminate and detach FFmpeg worker to release WASM memory
  const terminateFFmpegInstance = async (ffmpeg: FFmpegInstance | null): Promise<void> => {
    ffmpegRef.current = null;
    loadPromiseRef.current = null;
    setFfmpegLoaded(false);
    if (ffmpeg) {
      try {
        await ffmpeg.terminate();
      } catch {
        // ignore terminate errors on an already-terminated worker
      }
    }
  };

  // Helper: build rich FFmpegDiagnosticError with exact JS error, stack trace & last 50 FFmpeg log lines
  const buildDiagnosticError = (params: {
    stage: string;
    error: unknown;
    exitCode?: number;
    args?: string[];
    logs: string[];
    defaultSummary?: string;
    needsRestart?: boolean;
  }): FFmpegDiagnosticError => {
    const rawMsg =
      params.error instanceof Error
        ? params.error.message
        : String(params.error ?? "Unknown error");
    const isOom = isExplicitOomError(rawMsg, params.logs);
    const logSummary = extractFFmpegErrorSummary(params.logs);
    const summary = isOom
      ? `${params.stage} ran out of browser memory (OOM). Use Fast Audio Copy (M4A) or trim to a shorter segment.`
      : params.defaultSummary ||
        (logSummary
          ? `${params.stage} failed: ${logSummary}`
          : `${params.stage} failed: ${rawMsg}`);
    const details = formatFFmpegErrorDetails({
      stage: params.stage,
      error: params.error,
      exitCode: params.exitCode,
      args: params.args,
      logs: params.logs,
    });
    const crashed =
      Boolean(params.needsRestart) ||
      isOom ||
      ffmpegAbortedInLogRef.current ||
      isFFmpegCrashError(params.error) ||
      containsFFmpegAbortText(rawMsg);

    return new FFmpegDiagnosticError({
      summary,
      details,
      isOom,
      needsRestart: crashed,
    });
  };

  // 2A. TWO-STEP CHUNKED MP3 PIPELINE (MANDATORY FOR VIDEO -> MP3 & LONG AUDIO -> MP3)
  // Step 1: Extract audio container once via WORKERFS (-vn -c:a copy /tmp/tmp.m4a) — zero video decoding
  // Step 2: Encode 5-minute MP3 chunks from extracted audio via WORKERFS + immediate deleteFile + worker terminate
  // Step 3: Join chunks with FFmpeg concat demuxer (-f concat -safe 0 -i list.txt -c copy) & verify header before 100%
  const convertVideoToMp3TwoStep = async (
    item: QueueItem,
    trimStartSec: number,
    trimEndSec: number | null
  ): Promise<{ url: string; size: number; outputName: string }> => {
    const safeId = item.id.replace(/[^a-zA-Z0-9]/g, "");
    const profileLabel =
      item.advanced.mp3Profile === "music"
        ? "Stereo 44.1kHz 128k"
        : "Speech Mono 16kHz 64k";

    let extractedAudioFile: File | null = null;
    let extractedDurationSec: number | null = null;

    try {
      // --- STEP 1: Extract audio-only container once via WORKERFS (-vn -c:a copy) ---
      if (item.category === "video") {
        chunkProgressRangeRef.current = { base: 5, span: 20 };
        setItemProgress(
          item.id,
          6,
          "Step 1/3: Extracting audio track (-vn -c:a copy, no video decode)..."
        );

        ffmpegAbortedInLogRef.current = false;
        recentFfmpegLogsRef.current = [];
        const ffmpeg1 = await ensureFFmpegLoaded(false);
        activeItemIdRef.current = item.id;

        const inputMountDir = "/input";
        const inputPath = `${inputMountDir}/${item.file.name}`;
        let step1Args: string[] = [];
        let tempAudioPath = "/tmp/tmp.m4a";
        let tempAudioName = "tmp.m4a";
        let tempAudioMime = "audio/mp4";

        try {
          await mountFilesViaWorkerFS(ffmpeg1, [item.file], inputMountDir);
          try {
            await ffmpeg1.createDir("/tmp");
          } catch {
            // /tmp already exists in Emscripten MEMFS
          }

          // Compute exact trim arguments for Step 1
          const hasTrimRange =
            trimEndSec !== null && trimEndSec > trimStartSec;
          const step1TrimStart = item.advanced.trimStart.trim();
          const step1TrimEnd =
            !hasTrimRange &&
            item.advanced.trimEnd.trim() &&
            !/^end of file$/i.test(item.advanced.trimEnd.trim())
              ? item.advanced.trimEnd.trim()
              : undefined;

          if (hasTrimRange) {
            step1Args = [
              ...(trimStartSec > 0 ? ["-ss", String(trimStartSec)] : []),
              "-t",
              String(Number((trimEndSec - trimStartSec).toFixed(3))),
              "-i",
              inputPath,
              "-vn",
              "-c:a",
              "copy",
              tempAudioPath,
            ];
          } else {
            step1Args = buildAudioExtractStep1Args({
              inputPath,
              tempOutputPath: tempAudioPath,
              trimStart: step1TrimStart,
              trimEnd: step1TrimEnd,
            });
          }

          let exitCode1 = await ffmpeg1.exec(step1Args);

          // If container audio codec (e.g., Opus/Vorbis in WebM/MKV) is not M4A-compatible, fallback to Matroska audio (.mka)
          if (exitCode1 !== 0) {
            const firstLogs = [...recentFfmpegLogsRef.current];
            try {
              await ffmpeg1.deleteFile(tempAudioPath);
            } catch {
              // ignore
            }
            tempAudioPath = "/tmp/tmp.mka";
            tempAudioName = "tmp.mka";
            tempAudioMime = "audio/x-matroska";
            const fallbackArgs = [...step1Args.slice(0, -1), tempAudioPath];
            step1Args = fallbackArgs;
            ffmpegAbortedInLogRef.current = false;
            recentFfmpegLogsRef.current = [];
            exitCode1 = await ffmpeg1.exec(fallbackArgs);

            if (exitCode1 !== 0) {
              const combinedLogs = [...firstLogs, ...recentFfmpegLogsRef.current];
              throw buildDiagnosticError({
                stage: "Step 1: Extract audio container (-vn -c:a copy)",
                error: new Error(`FFmpeg exited with code ${exitCode1}`),
                exitCode: exitCode1,
                args: fallbackArgs,
                logs: combinedLogs,
              });
            }
          }

          const parsedStep1Duration = parseDurationFromFFmpegLogs(
            recentFfmpegLogsRef.current
          );

          const tmpData = await ffmpeg1.readFile(tempAudioPath);
          const tmpBytes =
            tmpData instanceof Uint8Array
              ? tmpData
              : new TextEncoder().encode(String(tmpData));

          try {
            await ffmpeg1.deleteFile(tempAudioPath);
          } catch {
            // ignore cleanup errors
          }

          if (tmpBytes.byteLength < 64) {
            throw buildDiagnosticError({
              stage: "Step 1: Verify extracted audio track",
              error: new Error(
                `Extracted audio file is empty (${tmpBytes.byteLength} bytes). Ensure this video has an audio track.`
              ),
              args: step1Args,
              logs: [...recentFfmpegLogsRef.current],
            });
          }

          extractedAudioFile = new File([tmpBytes.slice().buffer], tempAudioName, {
            type: tempAudioMime,
          });

          if (hasTrimRange && trimEndSec !== null) {
            extractedDurationSec = trimEndSec - trimStartSec;
          } else {
            const fullSourceDuration =
              item.videoMeta?.duration ?? parsedStep1Duration ?? null;
            if (fullSourceDuration !== null) {
              extractedDurationSec = Math.max(
                1,
                fullSourceDuration - trimStartSec
              );
            }
          }
        } catch (err) {
          if (err instanceof FFmpegDiagnosticError) throw err;
          throw buildDiagnosticError({
            stage: "Step 1: Extract audio container (-vn -c:a copy)",
            error: err,
            args: step1Args,
            logs: [...recentFfmpegLogsRef.current],
          });
        } finally {
          activeItemIdRef.current = null;
          try {
            await ffmpeg1.unmount(inputMountDir);
          } catch {
            // ignore
          }
          try {
            await ffmpeg1.deleteDir(inputMountDir);
          } catch {
            // ignore
          }
          await terminateFFmpegInstance(ffmpeg1);
        }
      } else {
        // Standalone audio file: mount directly via WORKERFS without copying into MEMFS
        extractedAudioFile = item.file;
        if (trimEndSec !== null && trimEndSec > trimStartSec) {
          extractedDurationSec = trimEndSec;
        } else {
          extractedDurationSec = item.videoMeta?.duration ?? null;
        }
      }

      if (!extractedAudioFile) {
        throw new Error("Audio source file was not prepared for MP3 encoding.");
      }

      // --- STEP 2: Encode 5-minute MP3 chunks from extracted audio via WORKERFS ---
      const chunkStartOffset = item.category === "video" ? 0 : trimStartSec;
      const chunkEndOffset =
        item.category === "video"
          ? extractedDurationSec
          : trimEndSec ?? extractedDurationSec;

      const chunks =
        chunkEndOffset !== null && chunkEndOffset > chunkStartOffset
          ? buildMp3ChunkPlan(chunkStartOffset, chunkEndOffset)
          : [{ index: 0, startSec: chunkStartOffset, durationSec: 0 }];

      const chunkFiles: File[] = [];

      for (let i = 0; i < chunks.length; i++) {
        const seg = chunks[i];
        const basePct = Math.round(25 + (i / chunks.length) * 60);
        const spanPct = Math.max(1, Math.round(60 / chunks.length));
        chunkProgressRangeRef.current = { base: basePct, span: spanPct };

        setItemProgress(
          item.id,
          basePct,
          `Step 2/3: Encoding MP3 chunk ${i + 1} of ${chunks.length} (${profileLabel})...`
        );

        ffmpegAbortedInLogRef.current = false;
        recentFfmpegLogsRef.current = [];
        const ffmpegChunk = await ensureFFmpegLoaded(true);
        activeItemIdRef.current = item.id;

        const audioMountDir = "/audio_in";
        const audioInputPath = `${audioMountDir}/${extractedAudioFile.name}`;
        const chunkFileName = `chunk_${safeId}_${i}.mp3`;
        const chunkOutPath = `/tmp/${chunkFileName}`;
        let chunkArgs: string[] = [];

        try {
          await mountFilesViaWorkerFS(
            ffmpegChunk,
            [extractedAudioFile],
            audioMountDir
          );
          try {
            await ffmpegChunk.createDir("/tmp");
          } catch {
            // /tmp already exists
          }

          if (seg.durationSec > 0) {
            chunkArgs = buildChunkedMp3FFmpegArgs({
              inputPath: audioInputPath,
              outputFileName: chunkOutPath,
              startSec: seg.startSec,
              durationSec: seg.durationSec,
              profile: item.advanced.mp3Profile,
            });
          } else {
            // Fallback single-pass encode when duration metadata wasn't available
            chunkArgs = [
              ...(seg.startSec > 0 ? ["-ss", String(seg.startSec)] : []),
              "-i",
              audioInputPath,
              "-vn",
              "-acodec",
              "libmp3lame",
              ...(item.advanced.mp3Profile === "music"
                ? ["-ac", "2", "-ar", "44100", "-b:a", "128k"]
                : ["-ac", "1", "-ar", "16000", "-b:a", "64k"]),
              chunkOutPath,
            ];
          }

          const exitCode = await ffmpegChunk.exec(chunkArgs);
          if (exitCode !== 0) {
            throw buildDiagnosticError({
              stage: `Step 2: Encode MP3 chunk ${i + 1}/${chunks.length}`,
              error: new Error(`FFmpeg exited with code ${exitCode}`),
              exitCode,
              args: chunkArgs,
              logs: [...recentFfmpegLogsRef.current],
            });
          }

          // Read chunk immediately and delete from WASM MEMFS to keep memory low
          const chunkData = await ffmpegChunk.readFile(chunkOutPath);
          const chunkBytes =
            chunkData instanceof Uint8Array
              ? chunkData
              : new TextEncoder().encode(String(chunkData));

          try {
            await ffmpegChunk.deleteFile(chunkOutPath);
          } catch {
            // ignore cleanup errors
          }

          if (chunkBytes.byteLength === 0) {
            // Tail segment beyond actual audio end can safely produce 0 bytes if earlier chunks succeeded
            if (i > 0 && i === chunks.length - 1) {
              continue;
            }
            throw buildDiagnosticError({
              stage: `Step 2: Verify MP3 chunk ${i + 1}/${chunks.length}`,
              error: new Error("Encoded MP3 chunk is empty (0 bytes)."),
              args: chunkArgs,
              logs: [...recentFfmpegLogsRef.current],
            });
          }

          chunkFiles.push(
            new File([chunkBytes.slice().buffer], chunkFileName, {
              type: "audio/mpeg",
            })
          );
        } catch (err) {
          if (err instanceof FFmpegDiagnosticError) throw err;
          throw buildDiagnosticError({
            stage: `Step 2: Encode MP3 chunk ${i + 1}/${chunks.length}`,
            error: err,
            args: chunkArgs,
            logs: [...recentFfmpegLogsRef.current],
          });
        } finally {
          activeItemIdRef.current = null;
          try {
            await ffmpegChunk.unmount(audioMountDir);
          } catch {
            // ignore
          }
          try {
            await ffmpegChunk.deleteDir(audioMountDir);
          } catch {
            // ignore
          }
          await terminateFFmpegInstance(ffmpegChunk);
        }
      }

      // Release reference to intermediate Step 1 audio container now that all chunks are encoded
      extractedAudioFile = null;

      if (chunkFiles.length === 0) {
        throw new Error("No valid MP3 audio chunks were produced.");
      }

      // --- STEP 3: Join chunks via FFmpeg concat demuxer (WORKERFS) & verify final output ---
      let finalMp3Bytes: Uint8Array;

      if (chunkFiles.length === 1) {
        setItemProgress(item.id, 92, "Step 3/3: Verifying final MP3 output...");
        finalMp3Bytes = new Uint8Array(await chunkFiles[0].arrayBuffer());
      } else {
        chunkProgressRangeRef.current = { base: 86, span: 9 };
        setItemProgress(
          item.id,
          87,
          `Step 3/3: Joining ${chunkFiles.length} MP3 chunks via FFmpeg concat...`
        );

        ffmpegAbortedInLogRef.current = false;
        recentFfmpegLogsRef.current = [];
        const ffmpegConcat = await ensureFFmpegLoaded(true);
        activeItemIdRef.current = item.id;

        const chunksMountDir = "/chunks";
        const concatListPath = `/tmp/concat_${safeId}.txt`;
        const finalOutPath = `/tmp/final_${safeId}.mp3`;
        const concatArgs = buildConcatMp3FFmpegArgs(concatListPath, finalOutPath);

        try {
          await mountFilesViaWorkerFS(ffmpegConcat, chunkFiles, chunksMountDir);
          try {
            await ffmpegConcat.createDir("/tmp");
          } catch {
            // /tmp already exists
          }

          const listContent = buildConcatListContent(
            chunksMountDir,
            chunkFiles.map((f) => f.name)
          );
          await ffmpegConcat.writeFile(concatListPath, listContent);

          const concatExit = await ffmpegConcat.exec(concatArgs);
          if (concatExit !== 0) {
            throw buildDiagnosticError({
              stage: "Step 3: FFmpeg concat join",
              error: new Error(`FFmpeg concat exited with code ${concatExit}`),
              exitCode: concatExit,
              args: concatArgs,
              logs: [...recentFfmpegLogsRef.current],
            });
          }

          const finalData = await ffmpegConcat.readFile(finalOutPath);
          finalMp3Bytes =
            finalData instanceof Uint8Array
              ? finalData.slice()
              : new TextEncoder().encode(String(finalData));

          try {
            await ffmpegConcat.deleteFile(finalOutPath);
          } catch {
            // ignore
          }
          try {
            await ffmpegConcat.deleteFile(concatListPath);
          } catch {
            // ignore
          }
        } catch (err) {
          if (err instanceof FFmpegDiagnosticError) throw err;
          throw buildDiagnosticError({
            stage: "Step 3: FFmpeg concat join",
            error: err,
            args: concatArgs,
            logs: [...recentFfmpegLogsRef.current],
          });
        } finally {
          activeItemIdRef.current = null;
          try {
            await ffmpegConcat.unmount(chunksMountDir);
          } catch {
            // ignore
          }
          try {
            await ffmpegConcat.deleteDir(chunksMountDir);
          } catch {
            // ignore
          }
          await terminateFFmpegInstance(ffmpegConcat);
        }
      }

      // Mandatory verification BEFORE reporting completion / 100%
      setItemProgress(item.id, 95, "Verifying MP3 header and file integrity...");
      const check = verifyMediaOutputBytes(finalMp3Bytes, "mp3");
      if (!check.valid) {
        throw buildDiagnosticError({
          stage: "Final MP3 Output Verification",
          error: new Error(check.reason || "Output MP3 failed integrity verification."),
          logs: [...recentFfmpegLogsRef.current],
        });
      }

      const finalBlob = new Blob([finalMp3Bytes.buffer as ArrayBuffer], {
        type: "audio/mpeg",
      });
      const baseName = item.file.name.replace(/\.[^/.]+$/, "");
      const outputName = `${baseName}-converted.mp3`;

      // Pre-warm a fresh FFmpeg worker in background for the next job
      void ensureFFmpegLoaded(true).catch(() => {
        // will load on demand next run
      });

      return {
        url: URL.createObjectURL(finalBlob),
        size: finalBlob.size,
        outputName,
      };
    } catch (err) {
      console.error("[Two-Step MP3 Pipeline Error]", err);
      if (err instanceof FFmpegDiagnosticError) throw err;
      throw buildDiagnosticError({
        stage: "Two-Step MP3 Pipeline",
        error: err,
        logs: [...recentFfmpegLogsRef.current],
      });
    } finally {
      activeItemIdRef.current = null;
      chunkProgressRangeRef.current = null;
    }
  };

  // 2. VIDEO & AUDIO CONVERSIONS (@ffmpeg/ffmpeg WASM strictly via WORKERFS — no full-file MEMFS copy)
  const convertMediaWithFFmpeg = async (
    item: QueueItem
  ): Promise<{ url: string; size: number; outputName: string }> => {
    const startSec = parseTimecodeToSeconds(item.advanced.trimStart.trim()) ?? 0;
    const rawTrimEnd = item.advanced.trimEnd.trim();
    const parsedTrimEnd =
      rawTrimEnd && !/^end of file$/i.test(rawTrimEnd)
        ? parseTimecodeToSeconds(rawTrimEnd)
        : null;

    // Mandatory two-step chunked pipeline for ALL video -> MP3 conversions and long/large audio -> MP3
    if (
      item.targetFormat === "mp3" &&
      (item.category === "video" ||
        shouldUseChunkedMp3({
          targetFormat: item.targetFormat,
          fileSizeBytes: item.file.size,
          startSec,
          endSec: parsedTrimEnd ?? item.videoMeta?.duration ?? null,
          sourceDuration: item.videoMeta?.duration,
        }))
    ) {
      return await convertVideoToMp3TwoStep(item, startSec, parsedTrimEnd);
    }

    const mountDir = "/input";
    setItemProgress(item.id, 10, "Loading FFmpeg WebAssembly engine...");
    ffmpegAbortedInLogRef.current = false;
    recentFfmpegLogsRef.current = [];
    chunkProgressRangeRef.current = null;
    const ffmpeg = await ensureFFmpegLoaded();
    activeItemIdRef.current = item.id;

    const outputExt = getOutputFileExtension(item.targetFormat);
    const safeId = item.id.replace(/[^a-zA-Z0-9]/g, "");
    const outputFileName = `/tmp/out_${safeId}.${outputExt}`;
    const inputPath = `${mountDir}/${item.file.name}`;

    setItemProgress(
      item.id,
      18,
      "Mounting media file via WORKERFS (zero-copy)..."
    );
    try {
      await mountFilesViaWorkerFS(ffmpeg, [item.file], mountDir);
      try {
        await ffmpeg.createDir("/tmp");
      } catch {
        // /tmp already exists
      }
    } catch (mountErr) {
      activeItemIdRef.current = null;
      throw buildDiagnosticError({
        stage: "Mount input file via WORKERFS",
        error: mountErr,
        logs: [...recentFfmpegLogsRef.current],
        defaultSummary: `Could not mount "${item.file.name}" via WORKERFS: ${
          mountErr instanceof Error ? mountErr.message : String(mountErr)
        }`,
      });
    }

    const isGifOutput = item.targetFormat === "gif";
    const isFastCopyOutput = isFastAudioCopyFormat(item.targetFormat);
    let args: string[] = [];
    let terminatedOnError = false;

    try {
      const isAudioOutput = ["mp3", "wav", "ogg", "m4a", "flac"].includes(
        item.targetFormat
      );

      if (isFastCopyOutput) {
        // Near-zero RAM audio stream copy (-vn -c:a copy) for full 2.5GB+ files
        args = buildFastAudioCopyFFmpegArgs({
          inputPath,
          outputFileName,
          trimStart: item.advanced.trimStart,
          trimEnd: item.advanced.trimEnd,
        });
      } else if (isGifOutput) {
        const safeDuration = clampGifDuration(item.advanced.gifDuration);
        const safeWidth = clampGifWidth(item.advanced.gifWidth);
        const safeFps = clampGifFps(item.advanced.gifFps);

        // Pass -t BEFORE -i so FFmpeg stops reading the input after the selected duration
        args = [
          ...(item.advanced.trimStart.trim()
            ? ["-ss", item.advanced.trimStart.trim()]
            : []),
          "-t",
          safeDuration.toString(),
          "-i",
          inputPath,
          "-vf",
          `fps=${safeFps},scale=${safeWidth}:-1:flags=lanczos,split[s0][s1];[s0]palettegen[p];[s1][p]paletteuse`,
          "-loop",
          "0",
          outputFileName,
        ];
      } else {
        // Optional Trim Start
        if (item.advanced.trimStart.trim()) {
          args.push("-ss", item.advanced.trimStart.trim());
        }

        args.push("-i", inputPath);

        // Optional Trim End (non-GIF formats)
        if (
          item.advanced.trimEnd.trim() &&
          !/^end of file$/i.test(item.advanced.trimEnd.trim())
        ) {
          args.push("-to", item.advanced.trimEnd.trim());
        }

        if (isAudioOutput) {
          args.push("-vn");
          if (item.targetFormat === "mp3") {
            args.push("-acodec", "libmp3lame");
            if (item.advanced.mp3Profile === "music") {
              args.push("-ac", "2", "-ar", "44100", "-b:a", "128k");
            } else if (
              item.advanced.bitrate !== "auto" &&
              ["128k", "192k", "320k"].includes(item.advanced.bitrate)
            ) {
              args.push("-b:a", item.advanced.bitrate);
            } else {
              args.push("-ac", "1", "-ar", "16000", "-b:a", "64k");
            }
          } else if (item.targetFormat === "wav") {
            args.push("-acodec", "pcm_s16le");
          } else if (item.targetFormat === "ogg") {
            args.push("-acodec", "libvorbis");
          } else if (item.targetFormat === "m4a") {
            args.push("-acodec", "aac");
          } else if (item.targetFormat === "flac") {
            args.push("-acodec", "flac");
          }

          if (
            item.targetFormat !== "mp3" &&
            item.advanced.bitrate !== "auto" &&
            ["128k", "192k", "320k"].includes(item.advanced.bitrate)
          ) {
            args.push("-b:a", item.advanced.bitrate);
          }
        } else {
          // Video output (MP4 High/Baseline with CRF/ABR, MKV, WebM, AVI)
          const videoArgs = buildVideoFFmpegOutputArgs({
            targetFormat: item.targetFormat,
            resolution: item.advanced.resolution,
            qualityPreset: item.advanced.qualityPreset,
            bitrateMode: item.advanced.bitrateMode,
            manualBitrate: item.advanced.manualVideoBitrate,
            sourceWidth: item.videoMeta?.width,
            sourceHeight: item.videoMeta?.height,
          });
          args.push(...videoArgs);
        }

        args.push(outputFileName);
      }

      setItemProgress(
        item.id,
        25,
        isFastCopyOutput
          ? "Fast-copying audio stream to .M4A (no re-encoding)..."
          : `Transcoding to .${outputExt.toUpperCase()}...`
      );
      const exitCode = await ffmpeg.exec(args);
      if (exitCode !== 0) {
        const logHint = extractFFmpegErrorSummary(recentFfmpegLogsRef.current);
        throw buildDiagnosticError({
          stage: isFastCopyOutput
            ? "Fast Audio Copy (M4A)"
            : `FFmpeg transcode (.${outputExt.toUpperCase()})`,
          error: new Error(
            logHint || `FFmpeg exited with status code ${exitCode}`
          ),
          exitCode,
          args,
          logs: [...recentFfmpegLogsRef.current],
          defaultSummary: isFastCopyOutput
            ? `Fast Audio Copy failed (exit code ${exitCode}). This video's audio codec may not be M4A-compatible—try MP3 (two-step chunked) instead.`
            : undefined,
        });
      }

      setItemProgress(
        item.id,
        95,
        `Reading & verifying .${outputExt.toUpperCase()} output...`
      );
      const data = await ffmpeg.readFile(outputFileName);
      const uint8 =
        data instanceof Uint8Array
          ? data.slice()
          : new TextEncoder().encode(String(data));

      // Verify output file is non-zero and has a valid header BEFORE marking 100% complete
      const verification = verifyMediaOutputBytes(uint8, item.targetFormat);
      if (!verification.valid) {
        throw buildDiagnosticError({
          stage: `Verify .${outputExt.toUpperCase()} output`,
          error: new Error(
            verification.reason || "Output file failed integrity check."
          ),
          args,
          logs: [...recentFfmpegLogsRef.current],
        });
      }

      const formatList = [...FORMAT_OPTIONS.video, ...FORMAT_OPTIONS.audio];
      const matchedMime =
        formatList.find((f) => f.value === item.targetFormat)?.mime ||
        "application/octet-stream";

      const blob = new Blob([uint8.buffer as ArrayBuffer], {
        type: matchedMime,
      });
      const baseName = item.file.name.replace(/\.[^/.]+$/, "");
      const outputName = `${baseName}-converted.${outputExt}`;

      return { url: URL.createObjectURL(blob), size: blob.size, outputName };
    } catch (err) {
      console.error("[FFmpeg Media Conversion Error]", err);

      // Free WASM memory immediately on crash or GIF errors
      if (
        isGifOutput ||
        ffmpegAbortedInLogRef.current ||
        isFFmpegCrashError(err) ||
        containsFFmpegAbortText(String(err))
      ) {
        terminatedOnError = true;
        await terminateFFmpegInstance(ffmpeg);
      }

      if (err instanceof FFmpegDiagnosticError) {
        throw err;
      }

      throw buildDiagnosticError({
        stage: isFastCopyOutput
          ? "Fast Audio Copy (M4A)"
          : `FFmpeg transcode (.${outputExt.toUpperCase()})`,
        error: err,
        args,
        logs: [...recentFfmpegLogsRef.current],
        needsRestart: terminatedOnError,
      });
    } finally {
      activeItemIdRef.current = null;
      if (!terminatedOnError) {
        try {
          await ffmpeg.unmount(mountDir);
        } catch {
          // ignore unmount cleanup errors
        }
        try {
          await ffmpeg.deleteDir(mountDir);
        } catch {
          // ignore deleteDir cleanup errors
        }
        try {
          await ffmpeg.deleteFile(outputFileName);
        } catch {
          // ignore output cleanup errors
        }
      }
    }
  };

  // 3. PDF CONVERSIONS (PDF to DOCX / XLSX / PNG / JPG / TXT using pdfjs-dist, docx, xlsx & Canvas)
  const extractPdfPagesAsLines = async (
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    pdf: any,
    itemId: string
  ): Promise<string[][]> => {
    const pagesLines: string[][] = [];

    for (let i = 1; i <= pdf.numPages; i++) {
      const pct = Math.min(72, Math.round(25 + (i / pdf.numPages) * 45));
      setItemProgress(
        itemId,
        pct,
        `Extracting text from page ${i} of ${pdf.numPages}...`
      );
      const page = await pdf.getPage(i);
      const content = await page.getTextContent();

      const lines: string[] = [];
      let currentLine = "";
      let lastY: number | null = null;

      for (const rawItem of content.items) {
        if (!("str" in rawItem)) continue;
        const textPart = String(rawItem.str);
        const transform = Array.isArray(rawItem.transform)
          ? rawItem.transform
          : null;
        const currentY = transform ? Number(transform[5]) : null;

        // Start a new line when the vertical baseline shifts significantly
        if (
          lastY !== null &&
          currentY !== null &&
          Math.abs(currentY - lastY) > 4
        ) {
          const trimmed = currentLine.trim();
          if (trimmed) lines.push(trimmed);
          currentLine = textPart;
        } else {
          if (currentLine && textPart && !currentLine.endsWith(" ") && !textPart.startsWith(" ")) {
            currentLine += ` ${textPart}`;
          } else {
            currentLine += textPart;
          }
        }

        if (rawItem.hasEOL) {
          const trimmed = currentLine.trim();
          if (trimmed) lines.push(trimmed);
          currentLine = "";
          lastY = null;
        } else if (currentY !== null) {
          lastY = currentY;
        }
      }

      const trailing = currentLine.trim();
      if (trailing) lines.push(trailing);

      pagesLines.push(lines);
    }

    return pagesLines;
  };

  const convertPdf = async (
    item: QueueItem
  ): Promise<{ url: string; size: number; outputName: string }> => {
    setItemProgress(item.id, 20, "Loading PDF document locally...");
    const pdfjsLib = await import("pdfjs-dist");
    pdfjsLib.GlobalWorkerOptions.workerSrc = `${window.location.origin}/pdf.worker-3.11.174.min.js`;

    const arrayBuffer = await item.file.arrayBuffer();
    const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
    const pdf = await loadingTask.promise;

    const baseName = item.file.name.replace(/\.[^/.]+$/, "");
    const outputName = `${baseName}-converted.${item.targetFormat}`;

    if (item.targetFormat === "docx") {
      const pagesLines = await extractPdfPagesAsLines(pdf, item.id);
      setItemProgress(item.id, 82, "Building Word (DOCX) document locally...");

      const { Document, Packer, Paragraph, TextRun, HeadingLevel, PageBreak } =
        await import("docx");

      const children: InstanceType<typeof Paragraph>[] = [];

      pagesLines.forEach((lines, pageIndex) => {
        if (pagesLines.length > 1) {
          if (pageIndex > 0) {
            children.push(new Paragraph({ children: [new PageBreak()] }));
          }
          children.push(
            new Paragraph({
              heading: HeadingLevel.HEADING_2,
              children: [new TextRun({ text: `Page ${pageIndex + 1}`, bold: true })],
            })
          );
        }

        if (lines.length === 0) {
          children.push(
            new Paragraph({
              children: [new TextRun("(No extractable text on this page)")],
            })
          );
        } else {
          for (const line of lines) {
            children.push(
              new Paragraph({
                spacing: { after: 120 },
                children: [new TextRun(line)],
              })
            );
          }
        }
      });

      if (children.length === 0) {
        children.push(
          new Paragraph({
            children: [new TextRun("No extractable text found in PDF.")],
          })
        );
      }

      const doc = new Document({
        sections: [{ properties: {}, children }],
      });

      const docxBlob = await Packer.toBlob(doc);
      return {
        url: URL.createObjectURL(docxBlob),
        size: docxBlob.size,
        outputName,
      };
    }

    if (item.targetFormat === "xlsx") {
      const pagesLines = await extractPdfPagesAsLines(pdf, item.id);
      setItemProgress(item.id, 82, "Building Excel (XLSX) workbook locally...");

      const XLSX = await import("xlsx");
      const workbook = XLSX.utils.book_new();

      pagesLines.forEach((lines, pageIndex) => {
        const rows: string[][] =
          lines.length > 0
            ? lines.map((line) => {
                // Prefer splitting on multi-space / tab column gaps; otherwise split by spaces
                const multiSpaceCols = line
                  .split(/\t+|\s{2,}/)
                  .map((cell) => cell.trim())
                  .filter(Boolean);
                if (multiSpaceCols.length > 1) {
                  return multiSpaceCols;
                }
                return line
                  .split(/\s+/)
                  .map((cell) => cell.trim())
                  .filter(Boolean);
              })
            : [["No extractable text found on this page"]];

        const worksheet = XLSX.utils.aoa_to_sheet(rows);
        const sheetName =
          pagesLines.length === 1 ? "Extracted Data" : `Page ${pageIndex + 1}`;
        XLSX.utils.book_append_sheet(workbook, worksheet, sheetName.slice(0, 31));
      });

      const xlsxArray = XLSX.write(workbook, {
        bookType: "xlsx",
        type: "array",
      });
      const xlsxBlob = new Blob([xlsxArray], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });

      return {
        url: URL.createObjectURL(xlsxBlob),
        size: xlsxBlob.size,
        outputName,
      };
    }

    if (item.targetFormat === "txt") {
      const pagesLines = await extractPdfPagesAsLines(pdf, item.id);
      const fullText = pagesLines
        .map((lines, idx) => `--- Page ${idx + 1} ---\n${lines.join("\n")}`)
        .join("\n\n");
      const txtBlob = new Blob(
        [fullText.trim() || "No extractable text found in PDF."],
        {
          type: "text/plain;charset=utf-8",
        }
      );
      return {
        url: URL.createObjectURL(txtBlob),
        size: txtBlob.size,
        outputName,
      };
    }

    // Render PDF page(s) onto a high-res Canvas for PNG or JPG output
    setItemProgress(item.id, 55, "Rendering PDF page to high-resolution Canvas...");
    const page = await pdf.getPage(1);
    const viewport = page.getViewport({ scale: 2.0 });

    const canvas = document.createElement("canvas");
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    const ctx = canvas.getContext("2d")!;

    if (item.targetFormat === "jpg") {
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    await page.render({ canvasContext: ctx, viewport }).promise;

    const mime = item.targetFormat === "jpg" ? "image/jpeg" : "image/png";
    const qualityRatio = Math.min(1, Math.max(0.1, item.advanced.quality / 100));

    const outBlob: Blob = await new Promise((res, rej) =>
      canvas.toBlob(
        (b) => (b ? res(b) : rej(new Error("Failed to export PDF canvas to image."))),
        mime,
        qualityRatio
      )
    );

    return {
      url: URL.createObjectURL(outBlob),
      size: outBlob.size,
      outputName,
    };
  };

  // 4. DOCUMENT CONVERSIONS (DOCX / TXT / MD -> PDF / TXT / HTML using mammoth.js & jsPDF)
  const convertDocument = async (
    item: QueueItem
  ): Promise<{ url: string; size: number; outputName: string }> => {
    setItemProgress(item.id, 25, "Parsing document contents locally...");
    const ext = item.file.name.split(".").pop()?.toLowerCase() || "";
    const baseName = item.file.name.replace(/\.[^/.]+$/, "");
    const outputName = `${baseName}-converted.${item.targetFormat}`;

    let extractedText = "";
    let extractedHtml = "";

    if (ext === "docx" || item.detectedMime.includes("wordprocessingml")) {
      const arrayBuffer = await item.file.arrayBuffer();
      const mammoth = (await import("mammoth")).default;
      const rawTextResult = await mammoth.extractRawText({ arrayBuffer });
      extractedText = rawTextResult.value || "";
      const htmlResult = await mammoth.convertToHtml({ arrayBuffer });
      extractedHtml = htmlResult.value || `<p>${extractedText}</p>`;
    } else {
      extractedText = await item.file.text();
      extractedHtml = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${baseName}</title><style>body{font-family:system-ui,sans-serif;max-width:760px;margin:2rem auto;line-height:1.6;padding:0 1rem;}</style></head><body><pre style="white-space:pre-wrap;font-family:inherit;">${extractedText
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")}</pre></body></html>`;
    }

    setItemProgress(item.id, 70, `Generating ${item.targetFormat.toUpperCase()} file...`);

    if (item.targetFormat === "txt") {
      const blob = new Blob([extractedText], { type: "text/plain;charset=utf-8" });
      return { url: URL.createObjectURL(blob), size: blob.size, outputName };
    }

    if (item.targetFormat === "html") {
      const blob = new Blob([extractedHtml], { type: "text/html;charset=utf-8" });
      return { url: URL.createObjectURL(blob), size: blob.size, outputName };
    }

    // Document -> PDF via jsPDF
    const { jsPDF } = await import("jspdf");
    const doc = new jsPDF({ unit: "pt", format: "a4" });
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 45;
    const maxLineWidth = pageWidth - margin * 2;

    doc.setFont("helvetica", "bold");
    doc.setFontSize(14);
    doc.text(baseName, margin, margin);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(11);
    const lines: string[] = doc.splitTextToSize(
      extractedText || "(Empty document)",
      maxLineWidth
    );

    let cursorY = margin + 26;
    const lineHeight = 15;

    for (const line of lines) {
      if (cursorY + lineHeight > pageHeight - margin) {
        doc.addPage();
        cursorY = margin;
      }
      doc.text(line, margin, cursorY);
      cursorY += lineHeight;
    }

    const pdfBlob = doc.output("blob");
    return {
      url: URL.createObjectURL(pdfBlob),
      size: pdfBlob.size,
      outputName,
    };
  };

  // 5. SPREADSHEET CONVERSIONS (XLSX / XLS / CSV -> PDF Table / XLSX / CSV using SheetJS, jsPDF & jspdf-autotable)
  const convertSpreadsheet = async (
    item: QueueItem
  ): Promise<{ url: string; size: number; outputName: string }> => {
    setItemProgress(item.id, 25, "Reading spreadsheet data locally...");
    const XLSX = await import("xlsx");
    const arrayBuffer = await item.file.arrayBuffer();
    const workbook = XLSX.read(new Uint8Array(arrayBuffer), { type: "array" });

    if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
      throw new Error("No worksheets were found in this spreadsheet file.");
    }

    const baseName = item.file.name.replace(/\.[^/.]+$/, "");
    const outputName = `${baseName}-converted.${item.targetFormat}`;

    if (item.targetFormat === "csv") {
      setItemProgress(item.id, 75, "Exporting worksheet to CSV locally...");
      const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
      const csvText = XLSX.utils.sheet_to_csv(firstSheet);
      const csvBlob = new Blob([csvText], { type: "text/csv;charset=utf-8" });
      return {
        url: URL.createObjectURL(csvBlob),
        size: csvBlob.size,
        outputName,
      };
    }

    if (item.targetFormat === "xlsx") {
      setItemProgress(item.id, 75, "Generating Excel (XLSX) workbook locally...");
      const xlsxArray = XLSX.write(workbook, {
        bookType: "xlsx",
        type: "array",
      });
      const xlsxBlob = new Blob([xlsxArray], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });
      return {
        url: URL.createObjectURL(xlsxBlob),
        size: xlsxBlob.size,
        outputName,
      };
    }

    // Spreadsheet (XLSX/XLS/CSV) -> PDF Table via jsPDF + jspdf-autotable
    setItemProgress(item.id, 55, "Formatting spreadsheet rows into PDF tables...");
    const { default: autoTable } = await import("jspdf-autotable");

    // Extract normalized string rows for each sheet
    const parsedSheets = workbook.SheetNames.map((sheetName) => {
      const sheet = workbook.Sheets[sheetName];
      const rawRows = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
        header: 1,
        defval: "",
      });

      const normalizedRows = rawRows
        .map((row) =>
          Array.isArray(row) ? row.map((cell) => String(cell ?? "").trim()) : []
        )
        .filter((row) => row.some((cell) => cell.length > 0));

      const maxCols = normalizedRows.reduce(
        (max, row) => Math.max(max, row.length),
        0
      );

      // Pad rows evenly so every row matches the header column count
      const evenRows = normalizedRows.map((row) => {
        const padded = [...row];
        while (padded.length < maxCols) padded.push("");
        return padded;
      });

      return { sheetName, rows: evenRows, maxCols };
    });

    const widestCols = parsedSheets.reduce(
      (max, s) => Math.max(max, s.maxCols),
      0
    );
    const orientation = widestCols > 6 ? "landscape" : "portrait";

    const { jsPDF } = await import("jspdf");
    const doc = new jsPDF({
      orientation,
      unit: "pt",
      format: "a4",
    });

    parsedSheets.forEach(({ sheetName, rows }, sheetIdx) => {
      if (sheetIdx > 0) {
        doc.addPage();
      }

      doc.setFont("helvetica", "bold");
      doc.setFontSize(13);
      doc.setTextColor(15, 23, 42);
      const heading =
        parsedSheets.length > 1 ? `${baseName} — ${sheetName}` : baseName;
      doc.text(heading, 36, 38);

      if (rows.length === 0) {
        doc.setFont("helvetica", "normal");
        doc.setFontSize(10);
        doc.setTextColor(100, 116, 139);
        doc.text("(This worksheet contains no tabular data.)", 36, 62);
        return;
      }

      const [headerRow, ...bodyRows] = rows;

      autoTable(doc, {
        startY: 52,
        head: [headerRow],
        body: bodyRows.length > 0 ? bodyRows : [headerRow.map(() => "")],
        theme: "grid",
        margin: { left: 36, right: 36, top: 44, bottom: 36 },
        styles: {
          fontSize: widestCols > 10 ? 7 : 8.5,
          cellPadding: 4.5,
          overflow: "linebreak",
          textColor: [15, 23, 42],
        },
        headStyles: {
          fillColor: [79, 70, 229],
          textColor: [255, 255, 255],
          fontStyle: "bold",
        },
        alternateRowStyles: {
          fillColor: [248, 250, 252],
        },
      });
    });

    setItemProgress(item.id, 90, "Finalizing PDF document...");
    const pdfBlob = doc.output("blob");
    return {
      url: URL.createObjectURL(pdfBlob),
      size: pdfBlob.size,
      outputName,
    };
  };

  // Convert a single QueueItem
  const convertItem = async (id: string) => {
    const target = queue.find((q) => q.id === id);
    if (!target || target.status === "converting") return;

    // Duration & >300MB trim guard for media conversions (M4A Fast Copy & GIF stay unblocked)
    if (
      (target.category === "video" || target.category === "audio") &&
      isLargeFileMissingTrimEnd({
        fileSizeBytes: target.file.size,
        durationSeconds: target.videoMeta?.duration,
        targetFormat: target.targetFormat,
        trimStart: target.advanced.trimStart,
        trimEnd: target.advanced.trimEnd,
      })
    ) {
      const guardMessage = requiresLongAudioGuard({
        fileSizeBytes: target.file.size,
        durationSeconds: target.videoMeta?.duration,
        targetFormat: target.targetFormat,
      })
        ? LONG_AUDIO_GUARD_WARNING
        : FORCE_TRIM_REQUIRED_ERROR;

      setQueue((prev) =>
        prev.map((item) =>
          item.id === id
            ? {
                ...item,
                status: "error",
                progress: 0,
                statusMessage: undefined,
                errorMessage: guardMessage,
              }
            : item
        )
      );
      return;
    }

    // Revoke any previous output blob URL before starting a fresh conversion
    if (target.outputUrl) {
      URL.revokeObjectURL(target.outputUrl);
    }

    setQueue((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              status: "converting",
              progress: 10,
              outputUrl: undefined,
              statusMessage: "Starting local conversion...",
              errorMessage: undefined,
              errorDetails: undefined,
              showErrorDetails: false,
            }
          : item
      )
    );

    try {
      let result: { url: string; size: number; outputName: string };

      if (target.category === "image") {
        result = await convertImage(target);
      } else if (target.category === "video" || target.category === "audio") {
        result = await convertMediaWithFFmpeg(target);
      } else if (target.category === "pdf") {
        result = await convertPdf(target);
      } else if (target.category === "spreadsheet") {
        result = await convertSpreadsheet(target);
      } else if (target.category === "document") {
        result = await convertDocument(target);
      } else {
        throw new Error("Unsupported file category.");
      }

      setQueue((prev) =>
        prev.map((item) =>
          item.id === id
            ? {
                ...item,
                status: "done",
                progress: 100,
                statusMessage: "Conversion completed 100% locally!",
                outputUrl: result.url,
                outputSize: result.size,
                outputName: result.outputName,
              }
            : item
        )
      );

      // Reclaim WebAssembly heap memory after processing large files (> 300 MB / 500 MB)
      if (
        (target.category === "video" || target.category === "audio") &&
        (target.file.size > LARGE_AUDIO_EXTRACT_SIZE_BYTES ||
          target.file.size > LARGE_FILE_CLEANUP_THRESHOLD_BYTES)
      ) {
        void restartFFmpegEngine(
          "Clearing WebAssembly memory after large file conversion..."
        );
      }
    } catch (err: unknown) {
      console.error("[Conversion Failed]", err);
      const isMediaJob =
        target.category === "video" || target.category === "audio";
      const capturedLogs = [...recentFfmpegLogsRef.current];

      let summary: string;
      let details: string;
      let shouldRestartEngine = false;

      if (err instanceof FFmpegDiagnosticError) {
        summary = err.summary;
        details = err.details;
        shouldRestartEngine = err.needsRestart;
      } else {
        const rawMsg =
          err instanceof Error ? err.message : String(err ?? "Unknown error");
        const isOom = isExplicitOomError(rawMsg, capturedLogs);
        summary = isOom
          ? FFMPEG_MEMORY_RESTART_MESSAGE
          : rawMsg || "Conversion failed. Click 'Show details' to inspect the error.";
        details = formatFFmpegErrorDetails({
          stage: `${target.category} -> .${target.targetFormat}`,
          error: err,
          logs: capturedLogs,
        });
        shouldRestartEngine =
          isMediaJob &&
          (isOom ||
            ffmpegAbortedInLogRef.current ||
            isFFmpegCrashError(err) ||
            containsFFmpegAbortText(rawMsg));
      }

      ffmpegAbortedInLogRef.current = false;

      // Always surface the real error + expandable "Show details" log block instead of hiding it
      setQueue((prev) =>
        prev.map((item) =>
          item.id === id
            ? {
                ...item,
                status: "error",
                progress: 0,
                statusMessage: undefined,
                errorMessage: summary,
                errorDetails: details,
                showErrorDetails: false,
              }
            : item
        )
      );

      if (shouldRestartEngine) {
        showEngineToast(
          "Video engine encountered an error and restarted cleanly. Click 'Show details' on the file to inspect the real error."
        );
        void restartFFmpegEngine(
          "Restarting video engine after conversion error..."
        );
      }
    }
  };

  // Sequential Batch Conversion
  const convertAll = async () => {
    if (isBatchRunning) return;
    setIsBatchRunning(true);
    const pendingIds = queue
      .filter((q) => q.status === "idle" || q.status === "error")
      .map((q) => q.id);

    for (const id of pendingIds) {
      await convertItem(id);
    }
    setIsBatchRunning(false);
  };

  const removeItem = (id: string) => {
    setQueue((prev) => {
      const found = prev.find((i) => i.id === id);
      if (found?.outputUrl) URL.revokeObjectURL(found.outputUrl);
      return prev.filter((i) => i.id !== id);
    });
  };

  const clearAll = () => {
    queue.forEach((item) => {
      if (item.outputUrl) URL.revokeObjectURL(item.outputUrl);
    });
    setQueue([]);
  };

  const updateFormat = (id: string, targetFormat: string) => {
    setQueue((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        if (item.outputUrl) URL.revokeObjectURL(item.outputUrl);
        return {
          ...item,
          targetFormat,
          status: "idle",
          progress: 0,
          outputUrl: undefined,
          outputSize: undefined,
          statusMessage: undefined,
          errorMessage: undefined,
        };
      })
    );
  };

  const toggleAdvanced = (id: string) => {
    setQueue((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, showAdvanced: !item.showAdvanced } : item
      )
    );
  };

  const toggleErrorDetails = (id: string) => {
    setQueue((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, showErrorDetails: !item.showErrorDetails }
          : item
      )
    );
  };

  const updateAdvanced = <K extends keyof AdvancedSettings>(
    id: string,
    key: K,
    value: AdvancedSettings[K]
  ) => {
    setQueue((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        if (item.outputUrl) URL.revokeObjectURL(item.outputUrl);
        return {
          ...item,
          advanced: { ...item.advanced, [key]: value },
          status: "idle",
          progress: 0,
          outputUrl: undefined,
          outputSize: undefined,
          errorMessage: undefined,
        };
      })
    );
  };

  const getCategoryBadge = (category: FileCategory) => {
    switch (category) {
      case "image":
        return {
          icon: <FileImage className="w-5 h-5 text-emerald-400" />,
          badge: "bg-emerald-500/10 text-emerald-300 border-emerald-500/30",
          label: "Image",
        };
      case "video":
        return {
          icon: <FileVideo className="w-5 h-5 text-indigo-400" />,
          badge: "bg-indigo-500/10 text-indigo-300 border-indigo-500/30",
          label: "Video",
        };
      case "audio":
        return {
          icon: <FileAudio className="w-5 h-5 text-amber-400" />,
          badge: "bg-amber-500/10 text-amber-300 border-amber-500/30",
          label: "Audio",
        };
      case "pdf":
        return {
          icon: <FileSpreadsheet className="w-5 h-5 text-rose-400" />,
          badge: "bg-rose-500/10 text-rose-300 border-rose-500/30",
          label: "PDF Document",
        };
      case "spreadsheet":
        return {
          icon: <FileSpreadsheet className="w-5 h-5 text-emerald-400" />,
          badge: "bg-emerald-500/10 text-emerald-300 border-emerald-500/30",
          label: "Excel / CSV",
        };
      case "document":
        return {
          icon: <FileText className="w-5 h-5 text-cyan-400" />,
          badge: "bg-cyan-500/10 text-cyan-300 border-cyan-500/30",
          label: "Document",
        };
      default:
        return {
          icon: <AlertCircle className="w-5 h-5 text-rose-400" />,
          badge: "bg-rose-500/10 text-rose-300 border-rose-500/30",
          label: "Unknown",
        };
    }
  };

  const pendingCount = queue.filter(
    (q) => q.status === "idle" || q.status === "error"
  ).length;
  const completedCount = queue.filter((q) => q.status === "done").length;

  return (
    <div className="space-y-6">
      {/* Prominent Zero-Upload Security Trust Banner */}
      <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-xl px-4 py-3.5 flex flex-wrap items-center justify-center gap-2.5 text-center shadow-sm">
        <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 hidden sm:inline" />
        <p className="text-xs md:text-sm font-medium text-emerald-400">
          🔒 100% Secure: Your files never leave your device. All conversions happen locally in your browser, not on our servers.
        </p>
        {defaultOutputFormat && (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-indigo-500/20 text-indigo-200 border border-indigo-500/40">
            <Sparkles className="w-3 h-3 text-indigo-300" />
            Default Output: {defaultOutputFormat.toUpperCase()}
          </span>
        )}
      </div>

      {/* Universal Drag & Drop Zone */}
      <SharedDropzone
        rootProps={getRootProps()}
        inputProps={getInputProps({
          "aria-label": "Select files to convert",
        })}
        isDragActive={isDragActive}
        className="relative group"
      >
        <div className="mx-auto w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-500/20 via-purple-500/20 to-pink-500/20 border border-indigo-500/30 flex items-center justify-center mb-4 group-hover:scale-105 transition-transform">
          <Upload className="w-8 h-8 text-indigo-400" />
        </div>
        <h2 className="text-lg md:text-xl font-bold text-slate-100">
          {isDragActive
            ? "Drop your files here for automatic format detection..."
            : "Drag & Drop Any Files Here (Batch Supported)"}
        </h2>
        <p className="text-xs md:text-sm text-slate-400 mt-2 max-w-2xl mx-auto">
          Automatically detects images, videos, audio, PDFs and Word documents and shows every compatible output format.
        </p>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          <span className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs md:text-sm font-semibold shadow-lg shadow-indigo-600/25 transition">
            Select Multiple Files from Device
          </span>
          <span className="inline-flex items-center gap-1.5 text-xs text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-3 py-2 rounded-xl">
            <ShieldCheck className="w-4 h-4" />
            100% Client-Side • Zero Uploads
          </span>
        </div>
      </SharedDropzone>

      {/* One-Click Test Sample Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900/60 border border-slate-800/80 rounded-xl px-4 py-3">
        <div className="flex items-center gap-2 text-xs text-slate-400">
          <Sparkles className="w-4 h-4 text-indigo-400 shrink-0" />
          <span>Instant test files (generated in browser):</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => addDemoSample("image")}
            className="text-xs px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition flex items-center gap-1.5"
          >
            <FileImage className="w-3.5 h-3.5 text-emerald-400" />
            + Sample PNG
          </button>
          <button
            type="button"
            onClick={() => addDemoSample("audio")}
            className="text-xs px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition flex items-center gap-1.5"
          >
            <FileAudio className="w-3.5 h-3.5 text-amber-400" />
            + Sample WAV
          </button>
          <button
            type="button"
            onClick={() => addDemoSample("pdf")}
            className="text-xs px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition flex items-center gap-1.5"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-rose-400" />
            + Sample PDF
          </button>
          <button
            type="button"
            onClick={() => addDemoSample("document")}
            className="text-xs px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition flex items-center gap-1.5"
          >
            <FileText className="w-3.5 h-3.5 text-cyan-400" />
            + Sample Document
          </button>
        </div>
      </div>

      {/* Engine Recovery Toast Notification */}
      {engineToast && (
        <div
          role="status"
          aria-live="polite"
          className="bg-amber-500/15 border border-amber-500/40 rounded-xl px-4 py-3 flex items-center justify-between gap-3 text-xs md:text-sm text-amber-200 shadow-lg"
        >
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
            <span className="font-medium">{engineToast}</span>
          </div>
          <button
            type="button"
            onClick={() => setEngineToast(null)}
            aria-label="Dismiss notification"
            className="p-1 rounded-lg hover:bg-amber-500/20 text-amber-300 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Pre-Drop GIF Settings Bar on /convert/video-to-gif */}
      {defaultOutputFormat?.toLowerCase() === "gif" && queue.length === 0 && (
        (() => {
          const previewEstimatedBytes = estimateGifSizeBytes(
            defaultGifWidth,
            defaultGifFps,
            defaultGifDuration
          );
          const showPreviewWarning = shouldShowGifPreWarning(
            defaultGifDuration,
            previewEstimatedBytes
          );

          return (
            <div className="bg-slate-900/75 border border-slate-800 rounded-2xl p-4 md:p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-indigo-300">
                  <Sliders className="w-4 h-4" />
                  <span>GIF Output Settings (Applied to Uploaded Videos)</span>
                </div>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-indigo-500/15 border border-indigo-500/30 text-xs font-semibold text-indigo-200">
                  Estimated GIF Size:{" "}
                  <strong className="text-white font-mono">
                    {formatEstimatedGifSize(previewEstimatedBytes)}
                  </strong>
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div className="bg-slate-950/90 border border-slate-800 rounded-xl p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <label
                      htmlFor="default-gif-width"
                      className="text-slate-300 font-medium"
                    >
                      Width (px)
                    </label>
                    <input
                      id="default-gif-width"
                      type="number"
                      aria-label="Default GIF Width in pixels"
                      min={GIF_DEFAULTS.minWidth}
                      max={GIF_DEFAULTS.maxWidth}
                      step={10}
                      value={defaultGifWidth}
                      onChange={(e) =>
                        setDefaultGifWidth(
                          clampGifWidth(parseInt(e.target.value, 10))
                        )
                      }
                      className="w-20 bg-slate-900 border border-slate-700 rounded px-2 py-0.5 text-xs font-mono text-slate-100 text-right"
                    />
                  </div>
                  <input
                    type="range"
                    aria-label="Default GIF Width slider"
                    min={GIF_DEFAULTS.minWidth}
                    max={GIF_DEFAULTS.maxWidth}
                    step={10}
                    value={defaultGifWidth}
                    onChange={(e) =>
                      setDefaultGifWidth(
                        clampGifWidth(parseInt(e.target.value, 10))
                      )
                    }
                    className="w-full accent-indigo-500 cursor-pointer"
                  />
                </div>

                <div className="bg-slate-950/90 border border-slate-800 rounded-xl p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <label
                      htmlFor="default-gif-fps"
                      className="text-slate-300 font-medium"
                    >
                      FPS
                    </label>
                    <input
                      id="default-gif-fps"
                      type="number"
                      aria-label="Default GIF Frame Rate FPS"
                      min={GIF_DEFAULTS.minFps}
                      max={GIF_DEFAULTS.maxFps}
                      step={1}
                      value={defaultGifFps}
                      onChange={(e) =>
                        setDefaultGifFps(
                          clampGifFps(parseInt(e.target.value, 10))
                        )
                      }
                      className="w-20 bg-slate-900 border border-slate-700 rounded px-2 py-0.5 text-xs font-mono text-slate-100 text-right"
                    />
                  </div>
                  <input
                    type="range"
                    aria-label="Default GIF FPS slider"
                    min={GIF_DEFAULTS.minFps}
                    max={GIF_DEFAULTS.maxFps}
                    step={1}
                    value={defaultGifFps}
                    onChange={(e) =>
                      setDefaultGifFps(
                        clampGifFps(parseInt(e.target.value, 10))
                      )
                    }
                    className="w-full accent-indigo-500 cursor-pointer"
                  />
                </div>

                <div className="bg-slate-950/90 border border-slate-800 rounded-xl p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <label
                      htmlFor="default-gif-duration"
                      className="text-slate-300 font-medium"
                    >
                      Duration (max {GIF_DEFAULTS.maxDuration}s)
                    </label>
                    <input
                      id="default-gif-duration"
                      type="number"
                      aria-label="Default GIF Duration in seconds"
                      min={GIF_DEFAULTS.minDuration}
                      max={GIF_DEFAULTS.maxDuration}
                      step={1}
                      value={defaultGifDuration}
                      onChange={(e) =>
                        setDefaultGifDuration(
                          clampGifDuration(parseInt(e.target.value, 10))
                        )
                      }
                      className="w-20 bg-slate-900 border border-slate-700 rounded px-2 py-0.5 text-xs font-mono text-slate-100 text-right"
                    />
                  </div>
                  <input
                    type="range"
                    aria-label="Default GIF Duration slider"
                    min={GIF_DEFAULTS.minDuration}
                    max={GIF_DEFAULTS.maxDuration}
                    step={1}
                    value={defaultGifDuration}
                    onChange={(e) =>
                      setDefaultGifDuration(
                        clampGifDuration(parseInt(e.target.value, 10))
                      )
                    }
                    className="w-full accent-indigo-500 cursor-pointer"
                  />
                </div>
              </div>

              {showPreviewWarning && (
                <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-amber-200">
                  <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <span>{GIF_PRE_CONVERSION_WARNING}</span>
                </div>
              )}
            </div>
          );
        })()
      )}

      {/* FFmpeg Engine Status Indicator */}
      {(ffmpegLoading || ffmpegLoaded || ffmpegRestarting) && (
        <div className="bg-slate-900/90 border border-slate-800 rounded-xl px-4 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 text-xs text-slate-300 truncate">
            {ffmpegLoading || ffmpegRestarting || !ffmpegLoaded ? (
              <Loader2 className="w-4 h-4 text-indigo-400 animate-spin shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            )}
            <span className="font-medium">FFmpeg WASM Engine:</span>
            <span className="text-slate-400 font-mono truncate">{ffmpegLog}</span>
          </div>
          <span
            className={`text-[11px] uppercase tracking-wider px-2 py-0.5 rounded border shrink-0 ${
              ffmpegLoaded && !ffmpegLoading && !ffmpegRestarting
                ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
                : "bg-indigo-500/10 text-indigo-300 border-indigo-500/20"
            }`}
          >
            {ffmpegLoaded && !ffmpegLoading && !ffmpegRestarting
              ? "READY"
              : ffmpegRestarting
              ? "Restarting"
              : "Loading"}
          </span>
        </div>
      )}

      {/* Multi-File Batch Queue */}
      {queue.length > 0 && (
        <div className="bg-slate-900/70 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
          {/* Queue Header & Large Batch Convert CTA */}
          <div className="px-5 py-4 border-b border-slate-800 flex flex-wrap items-center justify-between gap-4 bg-slate-900/90">
            <div>
              <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
                Batch Conversion Queue ({queue.length}{" "}
                {queue.length === 1 ? "file" : "files"})
                {completedCount > 0 && (
                  <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                    {completedCount} Completed
                  </span>
                )}
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Customize target formats or open Advanced Options per file, then convert individually or in batch.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={clearAll}
                disabled={isBatchRunning}
                className="px-3.5 py-2.5 rounded-xl text-xs font-medium bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-slate-300 transition flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Clear Queue
              </button>

              <button
                type="button"
                onClick={convertAll}
                disabled={isBatchRunning || pendingCount === 0}
                className="px-6 py-2.5 rounded-xl text-xs md:text-sm font-bold bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 disabled:opacity-50 text-white shadow-lg shadow-indigo-600/25 transition flex items-center gap-2"
              >
                {isBatchRunning ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Converting Batch...
                  </>
                ) : (
                  <>
                    <RefreshCw className="w-4 h-4" />
                    Convert All ({pendingCount > 0 ? pendingCount : queue.length})
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Queue Items List */}
          <div className="divide-y divide-slate-800/80">
            {queue.map((item) => {
              const options = FORMAT_OPTIONS[item.category] || [];
              const badgeInfo = getCategoryBadge(item.category);
              const isGifConversion =
                item.category === "video" && item.targetFormat === "gif";
              const isVideoToVideoConversion =
                item.category === "video" &&
                ["mp4", "mp4-baseline", "webm", "avi", "mkv"].includes(
                  item.targetFormat
                );
              const isVideoToAudioExtraction =
                item.category === "video" &&
                ["mp3", "m4a-copy", "wav"].includes(item.targetFormat);
              const isFastAudioCopy = isFastAudioCopyFormat(item.targetFormat);
              const isOver1GB = isOver1GBFile(item.file.size);
              const showLongAudioGuard =
                (item.category === "video" || item.category === "audio") &&
                requiresLongAudioGuard({
                  fileSizeBytes: item.file.size,
                  durationSeconds: item.videoMeta?.duration,
                  targetFormat: item.targetFormat,
                });
              const isBlockedByTrimGuard =
                (item.category === "video" || item.category === "audio") &&
                isLargeFileMissingTrimEnd({
                  fileSizeBytes: item.file.size,
                  durationSeconds: item.videoMeta?.duration,
                  targetFormat: item.targetFormat,
                  trimStart: item.advanced.trimStart,
                  trimEnd: item.advanced.trimEnd,
                });
              const durationLabel = formatDurationShort(item.videoMeta?.duration);
              const outputExtLabel = getOutputFileExtension(
                item.targetFormat
              ).toUpperCase();
              const estimatedGifBytes = isGifConversion
                ? estimateGifSizeBytes(
                    item.advanced.gifWidth,
                    item.advanced.gifFps,
                    item.advanced.gifDuration
                  )
                : 0;
              const showGifWarning =
                isGifConversion &&
                shouldShowGifPreWarning(
                  item.advanced.gifDuration,
                  estimatedGifBytes,
                  item.file.size
                );
              const showGifLargerHint =
                isGifConversion &&
                item.status === "done" &&
                shouldShowGifPostHint(item.outputSize, item.file.size);

              // Video-to-Video pre-conversion size estimate & BPP low-bitrate check
              const effectiveVideoBps = isVideoToVideoConversion
                ? getEffectiveVideoBitrateBps({
                    bitrateMode: item.advanced.bitrateMode,
                    manualBitrate: item.advanced.manualVideoBitrate,
                    resolution: item.advanced.resolution,
                    sourceWidth: item.videoMeta?.width,
                    sourceHeight: item.videoMeta?.height,
                  })
                : 0;
              const resolvedVideoDims = isVideoToVideoConversion
                ? resolveOutputDimensions(
                    item.advanced.resolution,
                    item.videoMeta?.width,
                    item.videoMeta?.height
                  )
                : { width: 1920, height: 1080 };
              const effectiveVideoDurationSec = isVideoToVideoConversion
                ? getEffectiveDurationSeconds(
                    item.videoMeta?.duration,
                    item.advanced.trimStart,
                    item.advanced.trimEnd
                  )
                : null;
              const estimatedVideoBytes = isVideoToVideoConversion
                ? estimateVideoSizeBytes(
                    effectiveVideoDurationSec,
                    effectiveVideoBps
                  )
                : null;
              const showLowBitrateWarning =
                isVideoToVideoConversion &&
                isLowBitrateForResolution(
                  effectiveVideoBps,
                  resolvedVideoDims.width,
                  resolvedVideoDims.height,
                  item.videoMeta?.fps ?? DEFAULT_VIDEO_FPS
                );

              const hasAdvancedSupport =
                item.category === "image" ||
                (item.category === "video" &&
                  !isGifConversion &&
                  !isVideoToVideoConversion &&
                  !isVideoToAudioExtraction) ||
                item.category === "audio" ||
                (item.category === "pdf" &&
                  (item.targetFormat === "png" || item.targetFormat === "jpg"));
              const isOfficeOrTableConversion =
                (item.category === "pdf" &&
                  (item.targetFormat === "docx" ||
                    item.targetFormat === "xlsx")) ||
                (item.category === "spreadsheet" &&
                  item.targetFormat === "pdf");

              return (
                <div
                  key={item.id}
                  className="p-4 md:p-5 flex flex-col gap-3.5 hover:bg-slate-900/40 transition"
                >
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    {/* Left: File Info & Smart Detection Badge */}
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="p-3 rounded-xl bg-slate-800/90 border border-slate-700/70 shrink-0">
                        {badgeInfo.icon}
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-semibold text-slate-100 truncate">
                            {item.file.name}
                          </p>
                          <span
                            className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md border ${badgeInfo.badge}`}
                          >
                            {badgeInfo.label}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 mt-1">
                          <span>{formatBytes(item.file.size)}</span>
                          {durationLabel && (
                            <>
                              <span>•</span>
                              <span className="font-mono text-[11px] text-slate-300">
                                {durationLabel}
                              </span>
                            </>
                          )}
                          <span>•</span>
                          <span className="font-mono text-[11px] text-slate-400">
                            {item.detectedMime}
                          </span>
                          {item.outputSize && (
                            <>
                              <span>→</span>
                              <span className="text-emerald-400 font-semibold">
                                {formatBytes(item.outputSize)}
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Right: Dynamic Convert To Dropdown, Advanced Toggle & Action Buttons */}
                    <div className="flex flex-wrap items-center gap-2.5">
                      {/* Dynamic Convert To Dropdown */}
                      <div className="flex items-center gap-2 bg-slate-950/80 border border-slate-800 rounded-xl px-3 py-1.5">
                        <span className="text-xs text-slate-400 font-medium">
                          Convert to:
                        </span>
                        <select
                          aria-label={`Target format for ${item.file.name}`}
                          value={item.targetFormat}
                          disabled={item.status === "converting"}
                          onChange={(e) => updateFormat(item.id, e.target.value)}
                          className="bg-slate-800 border border-slate-700 text-slate-100 text-xs font-semibold rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        >
                          {options.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Collapsible Advanced Options Trigger */}
                      {hasAdvancedSupport && (
                        <button
                          type="button"
                          onClick={() => toggleAdvanced(item.id)}
                          className={`px-3 py-2 rounded-xl text-xs font-medium border transition flex items-center gap-1.5 ${
                            item.showAdvanced
                              ? "bg-indigo-500/15 text-indigo-300 border-indigo-500/40"
                              : "bg-slate-800/80 hover:bg-slate-800 text-slate-300 border-slate-700/80"
                          }`}
                        >
                          <Settings2 className="w-3.5 h-3.5" />
                          <span>Advanced</span>
                          {item.showAdvanced ? (
                            <ChevronUp className="w-3.5 h-3.5" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5" />
                          )}
                        </button>
                      )}

                      {/* Large Convert or Download CTA */}
                      {item.status === "done" && item.outputUrl ? (
                        <a
                          href={item.outputUrl}
                          download={item.outputName}
                          className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-lg shadow-emerald-600/25 transition"
                        >
                          <Download className="w-4 h-4" />
                          Download .{outputExtLabel}
                        </a>
                      ) : (
                        <button
                          type="button"
                          disabled={
                            item.status === "converting" ||
                            item.category === "unknown" ||
                            isBlockedByTrimGuard
                          }
                          title={
                            isBlockedByTrimGuard
                              ? showLongAudioGuard
                                ? LONG_AUDIO_GUARD_WARNING
                                : FORCE_TRIM_REQUIRED_ERROR
                              : undefined
                          }
                          onClick={() => convertItem(item.id)}
                          className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold flex items-center gap-1.5 shadow-md shadow-indigo-600/20 transition"
                        >
                          {item.status === "converting" ? (
                            <>
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              {item.progress}%
                            </>
                          ) : (
                            <>
                              <Play className="w-3.5 h-3.5" />
                              Convert
                            </>
                          )}
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => removeItem(item.id)}
                        title="Remove file"
                        aria-label={`Remove ${item.file.name}`}
                        className="p-2 rounded-xl bg-slate-800 hover:bg-rose-500/20 text-slate-400 hover:text-rose-400 transition"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Dedicated Video Encoding Settings (Quality Preset, CRF vs ABR Bitrate Mode, Size Estimate & BPP Warning) */}
                  {isVideoToVideoConversion && (
                    <div className="bg-slate-950/90 border border-slate-800/90 rounded-xl p-4 space-y-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-xs font-semibold text-indigo-300">
                          <Sliders className="w-3.5 h-3.5" />
                          <span>Video Encoding Settings</span>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-500/15 border border-indigo-500/30 text-xs font-semibold text-indigo-200">
                            Estimated Size:{" "}
                            <strong className="text-white font-mono">
                              {estimatedVideoBytes !== null
                                ? `~${formatBytes(estimatedVideoBytes)}`
                                : `${(effectiveVideoBps / 1_000_000).toFixed(1)} Mbps target`}
                            </strong>
                          </span>
                        </div>
                      </div>

                      {item.autoFastPresetApplied && (
                        <div className="bg-indigo-500/10 border border-indigo-500/30 rounded-xl px-3.5 py-2 flex items-start gap-2 text-xs text-indigo-200">
                          <Info className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
                          <span>{LARGE_VIDEO_FAST_PRESET_NOTE}</span>
                        </div>
                      )}

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                        {/* Quality Preset Dropdown */}
                        <div className="bg-slate-900 border border-slate-800 rounded-lg p-3">
                          <label
                            htmlFor={`video-quality-${item.id}`}
                            className="block text-xs text-slate-300 mb-1"
                          >
                            Quality
                          </label>
                          <select
                            id={`video-quality-${item.id}`}
                            aria-label={`Quality preset for ${item.file.name}`}
                            disabled={item.status === "converting"}
                            value={item.advanced.qualityPreset}
                            onChange={(e) =>
                              updateAdvanced(
                                item.id,
                                "qualityPreset",
                                e.target.value as VideoQualityPreset
                              )
                            }
                            className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-slate-100"
                          >
                            {QUALITY_PRESET_OPTIONS.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.label} ({opt.ffmpegPreset})
                              </option>
                            ))}
                          </select>
                        </div>

                        {/* Bitrate Mode Dropdown (Auto CRF vs Manual ABR) */}
                        <div className="bg-slate-900 border border-slate-800 rounded-lg p-3">
                          <label
                            htmlFor={`video-bitrate-mode-${item.id}`}
                            className="block text-xs text-slate-300 mb-1"
                          >
                            Bitrate Mode
                          </label>
                          <select
                            id={`video-bitrate-mode-${item.id}`}
                            aria-label={`Bitrate mode for ${item.file.name}`}
                            disabled={item.status === "converting"}
                            value={item.advanced.bitrateMode}
                            onChange={(e) =>
                              updateAdvanced(
                                item.id,
                                "bitrateMode",
                                e.target.value as VideoBitrateMode
                              )
                            }
                            className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-slate-100"
                          >
                            <option value="auto">Auto (CRF 24 Quality)</option>
                            <option value="manual">Manual (Custom Bitrate)</option>
                          </select>
                        </div>

                        {/* Manual Bitrate Selector (visible when Manual mode is selected) */}
                        {item.advanced.bitrateMode === "manual" ? (
                          <div className="bg-slate-900 border border-slate-800 rounded-lg p-3">
                            <label
                              htmlFor={`video-manual-bitrate-${item.id}`}
                              className="block text-xs text-slate-300 mb-1"
                            >
                              Manual Bitrate (ABR)
                            </label>
                            <select
                              id={`video-manual-bitrate-${item.id}`}
                              aria-label={`Manual video bitrate for ${item.file.name}`}
                              disabled={item.status === "converting"}
                              value={item.advanced.manualVideoBitrate}
                              onChange={(e) =>
                                updateAdvanced(
                                  item.id,
                                  "manualVideoBitrate",
                                  e.target.value
                                )
                              }
                              className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-slate-100"
                            >
                              {MANUAL_VIDEO_BITRATE_OPTIONS.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                  {opt.label}
                                </option>
                              ))}
                            </select>
                          </div>
                        ) : (
                          <div className="bg-slate-900 border border-slate-800 rounded-lg p-3">
                            <label
                              htmlFor={`video-resolution-${item.id}`}
                              className="block text-xs text-slate-300 mb-1"
                            >
                              Video Resolution
                            </label>
                            <select
                              id={`video-resolution-${item.id}`}
                              aria-label={`Video resolution for ${item.file.name}`}
                              disabled={item.status === "converting"}
                              value={item.advanced.resolution}
                              onChange={(e) =>
                                updateAdvanced(
                                  item.id,
                                  "resolution",
                                  e.target.value as VideoResolutionOption
                                )
                              }
                              className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-slate-100"
                            >
                              <option value="original">Keep Original</option>
                              <option value="1920:1080">1080p (1920x1080)</option>
                              <option value="1280:720">720p (1280x720)</option>
                              <option value="854:480">480p (854x480)</option>
                            </select>
                          </div>
                        )}

                        {/* Resolution when Manual is selected, or Trim Start when Auto is selected */}
                        {item.advanced.bitrateMode === "manual" ? (
                          <div className="bg-slate-900 border border-slate-800 rounded-lg p-3">
                            <label
                              htmlFor={`video-resolution-manual-${item.id}`}
                              className="block text-xs text-slate-300 mb-1"
                            >
                              Video Resolution
                            </label>
                            <select
                              id={`video-resolution-manual-${item.id}`}
                              aria-label={`Video resolution for ${item.file.name}`}
                              disabled={item.status === "converting"}
                              value={item.advanced.resolution}
                              onChange={(e) =>
                                updateAdvanced(
                                  item.id,
                                  "resolution",
                                  e.target.value as VideoResolutionOption
                                )
                              }
                              className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-slate-100"
                            >
                              <option value="original">Keep Original</option>
                              <option value="1920:1080">1080p (1920x1080)</option>
                              <option value="1280:720">720p (1280x720)</option>
                              <option value="854:480">480p (854x480)</option>
                            </select>
                          </div>
                        ) : (
                          <div className="bg-slate-900 border border-slate-800 rounded-lg p-3 grid grid-cols-2 gap-2">
                            <div>
                              <label
                                htmlFor={`video-trim-start-${item.id}`}
                                className="block text-[11px] text-slate-300 mb-1"
                              >
                                Trim Start
                              </label>
                              <input
                                id={`video-trim-start-${item.id}`}
                                type="text"
                                aria-label={`Trim start time for ${item.file.name}`}
                                placeholder="00:00:00"
                                disabled={item.status === "converting"}
                                value={item.advanced.trimStart}
                                onChange={(e) =>
                                  updateAdvanced(
                                    item.id,
                                    "trimStart",
                                    e.target.value
                                  )
                                }
                                className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1 text-xs text-slate-100"
                              />
                            </div>
                            <div>
                              <label
                                htmlFor={`video-trim-end-${item.id}`}
                                className="block text-[11px] text-slate-300 mb-1"
                              >
                                Trim End
                              </label>
                              <input
                                id={`video-trim-end-${item.id}`}
                                type="text"
                                aria-label={`Trim end time for ${item.file.name}`}
                                placeholder="End"
                                disabled={item.status === "converting"}
                                value={item.advanced.trimEnd}
                                onChange={(e) =>
                                  updateAdvanced(
                                    item.id,
                                    "trimEnd",
                                    e.target.value
                                  )
                                }
                                className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1 text-xs text-slate-100"
                              />
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Trim Start / End row when Manual Bitrate is active */}
                      {item.advanced.bitrateMode === "manual" && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div className="bg-slate-900 border border-slate-800 rounded-lg p-3">
                            <label
                              htmlFor={`video-manual-trim-start-${item.id}`}
                              className="block text-xs text-slate-300 mb-1"
                            >
                              Trim Start (e.g. 00:00:02)
                            </label>
                            <input
                              id={`video-manual-trim-start-${item.id}`}
                              type="text"
                              aria-label={`Trim start time for ${item.file.name}`}
                              placeholder="00:00:00"
                              disabled={item.status === "converting"}
                              value={item.advanced.trimStart}
                              onChange={(e) =>
                                updateAdvanced(
                                  item.id,
                                  "trimStart",
                                  e.target.value
                                )
                              }
                              className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1 text-xs text-slate-100"
                            />
                          </div>
                          <div className="bg-slate-900 border border-slate-800 rounded-lg p-3">
                            <label
                              htmlFor={`video-manual-trim-end-${item.id}`}
                              className="block text-xs text-slate-300 mb-1"
                            >
                              Trim End (e.g. 00:00:15)
                            </label>
                            <input
                              id={`video-manual-trim-end-${item.id}`}
                              type="text"
                              aria-label={`Trim end time for ${item.file.name}`}
                              placeholder="End of file"
                              disabled={item.status === "converting"}
                              value={item.advanced.trimEnd}
                              onChange={(e) =>
                                updateAdvanced(
                                  item.id,
                                  "trimEnd",
                                  e.target.value
                                )
                              }
                              className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1 text-xs text-slate-100"
                            />
                          </div>
                        </div>
                      )}

                      {showLowBitrateWarning && (
                        <div
                          role="alert"
                          className="bg-amber-500/10 border border-amber-500/30 rounded-xl px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-amber-200"
                        >
                          <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                          <span>{LOW_BITRATE_WARNING}</span>
                        </div>
                      )}

                      {isBlockedByTrimGuard && (
                        <div
                          role="alert"
                          className="bg-amber-500/10 border border-amber-500/30 rounded-xl px-3.5 py-3 space-y-2.5 text-xs text-amber-200"
                        >
                          <div className="flex items-start gap-2.5">
                            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                            <span>{FORCE_TRIM_REQUIRED_ERROR}</span>
                          </div>
                          <div className="flex flex-wrap items-center gap-2 pl-6">
                            <button
                              type="button"
                              onClick={() =>
                                updateAdvanced(item.id, "trimEnd", "00:05:00")
                              }
                              className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 font-semibold transition"
                            >
                              Set Trim End: 5 min (00:05:00)
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                updateAdvanced(item.id, "trimEnd", "00:10:00")
                              }
                              className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 font-semibold transition"
                            >
                              Set Trim End: 10 min (00:10:00)
                            </button>
                            <button
                              type="button"
                              onClick={() => updateFormat(item.id, "m4a-copy")}
                              className="px-2.5 py-1 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-200 font-semibold transition"
                            >
                              Use Fast Audio Copy (M4A)
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Dedicated Audio Extraction Settings (Fast M4A Copy & Chunked MP3 Guard) */}
                  {isVideoToAudioExtraction && (
                    <div className="bg-slate-950/90 border border-slate-800/90 rounded-xl p-4 space-y-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-xs font-semibold text-indigo-300">
                          <Sliders className="w-3.5 h-3.5" />
                          <span>
                            {isFastAudioCopy
                              ? "Fast Audio Copy Settings (M4A Stream Copy)"
                              : "Audio Extraction Settings"}
                          </span>
                        </div>
                        {isFastAudioCopy ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-xs font-semibold text-emerald-300">
                            Near-Zero RAM • Full File Supported (2.7GB+)
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-500/15 border border-indigo-500/30 text-xs font-semibold text-indigo-200">
                            {item.targetFormat === "mp3"
                              ? "5-Min Chunked MP3 Engine"
                              : "Lossless WAV Extraction"}
                          </span>
                        )}
                      </div>

                      {isOver1GB && (
                        <div className="bg-indigo-500/10 border border-indigo-500/30 rounded-xl px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-indigo-200">
                          <div className="flex items-start gap-2">
                            <Info className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
                            <span>{OVER_1GB_M4A_RECOMMENDATION}</span>
                          </div>
                          {!isFastAudioCopy && (
                            <button
                              type="button"
                              onClick={() => updateFormat(item.id, "m4a-copy")}
                              className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold transition shrink-0"
                            >
                              Use Fast Audio Copy (M4A)
                            </button>
                          )}
                        </div>
                      )}

                      {isFastAudioCopy && (
                        <div className="bg-emerald-500/10 border border-emerald-500/25 rounded-xl px-3.5 py-2.5 flex items-start gap-2 text-xs text-emerald-200">
                          <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                          <span>
                            Uses direct stream copy (<code className="font-mono">-vn -c:a copy</code>) with no re-encoding and near-zero RAM. Ideal for full-length multi-gigabyte MP4 files.
                          </span>
                        </div>
                      )}

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        {item.targetFormat === "mp3" && (
                          <div className="bg-slate-900 border border-slate-800 rounded-lg p-3">
                            <label
                              htmlFor={`mp3-profile-${item.id}`}
                              className="block text-xs text-slate-300 mb-1"
                            >
                              MP3 Memory Profile
                            </label>
                            <select
                              id={`mp3-profile-${item.id}`}
                              aria-label={`MP3 quality profile for ${item.file.name}`}
                              disabled={item.status === "converting"}
                              value={item.advanced.mp3Profile}
                              onChange={(e) =>
                                updateAdvanced(
                                  item.id,
                                  "mp3Profile",
                                  e.target.value as Mp3QualityProfile
                                )
                              }
                              className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-slate-100"
                            >
                              <option value="speech">
                                Speech — Low RAM (Mono, 16kHz, 64k)
                              </option>
                              <option value="music">
                                Music — Stereo (44.1kHz, 128k)
                              </option>
                            </select>
                          </div>
                        )}

                        <div className="bg-slate-900 border border-slate-800 rounded-lg p-3">
                          <label
                            htmlFor={`audio-trim-start-${item.id}`}
                            className="block text-xs text-slate-300 mb-1"
                          >
                            Trim Start (HH:MM:SS)
                          </label>
                          <input
                            id={`audio-trim-start-${item.id}`}
                            type="text"
                            aria-label={`Trim start time for ${item.file.name}`}
                            placeholder="00:00:00"
                            disabled={item.status === "converting"}
                            value={item.advanced.trimStart}
                            onChange={(e) =>
                              updateAdvanced(item.id, "trimStart", e.target.value)
                            }
                            className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-slate-100"
                          />
                        </div>

                        <div className="bg-slate-900 border border-slate-800 rounded-lg p-3">
                          <label
                            htmlFor={`audio-trim-end-${item.id}`}
                            className="block text-xs text-slate-300 mb-1"
                          >
                            Trim End {isBlockedByTrimGuard ? "(Required)" : "(Optional)"}
                          </label>
                          <input
                            id={`audio-trim-end-${item.id}`}
                            type="text"
                            aria-label={`Trim end time for ${item.file.name}`}
                            placeholder={
                              showLongAudioGuard
                                ? "Full file (chunked) or e.g. 00:10:00"
                                : "End of file"
                            }
                            disabled={item.status === "converting"}
                            value={item.advanced.trimEnd}
                            onChange={(e) =>
                              updateAdvanced(item.id, "trimEnd", e.target.value)
                            }
                            className={`w-full bg-slate-950 border rounded px-2.5 py-1.5 text-xs text-slate-100 ${
                              isBlockedByTrimGuard
                                ? "border-amber-500/70 focus:ring-amber-500"
                                : "border-slate-700"
                            }`}
                          />
                        </div>
                      </div>

                      {showLongAudioGuard && (
                        <div
                          role="alert"
                          className="bg-amber-500/10 border border-amber-500/30 rounded-xl px-3.5 py-3 space-y-2.5 text-xs text-amber-200"
                        >
                          <div className="flex items-start gap-2.5">
                            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                            <span>
                              {item.targetFormat === "mp3"
                                ? "Two-step chunked MP3 active: extracts audio first (-vn -c:a copy), encodes 5-minute chunks, and joins via FFmpeg concat. For instant zero-re-encode output, switch to Fast Audio Copy (M4A) or trim a segment."
                                : LONG_AUDIO_GUARD_WARNING}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-2 pl-6">
                            <button
                              type="button"
                              onClick={() => updateFormat(item.id, "m4a-copy")}
                              className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold transition"
                            >
                              Switch to Fast Audio Copy (M4A)
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                updateAdvanced(item.id, "trimEnd", "00:05:00")
                              }
                              className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 font-semibold transition"
                            >
                              Trim 5 min (00:05:00)
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                updateAdvanced(item.id, "trimEnd", "00:10:00")
                              }
                              className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 font-semibold transition"
                            >
                              Trim 10 min (00:10:00)
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Audio-File Guard Banner (>300MB or >15 min standalone audio) */}
                  {item.category === "audio" && isBlockedByTrimGuard && (
                    <div
                      role="alert"
                      className="bg-amber-500/10 border border-amber-500/30 rounded-xl px-3.5 py-3 space-y-2.5 text-xs text-amber-200"
                    >
                      <div className="flex items-start gap-2.5">
                        <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                        <span>{LONG_AUDIO_GUARD_WARNING}</span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 pl-6">
                        <button
                          type="button"
                          onClick={() =>
                            updateAdvanced(item.id, "trimEnd", "00:05:00")
                          }
                          className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 font-semibold transition"
                        >
                          Set Trim End: 5 min (00:05:00)
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updateAdvanced(item.id, "trimEnd", "00:10:00")
                          }
                          className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 font-semibold transition"
                        >
                          Set Trim End: 10 min (00:10:00)
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Dedicated Video to GIF Controls, Live Estimated Size & Pre-Conversion Warning */}
                  {isGifConversion && (
                    <div className="bg-slate-950/90 border border-slate-800/90 rounded-xl p-4 space-y-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-xs font-semibold text-indigo-300">
                          <Sliders className="w-3.5 h-3.5" />
                          <span>Animated GIF Settings</span>
                        </div>
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-500/15 border border-indigo-500/30 text-xs font-semibold text-indigo-200">
                          Estimated GIF Size:{" "}
                          <strong className="text-white font-mono">
                            {formatEstimatedGifSize(estimatedGifBytes)}
                          </strong>
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                        <div className="bg-slate-900 border border-slate-800 rounded-lg p-3 space-y-2">
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <label
                              htmlFor={`gif-width-${item.id}`}
                              className="text-slate-300"
                            >
                              Width (px)
                            </label>
                            <input
                              id={`gif-width-${item.id}`}
                              type="number"
                              aria-label={`GIF Width in pixels for ${item.file.name}`}
                              min={GIF_DEFAULTS.minWidth}
                              max={GIF_DEFAULTS.maxWidth}
                              step={10}
                              disabled={item.status === "converting"}
                              value={item.advanced.gifWidth}
                              onChange={(e) =>
                                updateAdvanced(
                                  item.id,
                                  "gifWidth",
                                  clampGifWidth(parseInt(e.target.value, 10))
                                )
                              }
                              className="w-20 bg-slate-950 border border-slate-700 rounded px-2 py-0.5 text-xs font-mono text-slate-100 text-right"
                            />
                          </div>
                          <input
                            type="range"
                            aria-label={`GIF Width slider for ${item.file.name}`}
                            min={GIF_DEFAULTS.minWidth}
                            max={GIF_DEFAULTS.maxWidth}
                            step={10}
                            disabled={item.status === "converting"}
                            value={item.advanced.gifWidth}
                            onChange={(e) =>
                              updateAdvanced(
                                item.id,
                                "gifWidth",
                                clampGifWidth(parseInt(e.target.value, 10))
                              )
                            }
                            className="w-full accent-indigo-500 cursor-pointer"
                          />
                        </div>

                        <div className="bg-slate-900 border border-slate-800 rounded-lg p-3 space-y-2">
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <label
                              htmlFor={`gif-fps-${item.id}`}
                              className="text-slate-300"
                            >
                              FPS
                            </label>
                            <input
                              id={`gif-fps-${item.id}`}
                              type="number"
                              aria-label={`GIF FPS for ${item.file.name}`}
                              min={GIF_DEFAULTS.minFps}
                              max={GIF_DEFAULTS.maxFps}
                              step={1}
                              disabled={item.status === "converting"}
                              value={item.advanced.gifFps}
                              onChange={(e) =>
                                updateAdvanced(
                                  item.id,
                                  "gifFps",
                                  clampGifFps(parseInt(e.target.value, 10))
                                )
                              }
                              className="w-20 bg-slate-950 border border-slate-700 rounded px-2 py-0.5 text-xs font-mono text-slate-100 text-right"
                            />
                          </div>
                          <input
                            type="range"
                            aria-label={`GIF FPS slider for ${item.file.name}`}
                            min={GIF_DEFAULTS.minFps}
                            max={GIF_DEFAULTS.maxFps}
                            step={1}
                            disabled={item.status === "converting"}
                            value={item.advanced.gifFps}
                            onChange={(e) =>
                              updateAdvanced(
                                item.id,
                                "gifFps",
                                clampGifFps(parseInt(e.target.value, 10))
                              )
                            }
                            className="w-full accent-indigo-500 cursor-pointer"
                          />
                        </div>

                        <div className="bg-slate-900 border border-slate-800 rounded-lg p-3 space-y-2">
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <label
                              htmlFor={`gif-duration-${item.id}`}
                              className="text-slate-300"
                            >
                              Duration (max {GIF_DEFAULTS.maxDuration}s)
                            </label>
                            <input
                              id={`gif-duration-${item.id}`}
                              type="number"
                              aria-label={`GIF Duration in seconds for ${item.file.name}`}
                              min={GIF_DEFAULTS.minDuration}
                              max={GIF_DEFAULTS.maxDuration}
                              step={1}
                              disabled={item.status === "converting"}
                              value={item.advanced.gifDuration}
                              onChange={(e) =>
                                updateAdvanced(
                                  item.id,
                                  "gifDuration",
                                  clampGifDuration(parseInt(e.target.value, 10))
                                )
                              }
                              className="w-20 bg-slate-950 border border-slate-700 rounded px-2 py-0.5 text-xs font-mono text-slate-100 text-right"
                            />
                          </div>
                          <input
                            type="range"
                            aria-label={`GIF Duration slider for ${item.file.name}`}
                            min={GIF_DEFAULTS.minDuration}
                            max={GIF_DEFAULTS.maxDuration}
                            step={1}
                            disabled={item.status === "converting"}
                            value={item.advanced.gifDuration}
                            onChange={(e) =>
                              updateAdvanced(
                                item.id,
                                "gifDuration",
                                clampGifDuration(parseInt(e.target.value, 10))
                              )
                            }
                            className="w-full accent-indigo-500 cursor-pointer"
                          />
                        </div>

                        <div className="bg-slate-900 border border-slate-800 rounded-lg p-3 space-y-2">
                          <label
                            htmlFor={`gif-start-${item.id}`}
                            className="block text-xs text-slate-300"
                          >
                            Start Time (HH:MM:SS)
                          </label>
                          <input
                            id={`gif-start-${item.id}`}
                            type="text"
                            aria-label={`Start time for ${item.file.name}`}
                            placeholder="00:00:00"
                            disabled={item.status === "converting"}
                            value={item.advanced.trimStart}
                            onChange={(e) =>
                              updateAdvanced(
                                item.id,
                                "trimStart",
                                e.target.value
                              )
                            }
                            className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-slate-100"
                          />
                        </div>
                      </div>

                      {showGifWarning && (
                        <div
                          role="alert"
                          className="bg-amber-500/10 border border-amber-500/30 rounded-xl px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-amber-200"
                        >
                          <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                          <span>{GIF_PRE_CONVERSION_WARNING}</span>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Client-Side Office / Spreadsheet Conversion Warning */}
                  {isOfficeOrTableConversion && (
                    <div className="bg-amber-500/10 border border-amber-500/25 rounded-xl px-3.5 py-2.5 flex items-start gap-2 text-xs text-amber-200">
                      <Info className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                      <span>
                        Note: Complex formatting, charts, and images may not be perfectly preserved in these client-side conversions.
                      </span>
                    </div>
                  )}

                  {/* Collapsible Pro Advanced Options Panel */}
                  {item.showAdvanced && hasAdvancedSupport && (
                    <div className="bg-slate-950/90 border border-slate-800/90 rounded-xl p-4 space-y-3">
                      <div className="flex items-center gap-2 text-xs font-semibold text-indigo-300">
                        <Sliders className="w-3.5 h-3.5" />
                        <span>
                          Advanced {badgeInfo.label} Settings
                        </span>
                      </div>

                      {(item.category === "image" || item.category === "pdf") && (
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                          {/* Quality Slider 1 - 100 */}
                          <div className="bg-slate-900 border border-slate-800 rounded-lg p-3">
                            <div className="flex items-center justify-between text-xs mb-1.5">
                              <span className="text-slate-400">Compression Quality</span>
                              <span className="font-bold text-indigo-400">
                                {item.advanced.quality}%
                              </span>
                            </div>
                            <input
                              type="range"
                              aria-label="Compression Quality"
                              min={1}
                              max={100}
                              value={item.advanced.quality}
                              onChange={(e) =>
                                updateAdvanced(
                                  item.id,
                                  "quality",
                                  parseInt(e.target.value, 10)
                                )
                              }
                              className="w-full accent-indigo-500 cursor-pointer"
                            />
                          </div>

                          {item.category === "image" && (
                            <>
                              <div className="bg-slate-900 border border-slate-800 rounded-lg p-3">
                                <label className="block text-xs text-slate-400 mb-1">
                                  Resize Width (px)
                                </label>
                                <input
                                  type="number"
                                  aria-label="Resize Width in pixels"
                                  placeholder="Original width"
                                  value={item.advanced.resizeWidth}
                                  onChange={(e) =>
                                    updateAdvanced(
                                      item.id,
                                      "resizeWidth",
                                      e.target.value
                                    )
                                  }
                                  className="w-full bg-slate-950 border border-slate-800 rounded px-2.5 py-1 text-xs text-slate-100"
                                />
                              </div>

                              <div className="bg-slate-900 border border-slate-800 rounded-lg p-3">
                                <label className="block text-xs text-slate-400 mb-1">
                                  Resize Height (px)
                                </label>
                                <input
                                  type="number"
                                  aria-label="Resize Height in pixels"
                                  placeholder="Original height"
                                  value={item.advanced.resizeHeight}
                                  onChange={(e) =>
                                    updateAdvanced(
                                      item.id,
                                      "resizeHeight",
                                      e.target.value
                                    )
                                  }
                                  className="w-full bg-slate-950 border border-slate-800 rounded px-2.5 py-1 text-xs text-slate-100"
                                />
                              </div>
                            </>
                          )}
                        </div>
                      )}

                      {(item.category === "video" || item.category === "audio") && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                          {item.category === "video" && (
                            <div className="bg-slate-900 border border-slate-800 rounded-lg p-3">
                              <label className="block text-xs text-slate-400 mb-1">
                                Video Resolution
                              </label>
                              <select
                                aria-label="Video Resolution"
                                value={item.advanced.resolution}
                                onChange={(e) =>
                                  updateAdvanced(
                                    item.id,
                                    "resolution",
                                    e.target.value as AdvancedSettings["resolution"]
                                  )
                                }
                                className="w-full bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 text-xs text-slate-100"
                              >
                                <option value="original">Keep Original</option>
                                <option value="1920:1080">1080p (1920x1080)</option>
                                <option value="1280:720">720p (1280x720)</option>
                                <option value="854:480">480p (854x480)</option>
                              </select>
                            </div>
                          )}

                          <div className="bg-slate-900 border border-slate-800 rounded-lg p-3">
                            <label className="block text-xs text-slate-400 mb-1">
                              Target Bitrate
                            </label>
                            <select
                              aria-label="Target Bitrate"
                              value={item.advanced.bitrate}
                              onChange={(e) =>
                                updateAdvanced(
                                  item.id,
                                  "bitrate",
                                  e.target.value as AdvancedSettings["bitrate"]
                                )
                              }
                              className="w-full bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 text-xs text-slate-100"
                            >
                              <option value="auto">Auto (Recommended)</option>
                              <option value="128k">128 kbps (Compact Audio)</option>
                              <option value="192k">192 kbps (Standard Audio)</option>
                              <option value="320k">320 kbps (Studio Audio)</option>
                              {item.category === "video" && (
                                <option value="2M">2 Mbps (Video Stream)</option>
                              )}
                            </select>
                          </div>

                          <div className="bg-slate-900 border border-slate-800 rounded-lg p-3">
                            <label className="block text-xs text-slate-400 mb-1">
                              Trim Start (e.g. 00:00:02)
                            </label>
                            <input
                              type="text"
                              aria-label="Trim Start time"
                              placeholder="00:00:00"
                              value={item.advanced.trimStart}
                              onChange={(e) =>
                                updateAdvanced(item.id, "trimStart", e.target.value)
                              }
                              className="w-full bg-slate-950 border border-slate-800 rounded px-2.5 py-1 text-xs text-slate-100"
                            />
                          </div>

                          <div className="bg-slate-900 border border-slate-800 rounded-lg p-3">
                            <label className="block text-xs text-slate-400 mb-1">
                              Trim End (e.g. 00:00:15)
                            </label>
                            <input
                              type="text"
                              aria-label="Trim End time"
                              placeholder="End of file"
                              value={item.advanced.trimEnd}
                              onChange={(e) =>
                                updateAdvanced(item.id, "trimEnd", e.target.value)
                              }
                              className="w-full bg-slate-950 border border-slate-800 rounded px-2.5 py-1 text-xs text-slate-100"
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Progress Bar & Status Message */}
                  {(item.status === "converting" || item.status === "done") && (
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span
                          className={`flex items-center gap-1.5 font-medium ${
                            item.status === "done"
                              ? "text-emerald-400"
                              : "text-indigo-300"
                          }`}
                        >
                          {item.status === "done" ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                          ) : (
                            <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-400" />
                          )}
                          {item.statusMessage}
                        </span>
                        <span className="font-mono font-semibold text-slate-300">
                          {item.progress}%
                        </span>
                      </div>

                      <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden">
                        <div
                          className={`h-full transition-all duration-300 ${
                            item.status === "done"
                              ? "bg-emerald-500"
                              : "bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500"
                          }`}
                          style={{ width: `${item.progress}%` }}
                        />
                      </div>
                    </div>
                  )}

                  {/* Post-Conversion GIF Size Hint */}
                  {showGifLargerHint && (
                    <div className="bg-slate-900/90 border border-slate-700/80 rounded-lg px-3.5 py-2.5 flex items-start gap-2 text-xs text-slate-300">
                      <Info className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
                      <span>{GIF_POST_CONVERSION_HINT}</span>
                    </div>
                  )}

                  {/* Error Message with Real Diagnostic "Show details" Toggle */}
                  {item.status === "error" && item.errorMessage && (
                    <div
                      role="alert"
                      className="text-xs text-rose-300 bg-rose-500/10 border border-rose-500/25 rounded-xl px-3.5 py-2.5 space-y-2"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="flex items-start gap-2 min-w-0 flex-1">
                          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                          <span className="break-words">{item.errorMessage}</span>
                        </div>
                        {item.errorDetails && (
                          <button
                            type="button"
                            onClick={() => toggleErrorDetails(item.id)}
                            aria-expanded={Boolean(item.showErrorDetails)}
                            className="text-[11px] font-semibold text-rose-200 hover:text-white underline underline-offset-2 shrink-0"
                          >
                            {item.showErrorDetails ? "Hide details" : "Show details"}
                          </button>
                        )}
                      </div>
                      {item.showErrorDetails && item.errorDetails && (
                        <pre className="bg-slate-950/95 border border-rose-500/20 rounded-lg p-3 text-[11px] leading-relaxed font-mono text-slate-300 overflow-x-auto max-h-64 overflow-y-auto whitespace-pre-wrap break-all">
                          {item.errorDetails}
                        </pre>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Clickable Category Cards Grid (Below Main Dropzone & Queue) */}
      <section aria-labelledby="converter-categories-heading">
        <h2 id="converter-categories-heading" className="sr-only">
          Supported File Conversion Categories
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <Link
            href="/convert/heic-to-jpg"
            className="bg-slate-900/80 border border-slate-800 rounded-xl p-4 flex items-start gap-3 cursor-pointer transition-all duration-200 hover:border-indigo-500/50 hover:bg-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            <div className="p-2.5 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <FileImage className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                Images &amp; Icons
              </h3>
              <p className="text-xs text-slate-300 font-medium mt-0.5">
                PNG, JPG, WebP, AVIF, BMP, ICO, PDF
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">HTML5 Canvas + Resize</p>
            </div>
          </Link>

          <Link
            href="/convert/mp4-to-mp3"
            className="bg-slate-900/80 border border-slate-800 rounded-xl p-4 flex items-start gap-3 cursor-pointer transition-all duration-200 hover:border-indigo-500/50 hover:bg-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            <div className="p-2.5 rounded-lg bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
              <FileVideo className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-400">
                Video &amp; Audio
              </h3>
              <p className="text-xs text-slate-300 font-medium mt-0.5">
                MP4, WebM, GIF, AVI, MKV, MP3, WAV, FLAC
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">FFmpeg WASM + Trim/Scale</p>
            </div>
          </Link>

          <Link
            href="/convert/pdf-to-docx"
            className="bg-slate-900/80 border border-slate-800 rounded-xl p-4 flex items-start gap-3 cursor-pointer transition-all duration-200 hover:border-indigo-500/50 hover:bg-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            <div className="p-2.5 rounded-lg bg-rose-500/10 text-rose-400 border border-rose-500/20">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-rose-400">
                PDF Studio
              </h3>
              <p className="text-xs text-slate-300 font-medium mt-0.5">
                PDF to Word/Excel/PNG/JPG/TXT &amp; Images to PDF
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">PDF.js, docx &amp; SheetJS</p>
            </div>
          </Link>

          <Link
            href="/convert/docx-to-pdf"
            className="bg-slate-900/80 border border-slate-800 rounded-xl p-4 flex items-start gap-3 cursor-pointer transition-all duration-200 hover:border-indigo-500/50 hover:bg-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            <div className="p-2.5 rounded-lg bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-cyan-400">
                Documents &amp; Excel
              </h3>
              <p className="text-xs text-slate-300 font-medium mt-0.5">
                DOCX &amp; Excel/CSV to PDF Table, TXT, HTML
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">mammoth.js, SheetJS &amp; jsPDF</p>
            </div>
          </Link>
        </div>
      </section>
    </div>
  );
}
