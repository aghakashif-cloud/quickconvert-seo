import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({
    title: "Merge PDF Files Online - Combine PDFs Free (No Upload)",
    description: "Combine and reorder multiple PDF files into one document instantly in your browser. 100% private, free, and zero watermarks. Merge your PDFs now!",
    path: "/tools/merge-pdf",
  });
}

export default function MergePdfLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
