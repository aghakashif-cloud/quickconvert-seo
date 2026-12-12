import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({
    title: "Combine Images into One (JPG or PDF) - Free Online",
    description: "Stitch JPG, PNG, and WebP photos into one long JPG or multi-page PDF locally in seconds. 100% private, free, and easy to reorder. Try it now!",
    path: "/tools/merge-images",
  });
}

export default function MergeImagesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
