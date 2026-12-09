import { describe, it, expect } from "vitest";
import {
  calculateUSAnnualTax,
  calculateUSTaxDetails,
  calculateIndiaAnnualTax,
  calculateIndiaTaxDetails,
  calculateUKAnnualTax,
  calculateUKPersonalAllowance,
  calculateUKTaxDetails,
  calculateUAEAnnualTax,
} from "./internationalTax";

describe("US Federal Income Tax — Single Filer, Tax Year 2026", () => {
  it("returns 0 tax for income up to the $16,100 standard deduction", () => {
    expect(calculateUSAnnualTax(0)).toBe(0);
    expect(calculateUSAnnualTax(16_100)).toBe(0);
  });

  it("US: 84,000 -> 9,650", () => {
    const details = calculateUSTaxDetails(84_000);
    expect(details.deductionOrAllowance).toBe(16_100);
    expect(details.taxableIncome).toBe(67_900);
    expect(details.totalAnnualTax).toBe(9_650);
    expect(calculateUSAnnualTax(84_000)).toBe(9_650);
  });

  it("US: 50,000 -> 3,820", () => {
    const details = calculateUSTaxDetails(50_000);
    expect(details.deductionOrAllowance).toBe(16_100);
    expect(details.taxableIncome).toBe(33_900);
    expect(details.totalAnnualTax).toBe(3_820);
    expect(calculateUSAnnualTax(50_000)).toBe(3_820);
  });
});

describe("India Income Tax — New Regime (Salaried), FY 2026-27", () => {
  it("returns 0 tax for income up to standard deduction + 0% slab", () => {
    expect(calculateIndiaAnnualTax(0)).toBe(0);
    expect(calculateIndiaAnnualTax(475_000)).toBe(0);
  });

  it("India: 1,275,000 -> 0 (Rebate 87A on ₹12L taxable income)", () => {
    const details = calculateIndiaTaxDetails(1_275_000);
    expect(details.deductionOrAllowance).toBe(75_000);
    expect(details.taxableIncome).toBe(1_200_000);
    expect(details.rebateApplied).toBe(true);
    expect(details.cessAmount).toBe(0);
    expect(details.totalAnnualTax).toBe(0);
    expect(calculateIndiaAnnualTax(1_275_000)).toBe(0);
  });

  it("India: 1,500,000 -> 97,500 (including 4% cess)", () => {
    const details = calculateIndiaTaxDetails(1_500_000);
    expect(details.taxableIncome).toBe(1_425_000);
    expect(details.slabAnnualTax).toBe(93_750);
    expect(details.cessAmount).toBe(3_750);
    expect(details.totalAnnualTax).toBe(97_500);
    expect(calculateIndiaAnnualTax(1_500_000)).toBe(97_500);
  });

  it("India: 2,400,000 -> 292,500 (including 4% cess)", () => {
    const details = calculateIndiaTaxDetails(2_400_000);
    expect(details.taxableIncome).toBe(2_325_000);
    expect(details.slabAnnualTax).toBe(281_250);
    expect(details.cessAmount).toBe(11_250);
    expect(details.totalAnnualTax).toBe(292_500);
    expect(calculateIndiaAnnualTax(2_400_000)).toBe(292_500);
  });
});

describe("UK Income Tax — England/Wales/NI, 2026/27", () => {
  it("tapers Personal Allowance above £100,000 to £0 at £125,140", () => {
    expect(calculateUKPersonalAllowance(54_000)).toBe(12_570);
    expect(calculateUKPersonalAllowance(100_000)).toBe(12_570);
    expect(calculateUKPersonalAllowance(110_000)).toBe(7_570);
    expect(calculateUKPersonalAllowance(125_140)).toBe(0);
    expect(calculateUKPersonalAllowance(150_000)).toBe(0);
  });

  it("UK: 54,000 -> 9,032", () => {
    const details = calculateUKTaxDetails(54_000);
    expect(details.deductionOrAllowance).toBe(12_570);
    expect(details.taxableIncome).toBe(41_430);
    expect(details.totalAnnualTax).toBe(9_032);
    expect(calculateUKAnnualTax(54_000)).toBe(9_032);
  });

  it("UK: 110,000 -> 33,432 (with Personal Allowance tapered to £7,570)", () => {
    const details = calculateUKTaxDetails(110_000);
    expect(details.deductionOrAllowance).toBe(7_570);
    expect(details.taxableIncome).toBe(102_430);
    expect(details.totalAnnualTax).toBe(33_432);
    expect(calculateUKAnnualTax(110_000)).toBe(33_432);
  });
});

describe("UAE Personal Income Tax", () => {
  it("UAE: Any amount -> 0", () => {
    expect(calculateUAEAnnualTax(0)).toBe(0);
    expect(calculateUAEAnnualTax(120_000)).toBe(0);
    expect(calculateUAEAnnualTax(1_000_000)).toBe(0);
    expect(calculateUAEAnnualTax(50_000_000)).toBe(0);
  });
});
