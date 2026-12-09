export interface PakistanTaxSlab {
  min: number;
  max: number | null;
  fixedTax: number;
  rate: number; // percentage, e.g. 1, 11, 20, 25, 29, 32, 35
  label?: string;
}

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
 * Calculates annual Pakistan salaried income tax for FY 2026-27 (no surcharge).
 * Formula: fixedTax + (rate / 100) * (annualIncome - slab.min)
 */
export function calculatePakistanAnnualTax(annualIncome: number): number {
  if (!Number.isFinite(annualIncome) || annualIncome <= 600_000) {
    return 0;
  }

  for (let i = PAKISTAN_FY_2026_27_SLABS.length - 1; i >= 0; i--) {
    const slab = PAKISTAN_FY_2026_27_SLABS[i];
    if (annualIncome > slab.min) {
      return slab.fixedTax + ((annualIncome - slab.min) * slab.rate) / 100;
    }
  }

  return 0;
}

export interface PakistanSalaryTaxSummary {
  monthlyGross: number;
  annualGross: number;
  annualTax: number;
  monthlyTax: number;
  roundedMonthlyTax: number;
  annualNet: number;
  monthlyNet: number;
  effectiveRate: number;
  marginalRate: number;
}

/**
 * Computes monthly & annual Pakistan salary tax for FY 2026-27 from monthly taxable income.
 */
export function calculatePakistanSalaryTax(
  monthlyIncome: number
): PakistanSalaryTaxSummary {
  const safeMonthly =
    Number.isFinite(monthlyIncome) && monthlyIncome > 0 ? monthlyIncome : 0;
  const annualGross = safeMonthly * 12;
  const annualTax = calculatePakistanAnnualTax(annualGross);
  const monthlyTax = annualTax / 12;
  const annualNet = Math.max(0, annualGross - annualTax);

  let marginalRate = 0;
  for (let i = PAKISTAN_FY_2026_27_SLABS.length - 1; i >= 0; i--) {
    if (annualGross > PAKISTAN_FY_2026_27_SLABS[i].min) {
      marginalRate = PAKISTAN_FY_2026_27_SLABS[i].rate;
      break;
    }
  }

  return {
    monthlyGross: safeMonthly,
    annualGross,
    annualTax,
    monthlyTax,
    roundedMonthlyTax: Math.round(monthlyTax),
    annualNet,
    monthlyNet: annualNet / 12,
    effectiveRate: annualGross > 0 ? (annualTax / annualGross) * 100 : 0,
    marginalRate,
  };
}
