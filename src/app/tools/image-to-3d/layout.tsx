import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({
    title: "Image to 3D Parallax Generator - AI Depth Map (Free)",
    description: "Turn any 2D photo into an interactive 3D model locally with Depth Anything AI & Three.js. Free, private, with PNG & 3D video export. Try it now!",
    path: "/tools/image-to-3d",
  });
}

export default function ImageTo3DLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
