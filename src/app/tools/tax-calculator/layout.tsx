import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({
    title: "Free Income Tax & Property Tax Calculator (FY 2026-27)",
    description: "Calculate your income tax easily with our free calculator. Includes updated FY 2026-27 slabs for Pakistan, plus estimates for India, US, UK, and UAE.",
    path: "/tools/tax-calculator",
  });
}

export default function TaxCalculatorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
