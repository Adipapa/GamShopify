import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "GamShopify — Your business, online", template: "%s | GamShopify" },
  description: "Create, manage and grow your online store with AI. Built for Gambian businesses.",
  applicationName: "GamShopify"
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}