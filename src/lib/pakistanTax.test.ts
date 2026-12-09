import { describe, it, expect } from "vitest";
import {
  calculatePakistanAnnualTax,
  calculatePakistanSalaryTax,
  PAKISTAN_FY_2026_27_SLABS,
  PAKISTAN_FY_2025_26_SLABS,
} from "./pakistanTax";

describe("Pakistan Income Tax Slabs — FY 2026-27", () => {
  it("contains all 8 official FY 2026-27 salaried slabs", () => {
    expect(PAKISTAN_FY_2026_27_SLABS).toHaveLength(8);
  });

  it("returns 0 tax for income up to 600,000/year (50,000/month)", () => {
    expect(calculatePakistanAnnualTax(0, "2026-27")).toBe(0);
    expect(calculatePakistanAnnualTax(600_000, "2026-27")).toBe(0);
    expect(calculatePakistanSalaryTax(50_000, "2026-27").roundedMonthlyTax).toBe(0);
  });

  it("FY2026-27: 100,000/m -> 500/m", () => {
    const result = calculatePakistanSalaryTax(100_000, "2026-27");
    expect(result.annualTax).toBe(6_000);
    expect(result.roundedMonthlyTax).toBe(500);
  });

  it("FY2026-27: 175,000/m -> 8,750/m", () => {
    const result = calculatePakistanSalaryTax(175_000, "2026-27");
    expect(result.annualTax).toBe(105_000);
    expect(result.roundedMonthlyTax).toBe(8_750);
  });

  it("FY2026-27: 200,000/m -> 13,000/m", () => {
    const result = calculatePakistanSalaryTax(200_000, "2026-27");
    expect(result.annualTax).toBe(156_000);
    expect(result.roundedMonthlyTax).toBe(13_000);
  });

  it("FY2026-27: 300,000/m -> 34,667/m (rounded)", () => {
    const result = calculatePakistanSalaryTax(300_000, "2026-27");
    expect(result.annualTax).toBe(416_000);
    expect(result.roundedMonthlyTax).toBe(34_667);
  });

  it("FY2026-27: 500,000/m -> 92,000/m", () => {
    const result = calculatePakistanSalaryTax(500_000, "2026-27");
    expect(result.annualTax).toBe(1_104_000);
    expect(result.roundedMonthlyTax).toBe(92_000);
  });

  it("FY2026-27: applies top 35% slab above 7,000,000 with NO surcharge", () => {
    const result = calculatePakistanSalaryTax(1_000_000, "2026-27");
    expect(result.surchargeApplied).toBe(false);
    expect(result.surchargeAmount).toBe(0);
    expect(result.annualTax).toBe(3_174_000);
    expect(result.roundedMonthlyTax).toBe(264_500);
  });
});

describe("Pakistan Income Tax Slabs — FY 2025-26", () => {
  it("contains all 6 official FY 2025-26 salaried slabs", () => {
    expect(PAKISTAN_FY_2025_26_SLABS).toHaveLength(6);
  });

  it("FY2025-26: 100,000/m -> 500/m", () => {
    const result = calculatePakistanSalaryTax(100_000, "2025-26");
    expect(result.annualTax).toBe(6_000);
    expect(result.roundedMonthlyTax).toBe(500);
  });

  it("FY2025-26: 175,000/m -> 8,750/m", () => {
    const result = calculatePakistanSalaryTax(175_000, "2025-26");
    expect(result.annualTax).toBe(105_000);
    expect(result.roundedMonthlyTax).toBe(8_750);
  });

  it("FY2025-26: 200,000/m -> 13,500/m", () => {
    const result = calculatePakistanSalaryTax(200_000, "2025-26");
    expect(result.annualTax).toBe(162_000);
    expect(result.roundedMonthlyTax).toBe(13_500);
  });

  it("FY2025-26: 300,000/m -> 38,833/m (rounded)", () => {
    const result = calculatePakistanSalaryTax(300_000, "2025-26");
    expect(result.annualTax).toBe(466_000);
    expect(result.roundedMonthlyTax).toBe(38_833);
  });

  it("FY2025-26: 500,000/m -> 106,750/m", () => {
    const result = calculatePakistanSalaryTax(500_000, "2025-26");
    expect(result.surchargeApplied).toBe(false);
    expect(result.annualTax).toBe(1_281_000);
    expect(result.roundedMonthlyTax).toBe(106_750);
  });

  it("FY2025-26: 900,000/m -> 268,958/m (with 9% surcharge above 10,000,000/yr)", () => {
    const result = calculatePakistanSalaryTax(900_000, "2025-26");
    expect(result.annualGross).toBe(10_800_000);
    expect(result.baseAnnualTax).toBe(2_961_000);
    expect(result.surchargeApplied).toBe(true);
    expect(result.surchargeAmount).toBeCloseTo(266_490, 2);
    expect(result.annualTax).toBeCloseTo(3_227_490, 2);
    expect(result.roundedMonthlyTax).toBe(268_958);
  });

  it("FY2025-26: does NOT apply 9% surcharge at exact 10,000,000/yr boundary", () => {
    const result = calculatePakistanSalaryTax(10_000_000 / 12, "2025-26");
    expect(result.surchargeApplied).toBe(false);
    expect(result.surchargeAmount).toBe(0);
    expect(result.annualTax).toBe(2_681_000);
  });
});
