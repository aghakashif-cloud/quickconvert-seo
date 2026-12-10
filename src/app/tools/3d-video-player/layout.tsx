import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({
    title: "3D Tilt Video Player - Watch & Record 3D Clips (Free)",
    description: "Play MP4 & WebM videos in an interactive 3D parallax player with mouse hover, mobile gyroscope & WebM clip recording. 100% private. Try it now!",
    path: "/tools/3d-video-player",
  });
}

export default function ThreeDVideoPlayerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
