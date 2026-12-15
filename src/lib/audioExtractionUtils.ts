import { parseTimecodeToSeconds } from "./videoEncodingUtils";

export type Mp3QualityProfile = "speech" | "music";

export const LARGE_AUDIO_EXTRACT_SIZE_BYTES = 300 * 1024 * 1024; // 300 MB
export const OVER_1GB_SIZE_BYTES = 1024 * 1024 * 1024; // 1 GB
export const LONG_VIDEO_DURATION_SECONDS = 15 * 60; // 15 minutes
export const MP3_CHUNK_DURATION_SECONDS = 5 * 60; // 5-minute chunks
export const MAX_FFMPEG_LOG_LINES = 50;

export const LONG_AUDIO_GUARD_WARNING =
  "For long videos, convert a 5–10 minute segment (set Trim End) or use Fast Audio Copy (M4A).";

export const OVER_1GB_M4A_RECOMMENDATION =
  "For files over 1 GB, Fast Audio Copy (M4A) is recommended. MP3 will be processed in chunks from extracted audio.";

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

export function isOver1GBFile(fileSizeBytes: number): boolean {
  return fileSizeBytes > OVER_1GB_SIZE_BYTES;
}

/**
 * For video files larger than 1 GB, defaults MP3 extraction targets to Fast Audio Copy (M4A)
 * while still allowing users to explicitly switch to chunked two-step MP3.
 */
export function shouldDefaultToFastAudioCopy(params: {
  category: string;
  fileSizeBytes: number;
  targetFormat: string;
}): boolean {
  return (
    params.category === "video" &&
    params.fileSizeBytes > OVER_1GB_SIZE_BYTES &&
    params.targetFormat === "mp3"
  );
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
 * Returns true if the video triggers the duration/size advisory for MP3 / re-encoded audio:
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
 * Enforces a valid Trim End on large files (> 300 MB) for heavy non-chunked formats.
 * M4A Fast Copy (-c:a copy), GIF (15s max), and MP3 (two-step chunked pipeline) are never blocked.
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
    params.targetFormat === "gif" ||
    params.targetFormat === "mp3"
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
 * Step 1 of two-step MP3 pipeline: extract audio container once via stream copy (-vn -c:a copy)
 * without decoding video frames or re-encoding audio.
 */
export function buildAudioExtractStep1Args(params: {
  inputPath: string;
  tempOutputPath: string;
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
  args.push("-vn", "-c:a", "copy", params.tempOutputPath);
  return args;
}

/**
 * Step 2 of two-step MP3 pipeline: encode a single small chunk from the extracted audio file
 * using libmp3lame with low-memory speech (default) or stereo music settings.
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
 * Builds the FFmpeg concat demuxer list file content for joining chunked MP3 files.
 */
export function buildConcatListContent(
  chunkMountDir: string,
  chunkFileNames: string[]
): string {
  const cleanDir = chunkMountDir.replace(/\/+$/, "");
  return (
    chunkFileNames
      .map((name) => {
        const escaped = `${cleanDir}/${name}`.replace(/'/g, "'\\''");
        return `file '${escaped}'`;
      })
      .join("\n") + "\n"
  );
}

/**
 * Step 3 of two-step MP3 pipeline: join MP3 chunks via FFmpeg concat demuxer (-c copy).
 */
export function buildConcatMp3FFmpegArgs(
  concatListPath: string,
  finalOutputPath: string
): string[] {
  return [
    "-f",
    "concat",
    "-safe",
    "0",
    "-i",
    concatListPath,
    "-c",
    "copy",
    finalOutputPath,
  ];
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
  if (params.endSec === null || params.endSec <= params.startSec) {
    return params.fileSizeBytes > LARGE_AUDIO_EXTRACT_SIZE_BYTES;
  }

  const span = params.endSec - params.startSec;
  return (
    params.fileSizeBytes > LARGE_AUDIO_EXTRACT_SIZE_BYTES ||
    span > MP3_CHUNK_DURATION_SECONDS ||
    (typeof params.sourceDuration === "number" &&
      params.sourceDuration > LONG_VIDEO_DURATION_SECONDS)
  );
}

/**
 * Parses FFmpeg's `Duration: HH:MM:SS.xx` log line into total seconds.
 */
export function parseDurationFromFFmpegLogs(logs: string[]): number | null {
  for (const line of logs) {
    const match = line.match(/Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)/);
    if (match) {
      const hrs = parseInt(match[1], 10);
      const mins = parseInt(match[2], 10);
      const secs = parseFloat(match[3]);
      const total = hrs * 3600 + mins * 60 + secs;
      if (Number.isFinite(total) && total > 0) {
        return total;
      }
    }
  }
  return null;
}

/**
 * Verifies that an output file read from FFmpeg is non-empty and starts with a valid
 * container/codec header before marking the conversion as 100% complete.
 */
export function verifyMediaOutputBytes(
  bytes: Uint8Array,
  format: string
): { valid: boolean; reason?: string } {
  if (!bytes || bytes.byteLength < 64) {
    return {
      valid: false,
      reason: `Output file is empty or truncated (${bytes ? bytes.byteLength : 0} bytes).`,
    };
  }

  const normalized = format.toLowerCase();

  if (normalized === "mp3") {
    const hasId3 =
      bytes[0] === 0x49 && bytes[1] === 0x44 && bytes[2] === 0x33; // "ID3"
    if (hasId3) return { valid: true };
    const limit = Math.min(bytes.byteLength - 1, 4096);
    for (let i = 0; i < limit; i++) {
      if (bytes[i] === 0xff && (bytes[i + 1] & 0xe0) === 0xe0) {
        return { valid: true };
      }
    }
    return {
      valid: false,
      reason: "Output MP3 failed header verification (missing ID3 tag or MPEG audio sync frame).",
    };
  }

  if (
    normalized === "m4a" ||
    normalized === "m4a-copy" ||
    normalized === "mp4" ||
    normalized === "mp4-baseline"
  ) {
    const hasFtyp =
      bytes.byteLength >= 8 &&
      bytes[4] === 0x66 &&
      bytes[5] === 0x74 &&
      bytes[6] === 0x79 &&
      bytes[7] === 0x70; // "ftyp"
    if (!hasFtyp) {
      return {
        valid: false,
        reason: `Output .${normalized.toUpperCase()} failed ISO BMFF header verification (missing 'ftyp' box).`,
      };
    }
    return { valid: true };
  }

  if (normalized === "wav") {
    const isRiffWave =
      bytes.byteLength >= 12 &&
      bytes[0] === 0x52 &&
      bytes[1] === 0x49 &&
      bytes[2] === 0x46 &&
      bytes[3] === 0x46 &&
      bytes[8] === 0x57 &&
      bytes[9] === 0x41 &&
      bytes[10] === 0x56 &&
      bytes[11] === 0x45;
    if (!isRiffWave) {
      return {
        valid: false,
        reason: "Output WAV failed header verification (missing RIFF/WAVE header).",
      };
    }
    return { valid: true };
  }

  if (normalized === "ogg") {
    const isOgg =
      bytes[0] === 0x4f &&
      bytes[1] === 0x67 &&
      bytes[2] === 0x67 &&
      bytes[3] === 0x53;
    return isOgg
      ? { valid: true }
      : { valid: false, reason: "Output OGG failed header verification (missing OggS header)." };
  }

  if (normalized === "flac") {
    const isFlac =
      bytes[0] === 0x66 &&
      bytes[1] === 0x4c &&
      bytes[2] === 0x61 &&
      bytes[3] === 0x43;
    return isFlac
      ? { valid: true }
      : { valid: false, reason: "Output FLAC failed header verification (missing fLaC header)." };
  }

  if (normalized === "gif") {
    const isGif =
      bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46;
    return isGif
      ? { valid: true }
      : { valid: false, reason: "Output GIF failed header verification (missing GIF8 header)." };
  }

  return { valid: true };
}

/**
 * Returns true ONLY when the error message or FFmpeg logs explicitly indicate an
 * out-of-memory condition — never blindly labeling generic Aborted() or codec errors as OOM.
 */
export function isExplicitOomError(errorText: string, logs: string[]): boolean {
  const oomPattern =
    /out of memory|cannot enlarge memory|array buffer allocation failed|webassembly\.memory|\benomem\b|\boom\b|memory allocation failed/i;
  if (oomPattern.test(errorText)) return true;
  return logs.some((line) => oomPattern.test(line));
}

/**
 * Extracts the most meaningful error line from the tail of FFmpeg logs for the concise banner summary.
 */
export function extractFFmpegErrorSummary(logs: string[]): string | null {
  const meaningful = [...logs]
    .reverse()
    .find(
      (line) =>
        /error|invalid|could not|failed|no such|permission|not supported|unrecognized|cannot|out of memory|enomem/i.test(
          line
        ) && !/^aborted\s*\(/i.test(line.trim())
    );
  return meaningful ? meaningful.trim() : null;
}

/**
 * Builds the full diagnostic details block shown when the user clicks "Show details".
 */
export function formatFFmpegErrorDetails(params: {
  stage: string;
  error: unknown;
  exitCode?: number;
  args?: string[];
  logs: string[];
}): string {
  const errObj = params.error instanceof Error ? params.error : null;
  const errName = errObj?.name || typeof params.error;
  const errMessage = errObj?.message || String(params.error ?? "Unknown error");
  const errStack = errObj?.stack || "(no JS stack trace available)";
  const tailLogs = params.logs.slice(-MAX_FFMPEG_LOG_LINES);

  const lines: string[] = [
    `Stage: ${params.stage}`,
    `Exception: ${errName}: ${errMessage}`,
  ];
  if (typeof params.exitCode === "number") {
    lines.push(`FFmpeg Exit Code: ${params.exitCode}`);
  }
  if (params.args && params.args.length > 0) {
    lines.push(`FFmpeg Args: ffmpeg ${params.args.join(" ")}`);
  }
  lines.push("", "--- Stack Trace ---", errStack);
  lines.push(
    "",
    `--- Last ${tailLogs.length} FFmpeg Log Lines ---`,
    tailLogs.length > 0 ? tailLogs.join("\n") : "(no FFmpeg log output captured)"
  );

  return lines.join("\n");
}
