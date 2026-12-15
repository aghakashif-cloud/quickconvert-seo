export type VideoQualityPreset = "fast" | "balanced" | "best";
export type VideoBitrateMode = "auto" | "manual";
export type VideoResolutionOption =
  | "original"
  | "1920:1080"
  | "1280:720"
  | "854:480";

export const LARGE_VIDEO_FAST_PRESET_THRESHOLD_BYTES =
  1 * 1024 * 1024 * 1024; // 1 GB

export const LARGE_VIDEO_FAST_PRESET_NOTE =
  "Fast preset selected automatically for large files to prevent browser crash.";

export const LOW_BITRATE_WARNING =
  "Low bitrate for this resolution. Video may look pixelated. Try 720p or a higher bitrate.";

export const FFMPEG_MEMORY_RESTART_MESSAGE =
  "The video engine restarted due to memory limits. Please try converting again.";

export const LOW_BPP_THRESHOLD = 0.05;
export const DEFAULT_VIDEO_FPS = 30;
export const DEFAULT_CRF = 24;

export const QUALITY_PRESET_OPTIONS: {
  value: VideoQualityPreset;
  label: string;
  ffmpegPreset: "ultrafast" | "veryfast" | "faster";
  description: string;
}[] = [
  {
    value: "fast",
    label: "Fast",
    ffmpegPreset: "ultrafast",
    description: "Fastest encoding, lowest RAM usage",
  },
  {
    value: "balanced",
    label: "Balanced",
    ffmpegPreset: "veryfast",
    description: "Recommended balance of speed & quality",
  },
  {
    value: "best",
    label: "Best",
    ffmpegPreset: "faster",
    description: "Higher compression efficiency",
  },
];

export const MANUAL_VIDEO_BITRATE_OPTIONS: {
  value: string;
  label: string;
  bps: number;
}[] = [
  { value: "500k", label: "500 kbps (Low)", bps: 500_000 },
  { value: "1M", label: "1 Mbps (Compact)", bps: 1_000_000 },
  { value: "1.5M", label: "1.5 Mbps (Web 480p/720p)", bps: 1_500_000 },
  { value: "2M", label: "2 Mbps (Standard)", bps: 2_000_000 },
  { value: "3M", label: "3 Mbps (HD 720p)", bps: 3_000_000 },
  { value: "5M", label: "5 Mbps (Full HD 1080p)", bps: 5_000_000 },
  { value: "8M", label: "8 Mbps (High Quality 1080p)", bps: 8_000_000 },
  { value: "12M", label: "12 Mbps (Ultra High)", bps: 12_000_000 },
];

export function getFFmpegPresetFlag(
  qualityPreset: VideoQualityPreset
): "ultrafast" | "veryfast" | "faster" {
  switch (qualityPreset) {
    case "fast":
      return "ultrafast";
    case "best":
      return "faster";
    case "balanced":
    default:
      return "veryfast";
  }
}

export function getDefaultQualityPresetForSize(
  fileSizeBytes: number
): { preset: VideoQualityPreset; autoFastApplied: boolean } {
  if (fileSizeBytes > LARGE_VIDEO_FAST_PRESET_THRESHOLD_BYTES) {
    return { preset: "fast", autoFastApplied: true };
  }
  return { preset: "balanced", autoFastApplied: false };
}

export function parseBitrateToBps(bitrate: string): number {
  const cleaned = bitrate.trim().toUpperCase();
  const match = cleaned.match(/^(\d+(?:\.\d+)?)\s*([KM])?$/);
  if (!match) return 2_000_000;
  const num = parseFloat(match[1]);
  if (!Number.isFinite(num) || num <= 0) return 2_000_000;
  const unit = match[2];
  if (unit === "M") return Math.round(num * 1_000_000);
  if (unit === "K") return Math.round(num * 1_000);
  return Math.round(num);
}

export function resolveOutputDimensions(
  resolution: VideoResolutionOption,
  sourceWidth?: number,
  sourceHeight?: number
): { width: number; height: number } {
  if (resolution === "1920:1080") return { width: 1920, height: 1080 };
  if (resolution === "1280:720") return { width: 1280, height: 720 };
  if (resolution === "854:480") return { width: 854, height: 480 };

  const w =
    sourceWidth && Number.isFinite(sourceWidth) && sourceWidth > 0
      ? Math.round(sourceWidth)
      : 1920;
  const h =
    sourceHeight && Number.isFinite(sourceHeight) && sourceHeight > 0
      ? Math.round(sourceHeight)
      : 1080;
  return { width: w, height: h };
}

/**
 * Resolution-aware CRF ceiling for Auto bitrate mode.
 * Defaults to -maxrate 5M -bufsize 10M for 1080p / standard videos.
 */
export function getAutoRateControlForResolution(
  resolution: VideoResolutionOption,
  sourceWidth?: number,
  sourceHeight?: number
): { maxrate: string; bufsize: string; estimatedBps: number } {
  const { height } = resolveOutputDimensions(
    resolution,
    sourceWidth,
    sourceHeight
  );

  if (height <= 480) {
    return { maxrate: "2M", bufsize: "4M", estimatedBps: 2_000_000 };
  }
  if (height <= 720) {
    return { maxrate: "3500k", bufsize: "7000k", estimatedBps: 3_500_000 };
  }
  if (height > 1440) {
    return { maxrate: "12M", bufsize: "24M", estimatedBps: 12_000_000 };
  }
  return { maxrate: "5M", bufsize: "10M", estimatedBps: 5_000_000 };
}

export function getEffectiveVideoBitrateBps(options: {
  bitrateMode: VideoBitrateMode;
  manualBitrate: string;
  resolution: VideoResolutionOption;
  sourceWidth?: number;
  sourceHeight?: number;
}): number {
  if (options.bitrateMode === "manual") {
    return parseBitrateToBps(options.manualBitrate);
  }
  return getAutoRateControlForResolution(
    options.resolution,
    options.sourceWidth,
    options.sourceHeight
  ).estimatedBps;
}

/**
 * Parses HH:MM:SS, MM:SS, or raw seconds into seconds. Returns null if empty/invalid.
 */
export function parseTimecodeToSeconds(input: string): number | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  if (/^\d+(?:\.\d+)?$/.test(trimmed)) {
    const val = parseFloat(trimmed);
    return Number.isFinite(val) && val >= 0 ? val : null;
  }
  const parts = trimmed.split(":").map((p) => Number(p));
  if (parts.some((n) => !Number.isFinite(n) || n < 0)) return null;
  if (parts.length === 2) {
    return parts[0] * 60 + parts[1];
  }
  if (parts.length === 3) {
    return parts[0] * 3600 + parts[1] * 60 + parts[2];
  }
  return null;
}

export function getEffectiveDurationSeconds(
  sourceDuration?: number,
  trimStart?: string,
  trimEnd?: string
): number | null {
  const startSec = trimStart ? parseTimecodeToSeconds(trimStart) : null;
  const endSec = trimEnd ? parseTimecodeToSeconds(trimEnd) : null;

  if (startSec !== null && endSec !== null && endSec > startSec) {
    return endSec - startSec;
  }
  if (sourceDuration && Number.isFinite(sourceDuration) && sourceDuration > 0) {
    const start = startSec ?? 0;
    const end = endSec !== null ? Math.min(endSec, sourceDuration) : sourceDuration;
    const diff = end - start;
    return diff > 0 ? diff : sourceDuration;
  }
  if (endSec !== null && endSec > 0) {
    return endSec;
  }
  return null;
}

/**
 * Estimates video output size in bytes:
 * Duration (seconds) * Bitrate (bits/sec) / 8
 */
export function estimateVideoSizeBytes(
  durationSeconds: number | null,
  bitrateBps: number
): number | null {
  if (
    durationSeconds === null ||
    !Number.isFinite(durationSeconds) ||
    durationSeconds <= 0 ||
    !Number.isFinite(bitrateBps) ||
    bitrateBps <= 0
  ) {
    return null;
  }
  return Math.round((durationSeconds * bitrateBps) / 8);
}

/**
 * Calculates bits per pixel: bitrate / (width * height * fps)
 */
export function calculateBitsPerPixel(
  bitrateBps: number,
  width: number,
  height: number,
  fps = DEFAULT_VIDEO_FPS
): number {
  if (
    !Number.isFinite(bitrateBps) ||
    bitrateBps <= 0 ||
    !Number.isFinite(width) ||
    width <= 0 ||
    !Number.isFinite(height) ||
    height <= 0 ||
    !Number.isFinite(fps) ||
    fps <= 0
  ) {
    return 0;
  }
  return bitrateBps / (width * height * fps);
}

export function isLowBitrateForResolution(
  bitrateBps: number,
  width: number,
  height: number,
  fps = DEFAULT_VIDEO_FPS
): boolean {
  const bpp = calculateBitsPerPixel(bitrateBps, width, height, fps);
  return bpp > 0 && bpp < LOW_BPP_THRESHOLD;
}

export function buildVideoFFmpegOutputArgs(options: {
  targetFormat: string;
  resolution: VideoResolutionOption;
  qualityPreset: VideoQualityPreset;
  bitrateMode: VideoBitrateMode;
  manualBitrate: string;
  sourceWidth?: number;
  sourceHeight?: number;
}): string[] {
  const args: string[] = [];

  if (options.resolution !== "original") {
    args.push("-vf", `scale=${options.resolution}`);
  }

  const isMp4High = options.targetFormat === "mp4";
  const isMp4Baseline = options.targetFormat === "mp4-baseline";
  const isMp4 = isMp4High || isMp4Baseline;
  const isMkv = options.targetFormat === "mkv";

  if (isMp4 || isMkv) {
    const presetFlag = getFFmpegPresetFlag(options.qualityPreset);
    const profileFlag = isMp4Baseline ? "baseline" : "high";

    args.push(
      "-c:v",
      "libx264",
      "-preset",
      presetFlag,
      "-profile:v",
      profileFlag,
      "-pix_fmt",
      "yuv420p"
    );

    if (options.bitrateMode === "auto") {
      const rateControl = getAutoRateControlForResolution(
        options.resolution,
        options.sourceWidth,
        options.sourceHeight
      );
      args.push(
        "-crf",
        String(DEFAULT_CRF),
        "-maxrate",
        rateControl.maxrate,
        "-bufsize",
        rateControl.bufsize
      );
    } else {
      args.push("-b:v", options.manualBitrate || "2M");
    }

    args.push("-c:a", "aac");

    if (isMp4) {
      args.push("-movflags", "+faststart");
    }
  } else {
    // WebM / AVI
    if (options.bitrateMode === "manual" && options.manualBitrate) {
      args.push("-b:v", options.manualBitrate);
    } else if (options.targetFormat === "webm") {
      const rateControl = getAutoRateControlForResolution(
        options.resolution,
        options.sourceWidth,
        options.sourceHeight
      );
      args.push("-crf", String(DEFAULT_CRF), "-b:v", rateControl.maxrate);
    }
  }

  return args;
}

export function getOutputFileExtension(targetFormat: string): string {
  if (targetFormat === "mp4-baseline") return "mp4";
  if (targetFormat === "m4a-copy") return "m4a";
  return targetFormat;
}

export function containsFFmpegAbortText(text: string): boolean {
  return /aborted\s*\(|runtimeerror|memory access out of bounds|out of memory|cannot enlarge memory|array buffer allocation failed|webassembly\.memory|\boom\b|unreachable/i.test(
    text
  );
}
