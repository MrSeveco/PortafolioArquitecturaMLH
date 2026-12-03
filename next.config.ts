import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    formats: ["image/avif", "image/webp"],
  },
  ...(process.env.VERCEL
    ? {}
    : {
        experimental: {
          turbopackPluginRuntimeStrategy: "workerThreads",
        },
      }),
};

export default nextConfig;
