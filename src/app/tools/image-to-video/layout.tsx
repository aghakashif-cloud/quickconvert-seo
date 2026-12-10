import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({
    title: "AI Image to Video (B-Roll) Generator - Photos to MP4 Free",
    description: "Upload one or multiple photos to create a smooth cinematic B-Roll MP4 slideshow (Zoom, Pan, Ken Burns) 100% locally in your browser with zero watermarks.",
    path: "/tools/image-to-video",
  });
}

export default function ImageToVideoLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
