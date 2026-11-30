"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import Link from "next/link";
import BackButton from "@/components/BackButton";
import ToolSeoContent from "@/components/ToolSeoContent";
import { FFmpeg } from "@ffmpeg/ffmpeg";
import { toBlobURL } from "@ffmpeg/util";
import {
  Clapperboard,
  Upload,
  Play,
  Pause,
  Download,
  Loader2,
  Sparkles,
  ShieldCheck,
  AlertCircle,
  Trash2,
  ZoomIn,
  ZoomOut,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  MoveDiagonal,
  Clock,
  Ratio,
  Film,
  CheckCircle2,
  BookOpen,
} from "lucide-react";

type AnimationStyle =
  | "zoom-in"
  | "zoom-out"
  | "pan-left"
  | "pan-right"
  | "ken-burns"
  | "pan-up";

type AspectPresetId = "16:9" | "9:16" | "1:1";
type MotionCurve = "smooth" | "linear";

const ANIMATION_STYLES: {
  id: AnimationStyle;
  label: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    id: "zoom-in",
    label: "Zoom In",
    desc: "Cinematic slow push-in toward center",
    icon: ZoomIn,
  },
  {
    id: "zoom-out",
    label: "Zoom Out",
    desc: "Dramatic reveal pulling back out",
    icon: ZoomOut,
  },
  {
    id: "pan-left",
    label: "Pan Left",
    desc: "Smooth horizontal glide right to left",
    icon: ArrowLeft,
  },
  {
    id: "pan-right",
    label: "Pan Right",
    desc: "Smooth horizontal glide left to right",
    icon: ArrowRight,
  },
  {
    id: "ken-burns",
    label: "Ken Burns",
    desc: "Documentary zoom-in + subtle drift",
    icon: MoveDiagonal,
  },
  {
    id: "pan-up",
    label: "Pan Up",
    desc: "Vertical camera tilt from bottom to top",
    icon: ArrowUp,
  },
];

const ASPECT_PRESETS: {
  id: AspectPresetId;
  label: string;
  sublabel: string;
  width: number;
  height: number;
}[] = [
  {
    id: "16:9",
    label: "16:9 Landscape",
    sublabel: "YouTube B-Roll (1280×720)",
    width: 1280,
    height: 720,
  },
  {
    id: "9:16",
    label: "9:16 Vertical",
    sublabel: "Shorts / Reels (720×1280)",
    width: 720,
    height: 1280,
  },
  {
    id: "1:1",
    label: "1:1 Square",
    sublabel: "Social Feed (1080×1080)",
    width: 1080,
    height: 1080,
  },
];

const DURATION_OPTIONS = [3, 4, 5] as const;

function formatBytes(bytes?: number): string {
  if (!bytes || bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
}

function easeInOutSine(t: number): number {
  return -(Math.cos(Math.PI * t) - 1) / 2;
}

/**
 * Deterministic canvas renderer shared by both live preview and FFmpeg frame capture.
 * Uses cover-fit scaling with overscan so panning & zooming never reveal black borders.
 */
function drawAnimatedFrame(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  canvasW: number,
  canvasH: number,
  rawProgress: number,
  style: AnimationStyle,
  curve: MotionCurve
) {
  const clamped = Math.max(0, Math.min(1, rawProgress));
  const t = curve === "smooth" ? easeInOutSine(clamped) : clamped;

  const imgW = img.naturalWidth || img.width || 1;
  const imgH = img.naturalHeight || img.height || 1;

  // Base cover scale ensures the image fills the entire canvas with zero letterboxing
  const baseCoverScale = Math.max(canvasW / imgW, canvasH / imgH);

  let zoom = 1;
  let offsetXNorm = 0; // -1 (left edge) to +1 (right edge) within available overflow
  let offsetYNorm = 0; // -1 (top edge) to +1 (bottom edge) within available overflow

  switch (style) {
    case "zoom-in":
      zoom = 1.0 + 0.24 * t;
      break;
    case "zoom-out":
      zoom = 1.24 - 0.24 * t;
      break;
    case "pan-left":
      zoom = 1.22;
      offsetXNorm = 0.85 - 1.7 * t; // starts shifted right, glides left
      break;
    case "pan-right":
      zoom = 1.22;
      offsetXNorm = -0.85 + 1.7 * t; // starts shifted left, glides right
      break;
    case "ken-burns":
      zoom = 1.06 + 0.22 * t;
      offsetXNorm = -0.55 + 1.1 * t;
      offsetYNorm = 0.3 - 0.6 * t;
      break;
    case "pan-up":
      zoom = 1.24;
      offsetYNorm = 0.85 - 1.7 * t; // starts lower, tilts upward
      break;
  }

  const drawW = imgW * baseCoverScale * zoom;
  const drawH = imgH * baseCoverScale * zoom;

  const maxOverflowX = Math.max(0, (drawW - canvasW) / 2);
  const maxOverflowY = Math.max(0, (drawH - canvasH) / 2);

  const centerX = (canvasW - drawW) / 2 - offsetXNorm * maxOverflowX;
  const centerY = (canvasH - drawH) / 2 - offsetYNorm * maxOverflowY;

  ctx.fillStyle = "#000000";
  ctx.fillRect(0, 0, canvasW, canvasH);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, centerX, centerY, drawW, drawH);
}

function canvasToJpegUint8Array(
  canvas: HTMLCanvasElement,
  quality = 0.92
): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error("Failed to capture animation frame from canvas."));
          return;
        }
        blob
          .arrayBuffer()
          .then((buf) => resolve(new Uint8Array(buf)))
          .catch(reject);
      },
      "image/jpeg",
      quality
    );
  });
}

export default function ImageToVideoBRollPage() {
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imageDimensions, setImageDimensions] = useState<{
    w: number;
    h: number;
  } | null>(null);
  const [isDragActive, setIsDragActive] = useState<boolean>(false);

  // Animation Controls
  const [animationStyle, setAnimationStyle] =
    useState<AnimationStyle>("zoom-in");
  const [durationSec, setDurationSec] = useState<3 | 4 | 5>(4);
  const [aspectRatio, setAspectRatio] = useState<AspectPresetId>("16:9");
  const [fps, setFps] = useState<24 | 30>(30);
  const [motionCurve, setMotionCurve] = useState<MotionCurve>("smooth");

  // Live Canvas Preview State
  const [isPlayingPreview, setIsPlayingPreview] = useState<boolean>(true);
  const [previewProgress, setPreviewProgress] = useState<number>(0);

  // FFmpeg Rendering State
  const [renderStatus, setRenderStatus] = useState<
    "idle" | "rendering" | "done" | "error"
  >("idle");
  const [renderProgress, setRenderProgress] = useState<number>(0);
  const [renderMessage, setRenderMessage] = useState<string>(
    "Upload a photo, preview your B-Roll camera motion, and render to MP4 locally."
  );
  const [error, setError] = useState<string | null>(null);

  // Output Video State
  const [outputVideoUrl, setOutputVideoUrl] = useState<string | null>(null);
  const [outputVideoSize, setOutputVideoSize] = useState<number>(0);

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const loadedImageRef = useRef<HTMLImageElement | null>(null);
  const previewObjectUrlRef = useRef<string | null>(null);
  const ffmpegRef = useRef<FFmpeg | null>(null);
  const animStartRef = useRef<number>(0);

  const activePreset =
    ASPECT_PRESETS.find((p) => p.id === aspectRatio) || ASPECT_PRESETS[0];

  const releaseFFmpeg = useCallback(() => {
    if (ffmpegRef.current) {
      try {
        ffmpegRef.current.terminate();
      } catch {
        // ignore termination error
      }
      ffmpegRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      if (previewObjectUrlRef.current) {
        URL.revokeObjectURL(previewObjectUrlRef.current);
      }
      if (outputVideoUrl) {
        URL.revokeObjectURL(outputVideoUrl);
      }
      releaseFFmpeg();
    };
  }, [outputVideoUrl, releaseFFmpeg]);

  // Live requestAnimationFrame loop on the preview HTML5 <canvas>
  useEffect(() => {
    const canvas = previewCanvasRef.current;
    const img = loadedImageRef.current;
    if (!canvas || !img || !imageFile) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Keep preview canvas crisp while lightweight
    const scaleFactor = activePreset.width >= 1080 ? 0.65 : 0.75;
    const previewW = Math.round(activePreset.width * scaleFactor);
    const previewH = Math.round(activePreset.height * scaleFactor);
    if (canvas.width !== previewW) canvas.width = previewW;
    if (canvas.height !== previewH) canvas.height = previewH;

    if (!isPlayingPreview) {
      drawAnimatedFrame(
        ctx,
        img,
        previewW,
        previewH,
        previewProgress,
        animationStyle,
        motionCurve
      );
      return;
    }

    let rafId = 0;
    const durationMs = durationSec * 1000;
    animStartRef.current = performance.now() - previewProgress * durationMs;

    const tick = (now: number) => {
      const elapsed = (now - animStartRef.current) % durationMs;
      const progress = elapsed / durationMs;
      setPreviewProgress(progress);
      drawAnimatedFrame(
        ctx,
        img,
        previewW,
        previewH,
        progress,
        animationStyle,
        motionCurve
      );
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    imageFile,
    animationStyle,
    durationSec,
    activePreset.width,
    activePreset.height,
    motionCurve,
    isPlayingPreview,
  ]);

  const handleLoadImage = useCallback(
    (file: File | undefined) => {
      if (!file) return;
      const isImage =
        (file.type && file.type.startsWith("image/")) ||
        /\.(jpg|jpeg|png|webp|avif|bmp|gif)$/i.test(file.name);

      if (!isImage) {
        setError(
          "Please upload a valid image file (JPG, PNG, WebP, AVIF, or BMP)."
        );
        return;
      }

      const objectUrl = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        if (previewObjectUrlRef.current) {
          URL.revokeObjectURL(previewObjectUrlRef.current);
        }
        previewObjectUrlRef.current = objectUrl;
        loadedImageRef.current = img;

        if (outputVideoUrl) {
          URL.revokeObjectURL(outputVideoUrl);
          setOutputVideoUrl(null);
          setOutputVideoSize(0);
        }

        setImageFile(file);
        setImageDimensions({ w: img.naturalWidth, h: img.naturalHeight });
        setPreviewProgress(0);
        setIsPlayingPreview(true);
        setRenderStatus("idle");
        setRenderProgress(0);
        setError(null);
        setRenderMessage(
          "Live preview ready! Pick your animation style, duration, and click Render MP4 B-Roll."
        );
      };
      img.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        setError("Could not decode this image file. Please try another photo.");
      };
      img.src = objectUrl;
    },
    [outputVideoUrl]
  );

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleLoadImage(file);
    e.target.value = "";
  };

  const handleDragOver = (e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (renderStatus !== "rendering") setIsDragActive(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);
  };

  const handleDrop = (e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);
    if (renderStatus === "rendering") return;
    const dropped = e.dataTransfer.files?.[0];
    if (dropped) handleLoadImage(dropped);
  };

  const handleClearImage = () => {
    if (renderStatus === "rendering") return;
    if (previewObjectUrlRef.current) {
      URL.revokeObjectURL(previewObjectUrlRef.current);
      previewObjectUrlRef.current = null;
    }
    if (outputVideoUrl) {
      URL.revokeObjectURL(outputVideoUrl);
      setOutputVideoUrl(null);
    }
    loadedImageRef.current = null;
    setImageFile(null);
    setImageDimensions(null);
    setOutputVideoSize(0);
    setPreviewProgress(0);
    setRenderStatus("idle");
    setRenderProgress(0);
    setError(null);
    setRenderMessage(
      "Upload a photo, preview your B-Roll camera motion, and render to MP4 locally."
    );
  };

  const loadFreshFFmpeg = async (): Promise<FFmpeg> => {
    releaseFFmpeg();
    const ffmpeg = new FFmpeg();
    ffmpegRef.current = ffmpeg;

    // Self-hosted WASM (/ffmpeg/) first for 100% reliability, with jsDelivr & unpkg fallbacks
    const candidateBaseUrls = [
      `${window.location.origin}/ffmpeg`,
      "https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.6/dist/umd",
      "https://unpkg.com/@ffmpeg/core@0.12.6/dist/umd",
    ];

    let lastLoadErr: unknown = null;
    for (const baseURL of candidateBaseUrls) {
      try {
        const coreURL = await toBlobURL(
          `${baseURL}/ffmpeg-core.js`,
          "text/javascript"
        );
        const wasmURL = await toBlobURL(
          `${baseURL}/ffmpeg-core.wasm`,
          "application/wasm"
        );
        await ffmpeg.load({ coreURL, wasmURL });
        return ffmpeg;
      } catch (err) {
        lastLoadErr = err;
      }
    }

    throw new Error(
      `Could not load local FFmpeg WebAssembly engine (${
        lastLoadErr instanceof Error ? lastLoadErr.message : "network error"
      }). Please refresh and try again.`
    );
  };

  /**
   * Captures every animated HTML5 <canvas> frame and encodes them into an H.264 MP4 locally via @ffmpeg/ffmpeg.
   */
  const handleRenderMp4 = async () => {
    const img = loadedImageRef.current;
    if (!img || !imageFile || renderStatus === "rendering") return;

    setRenderStatus("rendering");
    setError(null);
    setRenderProgress(3);
    setRenderMessage("Loading local FFmpeg WebAssembly engine...");

    if (outputVideoUrl) {
      URL.revokeObjectURL(outputVideoUrl);
      setOutputVideoUrl(null);
      setOutputVideoSize(0);
    }

    const totalFrames = durationSec * fps;
    const writtenFrames: string[] = [];
    const outputFile = "broll_output.mp4";
    let ffmpeg: FFmpeg | null = null;

    try {
      ffmpeg = await loadFreshFFmpeg();

      // Create dedicated full-resolution offscreen canvas for crisp MP4 frames
      const exportCanvas = document.createElement("canvas");
      exportCanvas.width = activePreset.width;
      exportCanvas.height = activePreset.height;
      const exportCtx = exportCanvas.getContext("2d");
      if (!exportCtx) {
        throw new Error("Unable to initialize HTML5 Canvas 2D context.");
      }

      setRenderProgress(10);
      setRenderMessage(
        `Capturing ${totalFrames} animated canvas frames (${activePreset.width}×${activePreset.height} @ ${fps}fps)...`
      );

      for (let i = 0; i < totalFrames; i++) {
        const progress = totalFrames > 1 ? i / (totalFrames - 1) : 0;
        drawAnimatedFrame(
          exportCtx,
          img,
          activePreset.width,
          activePreset.height,
          progress,
          animationStyle,
          motionCurve
        );

        const frameBytes = await canvasToJpegUint8Array(exportCanvas, 0.92);
        const frameName = `frame_${String(i).padStart(4, "0")}.jpg`;
        await ffmpeg.writeFile(frameName, frameBytes);
        writtenFrames.push(frameName);

        if (i % 5 === 0 || i === totalFrames - 1) {
          const pct = Math.round(10 + ((i + 1) / totalFrames) * 58);
          setRenderProgress(pct);
          setRenderMessage(
            `Capturing animated canvas frame ${i + 1} of ${totalFrames}...`
          );
        }
      }

      setRenderProgress(72);
      setRenderMessage(
        `Encoding ${durationSec}s HD MP4 B-Roll video locally via FFmpeg WASM...`
      );

      ffmpeg.on("progress", ({ progress }) => {
        if (Number.isFinite(progress)) {
          const clamped = Math.max(0, Math.min(1, progress));
          setRenderProgress(Math.round(72 + clamped * 24));
        }
      });

      const exitCode = await ffmpeg.exec([
        "-framerate",
        String(fps),
        "-i",
        "frame_%04d.jpg",
        "-c:v",
        "libx264",
        "-preset",
        "ultrafast",
        "-crf",
        "20",
        "-pix_fmt",
        "yuv420p",
        "-movflags",
        "+faststart",
        outputFile,
      ]);

      if (exitCode !== 0) {
        throw new Error(
          `FFmpeg failed to encode the B-Roll MP4 (exit code ${exitCode}).`
        );
      }

      setRenderProgress(98);
      const data = await ffmpeg.readFile(outputFile);
      const bytes =
        data instanceof Uint8Array
          ? data
          : new TextEncoder().encode(String(data));

      const blob = new Blob([bytes.buffer as ArrayBuffer], {
        type: "video/mp4",
      });
      const url = URL.createObjectURL(blob);

      setOutputVideoUrl(url);
      setOutputVideoSize(blob.size);
      setRenderProgress(100);
      setRenderStatus("done");
      setRenderMessage(
        `Done! Rendered ${durationSec}s ${activePreset.id} (${activePreset.width}×${activePreset.height}) B-Roll MP4 locally.`
      );
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "An unexpected error occurred while rendering your B-Roll MP4."
      );
      setRenderStatus("error");
    } finally {
      if (ffmpeg) {
        for (const frameName of writtenFrames) {
          await ffmpeg.deleteFile(frameName).catch(() => {});
        }
        await ffmpeg.deleteFile(outputFile).catch(() => {});
      }
      releaseFFmpeg();
    }
  };

  const handleScrubPreview = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    setIsPlayingPreview(false);
    setPreviewProgress(val);
    const canvas = previewCanvasRef.current;
    const img = loadedImageRef.current;
    if (canvas && img) {
      const ctx = canvas.getContext("2d");
      if (ctx) {
        drawAnimatedFrame(
          ctx,
          img,
          canvas.width,
          canvas.height,
          val,
          animationStyle,
          motionCurve
        );
      }
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 py-10 px-4 sm:px-6">
      <div className="max-w-6xl mx-auto space-y-8">
        <BackButton />

        {/* Hero Header */}
        <div className="bg-gradient-to-br from-indigo-500/15 via-purple-500/10 to-cyan-500/10 border border-slate-800 rounded-2xl p-6 md:p-8 space-y-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-500/15 border border-indigo-500/30 text-indigo-300 text-xs font-bold">
              <Clapperboard className="w-3.5 h-3.5" />
              Video Tools • AI B-Roll Studio
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-semibold">
              <ShieldCheck className="w-3.5 h-3.5" />
              100% Client-Side Canvas + FFmpeg
            </span>
          </div>

          <h1 className="text-3xl md:text-4xl font-extrabold text-white tracking-tight">
            AI Image to Video (B-Roll)
          </h1>
          <p className="text-slate-300 text-sm md:text-base max-w-3xl leading-relaxed">
            Turn any static image into smooth, cinematic 3–5 second B-Roll video
            clips (Zoom In, Zoom Out, Pan Left, Pan Right, Ken Burns, or Pan
            Up). Preview the animation live on an HTML5 Canvas and export a
            crisp, watermark-free MP4 100% locally in your browser.
          </p>
        </div>

        {/* Main Workspace */}
        <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-6 space-y-6 shadow-xl shadow-black/25">
          {/* Native Hidden Image Uploader */}
          <input
            id="broll-image-upload"
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            disabled={renderStatus === "rendering"}
            className="sr-only"
          />

          {!imageFile ? (
            <label
              htmlFor="broll-image-upload"
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              className={`block border-2 border-dashed rounded-2xl p-12 text-center cursor-pointer transition ${
                isDragActive
                  ? "border-indigo-400 bg-indigo-500/10"
                  : "border-slate-700 hover:border-indigo-500/60 bg-slate-950/60"
              }`}
            >
              <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center">
                <Upload className="w-7 h-7 text-indigo-400" />
              </div>
              <h2 className="text-lg font-bold text-white mb-1.5">
                {isDragActive
                  ? "Drop your image here"
                  : "Upload an Image to Animate into B-Roll Video"}
              </h2>
              <p className="text-xs sm:text-sm text-slate-400 mb-5 max-w-md mx-auto">
                Supports JPG, PNG, WebP, AVIF, and BMP. High-resolution photos
                (1280px+) produce the sharpest Zoom &amp; Pan B-Roll.
              </p>
              <span className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs sm:text-sm font-bold transition shadow-lg shadow-indigo-600/25">
                <Upload className="w-4 h-4" />
                Choose Image File
              </span>
            </label>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left Column: Live HTML5 Canvas Preview */}
              <div className="lg:col-span-7 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <h2 className="text-sm font-bold text-white flex items-center gap-2">
                      <Film className="w-4 h-4 text-indigo-400" />
                      Live HTML5 Canvas Animation Preview
                    </h2>
                    <p className="text-[11px] text-slate-400 truncate mt-0.5">
                      {imageFile.name}
                      {imageDimensions
                        ? ` • ${imageDimensions.w}×${imageDimensions.h}px`
                        : ""}{" "}
                      • {formatBytes(imageFile.size)}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <label
                      htmlFor="broll-image-upload"
                      className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200 cursor-pointer transition"
                    >
                      Change Photo
                    </label>
                    <button
                      type="button"
                      onClick={handleClearImage}
                      disabled={renderStatus === "rendering"}
                      className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-500/20 hover:text-rose-300 border border-slate-700 text-slate-300 disabled:opacity-40 transition"
                      title="Remove image"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Canvas Stage */}
                <div className="rounded-2xl bg-black/90 border border-slate-800 p-3 flex items-center justify-center min-h-[300px] sm:min-h-[380px] overflow-hidden">
                  <canvas
                    ref={previewCanvasRef}
                    className="max-w-full max-h-[420px] rounded-xl shadow-2xl object-contain"
                  />
                </div>

                {/* Live Playback & Scrubber Bar */}
                <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-950/80 border border-slate-800">
                  <button
                    type="button"
                    onClick={() => setIsPlayingPreview((prev) => !prev)}
                    className="p-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white transition shrink-0"
                    aria-label={
                      isPlayingPreview ? "Pause preview" : "Play preview"
                    }
                  >
                    {isPlayingPreview ? (
                      <Pause className="w-4 h-4" />
                    ) : (
                      <Play className="w-4 h-4" />
                    )}
                  </button>

                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.01}
                    value={previewProgress}
                    onChange={handleScrubPreview}
                    aria-label="Preview timeline scrubber"
                    className="w-full accent-indigo-500 cursor-pointer"
                  />

                  <span className="text-xs font-mono text-slate-300 shrink-0 w-20 text-right">
                    {(previewProgress * durationSec).toFixed(1)}s /{" "}
                    {durationSec}.0s
                  </span>
                </div>
              </div>

              {/* Right Column: Animation & Export Controls */}
              <div className="lg:col-span-5 space-y-5">
                {/* Animation Style Selector */}
                <div className="p-4 rounded-xl bg-slate-950/75 border border-slate-800 space-y-3">
                  <label className="flex items-center gap-1.5 text-xs font-bold text-slate-200">
                    <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
                    Animation Style (B-Roll Motion)
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {ANIMATION_STYLES.map((style) => {
                      const Icon = style.icon;
                      const active = animationStyle === style.id;
                      return (
                        <button
                          key={style.id}
                          type="button"
                          onClick={() => {
                            setAnimationStyle(style.id);
                            setPreviewProgress(0);
                            setIsPlayingPreview(true);
                          }}
                          disabled={renderStatus === "rendering"}
                          className={`flex flex-col items-start gap-1 p-2.5 rounded-xl border text-left transition disabled:opacity-50 ${
                            active
                              ? "bg-indigo-600/20 border-indigo-500 text-white shadow-sm"
                              : "bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700"
                          }`}
                        >
                          <span className="flex items-center gap-1.5 text-xs font-bold">
                            <Icon
                              className={`w-3.5 h-3.5 ${
                                active ? "text-indigo-300" : "text-slate-400"
                              }`}
                            />
                            {style.label}
                          </span>
                          <span className="text-[10px] text-slate-400 leading-tight">
                            {style.desc}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Duration & Motion Smoothness */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-4 rounded-xl bg-slate-950/75 border border-slate-800 space-y-2.5">
                    <label className="flex items-center gap-1.5 text-xs font-bold text-slate-200">
                      <Clock className="w-3.5 h-3.5 text-indigo-400" />
                      Duration
                    </label>
                    <div className="grid grid-cols-3 gap-1.5">
                      {DURATION_OPTIONS.map((sec) => (
                        <button
                          key={sec}
                          type="button"
                          onClick={() => setDurationSec(sec)}
                          disabled={renderStatus === "rendering"}
                          className={`py-2 rounded-lg text-xs font-bold border transition ${
                            durationSec === sec
                              ? "bg-indigo-600/25 border-indigo-500 text-indigo-200"
                              : "bg-slate-900 border-slate-800 text-slate-400 hover:text-white"
                          }`}
                        >
                          {sec}s
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="p-4 rounded-xl bg-slate-950/75 border border-slate-800 space-y-2.5">
                    <label className="flex items-center gap-1.5 text-xs font-bold text-slate-200">
                      <Film className="w-3.5 h-3.5 text-indigo-400" />
                      FPS &amp; Easing
                    </label>
                    <div className="grid grid-cols-2 gap-1.5">
                      {([24, 30] as const).map((rate) => (
                        <button
                          key={rate}
                          type="button"
                          onClick={() => setFps(rate)}
                          disabled={renderStatus === "rendering"}
                          className={`py-2 rounded-lg text-xs font-bold border transition ${
                            fps === rate
                              ? "bg-indigo-600/25 border-indigo-500 text-indigo-200"
                              : "bg-slate-900 border-slate-800 text-slate-400 hover:text-white"
                          }`}
                        >
                          {rate}fps
                        </button>
                      ))}
                    </div>
                    <div className="grid grid-cols-2 gap-1.5 pt-1">
                      {(["smooth", "linear"] as const).map((curve) => (
                        <button
                          key={curve}
                          type="button"
                          onClick={() => setMotionCurve(curve)}
                          disabled={renderStatus === "rendering"}
                          className={`py-1.5 rounded-lg text-[11px] font-semibold border capitalize transition ${
                            motionCurve === curve
                              ? "bg-purple-600/25 border-purple-500 text-purple-200"
                              : "bg-slate-900 border-slate-800 text-slate-400 hover:text-white"
                          }`}
                        >
                          {curve}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Output Aspect Ratio */}
                <div className="p-4 rounded-xl bg-slate-950/75 border border-slate-800 space-y-2.5">
                  <label className="flex items-center gap-1.5 text-xs font-bold text-slate-200">
                    <Ratio className="w-3.5 h-3.5 text-indigo-400" />
                    Video Format / Aspect Ratio
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {ASPECT_PRESETS.map((preset) => {
                      const active = aspectRatio === preset.id;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => setAspectRatio(preset.id)}
                          disabled={renderStatus === "rendering"}
                          className={`p-2.5 rounded-xl border text-left transition ${
                            active
                              ? "bg-indigo-600/20 border-indigo-500 text-white"
                              : "bg-slate-900 border-slate-800 text-slate-400 hover:text-white"
                          }`}
                        >
                          <p className="text-xs font-extrabold">{preset.id}</p>
                          <p className="text-[10px] text-slate-400 mt-0.5 leading-tight">
                            {preset.width}×{preset.height}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Render MP4 Primary CTA */}
                <button
                  type="button"
                  onClick={handleRenderMp4}
                  disabled={renderStatus === "rendering"}
                  className="w-full py-3.5 px-6 rounded-xl bg-gradient-to-r from-indigo-600 via-purple-600 to-cyan-600 hover:from-indigo-500 hover:via-purple-500 hover:to-cyan-500 disabled:opacity-50 text-white font-bold text-sm md:text-base transition flex items-center justify-center gap-2.5 shadow-lg shadow-indigo-600/25"
                >
                  {renderStatus === "rendering" ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      Rendering MP4 ({renderProgress}%)...
                    </>
                  ) : (
                    <>
                      <Clapperboard className="w-5 h-5" />
                      Render {durationSec}s MP4 B-Roll
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

          {/* Render Progress Bar */}
          {(renderStatus === "rendering" || renderStatus === "done") && (
            <div className="p-4 rounded-xl bg-slate-950/90 border border-slate-800 space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-2 text-slate-300 font-medium">
                  {renderStatus === "done" ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  ) : (
                    <Loader2 className="w-4 h-4 text-indigo-400 animate-spin shrink-0" />
                  )}
                  {renderMessage}
                </span>
                <span className="font-mono font-bold text-indigo-300">
                  {renderProgress}%
                </span>
              </div>
              <div className="w-full h-2.5 bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-indigo-500 via-purple-500 to-emerald-400 transition-all duration-200"
                  style={{
                    width: `${Math.min(100, Math.max(4, renderProgress))}%`,
                  }}
                />
              </div>
            </div>
          )}

          {/* Error Alert */}
          {error && (
            <div className="flex items-start gap-3 p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-200 text-xs md:text-sm">
              <AlertCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-bold text-rose-300">Rendering Issue</p>
                <p>{error}</p>
              </div>
            </div>
          )}
        </div>

        {/* Rendered MP4 Output Preview & Download Card */}
        {outputVideoUrl && (
          <div className="bg-slate-900/80 border border-emerald-500/30 rounded-2xl p-6 space-y-5 shadow-xl shadow-emerald-950/20">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-bold">
                  <Sparkles className="w-3.5 h-3.5" />
                  MP4 B-Roll Ready
                </span>
                <h2 className="text-xl font-extrabold text-white">
                  Your Animated B-Roll Video
                </h2>
                <p className="text-xs text-slate-400">
                  {durationSec}s • {activePreset.width}×{activePreset.height} (
                  {activePreset.id}) • {fps}fps • {formatBytes(outputVideoSize)}
                </p>
              </div>

              <a
                href={outputVideoUrl}
                download={`broll-${animationStyle}-${durationSec}s-${(
                  imageFile?.name || "photo"
                ).replace(/\.[^.]+$/, "")}.mp4`}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm transition shadow-lg shadow-emerald-600/25"
              >
                <Download className="w-4 h-4" />
                Download MP4 Video
              </a>
            </div>

            <div className="rounded-xl overflow-hidden bg-black border border-slate-800">
              <video
                src={outputVideoUrl}
                controls
                loop
                autoPlay
                muted
                playsInline
                className="w-full max-h-[440px] mx-auto"
              />
            </div>
          </div>
        )}

        {/* Helpful Guide Banner */}
        <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <BookOpen className="w-5 h-5 text-cyan-400 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-bold text-white">
                How to Create AI B-Roll from Images for Free (No Watermarks)
              </p>
              <p className="text-xs text-slate-400 mt-0.5">
                Learn how to choose high-res images and layer smooth Ken Burns
                B-Roll clips in CapCut or Premiere Pro to boost retention.
              </p>
            </div>
          </div>
          <Link
            href="/blog/how-to-create-ai-b-roll-from-images-for-free-no-watermarks"
            className="shrink-0 px-4 py-2 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/30 text-cyan-300 text-xs font-bold transition flex items-center gap-1.5"
          >
            <Clock className="w-3.5 h-3.5" />
            Read B-Roll Guide
          </Link>
        </div>

        <ToolSeoContent
          toolName="AI Image to Video (B-Roll) Generator"
          aboutParagraphs={[
            "Turn any static image, product shot, thumbnail, or documentary photograph into a cinematic 3 to 5 second B-Roll MP4 clip directly inside your web browser. Instead of paying for cloud video generators or opening heavy desktop editors just to add subtle camera motion, our HTML5 Canvas + FFmpeg WebAssembly engine animates your photo with smooth Zoom In, Zoom Out, Pan Left, Pan Right, Ken Burns, or Pan Up presets.",
            "Every frame is rendered locally on your own device and encoded into a high-compatibility H.264 MP4 (16:9 YouTube, 9:16 Shorts/Reels, or 1:1 Square) with zero watermarks, zero sign-ups, and zero cloud uploads.",
          ]}
          howToSteps={[
            {
              title: "Upload Any Static Photo",
              detail:
                "Drop a JPG, PNG, WebP, or AVIF image into the workspace. Your photo stays 100% locally inside your browser memory.",
            },
            {
              title: "Pick Camera Motion, Duration & Format",
              detail:
                "Choose Zoom In, Zoom Out, Pan Left, Pan Right, Ken Burns, or Pan Up, set 3–5 seconds and 16:9, 9:16, or 1:1 aspect ratio, and preview the live HTML5 Canvas animation.",
            },
            {
              title: "Render & Download MP4 B-Roll",
              detail:
                "Click Render MP4 B-Roll—FFmpeg WebAssembly captures each animated canvas frame and encodes a crisp, watermark-free MP4 ready for YouTube, TikTok, or Reels.",
            },
          ]}
          highlights={[
            "100% client-side HTML5 Canvas animation + local FFmpeg WebAssembly H.264 MP4 encoding.",
            "Six cinematic B-Roll camera styles: Zoom In, Zoom Out, Pan Left, Pan Right, Ken Burns, and Pan Up.",
            "Export ready-to-edit 3s, 4s, or 5s clips in 16:9 Landscape, 9:16 Vertical Shorts/Reels, or 1:1 Square.",
            "Zero watermarks, zero account login, and zero image uploads to third-party servers.",
          ]}
        />
      </div>
    </div>
  );
}
