import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Vendora — Your online store, made simple", template: "%s | Vendora" },
  description: "Create, manage and grow your online shop. Built for businesses in The Gambia.",
  applicationName: "Vendora"
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}