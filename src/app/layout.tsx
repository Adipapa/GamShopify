import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "GamShopify — Your online shop, made simple", template: "%s | GamShopify" },
  description: "Create, manage and grow your online shop with AI. Built for Gambian businesses.",
  applicationName: "GamShopify"
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}