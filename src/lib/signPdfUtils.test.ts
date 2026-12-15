import { describe, it, expect } from "vitest";
import {
  convertUiRectToPdfRect,
  clampUiSignatureRect,
  buildSignedPdfFilename,
} from "./signPdfUtils";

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
});
