import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "AI Image to Video (B-Roll) Generator - Animate Photos Free Online",
  description:
    "Turn any static photo into smooth cinematic B-Roll MP4 video (Zoom In, Zoom Out, Pan Left, Pan Right) 100% locally in your browser using HTML5 Canvas and FFmpeg WASM. No watermarks or uploads.",
  alternates: { canonical: "/tools/image-to-video" },
};

export default function ImageToVideoLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
