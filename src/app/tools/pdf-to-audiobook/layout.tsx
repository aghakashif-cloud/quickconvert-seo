import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({
    title: "PDF to Audio Converter - Free PDF Voice Reader Online",
    description:
      "Convert any PDF book, notes, or document into spoken audio with natural browser voices and speed controls. 100% free, local, and zero uploads.",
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
