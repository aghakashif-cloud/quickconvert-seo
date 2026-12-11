import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({
    title: "Free Audio Transcription Online - Whisper AI (Private)",
    description:
      "Transcribe MP3, WAV, MP4, YouTube & Facebook links into text locally with Whisper AI. 100% private free audio transcription supporting 95+ languages.",
    path: "/tools/ai-transcriber",
  });
}

export default function AudioTranscriberLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
