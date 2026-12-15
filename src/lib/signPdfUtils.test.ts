import { describe, it, expect } from "vitest";
import {
  convertUiRectToPdfRect,
  clampUiSignatureRect,
  buildSignedPdfFilename,
  removePaperBackgroundFromImageData,
  findTrimmedBounds,
  formatTodayDateLabel,
  convertUiTextToPdfCoords,
  hexToPdfRgb,
  sanitizeWinAnsiText,
} from "./signPdfUtils";

function createSolidImageData(
  width: number,
  height: number,
  r: number,
  g: number,
  b: number,
  a = 255
): Uint8ClampedArray {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    data[i * 4] = r;
    data[i * 4 + 1] = g;
    data[i * 4 + 2] = b;
    data[i * 4 + 3] = a;
  }
  return data;
}

function setPixel(
  data: Uint8ClampedArray,
  width: number,
  x: number,
  y: number,
  r: number,
  g: number,
  b: number,
  a = 255
) {
  const idx = (y * width + x) * 4;
  data[idx] = r;
  data[idx + 1] = g;
  data[idx + 2] = b;
  data[idx + 3] = a;
}

describe("signPdfUtils", () => {
  it("converts top-left UI coordinates to bottom-left PDF coordinates (1:1 scale)", () => {
    const res = convertUiRectToPdfRect({
      rect: { uiX: 100, uiY: 50, uiWidth: 160, uiHeight: 60 },
      renderedWidth: 612,
      renderedHeight: 792,
      pdfPageWidth: 612,
      pdfPageHeight: 792,
    });

    expect(res.x).toBeCloseTo(100, 4);
    expect(res.y).toBeCloseTo(792 - 50 - 60, 4); // 682
    expect(res.width).toBeCloseTo(160, 4);
    expect(res.height).toBeCloseTo(60, 4);
  });

  it("scales proportionally when UI canvas differs from PDF point dimensions", () => {
    // Rendered at 2x scale (1224 x 1584) vs US Letter (612 x 792)
    const res = convertUiRectToPdfRect({
      rect: { uiX: 200, uiY: 100, uiWidth: 320, uiHeight: 120 },
      renderedWidth: 1224,
      renderedHeight: 1584,
      pdfPageWidth: 612,
      pdfPageHeight: 792,
    });

    expect(res.x).toBeCloseTo(100, 4);
    expect(res.y).toBeCloseTo(682, 4);
    expect(res.width).toBeCloseTo(160, 4);
    expect(res.height).toBeCloseTo(60, 4);
  });

  it("maps bottom-right UI corner accurately to bottom-right PDF origin", () => {
    const res = convertUiRectToPdfRect({
      rect: { uiX: 452, uiY: 732, uiWidth: 160, uiHeight: 60 },
      renderedWidth: 612,
      renderedHeight: 792,
      pdfPageWidth: 612,
      pdfPageHeight: 792,
    });

    expect(res.x).toBeCloseTo(452, 4);
    expect(res.y).toBeCloseTo(0, 4);
  });

  it("clamps dragged/resized UI signature rectangles inside page bounds", () => {
    const clamped = clampUiSignatureRect(
      { uiX: 550, uiY: -20, uiWidth: 200, uiHeight: 80 },
      600,
      800
    );
    expect(clamped.uiX).toBe(400);
    expect(clamped.uiY).toBe(0);
    expect(clamped.uiWidth).toBe(200);
    expect(clamped.uiHeight).toBe(80);
  });

  it("builds clean signed PDF filenames", () => {
    expect(buildSignedPdfFilename("rental-agreement.pdf")).toBe(
      "rental-agreement-signed.pdf"
    );
    expect(buildSignedPdfFilename("Offer Letter (Final).PDF")).toBe(
      "Offer Letter Final-signed.pdf"
    );
  });

  it("removes white and shadowed grey paper backgrounds while keeping dark ink opaque", () => {
    // 20x10 shadowed grey paper photo (rgb 175, 173, 170) with dark ink stroke in center
    const w = 20;
    const h = 10;
    const data = createSolidImageData(w, h, 175, 173, 170, 255);
    for (let x = 5; x <= 14; x++) {
      setPixel(data, w, x, 5, 25, 30, 40, 255);
    }

    removePaperBackgroundFromImageData(data, w, h);

    // Paper corner pixel should become fully transparent
    expect(data[3]).toBe(0);
    // Dark ink pixel should stay opaque
    expect(data[(5 * w + 8) * 4 + 3]).toBe(255);

    // Trimming should tightly crop around the ink stroke
    const bounds = findTrimmedBounds(data, w, h, 2);
    expect(bounds).toEqual({ x: 3, y: 3, width: 14, height: 5 });
  });

  it("preserves blue ballpoint ink on off-white paper", () => {
    const w = 10;
    const h = 10;
    const data = createSolidImageData(w, h, 235, 232, 225, 255);
    setPixel(data, w, 4, 4, 25, 75, 210, 255); // blue pen stroke

    removePaperBackgroundFromImageData(data, w, h);

    expect(data[3]).toBe(0); // paper removed
    expect(data[(4 * w + 4) * 4 + 3]).toBe(255); // blue ink preserved
  });

  it("preserves already-transparent PNG signatures untouched", () => {
    const w = 10;
    const h = 10;
    const data = createSolidImageData(w, h, 0, 0, 0, 0);
    setPixel(data, w, 5, 5, 220, 220, 220, 255); // light ink on transparent PNG

    removePaperBackgroundFromImageData(data, w, h);

    expect(data[(5 * w + 5) * 4 + 3]).toBe(255);
  });

  it("formats today's date cleanly as 'Mon D, YYYY'", () => {
    const formatted = formatTodayDateLabel(new Date("2026-12-15T12:00:00Z"));
    expect(formatted).toBe("Dec 15, 2026");
  });

  it("converts UI top-left text coordinates accurately to PDF bottom-left coordinates", () => {
    const res = convertUiTextToPdfCoords({
      uiX: 100,
      uiY: 200,
      uiFontSizePx: 16,
      renderedWidth: 612,
      renderedHeight: 792,
      pdfPageWidth: 612,
      pdfPageHeight: 792,
    });
    expect(res.x).toBeCloseTo(100, 4);
    expect(res.size).toBeCloseTo(16, 4);
    expect(res.y).toBeCloseTo(792 - 200 - 16, 4); // 576
  });

  it("converts hex colors to normalized RGB and sanitizes WinAnsi text", () => {
    const blue = hexToPdfRgb("#1e3a8a");
    expect(blue.r).toBeCloseTo(0x1e / 255, 3);
    expect(blue.g).toBeCloseTo(0x3a / 255, 3);
    expect(blue.b).toBeCloseTo(0x8a / 255, 3);
    expect(sanitizeWinAnsiText("John\u2019s ID \u2014 42101")).toBe(
      "John's ID - 42101"
    );
  });
});
