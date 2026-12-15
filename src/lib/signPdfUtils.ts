export interface UiSignatureRect {
  /** Top-left X in rendered CSS pixels */
  uiX: number;
  /** Top-left Y in rendered CSS pixels */
  uiY: number;
  /** Width in rendered CSS pixels */
  uiWidth: number;
  /** Height in rendered CSS pixels */
  uiHeight: number;
}

export interface PdfSignatureRect {
  /** Bottom-left X in PDF points */
  x: number;
  /** Bottom-left Y in PDF points */
  y: number;
  /** Width in PDF points */
  width: number;
  /** Height in PDF points */
  height: number;
}

export const RECOMMENDED_MAX_PDF_BYTES = 50 * 1024 * 1024; // 50 MB

/**
 * Converts a top-left UI overlay rectangle (in rendered CSS pixels) into
 * pdf-lib bottom-left PDF coordinates (in points):
 *   pdfY = pdfPageHeight - uiY_in_pts - sigHeight
 */
export function convertUiRectToPdfRect(params: {
  rect: UiSignatureRect;
  renderedWidth: number;
  renderedHeight: number;
  pdfPageWidth: number;
  pdfPageHeight: number;
}): PdfSignatureRect {
  const { rect, renderedWidth, renderedHeight, pdfPageWidth, pdfPageHeight } =
    params;

  if (
    renderedWidth <= 0 ||
    renderedHeight <= 0 ||
    pdfPageWidth <= 0 ||
    pdfPageHeight <= 0
  ) {
    return { x: 0, y: 0, width: 0, height: 0 };
  }

  const scaleX = pdfPageWidth / renderedWidth;
  const scaleY = pdfPageHeight / renderedHeight;

  const sigWidth = Math.min(pdfPageWidth, Math.max(1, rect.uiWidth * scaleX));
  const sigHeight = Math.min(
    pdfPageHeight,
    Math.max(1, rect.uiHeight * scaleY)
  );

  const uiXInPts = rect.uiX * scaleX;
  const uiYInPts = rect.uiY * scaleY;

  const rawPdfX = uiXInPts;
  const rawPdfY = pdfPageHeight - uiYInPts - sigHeight;

  const x = Math.min(Math.max(0, rawPdfX), Math.max(0, pdfPageWidth - sigWidth));
  const y = Math.min(
    Math.max(0, rawPdfY),
    Math.max(0, pdfPageHeight - sigHeight)
  );

  return { x, y, width: sigWidth, height: sigHeight };
}

/**
 * Clamps a signature's top-left UI position and size within the rendered page bounds.
 */
export function clampUiSignatureRect(
  rect: UiSignatureRect,
  pageWidth: number,
  pageHeight: number,
  minWidth = 48,
  minHeight = 20
): UiSignatureRect {
  if (pageWidth <= 0 || pageHeight <= 0) {
    return rect;
  }
  const uiWidth = Math.min(pageWidth, Math.max(minWidth, rect.uiWidth));
  const uiHeight = Math.min(pageHeight, Math.max(minHeight, rect.uiHeight));
  const uiX = Math.min(Math.max(0, rect.uiX), Math.max(0, pageWidth - uiWidth));
  const uiY = Math.min(
    Math.max(0, rect.uiY),
    Math.max(0, pageHeight - uiHeight)
  );

  return { uiX, uiY, uiWidth, uiHeight };
}

export function buildSignedPdfFilename(originalName: string): string {
  const base = originalName
    .replace(/\.pdf$/i, "")
    .replace(/[^a-zA-Z0-9 _-]/g, "")
    .trim();
  return `${base || "document"}-signed.pdf`;
}

export interface BoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Adaptive pixel filter for photographed paper signatures.
 * Removes white, off-white, and grey shadowed paper backgrounds while keeping
 * dark ink (and blue/red pen ink) sharp with smooth anti-aliased edges.
 * Preserves images that already have transparent backgrounds.
 */
export function removePaperBackgroundFromImageData(
  data: Uint8ClampedArray,
  width: number,
  height: number
): void {
  const pixelCount = width * height;
  if (pixelCount <= 0 || data.length < pixelCount * 4) return;

  // 1. Check if image is already transparent (e.g., an exported PNG signature)
  let transparentPixels = 0;
  const lumHistogram = new Uint32Array(256);

  for (let i = 0; i < pixelCount; i++) {
    const idx = i * 4;
    const a = data[idx + 3];
    if (a < 25) {
      transparentPixels++;
      continue;
    }
    const r = data[idx];
    const g = data[idx + 1];
    const b = data[idx + 2];
    const lum = Math.min(255, Math.round(0.299 * r + 0.587 * g + 0.114 * b));
    lumHistogram[lum]++;
  }

  // If >15% of pixels are already transparent, keep existing alpha untouched
  if (transparentPixels / pixelCount > 0.15) {
    return;
  }

  // 2. Estimate paper background luminance using the 80th percentile of opaque pixels
  // (robust against shadows, warm lighting, and thick dark signatures)
  const opaqueCount = Math.max(1, pixelCount - transparentPixels);
  const targetRank = Math.floor(opaqueCount * 0.8);
  let cumulative = 0;
  let paperLum = 235;
  for (let l = 0; l < 256; l++) {
    cumulative += lumHistogram[l];
    if (cumulative >= targetRank) {
      paperLum = l;
      break;
    }
  }

  // Clamp paper luminance to realistic paper range (handles dim grey photos ~135 up to bright white 255)
  const effectivePaperLum = Math.max(135, Math.min(255, paperLum));
  // Neutral pixels brighter than bgCutoff become completely transparent
  const bgCutoff = Math.max(115, effectivePaperLum - 32);
  // Pixels darker than inkFullCutoff remain 100% opaque ink
  const inkFullCutoff = Math.max(60, bgCutoff - 55);
  const featherSpan = Math.max(1, bgCutoff - inkFullCutoff);

  for (let i = 0; i < pixelCount; i++) {
    const idx = i * 4;
    const origAlpha = data[idx + 3];
    if (origAlpha === 0) continue;

    const r = data[idx];
    const g = data[idx + 1];
    const b = data[idx + 2];

    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    const maxCh = Math.max(r, g, b);
    const minCh = Math.min(r, g, b);
    const chroma = maxCh - minCh;

    // Colored pen ink (e.g., royal blue or red pen) has high chroma even if medium brightness
    const effectiveLum = chroma > 38 ? lum - chroma * 0.65 : lum;

    if (effectiveLum >= bgCutoff) {
      // Paper background -> fully transparent
      data[idx + 3] = 0;
    } else if (effectiveLum <= inkFullCutoff) {
      // Dark ink -> fully opaque, with subtle contrast boost against paper tint
      data[idx + 3] = origAlpha;
      const darkenFactor = 0.88;
      data[idx] = Math.max(0, Math.round(r * darkenFactor));
      data[idx + 1] = Math.max(0, Math.round(g * darkenFactor));
      data[idx + 2] = Math.max(0, Math.round(b * darkenFactor));
    } else {
      // Anti-aliased ink edge -> smooth alpha feathering
      const inkStrength = (bgCutoff - effectiveLum) / featherSpan;
      const smoothAlpha = Math.round(origAlpha * Math.pow(inkStrength, 0.85));
      data[idx + 3] = Math.min(255, Math.max(0, smoothAlpha));
    }
  }
}

/**
 * Finds the tight non-transparent bounding box around a signature with optional padding.
 */
export function findTrimmedBounds(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  pad = 10,
  alphaThreshold = 16
): BoundingBox | null {
  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const alpha = data[(y * width + x) * 4 + 3];
      if (alpha >= alphaThreshold) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX < minX || maxY < minY) {
    return null;
  }

  const cropX = Math.max(0, minX - pad);
  const cropY = Math.max(0, minY - pad);
  const cropW = Math.min(width - cropX, maxX - minX + 1 + pad * 2);
  const cropH = Math.min(height - cropY, maxY - minY + 1 + pad * 2);

  return { x: cropX, y: cropY, width: cropW, height: cropH };
}

export interface PdfTextCoords {
  x: number;
  y: number;
  size: number;
}

/**
 * Formats a Date object like "Dec 15, 2026".
 */
export function formatTodayDateLabel(date: Date = new Date()): string {
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

/**
 * Converts a UI top-left text overlay position & font size (CSS px) to pdf-lib
 * bottom-left PDF coordinates (points):
 *   pdfY = pdfPageHeight - uiY_in_pts - textHeight
 */
export function convertUiTextToPdfCoords(params: {
  uiX: number;
  uiY: number;
  uiFontSizePx: number;
  renderedWidth: number;
  renderedHeight: number;
  pdfPageWidth: number;
  pdfPageHeight: number;
}): PdfTextCoords {
  const {
    uiX,
    uiY,
    uiFontSizePx,
    renderedWidth,
    renderedHeight,
    pdfPageWidth,
    pdfPageHeight,
  } = params;

  if (
    renderedWidth <= 0 ||
    renderedHeight <= 0 ||
    pdfPageWidth <= 0 ||
    pdfPageHeight <= 0
  ) {
    return { x: 0, y: 0, size: 12 };
  }

  const scaleX = pdfPageWidth / renderedWidth;
  const scaleY = pdfPageHeight / renderedHeight;

  const size = Math.max(6, uiFontSizePx * scaleY);
  const textHeight = size;

  const uiXInPts = uiX * scaleX;
  const uiYInPts = uiY * scaleY;

  const rawPdfX = uiXInPts;
  const rawPdfY = pdfPageHeight - uiYInPts - textHeight;

  const x = Math.min(Math.max(0, rawPdfX), pdfPageWidth);
  const y = Math.min(
    Math.max(0, rawPdfY),
    Math.max(0, pdfPageHeight - textHeight)
  );

  return { x, y, size };
}

/**
 * Parses a #RRGGBB hex color into normalized [0..1] RGB components for pdf-lib's rgb().
 */
export function hexToPdfRgb(hex: string): { r: number; g: number; b: number } {
  const cleaned = hex.replace(/^#/, "").trim();
  if (!/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    return { r: 0.06, g: 0.09, b: 0.16 }; // default dark ink (#0f172a)
  }
  return {
    r: parseInt(cleaned.slice(0, 2), 16) / 255,
    g: parseInt(cleaned.slice(2, 4), 16) / 255,
    b: parseInt(cleaned.slice(4, 6), 16) / 255,
  };
}

/**
 * Normalizes smart punctuation and strips characters unsupported by WinAnsi StandardFonts
 * so pdf-lib's page.drawText never throws an encoding error.
 */
export function sanitizeWinAnsiText(input: string): string {
  return input
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/\u00A0/g, " ")
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, "")
    .trim();
}
