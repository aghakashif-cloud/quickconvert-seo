import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({
    title: "Sign PDF Online Free - Add Digital Signature (No Upload)",
    description:
      "Add your signature to any PDF document online for free. Draw or upload a signature and place it anywhere on the PDF locally in your browser. 100% private.",
    path: "/tools/sign-pdf",
  });
}

export default function SignPdfLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
