import { describe, it, expect } from "vitest";
import {
  getFFmpegPresetFlag,
  getDefaultQualityPresetForSize,
  getAutoRateControlForResolution,
  buildVideoFFmpegOutputArgs,
  estimateVideoSizeBytes,
  calculateBitsPerPixel,
  isLowBitrateForResolution,
  parseBitrateToBps,
  getOutputFileExtension,
  containsFFmpegAbortText,
  LARGE_VIDEO_FAST_PRESET_THRESHOLD_BYTES,
} from "./videoEncodingUtils";

describe("videoEncodingUtils", () => {
  it("maps quality presets to FFmpeg -preset flags", () => {
    expect(getFFmpegPresetFlag("fast")).toBe("ultrafast");
    expect(getFFmpegPresetFlag("balanced")).toBe("veryfast");
    expect(getFFmpegPresetFlag("best")).toBe("faster");
  });

  it("auto-selects Fast preset for files larger than 1 GB and Balanced otherwise", () => {
    expect(getDefaultQualityPresetForSize(500 * 1024 * 1024)).toEqual({
      preset: "balanced",
      autoFastApplied: false,
    });
    expect(
      getDefaultQualityPresetForSize(LARGE_VIDEO_FAST_PRESET_THRESHOLD_BYTES + 1)
    ).toEqual({
      preset: "fast",
      autoFastApplied: true,
    });
  });

  it("builds MP4 High profile args with CRF 24, maxrate/bufsize, yuv420p, and +faststart in Auto mode", () => {
    const args = buildVideoFFmpegOutputArgs({
      targetFormat: "mp4",
      resolution: "1920:1080",
      qualityPreset: "balanced",
      bitrateMode: "auto",
      manualBitrate: "2M",
    });

    expect(args).toEqual([
      "-vf",
      "scale=1920:1080",
      "-c:v",
      "libx264",
      "-preset",
      "veryfast",
      "-profile:v",
      "high",
      "-pix_fmt",
      "yuv420p",
      "-crf",
      "24",
      "-maxrate",
      "5M",
      "-bufsize",
      "10M",
      "-c:a",
      "aac",
      "-movflags",
      "+faststart",
    ]);
  });

  it("builds MP4 Baseline profile args with manual ABR -b:v, yuv420p, and +faststart", () => {
    const args = buildVideoFFmpegOutputArgs({
      targetFormat: "mp4-baseline",
      resolution: "1280:720",
      qualityPreset: "best",
      bitrateMode: "manual",
      manualBitrate: "3M",
    });

    expect(args).toContain("-profile:v");
    expect(args[args.indexOf("-profile:v") + 1]).toBe("baseline");
    expect(args[args.indexOf("-preset") + 1]).toBe("faster");
    expect(args).toContain("-pix_fmt");
    expect(args[args.indexOf("-pix_fmt") + 1]).toBe("yuv420p");
    expect(args).toContain("-movflags");
    expect(args[args.indexOf("-movflags") + 1]).toBe("+faststart");
    expect(args).toContain("-b:v");
    expect(args[args.indexOf("-b:v") + 1]).toBe("3M");
    expect(args).not.toContain("-crf");
    expect(getOutputFileExtension("mp4-baseline")).toBe("mp4");
  });

  it("scales Auto maxrate/bufsize by resolution", () => {
    expect(getAutoRateControlForResolution("854:480").maxrate).toBe("2M");
    expect(getAutoRateControlForResolution("1280:720").maxrate).toBe("3500k");
    expect(getAutoRateControlForResolution("1920:1080").maxrate).toBe("5M");
    expect(getAutoRateControlForResolution("1920:1080").bufsize).toBe("10M");
  });

  it("computes estimated size (Duration * Bitrate / 8) and BPP warning (< 0.05)", () => {
    // 60 seconds at 2 Mbps = 15,000,000 bytes
    expect(estimateVideoSizeBytes(60, parseBitrateToBps("2M"))).toBe(15_000_000);

    // 2 Mbps on 1080p @ 30fps -> BPP ~ 0.032 < 0.05 (warning!)
    const bpp1080At2M = calculateBitsPerPixel(2_000_000, 1920, 1080, 30);
    expect(bpp1080At2M).toBeCloseTo(0.03215, 4);
    expect(isLowBitrateForResolution(2_000_000, 1920, 1080, 30)).toBe(true);

    // 5 Mbps on 1080p @ 30fps -> BPP ~ 0.080 >= 0.05 (safe)
    expect(isLowBitrateForResolution(5_000_000, 1920, 1080, 30)).toBe(false);

    // 2 Mbps on 720p @ 30fps -> BPP ~ 0.072 >= 0.05 (safe)
    expect(isLowBitrateForResolution(2_000_000, 1280, 720, 30)).toBe(false);
  });

  it("detects Aborted() and WASM memory crash strings for log/error suppression", () => {
    expect(containsFFmpegAbortText("Aborted()")).toBe(true);
    expect(containsFFmpegAbortText("Aborted(OOM)")).toBe(true);
    expect(containsFFmpegAbortText("RuntimeError: memory access out of bounds")).toBe(true);
    expect(containsFFmpegAbortText("frame=  120 fps= 24 q=28.0")).toBe(false);
  });
});
