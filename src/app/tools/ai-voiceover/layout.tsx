import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({
    title: "AI Voiceover Generator - Free Text to Speech MP3 Download",
    description: "Convert your script into natural AI voiceover narration and download a ready-to-use MP3 audio file instantly for free—no sign-up or watermarks.",
    path: "/tools/ai-voiceover",
  });
}

export default function AiVoiceoverLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
