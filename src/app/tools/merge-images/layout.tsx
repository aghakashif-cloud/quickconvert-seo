import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({
    title: "Combine Images into One (JPG or PDF) - Free Online",
    description: "Combine multiple JPG, PNG and WebP images into one picture or PDF locally. 100% private, free, easy to reorder.",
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
