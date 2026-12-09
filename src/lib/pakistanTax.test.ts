import { describe, it, expect } from "vitest";
import {
  calculatePakistanAnnualTax,
  calculatePakistanSalaryTax,
  PAKISTAN_FY_2026_27_SLABS,
} from "./pakistanTax";

describe("Pakistan Income Tax Slabs — FY 2026-27", () => {
  it("contains all 8 official FY 2026-27 salaried slabs", () => {
    expect(PAKISTAN_FY_2026_27_SLABS).toHaveLength(8);
  });

  it("returns 0 tax for income up to 600,000/year (50,000/month)", () => {
    expect(calculatePakistanAnnualTax(0)).toBe(0);
    expect(calculatePakistanAnnualTax(600_000)).toBe(0);
    expect(calculatePakistanSalaryTax(50_000).roundedMonthlyTax).toBe(0);
  });

  it("Monthly Income 100,000 -> Monthly Tax is 500", () => {
    const result = calculatePakistanSalaryTax(100_000);
    expect(result.annualGross).toBe(1_200_000);
    expect(result.annualTax).toBe(6_000);
    expect(result.monthlyTax).toBe(500);
    expect(result.roundedMonthlyTax).toBe(500);
  });

  it("Monthly Income 175,000 -> Monthly Tax is 8,750", () => {
    const result = calculatePakistanSalaryTax(175_000);
    expect(result.annualGross).toBe(2_100_000);
    expect(result.annualTax).toBe(105_000);
    expect(result.monthlyTax).toBe(8_750);
    expect(result.roundedMonthlyTax).toBe(8_750);
  });

  it("Monthly Income 200,000 -> Monthly Tax is 13,000", () => {
    const result = calculatePakistanSalaryTax(200_000);
    expect(result.annualGross).toBe(2_400_000);
    expect(result.annualTax).toBe(156_000);
    expect(result.monthlyTax).toBe(13_000);
    expect(result.roundedMonthlyTax).toBe(13_000);
  });

  it("Monthly Income 300,000 -> Monthly Tax is 34,667 (rounded)", () => {
    const result = calculatePakistanSalaryTax(300_000);
    expect(result.annualGross).toBe(3_600_000);
    expect(result.annualTax).toBe(416_000);
    expect(result.roundedMonthlyTax).toBe(34_667);
  });

  it("Monthly Income 500,000 -> Monthly Tax is 92,000", () => {
    const result = calculatePakistanSalaryTax(500_000);
    expect(result.annualGross).toBe(6_000_000);
    expect(result.annualTax).toBe(1_104_000);
    expect(result.monthlyTax).toBe(92_000);
    expect(result.roundedMonthlyTax).toBe(92_000);
  });

  it("applies top 35% slab above 7,000,000 with NO surcharge", () => {
    // Annual 12,000,000 (1,000,000/month): 1,424,000 + 35% of 5,000,000 = 3,174,000 (no surcharge)
    const result = calculatePakistanSalaryTax(1_000_000);
    expect(result.annualTax).toBe(3_174_000);
    expect(result.roundedMonthlyTax).toBe(264_500);
  });
});
