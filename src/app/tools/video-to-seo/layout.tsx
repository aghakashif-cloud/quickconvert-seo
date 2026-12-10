import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({
    title: "Video to YouTube SEO & Thumbnail Generator [Free AI]",
    description: "Upload a video to auto-transcribe speech and generate SEO titles, tags, and a 1280x720 HD thumbnail in one click. Free & fast. Try it now!",
    path: "/tools/video-to-seo",
  });
}

export default function VideoToSeoLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
