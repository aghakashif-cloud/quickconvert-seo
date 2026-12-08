"use client";

import React from "react";
import dynamic from "next/dynamic";

const FileConverter = dynamic(() => import("@/components/FileConverter"), {
  ssr: false,
  loading: () => (
    <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-12 text-center animate-pulse">
      <p className="text-sm text-slate-400">
        Loading Client-Side Media Converter Engine...
      </p>
    </div>
  ),
});

interface FileConverterWorkspaceProps {
  defaultOutputFormat?: string;
  defaultCompressMode?: boolean;
}

export default function FileConverterWorkspace({
  defaultOutputFormat,
  defaultCompressMode,
}: FileConverterWorkspaceProps = {}) {
  return (
    <FileConverter
      defaultOutputFormat={defaultOutputFormat}
      defaultCompressMode={defaultCompressMode}
    />
  );
}
