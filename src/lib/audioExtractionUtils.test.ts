import { describe, it, expect } from "vitest";
import {
  LARGE_AUDIO_EXTRACT_SIZE_BYTES,
  OVER_1GB_SIZE_BYTES,
  LONG_VIDEO_DURATION_SECONDS,
  hasValidTrimEnd,
  requiresLongAudioGuard,
  isLargeFileMissingTrimEnd,
  shouldDefaultToFastAudioCopy,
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
  formatFFmpegErrorDetails,
} from "./audioExtractionUtils";

describe("audioExtractionUtils", () => {
  it("validates Trim End timestamps strictly against Trim Start", () => {
    expect(hasValidTrimEnd("", "")).toBe(false);
    expect(hasValidTrimEnd("", "End of file")).toBe(false);
    expect(hasValidTrimEnd("00:05:00", "00:05:00")).toBe(false);
    expect(hasValidTrimEnd("00:05:00", "00:03:00")).toBe(false);
    expect(hasValidTrimEnd("", "00:08:00")).toBe(true);
    expect(hasValidTrimEnd("00:02:00", "00:10:00")).toBe(true);
  });

  it("defaults >1 GB video MP3 extractions to Fast Audio Copy (M4A)", () => {
    expect(
      shouldDefaultToFastAudioCopy({
        category: "video",
        fileSizeBytes: OVER_1GB_SIZE_BYTES + 1,
        targetFormat: "mp3",
      })
    ).toBe(true);

    expect(
      shouldDefaultToFastAudioCopy({
        category: "video",
        fileSizeBytes: 500 * 1024 * 1024,
        targetFormat: "mp3",
      })
    ).toBe(false);

    expect(
      shouldDefaultToFastAudioCopy({
        category: "video",
        fileSizeBytes: 3 * OVER_1GB_SIZE_BYTES,
        targetFormat: "gif",
      })
    ).toBe(false);
  });

  it("triggers long audio guard for >300MB or >15min MP3, but NOT for M4A Fast Copy", () => {
    expect(
      requiresLongAudioGuard({
        fileSizeBytes: Math.round(2.71 * 1024 * 1024 * 1024),
        durationSeconds: 3600,
        targetFormat: "mp3",
      })
    ).toBe(true);

    expect(
      requiresLongAudioGuard({
        fileSizeBytes: 100 * 1024 * 1024,
        durationSeconds: LONG_VIDEO_DURATION_SECONDS + 300,
        targetFormat: "mp3",
      })
    ).toBe(true);

    expect(
      requiresLongAudioGuard({
        fileSizeBytes: Math.round(2.71 * 1024 * 1024 * 1024),
        durationSeconds: 3600,
        targetFormat: "m4a-copy",
      })
    ).toBe(false);

    expect(
      requiresLongAudioGuard({
        fileSizeBytes: 50 * 1024 * 1024,
        durationSeconds: 180,
        targetFormat: "mp3",
      })
    ).toBe(false);
  });

  it("allows M4A Fast Copy and two-step chunked MP3 on >300MB/3GB files without forcing Trim End, while guarding raw video re-encodes", () => {
    const bigSize = LARGE_AUDIO_EXTRACT_SIZE_BYTES + 1024;

    // Two-step chunked MP3 is now allowed even without Trim End
    expect(
      isLargeFileMissingTrimEnd({
        fileSizeBytes: 3 * OVER_1GB_SIZE_BYTES,
        targetFormat: "mp3",
        trimStart: "",
        trimEnd: "",
      })
    ).toBe(false);

    // M4A Fast Copy is always allowed
    expect(
      isLargeFileMissingTrimEnd({
        fileSizeBytes: 3 * OVER_1GB_SIZE_BYTES,
        targetFormat: "m4a-copy",
        trimStart: "",
        trimEnd: "",
      })
    ).toBe(false);

    // Heavy full-video re-encode (>300MB) still requires Trim End
    expect(
      isLargeFileMissingTrimEnd({
        fileSizeBytes: bigSize,
        targetFormat: "mp4",
        trimStart: "",
        trimEnd: "",
      })
    ).toBe(true);

    expect(
      isLargeFileMissingTrimEnd({
        fileSizeBytes: bigSize,
        targetFormat: "mp4",
        trimStart: "00:00:00",
        trimEnd: "00:10:00",
      })
    ).toBe(false);
  });

  it("builds Step 1 extract args, Step 2 chunk args, and Step 3 FFmpeg concat args", () => {
    const step1 = buildAudioExtractStep1Args({
      inputPath: "/input/big.mp4",
      tempOutputPath: "/tmp/tmp.m4a",
    });
    expect(step1).toEqual([
      "-i",
      "/input/big.mp4",
      "-vn",
      "-c:a",
      "copy",
      "/tmp/tmp.m4a",
    ]);

    const chunks = buildMp3ChunkPlan(0, 750, 300);
    expect(chunks).toEqual([
      { index: 0, startSec: 0, durationSec: 300 },
      { index: 1, startSec: 300, durationSec: 300 },
      { index: 2, startSec: 600, durationSec: 150 },
    ]);

    const speechArgs = buildChunkedMp3FFmpegArgs({
      inputPath: "/audio_in/tmp.m4a",
      outputFileName: "/tmp/chunk_0.mp3",
      startSec: 300,
      durationSec: 300,
      profile: "speech",
    });
    expect(speechArgs).toEqual([
      "-ss",
      "300",
      "-t",
      "300",
      "-i",
      "/audio_in/tmp.m4a",
      "-vn",
      "-acodec",
      "libmp3lame",
      "-ac",
      "1",
      "-ar",
      "16000",
      "-b:a",
      "64k",
      "/tmp/chunk_0.mp3",
    ]);

    const list = buildConcatListContent("/chunks", ["chunk_0.mp3", "chunk_1.mp3"]);
    expect(list).toBe("file '/chunks/chunk_0.mp3'\nfile '/chunks/chunk_1.mp3'\n");

    const concatArgs = buildConcatMp3FFmpegArgs("/tmp/concat_list.txt", "/tmp/final.mp3");
    expect(concatArgs).toEqual([
      "-f",
      "concat",
      "-safe",
      "0",
      "-i",
      "/tmp/concat_list.txt",
      "-c",
      "copy",
      "/tmp/final.mp3",
    ]);
  });

  it("builds near-zero-RAM M4A Fast Copy (-vn -c:a copy) FFmpeg args", () => {
    const args = buildFastAudioCopyFFmpegArgs({
      inputPath: "/input/huge.mp4",
      outputFileName: "out.m4a",
    });
    expect(args).toEqual([
      "-i",
      "/input/huge.mp4",
      "-vn",
      "-c:a",
      "copy",
      "-movflags",
      "+faststart",
      "out.m4a",
    ]);
  });

  it("parses duration from FFmpeg logs and verifies MP3/M4A headers strictly", () => {
    expect(
      parseDurationFromFFmpegLogs([
        "Input #0, mov,mp4,m4a,3gp,3g2,mj2, from '/input/big.mp4':",
        "  Duration: 00:25:03.46, start: 0.000000, bitrate: 16925 kb/s",
      ])
    ).toBeCloseTo(1503.46, 2);

    // Empty / truncated fails verification
    expect(verifyMediaOutputBytes(new Uint8Array(0), "mp3").valid).toBe(false);

    // Valid ID3 MP3 passes
    const validMp3 = new Uint8Array(256);
    validMp3[0] = 0x49;
    validMp3[1] = 0x44;
    validMp3[2] = 0x33;
    expect(verifyMediaOutputBytes(validMp3, "mp3").valid).toBe(true);

    // Corrupt MP3 fails
    const badMp3 = new Uint8Array(256);
    expect(verifyMediaOutputBytes(badMp3, "mp3").valid).toBe(false);

    // Valid M4A ftyp passes
    const validM4a = new Uint8Array(256);
    validM4a.set([0x00, 0x00, 0x00, 0x20, 0x66, 0x74, 0x79, 0x70], 0);
    expect(verifyMediaOutputBytes(validM4a, "m4a-copy").valid).toBe(true);
  });

  it("does NOT falsely label generic Aborted() as OOM and formats last 50 FFmpeg log lines", () => {
    expect(isExplicitOomError("Aborted()", ["[stderr] Invalid data found"])).toBe(false);
    expect(
      isExplicitOomError("RuntimeError: memory access out of bounds", [])
    ).toBe(false);
    expect(
      isExplicitOomError("Cannot enlarge memory arrays", [])
    ).toBe(true);
    expect(
      isExplicitOomError("Exit code 1", ["[stderr] Out of memory"])
    ).toBe(true);

    const sixtyLogs = Array.from({ length: 60 }, (_, i) => `log line ${i + 1}`);
    const details = formatFFmpegErrorDetails({
      stage: "Step 1: Extract audio container",
      error: new Error("Invalid audio codec"),
      exitCode: 1,
      args: ["-i", "/input/big.mp4", "-vn", "-c:a", "copy", "/tmp/tmp.m4a"],
      logs: sixtyLogs,
    });
    expect(details).toContain("Stage: Step 1: Extract audio container");
    expect(details).toContain("FFmpeg Exit Code: 1");
    expect(details).toContain("Last 50 FFmpeg Log Lines");
    expect(details).toContain("log line 60");
    expect(details).not.toContain("log line 1\n");
  });

  it("enables chunked MP3 for >300MB or >5min trimmed audio ranges", () => {
    expect(
      shouldUseChunkedMp3({
        targetFormat: "mp3",
        fileSizeBytes: 500 * 1024 * 1024,
        startSec: 0,
        endSec: 600,
      })
    ).toBe(true);
    expect(
      shouldUseChunkedMp3({
        targetFormat: "mp3",
        fileSizeBytes: 20 * 1024 * 1024,
        startSec: 0,
        endSec: 120,
      })
    ).toBe(false);
  });
});
