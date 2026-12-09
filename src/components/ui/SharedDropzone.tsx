"use client";

import React from "react";

export const SHARED_DROPZONE_HEIGHT_CLASS = "min-h-[200px] md:min-h-[260px]";

export const SHARED_DROPZONE_BASE_CLASS =
  "w-full border-2 border-dashed rounded-xl p-6 flex flex-col items-center justify-center text-center cursor-pointer transition-colors min-h-[200px] md:min-h-[260px]";

export interface SharedDropzoneProps {
  /** Render as a div (default, for react-dropzone) or label (for native htmlFor inputs). */
  as?: "div" | "label";
  /** Used when `as="label"` to bind to an external hidden file input. */
  htmlFor?: string;
  /** Props from react-dropzone's `getRootProps()` or native drag handlers. */
  rootProps?: React.HTMLAttributes<HTMLElement>;
  /** Props from react-dropzone's `getInputProps(...)` rendered as an internal `<input />`. */
  inputProps?: React.InputHTMLAttributes<HTMLInputElement>;
  /** Highlights the dropzone when dragging files over it. */
  isDragActive?: boolean;
  /** Non-interactive loading placeholder mode (matches exact geometry to prevent CLS). */
  isLoading?: boolean;
  /** Optional extra Tailwind classes appended to the container. */
  className?: string;
  children: React.ReactNode;
}

export default function SharedDropzone({
  as = "div",
  htmlFor,
  rootProps,
  inputProps,
  isDragActive = false,
  isLoading = false,
  className = "",
  children,
}: SharedDropzoneProps) {
  const stateClasses = isLoading
    ? "border-slate-700 bg-slate-900/50 cursor-default"
    : isDragActive
    ? "border-indigo-400 bg-indigo-500/10"
    : "border-slate-700 hover:border-indigo-500 bg-slate-900/50 hover:bg-slate-900/80";

  const mergedClassName = [
    SHARED_DROPZONE_BASE_CLASS,
    stateClasses,
    rootProps?.className,
    className,
  ]
    .filter(Boolean)
    .join(" ");

  const { className: _ignored, ...restRootProps } = rootProps || {};

  if (as === "label") {
    return (
      <label
        htmlFor={htmlFor}
        {...(restRootProps as React.LabelHTMLAttributes<HTMLLabelElement>)}
        className={mergedClassName}
      >
        {inputProps && <input {...inputProps} />}
        {children}
      </label>
    );
  }

  return (
    <div
      {...(restRootProps as React.HTMLAttributes<HTMLDivElement>)}
      className={mergedClassName}
    >
      {inputProps && <input {...inputProps} />}
      {children}
    </div>
  );
}
