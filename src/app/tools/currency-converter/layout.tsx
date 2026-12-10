import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({
    title: "Free Live Currency Converter - Real-Time Exchange Rates",
    description: "Convert between 15+ major currencies with live exchange rates. Fast, free, and secure currency converter that runs directly in your browser.",
    path: "/tools/currency-converter",
  });
}

export default function CurrencyConverterLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
