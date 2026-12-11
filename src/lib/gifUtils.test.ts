import { describe, it, expect } from "vitest";
import {
  GIF_DEFAULTS,
  estimateGifSizeBytes,
  formatEstimatedGifSize,
  clampGifDuration,
  clampGifFps,
  clampGifWidth,
  shouldShowGifPreWarning,
  shouldShowGifPostHint,
  isFFmpegCrashError,
  LARGE_FILE_ERROR_MSG,
} from "./gifUtils";

describe("gifUtils", () => {
  it("uses expected defaults (480px, 12 FPS, 6s, max 15s)", () => {
    expect(GIF_DEFAULTS.width).toBe(480);
    expect(GIF_DEFAULTS.fps).toBe(12);
    expect(GIF_DEFAULTS.duration).toBe(6);
    expect(GIF_DEFAULTS.maxDuration).toBe(15);
  });

  it("clamps duration strictly between 1 and 15 seconds", () => {
    expect(clampGifDuration(0)).toBe(1);
    expect(clampGifDuration(6)).toBe(6);
    expect(clampGifDuration(15)).toBe(15);
    expect(clampGifDuration(30)).toBe(15);
    expect(clampGifDuration(Number.NaN)).toBe(6);
  });

  it("clamps width and fps safely", () => {
    expect(clampGifWidth(100)).toBe(160);
    expect(clampGifWidth(480)).toBe(480);
    expect(clampGifWidth(4000)).toBe(1080);
    expect(clampGifFps(1)).toBe(5);
    expect(clampGifFps(12)).toBe(12);
    expect(clampGifFps(60)).toBe(30);
  });

  it("estimates realistic GIF sizes and formats them cleanly", () => {
    const defaultBytes = estimateGifSizeBytes(480, 12, 6);
    expect(defaultBytes).toBeGreaterThan(1_500_000);
    expect(defaultBytes).toBeLessThan(3_000_000);
    expect(formatEstimatedGifSize(defaultBytes)).toBe("~2.1 MB");

    const smallBytes = estimateGifSizeBytes(320, 8, 3);
    expect(formatEstimatedGifSize(smallBytes)).toMatch(/^~\d+ KB$/);
  });

  it("triggers pre-conversion warning when duration > 10s or estimate > source size", () => {
    const defaultEst = estimateGifSizeBytes(480, 12, 6); // ~2.1 MB
    // Short clip, source larger than estimate -> no warning
    expect(shouldShowGifPreWarning(6, defaultEst, 5 * 1024 * 1024)).toBe(false);
    // Duration > 10s (even <= 15s) -> warning
    expect(shouldShowGifPreWarning(11, defaultEst, 50 * 1024 * 1024)).toBe(true);
    expect(shouldShowGifPreWarning(15, defaultEst, 50 * 1024 * 1024)).toBe(true);
    // Duration <= 10s but estimated GIF larger than source MP4 -> warning
    expect(shouldShowGifPreWarning(6, defaultEst, 1 * 1024 * 1024)).toBe(true);
  });

  it("triggers post-conversion hint only when final GIF exceeds original video size", () => {
    expect(shouldShowGifPostHint(4_000_000, 2_000_000)).toBe(true);
    expect(shouldShowGifPostHint(1_500_000, 2_000_000)).toBe(false);
    expect(shouldShowGifPostHint(undefined, 2_000_000)).toBe(false);
  });

  it("detects true WASM memory/Aborted() crashes without false positives on normal exit codes", () => {
    expect(isFFmpegCrashError(new Error("Aborted()"))).toBe(true);
    expect(isFFmpegCrashError("RuntimeError: memory access out of bounds")).toBe(true);
    expect(isFFmpegCrashError(new Error("Cannot enlarge memory arrays"))).toBe(true);
    expect(isFFmpegCrashError(new Error("FFmpeg exited with code 1"))).toBe(false);
    expect(isFFmpegCrashError(new Error(LARGE_FILE_ERROR_MSG))).toBe(false);
    expect(isFFmpegCrashError(new Error("Unsupported file format."))).toBe(false);
  });
});
