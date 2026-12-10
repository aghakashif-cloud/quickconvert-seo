import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({
    title: "Strong Password Generator - Random & Secure (No Log)",
    description: "Create uncrackable random passwords locally with crypto.getRandomValues. Customize length & symbols with one-click copy and zero tracking. Generate now!",
    path: "/tools/password-generator",
  });
}

export default function PasswordGeneratorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
