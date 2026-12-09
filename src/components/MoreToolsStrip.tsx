import React from "react";
import Link from "next/link";
import { ShieldCheck, Film, Files, Eraser, Sparkles } from "lucide-react";

const MORE_TOOLS = [
  {
    label: "File Converter",
    href: "/",
    icon: ShieldCheck,
    iconClass: "text-indigo-400/80",
  },
  {
    label: "Video to GIF",
    href: "/convert/video-to-gif",
    icon: Film,
    iconClass: "text-purple-400/80",
  },
  {
    label: "Merge PDF",
    href: "/tools/merge-pdf",
    icon: Files,
    iconClass: "text-rose-400/80",
  },
  {
    label: "Background Remover",
    href: "/tools/background-remover",
    icon: Eraser,
    iconClass: "text-emerald-400/80",
  },
  {
    label: "YouTube AI Studio",
    href: "/tools/youtube-ai-studio",
    icon: Sparkles,
    iconClass: "text-amber-400/80",
  },
];

export default function MoreToolsStrip() {
  return (
    <section
      aria-labelledby="more-tools-strip-heading"
      className="mt-8 bg-slate-900/35 border border-slate-800/70 rounded-xl px-4 py-3.5 sm:px-5 sm:py-4"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h2
          id="more-tools-strip-heading"
          className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 shrink-0"
        >
          More tools
        </h2>

        <nav
          aria-label="More tools"
          className="flex flex-wrap items-center gap-2"
        >
          {MORE_TOOLS.map((tool) => {
            const Icon = tool.icon;
            return (
              <Link
                key={tool.href}
                href={tool.href}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-400 bg-slate-950/50 border border-slate-800/70 hover:text-slate-100 hover:bg-slate-800/70 hover:border-indigo-500/40 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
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
