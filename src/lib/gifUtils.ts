export const GIF_DEFAULTS = {
  width: 480,
  fps: 12,
  duration: 6,
  minWidth: 160,
  maxWidth: 1080,
  minFps: 5,
  maxFps: 30,
  minDuration: 1,
  maxDuration: 15,
} as const;

export const GIF_DURATION_WARNING_THRESHOLD = 10; // seconds
export const LARGE_FILE_CLEANUP_THRESHOLD_BYTES = 500 * 1024 * 1024; // 500 MB
export const WASM_SAFE_MEMORY_LIMIT_BYTES = 2 * 1024 * 1024 * 1024; // 2 GB

export const GIF_PRE_CONVERSION_WARNING =
  "GIFs are much larger than MP4. For clips over 10 seconds, trim the clip or export MP4/WebM instead.";

export const GIF_POST_CONVERSION_HINT =
  "Hint: The generated GIF is larger than the original video. An MP4 or WebM file would be much smaller and better quality.";

export const FFMPEG_RESTART_TOAST =
  "Engine restarted due to a processing error. Please try again.";

export const LARGE_FILE_ERROR_MSG =
  "File is too large for browser-based processing. For videos over 2GB, please use a desktop application.";

// Tuned bytes-per-pixel-frame multiplier for realistic LZW 256-color GIF size estimation:
// At 480px (480x360), 12 FPS, 6s -> ~2.1 MB; at 640px, 15 FPS, 6s -> ~4.7 MB.
const GIF_BYTES_PER_PIXEL_FRAME = 0.18;

export function clampGifWidth(value: number): number {
  if (!Number.isFinite(value)) return GIF_DEFAULTS.width;
  return Math.min(
    GIF_DEFAULTS.maxWidth,
    Math.max(GIF_DEFAULTS.minWidth, Math.round(value))
  );
}

export function clampGifFps(value: number): number {
  if (!Number.isFinite(value)) return GIF_DEFAULTS.fps;
  return Math.min(
    GIF_DEFAULTS.maxFps,
    Math.max(GIF_DEFAULTS.minFps, Math.round(value))
  );
}

export function clampGifDuration(value: number): number {
  if (!Number.isFinite(value)) return GIF_DEFAULTS.duration;
  return Math.min(
    GIF_DEFAULTS.maxDuration,
    Math.max(GIF_DEFAULTS.minDuration, Math.round(value))
  );
}

/**
 * Estimates animated GIF size in bytes based on:
 * (Width * (Width * 0.75) * FPS * Duration * multiplier)
 */
export function estimateGifSizeBytes(
  width: number,
  fps: number,
  duration: number
): number {
  const safeWidth = Math.max(0, Number.isFinite(width) ? width : 0);
  const safeFps = Math.max(0, Number.isFinite(fps) ? fps : 0);
  const safeDuration = Math.max(0, Number.isFinite(duration) ? duration : 0);

  const estimatedKB =
    (safeWidth * (safeWidth * 0.75) * safeFps * safeDuration * GIF_BYTES_PER_PIXEL_FRAME) /
    1024;
  return Math.round(estimatedKB * 1024);
}

export function formatEstimatedGifSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "~0 KB";
  const mb = bytes / (1024 * 1024);
  if (mb >= 1) {
    return `~${mb.toFixed(1)} MB`;
  }
  const kb = Math.max(1, Math.round(bytes / 1024));
  return `~${kb} KB`;
}

export function shouldShowGifPreWarning(
  duration: number,
  estimatedBytes: number,
  sourceFileSize?: number
): boolean {
  if (duration > GIF_DURATION_WARNING_THRESHOLD) {
    return true;
  }
  if (
    typeof sourceFileSize === "number" &&
    sourceFileSize > 0 &&
    estimatedBytes > sourceFileSize
  ) {
    return true;
  }
  return false;
}

export function shouldShowGifPostHint(
  outputSize: number | undefined,
  sourceFileSize: number
): boolean {
  return (
    typeof outputSize === "number" &&
    outputSize > 0 &&
    sourceFileSize > 0 &&
    outputSize > sourceFileSize
  );
}

/**
 * Detects genuine WebAssembly memory/abort errors (Aborted(), RuntimeError, OOM, etc.)
 * that should trigger an engine restart instead of surfacing raw technical text.
 * Intentionally avoids false positives on normal non-zero FFmpeg exit codes.
 */
export function isFFmpegCrashError(err: unknown): boolean {
  const rawMessage =
    err instanceof Error
      ? `${err.name}: ${err.message}`
      : typeof err === "string"
      ? err
      : String(err ?? "");

  if (!rawMessage || rawMessage.includes(LARGE_FILE_ERROR_MSG)) {
    return false;
  }

  return /aborted\s*\(|runtimeerror|memory access out of bounds|out of memory|cannot enlarge memory|array buffer allocation failed|webassembly\.memory|\boom\b|unreachable/i.test(
    rawMessage
  );
}
