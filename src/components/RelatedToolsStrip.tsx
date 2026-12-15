import React from "react";
import Link from "next/link";
import {
  ShieldCheck,
  Sparkles,
  Film,
  ImageDown,
  BarChart3,
  Scissors,
  Mic,
  Headphones,
  Wand2,
  Files,
  Images,
  Percent,
  AlignLeft,
  KeyRound,
  Globe,
  Landmark,
  Box,
  MonitorPlay,
  Eraser,
  Clapperboard,
  Volume2,
  Languages,
  FileAudio,
  FileImage,
  FileText,
  Minimize2,
  PenTool,
  FileCheck2,
  type LucideIcon,
} from "lucide-react";

export type ToolSlug =
  | "youtube-ai-studio"
  | "youtube-seo-audit"
  | "thumbnail-downloader"
  | "video-to-seo"
  | "ai-transcriber"
  | "ai-voiceover"
  | "subtitle-translator"
  | "ai-video-editor"
  | "image-to-video"
  | "3d-video-player"
  | "video-to-gif"
  | "background-remover"
  | "image-to-3d"
  | "merge-images"
  | "merge-pdf"
  | "sign-pdf"
  | "pdf-to-audiobook"
  | "file-converter"
  | "tax-calculator"
  | "currency-converter"
  | "percentage-calculator"
  | "word-counter"
  | "writing-checker"
  | "password-generator";

interface RelatedToolItem {
  label: string;
  href: string;
  icon: LucideIcon;
  iconClass: string;
}

const TOOL_CATALOG: Record<string, RelatedToolItem> = {
  "file-converter": {
    label: "File Converter",
    href: "/",
    icon: ShieldCheck,
    iconClass: "text-indigo-400/80",
  },
  "youtube-ai-studio": {
    label: "YouTube AI Studio",
    href: "/tools/youtube-ai-studio",
    icon: Sparkles,
    iconClass: "text-rose-400/80",
  },
  "youtube-seo-audit": {
    label: "YouTube SEO Audit",
    href: "/tools/youtube-seo-audit",
    icon: BarChart3,
    iconClass: "text-amber-400/80",
  },
  "thumbnail-downloader": {
    label: "Thumbnail Downloader",
    href: "/tools/thumbnail-downloader",
    icon: ImageDown,
    iconClass: "text-emerald-400/80",
  },
  "video-to-seo": {
    label: "Video-to-SEO Generator",
    href: "/tools/video-to-seo",
    icon: Wand2,
    iconClass: "text-rose-400/80",
  },
  "ai-transcriber": {
    label: "AI Transcriber",
    href: "/tools/ai-transcriber",
    icon: Mic,
    iconClass: "text-cyan-400/80",
  },
  "ai-voiceover": {
    label: "AI Voiceover",
    href: "/tools/ai-voiceover",
    icon: Volume2,
    iconClass: "text-purple-400/80",
  },
  "subtitle-translator": {
    label: "Subtitle Translator",
    href: "/tools/subtitle-translator",
    icon: Languages,
    iconClass: "text-emerald-400/80",
  },
  "ai-video-editor": {
    label: "AI Video Editor",
    href: "/tools/ai-video-editor",
    icon: Scissors,
    iconClass: "text-indigo-400/80",
  },
  "image-to-video": {
    label: "Image to Video (B-Roll)",
    href: "/tools/image-to-video",
    icon: Clapperboard,
    iconClass: "text-cyan-400/80",
  },
  "3d-video-player": {
    label: "3D Tilt Player",
    href: "/tools/3d-video-player",
    icon: MonitorPlay,
    iconClass: "text-indigo-400/80",
  },
  "video-to-gif": {
    label: "Video to GIF",
    href: "/convert/video-to-gif",
    icon: Film,
    iconClass: "text-purple-400/80",
  },
  "background-remover": {
    label: "Background Remover",
    href: "/tools/background-remover",
    icon: Eraser,
    iconClass: "text-emerald-400/80",
  },
  "image-to-3d": {
    label: "Image to 3D",
    href: "/tools/image-to-3d",
    icon: Box,
    iconClass: "text-purple-400/80",
  },
  "merge-images": {
    label: "Merge Images",
    href: "/tools/merge-images",
    icon: Images,
    iconClass: "text-emerald-400/80",
  },
  "merge-pdf": {
    label: "Merge PDF",
    href: "/tools/merge-pdf",
    icon: Files,
    iconClass: "text-rose-400/80",
  },
  "pdf-to-audiobook": {
    label: "PDF to Audiobook",
    href: "/tools/pdf-to-audiobook",
    icon: Headphones,
    iconClass: "text-indigo-400/80",
  },
  "sign-pdf": {
    label: "Sign PDF",
    href: "/tools/sign-pdf",
    icon: PenTool,
    iconClass: "text-indigo-400/80",
  },
  "tax-calculator": {
    label: "Tax Calculator",
    href: "/tools/tax-calculator",
    icon: Landmark,
    iconClass: "text-amber-400/80",
  },
  "currency-converter": {
    label: "Currency Converter",
    href: "/tools/currency-converter",
    icon: Globe,
    iconClass: "text-indigo-400/80",
  },
  "percentage-calculator": {
    label: "Percentage Calculator",
    href: "/tools/percentage-calculator",
    icon: Percent,
    iconClass: "text-indigo-400/80",
  },
  "word-counter": {
    label: "Word Counter",
    href: "/tools/word-counter",
    icon: AlignLeft,
    iconClass: "text-cyan-400/80",
  },
  "writing-checker": {
    label: "Writing Checker",
    href: "/tools/writing-checker",
    icon: FileCheck2,
    iconClass: "text-cyan-400/80",
  },
  "password-generator": {
    label: "Password Generator",
    href: "/tools/password-generator",
    icon: KeyRound,
    iconClass: "text-emerald-400/80",
  },
  "mp4-to-mp3": {
    label: "MP4 to MP3 Converter",
    href: "/convert/mp4-to-mp3",
    icon: FileAudio,
    iconClass: "text-amber-400/80",
  },
  "compress-video": {
    label: "Compress Video",
    href: "/convert/compress-video",
    icon: Minimize2,
    iconClass: "text-amber-400/80",
  },
  "compress-image": {
    label: "Compress Image",
    href: "/convert/compress-image",
    icon: Minimize2,
    iconClass: "text-emerald-400/80",
  },
  "heic-to-jpg": {
    label: "HEIC to JPG Converter",
    href: "/convert/heic-to-jpg",
    icon: FileImage,
    iconClass: "text-emerald-400/80",
  },
  "png-to-webp": {
    label: "PNG to WebP Converter",
    href: "/convert/png-to-webp",
    icon: FileImage,
    iconClass: "text-emerald-400/80",
  },
  "pdf-to-docx": {
    label: "PDF to DOCX Converter",
    href: "/convert/pdf-to-docx",
    icon: FileText,
    iconClass: "text-cyan-400/80",
  },
  "docx-to-pdf": {
    label: "DOCX to PDF Converter",
    href: "/convert/docx-to-pdf",
    icon: FileText,
    iconClass: "text-cyan-400/80",
  },
};

const RELATED_TOOLS_MAP: Record<ToolSlug, string[]> = {
  "youtube-ai-studio": [
    "youtube-seo-audit",
    "thumbnail-downloader",
    "video-to-seo",
    "ai-video-editor",
  ],
  "youtube-seo-audit": [
    "youtube-ai-studio",
    "thumbnail-downloader",
    "video-to-seo",
    "word-counter",
  ],
  "thumbnail-downloader": [
    "youtube-ai-studio",
    "youtube-seo-audit",
    "video-to-seo",
    "background-remover",
  ],
  "video-to-seo": [
    "youtube-ai-studio",
    "youtube-seo-audit",
    "thumbnail-downloader",
    "ai-transcriber",
  ],
  "ai-transcriber": [
    "subtitle-translator",
    "ai-voiceover",
    "video-to-seo",
    "mp4-to-mp3",
  ],
  "ai-voiceover": [
    "subtitle-translator",
    "ai-transcriber",
    "pdf-to-audiobook",
    "ai-video-editor",
  ],
  "subtitle-translator": [
    "ai-transcriber",
    "ai-voiceover",
    "ai-video-editor",
    "mp4-to-mp3",
  ],
  "ai-video-editor": [
    "compress-video",
    "image-to-video",
    "video-to-gif",
    "video-to-seo",
  ],
  "image-to-video": [
    "ai-video-editor",
    "image-to-3d",
    "background-remover",
    "video-to-gif",
  ],
  "3d-video-player": [
    "image-to-3d",
    "image-to-video",
    "compress-video",
    "video-to-gif",
  ],
  "video-to-gif": [
    "compress-video",
    "ai-video-editor",
    "mp4-to-mp3",
    "file-converter",
  ],
  "background-remover": [
    "compress-image",
    "png-to-webp",
    "image-to-3d",
    "merge-images",
  ],
  "image-to-3d": [
    "image-to-video",
    "background-remover",
    "3d-video-player",
    "compress-image",
  ],
  "merge-images": [
    "compress-image",
    "heic-to-jpg",
    "background-remover",
    "merge-pdf",
  ],
  "merge-pdf": [
    "sign-pdf",
    "pdf-to-docx",
    "docx-to-pdf",
    "pdf-to-audiobook",
  ],
  "sign-pdf": [
    "merge-pdf",
    "pdf-to-docx",
    "docx-to-pdf",
    "pdf-to-audiobook",
  ],
  "pdf-to-audiobook": [
    "merge-pdf",
    "sign-pdf",
    "pdf-to-docx",
    "ai-voiceover",
  ],
  "file-converter": [
    "compress-video",
    "mp4-to-mp3",
    "heic-to-jpg",
    "pdf-to-docx",
  ],
  "tax-calculator": [
    "currency-converter",
    "percentage-calculator",
    "word-counter",
  ],
  "currency-converter": [
    "tax-calculator",
    "percentage-calculator",
    "password-generator",
  ],
  "percentage-calculator": [
    "tax-calculator",
    "currency-converter",
    "word-counter",
  ],
  "word-counter": [
    "writing-checker",
    "youtube-ai-studio",
    "ai-transcriber",
    "percentage-calculator",
  ],
  "writing-checker": [
    "word-counter",
    "youtube-ai-studio",
  ],
  "password-generator": [
    "word-counter",
    "percentage-calculator",
    "currency-converter",
    "file-converter",
  ],
};

interface RelatedToolsStripProps {
  currentTool: ToolSlug;
}

export default function RelatedToolsStrip({
  currentTool,
}: RelatedToolsStripProps) {
  const keys = RELATED_TOOLS_MAP[currentTool] || [];
  const tools = keys.map((k) => TOOL_CATALOG[k]).filter(Boolean);

  if (tools.length === 0) return null;

  return (
    <section
      aria-labelledby="related-tools-strip-heading"
      className="mt-8 bg-slate-900/35 border border-slate-800/70 rounded-xl px-4 py-3.5 sm:px-5 sm:py-4"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h2
          id="related-tools-strip-heading"
          className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 shrink-0"
        >
          Related tools
        </h2>

        <nav
          aria-label="Related tools"
          className="flex flex-wrap items-center gap-2"
        >
          {tools.map((tool) => {
            const Icon = tool.icon;
            return (
              <Link
                key={tool.href}
                href={tool.href}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-300 bg-slate-950/50 border border-slate-800/70 hover:text-white hover:bg-slate-800/70 hover:border-indigo-500/40 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
              >
                <Icon className={`w-3.5 h-3.5 shrink-0 ${tool.iconClass}`} />
                <span>{tool.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </section>
  );
}
