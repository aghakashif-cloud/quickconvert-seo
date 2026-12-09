export type PakistanTaxYear = "2026-27" | "2025-26";

export interface PakistanTaxSlab {
  min: number;
  max: number | null;
  fixedTax: number;
  rate: number; // percentage, e.g. 1, 11, 20, 23, 25, 29, 30, 32, 35
  label?: string;
}

export const PAKISTAN_TAX_YEAR_OPTIONS: Array<{
  value: PakistanTaxYear;
  label: string;
  shortLabel: string;
  regimeNote: string;
}> = [
  {
    value: "2026-27",
    label: "FY 2026-27 (current)",
    shortLabel: "FY 2026-27",
    regimeNote: "FY 2026-27 Salaried Income Tax Slabs (PKR / Year • No Surcharge)",
  },
  {
    value: "2025-26",
    label: "FY 2025-26",
    shortLabel: "FY 2025-26",
    regimeNote: "FY 2025-26 Salaried Income Tax Slabs (PKR / Year • 9% Surcharge > 10M)",
  },
];

/**
 * Pakistan Salaried Individual Income Tax Slabs — FY 2026-27 (PKR / Year).
 * Tax = fixedTax + (rate / 100) * (annualIncome - min).
 * Surcharge is completely removed/ignored.
 */
export const PAKISTAN_FY_2026_27_SLABS: PakistanTaxSlab[] = [
  { min: 0, max: 600_000, fixedTax: 0, rate: 0, label: "Tax-free threshold" },
  { min: 600_000, max: 1_200_000, fixedTax: 0, rate: 1 },
  { min: 1_200_000, max: 2_200_000, fixedTax: 6_000, rate: 11 },
  { min: 2_200_000, max: 3_200_000, fixedTax: 116_000, rate: 20 },
  { min: 3_200_000, max: 4_100_000, fixedTax: 316_000, rate: 25 },
  { min: 4_100_000, max: 5_600_000, fixedTax: 541_000, rate: 29 },
  { min: 5_600_000, max: 7_000_000, fixedTax: 976_000, rate: 32 },
  { min: 7_000_000, max: null, fixedTax: 1_424_000, rate: 35 },
];

/**
 * Pakistan Salaried Individual Income Tax Slabs — FY 2025-26 (PKR / Year).
 * Tax = fixedTax + (rate / 100) * (annualIncome - min).
 * Surcharge Rule: If Annual Income > 10,000,000 PKR, apply a 9% surcharge on total tax.
 */
export const PAKISTAN_FY_2025_26_SLABS: PakistanTaxSlab[] = [
  { min: 0, max: 600_000, fixedTax: 0, rate: 0, label: "Tax-free threshold" },
  { min: 600_000, max: 1_200_000, fixedTax: 0, rate: 1 },
  { min: 1_200_000, max: 2_200_000, fixedTax: 6_000, rate: 11 },
  { min: 2_200_000, max: 3_200_000, fixedTax: 116_000, rate: 23 },
  { min: 3_200_000, max: 4_100_000, fixedTax: 346_000, rate: 30 },
  { min: 4_100_000, max: null, fixedTax: 616_000, rate: 35 },
];

export const FY_2025_26_SURCHARGE_THRESHOLD = 10_000_000;
export const FY_2025_26_SURCHARGE_RATE = 0.09;

export function getPakistanSlabsForYear(
  taxYear: PakistanTaxYear = "2026-27"
): PakistanTaxSlab[] {
  return taxYear === "2025-26"
    ? PAKISTAN_FY_2025_26_SLABS
    : PAKISTAN_FY_2026_27_SLABS;
}

export interface PakistanAnnualTaxBreakdown {
  baseAnnualTax: number;
  surchargeAmount: number;
  totalAnnualTax: number;
  surchargeApplied: boolean;
  marginalRate: number;
}

/**
 * Calculates Pakistan annual salaried income tax for FY 2026-27 or FY 2025-26.
 * Applies 9% surcharge ONLY for FY 2025-26 when annualIncome > 10,000,000 PKR.
 */
export function calculatePakistanTaxDetails(
  annualIncome: number,
  taxYear: PakistanTaxYear = "2026-27"
): PakistanAnnualTaxBreakdown {
  if (!Number.isFinite(annualIncome) || annualIncome <= 600_000) {
    return {
      baseAnnualTax: 0,
      surchargeAmount: 0,
      totalAnnualTax: 0,
      surchargeApplied: false,
      marginalRate: 0,
    };
  }

  const slabs = getPakistanSlabsForYear(taxYear);
  let baseAnnualTax = 0;
  let marginalRate = 0;

  for (let i = slabs.length - 1; i >= 0; i--) {
    const slab = slabs[i];
    if (annualIncome > slab.min) {
      baseAnnualTax = slab.fixedTax + ((annualIncome - slab.min) * slab.rate) / 100;
      marginalRate = slab.rate;
      break;
    }
  }

  const surchargeApplied =
    taxYear === "2025-26" && annualIncome > FY_2025_26_SURCHARGE_THRESHOLD;
  const surchargeAmount = surchargeApplied
    ? baseAnnualTax * FY_2025_26_SURCHARGE_RATE
    : 0;

  return {
    baseAnnualTax,
    surchargeAmount,
    totalAnnualTax: baseAnnualTax + surchargeAmount,
    surchargeApplied,
    marginalRate,
  };
}

/**
 * Calculates total annual Pakistan salaried income tax for the given tax year.
 */
export function calculatePakistanAnnualTax(
  annualIncome: number,
  taxYear: PakistanTaxYear = "2026-27"
): number {
  return calculatePakistanTaxDetails(annualIncome, taxYear).totalAnnualTax;
}

export interface PakistanSalaryTaxSummary {
  taxYear: PakistanTaxYear;
  monthlyGross: number;
  annualGross: number;
  baseAnnualTax: number;
  surchargeAmount: number;
  surchargeApplied: boolean;
  annualTax: number;
  monthlyTax: number;
  roundedMonthlyTax: number;
  annualNet: number;
  monthlyNet: number;
  effectiveRate: number;
  marginalRate: number;
}

/**
 * Computes monthly & annual Pakistan salary tax for FY 2026-27 or FY 2025-26.
 */
export function calculatePakistanSalaryTax(
  monthlyIncome: number,
  taxYear: PakistanTaxYear = "2026-27"
): PakistanSalaryTaxSummary {
  const safeMonthly =
    Number.isFinite(monthlyIncome) && monthlyIncome > 0 ? monthlyIncome : 0;
  const annualGross = safeMonthly * 12;
  const {
    baseAnnualTax,
    surchargeAmount,
    totalAnnualTax,
    surchargeApplied,
    marginalRate,
  } = calculatePakistanTaxDetails(annualGross, taxYear);

  const monthlyTax = totalAnnualTax / 12;
  const annualNet = Math.max(0, annualGross - totalAnnualTax);

  return {
    taxYear,
    monthlyGross: safeMonthly,
    annualGross,
    baseAnnualTax,
    surchargeAmount,
    surchargeApplied,
    annualTax: totalAnnualTax,
    monthlyTax,
    roundedMonthlyTax: Math.round(monthlyTax),
    annualNet,
    monthlyNet: annualNet / 12,
    effectiveRate: annualGross > 0 ? (totalAnnualTax / annualGross) * 100 : 0,
    marginalRate,
  };
}
