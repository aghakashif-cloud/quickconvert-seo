import { describe, it, expect } from "vitest";
import {
  LARGE_AUDIO_EXTRACT_SIZE_BYTES,
  LONG_VIDEO_DURATION_SECONDS,
  hasValidTrimEnd,
  requiresLongAudioGuard,
  isLargeFileMissingTrimEnd,
  buildMp3ChunkPlan,
  buildChunkedMp3FFmpegArgs,
  buildFastAudioCopyFFmpegArgs,
  shouldUseChunkedMp3,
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

  it("triggers long audio guard for >300MB or >15min MP3, but NOT for M4A Fast Copy", () => {
    // 2.71 GB MP4 -> MP3 triggers guard
    expect(
      requiresLongAudioGuard({
        fileSizeBytes: Math.round(2.71 * 1024 * 1024 * 1024),
        durationSeconds: 3600,
        targetFormat: "mp3",
      })
    ).toBe(true);

    // 100 MB but 20 minutes -> MP3 triggers guard
    expect(
      requiresLongAudioGuard({
        fileSizeBytes: 100 * 1024 * 1024,
        durationSeconds: LONG_VIDEO_DURATION_SECONDS + 300,
        targetFormat: "mp3",
      })
    ).toBe(true);

    // 2.71 GB MP4 -> M4A Fast Copy does NOT trigger guard
    expect(
      requiresLongAudioGuard({
        fileSizeBytes: Math.round(2.71 * 1024 * 1024 * 1024),
        durationSeconds: 3600,
        targetFormat: "m4a-copy",
      })
    ).toBe(false);

    // Small 50MB 3-min video -> MP3 does NOT trigger guard
    expect(
      requiresLongAudioGuard({
        fileSizeBytes: 50 * 1024 * 1024,
        durationSeconds: 180,
        targetFormat: "mp3",
      })
    ).toBe(false);
  });

  it("blocks >300MB conversion without Trim End, but allows M4A Fast Copy & trimmed segments", () => {
    const bigSize = LARGE_AUDIO_EXTRACT_SIZE_BYTES + 1024;
    expect(
      isLargeFileMissingTrimEnd({
        fileSizeBytes: bigSize,
        targetFormat: "mp3",
        trimStart: "",
        trimEnd: "",
      })
    ).toBe(true);

    expect(
      isLargeFileMissingTrimEnd({
        fileSizeBytes: bigSize,
        targetFormat: "mp3",
        trimStart: "00:00:00",
        trimEnd: "00:10:00",
      })
    ).toBe(false);

    // M4A Fast Copy is always allowed on full 2.7GB+ files without Trim End
    expect(
      isLargeFileMissingTrimEnd({
        fileSizeBytes: Math.round(2.71 * 1024 * 1024 * 1024),
        targetFormat: "m4a-copy",
        trimStart: "",
        trimEnd: "",
      })
    ).toBe(false);
  });

  it("splits long MP3 ranges into sequential 5-minute chunks", () => {
    const chunks = buildMp3ChunkPlan(0, 750, 300); // 12m 30s -> 3 chunks (300, 300, 150)
    expect(chunks).toEqual([
      { index: 0, startSec: 0, durationSec: 300 },
      { index: 1, startSec: 300, durationSec: 300 },
      { index: 2, startSec: 600, durationSec: 150 },
    ]);
  });

  it("builds low-memory speech & stereo music chunked MP3 FFmpeg args", () => {
    const speechArgs = buildChunkedMp3FFmpegArgs({
      inputPath: "/input/video.mp4",
      outputFileName: "chunk_0.mp3",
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
      "/input/video.mp4",
      "-vn",
      "-acodec",
      "libmp3lame",
      "-ac",
      "1",
      "-ar",
      "16000",
      "-b:a",
      "64k",
      "chunk_0.mp3",
    ]);

    const musicArgs = buildChunkedMp3FFmpegArgs({
      inputPath: "/input/video.mp4",
      outputFileName: "chunk_0.mp3",
      startSec: 0,
      durationSec: 300,
      profile: "music",
    });
    expect(musicArgs).toContain("-ac");
    expect(musicArgs[musicArgs.indexOf("-ac") + 1]).toBe("2");
    expect(musicArgs[musicArgs.indexOf("-ar") + 1]).toBe("44100");
    expect(musicArgs[musicArgs.indexOf("-b:a") + 1]).toBe("128k");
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
