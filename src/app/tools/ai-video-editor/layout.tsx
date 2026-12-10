import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({
    title: "AI Video Editor - Merge Clips & Remove Silences for Free",
    description: "Upload multiple clips, merge them, and automatically remove awkward pauses and filler words using AI. 100% client-side and private.",
    path: "/tools/ai-video-editor",
  });
}

export default function AiVideoEditorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
