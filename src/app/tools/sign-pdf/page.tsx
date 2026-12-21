"use client";

import React, { useState, useRef, useCallback, useEffect } from "react";
import Link from "next/link";
import { useDropzone, type FileRejection } from "react-dropzone";
import BackButton from "@/components/BackButton";
import SharedDropzone from "@/components/ui/SharedDropzone";
import ToolSeoContent from "@/components/ToolSeoContent";
import RelatedToolsStrip from "@/components/RelatedToolsStrip";
import {
  ToolBreadcrumb,
  ToolFaqSection,
  type ToolFaqItem,
} from "@/components/ToolSchemaSection";
import {
  RECOMMENDED_MAX_PDF_BYTES,
  convertUiRectToPdfRect,
  clampUiSignatureRect,
  buildSignedPdfFilename,
  removePaperBackgroundFromImageData,
  findTrimmedBounds,
  formatTodayDateLabel,
  convertUiTextToPdfCoords,
  hexToPdfRgb,
  sanitizeWinAnsiText,
} from "@/lib/signPdfUtils";
import {
  PenTool,
  Upload,
  FileText,
  Type,
  Image as ImageIcon,
  Trash2,
  Download,
  Loader2,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  ShieldCheck,
  ChevronLeft,
  ChevronRight,
  Plus,
  Minus,
  Move,
  BookOpen,
  ArrowRight,
  Sparkles,
  RotateCcw,
  Calendar,
  User,
  Tag,
} from "lucide-react";

const SIGN_PDF_FAQS: ToolFaqItem[] = [
  {
    question: "Is it safe to sign confidential PDF contracts or forms here?",
    answer:
      "Yes. Our Sign PDF tool runs 100% client-side inside your web browser using PDF.js and pdf-lib. Your PDF document and your signature image never upload to any server and clear from memory as soon as you close the tab.",
  },
  {
    question: "Can I sign scanned or image-only PDF files without losing quality?",
    answer:
      "Yes. Because we overlay your transparent PNG signature directly on top of the original PDF pages using pdf-lib, scanned contracts, image-based forms, and text-based PDFs all keep their original layout, fonts, and resolution untouched.",
  },
  {
    question: "How do I create a signature if I do not have a stylus or touch screen?",
    answer:
      "You have three easy options: draw smoothly with a mouse or trackpad on the canvas pad, upload a photo or PNG of your handwritten signature (with one-click white background removal), or generate a clean typed signature in seconds.",
  },
];

type SignatureMode = "draw" | "upload" | "type";

interface ActiveSignatureAsset {
  dataUrl: string;
  aspectRatio: number; // width / height
  source: SignatureMode;
}

interface PlacedSignature {
  id: string;
  pageNumber: number; // 1-indexed
  dataUrl: string;
  aspectRatio: number;
  // Normalized fractions (0..1) relative to rendered PDF page dimensions
  xRatio: number;
  yRatio: number;
  wRatio: number;
  hRatio: number;
}

type TextFieldKind = "name" | "date" | "custom";
type PdfTextFontFamily = "helvetica" | "times";

interface PlacedTextField {
  id: string;
  pageNumber: number; // 1-indexed
  kind: TextFieldKind;
  text: string;
  xRatio: number;
  yRatio: number;
  fontSizePx: number;
  colorHex: string;
  fontFamily: PdfTextFontFamily;
}

const TEXT_FIELD_FONT_SIZES = [12, 16, 20, 24] as const;

const TEXT_FIELD_COLORS = [
  { label: "Black", value: "#0f172a" },
  { label: "Dark Blue", value: "#1e3a8a" },
] as const;

interface DragInteraction {
  sigId: string;
  mode: "move" | "resize";
  startClientX: number;
  startClientY: number;
  startUiX: number;
  startUiY: number;
  startUiW: number;
  startUiH: number;
  aspectRatio: number;
}

const INK_COLORS = [
  { label: "Black Ink", value: "#0f172a" },
  { label: "Navy Blue", value: "#1e3a8a" },
  { label: "Royal Blue", value: "#1d4ed8" },
  { label: "Dark Red", value: "#991b1b" },
];

const TYPED_STYLES = [
  {
    id: "script",
    label: "Signature Script",
    fontFamily: "'Segoe Script', 'Brush Script MT', 'Apple Chancery', cursive",
  },
  {
    id: "serif-italic",
    label: "Classic Italic",
    fontFamily: "Georgia, 'Times New Roman', serif",
  },
  {
    id: "clean",
    label: "Modern Cursive",
    fontFamily: "'Lucida Handwriting', 'Comic Sans MS', cursive",
  },
];

function formatBytes(bytes?: number): string {
  if (!bytes || bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
}

function dataUrlToUint8Array(dataUrl: string): Uint8Array {
  const base64 = dataUrl.split(",")[1] || "";
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * Crops transparent whitespace around a drawn signature canvas and returns a crisp PNG data URL.
 */
function exportTrimmedCanvasToPng(
  sourceCanvas: HTMLCanvasElement
): { dataUrl: string; aspectRatio: number } | null {
  const ctx = sourceCanvas.getContext("2d");
  if (!ctx) return null;

  const { width, height } = sourceCanvas;
  const imgData = ctx.getImageData(0, 0, width, height).data;
  const bounds = findTrimmedBounds(imgData, width, height, 10, 16);
  if (!bounds) return null;

  const outCanvas = document.createElement("canvas");
  outCanvas.width = bounds.width;
  outCanvas.height = bounds.height;
  const outCtx = outCanvas.getContext("2d");
  if (!outCtx) return null;

  outCtx.drawImage(
    sourceCanvas,
    bounds.x,
    bounds.y,
    bounds.width,
    bounds.height,
    0,
    0,
    bounds.width,
    bounds.height
  );

  return {
    dataUrl: outCanvas.toDataURL("image/png"),
    aspectRatio: Math.max(0.4, bounds.width / Math.max(1, bounds.height)),
  };
}

/**
 * Automatically processes an uploaded signature image/photo on an HTML5 canvas:
 * removes white/off-white/grey paper backgrounds (keeping dark & colored ink crisp
 * with smooth anti-aliased edges) and trims empty whitespace into a clean cut-out PNG.
 */
async function processUploadedSignatureImage(
  file: File,
  removePaperBg: boolean
): Promise<{ dataUrl: string; aspectRatio: number }> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Could not read signature image."));
      el.src = objectUrl;
    });

    const maxDim = 1200;
    const scale = Math.min(
      1,
      maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1)
    );
    const targetW = Math.max(1, Math.round((img.naturalWidth || 300) * scale));
    const targetH = Math.max(1, Math.round((img.naturalHeight || 120) * scale));

    const canvas = document.createElement("canvas");
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) throw new Error("Canvas context unavailable.");

    ctx.drawImage(img, 0, 0, targetW, targetH);

    if (removePaperBg) {
      const imageData = ctx.getImageData(0, 0, targetW, targetH);
      removePaperBackgroundFromImageData(imageData.data, targetW, targetH);
      ctx.putImageData(imageData, 0, 0);
    }

    const trimmed = exportTrimmedCanvasToPng(canvas);
    if (trimmed) return trimmed;

    return {
      dataUrl: canvas.toDataURL("image/png"),
      aspectRatio: Math.max(0.4, targetW / Math.max(1, targetH)),
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

/**
 * Renders a typed signature string into a crisp transparent PNG data URL.
 */
function renderTypedSignatureToPng(
  text: string,
  fontFamily: string,
  inkColor: string
): { dataUrl: string; aspectRatio: number } | null {
  const cleaned = text.trim();
  if (!cleaned) return null;

  const canvas = document.createElement("canvas");
  canvas.width = 900;
  canvas.height = 260;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = inkColor;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  // Dynamically shrink font size for longer names so it fits cleanly
  let fontSize = 96;
  ctx.font = `italic ${fontSize}px ${fontFamily}`;
  while (ctx.measureText(cleaned).width > 820 && fontSize > 32) {
    fontSize -= 4;
    ctx.font = `italic ${fontSize}px ${fontFamily}`;
  }

  ctx.fillText(cleaned, canvas.width / 2, canvas.height / 2);

  return exportTrimmedCanvasToPng(canvas);
}

export default function SignPdfPage() {
  // Step 1: PDF State
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [totalPages, setTotalPages] = useState<number>(0);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pdfLoading, setPdfLoading] = useState<boolean>(false);
  const [pageRendering, setPageRendering] = useState<boolean>(false);
  const [renderedPageSize, setRenderedPageSize] = useState<{
    width: number;
    height: number;
  }>({ width: 0, height: 0 });

  const pdfBytesRef = useRef<Uint8Array | null>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const pdfDocProxyRef = useRef<any>(null);
  const pdfCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const pdfContainerRef = useRef<HTMLDivElement | null>(null);
  const pageWrapperRef = useRef<HTMLDivElement | null>(null);

  // Step 2: Signature Creation State
  const [sigMode, setSigMode] = useState<SignatureMode>("draw");
  const [inkColor, setInkColor] = useState<string>(INK_COLORS[0].value);
  const [strokeWidth, setStrokeWidth] = useState<number>(3);
  const [hasDrawnStroke, setHasDrawnStroke] = useState<boolean>(false);
  const [removeWhiteBg, setRemoveWhiteBg] = useState<boolean>(true);
  const [uploadedSigFile, setUploadedSigFile] = useState<File | null>(null);
  const [typedName, setTypedName] = useState<string>("Your Signature");
  const [typedStyleId, setTypedStyleId] = useState<string>(TYPED_STYLES[0].id);

  const [activeSignature, setActiveSignature] =
    useState<ActiveSignatureAsset | null>(null);

  const drawCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef<boolean>(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);

  // Step 3: Placed Signatures & Text Fields on PDF Pages
  const [placedSignatures, setPlacedSignatures] = useState<PlacedSignature[]>(
    []
  );
  const [selectedSigId, setSelectedSigId] = useState<string | null>(null);
  const dragStateRef = useRef<DragInteraction | null>(null);

  // Text Fields Panel State (Name, Date, Custom Text)
  const [textNameInput, setTextNameInput] = useState<string>("");
  const [textDateInput, setTextDateInput] = useState<string>("");
  const [textCustomInput, setTextCustomInput] = useState<string>("");
  const [textFontSize, setTextFontSize] = useState<number>(16);
  const [textColor, setTextColor] = useState<string>(
    TEXT_FIELD_COLORS[0].value
  );
  const [textFontFamily, setTextFontFamily] =
    useState<PdfTextFontFamily>("helvetica");
  const [placedTexts, setPlacedTexts] = useState<PlacedTextField[]>([]);
  const [selectedTextId, setSelectedTextId] = useState<string | null>(null);

  // Step 4: Export / Download State
  const [exporting, setExporting] = useState<boolean>(false);
  const [signedPdfUrl, setSignedPdfUrl] = useState<string | null>(null);
  const [signedPdfSize, setSignedPdfSize] = useState<number>(0);
  const [signedPdfFilename, setSignedPdfFilename] = useState<string>("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (signedPdfUrl) URL.revokeObjectURL(signedPdfUrl);
    };
  }, [signedPdfUrl]);

  // Clear previous signed result whenever signatures change
  const clearSignedOutput = useCallback(() => {
    setSignedPdfUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    setSignedPdfSize(0);
  }, []);

  // Render active PDF page onto canvas via pdfjs-dist
  const renderPdfPage = useCallback(async (pageNum: number) => {
    const pdfProxy = pdfDocProxyRef.current;
    const canvas = pdfCanvasRef.current;
    if (!pdfProxy || !canvas) return;

    setPageRendering(true);
    try {
      const page = await pdfProxy.getPage(pageNum);
      const unscaledViewport = page.getViewport({ scale: 1 });

      const containerWidth = pdfContainerRef.current?.clientWidth || 720;
      const targetCssWidth = Math.min(760, Math.max(280, containerWidth - 16));
      const cssScale = targetCssWidth / unscaledViewport.width;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      const cssViewport = page.getViewport({ scale: cssScale });
      const renderViewport = page.getViewport({ scale: cssScale * dpr });

      canvas.width = Math.round(renderViewport.width);
      canvas.height = Math.round(renderViewport.height);
      canvas.style.width = `${Math.round(cssViewport.width)}px`;
      canvas.style.height = `${Math.round(cssViewport.height)}px`;

      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      await page.render({
        canvasContext: ctx,
        viewport: renderViewport,
      }).promise;

      setRenderedPageSize({
        width: Math.round(cssViewport.width),
        height: Math.round(cssViewport.height),
      });
    } catch (err: unknown) {
      setErrorMessage(
        err instanceof Error
          ? `Failed to render PDF page: ${err.message}`
          : "Failed to render PDF page."
      );
    } finally {
      setPageRendering(false);
    }
  }, []);

  // Re-render when PDF or current page changes
  useEffect(() => {
    if (pdfFile && totalPages > 0 && currentPage >= 1) {
      void renderPdfPage(currentPage);
    }
  }, [pdfFile, totalPages, currentPage, renderPdfPage]);

  // Step 1: Handle PDF Upload
  const onDropPdf = useCallback(
    async (acceptedFiles: File[], rejectedFiles: FileRejection[]) => {
      setErrorMessage(null);
      clearSignedOutput();

      if (rejectedFiles.length > 0 && acceptedFiles.length === 0) {
        setErrorMessage("Please upload a valid .PDF file.");
        return;
      }
      if (acceptedFiles.length === 0) return;

      const file = acceptedFiles[0];
      setPdfLoading(true);
      setPlacedSignatures([]);
      setSelectedSigId(null);

      try {
        const buffer = await file.arrayBuffer();
        const bytesCopy = new Uint8Array(buffer);
        pdfBytesRef.current = bytesCopy;

        const pdfjsLib = await import("pdfjs-dist");
        pdfjsLib.GlobalWorkerOptions.workerSrc = `${window.location.origin}/pdf.worker-3.11.174.min.js`;

        // Pass a fresh slice to PDF.js so pdfBytesRef stays intact for pdf-lib
        const loadingTask = pdfjsLib.getDocument({ data: bytesCopy.slice() });
        const pdfProxy = await loadingTask.promise;

        pdfDocProxyRef.current = pdfProxy;
        setPdfFile(file);
        setTotalPages(pdfProxy.numPages);
        setCurrentPage(1);
      } catch (err: unknown) {
        pdfBytesRef.current = null;
        pdfDocProxyRef.current = null;
        setPdfFile(null);
        setTotalPages(0);
        setErrorMessage(
          err instanceof Error
            ? `Could not open PDF (${err.message}). Ensure the file is not password-protected.`
            : "Could not open this PDF file. Please ensure it is a valid, unencrypted PDF."
        );
      } finally {
        setPdfLoading(false);
      }
    },
    [clearSignedOutput]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop: onDropPdf,
    multiple: false,
    accept: { "application/pdf": [".pdf"] },
  });

  // Helper: place an active signature onto the current PDF page
  const placeSignatureOnPage = useCallback(
    (asset: ActiveSignatureAsset, pageNum: number) => {
      const pageW = renderedPageSize.width || 600;
      const pageH = renderedPageSize.height || 800;

      const defaultW = Math.min(200, Math.round(pageW * 0.32));
      const defaultH = Math.max(28, Math.round(defaultW / asset.aspectRatio));

      const clamped = clampUiSignatureRect(
        {
          uiX: Math.round((pageW - defaultW) / 2),
          uiY: Math.round(pageH * 0.72),
          uiWidth: defaultW,
          uiHeight: defaultH,
        },
        pageW,
        pageH
      );

      const newSig: PlacedSignature = {
        id: `sig-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        pageNumber: pageNum,
        dataUrl: asset.dataUrl,
        aspectRatio: asset.aspectRatio,
        xRatio: clamped.uiX / pageW,
        yRatio: clamped.uiY / pageH,
        wRatio: clamped.uiWidth / pageW,
        hRatio: clamped.uiHeight / pageH,
      };

      clearSignedOutput();
      setPlacedSignatures((prev) => [...prev, newSig]);
      setSelectedSigId(newSig.id);
    },
    [renderedPageSize, clearSignedOutput]
  );

  // Step 2A: Drawing Pad Pointer Handlers
  const getDrawCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = drawCanvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / Math.max(1, rect.width);
    const scaleY = canvas.height / Math.max(1, rect.height);
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const handleDrawPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = drawCanvasRef.current;
    if (!canvas) return;
    canvas.setPointerCapture(e.pointerId);
    const pt = getDrawCanvasPoint(e);
    isDrawingRef.current = true;
    lastPointRef.current = pt;

    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, strokeWidth * 0.75, 0, Math.PI * 2);
      ctx.fillStyle = inkColor;
      ctx.fill();
    }
    setHasDrawnStroke(true);
  };

  const handleDrawPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current) return;
    const canvas = drawCanvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx || !lastPointRef.current) return;

    const pt = getDrawCanvasPoint(e);
    ctx.beginPath();
    ctx.moveTo(lastPointRef.current.x, lastPointRef.current.y);
    ctx.lineTo(pt.x, pt.y);
    ctx.strokeStyle = inkColor;
    ctx.lineWidth = strokeWidth * 1.5;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.stroke();

    lastPointRef.current = pt;
  };

  const handleDrawPointerUp = () => {
    isDrawingRef.current = false;
    lastPointRef.current = null;
  };

  const handleClearDrawPad = () => {
    const canvas = drawCanvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (canvas && ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    setHasDrawnStroke(false);
  };

  const handleApplyDrawnSignature = () => {
    const canvas = drawCanvasRef.current;
    if (!canvas) return;
    const exported = exportTrimmedCanvasToPng(canvas);
    if (!exported) {
      setErrorMessage("Please draw your signature on the pad first.");
      return;
    }
    setErrorMessage(null);
    const asset: ActiveSignatureAsset = {
      dataUrl: exported.dataUrl,
      aspectRatio: exported.aspectRatio,
      source: "draw",
    };
    setActiveSignature(asset);
    if (pdfFile) {
      placeSignatureOnPage(asset, currentPage);
    }
  };

  // Step 2B: Uploaded Signature Image Handler
  const handleSignatureImageUpload = async (
    file: File,
    stripWhite: boolean,
    replaceExisting = false
  ) => {
    setErrorMessage(null);
    const prevUploadDataUrl =
      activeSignature?.source === "upload" ? activeSignature.dataUrl : null;
    try {
      const processed = await processUploadedSignatureImage(file, stripWhite);
      const asset: ActiveSignatureAsset = {
        dataUrl: processed.dataUrl,
        aspectRatio: processed.aspectRatio,
        source: "upload",
      };
      setUploadedSigFile(file);
      setActiveSignature(asset);
      if (replaceExisting && prevUploadDataUrl) {
        clearSignedOutput();
        setPlacedSignatures((prev) =>
          prev.map((sig) =>
            sig.dataUrl === prevUploadDataUrl
              ? {
                  ...sig,
                  dataUrl: asset.dataUrl,
                  aspectRatio: asset.aspectRatio,
                }
              : sig
          )
        );
      } else if (pdfFile) {
        placeSignatureOnPage(asset, currentPage);
      }
    } catch (err: unknown) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "Failed to process uploaded signature image."
      );
    }
  };

  // Step 2C: Typed Signature Handler
  const handleApplyTypedSignature = () => {
    const style =
      TYPED_STYLES.find((s) => s.id === typedStyleId) || TYPED_STYLES[0];
    const exported = renderTypedSignatureToPng(
      typedName,
      style.fontFamily,
      inkColor
    );
    if (!exported) {
      setErrorMessage("Please enter a name for your typed signature.");
      return;
    }
    setErrorMessage(null);
    const asset: ActiveSignatureAsset = {
      dataUrl: exported.dataUrl,
      aspectRatio: exported.aspectRatio,
      source: "type",
    };
    setActiveSignature(asset);
    if (pdfFile) {
      placeSignatureOnPage(asset, currentPage);
    }
  };

  // Step 3: Drag & Resize Placed Signatures on PDF Page
  const startSigInteraction = (
    e: React.PointerEvent,
    sig: PlacedSignature,
    mode: "move" | "resize"
  ) => {
    e.stopPropagation();
    e.preventDefault();
    if (renderedPageSize.width <= 0 || renderedPageSize.height <= 0) return;

    setSelectedSigId(sig.id);
    dragStateRef.current = {
      sigId: sig.id,
      mode,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startUiX: sig.xRatio * renderedPageSize.width,
      startUiY: sig.yRatio * renderedPageSize.height,
      startUiW: sig.wRatio * renderedPageSize.width,
      startUiH: sig.hRatio * renderedPageSize.height,
      aspectRatio: sig.aspectRatio,
    };

    const handleWindowPointerMove = (moveEvt: PointerEvent) => {
      const drag = dragStateRef.current;
      if (!drag) return;
      const pageW = renderedPageSize.width;
      const pageH = renderedPageSize.height;
      const dx = moveEvt.clientX - drag.startClientX;
      const dy = moveEvt.clientY - drag.startClientY;

      let nextRect;
      if (drag.mode === "move") {
        nextRect = clampUiSignatureRect(
          {
            uiX: drag.startUiX + dx,
            uiY: drag.startUiY + dy,
            uiWidth: drag.startUiW,
            uiHeight: drag.startUiH,
          },
          pageW,
          pageH
        );
      } else {
        const nextW = Math.max(48, drag.startUiW + dx);
        const nextH = Math.max(20, nextW / drag.aspectRatio);
        nextRect = clampUiSignatureRect(
          {
            uiX: drag.startUiX,
            uiY: drag.startUiY,
            uiWidth: nextW,
            uiHeight: nextH,
          },
          pageW,
          pageH
        );
      }

      clearSignedOutput();
      setPlacedSignatures((prev) =>
        prev.map((item) =>
          item.id === drag.sigId
            ? {
                ...item,
                xRatio: nextRect.uiX / pageW,
                yRatio: nextRect.uiY / pageH,
                wRatio: nextRect.uiWidth / pageW,
                hRatio: nextRect.uiHeight / pageH,
              }
            : item
        )
      );
    };

    const handleWindowPointerUp = () => {
      dragStateRef.current = null;
      window.removeEventListener("pointermove", handleWindowPointerMove);
      window.removeEventListener("pointerup", handleWindowPointerUp);
    };

    window.addEventListener("pointermove", handleWindowPointerMove);
    window.addEventListener("pointerup", handleWindowPointerUp);
  };

  const adjustSignatureScale = (sigId: string, deltaPx: number) => {
    const pageW = renderedPageSize.width;
    const pageH = renderedPageSize.height;
    if (pageW <= 0 || pageH <= 0) return;

    clearSignedOutput();
    setPlacedSignatures((prev) =>
      prev.map((sig) => {
        if (sig.id !== sigId) return sig;
        const curW = sig.wRatio * pageW;
        const nextW = Math.max(48, Math.min(pageW * 0.9, curW + deltaPx));
        const nextH = Math.max(20, nextW / sig.aspectRatio);
        const clamped = clampUiSignatureRect(
          {
            uiX: sig.xRatio * pageW,
            uiY: sig.yRatio * pageH,
            uiWidth: nextW,
            uiHeight: nextH,
          },
          pageW,
          pageH
        );
        return {
          ...sig,
          xRatio: clamped.uiX / pageW,
          yRatio: clamped.uiY / pageH,
          wRatio: clamped.uiWidth / pageW,
          hRatio: clamped.uiHeight / pageH,
        };
      })
    );
  };

  const removePlacedSignature = (sigId: string) => {
    clearSignedOutput();
    setPlacedSignatures((prev) => prev.filter((s) => s.id !== sigId));
    if (selectedSigId === sigId) setSelectedSigId(null);
  };

  // Text Fields Placement, Drag & Resize Handlers
  const placeTextOnPage = useCallback(
    (kind: TextFieldKind, rawText: string) => {
      const cleaned = sanitizeWinAnsiText(rawText);
      if (!cleaned) {
        setErrorMessage("Please enter text before adding it to the PDF.");
        return;
      }
      setErrorMessage(null);
      clearSignedOutput();

      const offsetIndex = placedTexts.filter(
        (t) => t.pageNumber === currentPage
      ).length;
      const defaultXRatio = kind === "date" ? 0.56 : 0.14;
      const defaultYRatio = Math.min(0.88, 0.78 + (offsetIndex % 3) * 0.045);

      const newField: PlacedTextField = {
        id: `txt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        pageNumber: currentPage,
        kind,
        text: cleaned,
        xRatio: defaultXRatio,
        yRatio: defaultYRatio,
        fontSizePx: textFontSize,
        colorHex: textColor,
        fontFamily: textFontFamily,
      };

      setPlacedTexts((prev) => [...prev, newField]);
      setSelectedTextId(newField.id);
      setSelectedSigId(null);
    },
    [
      currentPage,
      placedTexts,
      textFontSize,
      textColor,
      textFontFamily,
      clearSignedOutput,
    ]
  );

  const handleAutoTodaysDate = () => {
    const formatted = formatTodayDateLabel(new Date());
    setTextDateInput(formatted);
    if (pdfFile) {
      placeTextOnPage("date", formatted);
    }
  };

  const startTextInteraction = (
    e: React.PointerEvent,
    item: PlacedTextField,
    mode: "move" | "resize"
  ) => {
    e.stopPropagation();
    e.preventDefault();
    const pageW = renderedPageSize.width;
    const pageH = renderedPageSize.height;
    if (pageW <= 0 || pageH <= 0) return;

    setSelectedTextId(item.id);
    setSelectedSigId(null);

    const startClientX = e.clientX;
    const startClientY = e.clientY;
    const startUiX = item.xRatio * pageW;
    const startUiY = item.yRatio * pageH;
    const startFontSize = item.fontSizePx;

    const handleMove = (moveEvt: PointerEvent) => {
      const dx = moveEvt.clientX - startClientX;
      const dy = moveEvt.clientY - startClientY;

      clearSignedOutput();
      setPlacedTexts((prev) =>
        prev.map((t) => {
          if (t.id !== item.id) return t;
          if (mode === "move") {
            const nextX = Math.min(
              Math.max(0, startUiX + dx),
              Math.max(0, pageW - 40)
            );
            const nextY = Math.min(
              Math.max(0, startUiY + dy),
              Math.max(0, pageH - t.fontSizePx - 8)
            );
            return {
              ...t,
              xRatio: nextX / pageW,
              yRatio: nextY / pageH,
            };
          }
          // Resize font size smoothly from drag delta
          const delta = Math.round((dx + dy) / 6);
          const nextSize = Math.min(40, Math.max(10, startFontSize + delta));
          return {
            ...t,
            fontSizePx: nextSize,
          };
        })
      );
    };

    const handleUp = () => {
      window.removeEventListener("pointermove", handleMove);
      window.removeEventListener("pointerup", handleUp);
    };

    window.addEventListener("pointermove", handleMove);
    window.addEventListener("pointerup", handleUp);
  };

  const adjustTextFontSize = (textId: string, deltaPx: number) => {
    clearSignedOutput();
    setPlacedTexts((prev) =>
      prev.map((t) =>
        t.id === textId
          ? {
              ...t,
              fontSizePx: Math.min(40, Math.max(10, t.fontSizePx + deltaPx)),
            }
          : t
      )
    );
  };

  const removePlacedText = (textId: string) => {
    clearSignedOutput();
    setPlacedTexts((prev) => prev.filter((t) => t.id !== textId));
    if (selectedTextId === textId) setSelectedTextId(null);
  };

  // Step 4: Embed Signatures & Text Fields into PDF with pdf-lib & Download
  const handleDownloadSignedPdf = async () => {
    if (!pdfFile || !pdfBytesRef.current) {
      setErrorMessage("Please upload a PDF document first.");
      return;
    }
    if (placedSignatures.length === 0 && placedTexts.length === 0) {
      setErrorMessage(
        "Please place at least one signature or text field on your PDF before downloading."
      );
      return;
    }

    setExporting(true);
    setErrorMessage(null);
    clearSignedOutput();

    try {
      const { PDFDocument, StandardFonts, rgb } = await import("pdf-lib");
      const pdfDoc = await PDFDocument.load(pdfBytesRef.current, {
        ignoreEncryption: true,
      });
      const pages = pdfDoc.getPages();

      // Cache embedded PNGs per unique dataUrl so multi-page signatures stay lightweight
      const embeddedCache = new Map<
        string,
        Awaited<ReturnType<typeof pdfDoc.embedPng>>
      >();

      const refW = renderedPageSize.width || 600;
      const refH = renderedPageSize.height || 800;

      for (const sig of placedSignatures) {
        const pageIndex = sig.pageNumber - 1;
        if (pageIndex < 0 || pageIndex >= pages.length) continue;

        const targetPage = pages[pageIndex];
        let sigImage = embeddedCache.get(sig.dataUrl);
        if (!sigImage) {
          const pngBytes = dataUrlToUint8Array(sig.dataUrl);
          sigImage = await pdfDoc.embedPng(pngBytes);
          embeddedCache.set(sig.dataUrl, sigImage);
        }

        // Convert UI top-left coordinates to PDF bottom-left coordinates:
        // pdfY = page.getHeight() - uiY - sigHeight
        const pdfRect = convertUiRectToPdfRect({
          rect: {
            uiX: sig.xRatio * refW,
            uiY: sig.yRatio * refH,
            uiWidth: sig.wRatio * refW,
            uiHeight: sig.hRatio * refH,
          },
          renderedWidth: refW,
          renderedHeight: refH,
          pdfPageWidth: targetPage.getWidth(),
          pdfPageHeight: targetPage.getHeight(),
        });

        targetPage.drawImage(sigImage, {
          x: pdfRect.x,
          y: pdfRect.y,
          width: pdfRect.width,
          height: pdfRect.height,
        });
      }

      // Embed built-in StandardFonts and draw placed Text Fields (Name, Date, Custom Text)
      if (placedTexts.length > 0) {
        const fontCache = new Map<
          PdfTextFontFamily,
          Awaited<ReturnType<typeof pdfDoc.embedFont>>
        >();

        for (const item of placedTexts) {
          const pageIndex = item.pageNumber - 1;
          if (pageIndex < 0 || pageIndex >= pages.length) continue;

          const cleanText = sanitizeWinAnsiText(item.text);
          if (!cleanText) continue;

          let font = fontCache.get(item.fontFamily);
          if (!font) {
            font = await pdfDoc.embedFont(
              item.fontFamily === "times"
                ? StandardFonts.TimesRoman
                : StandardFonts.Helvetica
            );
            fontCache.set(item.fontFamily, font);
          }

          const targetPage = pages[pageIndex];
          // Convert UI top-left coordinates to PDF bottom-left coordinates:
          // pdfY = page.getHeight() - uiY - textHeight
          const coords = convertUiTextToPdfCoords({
            uiX: item.xRatio * refW,
            uiY: item.yRatio * refH,
            uiFontSizePx: item.fontSizePx,
            renderedWidth: refW,
            renderedHeight: refH,
            pdfPageWidth: targetPage.getWidth(),
            pdfPageHeight: targetPage.getHeight(),
          });

          const c = hexToPdfRgb(item.colorHex);
          targetPage.drawText(cleanText, {
            x: coords.x,
            y: coords.y,
            size: coords.size,
            font,
            color: rgb(c.r, c.g, c.b),
          });
        }
      }

      const signedBytes = await pdfDoc.save();
      const signedBlob = new Blob([signedBytes.buffer as ArrayBuffer], {
        type: "application/pdf",
      });
      const downloadUrl = URL.createObjectURL(signedBlob);
      const outName = buildSignedPdfFilename(pdfFile.name);

      setSignedPdfUrl(downloadUrl);
      setSignedPdfSize(signedBlob.size);
      setSignedPdfFilename(outName);

      // Trigger immediate download
      const anchor = document.createElement("a");
      anchor.href = downloadUrl;
      anchor.download = outName;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
    } catch (err: unknown) {
      setErrorMessage(
        err instanceof Error
          ? `Failed to save signed PDF: ${err.message}`
          : "Failed to embed signature and export PDF."
      );
    } finally {
      setExporting(false);
    }
  };

  const resetAll = () => {
    clearSignedOutput();
    pdfBytesRef.current = null;
    pdfDocProxyRef.current = null;
    setPdfFile(null);
    setTotalPages(0);
    setCurrentPage(1);
    setPlacedSignatures([]);
    setSelectedSigId(null);
    setPlacedTexts([]);
    setSelectedTextId(null);
    setErrorMessage(null);
  };

  const signaturesOnCurrentPage = placedSignatures.filter(
    (s) => s.pageNumber === currentPage
  );
  const textsOnCurrentPage = placedTexts.filter(
    (t) => t.pageNumber === currentPage
  );
  const totalPlacedElements = placedSignatures.length + placedTexts.length;
  const isOver50MB = Boolean(
    pdfFile && pdfFile.size > RECOMMENDED_MAX_PDF_BYTES
  );

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 py-10 px-4 sm:px-6">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <BackButton />
          <ToolBreadcrumb toolName="Sign PDF" toolPath="/tools/sign-pdf" />
        </div>

        {/* Top Tool Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800/80 pb-5">
          <div>
            <span className="text-xs font-semibold text-indigo-400 uppercase tracking-wider flex items-center gap-1.5">
              <PenTool className="w-4 h-4" />
              PDF Studio • 100% Client-Side Digital Signature Maker
            </span>
            <h1 className="text-2xl md:text-3xl font-extrabold text-white mt-1">
              Sign PDF Online Free - Add Digital Signature
            </h1>
            <p className="text-xs md:text-sm text-slate-400 mt-1 max-w-2xl">
              Draw, type, or upload your signature and place it anywhere on any PDF page directly inside your browser—zero uploads, zero watermarks, 100% private.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/tools/merge-pdf"
              className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800 transition"
            >
              Merge PDF
            </Link>
            <Link
              href="/convert/pdf-to-docx"
              className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800 transition"
            >
              PDF to DOCX
            </Link>
            <Link
              href="/tools/pdf-to-audiobook"
              className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 border border-indigo-500/30 transition flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5" />
              PDF to Audio
            </Link>
          </div>
        </div>

        {/* Privacy Badge & Performance Warning */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="bg-emerald-500/10 border border-emerald-500/25 rounded-xl px-4 py-3 flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <p className="text-xs font-medium text-emerald-300">
              100% Secure: Your PDF and signature never leave your device.
            </p>
          </div>

          <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl px-4 py-3 flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <p className="text-xs font-medium text-amber-200">
              For best performance, use PDFs under 50MB. Scanned/image-only PDFs work perfectly since we overlay the signature without altering original text.
            </p>
          </div>
        </div>

        {/* STEP 1: Upload PDF */}
        {!pdfFile ? (
          <SharedDropzone
            rootProps={getRootProps()}
            inputProps={getInputProps({
              "aria-label": "Upload PDF document to sign",
            })}
            isDragActive={isDragActive}
          >
            <div className="mx-auto w-14 h-14 rounded-2xl bg-gradient-to-br from-indigo-500/20 via-purple-500/20 to-rose-500/20 border border-indigo-500/30 flex items-center justify-center mb-4">
              {pdfLoading ? (
                <Loader2 className="w-7 h-7 text-indigo-400 animate-spin" />
              ) : (
                <Upload className="w-7 h-7 text-indigo-400" />
              )}
            </div>
            <h2 className="text-base md:text-lg font-bold text-slate-100">
              {pdfLoading
                ? "Loading PDF pages locally..."
                : isDragActive
                ? "Drop your PDF document here..."
                : "Step 1: Drag & Drop a PDF Document to Sign"}
            </h2>
            <p className="text-xs md:text-sm text-slate-400 mt-1.5 max-w-xl mx-auto">
              Works with contracts, rental agreements, invoices, offer letters, and scanned PDF forms—processed strictly in your browser.
            </p>
            <div className="mt-4">
              <span className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white text-xs md:text-sm font-semibold shadow-lg shadow-indigo-600/25 transition">
                <FileText className="w-4 h-4" />
                Select PDF File
              </span>
            </div>
          </SharedDropzone>
        ) : (
          <div className="space-y-6">
            {/* Active File Bar */}
            <div className="bg-slate-900/80 border border-slate-800 rounded-2xl px-5 py-4 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <div className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-400 shrink-0">
                  <FileText className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-white truncate">
                    {pdfFile.name}
                  </p>
                  <p className="text-xs text-slate-400">
                    {formatBytes(pdfFile.size)} • {totalPages}{" "}
                    {totalPages === 1 ? "page" : "pages"} •{" "}
                    <span className="text-indigo-300 font-semibold">
                      {placedSignatures.length}{" "}
                      {placedSignatures.length === 1
                        ? "signature"
                        : "signatures"}
                      {placedTexts.length > 0 &&
                        ` • ${placedTexts.length} ${
                          placedTexts.length === 1
                            ? "text field"
                            : "text fields"
                        }`}
                    </span>
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {isOver50MB && (
                  <span className="text-xs text-amber-300 bg-amber-500/10 border border-amber-500/30 px-2.5 py-1 rounded-lg">
                    Large PDF (&gt;50 MB)
                  </span>
                )}
                <button
                  type="button"
                  onClick={resetAll}
                  className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-rose-500/20 text-slate-300 hover:text-rose-300 text-xs font-semibold border border-slate-700 transition flex items-center gap-1.5"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Change PDF
                </button>
              </div>
            </div>

            {/* STEP 2: Create Signature + Text Fields Side-by-Side */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Signature Creator Panel */}
              <section
                aria-labelledby="create-signature-heading"
                className="lg:col-span-7 bg-slate-900/80 border border-slate-800 rounded-2xl p-5 md:p-6 space-y-4"
              >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3.5">
                <h2
                  id="create-signature-heading"
                  className="text-base font-bold text-white flex items-center gap-2"
                >
                  <PenTool className="w-4 h-4 text-indigo-400" />
                  Step 2: Create Your Signature
                </h2>

                {/* Mode Tabs */}
                <div className="inline-flex items-center p-1 rounded-xl bg-slate-950 border border-slate-800">
                  <button
                    type="button"
                    onClick={() => setSigMode("draw")}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${
                      sigMode === "draw"
                        ? "bg-indigo-600 text-white shadow"
                        : "text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    <PenTool className="w-3.5 h-3.5" />
                    Draw Signature
                  </button>
                  <button
                    type="button"
                    onClick={() => setSigMode("upload")}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${
                      sigMode === "upload"
                        ? "bg-indigo-600 text-white shadow"
                        : "text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    <ImageIcon className="w-3.5 h-3.5" />
                    Upload Image
                  </button>
                  <button
                    type="button"
                    onClick={() => setSigMode("type")}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${
                      sigMode === "type"
                        ? "bg-indigo-600 text-white shadow"
                        : "text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    <Type className="w-3.5 h-3.5" />
                    Typed Signature
                  </button>
                </div>
              </div>

              {/* Tab 1: Draw Signature */}
              {sigMode === "draw" && (
                <div className="space-y-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs text-slate-400">Ink:</span>
                      {INK_COLORS.map((c) => (
                        <button
                          key={c.value}
                          type="button"
                          aria-label={c.label}
                          title={c.label}
                          onClick={() => setInkColor(c.value)}
                          className={`w-6 h-6 rounded-full border-2 transition ${
                            inkColor === c.value
                              ? "border-indigo-400 scale-110"
                              : "border-slate-600"
                          }`}
                          style={{ backgroundColor: c.value }}
                        />
                      ))}
                    </div>

                    <div className="flex items-center gap-2 text-xs">
                      <span className="text-slate-400">Stroke:</span>
                      {[
                        { label: "Thin", val: 2 },
                        { label: "Medium", val: 3 },
                        { label: "Bold", val: 5 },
                      ].map((opt) => (
                        <button
                          key={opt.label}
                          type="button"
                          onClick={() => setStrokeWidth(opt.val)}
                          className={`px-2.5 py-1 rounded-lg border text-xs font-medium transition ${
                            strokeWidth === opt.val
                              ? "bg-indigo-600/20 border-indigo-500 text-indigo-200"
                              : "bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200"
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Clean White Drawing Canvas Pad */}
                  <div className="relative rounded-xl overflow-hidden border-2 border-dashed border-slate-700 bg-white">
                    <canvas
                      ref={drawCanvasRef}
                      width={720}
                      height={200}
                      aria-label="Signature drawing pad"
                      onPointerDown={handleDrawPointerDown}
                      onPointerMove={handleDrawPointerMove}
                      onPointerUp={handleDrawPointerUp}
                      onPointerLeave={handleDrawPointerUp}
                      style={{ touchAction: "none" }}
                      className="w-full h-44 cursor-crosshair block"
                    />
                    {!hasDrawnStroke && (
                      <div className="pointer-events-none absolute inset-0 flex items-center justify-center text-slate-400 text-xs sm:text-sm font-medium">
                        Draw your signature here with mouse, trackpad, or finger
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={handleClearDrawPad}
                      className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 transition flex items-center gap-1.5"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Clear
                    </button>

                    <button
                      type="button"
                      onClick={handleApplyDrawnSignature}
                      disabled={!hasDrawnStroke}
                      className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-45 text-white text-xs sm:text-sm font-bold shadow-md shadow-indigo-600/25 transition flex items-center gap-2"
                    >
                      <Plus className="w-4 h-4" />
                      Add Drawn Signature to Page {currentPage}
                    </button>
                  </div>
                </div>
              )}

              {/* Tab 2: Upload Signature Image */}
              {sigMode === "upload" && (
                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-950/80 border border-slate-800 rounded-xl p-4">
                    <div className="space-y-1">
                      <label
                        htmlFor="signature-image-upload"
                        className="block text-xs font-semibold text-slate-200"
                      >
                        Upload Signature Image (PNG, JPG, or WebP)
                      </label>
                      <p className="text-xs text-slate-400">
                        Automatically removes white/grey paper backgrounds, preserves dark or blue ink, and trims empty whitespace into a clean transparent cut-out.
                      </p>
                    </div>
                    <input
                      id="signature-image-upload"
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      aria-label="Upload signature image file"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          void handleSignatureImageUpload(file, removeWhiteBg);
                        }
                      }}
                      className="text-xs text-slate-300 file:mr-3 file:px-4 file:py-2 file:rounded-xl file:border-0 file:bg-indigo-600 file:text-white file:text-xs file:font-semibold hover:file:bg-indigo-500 cursor-pointer"
                    />
                  </div>

                  <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={removeWhiteBg}
                      onChange={(e) => {
                        const next = e.target.checked;
                        setRemoveWhiteBg(next);
                        if (uploadedSigFile) {
                          void handleSignatureImageUpload(
                            uploadedSigFile,
                            next,
                            true
                          );
                        }
                      }}
                      className="rounded accent-indigo-500"
                    />
                    <span>
                      Auto-remove white/grey paper background &amp; trim whitespace (recommended for paper signature photos)
                    </span>
                  </label>
                </div>
              )}

              {/* Tab 3: Typed Signature */}
              {sigMode === "type" && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <label
                        htmlFor="typed-signature-input"
                        className="block text-xs font-semibold text-slate-300"
                      >
                        Type Your Name
                      </label>
                      <input
                        id="typed-signature-input"
                        type="text"
                        value={typedName}
                        onChange={(e) => setTypedName(e.target.value)}
                        placeholder="e.g. Muhammad Kashif"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="typed-style-select"
                        className="block text-xs font-semibold text-slate-300"
                      >
                        Signature Style
                      </label>
                      <select
                        id="typed-style-select"
                        aria-label="Typed signature font style"
                        value={typedStyleId}
                        onChange={(e) => setTypedStyleId(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      >
                        {TYPED_STYLES.map((style) => (
                          <option key={style.id} value={style.id}>
                            {style.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Live Typed Preview */}
                  <div className="rounded-xl bg-white border border-slate-700 px-6 py-5 flex items-center justify-center min-h-[84px]">
                    <span
                      style={{
                        fontFamily:
                          (
                            TYPED_STYLES.find((s) => s.id === typedStyleId) ||
                            TYPED_STYLES[0]
                          ).fontFamily,
                        color: inkColor,
                      }}
                      className="text-3xl sm:text-4xl italic select-none truncate max-w-full"
                    >
                      {typedName.trim() || "Your Signature"}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-slate-400">Ink:</span>
                      {INK_COLORS.map((c) => (
                        <button
                          key={c.value}
                          type="button"
                          aria-label={c.label}
                          onClick={() => setInkColor(c.value)}
                          className={`w-6 h-6 rounded-full border-2 transition ${
                            inkColor === c.value
                              ? "border-indigo-400 scale-110"
                              : "border-slate-600"
                          }`}
                          style={{ backgroundColor: c.value }}
                        />
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={handleApplyTypedSignature}
                      disabled={!typedName.trim()}
                      className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-45 text-white text-xs sm:text-sm font-bold shadow-md shadow-indigo-600/25 transition flex items-center gap-2"
                    >
                      <Plus className="w-4 h-4" />
                      Use Typed Signature on Page {currentPage}
                    </button>
                  </div>
                </div>
              )}

              {/* Active Signature Preview Bar */}
              {activeSignature && (
                <div className="pt-3 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-slate-400">
                      Active Signature:
                    </span>
                    <div className="bg-white rounded-lg px-3 py-1.5 border border-slate-700 h-11 flex items-center justify-center">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={activeSignature.dataUrl}
                        alt="Active signature preview"
                        width={140}
                        height={44}
                        className="max-h-8 w-auto object-contain"
                      />
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      placeSignatureOnPage(activeSignature, currentPage)
                    }
                    className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-indigo-300 border border-slate-700 text-xs font-semibold transition flex items-center gap-1.5"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Place Another Copy on Page {currentPage}
                  </button>
                </div>
              )}
              </section>

              {/* Text Fields Panel (Name, Date, Custom Text) */}
              <section
                aria-labelledby="text-fields-heading"
                className="lg:col-span-5 bg-slate-900/80 border border-slate-800 rounded-2xl p-5 md:p-6 space-y-4 flex flex-col justify-between"
              >
                <div className="space-y-4">
                  <div className="border-b border-slate-800 pb-3.5">
                    <h2
                      id="text-fields-heading"
                      className="text-base font-bold text-white flex items-center gap-2"
                    >
                      <Type className="w-4 h-4 text-cyan-400" />
                      Text Fields (Name, Date &amp; Custom)
                    </h2>
                    <p className="text-xs text-slate-400 mt-1">
                      Tip: Type your name and click Auto Date, then drag both onto the signature lines of your PDF.
                    </p>
                  </div>

                  {/* Font Size, Built-in PDF Font & Color Controls */}
                  <div className="grid grid-cols-3 gap-2">
                    <div className="space-y-1">
                      <label
                        htmlFor="text-field-size"
                        className="block text-[11px] font-semibold text-slate-400"
                      >
                        Font Size
                      </label>
                      <select
                        id="text-field-size"
                        aria-label="Text overlay font size"
                        value={textFontSize}
                        onChange={(e) =>
                          setTextFontSize(Number(e.target.value))
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-slate-100"
                      >
                        {TEXT_FIELD_FONT_SIZES.map((sz) => (
                          <option key={sz} value={sz}>
                            {sz}px
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label
                        htmlFor="text-field-font"
                        className="block text-[11px] font-semibold text-slate-400"
                      >
                        PDF Font
                      </label>
                      <select
                        id="text-field-font"
                        aria-label="Text overlay PDF font"
                        value={textFontFamily}
                        onChange={(e) =>
                          setTextFontFamily(
                            e.target.value as PdfTextFontFamily
                          )
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-slate-100"
                      >
                        <option value="helvetica">Helvetica</option>
                        <option value="times">Times Roman</option>
                      </select>
                    </div>

                    <div className="space-y-1">
                      <span className="block text-[11px] font-semibold text-slate-400">
                        Color
                      </span>
                      <div className="flex items-center gap-1.5 pt-1">
                        {TEXT_FIELD_COLORS.map((c) => (
                          <button
                            key={c.value}
                            type="button"
                            aria-label={`Text color ${c.label}`}
                            title={c.label}
                            onClick={() => setTextColor(c.value)}
                            className={`px-2 py-1 rounded-lg border text-[11px] font-semibold transition flex items-center gap-1 ${
                              textColor === c.value
                                ? "bg-indigo-600/20 border-indigo-400 text-white"
                                : "bg-slate-950 border-slate-700 text-slate-300 hover:border-slate-500"
                            }`}
                          >
                            <span
                              className="w-2.5 h-2.5 rounded-full inline-block shrink-0"
                              style={{ backgroundColor: c.value }}
                            />
                            <span className="hidden sm:inline">
                              {c.label === "Black" ? "Blk" : "Blue"}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Full Name Field */}
                  <div className="space-y-1.5">
                    <label
                      htmlFor="pdf-field-name"
                      className="text-xs font-semibold text-slate-300 flex items-center gap-1.5"
                    >
                      <User className="w-3.5 h-3.5 text-cyan-400" />
                      Full Name
                    </label>
                    <div className="flex gap-2">
                      <input
                        id="pdf-field-name"
                        type="text"
                        value={textNameInput}
                        onChange={(e) => setTextNameInput(e.target.value)}
                        placeholder="e.g. Muhammad Kashif"
                        className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs sm:text-sm text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                      />
                      <button
                        type="button"
                        disabled={!textNameInput.trim()}
                        onClick={() => placeTextOnPage("name", textNameInput)}
                        className="px-3 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 disabled:opacity-45 text-white text-xs font-bold transition flex items-center gap-1 shrink-0"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Add
                      </button>
                    </div>
                  </div>

                  {/* Date Field + Auto Today's Date */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor="pdf-field-date"
                        className="text-xs font-semibold text-slate-300 flex items-center gap-1.5"
                      >
                        <Calendar className="w-3.5 h-3.5 text-emerald-400" />
                        Date
                      </label>
                      <button
                        type="button"
                        onClick={handleAutoTodaysDate}
                        className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 transition"
                      >
                        Auto Today&apos;s Date
                      </button>
                    </div>
                    <div className="flex gap-2">
                      <input
                        id="pdf-field-date"
                        type="text"
                        value={textDateInput}
                        onChange={(e) => setTextDateInput(e.target.value)}
                        placeholder="e.g. Dec 15, 2026"
                        className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs sm:text-sm text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                      <button
                        type="button"
                        disabled={!textDateInput.trim()}
                        onClick={() => placeTextOnPage("date", textDateInput)}
                        className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-45 text-white text-xs font-bold transition flex items-center gap-1 shrink-0"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Add
                      </button>
                    </div>
                  </div>

                  {/* Custom Text Field (Designation / Title / CNIC / ID) */}
                  <div className="space-y-1.5">
                    <label
                      htmlFor="pdf-field-custom"
                      className="text-xs font-semibold text-slate-300 flex items-center gap-1.5"
                    >
                      <Tag className="w-3.5 h-3.5 text-amber-400" />
                      Custom Text (Title, Designation or CNIC/ID)
                    </label>
                    <div className="flex gap-2">
                      <input
                        id="pdf-field-custom"
                        type="text"
                        value={textCustomInput}
                        onChange={(e) => setTextCustomInput(e.target.value)}
                        placeholder="e.g. Director / ID #42101-..."
                        className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs sm:text-sm text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500"
                      />
                      <button
                        type="button"
                        disabled={!textCustomInput.trim()}
                        onClick={() =>
                          placeTextOnPage("custom", textCustomInput)
                        }
                        className="px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-45 text-white text-xs font-bold transition flex items-center gap-1 shrink-0"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Add
                      </button>
                    </div>
                  </div>
                </div>
              </section>
            </div>

            {/* STEP 3: Interactive PDF Page Preview & Signature Placement */}
            <section
              aria-labelledby="place-signature-heading"
              className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 md:p-6 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3.5">
                <div>
                  <h2
                    id="place-signature-heading"
                    className="text-base font-bold text-white flex items-center gap-2"
                  >
                    <Move className="w-4 h-4 text-emerald-400" />
                    Step 3: Drag, Resize &amp; Position Signature on PDF
                  </h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Drag your signature anywhere on the page and use the bottom-right handle (or + / -) to resize.
                  </p>
                </div>

                {/* Multi-Page Navigation */}
                {totalPages > 1 && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      aria-label="Previous PDF page"
                      disabled={currentPage <= 1 || pageRendering}
                      onClick={() =>
                        setCurrentPage((p) => Math.max(1, p - 1))
                      }
                      className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 text-xs font-semibold border border-slate-700 transition flex items-center gap-1"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                      Prev
                    </button>
                    <span className="text-xs font-mono font-semibold text-slate-200 px-2">
                      Page {currentPage} / {totalPages}
                    </span>
                    <button
                      type="button"
                      aria-label="Next PDF page"
                      disabled={currentPage >= totalPages || pageRendering}
                      onClick={() =>
                        setCurrentPage((p) => Math.min(totalPages, p + 1))
                      }
                      className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 text-xs font-semibold border border-slate-700 transition flex items-center gap-1"
                    >
                      Next
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>

              {/* Rendered PDF Canvas + Interactive Signature Overlays */}
              <div
                ref={pdfContainerRef}
                onClick={() => {
                  setSelectedSigId(null);
                  setSelectedTextId(null);
                }}
                className="w-full overflow-x-auto bg-slate-950/90 border border-slate-800 rounded-xl p-2 sm:p-4 flex justify-center"
              >
                <div
                  ref={pageWrapperRef}
                  className="relative inline-block shadow-2xl shadow-black/60 select-none"
                  style={{
                    width:
                      renderedPageSize.width > 0
                        ? `${renderedPageSize.width}px`
                        : "auto",
                    height:
                      renderedPageSize.height > 0
                        ? `${renderedPageSize.height}px`
                        : "auto",
                  }}
                >
                  <canvas
                    ref={pdfCanvasRef}
                    className="block rounded bg-white"
                  />

                  {pageRendering && (
                    <div className="absolute inset-0 bg-slate-950/50 flex items-center justify-center rounded">
                      <Loader2 className="w-7 h-7 text-indigo-400 animate-spin" />
                    </div>
                  )}

                  {/* Draggable / Resizable Signature Overlays for Current Page */}
                  {renderedPageSize.width > 0 &&
                    signaturesOnCurrentPage.map((sig) => {
                      const left = sig.xRatio * renderedPageSize.width;
                      const top = sig.yRatio * renderedPageSize.height;
                      const width = sig.wRatio * renderedPageSize.width;
                      const height = sig.hRatio * renderedPageSize.height;
                      const isSelected = selectedSigId === sig.id;

                      return (
                        <div
                          key={sig.id}
                          onPointerDown={(e) =>
                            startSigInteraction(e, sig, "move")
                          }
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedSigId(sig.id);
                          }}
                          style={{
                            left: `${left}px`,
                            top: `${top}px`,
                            width: `${width}px`,
                            height: `${height}px`,
                            touchAction: "none",
                          }}
                          className={`absolute cursor-move group rounded transition-shadow ${
                            isSelected
                              ? "ring-2 ring-indigo-500 bg-indigo-500/5"
                              : "ring-1 ring-dashed ring-indigo-400/70 hover:ring-2 hover:ring-indigo-400"
                          }`}
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={sig.dataUrl}
                            alt="Placed signature overlay"
                            draggable={false}
                            className="w-full h-full object-contain pointer-events-none select-none"
                          />

                          {/* Floating Mini Controls (Resize - / + and Delete) */}
                          <div
                            onPointerDown={(e) => e.stopPropagation()}
                            className="absolute -top-8 left-0 flex items-center gap-1 bg-slate-900/95 border border-slate-700 rounded-lg px-1.5 py-1 shadow-lg"
                          >
                            <button
                              type="button"
                              aria-label="Shrink signature"
                              title="Smaller"
                              onClick={() => adjustSignatureScale(sig.id, -20)}
                              className="p-0.5 rounded hover:bg-slate-800 text-slate-300 hover:text-white"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              aria-label="Enlarge signature"
                              title="Larger"
                              onClick={() => adjustSignatureScale(sig.id, 20)}
                              className="p-0.5 rounded hover:bg-slate-800 text-slate-300 hover:text-white"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              aria-label="Remove signature"
                              title="Remove"
                              onClick={() => removePlacedSignature(sig.id)}
                              className="p-0.5 rounded hover:bg-rose-500/20 text-rose-400"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>

                          {/* Bottom-Right Resize Handle */}
                          <div
                            role="slider"
                            aria-label="Resize signature handle"
                            aria-valuenow={Math.round(width)}
                            tabIndex={0}
                            onPointerDown={(e) =>
                              startSigInteraction(e, sig, "resize")
                            }
                            style={{ touchAction: "none" }}
                            className="absolute -bottom-2 -right-2 w-4 h-4 rounded-full bg-indigo-500 border-2 border-white shadow cursor-nwse-resize"
                          />
                        </div>
                      );
                    })}

                  {/* Draggable / Resizable Text Field Overlays (Name, Date, Custom Text) */}
                  {renderedPageSize.width > 0 &&
                    textsOnCurrentPage.map((item) => {
                      const left = item.xRatio * renderedPageSize.width;
                      const top = item.yRatio * renderedPageSize.height;
                      const isSelected = selectedTextId === item.id;

                      return (
                        <div
                          key={item.id}
                          onPointerDown={(e) =>
                            startTextInteraction(e, item, "move")
                          }
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedTextId(item.id);
                            setSelectedSigId(null);
                          }}
                          style={{
                            left: `${left}px`,
                            top: `${top}px`,
                            touchAction: "none",
                          }}
                          className={`absolute cursor-move px-1.5 py-0.5 rounded whitespace-nowrap transition-shadow ${
                            isSelected
                              ? "ring-2 ring-cyan-500 bg-cyan-500/10"
                              : "ring-1 ring-dashed ring-cyan-500/70 hover:ring-2 hover:ring-cyan-400"
                          }`}
                        >
                          <span
                            style={{
                              fontSize: `${item.fontSizePx}px`,
                              lineHeight: 1.15,
                              color: item.colorHex,
                              fontFamily:
                                item.fontFamily === "times"
                                  ? "'Times New Roman', Georgia, serif"
                                  : "Helvetica, Arial, sans-serif",
                            }}
                            className="block select-none pointer-events-none font-normal"
                          >
                            {item.text}
                          </span>

                          {/* Floating Mini Controls (- / + Font Size & Delete) */}
                          <div
                            onPointerDown={(e) => e.stopPropagation()}
                            className="absolute -top-8 left-0 flex items-center gap-1 bg-slate-900/95 border border-slate-700 rounded-lg px-1.5 py-1 shadow-lg"
                          >
                            <button
                              type="button"
                              aria-label="Decrease text size"
                              title="Smaller font"
                              onClick={() => adjustTextFontSize(item.id, -2)}
                              className="p-0.5 rounded hover:bg-slate-800 text-slate-300 hover:text-white"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="text-[10px] font-mono text-slate-300 px-0.5">
                              {item.fontSizePx}px
                            </span>
                            <button
                              type="button"
                              aria-label="Increase text size"
                              title="Larger font"
                              onClick={() => adjustTextFontSize(item.id, 2)}
                              className="p-0.5 rounded hover:bg-slate-800 text-slate-300 hover:text-white"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              aria-label="Remove text field"
                              title="Remove"
                              onClick={() => removePlacedText(item.id)}
                              className="p-0.5 rounded hover:bg-rose-500/20 text-rose-400"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>

                          {/* Bottom-Right Resize Handle */}
                          <div
                            role="slider"
                            aria-label="Resize text field handle"
                            aria-valuenow={item.fontSizePx}
                            tabIndex={0}
                            onPointerDown={(e) =>
                              startTextInteraction(e, item, "resize")
                            }
                            style={{ touchAction: "none" }}
                            className="absolute -bottom-2 -right-2 w-3.5 h-3.5 rounded-full bg-cyan-500 border-2 border-white shadow cursor-nwse-resize"
                          />
                        </div>
                      );
                    })}
                </div>
              </div>

              {/* STEP 4: Download Signed PDF CTA */}
              <div className="pt-2 flex flex-wrap items-center justify-between gap-4">
                <p className="text-xs text-slate-400">
                  {totalPlacedElements === 0
                    ? "Add a signature or text field above to enable Download Signed PDF."
                    : `Ready to embed ${placedSignatures.length} ${
                        placedSignatures.length === 1
                          ? "signature"
                          : "signatures"
                      }${
                        placedTexts.length > 0
                          ? ` and ${placedTexts.length} ${
                              placedTexts.length === 1
                                ? "text field"
                                : "text fields"
                            }`
                          : ""
                      } directly into your PDF.`}
                </p>

                <button
                  type="button"
                  disabled={exporting || totalPlacedElements === 0}
                  onClick={handleDownloadSignedPdf}
                  className="px-6 py-3 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 disabled:opacity-45 text-white text-sm font-bold shadow-lg shadow-emerald-600/25 transition flex items-center gap-2"
                >
                  {exporting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Saving Signed PDF...
                    </>
                  ) : (
                    <>
                      <Download className="w-4 h-4" />
                      Download Signed PDF
                    </>
                  )}
                </button>
              </div>
            </section>
          </div>
        )}

        {/* Error Alert */}
        {errorMessage && (
          <div
            role="alert"
            className="bg-rose-500/10 border border-rose-500/30 rounded-xl p-4 flex items-start gap-2.5 text-xs md:text-sm text-rose-300"
          >
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Signed PDF Download Confirmation Card */}
        {signedPdfUrl && (
          <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-lg">
            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-xl bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 shrink-0">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm sm:text-base font-bold text-white">
                  Your Signed PDF Is Ready!
                </h2>
                <p className="text-xs text-emerald-200/90 mt-0.5">
                  {signedPdfFilename} • {formatBytes(signedPdfSize)} — embedded 100% locally in your browser.
                </p>
              </div>
            </div>
            <a
              href={signedPdfUrl}
              download={signedPdfFilename}
              className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-bold shadow-md shadow-emerald-600/25 transition flex items-center justify-center gap-2 shrink-0"
            >
              <Download className="w-4 h-4" />
              Download Again
            </a>
          </div>
        )}

        {/* Related Tools Strip */}
        <RelatedToolsStrip currentTool="sign-pdf" />

        {/* Companion Blog Guide Link */}
        <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <BookOpen className="w-5 h-5 text-indigo-400 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-bold text-white">
                Need a complete walkthrough on signing contracts without Adobe Acrobat?
              </p>
              <p className="text-xs text-slate-400 mt-0.5">
                Read our step-by-step guide covering drawn vs. uploaded signatures, scanned PDFs, and privacy tips.
              </p>
            </div>
          </div>
          <Link
            href="/blog/how-to-sign-a-pdf-online-for-free-without-adobe-acrobat"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-600/20 hover:bg-indigo-600 text-indigo-300 hover:text-white border border-indigo-500/40 text-xs font-semibold transition shrink-0"
          >
            <span>Read the full guide</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* SEO Guide Content */}
        <ToolSeoContent
          toolName="Sign PDF Online Tool"
          aboutParagraphs={[
            "Our free online Sign PDF & Digital Signature Maker lets you add a handwritten, typed, or image signature to any PDF document directly inside your web browser—without installing Adobe Acrobat or uploading private contracts to cloud servers. Using PDF.js to render crisp page previews and pdf-lib to embed transparent PNG signatures onto the exact coordinates you choose, every byte stays strictly on your own device.",
            "Whether you are signing a rental lease, freelance NDA, job offer letter, invoice, or multi-page scanned form, you can navigate across pages, drag and resize your signature freely on desktop or mobile, and download a clean, watermark-free signed PDF in seconds.",
          ]}
          howToSteps={[
            {
              title: "Upload Your PDF Document",
              detail:
                "Drag and drop any PDF contract, invoice, or scanned form into the box above to preview pages immediately in your browser.",
            },
            {
              title: "Draw, Upload, or Type Your Signature",
              detail:
                "Sketch your signature on the HTML5 canvas pad, upload a transparent PNG/JPG (with optional white background removal), or generate a clean typed signature.",
            },
            {
              title: "Position & Download Signed PDF",
              detail:
                "Drag and resize the signature anywhere on any page, then click Download Signed PDF to embed it cleanly with pdf-lib.",
            },
          ]}
          highlights={[
            "100% browser-local PDF signing via PDF.js and pdf-lib—zero uploads and zero watermarks.",
            "Supports drawing with mouse or touch, uploading scanned/PNG signatures, and typed cursive signatures.",
            "Multi-page navigation lets you sign initials or full signatures on multiple pages of the same document.",
            "Preserves original text, formatting, and image quality on both digital and scanned PDFs.",
          ]}
        />

        {/* Visible FAQs + FAQPage JSON-LD */}
        <ToolFaqSection faqs={SIGN_PDF_FAQS} />
      </div>
    </div>
  );
}
