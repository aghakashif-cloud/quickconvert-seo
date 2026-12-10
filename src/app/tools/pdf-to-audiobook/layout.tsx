import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({
    title: "PDF to Audiobook Reader - Free PDF Voice TTS (Private)",
    description: "Listen to any PDF book, notes, or document aloud with natural browser voices and speed controls. 100% free, local, and zero uploads. Listen now!",
    path: "/tools/pdf-to-audiobook",
  });
}

export default function PdfToAudiobookLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
