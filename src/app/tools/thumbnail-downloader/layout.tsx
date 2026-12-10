import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({
    title: "YouTube Thumbnail Downloader - HD & 4K [Free & Instant]",
    description: "Download full HD, 4K, and maxres YouTube thumbnails from any video or Shorts link in one click. 100% free with zero watermarks. Grab yours now!",
    path: "/tools/thumbnail-downloader",
  });
}

export default function ThumbnailDownloaderLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
