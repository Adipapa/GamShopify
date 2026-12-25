import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  images: {
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: 604800,
    remotePatterns: [
      { protocol: "https", hostname: "oawbvuccsewzjbitpmdp.supabase.co", pathname: "/storage/v1/object/public/store-media/**" },
      { protocol: "https", hostname: "oawbvuccsewzjbitpmdp.supabase.co", pathname: "/storage/v1/object/public/store-logos/**" },
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "international-partnerships.ec.europa.eu" },
      { protocol: "https", hostname: "www.intracen.org" },
      { protocol: "https", hostname: "cdn.hashnode.com" },
      { protocol: "https", hostname: "www.startupincubator.gm" },
      { protocol: "https", hostname: "drive.google.com", pathname: "/thumbnail" }
    ]
  },
  experimental: { serverActions: { bodySizeLimit: "2mb" } }
};

export default nextConfig;