import type { Metadata } from "next";

export const SITE_URL = "https://www.quickconvertseo.com";
export const SITE_NAME = "QuickConvert & SEO Tools";
export const OG_IMAGE_PATH = "/og-image-v2.jpg";

export interface PageMetadataInput {
  title: string;
  description: string;
  path: string;
}

export function buildPageMetadata({
  title,
  description,
  path,
}: PageMetadataInput): Metadata {
  const normalizedPath =
    path === "/" ? "/" : path.startsWith("/") ? path : `/${path}`;
  const url =
    normalizedPath === "/" ? `${SITE_URL}/` : `${SITE_URL}${normalizedPath}`;

  return {
    title,
    description,
    alternates: {
      canonical: url,
    },
    openGraph: {
      title,
      description,
      url,
      siteName: SITE_NAME,
      type: "website",
      images: [
        {
          url: OG_IMAGE_PATH,
          width: 1200,
          height: 630,
          alt: title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [OG_IMAGE_PATH],
    },
  };
}
