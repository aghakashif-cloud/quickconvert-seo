"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import Link from "next/link";
import BackButton from "@/components/BackButton";
import ToolSeoContent from "@/components/ToolSeoContent";
import type { FFmpeg } from "@ffmpeg/ffmpeg";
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
  AlertTriangle,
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
  X,
  PlusCircle,
  Images,
  Shuffle,
} from "lucide-react";

type AnimationStyle =
  | "zoom-in"
  | "zoom-out"
  | "pan-left"
  | "pan-right"
  | "ken-burns"
  | "pan-up"
  | "auto-alternate";

type BaseMotionStyle = Exclude<AnimationStyle, "auto-alternate">;
type AspectPresetId = "16:9" | "9:16" | "1:1";
type MotionCurve = "smooth" | "linear";

interface UploadedImageItem {
  id: string;
  file: File;
  url: string;
  img: HTMLImageElement;
  width: number;
  height: number;
}

const ALTERNATE_SEQUENCE: BaseMotionStyle[] = [
  "zoom-in",
  "pan-left",
  "zoom-out",
  "pan-right",
  "ken-burns",
  "pan-up",
];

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
    desc: "Vertical camera tilt bottom to top",
    icon: ArrowUp,
  },
  {
    id: "auto-alternate",
    label: "Auto Alternate",
    desc: "Rotates Zoom & Pan across each image",
    icon: Shuffle,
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

const DURATION_OPTIONS = [2, 3, 4, 5] as const;
const CROSSFADE_SECONDS = 0.35;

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

function resolveSlideStyle(
  selected: AnimationStyle,
  slideIndex: number
): BaseMotionStyle {
  if (selected === "auto-alternate") {
    return ALTERNATE_SEQUENCE[slideIndex % ALTERNATE_SEQUENCE.length];
  }
  return selected;
}

/**
 * Draws a single image frame with cover-fit overscan so zooming & panning never expose black bars.
 */
function drawSingleImageLayer(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  canvasW: number,
  canvasH: number,
  rawProgress: number,
  style: BaseMotionStyle,
  curve: MotionCurve,
  alpha = 1
) {
  const clamped = Math.max(0, Math.min(1, rawProgress));
  const t = curve === "smooth" ? easeInOutSine(clamped) : clamped;

  const imgW = img.naturalWidth || img.width || 1;
  const imgH = img.naturalHeight || img.height || 1;
  const baseCoverScale = Math.max(canvasW / imgW, canvasH / imgH);

  let zoom = 1;
  let offsetXNorm = 0;
  let offsetYNorm = 0;

  switch (style) {
    case "zoom-in":
      zoom = 1.0 + 0.24 * t;
      break;
    case "zoom-out":
      zoom = 1.24 - 0.24 * t;
      break;
    case "pan-left":
      zoom = 1.22;
      offsetXNorm = 0.85 - 1.7 * t;
      break;
    case "pan-right":
      zoom = 1.22;
      offsetXNorm = -0.85 + 1.7 * t;
      break;
    case "ken-burns":
      zoom = 1.06 + 0.22 * t;
      offsetXNorm = -0.55 + 1.1 * t;
      offsetYNorm = 0.3 - 0.6 * t;
      break;
    case "pan-up":
      zoom = 1.24;
      offsetYNorm = 0.85 - 1.7 * t;
      break;
  }

  const drawW = imgW * baseCoverScale * zoom;
  const drawH = imgH * baseCoverScale * zoom;

  const maxOverflowX = Math.max(0, (drawW - canvasW) / 2);
  const maxOverflowY = Math.max(0, (drawH - canvasH) / 2);

  const centerX = (canvasW - drawW) / 2 - offsetXNorm * maxOverflowX;
  const centerY = (canvasH - drawH) / 2 - offsetYNorm * maxOverflowY;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, centerX, centerY, drawW, drawH);
  ctx.restore();
}

/**
 * Deterministic multi-image slideshow renderer shared by both live preview and FFmpeg frame export.
 * Supports smooth crossfade blending between consecutive slides when enabled.
 */
function drawSlideshowFrame(
  ctx: CanvasRenderingContext2D,
  items: UploadedImageItem[],
  canvasW: number,
  canvasH: number,
  globalProgress: number,
  durationPerImageSec: number,
  style: AnimationStyle,
  curve: MotionCurve,
  enableCrossfade: boolean
) {
  if (items.length === 0) return;

  ctx.fillStyle = "#000000";
  ctx.fillRect(0, 0, canvasW, canvasH);

  const totalSec = items.length * durationPerImageSec;
  const clampedGlobal = Math.max(0, Math.min(0.999999, globalProgress));
  const currentTimeSec = clampedGlobal * totalSec;
  const slideIdx = Math.min(
    items.length - 1,
    Math.floor(currentTimeSec / durationPerImageSec)
  );
  const localTimeSec = currentTimeSec - slideIdx * durationPerImageSec;
  const localProgress = Math.max(
    0,
    Math.min(1, localTimeSec / durationPerImageSec)
  );

  const currentSlide = items[slideIdx];
  const currentStyle = resolveSlideStyle(style, slideIdx);

  drawSingleImageLayer(
    ctx,
    currentSlide.img,
    canvasW,
    canvasH,
    localProgress,
    currentStyle,
    curve,
    1
  );

  // Smooth crossfade into the next image during the final CROSSFADE_SECONDS of each slide
  if (
    enableCrossfade &&
    items.length > 1 &&
    slideIdx < items.length - 1 &&
    durationPerImageSec >= 1.5
  ) {
    const fadeStart = durationPerImageSec - CROSSFADE_SECONDS;
    if (localTimeSec >= fadeStart) {
      const fadeAlpha = Math.max(
        0,
        Math.min(1, (localTimeSec - fadeStart) / CROSSFADE_SECONDS)
      );
      const nextSlide = items[slideIdx + 1];
      const nextStyle = resolveSlideStyle(style, slideIdx + 1);
      drawSingleImageLayer(
        ctx,
        nextSlide.img,
        canvasW,
        canvasH,
        0,
        nextStyle,
        curve,
        fadeAlpha
      );
    }
  }
}

function canvasToJpegUint8Array(
  canvas: HTMLCanvasElement,
  quality = 0.9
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

function loadImageFile(file: File): Promise<UploadedImageItem> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      resolve({
        id: `${file.name}-${file.size}-${file.lastModified}-${Math.random()
          .toString(36)
          .slice(2, 8)}`,
        file,
        url,
        img,
        width: img.naturalWidth,
        height: img.naturalHeight,
      });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error(`Could not decode image: ${file.name}`));
    };
    img.src = url;
  });
}

export default function ImageToVideoBRollPage() {
  const [images, setImages] = useState<UploadedImageItem[]>([]);
  const [isDragActive, setIsDragActive] = useState<boolean>(false);

  // Animation Controls
  const [animationStyle, setAnimationStyle] =
    useState<AnimationStyle>("zoom-in");
  const [durationPerImage, setDurationPerImage] = useState<2 | 3 | 4 | 5>(3);
  const [aspectRatio, setAspectRatio] = useState<AspectPresetId>("16:9");
  const [fps, setFps] = useState<24 | 30>(24);
  const [motionCurve, setMotionCurve] = useState<MotionCurve>("smooth");
  const [enableCrossfade, setEnableCrossfade] = useState<boolean>(true);

  // Live Canvas Preview State
  const [isPlayingPreview, setIsPlayingPreview] = useState<boolean>(true);
  const [previewProgress, setPreviewProgress] = useState<number>(0);

  // FFmpeg Rendering State
  const [renderStatus, setRenderStatus] = useState<
    "idle" | "rendering" | "done" | "error"
  >("idle");
  const [renderProgress, setRenderProgress] = useState<number>(0);
  const [renderMessage, setRenderMessage] = useState<string>(
    "Upload one or multiple photos, preview your continuous B-Roll animation, and render to MP4 locally."
  );
  const [error, setError] = useState<string | null>(null);

  // Output Video State
  const [outputVideoUrl, setOutputVideoUrl] = useState<string | null>(null);
  const [outputVideoSize, setOutputVideoSize] = useState<number>(0);

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const imagesRef = useRef<UploadedImageItem[]>([]);
  const ffmpegRef = useRef<FFmpeg | null>(null);
  const animStartRef = useRef<number>(0);

  imagesRef.current = images;

  const activePreset =
    ASPECT_PRESETS.find((p) => p.id === aspectRatio) || ASPECT_PRESETS[0];
  const totalDurationSec = images.length * durationPerImage;

  const currentPreviewSlideIndex =
    images.length > 0
      ? Math.min(images.length - 1, Math.floor(previewProgress * images.length))
      : 0;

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
      imagesRef.current.forEach((item) => URL.revokeObjectURL(item.url));
      releaseFFmpeg();
    };
  }, [releaseFFmpeg]);

  useEffect(() => {
    return () => {
      if (outputVideoUrl) URL.revokeObjectURL(outputVideoUrl);
    };
  }, [outputVideoUrl]);

  // Live requestAnimationFrame loop on the preview HTML5 <canvas> across ALL images
  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas || images.length === 0) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const scaleFactor = activePreset.width >= 1080 ? 0.6 : 0.72;
    const previewW = Math.round(activePreset.width * scaleFactor);
    const previewH = Math.round(activePreset.height * scaleFactor);
    if (canvas.width !== previewW) canvas.width = previewW;
    if (canvas.height !== previewH) canvas.height = previewH;

    if (!isPlayingPreview) {
      drawSlideshowFrame(
        ctx,
        images,
        previewW,
        previewH,
        previewProgress,
        durationPerImage,
        animationStyle,
        motionCurve,
        enableCrossfade
      );
      return;
    }

    let rafId = 0;
    const totalDurationMs = Math.max(1000, totalDurationSec * 1000);
    animStartRef.current = performance.now() - previewProgress * totalDurationMs;

    const tick = (now: number) => {
      const elapsed = (now - animStartRef.current) % totalDurationMs;
      const progress = elapsed / totalDurationMs;
      setPreviewProgress(progress);
      drawSlideshowFrame(
        ctx,
        images,
        previewW,
        previewH,
        progress,
        durationPerImage,
        animationStyle,
        motionCurve,
        enableCrossfade
      );
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    images,
    animationStyle,
    durationPerImage,
    totalDurationSec,
    activePreset.width,
    activePreset.height,
    motionCurve,
    enableCrossfade,
    isPlayingPreview,
  ]);

  const handleLoadImages = useCallback(
    async (incomingFiles: File[]) => {
      if (incomingFiles.length === 0) return;

      const validFiles = incomingFiles.filter(
        (file) =>
          (file.type && file.type.startsWith("image/")) ||
          /\.(jpg|jpeg|png|webp|avif|bmp|gif)$/i.test(file.name)
      );

      if (validFiles.length === 0) {
        setError(
          "Please select valid image files (JPG, PNG, WebP, AVIF, or BMP)."
        );
        return;
      }

      setError(null);
      const settled = await Promise.allSettled(
        validFiles.map((file) => loadImageFile(file))
      );

      const loadedItems: UploadedImageItem[] = [];
      let failedCount = 0;
      for (const result of settled) {
        if (result.status === "fulfilled") {
          loadedItems.push(result.value);
        } else {
          failedCount += 1;
        }
      }

      if (loadedItems.length === 0) {
        setError("Could not decode the selected images. Please try JPG or PNG.");
        return;
      }

      if (outputVideoUrl) {
        URL.revokeObjectURL(outputVideoUrl);
        setOutputVideoUrl(null);
        setOutputVideoSize(0);
      }

      setImages((prev) => [...prev, ...loadedItems]);
      setRenderStatus("idle");
      setRenderProgress(0);
      setIsPlayingPreview(true);
      if (failedCount > 0) {
        setError(
          `Loaded ${loadedItems.length} image(s), skipped ${failedCount} unreadable file(s).`
        );
      }
      setRenderMessage(
        `Added ${loadedItems.length} photo${
          loadedItems.length === 1 ? "" : "s"
        }. Arrange your slideshow order and click Render MP4 B-Roll.`
      );
    },
    [outputVideoUrl]
  );

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(e.target.files || []);
    if (selectedFiles.length > 0) {
      void handleLoadImages(selectedFiles);
    }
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
    const droppedFiles = Array.from(e.dataTransfer.files || []);
    if (droppedFiles.length > 0) {
      void handleLoadImages(droppedFiles);
    }
  };

  const handleRemoveImage = (idToRemove: string) => {
    if (renderStatus === "rendering") return;
    setImages((prev) => {
      const target = prev.find((item) => item.id === idToRemove);
      if (target) URL.revokeObjectURL(target.url);
      return prev.filter((item) => item.id !== idToRemove);
    });
    if (outputVideoUrl) {
      URL.revokeObjectURL(outputVideoUrl);
      setOutputVideoUrl(null);
      setOutputVideoSize(0);
    }
    setPreviewProgress(0);
    setRenderStatus("idle");
  };

  const handleMoveImage = (index: number, direction: -1 | 1) => {
    if (renderStatus === "rendering") return;
    const target = index + direction;
    setImages((prev) => {
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const temp = copy[index];
      copy[index] = copy[target];
      copy[target] = temp;
      return copy;
    });
    if (outputVideoUrl) {
      URL.revokeObjectURL(outputVideoUrl);
      setOutputVideoUrl(null);
      setOutputVideoSize(0);
    }
  };

  const handleClearAll = () => {
    if (renderStatus === "rendering") return;
    images.forEach((item) => URL.revokeObjectURL(item.url));
    if (outputVideoUrl) {
      URL.revokeObjectURL(outputVideoUrl);
      setOutputVideoUrl(null);
    }
    setImages([]);
    setOutputVideoSize(0);
    setPreviewProgress(0);
    setRenderStatus("idle");
    setRenderProgress(0);
    setError(null);
    setRenderMessage(
      "Upload one or multiple photos, preview your continuous B-Roll animation, and render to MP4 locally."
    );
  };

  const loadFreshFFmpeg = async (): Promise<FFmpeg> => {
    releaseFFmpeg();
    const [{ FFmpeg: FFmpegClass }, { toBlobURL }] = await Promise.all([
      import("@ffmpeg/ffmpeg"),
      import("@ffmpeg/util"),
    ]);
    const ffmpeg = new FFmpegClass();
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
   * Captures ALL frames sequentially across ALL uploaded images on an offscreen HTML5 <canvas>,
   * then encodes them into one continuous H.264 MP4 slideshow via @ffmpeg/ffmpeg.
   */
  const handleRenderMp4 = async () => {
    if (images.length === 0 || renderStatus === "rendering") return;

    setRenderStatus("rendering");
    setError(null);
    setRenderProgress(2);
    setRenderMessage("Loading local FFmpeg WebAssembly engine...");

    if (outputVideoUrl) {
      URL.revokeObjectURL(outputVideoUrl);
      setOutputVideoUrl(null);
      setOutputVideoSize(0);
    }

    const framesPerImage = durationPerImage * fps;
    const totalFrames = images.length * framesPerImage;
    const writtenFrames: string[] = [];
    const outputFile = "broll_slideshow_output.mp4";
    let ffmpeg: FFmpeg | null = null;

    try {
      ffmpeg = await loadFreshFFmpeg();

      const exportCanvas = document.createElement("canvas");
      exportCanvas.width = activePreset.width;
      exportCanvas.height = activePreset.height;
      const exportCtx = exportCanvas.getContext("2d");
      if (!exportCtx) {
        throw new Error("Unable to initialize HTML5 Canvas 2D context.");
      }

      setRenderProgress(8);
      setRenderMessage(
        `Capturing ${totalFrames} sequential frames across ${images.length} image${
          images.length === 1 ? "" : "s"
        } (${activePreset.width}×${activePreset.height} @ ${fps}fps)...`
      );

      for (let i = 0; i < totalFrames; i++) {
        const globalProgress = totalFrames > 1 ? i / totalFrames : 0;
        drawSlideshowFrame(
          exportCtx,
          images,
          activePreset.width,
          activePreset.height,
          globalProgress,
          durationPerImage,
          animationStyle,
          motionCurve,
          enableCrossfade
        );

        const frameBytes = await canvasToJpegUint8Array(exportCanvas, 0.88);
        const frameName = `frame_${String(i).padStart(5, "0")}.jpg`;
        await ffmpeg.writeFile(frameName, frameBytes);
        writtenFrames.push(frameName);

        if (i % 6 === 0 || i === totalFrames - 1) {
          const slideNum = Math.min(
            images.length,
            Math.floor(i / framesPerImage) + 1
          );
          const pct = Math.round(8 + ((i + 1) / totalFrames) * 60);
          setRenderProgress(pct);
          setRenderMessage(
            `Animating Image ${slideNum}/${images.length} — Frame ${
              i + 1
            }/${totalFrames}...`
          );
        }
      }

      setRenderProgress(70);
      setRenderMessage(
        `Encoding continuous ${totalDurationSec}s MP4 B-Roll video via FFmpeg WASM...`
      );

      ffmpeg.on("progress", ({ progress }) => {
        if (Number.isFinite(progress)) {
          const clamped = Math.max(0, Math.min(1, progress));
          setRenderProgress(Math.round(70 + clamped * 26));
        }
      });

      const exitCode = await ffmpeg.exec([
        "-framerate",
        String(fps),
        "-i",
        "frame_%05d.jpg",
        "-c:v",
        "libx264",
        "-preset",
        "ultrafast",
        "-crf",
        "21",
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
        `Done! Rendered continuous ${totalDurationSec}s B-Roll MP4 from ${images.length} image${
          images.length === 1 ? "" : "s"
        } (${activePreset.width}×${activePreset.height}) locally.`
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
    if (canvas && images.length > 0) {
      const ctx = canvas.getContext("2d");
      if (ctx) {
        drawSlideshowFrame(
          ctx,
          images,
          canvas.width,
          canvas.height,
          val,
          durationPerImage,
          animationStyle,
          motionCurve,
          enableCrossfade
        );
      }
    }
  };

  const jumpToSlide = (index: number) => {
    if (images.length === 0) return;
    const progress = index / images.length;
    setPreviewProgress(progress);
    const canvas = previewCanvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext("2d");
      if (ctx) {
        drawSlideshowFrame(
          ctx,
          images,
          canvas.width,
          canvas.height,
          progress,
          durationPerImage,
          animationStyle,
          motionCurve,
          enableCrossfade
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
              Video Tools • Multi-Image B-Roll Studio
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
            Upload one or multiple photos to create a single continuous
            cinematic B-Roll slideshow MP4 (Zoom In, Zoom Out, Pan Left, Pan
            Right, Ken Burns, or Auto Alternate). Preview the entire sequence
            live on an HTML5 Canvas and export watermark-free 100% locally.
          </p>
        </div>

        {/* Performance Warning Banner */}
        <div className="flex items-start gap-3.5 p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs md:text-sm leading-relaxed">
          <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <p>
            <strong className="text-amber-100">Note: </strong>
            Adding many high-resolution images may slow down your browser. For
            best performance, use 5-10 images at a time.
          </p>
        </div>

        {/* Main Workspace */}
        <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-6 space-y-6 shadow-xl shadow-black/25">
          {/* Native Multi-File Image Uploader */}
          <input
            id="broll-image-upload"
            type="file" aria-label="Upload images for B-roll video"
            multiple
            accept="image/*"
            onChange={handleFileChange}
            disabled={renderStatus === "rendering"}
            className="sr-only"
          />

          <label
            htmlFor="broll-image-upload"
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={`block border-2 border-dashed rounded-2xl ${
              images.length > 0 ? "p-6" : "p-12"
            } text-center cursor-pointer transition ${
              isDragActive
                ? "border-indigo-400 bg-indigo-500/10"
                : "border-slate-700 hover:border-indigo-500/60 bg-slate-950/60"
            }`}
          >
            <div className="w-12 h-12 mx-auto mb-3 rounded-2xl bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center">
              <Upload className="w-6 h-6 text-indigo-400" />
            </div>
            <h2 className="text-base md:text-lg font-bold text-white mb-1">
              {isDragActive
                ? "Drop all your images here"
                : images.length > 0
                ? "Drag & Drop or Click to Add More B-Roll Images"
                : "Upload One or Multiple Images to Create a B-Roll Video"}
            </h2>
            <p className="text-xs sm:text-sm text-slate-400 mb-4 max-w-lg mx-auto">
              Hold Ctrl/Cmd or Shift to select multiple JPG, PNG, WebP, or AVIF
              photos at once — all images animate sequentially into one MP4.
            </p>
            <span className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs sm:text-sm font-bold transition shadow-lg shadow-indigo-600/25">
              <PlusCircle className="w-4 h-4" />
              {images.length > 0
                ? "Add More Images"
                : "Select Multiple Images"}
            </span>
          </label>

          {/* Uploaded Images Thumbnail Grid */}
          {images.length > 0 && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Images className="w-4 h-4 text-indigo-400" />
                  B-Roll Image Queue ({images.length}{" "}
                  {images.length === 1 ? "image" : "images"} •{" "}
                  {totalDurationSec}s total video)
                </h3>

                <div className="flex items-center gap-2">
                  <label
                    htmlFor="broll-image-upload"
                    className="px-3 py-1.5 rounded-lg bg-indigo-600/20 hover:bg-indigo-600/35 border border-indigo-500/40 text-xs font-bold text-indigo-200 transition flex items-center gap-1.5 cursor-pointer"
                  >
                    <PlusCircle className="w-3.5 h-3.5" />
                    Add More
                  </label>
                  <button
                    type="button"
                    onClick={handleClearAll}
                    disabled={renderStatus === "rendering"}
                    className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-rose-500/20 hover:text-rose-300 border border-slate-700 text-xs font-semibold text-slate-300 transition flex items-center gap-1.5 disabled:opacity-40"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Clear All
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
                {images.map((item, idx) => {
                  const isCurrentSlide = idx === currentPreviewSlideIndex;
                  return (
                    <div
                      key={item.id}
                      className={`group rounded-xl overflow-hidden bg-slate-950/90 border transition flex flex-col ${
                        isCurrentSlide
                          ? "border-indigo-500 ring-1 ring-indigo-500/40"
                          : "border-slate-800 hover:border-slate-700"
                      }`}
                    >
                      <div
                        role="button"
                        tabIndex={0}
                        onClick={() => jumpToSlide(idx)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            jumpToSlide(idx);
                          }
                        }}
                        className="relative aspect-video bg-black overflow-hidden cursor-pointer"
                        title={`Preview Slide #${idx + 1}: ${item.file.name}`}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={item.url}
                          alt={item.file.name}
                          width={320}
                          height={180}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                        <span className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded-md bg-black/75 text-white text-[10px] font-extrabold border border-white/15">
                          #{idx + 1}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleRemoveImage(item.id);
                          }}
                          disabled={renderStatus === "rendering"}
                          aria-label={`Remove ${item.file.name}`}
                          title="Remove image"
                          className="absolute top-1.5 right-1.5 p-1 rounded-md bg-black/75 hover:bg-rose-600 text-slate-200 hover:text-white transition disabled:opacity-40"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="p-2 flex items-center justify-between gap-1.5">
                        <div className="min-w-0">
                          <p className="text-[11px] font-semibold text-slate-200 truncate">
                            {item.file.name}
                          </p>
                          <p className="text-[10px] text-slate-400">
                            {item.width}×{item.height} • {durationPerImage}s
                          </p>
                        </div>

                        {images.length > 1 && (
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              title="Move earlier"
                              onClick={() => handleMoveImage(idx, -1)}
                              disabled={
                                idx === 0 || renderStatus === "rendering"
                              }
                              className="p-1 rounded bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 disabled:opacity-30 transition"
                            >
                              <ArrowLeft className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              title="Move later"
                              onClick={() => handleMoveImage(idx, 1)}
                              disabled={
                                idx === images.length - 1 ||
                                renderStatus === "rendering"
                              }
                              className="p-1 rounded bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 disabled:opacity-30 transition"
                            >
                              <ArrowRight className="w-3 h-3" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Split Preview + Controls Area */}
          {images.length > 0 && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start pt-2">
              {/* Left Column: Live HTML5 Canvas Slideshow Preview */}
              <div className="lg:col-span-7 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-sm font-bold text-white flex items-center gap-2">
                    <Film className="w-4 h-4 text-indigo-400" />
                    Live Slideshow Canvas Preview
                  </h2>
                  <span className="px-2.5 py-1 rounded-full bg-indigo-500/15 border border-indigo-500/30 text-indigo-300 text-[11px] font-bold font-mono">
                    Slide {currentPreviewSlideIndex + 1} / {images.length}
                  </span>
                </div>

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
                    max={0.999}
                    step={0.005}
                    value={previewProgress}
                    onChange={handleScrubPreview}
                    aria-label="Slideshow preview timeline scrubber"
                    className="w-full accent-indigo-500 cursor-pointer"
                  />

                  <span className="text-xs font-mono text-slate-300 shrink-0 w-24 text-right">
                    {(previewProgress * totalDurationSec).toFixed(1)}s /{" "}
                    {totalDurationSec}.0s
                  </span>
                </div>
              </div>

              {/* Right Column: Animation & Export Controls */}
              <div className="lg:col-span-5 space-y-5">
                {/* Animation Style Selector */}
                <div className="p-4 rounded-xl bg-slate-950/75 border border-slate-800 space-y-3">
                  <label className="flex items-center gap-1.5 text-xs font-bold text-slate-200">
                    <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
                    Animation Style (Applied to Each Image)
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
                            style.id === "auto-alternate" ? "col-span-2" : ""
                          } ${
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

                {/* Duration Per Image & FPS / Transition */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-4 rounded-xl bg-slate-950/75 border border-slate-800 space-y-2.5">
                    <label className="flex items-center gap-1.5 text-xs font-bold text-slate-200">
                      <Clock className="w-3.5 h-3.5 text-indigo-400" />
                      Duration / Image
                    </label>
                    <div className="grid grid-cols-2 gap-1.5">
                      {DURATION_OPTIONS.map((sec) => (
                        <button
                          key={sec}
                          type="button"
                          onClick={() => setDurationPerImage(sec)}
                          disabled={renderStatus === "rendering"}
                          className={`py-2 rounded-lg text-xs font-bold border transition ${
                            durationPerImage === sec
                              ? "bg-indigo-600/25 border-indigo-500 text-indigo-200"
                              : "bg-slate-900 border-slate-800 text-slate-400 hover:text-white"
                          }`}
                        >
                          {sec}s
                        </button>
                      ))}
                    </div>
                    <p className="text-[10px] text-slate-400">
                      Total: <strong className="text-slate-200">{totalDurationSec}s</strong>
                    </p>
                  </div>

                  <div className="p-4 rounded-xl bg-slate-950/75 border border-slate-800 space-y-2.5">
                    <label className="flex items-center gap-1.5 text-xs font-bold text-slate-200">
                      <Film className="w-3.5 h-3.5 text-indigo-400" />
                      FPS &amp; Motion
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
                    <div className="grid grid-cols-2 gap-1.5">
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

                {/* Output Aspect Ratio + Crossfade Toggle */}
                <div className="p-4 rounded-xl bg-slate-950/75 border border-slate-800 space-y-3">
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

                  {images.length > 1 && (
                    <label className="flex items-center justify-between gap-2 pt-2 border-t border-slate-800/80 cursor-pointer">
                      <span className="text-xs font-semibold text-slate-300">
                        Smooth Crossfade Between Images
                      </span>
                      <input
                        type="checkbox"
                        checked={enableCrossfade}
                        onChange={(e) => setEnableCrossfade(e.target.checked)}
                        disabled={renderStatus === "rendering"}
                        className="accent-indigo-500 w-4 h-4 rounded"
                      />
                    </label>
                  )}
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
                      Rendering {images.length}{" "}
                      {images.length === 1 ? "Image" : "Images"} (
                      {renderProgress}%)...
                    </>
                  ) : (
                    <>
                      <Clapperboard className="w-5 h-5" />
                      Render {totalDurationSec}s MP4 B-Roll ({images.length}{" "}
                      {images.length === 1 ? "Image" : "Images"})
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

          {/* Render Progress Bar */}
          {(renderStatus === "rendering" || renderStatus === "done") && (
            <div className="p-4 rounded-xl bg-slate-950/90 border border-slate-800 space-y-2.5">
              <div className="flex items-center justify-between text-xs gap-2">
                <span className="flex items-center gap-2 text-slate-300 font-medium">
                  {renderStatus === "done" ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  ) : (
                    <Loader2 className="w-4 h-4 text-indigo-400 animate-spin shrink-0" />
                  )}
                  {renderMessage}
                </span>
                <span className="font-mono font-bold text-indigo-300 shrink-0">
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
                  Continuous MP4 B-Roll Ready
                </span>
                <h2 className="text-xl font-extrabold text-white">
                  Your Animated B-Roll Slideshow Video
                </h2>
                <p className="text-xs text-slate-400">
                  {images.length} {images.length === 1 ? "image" : "images"} •{" "}
                  {totalDurationSec}s total • {activePreset.width}×
                  {activePreset.height} ({activePreset.id}) • {fps}fps •{" "}
                  {formatBytes(outputVideoSize)}
                </p>
              </div>

              <a
                href={outputVideoUrl}
                download={`broll-${animationStyle}-${images.length}imgs-${totalDurationSec}s.mp4`}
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
          toolName="AI Image to Video (B-Roll) Slideshow Generator"
          aboutParagraphs={[
            "Turn one or multiple static images, Midjourney visuals, product shots, or documentary photos into a single continuous B-Roll MP4 slideshow directly inside your web browser. Instead of paying for cloud video generators or manually keyframing photos in Premiere Pro, our HTML5 Canvas + FFmpeg WebAssembly engine animates every photo sequentially with smooth Zoom In, Zoom Out, Pan Left, Pan Right, Ken Burns, Pan Up, or Auto Alternate motion.",
            "Every frame across all uploaded images is captured locally on your own device and encoded into a high-compatibility H.264 MP4 (16:9 YouTube, 9:16 Shorts/Reels, or 1:1 Square) with optional smooth crossfade transitions, zero watermarks, and zero server uploads.",
          ]}
          howToSteps={[
            {
              title: "Upload Multiple High-Res Photos",
              detail:
                "Select or drag and drop 5–10 JPG, PNG, WebP, or AVIF images at once. Reorder or remove any slide directly from the thumbnail grid.",
            },
            {
              title: "Pick Camera Motion, Duration per Image & Format",
              detail:
                "Choose Zoom In, Zoom Out, Pan Left, Pan Right, Ken Burns, Pan Up, or Auto Alternate, set 2–5 seconds per image, choose 16:9, 9:16, or 1:1, and watch the live HTML5 Canvas slideshow preview.",
            },
            {
              title: "Render & Download Continuous MP4 B-Roll",
              detail:
                "Click Render MP4 B-Roll—FFmpeg WebAssembly captures all sequential frames across every image and outputs one smooth, watermark-free MP4 ready for YouTube, TikTok, or CapCut.",
            },
          ]}
          highlights={[
            "Multi-image slideshow support with reorderable thumbnail grid and optional smooth crossfade transitions.",
            "100% client-side HTML5 Canvas animation + local FFmpeg WebAssembly H.264 MP4 encoding.",
            "Seven camera motion modes including Auto Alternate (rotates Zoom & Pan automatically across slides).",
            "Zero watermarks, zero account login, and zero image uploads to remote servers.",
          ]}
        />
      </div>
    </div>
  );
}
