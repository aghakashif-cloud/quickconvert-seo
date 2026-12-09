import type { Metadata } from "next";

const title = "Free Live Currency Converter - Real-Time Exchange Rates";
const description =
  "Convert between 15+ major currencies with live exchange rates. Fast, free, and secure currency converter that runs directly in your browser.";
const url = "https://www.quickconvertseo.com/tools/currency-converter";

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

export default function CurrencyConverterLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
