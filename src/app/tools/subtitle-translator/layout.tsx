import type { Metadata } from "next";

const title =
  "Free Video Subtitle & AI Voiceover Translator Online | QuickConvert";
const description =
  "Translate video subtitles (.srt) and generate an AI voiceover (.mp3) in Urdu, Hindi, Arabic, English, or Spanish free in your browser. 100% private client-side transcription.";

export const metadata: Metadata = {
  title,
  description,
  keywords: [
    "video subtitle translator",
    "translate video subtitles free",
    "video to srt translator",
    "ai voiceover translator",
    "translate video to urdu voiceover",
    "translate video to hindi subtitles",
    "free srt generator and translator",
    "capcut subtitle translator",
  ],
  alternates: {
    canonical: "https://www.quickconvertseo.com/tools/subtitle-translator",
  },
  openGraph: {
    title,
    description,
    url: "https://www.quickconvertseo.com/tools/subtitle-translator",
    siteName: "QuickConvert",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
  },
};

export default function SubtitleTranslatorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
