import type { Metadata } from "next";

const pageTitle = "Convert Video to GIF Online - Free Video to GIF Converter";
const pageDescription =
  "Convert video to GIF online for free with no watermark. Turn MP4, WebM, or MOV into high-quality animated GIFs without losing quality—100% private in your browser.";
const canonicalUrl = "https://www.quickconvertseo.com/tools/video-to-gif";

export const metadata: Metadata = {
  title: pageTitle,
  description: pageDescription,
  keywords: [
    "convert video to gif",
    "video to gif converter",
    "turn video into gif",
    "how to convert video to gif online for free",
    "convert mp4 to gif without losing quality",
    "best free video to gif converter",
    "make gif from video online",
    "convert video to gif no watermark",
  ],
  alternates: { canonical: canonicalUrl },
  openGraph: {
    title: pageTitle,
    description: pageDescription,
    url: canonicalUrl,
    siteName: "QuickConvert & SEO Tools",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: pageTitle,
    description: pageDescription,
  },
};

export default function VideoToGifLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
