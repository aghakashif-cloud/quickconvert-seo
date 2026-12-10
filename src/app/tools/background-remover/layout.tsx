import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({
    title: "Free AI Background Remover & Photo Editor (No Upload)",
    description: "Remove photo backgrounds locally with AI, drag and resize subjects on an interactive canvas, add logos or new backgrounds, and export PNG/JPG.",
    path: "/tools/background-remover",
  });
}

export default function BackgroundRemoverLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
