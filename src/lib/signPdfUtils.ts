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
