import { parseTimecodeToSeconds } from "./videoEncodingUtils";

export type Mp3QualityProfile = "speech" | "music";

export const LARGE_AUDIO_EXTRACT_SIZE_BYTES = 300 * 1024 * 1024; // 300 MB
export const LONG_VIDEO_DURATION_SECONDS = 15 * 60; // 15 minutes
export const MP3_CHUNK_DURATION_SECONDS = 5 * 60; // 5-minute chunks

export const LONG_AUDIO_GUARD_WARNING =
  "For long videos, convert a 5–10 minute segment (set Trim End) or use Fast Audio Copy (M4A).";

export const FORCE_TRIM_REQUIRED_ERROR =
  "For files over 300 MB, please set a valid Trim End time (e.g. 00:05:00 or 00:10:00) or switch to M4A (Audio Extract - Fast Copy).";

export interface Mp3ChunkSegment {
  index: number;
  startSec: number;
  durationSec: number;
}

export function isFastAudioCopyFormat(targetFormat: string): boolean {
  return targetFormat === "m4a-copy";
}

export function isReencodedAudioOutput(targetFormat: string): boolean {
  return ["mp3", "wav", "ogg", "m4a", "flac"].includes(targetFormat);
}

/**
 * Checks whether a user-supplied Trim End is a valid timestamp strictly after Trim Start.
 * Rejects empty strings, "End of file", invalid text, or end <= start.
 */
export function hasValidTrimEnd(trimStart: string, trimEnd: string): boolean {
  const cleanedEnd = trimEnd.trim();
  if (!cleanedEnd || /^end of file$/i.test(cleanedEnd)) {
    return false;
  }
  const endSec = parseTimecodeToSeconds(cleanedEnd);
  if (endSec === null || endSec <= 0) {
    return false;
  }
  const startSec = parseTimecodeToSeconds(trimStart.trim()) ?? 0;
  return endSec > startSec;
}

/**
 * Returns true if the video triggers the duration/size guard for MP3 / re-encoded audio:
 * file size > 300 MB OR duration > 15 minutes.
 */
export function requiresLongAudioGuard(params: {
  fileSizeBytes: number;
  durationSeconds?: number;
  targetFormat: string;
}): boolean {
  if (isFastAudioCopyFormat(params.targetFormat)) {
    return false;
  }
  if (!isReencodedAudioOutput(params.targetFormat)) {
    return false;
  }
  if (params.fileSizeBytes > LARGE_AUDIO_EXTRACT_SIZE_BYTES) {
    return true;
  }
  if (
    typeof params.durationSeconds === "number" &&
    Number.isFinite(params.durationSeconds) &&
    params.durationSeconds > LONG_VIDEO_DURATION_SECONDS
  ) {
    return true;
  }
  return false;
}

/**
 * Enforces a valid Trim End on large files (> 300 MB) for non-fast-copy conversions
 * (GIF already enforces a 15-second max duration, and M4A Fast Copy uses -c:a copy).
 */
export function isLargeFileMissingTrimEnd(params: {
  fileSizeBytes: number;
  durationSeconds?: number;
  targetFormat: string;
  trimStart: string;
  trimEnd: string;
}): boolean {
  if (
    isFastAudioCopyFormat(params.targetFormat) ||
    params.targetFormat === "gif"
  ) {
    return false;
  }

  const exceedsSizeLimit = params.fileSizeBytes > LARGE_AUDIO_EXTRACT_SIZE_BYTES;
  const exceedsAudioDurationLimit =
    isReencodedAudioOutput(params.targetFormat) &&
    typeof params.durationSeconds === "number" &&
    Number.isFinite(params.durationSeconds) &&
    params.durationSeconds > LONG_VIDEO_DURATION_SECONDS;

  if (!exceedsSizeLimit && !exceedsAudioDurationLimit) {
    return false;
  }

  return !hasValidTrimEnd(params.trimStart, params.trimEnd);
}

/**
 * Splits a [startSec, endSec] range into sequential chunks (default 5 minutes = 300s)
 * so FFmpeg WASM never decodes a massive PCM buffer into RAM at once.
 */
export function buildMp3ChunkPlan(
  startSeconds: number,
  endSeconds: number,
  chunkDurationSeconds = MP3_CHUNK_DURATION_SECONDS
): Mp3ChunkSegment[] {
  const safeStart = Math.max(0, Number.isFinite(startSeconds) ? startSeconds : 0);
  const safeEnd = Math.max(safeStart, Number.isFinite(endSeconds) ? endSeconds : safeStart);
  const chunkSize = Math.max(30, chunkDurationSeconds);

  if (safeEnd <= safeStart) {
    return [];
  }

  const segments: Mp3ChunkSegment[] = [];
  let cursor = safeStart;
  let index = 0;

  while (cursor < safeEnd) {
    const remaining = safeEnd - cursor;
    const durationSec = Math.min(chunkSize, remaining);
    segments.push({
      index,
      startSec: Number(cursor.toFixed(3)),
      durationSec: Number(durationSec.toFixed(3)),
    });
    cursor += durationSec;
    index++;
  }

  return segments;
}

/**
 * Builds low-memory FFmpeg arguments for a single MP3 chunk using fast input seeking (-ss / -t before -i).
 */
export function buildChunkedMp3FFmpegArgs(params: {
  inputPath: string;
  outputFileName: string;
  startSec: number;
  durationSec: number;
  profile: Mp3QualityProfile;
}): string[] {
  const args: string[] = [
    "-ss",
    String(params.startSec),
    "-t",
    String(params.durationSec),
    "-i",
    params.inputPath,
    "-vn",
    "-acodec",
    "libmp3lame",
  ];

  if (params.profile === "music") {
    args.push("-ac", "2", "-ar", "44100", "-b:a", "128k");
  } else {
    // Low-memory speech default: mono 16kHz 64kbps
    args.push("-ac", "1", "-ar", "16000", "-b:a", "64k");
  }

  args.push(params.outputFileName);
  return args;
}

/**
 * Builds near-zero-RAM FFmpeg arguments for M4A Fast Audio Copy (-vn -c:a copy).
 */
export function buildFastAudioCopyFFmpegArgs(params: {
  inputPath: string;
  outputFileName: string;
  trimStart?: string;
  trimEnd?: string;
}): string[] {
  const args: string[] = [];
  const start = params.trimStart?.trim();
  const end = params.trimEnd?.trim();

  if (start) {
    args.push("-ss", start);
  }
  args.push("-i", params.inputPath);
  if (end && !/^end of file$/i.test(end)) {
    args.push("-to", end);
  }

  args.push("-vn", "-c:a", "copy", "-movflags", "+faststart", params.outputFileName);
  return args;
}

export function shouldUseChunkedMp3(params: {
  targetFormat: string;
  fileSizeBytes: number;
  startSec: number;
  endSec: number | null;
  sourceDuration?: number;
}): boolean {
  if (params.targetFormat !== "mp3") return false;
  if (params.endSec === null || params.endSec <= params.startSec) return false;

  const span = params.endSec - params.startSec;
  return (
    params.fileSizeBytes > LARGE_AUDIO_EXTRACT_SIZE_BYTES ||
    span > MP3_CHUNK_DURATION_SECONDS ||
    (typeof params.sourceDuration === "number" &&
      params.sourceDuration > LONG_VIDEO_DURATION_SECONDS)
  );
}
