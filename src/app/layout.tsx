import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Vendora — Your online store, made simple", template: "%s | Vendora" },
  description: "Create, manage and grow your online shop. Built for businesses in The Gambia.",
  applicationName: "Vendora",
  manifest: "/manifest.json",
  icons: {
    icon: [{ url: "/images/vendorlogo.png", type: "image/png" }],
    shortcut: ["/images/vendorlogo.png"],
    apple: [{ url: "/images/vendorlogo.png", type: "image/png" }]
  }
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#ffffff"
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
