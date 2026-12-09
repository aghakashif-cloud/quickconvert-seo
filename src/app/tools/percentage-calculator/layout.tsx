import type { Metadata } from "next";

const title = "Free Percentage Calculator Online - Simple & Fast";
const description =
  "Calculate percentages instantly. Find what X is of Y, percentage increase/decrease, and more with our free online percentage calculator.";
const url = "https://www.quickconvertseo.com/tools/percentage-calculator";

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

export default function PercentageCalculatorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
