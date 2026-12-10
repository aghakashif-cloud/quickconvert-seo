import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({
    title: "Free Video Subtitle & AI Voiceover Translator | QuickConvert",
    description: "Translate video subtitles (.srt) and generate an AI voiceover (.mp3) in Urdu, Hindi, Arabic, English, or Spanish free in your browser.",
    path: "/tools/subtitle-translator",
  });
}

export default function SubtitleTranslatorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
