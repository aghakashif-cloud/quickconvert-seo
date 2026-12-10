import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({
    title: "Free Percentage Calculator Online - Simple & Fast",
    description: "Calculate percentages instantly. Find what X is of Y, percentage increase/decrease, and more with our free online percentage calculator.",
    path: "/tools/percentage-calculator",
  });
}

export default function PercentageCalculatorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
