export interface TaxableSlab {
  min: number;
  max: number | null;
  rate: number; // percentage, e.g. 10, 12, 20
  label?: string;
}

export interface InternationalTaxSlabResult {
  min: number;
  max: number | null;
  rate: number;
  label?: string;
  taxableAmount: number;
  annualTaxAmount: number;
}

export interface InternationalAnnualTaxResult {
  countryCode: "US" | "IN" | "UK" | "AE";
  taxYearLabel: string;
  annualGross: number;
  deductionOrAllowance: number;
  deductionLabel: string;
  taxableIncome: number;
  slabAnnualTax: number;
  rebateAmount: number;
  rebateApplied: boolean;
  cessAmount: number;
  cessRate: number;
  totalAnnualTax: number;
  marginalRate: number;
  breakdown: InternationalTaxSlabResult[];
}

// ============================================================================
// US Federal Income Tax — Single Filer, Tax Year 2026
// ============================================================================
export const US_2026_STANDARD_DEDUCTION = 16_100;

export const US_2026_SINGLE_SLABS: TaxableSlab[] = [
  { min: 0, max: 12_400, rate: 10 },
  { min: 12_400, max: 50_400, rate: 12 },
  { min: 50_400, max: 105_700, rate: 22 },
  { min: 105_700, max: 201_775, rate: 24 },
  { min: 201_775, max: 256_225, rate: 32 },
  { min: 256_225, max: 640_600, rate: 35 },
  { min: 640_600, max: null, rate: 37 },
];

// ============================================================================
// India Income Tax — New Regime (Salaried), FY 2026-27
// ============================================================================
export const INDIA_FY_2026_27_STANDARD_DEDUCTION = 75_000;
export const INDIA_FY_2026_27_REBATE_87A_LIMIT = 1_200_000;
export const INDIA_CESS_RATE = 0.04;

export const INDIA_FY_2026_27_SLABS: TaxableSlab[] = [
  { min: 0, max: 400_000, rate: 0, label: "Up to ₹4L" },
  { min: 400_000, max: 800_000, rate: 5, label: "₹4L – ₹8L" },
  { min: 800_000, max: 1_200_000, rate: 10, label: "₹8L – ₹12L" },
  { min: 1_200_000, max: 1_600_000, rate: 15, label: "₹12L – ₹16L" },
  { min: 1_600_000, max: 2_000_000, rate: 20, label: "₹16L – ₹20L" },
  { min: 2_000_000, max: 2_400_000, rate: 25, label: "₹20L – ₹24L" },
  { min: 2_400_000, max: null, rate: 30, label: "Above ₹24L" },
];

// ============================================================================
// UK Income Tax — England / Wales / NI, 2026/27
// ============================================================================
export const UK_2026_27_BASE_PERSONAL_ALLOWANCE = 12_570;
export const UK_2026_27_PA_TAPER_THRESHOLD = 100_000;

export const UK_2026_27_TAXABLE_SLABS: TaxableSlab[] = [
  { min: 0, max: 37_700, rate: 20, label: "Basic Rate" },
  { min: 37_700, max: 125_140, rate: 40, label: "Higher Rate" },
  { min: 125_140, max: null, rate: 45, label: "Additional Rate" },
];

// ============================================================================
// UAE Personal Income Tax — 0%
// ============================================================================
export const UAE_TAX_SLABS: TaxableSlab[] = [
  { min: 0, max: null, rate: 0, label: "No personal income tax" },
];

function computeProgressiveSlabs(
  taxableIncome: number,
  slabs: TaxableSlab[]
): {
  slabAnnualTax: number;
  marginalRate: number;
  breakdown: InternationalTaxSlabResult[];
} {
  let slabAnnualTax = 0;
  let marginalRate = 0;

  const breakdown = slabs.map((slab) => {
    const upperBound = slab.max === null ? Infinity : slab.max;
    const taxableAmount =
      taxableIncome > slab.min
        ? Math.min(taxableIncome, upperBound) - slab.min
        : 0;
    const annualTaxAmount = (taxableAmount * slab.rate) / 100;

    if (taxableAmount > 0) {
      slabAnnualTax += annualTaxAmount;
      marginalRate = slab.rate;
    }

    return {
      min: slab.min,
      max: slab.max,
      rate: slab.rate,
      label: slab.label,
      taxableAmount,
      annualTaxAmount,
    };
  });

  return { slabAnnualTax, marginalRate, breakdown };
}

/**
 * Calculates US Federal Income Tax (Single Filer, Tax Year 2026).
 * Taxable Income = max(0, Gross Income - $16,100 Standard Deduction).
 */
export function calculateUSTaxDetails(
  annualGross: number
): InternationalAnnualTaxResult {
  const safeGross =
    Number.isFinite(annualGross) && annualGross > 0 ? annualGross : 0;
  const deduction = Math.min(safeGross, US_2026_STANDARD_DEDUCTION);
  const taxableIncome = Math.max(0, safeGross - US_2026_STANDARD_DEDUCTION);
  const { slabAnnualTax, marginalRate, breakdown } = computeProgressiveSlabs(
    taxableIncome,
    US_2026_SINGLE_SLABS
  );

  return {
    countryCode: "US",
    taxYearLabel: "Tax Year 2026",
    annualGross: safeGross,
    deductionOrAllowance: deduction,
    deductionLabel: "Standard Deduction (Single)",
    taxableIncome,
    slabAnnualTax,
    rebateAmount: 0,
    rebateApplied: false,
    cessAmount: 0,
    cessRate: 0,
    totalAnnualTax: slabAnnualTax,
    marginalRate,
    breakdown,
  };
}

export function calculateUSAnnualTax(annualGross: number): number {
  return calculateUSTaxDetails(annualGross).totalAnnualTax;
}

/**
 * Calculates India Income Tax (New Regime, Salaried, FY 2026-27).
 * - Standard Deduction: ₹75,000
 * - Rebate 87A: If Taxable Income <= ₹12,00,000, Tax = 0
 * - Health & Education Cess: 4% on tax after rebate
 */
export function calculateIndiaTaxDetails(
  annualGross: number
): InternationalAnnualTaxResult {
  const safeGross =
    Number.isFinite(annualGross) && annualGross > 0 ? annualGross : 0;
  const deduction = Math.min(safeGross, INDIA_FY_2026_27_STANDARD_DEDUCTION);
  const taxableIncome = Math.max(
    0,
    safeGross - INDIA_FY_2026_27_STANDARD_DEDUCTION
  );

  const { slabAnnualTax, marginalRate, breakdown } = computeProgressiveSlabs(
    taxableIncome,
    INDIA_FY_2026_27_SLABS
  );

  const rebateEligible =
    taxableIncome > 0 && taxableIncome <= INDIA_FY_2026_27_REBATE_87A_LIMIT;
  const rebateAmount = rebateEligible ? slabAnnualTax : 0;
  const rebateApplied = rebateEligible && slabAnnualTax > 0;
  const taxAfterRebate = Math.max(0, slabAnnualTax - rebateAmount);
  const cessAmount = taxAfterRebate * INDIA_CESS_RATE;
  const totalAnnualTax = taxAfterRebate + cessAmount;

  return {
    countryCode: "IN",
    taxYearLabel: "FY 2026-27",
    annualGross: safeGross,
    deductionOrAllowance: deduction,
    deductionLabel: "Standard Deduction (Salaried)",
    taxableIncome,
    slabAnnualTax,
    rebateAmount,
    rebateApplied,
    cessAmount,
    cessRate: INDIA_CESS_RATE * 100,
    totalAnnualTax,
    marginalRate: rebateEligible ? 0 : marginalRate,
    breakdown,
  };
}

export function calculateIndiaAnnualTax(annualGross: number): number {
  return calculateIndiaTaxDetails(annualGross).totalAnnualTax;
}

/**
 * Calculates UK Personal Allowance for 2026/27 (England/Wales/NI).
 * Base PA is £12,570. Reduced by £1 for every £2 earned over £100,000 (0 at £125,140).
 */
export function calculateUKPersonalAllowance(annualGross: number): number {
  if (!Number.isFinite(annualGross) || annualGross <= 0) {
    return UK_2026_27_BASE_PERSONAL_ALLOWANCE;
  }
  if (annualGross <= UK_2026_27_PA_TAPER_THRESHOLD) {
    return UK_2026_27_BASE_PERSONAL_ALLOWANCE;
  }
  const reduction = (annualGross - UK_2026_27_PA_TAPER_THRESHOLD) / 2;
  return Math.max(0, UK_2026_27_BASE_PERSONAL_ALLOWANCE - reduction);
}

/**
 * Calculates UK Income Tax (England/Wales/NI, 2026/27).
 * Taxable Income = max(0, Gross Income - Personal Allowance).
 * Brackets on Taxable Income: 20% (up to £37,700), 40% (£37,701–£125,140), 45% (above £125,140).
 */
export function calculateUKTaxDetails(
  annualGross: number
): InternationalAnnualTaxResult {
  const safeGross =
    Number.isFinite(annualGross) && annualGross > 0 ? annualGross : 0;
  const rawPA = calculateUKPersonalAllowance(safeGross);
  const appliedPA = Math.min(safeGross, rawPA);
  const taxableIncome = Math.max(0, safeGross - rawPA);

  const { slabAnnualTax, marginalRate, breakdown } = computeProgressiveSlabs(
    taxableIncome,
    UK_2026_27_TAXABLE_SLABS
  );

  return {
    countryCode: "UK",
    taxYearLabel: "2026/27",
    annualGross: safeGross,
    deductionOrAllowance: appliedPA,
    deductionLabel:
      safeGross > UK_2026_27_PA_TAPER_THRESHOLD
        ? "Personal Allowance (Tapered > £100k)"
        : "Personal Allowance",
    taxableIncome,
    slabAnnualTax,
    rebateAmount: 0,
    rebateApplied: false,
    cessAmount: 0,
    cessRate: 0,
    totalAnnualTax: slabAnnualTax,
    marginalRate,
    breakdown,
  };
}

export function calculateUKAnnualTax(annualGross: number): number {
  return calculateUKTaxDetails(annualGross).totalAnnualTax;
}

/**
 * Calculates UAE Personal Income Tax (0% for all incomes).
 */
export function calculateUAETaxDetails(
  annualGross: number
): InternationalAnnualTaxResult {
  const safeGross =
    Number.isFinite(annualGross) && annualGross > 0 ? annualGross : 0;
  return {
    countryCode: "AE",
    taxYearLabel: "",
    annualGross: safeGross,
    deductionOrAllowance: 0,
    deductionLabel: "Tax-Free Personal Income",
    taxableIncome: safeGross,
    slabAnnualTax: 0,
    rebateAmount: 0,
    rebateApplied: false,
    cessAmount: 0,
    cessRate: 0,
    totalAnnualTax: 0,
    marginalRate: 0,
    breakdown: [
      {
        min: 0,
        max: null,
        rate: 0,
        label: "No personal income tax",
        taxableAmount: safeGross,
        annualTaxAmount: 0,
      },
    ],
  };
}

export function calculateUAEAnnualTax(annualGross: number): number {
  return calculateUAETaxDetails(annualGross).totalAnnualTax;
}
