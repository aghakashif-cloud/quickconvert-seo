import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "AI Voiceover Generator - Free Text to Speech & MP3/WebM Recorder",
  description:
    "Convert scripts into natural voiceovers 100% locally in your browser using native Speech Synthesis, capture audio with MediaRecorder, and download as WebM or MP3 free with zero uploads.",
  alternates: { canonical: "/tools/ai-voiceover" },
};

export default function AiVoiceoverLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
