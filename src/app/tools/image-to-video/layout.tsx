import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "AI Image to Video (B-Roll) Generator - Animate Multiple Photos to MP4 Free",
  description:
    "Upload one or multiple photos to create a smooth cinematic B-Roll MP4 slideshow (Zoom In, Zoom Out, Pan Left, Pan Right, Ken Burns) 100% locally in your browser. Zero watermarks or uploads.",
  alternates: { canonical: "/tools/image-to-video" },
};

export default function ImageToVideoLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
