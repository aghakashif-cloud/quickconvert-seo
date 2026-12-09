import type { Metadata } from "next";

const title = "Free Income Tax & Property Tax Calculator (FY 2026-27)";
const description =
  "Calculate your income tax easily with our free calculator. Includes updated FY 2026-27 slabs for Pakistan, plus basic estimates for India, US, UK, and UAE.";
const url = "https://www.quickconvertseo.com/tools/tax-calculator";

export const metadata: Metadata = {
  title,
  description,
  alternates: {
    canonical: url,
  },
  openGraph: {
    title,
    description,
    url,
    siteName: "QuickConvertSEO",
    type: "website",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: title,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    images: ["/og-image.png"],
  },
};

export default function TaxCalculatorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
