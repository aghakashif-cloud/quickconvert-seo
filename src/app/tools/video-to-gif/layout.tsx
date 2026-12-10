import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({
    title: "Convert Video to GIF Online - Free Video to GIF Converter",
    description: "Convert video to GIF online for free with no watermark. Turn MP4, WebM, or MOV into high-quality animated GIFs without losing quality in your browser.",
    path: "/convert/video-to-gif",
  });
}

export default function VideoToGifLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
