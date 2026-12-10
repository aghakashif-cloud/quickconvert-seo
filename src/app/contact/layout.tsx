import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({
    title: "Contact Us | QuickConvert & SEO Tools",
    description: "Contact Muhammad Kashif at QuickConvert & SEO Tools for support, feedback, or feature ideas about our browser-based file converters and AI tools.",
    path: "/contact",
  });
}

export default function ContactLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
