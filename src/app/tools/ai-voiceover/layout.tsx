import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "AI Voiceover Generator - Free Text to Speech MP3 Download",
  description:
    "Convert your script into natural AI voiceover narration and download a ready-to-use MP3 audio file instantly for free—no sign-up, no watermarks, works on desktop and mobile.",
  alternates: { canonical: "/tools/ai-voiceover" },
};

export default function AiVoiceoverLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
