"use client";

import React from "react";
import dynamic from "next/dynamic";
import { Upload, ShieldCheck } from "lucide-react";

export interface ClientFileConverterProps {
  defaultOutputFormat?: string;
  defaultCompressMode?: boolean;
}

const LazyFileConverter = dynamic(() => import("@/components/FileConverter"), {
  ssr: false,
  loading: () => (
    <div className="space-y-6">
      <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-xl px-4 py-3.5 flex items-center justify-center gap-2.5 text-center min-h-[48px]">
        <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 hidden sm:inline" />
        <p className="text-xs md:text-sm font-medium text-emerald-400">
          100% Secure: Files convert locally inside your browser with zero uploads.
        </p>
      </div>

      <div className="rounded-2xl border-2 border-dashed border-slate-700/80 bg-slate-900/50 p-8 md:p-12 text-center flex flex-col items-center justify-center min-h-[268px] md:min-h-[296px]">
        <div className="w-16 h-16 rounded-2xl bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center mb-4">
          <Upload className="w-8 h-8 text-indigo-400" />
        </div>
        <p className="text-lg md:text-xl font-bold text-slate-100">
          Drop file here
        </p>
        <p className="text-xs sm:text-sm text-slate-400 mt-1.5">
          Loading interactive client-side converter…
        </p>
      </div>

      <div
        aria-hidden="true"
        className="h-[54px] rounded-xl bg-slate-900/60 border border-slate-800/80"
      />

      <div
        aria-hidden="true"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5"
      >
        {[0, 1, 2, 3].map((idx) => (
          <div
            key={idx}
            className="h-[104px] rounded-xl bg-slate-900/80 border border-slate-800"
          />
        ))}
      </div>
    </div>
  ),
});

export default function ClientFileConverter({
  defaultOutputFormat,
  defaultCompressMode,
}: ClientFileConverterProps) {
  return (
    <div className="min-h-[400px] md:min-h-[450px]">
      <LazyFileConverter
        defaultOutputFormat={defaultOutputFormat}
        defaultCompressMode={defaultCompressMode}
      />
    </div>
  );
}
